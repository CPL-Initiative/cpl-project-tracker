#!/usr/bin/env python3
"""Merge a tracker pull request once COBIx has cleared it and its `test` passed (S759, 2026-12-01).

The ask, in session 2026-12-01: "When a PR has green required checks and a cobi-cto 'No blockers' comment on its
head, it merges on its own (squash)" and "Its No blockers carries over to a new head that only merges main." The
merge rule it carries out is Sam's of 2026-11-30 (every tracker PR merges on a green `test` and a `cobi-cto`
`<!-- cobix -->` "No blockers" comment naming its current head; CLAUDE.md, Branch policy).

A PR merges (squash, pinned to its head SHA) when every one of these holds:
  - it is open, not a draft, based on main, and GitHub reads it `clean` or `unstable`;
  - the `test` check succeeded on its head;
  - the newest `cobi-cto` (a User) `<!-- cobix -->` comment, never edited, carries one line
    `Verdict: No blockers on <40-hex>` naming the head, or one of the PR's commits whose own change equals the head's
    (the newer head only merged main; scripts/pr_change_same.py);
  - its head is in this repository; no reviewer's latest review requests changes;
  - it adds no `kb/migrations/.apply`, removes no person-entered file or receipt (PERSON_PATHS), and adds no DELETE FROM, TRUNCATE, DROP or UPDATE of
    kb_curation outside a receipt or a rollback ("COBIx's three" wait for Sam); it carries no `hold` label;
  - main's last full `JS tests` run succeeded (cancelled or timed out is not green), or the PR carries `fixes-main`
    and a full-mode `test` (every lints shard) passed on its head.
Anything else leaves the PR alone and says why. It reads every comment page before it decides.

It merges only with a token that starts the push workflows on main (secret MERGE_BOT_TOKEN). A merge made with the
built-in token starts none of them, and about thirty workflows run on a push to main (the outcomes load and the
migration apply among them), so without that secret it decides, reports and merges nothing.

Usage: GH_TOKEN=... scripts/cobix_merge.py OWNER/REPO [PR ...] [--dry]   (no PR: every open ready PR on main)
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
# COBIx's verdict line (COBIx on #4043, 2026-12-01): one anchored line, the full 40-hex head. A phrase found anywhere
# else in a body never counts, so "1. Blocker: the earlier No blockers on X no longer holds" reads as no verdict.
VERDICT = re.compile(r"^Verdict: (No blockers on ([0-9a-f]{40})|Blockers)\s*$", re.M)
MERGEABLE = {"clean", "unstable"}
# Person- or college-entered files, and the receipts that undo a write: removing one waits for Sam. A generated or
# harvested file (a capture preview, a status file a builder rewrites) is not one of them.
PERSON_PATHS = ("kb/reference/", "kb/hand_filed", "kb/receipts/", "kb/status/subject_decisions.json")
# A diff line that deletes or rewrites person- or college-entered data waits for Sam ("COBIx's three"): the statement
# is held wherever it is added, outside a receipt or a rollback file (which carry undo lines by design).
DESTRUCTIVE = re.compile(r"\b(delete\s+from|truncate\b|drop\s+(table|schema|column|function|view)|"
                         r"update\s+(public\.)?kb_curation)\b", re.I)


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
    """(the SHA COBIx cleared, why) from the newest cobi-cto comment that carries the mark and a verdict line.
    The comment must be a User's, never edited (any writer can edit it), and its verdict line must be the anchored
    `Verdict: No blockers on <40-hex>`; `Verdict: Blockers` or no verdict line holds the PR."""
    mine = [c for c in comments if (c.get("user") or {}).get("login") == COBIX
            and (c.get("user") or {}).get("type") == "User" and MARK in (c.get("body") or "")]
    if not mine:
        return None, "no COBIx comment"
    last = mine[-1]
    if last.get("updated_at") and last.get("created_at") and last["updated_at"] != last["created_at"]:
        return None, "COBIx's newest comment was edited after it was posted"
    found = VERDICT.findall(last.get("body") or "")
    if len(found) != 1:
        return None, "COBIx's newest comment has %s verdict line" % ("no" if not found else "more than one")
    whole, sha = found[0]
    if not sha:
        return None, "COBIx's verdict: Blockers"
    return sha, "COBIx: No blockers on %s" % sha[:8]


def destructive(files: list[dict]) -> str | None:
    """The first held change: a removed file under kb/, or an added destructive statement outside a receipt or a
    rollback; a .sql patch GitHub would not show is held too."""
    for f in files:
        name = f.get("filename") or ""
        if f.get("status") == "removed" and name.startswith(PERSON_PATHS):
            return "it removes %s" % name
        if name.startswith("kb/receipts/") or "rollback" in name:
            continue
        patch = f.get("patch")
        if patch is None and name.endswith(".sql"):
            return "GitHub shows no patch for %s" % name
        for line in (patch or "").splitlines():
            if line.startswith("+") and not line.startswith("+++") and DESTRUCTIVE.search(line):
                return "it adds `%s` in %s" % (line[1:].strip()[:60], name)
    return None


def changes_requested(reviews: list[dict]) -> str | None:
    latest = {}
    for r in reviews:
        who = (r.get("user") or {}).get("login")
        if who and r.get("state") in ("APPROVED", "CHANGES_REQUESTED", "DISMISSED"):
            latest[who] = r["state"]
    asked = sorted(w for w, st in latest.items() if st == "CHANGES_REQUESTED")
    return ", ".join(asked) or None


def decide(pr: dict, test_ok: bool, comments: list[dict], files: list, main_red: bool, carried,
           reviews: list[dict] = (), commits: list[str] = (), full_ok: bool = False) -> tuple[bool, str]:
    """Whether to merge, and why. `files` are pulls/N/files entries (or bare names); `carried(sha)` says whether the
    head only merged main after `sha`; `commits` are the PR's commit SHAs; `full_ok` says a full-mode `test` (every
    lints shard) passed on the head."""
    files = [f if isinstance(f, dict) else {"filename": f} for f in files]
    if pr.get("state") != "open" or pr.get("draft"):
        return False, "not an open ready PR"
    if (pr.get("base") or {}).get("ref") != "main":
        return False, "not based on main"
    if ((pr.get("head") or {}).get("repo") or {}).get("full_name") != ((pr.get("base") or {}).get("repo") or {}).get("full_name"):
        return False, "its head is in another repository"
    if pr.get("mergeable_state") not in MERGEABLE:
        return False, "GitHub reads it %s" % pr.get("mergeable_state")
    labels = {l.get("name") for l in pr.get("labels") or []}
    if "hold" in labels:
        return False, "labeled hold"
    if any(f.get("filename") == "kb/migrations/.apply" for f in files):
        return False, "it adds a migration apply, which waits for Sam"
    held = destructive(files)
    if held:
        return False, held + ", which waits for Sam"
    asked = changes_requested(list(reviews))
    if asked:
        return False, "changes requested by " + asked
    if main_red and "fixes-main" not in labels:
        return False, "main's JS tests are red: the next merge fixes main (label fixes-main)"
    if main_red and not full_ok:
        return False, "main is red and this fixes-main PR has no full-mode `test` on its head"
    if not test_ok:
        return False, "`test` has not succeeded on the head"
    sha, why = cobix_verdict(comments)
    if not sha:
        return False, why
    head = (pr.get("head") or {}).get("sha")
    if sha == head:
        return True, why + " (the head)"
    if sha not in set(commits):
        return False, why + ", a SHA that is not one of this PR's commits"
    if carried(sha):
        return True, why + ", carried: the head only merged main since"
    return False, why + ", and the head changed the PR's own files since"


def main_is_red(repo: str) -> bool:
    runs = gh("repos/%s/actions/workflows/js-tests.yml/runs?branch=main&status=completed&per_page=10" % repo)
    for r in (runs or {}).get("workflow_runs", []):
        if r.get("event") in ("push", "workflow_dispatch", "schedule", "workflow_run", "merge_group"):
            return r.get("conclusion") != "success"      # cancelled or timed out is not green (COBIx on #4043)
    return True


def run(repo: str, number: int, dry: bool) -> str:
    pr = gh("repos/%s/pulls/%d" % (repo, number))
    head = pr["head"]["sha"]
    runs = (gh("repos/%s/commits/%s/check-runs?per_page=100" % (repo, head)) or {}).get("check_runs", [])
    ours = [c for c in runs if (c.get("app") or {}).get("slug") == "github-actions"]
    test_ok = any(c.get("name") == "test" and c.get("conclusion") == "success" for c in ours)
    full_ok = test_ok and any((c.get("name") or "").startswith("lints (") and c.get("conclusion") == "success" for c in ours)
    comments = pages("repos/%s/issues/%d/comments" % (repo, number))
    reviews = pages("repos/%s/pulls/%d/reviews" % (repo, number))   # read to the last page before any merge
    files = pages("repos/%s/pulls/%d/files" % (repo, number))
    commits = [c["sha"] for c in pages("repos/%s/pulls/%d/commits" % (repo, number))]
    carried = lambda sha: same(compare(repo, "main", sha), compare(repo, "main", head))  # noqa: E731
    ok, why = decide(pr, test_ok, comments, files, main_is_red(repo), carried, reviews, commits, full_ok)
    if not ok:
        return "#%d left alone: %s" % (number, why)
    if dry:
        return "#%d would merge: %s" % (number, why)
    gh("-X", "PUT", "repos/%s/pulls/%d/merge" % (repo, number), "-f", "merge_method=squash", "-f", "sha=" + head)
    return "#%d merged at %s: %s" % (number, head[:8], why)


def open_prs(repo: str) -> list[int]:
    """Every open, ready PR based on main: each run sweeps them all, so an event dropped by the concurrency group or
    a PR GitHub read as `unknown` is decided on the next run (COBIx on #4043)."""
    return [p["number"] for p in pages("repos/%s/pulls?state=open&base=main" % repo) if not p.get("draft")]


def main(argv) -> int:
    dry = "--dry" in argv
    args = [a for a in argv if a != "--dry"]
    if not args:
        print(__doc__, file=sys.stderr)
        return 2
    repo = args[0]
    for n in (args[1:] or open_prs(repo)):
        try:
            print(run(repo, int(n), dry))
        except Exception as e:                                        # one PR's failure never stops the rest
            print("#%s not decided: %s" % (n, e))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
