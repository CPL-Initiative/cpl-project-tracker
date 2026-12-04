#!/usr/bin/env python3
"""The internal-merge rule (Sam, 2026-11-30, "do all 3") keeps its check and its record.

Since the every-tracker-PR rule (Sam, 2026-11-30, 1:55 PM PT; tests/every_pr_merge_rule_test.py) superseded it in scope
for the merge, the public-page hold is history: branch_policy.md keeps it with its file lists, and CLAUDE.md,
cobix_pr_loop.md and conductor_mode.md now point at the wider rule.

Guards the failure mode: a doctrine edit that drops "No blockers", the cobi-cto login, the marker or the head-SHA
condition would let a session merge on a missing, stale or blocker-listing COBIx comment; one that drops the public
hold would let a public page, the Worker, auth, RLS, a migration, a secret or a data delete merge without Sam.
Run: python3 tests/internal_merge_rule_test.py
"""
import os
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
results = []


def check(name, cond):
    results.append((name, bool(cond)))


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return " ".join(f.read().split())


CHECK_PARTS = ("cobi-cto", "<!-- cobix -->", "No blockers", "current head SHA")
HOLD_PARTS = ("Public pages, the Worker, auth, RLS, migrations, secrets, and data deletes still wait for Sam",)

claude = read("CLAUDE.md")
loop = read("docs/reference/cobix_pr_loop.md")
policy = read("docs/reference/branch_policy.md")
cond = read("docs/reference/conductor_mode.md")
rulings = read("docs/reference/sam_rulings.md")

for name, text in (("CLAUDE.md", claude), ("cobix_pr_loop.md", loop), ("branch_policy.md", policy),
                   ("conductor_mode.md", cond), ("sam_rulings.md", rulings)):
    for part in CHECK_PARTS:
        check(f"{name} names the check part {part!r}", part in text)

check("branch_policy.md keeps the public-page hold as history", any(p in policy for p in HOLD_PARTS))
check("branch_policy.md: the Commons section says the every-PR rule superseded it in scope",
      "*Superseded in scope for the merge itself by the every-tracker-PR rule above" in policy)
for name, text in (("CLAUDE.md", claude), ("cobix_pr_loop.md", loop), ("conductor_mode.md", cond)):
    check(f"{name} says the every-PR rule supersedes the signed-in Commons rule in scope",
          "supersedes" in text and "signed-in Commons rule" in text)
check("branch_policy.md: unclear counts as public", "Anything unclear counts as public" in policy)
check("branch_policy.md: a mixed PR is public",
      "A PR that mixes an internal Commons file with any public or unclear file is public" in policy)
check("branch_policy.md: an older SHA does not count", "A comment on an older SHA does not count" in policy)
check("branch_policy.md: a blocker list does not count", "A comment that lists blockers does not count" in policy)
check("branch_policy.md: never merge on silence", "never merge on silence" in policy)
check("branch_policy.md: another login is not the check", "A comment from any other login" in policy)
check("CLAUDE.md hold list keeps a public KB merge as a hold", "standing holds: a public KB merge (for a tracker PR, only"
      in claude)
check("cobix_pr_loop.md: a COBIx comment is never an approval",
      "Nothing on GitHub lets CC treat a COBIx comment as an approval" in loop)
check("conductor_mode.md: a public KB merge waits for Sam", "a public KB merge waits for Sam" in cond)
# Sam, 2026-12-03 (5:23 and 5:30 AM PT): "wait for a new comment that names the new head" gives way to the carry-over.
check("branch_policy.md: the Commons check's wait-for-a-new-comment line is marked superseded by the carry-over",
      "names the new head (superseded 2026-12-03 by the carry-over" in policy)
check("CLAUDE.md: the merge rule carries over a head that only merged main or rebuilt generated status files",
      "only merged `main` or rebuilt generated status files" in claude)
check("sam_rulings.md: the ruling row with its slug",
      "| 2026-11-30 | \"do all 3\" |" in rulings and "r-internal-commons-merge-on-cobix-check-sam-2026-11-30" in rulings)
for public in ("fact-sheet/**", "library/**", "sierra/**", "cloudflare-worker-proxy.js", "kb/migrations/**",
               "privacy.html", "CPL_Dashboard.html"):
    check(f"branch_policy.md lists {public} as public", public in policy)

bad = [n for n, ok in results if not ok]
for n, ok in results:
    print(("PASS " if ok else "FAIL ") + n)
print(f"{len(results) - len(bad)}/{len(results)} passed")
sys.exit(1 if bad else 0)
