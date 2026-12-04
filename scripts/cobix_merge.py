#!/usr/bin/env python3
"""Merge a tracker pull request once COBIx has cleared it and its `test` passed (S759, 2026-12-01).

The ask, in session 2026-12-01: "When a PR has green required checks and a cobi-cto 'No blockers' comment on its
head, it merges on its own (squash)" and "Its No blockers carries over to a new head that only merges main." The
merge rule it carries out is Sam's of 2026-11-30 as his rulings of 2026-12-03 (5:23 and 5:30 AM PT) extend it: a
cleared PR merges as it stands, without a main merge first, and the verdict carries over a head that only merged main
or rebuilt the generated status files (CLAUDE.md, Branch policy).

A PR merges (squash, pinned to its head SHA) when every one of these holds:
  - it is open, not a draft, based on main, and GitHub reads it `clean`, `unstable` or `behind` (never `dirty` or
    `blocked`); GitHub refuses a merge that really conflicts, and CI on main after each merge catches anything else;
  - the `test` check succeeded on its head;
  - the newest `cobi-cto` (a User) `<!-- cobix -->` comment, never edited, carries one line
    `Verdict: No blockers on <40-hex>` naming the head, or one of the PR's commits whose own change equals the head's
    (the newer head only merged main or rebuilt the generated status files; scripts/pr_change_same.py);
  - its head is in this repository; no reviewer's latest review requests changes;
  - no funding figures published to colleges (the funding-to-colleges label, or the public funding pages), the one
    act that waits for Sam (2026-12-01, 5:17 AM PT); no `hold` label;
  - a PR that touches kb/migrations/ (the `.apply` pointer included) merges like any other once COBIx's review has
    read the SQL and posted No blockers on its head (Sam, 2026-12-03, 12:59 PM PT, replacing S760's hand merge). The
    bot reads no SQL: COBIx does, and the safety nets run at apply, in scripts/supabase_migrate.py (#4045);
  - main's last full `JS tests` run succeeded (cancelled or timed out is not green), or the PR carries `fixes-main`
    and a full-mode `test` (all six lints shards) passed on its head.
Anything else leaves the PR alone and says why. It reads every comment page before it decides.

GitHub computes mergeability lazily: the first read of an open PR after a push often says `unknown` (or `mergeable`
null). run() re-reads an open, ready PR every 5 s, up to 8 times (40 s), while it reads that way, then decides on
what it has (merge-delay audit, 2026-12-03). It logs the raw state when GitHub reads a PR `blocked`.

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
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pr_change_same import compare, same  # noqa: E402

COBIX = "cobi-cto"
MARK = "<!-- cobix -->"
# COBIx's verdict line (COBIx on #4043, 2026-12-01): one anchored line, the full 40-hex head. A phrase found anywhere
# else in a body never counts, so "1. Blocker: the earlier No blockers on X no longer holds" reads as no verdict.
VERDICT = re.compile(r"^Verdict: (No blockers on ([0-9a-f]{40})|Blockers)\s*$", re.M)
FENCE = re.compile(r"^[ \t]*(```|~~~).*?^[ \t]*\1[^\n]*$", re.M | re.S)
# Sam, 2026-12-03, 5:30 AM PT (r-merge-cleared-prs-as-is-sam-2026-12-03): "Merge cleared PRs as they stand ... Don't
# merge main into it first." `behind` merges; `dirty` (a real conflict) and `blocked` never do.
MERGEABLE = {"clean", "unstable", "behind"}
# Sam, 2026-12-01, 5:17 AM PT (r-only-funding-waits-for-sam-sam-2026-12-01): only funding figures published to
# colleges wait for him. A migration apply and a delete of college- or person-entered data merge on the check like
# everything else, behind the safety nets (docs/reference/branch_policy.md, *Data writes: the safety nets*).
FUNDING_LABEL = "funding-to-colleges"
FUNDING_PUBLIC = ("cpl_funding_public.html", "funding-model/")
# Sam, 2026-12-03, 12:59 PM PT (relayed by COBIx): the workflow merges a PR that touches kb/migrations/ (the `.apply`
# pointer included) once COBIx's review has read the SQL and posted No blockers on its head. No person or session
# merges it. This replaces S760's "a session merges a migration PR by hand". The bot still reads no SQL; the safety
# nets (one transaction, a backup first, the declared row count, no DROP or TRUNCATE) run at apply in
# scripts/supabase_migrate.py (#4045), which reads the database's own counts.
# `test` in full mode runs every lints shard; a fixes-main PR merges on a red main only when all of them succeeded on
# its head. The count is js-tests.yml's lints matrix (tests/cobix_merge_test.py pins the two together).
LINT_SHARDS = 6
# GitHub's lazy mergeability (merge-delay audit, Sam's session, 2026-12-03): re-read every UNKNOWN_WAIT seconds, at
# most UNKNOWN_TRIES times, while an open, ready PR reads `unknown` or `mergeable` null.
UNKNOWN_TRIES = 8
UNKNOWN_WAIT = 5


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
    # A verdict line quoted inside a code fence is an example, never the verdict (COBIx's note on 7642af79).
    found = VERDICT.findall(FENCE.sub("", last.get("body") or ""))
    if len(found) != 1:
        return None, "COBIx's newest comment has %s verdict line" % ("no" if not found else "more than one")
    whole, sha = found[0]
    if not sha:
        return None, "COBIx's verdict: Blockers"
    return sha, "COBIx: No blockers on %s" % sha[:8]


def held_path(files: list[dict]) -> str | None:
    """Why the bot leaves the PR to Sam, read from file names alone: funding figures for colleges, his one hold. A
    migration PR is not held (Sam, 2026-12-03, 12:59 PM PT)."""
    for f in files:
        for name in (f.get("filename") or "", f.get("previous_filename") or ""):
            if not name:
                continue
            if name.startswith(FUNDING_PUBLIC) or name in FUNDING_PUBLIC:
                return "it changes %s, funding figures published to colleges, which wait for Sam" % name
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
    head only merged main or rebuilt generated status files after `sha`; `commits` are the PR's commit SHAs; `full_ok` says a full-mode `test` (every
    lints shard, all six) passed on the head."""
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
    if FUNDING_LABEL in labels:
        return False, "labeled %s: funding figures published to colleges wait for Sam" % FUNDING_LABEL
    held = held_path(files)
    if held:
        return False, held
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
        return True, why + ", carried: the head only merged main or rebuilt generated status files since"
    return False, why + ", and the head changed the PR's own files since"


def lints_all_green(runs: list[dict]) -> bool:
    """Every one of the six `lints (N)` shards succeeded on the head (a full-mode run). One green shard, or five, is
    not the full set (COBIx's note on 7642af79)."""
    green = {c.get("name") for c in runs if c.get("conclusion") == "success"}
    return all("lints (%d)" % i in green for i in range(1, LINT_SHARDS + 1))


def main_is_red(repo: str) -> bool:
    runs = gh("repos/%s/actions/workflows/js-tests.yml/runs?branch=main&status=completed&per_page=10" % repo)
    for r in (runs or {}).get("workflow_runs", []):
        if r.get("event") in ("push", "workflow_dispatch", "schedule", "workflow_run", "merge_group"):
            return r.get("conclusion") != "success"      # cancelled or timed out is not green (COBIx on #4043)
    return True


def unsettled(pr: dict) -> bool:
    """GitHub has not finished computing whether an open, ready PR merges. A closed PR or a draft is decided at once."""
    if pr.get("state") != "open" or pr.get("draft"):
        return False
    return pr.get("mergeable_state") in ("unknown", None) or pr.get("mergeable") is None


def read_pr(repo: str, number: int, sleep=time.sleep) -> tuple[dict, int]:
    """The PR, re-read while GitHub's mergeability is unsettled (at most UNKNOWN_TRIES re-reads), and the re-reads
    it took. `sleep` is injectable so a test never waits."""
    pr, n = gh("repos/%s/pulls/%d" % (repo, number)), 0
    while unsettled(pr) and n < UNKNOWN_TRIES:
        sleep(UNKNOWN_WAIT)
        pr, n = gh("repos/%s/pulls/%d" % (repo, number)), n + 1
    return pr, n


def run(repo: str, number: int, dry: bool, sleep=time.sleep) -> str:
    pr, rereads = read_pr(repo, number, sleep)
    note = ""
    if rereads:
        note = " [re-read %d times for mergeability: %s]" % (rereads, pr.get("mergeable_state"))
    if pr.get("mergeable_state") == "blocked":
        note += " [raw mergeable_state=%r mergeable=%r]" % (pr.get("mergeable_state"), pr.get("mergeable"))
    head = pr["head"]["sha"]
    runs = (gh("repos/%s/commits/%s/check-runs?per_page=100" % (repo, head)) or {}).get("check_runs", [])
    ours = [c for c in runs if (c.get("app") or {}).get("slug") == "github-actions"]
    test_ok = any(c.get("name") == "test" and c.get("conclusion") == "success" for c in ours)
    full_ok = test_ok and lints_all_green(ours)
    comments = pages("repos/%s/issues/%d/comments" % (repo, number))
    reviews = pages("repos/%s/pulls/%d/reviews" % (repo, number))   # read to the last page before any merge
    files = pages("repos/%s/pulls/%d/files" % (repo, number))
    commits = [c["sha"] for c in pages("repos/%s/pulls/%d/commits" % (repo, number))]
    carried = lambda sha: same(compare(repo, "main", sha), compare(repo, "main", head))  # noqa: E731
    ok, why = decide(pr, test_ok, comments, files, main_is_red(repo), carried, reviews, commits, full_ok)
    if not ok:
        return "#%d left alone: %s%s" % (number, why, note)
    if dry:
        return "#%d would merge: %s%s" % (number, why, note)
    gh("-X", "PUT", "repos/%s/pulls/%d/merge" % (repo, number), "-f", "merge_method=squash", "-f", "sha=" + head)
    return "#%d merged at %s: %s%s" % (number, head[:8], why, note)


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
