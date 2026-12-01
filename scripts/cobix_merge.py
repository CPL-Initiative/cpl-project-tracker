#!/usr/bin/env python3
"""Merge a tracker pull request once COBIx has cleared it and its `test` passed (S759, 2026-12-01).

The ask, in session 2026-12-01: "When a PR has green required checks and a cobi-cto 'No blockers' comment on its
head, it merges on its own (squash)" and "Its No blockers carries over to a new head that only merges main." The
merge rule it carries out is Sam's of 2026-11-30 (every tracker PR merges on a green `test` and a `cobi-cto`
`<!-- cobix -->` "No blockers" comment naming its current head; CLAUDE.md, Branch policy).

A PR merges (squash, pinned to its head SHA) when every one of these holds:
  - it is open, not a draft, based on main, and GitHub reads it `clean` or `unstable`;
  - the `test` check succeeded on its head;
  - the newest `cobi-cto` comment carrying `<!-- cobix -->` says "No blockers" and names a 40-hex SHA that is the
    head, or a head whose own change equals the current head's (the newer head only merged main;
    scripts/pr_change_same.py);
  - it adds no `kb/migrations/.apply` (a migration apply waits for Sam, "COBIx's three") and carries no `hold` label;
  - main's last full `JS tests` run did not fail, unless the PR carries the `fixes-main` label (a red main is a stop:
    the next run fixes main first).
Anything else leaves the PR alone and says why. It reads every comment page before it decides.

It merges only with a token that starts the push workflows on main (secret MERGE_BOT_TOKEN). A merge made with the
built-in token starts none of them, and about thirty workflows run on a push to main (the outcomes load and the
migration apply among them), so without that secret it decides, reports and merges nothing.

Usage: GH_TOKEN=... scripts/cobix_merge.py OWNER/REPO PR [PR ...] [--dry]
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pr_change_same import compare, same  # noqa: E402

COBIX = "cobi-cto"
MARK = "<!-- cobix -->"
SHA = re.compile(r"\b[0-9a-f]{40}\b")
MERGEABLE = {"clean", "unstable"}


def gh(*args):
    r = subprocess.run(["gh", "api", *args], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError("gh api %s: %s" % (" ".join(args), (r.stderr or r.stdout).strip()[:300]))
    return json.loads(r.stdout or "null")


def pages(path):
    out, n = [], 1
    while True:
        got = gh("%s%sper_page=100&page=%d" % (path, "&" if "?" in path else "?", n))
        out += got or []
        if not got or len(got) < 100:
            return out
        n += 1


def cobix_verdict(comments: list[dict]) -> tuple[str | None, str]:
    """(the SHA COBIx cleared, why) from the newest cobi-cto comment that carries the mark."""
    mine = [c for c in comments if (c.get("user") or {}).get("login") == COBIX and MARK in (c.get("body") or "")]
    if not mine:
        return None, "no COBIx comment"
    body = mine[-1]["body"]
    if "No blockers" not in body:
        return None, "COBIx's newest comment lists blockers or gives no verdict"
    m = SHA.search(body)
    return (m.group(0), "COBIx: No blockers on %s" % m.group(0)[:8]) if m else (None, "COBIx names no head SHA")


def decide(pr: dict, test_ok: bool, comments: list[dict], files: list[str], main_red: bool,
           carried) -> tuple[bool, str]:
    """Whether to merge, and why. `carried(sha)` says whether the head only merged main after `sha`."""
    if pr.get("state") != "open" or pr.get("draft"):
        return False, "not an open ready PR"
    if (pr.get("base") or {}).get("ref") != "main":
        return False, "not based on main"
    if pr.get("mergeable_state") not in MERGEABLE:
        return False, "GitHub reads it %s" % pr.get("mergeable_state")
    labels = {l.get("name") for l in pr.get("labels") or []}
    if "hold" in labels:
        return False, "labeled hold"
    if "kb/migrations/.apply" in files:
        return False, "it adds a migration apply, which waits for Sam"
    if main_red and "fixes-main" not in labels:
        return False, "main's JS tests are red: the next merge fixes main (label fixes-main)"
    if not test_ok:
        return False, "`test` has not succeeded on the head"
    sha, why = cobix_verdict(comments)
    if not sha:
        return False, why
    head = (pr.get("head") or {}).get("sha")
    if sha == head:
        return True, why + " (the head)"
    if carried(sha):
        return True, why + ", carried: the head only merged main since"
    return False, why + ", and the head changed the PR's own files since"


def main_is_red(repo: str) -> bool:
    runs = gh("repos/%s/actions/workflows/js-tests.yml/runs?branch=main&status=completed&per_page=10" % repo)
    for r in (runs or {}).get("workflow_runs", []):
        if r.get("event") in ("push", "workflow_dispatch", "schedule", "workflow_run", "merge_group"):
            return r.get("conclusion") == "failure"
    return False


def run(repo: str, number: int, dry: bool) -> str:
    pr = gh("repos/%s/pulls/%d" % (repo, number))
    head = pr["head"]["sha"]
    runs = gh("repos/%s/commits/%s/check-runs?check_name=test" % (repo, head))
    test_ok = any(c.get("conclusion") == "success" for c in (runs or {}).get("check_runs", []))
    comments = pages("repos/%s/issues/%d/comments" % (repo, number))
    pages("repos/%s/pulls/%d/reviews" % (repo, number))          # read to the last page before any merge
    files = [f["filename"] for f in pages("repos/%s/pulls/%d/files" % (repo, number))]
    carried = lambda sha: same(compare(repo, "main", sha), compare(repo, "main", head))  # noqa: E731
    ok, why = decide(pr, test_ok, comments, files, main_is_red(repo), carried)
    if not ok:
        return "#%d left alone: %s" % (number, why)
    if dry:
        return "#%d would merge: %s" % (number, why)
    gh("-X", "PUT", "repos/%s/pulls/%d/merge" % (repo, number), "-f", "merge_method=squash", "-f", "sha=" + head)
    return "#%d merged at %s: %s" % (number, head[:8], why)


def main(argv) -> int:
    dry = "--dry" in argv
    args = [a for a in argv if a != "--dry"]
    if len(args) < 2:
        print(__doc__, file=sys.stderr)
        return 2
    repo = args[0]
    for n in args[1:]:
        try:
            print(run(repo, int(n), dry))
        except Exception as e:                                        # one PR's failure never stops the rest
            print("#%s not decided: %s" % (n, e))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
