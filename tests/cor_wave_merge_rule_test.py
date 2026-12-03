#!/usr/bin/env python3
"""The COR-wave merge rule (Sam, 2026-11-30, wave merge rule set 12:02 PM PT) keeps its check, its scope and its order.

Guards the failure mode: a doctrine edit that drops "No blockers", the cobi-cto login, the marker or the head-SHA
condition would let a session load and merge a COR wave on a missing, stale or blocker-listing COBIx comment; one that
drops "the COR-wave rule now governs only how a wave loads" would leave two merge rules for one PR (since Sam's
"COBIx's three", the afternoon of 2026-11-30, the merge follows the every-tracker-PR rule); one that drops the green intake / tests / size guard gate, the load-then-receipt-then-merge order,
the one-line undo, the morning-brief line or "no wave until this rule is on main" would remove the parts that make a
wave reversible and visible. Each check reads only the COR-wave passage, so the internal-merge rule's text beside it
cannot satisfy it.
Run: python3 tests/cor_wave_merge_rule_test.py
"""
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SLUG = "r-cor-wave-merge-on-cobix-check-sam-2026-11-30"
ANCHOR = "branch_policy.md#cor-collection-wave-prs-sam-2026-11-30"
RECEIPT = "kb/receipts/cpl_memory_s758_cor_wave_rule_2026-11-30.sql"
results = []


def check(name, cond):
    results.append((name, bool(cond)))


def raw(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def passage(rel, start, ends):
    """The COR-wave passage of a file: from `start` to the first of `ends` after it, whitespace collapsed."""
    text = raw(rel)
    i = text.find(start)
    if i < 0:
        return ""
    j = len(text)
    for end in ends:
        k = text.find(end, i + len(start))
        if k >= 0:
            j = min(j, k)
    return " ".join(text[i:j].split())


SECTIONS = {
    # CLAUDE.md's merge bullets moved verbatim to branch_policy.md (S759, Sam's ruling of 2026-12-01, 5:17 AM PT);
    # the branch_policy section below holds the COR-wave rule, and CLAUDE.md links it.
    "branch_policy.md": passage("docs/reference/branch_policy.md", "## COR collection wave PRs (Sam, 2026-11-30)",
                                ["\n## "]),
    "cobix_pr_loop.md": passage("docs/reference/cobix_pr_loop.md", "- **COR collection wave PRs (Sam, 2026-11-30",
                                ["\n- **", "\n## "]),
    "conductor_mode.md": passage("docs/reference/conductor_mode.md", "- A COR collection wave PR loads by its own rule",
                                 ["\n- ", "\n## "]),
    "sam_rulings.md": passage("docs/reference/sam_rulings.md", "| 2026-11-30 | No words of his quoted in the note",
                              ["\n"]),
}

for name, text in SECTIONS.items():
    check(f"{name} has the COR-wave passage", text)
    low = text.lower()
    for part in ("cobi-cto", "<!-- cobix -->", "No blockers", "current head SHA"):
        check(f"{name} names the check part {part!r}", part in text)
    check(f"{name}: the COR-wave rule now governs only how a wave loads",
          "cor-wave rule now governs only how a wave loads" in low)
    check(f"{name}: no longer says other data loads and public pages wait for Sam",
          "other data loads and public pages still wait" not in low)
    check(f"{name}: the gate names the intake check", "intake check" in low)
    check(f"{name}: the gate names the tests", "the tests" in low or "`test`" in low)
    check(f"{name}: the gate names the size guard", "size guard" in low)
    check(f"{name}: the load runs on the PR branch", "load on the pr branch" in low)
    check(f"{name}: the receipt carries its one-line undo", "receipt with its one-line undo" in low)
    check(f"{name}: then merge", re.search(r"one-line undo,? (and )?merges?\b", low))

check("branch_policy.md: covers only COR collection wave PRs",
      "only cor collection wave prs" in SECTIONS["branch_policy.md"].lower())
for name in ("cobix_pr_loop.md", "conductor_mode.md", "sam_rulings.md"):
    check(f"{name}: the merge follows the every-tracker-PR rule",
          "merge follows the every-tracker-pr rule" in SECTIONS[name].lower())
check("branch_policy.md: other data PRs, Los Rios and eLumen included, merge under the every-tracker-PR rule",
      "Other data PRs, Los Rios and eLumen included, merge under the every-tracker-PR rule" in SECTIONS["branch_policy.md"])
check("conductor_mode.md: a COR wave loads by its own rule",
      "A COR collection wave PR loads by its own rule" in SECTIONS["conductor_mode.md"])
check("sam_rulings.md: COR collection wave PRs", "COR collection wave PRs: Sam no longer approves them" in SECTIONS["sam_rulings.md"])

for name in ("branch_policy.md", "conductor_mode.md", "sam_rulings.md"):
    low = SECTIONS[name].lower()
    check(f"{name}: one-line summary in the morning brief", "morning brief" in low)
    check(f"{name}: no wave loads or merges until the rule PR is on main",
          "no wave loads or merges until" in low and "on `main`" in low)

for name in ("branch_policy.md", "cobix_pr_loop.md", "sam_rulings.md"):
    check(f"{name}: COBIx checks counts, flags and samples against the live pages",
          "counts, the flags, and samples against the live pages" in SECTIONS[name])

for name in ("branch_policy.md", "cobix_pr_loop.md"):
    low = SECTIONS[name].lower()
    check(f"{name}: an older SHA does not count", "a comment on an older sha does not count" in low)
    check(f"{name}: a blocker list does not count", "a comment that lists blockers does not count" in low)
    check(f"{name}: never merge on silence", "never merge on silence" in low)
    check(f"{name}: another login is not the check", "a comment from any other login is not the check" in low)
check("sam_rulings.md: the internal-merge hygiene applies", "comment hygiene applies" in SECTIONS["sam_rulings.md"])

policy = SECTIONS["branch_policy.md"]
check("branch_policy.md: Sam no longer approves or runs the load",
      "Sam no longer approves COR collection wave PRs, and he no longer runs the load himself" in policy)
check("branch_policy.md: the rule PR is Sam's and not a wave PR",
      "Sam merges the rule PR himself; it is not a wave PR" in policy)
check("branch_policy.md: Sam can undo any wave", "Sam can undo any wave" in policy)
check("sam_rulings.md: Sam merges the rule PR", "Sam merges that PR" in SECTIONS["sam_rulings.md"])
for name in ("cobix_pr_loop.md", "conductor_mode.md", "sam_rulings.md"):
    check(f"{name} links the branch_policy section", ANCHOR in SECTIONS[name])
check("sam_rulings.md: the row carries its slug", SLUG in SECTIONS["sam_rulings.md"])
check("branch_policy.md: the section names the slug", SLUG in policy)
rulings_raw = raw("docs/reference/sam_rulings.md")
# Sam, 2026-12-03, 5:30 AM PT: "Data loads get one test ... the load runs after merge." The load-on-the-PR-branch step
# stays as the record and is marked superseded; the wave merges on its clear and loads after the merge.
NEW = "r-merge-cleared-prs-as-is-sam-2026-12-03"
check("branch_policy.md: the COR section marks its load-on-the-PR-branch step superseded by the Dec 3 ruling",
      "Step 4 is superseded" in policy and NEW in policy and "the load runs after merge" in policy)
check("sam_rulings.md: the COR-wave row is Replaced by the Dec 3 ruling",
      any(SLUG in l and l.rstrip().rstrip("|").rsplit("|", 1)[-1].find(NEW) >= 0 for l in rulings_raw.split("\n")))
check("sam_rulings.md: the row is the newest",
      0 <= rulings_raw.find(SLUG) < rulings_raw.find("r-internal-commons-merge-on-cobix-check-sam-2026-11-30"))

receipt = raw(RECEIPT) if os.path.exists(os.path.join(ROOT, RECEIPT)) else ""
check("receipt exists", receipt)
check("receipt inserts the slug ON CONFLICT DO NOTHING", SLUG in receipt and "on conflict (slug) do nothing" in receipt)
check("receipt carries its rollback", "-- ROLLBACK" in receipt and f"slug = '{SLUG}'" in receipt)
m = re.search(r"'decision','(?:[^']|'')*','((?:[^']|'')*)'", receipt)
summary = m.group(1).replace("''", "'") if m else ""
check("receipt summary is at most 400 characters", 0 < len(summary) <= 400)
for part in ("cobi-cto", "<!-- cobix -->", "No blockers", "current head SHA", "intake", "tests", "size guard",
             "Load on the PR branch", "receipt with its undo", "merge", "morning brief", "Only COR waves",
             "other loads and public pages wait for Sam"):
    check(f"receipt summary names {part!r}", part in summary)

bad = [n for n, ok in results if not ok]
for n, ok in results:
    print(("PASS " if ok else "FAIL ") + n)
check("CLAUDE.md links the COR-wave rule in branch_policy", "#every-tracker-pr-sam-2026-11-30" in open(os.path.join(ROOT, "CLAUDE.md")).read() and "COR-wave rule" in open(os.path.join(ROOT, "CLAUDE.md")).read())
print(f"{len(results) - len(bad)}/{len(results)} passed")
sys.exit(1 if bad else 0)
