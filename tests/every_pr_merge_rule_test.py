#!/usr/bin/env python3
"""The every-tracker-PR merge rule (Sam, 2026-11-30, 1:55 PM PT; confirmed in session) keeps its check, its hygiene,
its tracker-only scope and its three holds ("COBIx's three", Sam, in session, the afternoon of 2026-11-30).

Guards the failure mode: a doctrine edit that drops "No blockers", the cobi-cto login, the marker or the head-SHA
condition would let a session merge any PR on a missing, stale or blocker-listing COBIx comment; one that drops the
hygiene (older SHA, a comment listing blockers, silence, another login) would let the wrong comment count; one that
drops "tracker PRs only" would stretch the rule to a public KB merge; one that drops a hold would let a migration
apply, a delete of college- or person-entered data, or funding figures published to colleges merge without Sam; and one
that brings back an old hold (the merge-button-only reading, a push-triggered load, "Sam merges this rule's PR") would
hold acts Sam put under the check. Each check reads only the rule's own passage, so the internal-merge and
COR-wave text beside it cannot satisfy it.
Run: python3 tests/every_pr_merge_rule_test.py
"""
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SLUG = "r-every-tracker-pr-merges-on-cobix-check-sam-2026-11-30"
ANCHOR = "branch_policy.md#every-tracker-pr-sam-2026-11-30"
RECEIPT = "kb/receipts/cpl_memory_s758_every_pr_rule_2026-11-30.sql"
results = []


def check(name, cond):
    results.append((name, bool(cond)))


def raw(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def passage(rel, start, ends):
    """The rule's passage in a file: from `start` to the first of `ends` after it, whitespace collapsed."""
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
    "branch_policy.md": passage("docs/reference/branch_policy.md", "## Every tracker PR (Sam, 2026-11-30)", ["\n## "]),
    "cobix_pr_loop.md": passage("docs/reference/cobix_pr_loop.md", "- **Every tracker PR (Sam, 2026-11-30",
                                ["\n- **", "\n## "]),
    "conductor_mode.md": passage("docs/reference/conductor_mode.md", "- Every tracker PR may merge", ["\n- ", "\n## "]),
    "sam_rulings.md": passage("docs/reference/sam_rulings.md", '| 2026-11-30 | "yes, that was my ruling"', ["\n"]),
}
CHECK_PARTS = ("cobi-cto", "<!-- cobix -->", "No blockers", "current head SHA")
HYGIENE = (("an older SHA does not count", r"older sha"),
           ("a comment listing blockers does not count", r"(lists|listing) blockers"),
           ("never merge on silence", r"never merge on silence"),
           ("another login is not the check", r"(any other|another) login"))
THREE_HOLDS = ("kb/migrations/.apply", "delete of college- or person-entered data",
               "funding figures published to colleges")
ON_THE_CHECK = ("data loads", "kb_curation", "cpl_memory", "a public page's first go-live")
NOT_HOLDS = ("merge button only", "for that act", "push-triggered", "session's reading", "stays as written", "public pages still wait", "other data loads")

for name, text in SECTIONS.items():
    low = text.lower()
    check(f"{name} has the every-PR passage", text)
    for part in CHECK_PARTS:
        check(f"{name} names the check part {part!r}", part in text)
    check(f"{name}: the gate is `test` green on the current head", "`test`" in text and "current head" in low)
    for label, pat in HYGIENE:
        check(f"{name}: {label}", re.search(pat, low))
    check(f"{name}: tracker PRs only", "tracker prs only" in low)
    check(f"{name}: the public KB repo is outside it", "public kb repo" in low)
    if name == "cobix_pr_loop.md":
        # S763 (Sam, 2026-12-01, 5:17 AM PT): the loop page states the current hold, funding figures only, and
        # leaves the 2026-11-30 record of "COBIx's three" to branch_policy, conductor_mode and sam_rulings.
        check(f"{name}: only funding figures published to colleges wait for Sam",
              "only funding figures published to colleges wait for him" in low
              and "#data-writes-the-safety-nets-sam-2026-12-01" in text)
        check(f"{name}: no stale three-acts hold", "only three acts still wait for sam" not in low)
    else:
        check(f"{name}: only three acts still wait for Sam", "only three acts still wait for sam" in low)
        check(f"{name}: Sam's words, COBIx's three", "cobix's three" in low)
        for part in THREE_HOLDS:
            check(f"{name}: hold {part!r}", part in low)
        check(f"{name}: everything else merges on the check",
              "everything else merges on the green `test` and cobix's check" in low)
        for part in ON_THE_CHECK:
            check(f"{name}: on the check, not a hold: {part!r}", part in low)
    for part in NOT_HOLDS:
        check(f"{name}: no other hold ({part!r} absent)", part not in low)
    check(f"{name}: supersedes the signed-in Commons rule in scope", "supersedes" in low)
    check(f"{name}: a data load still commits its receipt with a one-line undo",
          "data load still commits its receipt with a one-line undo" in low)
    check(f"{name}: the morning brief lists every merge", "the morning brief lists every merge" in low)
    check(f"{name}: no stale confirmation time", "3:20" not in text)
    if name != "branch_policy.md":
        check(f"{name} links the branch_policy section", ANCHOR in text)

policy = SECTIONS["branch_policy.md"]
rulings = SECTIONS["sam_rulings.md"]
for name, text in (("branch_policy.md", policy), ("sam_rulings.md", rulings)):
    low = text.lower()
    check(f"{name}: squash, the merge-read guard and never force-push main are unchanged",
          "squash" in low and "merge-read guard" in low and "never force-push `main`" in low and "unchanged" in low)
    check(f"{name}: the COR-wave rule now governs only how a wave loads",
          "cor-wave rule now governs only how a wave loads" in low)
    check(f"{name}: names the slug", SLUG in text)
    check(f"{name}: Sam's confirmation in his words", "yes, that was my ruling" in text)
    check(f"{name}: COBIx's relay on #4014 and #4011", "#4014" in text and "#4011" in text)
check("branch_policy.md: every PR in this repo, whatever files it changes",
      "Every PR in `CPL-Initiative/cpl-project-tracker`, whatever files it changes" in policy)
for name in SECTIONS:
    check(f"{name}: this rule's own PR is not on the check list", "and this rule's own pr" not in SECTIONS[name].lower())
for name in ("branch_policy.md", "sam_rulings.md"):
    check(f"{name}: Sam merges this rule's PR himself", "Sam merges this rule's PR himself" in SECTIONS[name])
    check(f"{name}: Sam's words, i will merge 4024", '"i will merge 4024"' in SECTIONS[name])
check("sam_rulings.md: he picked the option labeled COBIx's three",
      'he picked the option labeled "COBIx\'s three"' in SECTIONS["sam_rulings.md"])
check("branch_policy.md: a public KB merge stays a hold", "a public KB merge stays a hold" in policy)

claude_raw = raw("CLAUDE.md")
# Sam, 2026-12-01, 5:17 AM PT: only funding figures for colleges wait for him; CLAUDE.md carries the shortened rule
# and its safety nets, and the older passages above stay as the 2026-11-30 record.
NEW = passage("CLAUDE.md", "- **Only funding figures published to colleges wait for Sam (Sam, 2026-12-01", ["\n- **", "\n## "])
check("CLAUDE.md: only funding figures published to colleges wait for Sam", bool(NEW))
for part in ("migration apply", "college- or person-entered data", "backup table", "undo line", "hard stop",
             "morning brief lists any change to people's saves", "#data-writes-the-safety-nets-sam-2026-12-01"):
    check("CLAUDE.md safety net: %r" % part, part in NEW)
merge = passage("CLAUDE.md", "- **Every PR merges on its gates", ["\n- **", "\n## "])
for part in ("cobi-cto", "<!-- cobix -->", "No blockers", "never on silence", "another", "#every-tracker-pr-sam-2026-11-30"):
    check("CLAUDE.md merge rule names %r" % part.replace("\n  ", " "), part in merge)
check("CLAUDE.md hold list: for a tracker PR, only funding figures for colleges wait",
      "for a tracker PR, only funding figures for colleges wait for Sam" in " ".join(claude_raw.split()))
policy_raw = raw("docs/reference/branch_policy.md")
check("branch_policy.md: the Commons section says it is superseded in scope",
      "*Superseded in scope for the merge itself by the every-tracker-PR rule above" in policy_raw)

rulings_raw = raw("docs/reference/sam_rulings.md")
check("sam_rulings.md: the row is the newest",
      0 <= rulings_raw.find(SLUG) < rulings_raw.find("r-cor-wave-merge-on-cobix-check-sam-2026-11-30"))

receipt = raw(RECEIPT) if os.path.exists(os.path.join(ROOT, RECEIPT)) else ""
check("receipt exists", receipt)
check("receipt inserts the slug ON CONFLICT DO NOTHING", SLUG in receipt and "on conflict (slug) do nothing" in receipt)
check("receipt row is proposed", "'proposed'" in receipt)
check("receipt carries its rollback", "-- ROLLBACK" in receipt and f"slug = '{SLUG}'" in receipt)
m = re.search(r"'decision','(?:[^']|'')*','((?:[^']|'')*)'", receipt)
summary = m.group(1).replace("''", "'") if m else ""
check("receipt summary is at most 400 characters", 0 < len(summary) <= 400)
check("receipt no longer says live cpl_memory waits for Sam", "waits for him" not in receipt)
for part in CHECK_PARTS + ("test is green", "Only three acts wait for Sam", "COBIx's three", "migration apply",
                           "delete of college- or person-entered data", "funding figures to colleges",
                           "Tracker PRs only"):
    check(f"receipt summary names {part!r}", part in summary)

# Sam, 2026-12-03, 5:23 and 5:30 AM PT: the verdict carries over a head that only merged main or rebuilt generated
# status files, and a cleared PR merges as it stands. The old exact-head passages stay as the record, marked superseded;
# CLAUDE.md, the Dec 3 section and the rulings rows carry the new rule.
DEC3 = ("r-generated-status-on-main-and-carryover-sam-2026-12-03", "r-merge-cleared-prs-as-is-sam-2026-12-03")
for part in ("`behind`", "never merge `main` in first", "never push to a cleared PR", "collect_hunts.json",
             "rebuilt generated status files", "#ending-the-reviewmerge-loop-sam-2026-12-03", "arrival order",
             "A load runs after the merge"):
    check("CLAUDE.md merge rule (Dec 3) names %r" % part, part in " ".join(merge.split()))
check("CLAUDE.md: one merge bullet, no separate End-the-loop bullet", "End the review/merge loop" not in claude_raw)
dec3 = passage("docs/reference/branch_policy.md", "## Ending the review/merge loop (Sam, 2026-12-03)", ["\n## "])
for part in DEC3 + ("Merge cleared PRs as they stand", "Don't merge main into it first", "Stop pushing to cleared PRs",
                    "Fix blockers only", "Data loads get one test", "the load runs after merge",
                    "`clean`, `unstable` or `behind`", "no cap on open PRs", "the PR's own (non-generated) diff is unchanged",
                    "never force-push `main`", "a red `main` is a stop", "only funding figures published to colleges wait",
                    "a migration PR merges on COBIx's No blockers", "a finding is never an approval", "never merge on silence"):
    check("branch_policy.md Dec 3 section names %r" % part, part in dec3)
check("branch_policy.md: the every-PR section says the Dec 3 rulings supersede its exact-head reading",
      "exact-head reading and \"wait for a new comment\" give way" in policy)
check("branch_policy.md: `behind` no longer gates", "**`behind` no longer gates**" in policy_raw)
for slug in DEC3:
    check("sam_rulings.md: the Dec 3 row %s sits above the vault-rule row" % slug,
          0 <= rulings_raw.find("| `%s` |" % slug) < rulings_raw.find("r-vault-prs-auto-merge-sam-2026-12-03"))
# One cpl_memory row can stand behind two table rows: d-dependency-map-on-main-s683 names both the map rule, which still
# stands, and the cap of three open PRs, which Dec 3 replaced. So a slug may carry the words of the row it means (#5358).
for slug, words in ((SLUG, ""), ("r-cor-wave-merge-on-cobix-check-sam-2026-11-30", ""),
                    ("r-internal-commons-merge-on-cobix-check-sam-2026-11-30", ""),
                    ("d-dependency-map-on-main-s683", "At most 3 open PRs")):
    row = next((l for l in rulings_raw.split("\n")
                if l.startswith("| 20") and "| `%s` |" % slug in l and words in l), "")
    last = row.rstrip().rstrip("|").rsplit("|", 1)[-1] if row else ""
    check("sam_rulings.md: %s is marked Replaced by a Dec 3 ruling" % slug, any(s in last for s in DEC3))
check("sam_rulings.md: #4119's single loop row is gone", "r-end-review-merge-loop-sam-2026-12-03" not in rulings_raw)

wf = raw(".github/workflows/js-tests.yml")
check("js-tests.yml runs this test in shard 1",
      re.search(r"if: matrix\.shard == 1\s+run: python3 tests/every_pr_merge_rule_test\.py", wf))

bad = [n for n, ok in results if not ok]
for n, ok in results:
    print(("PASS " if ok else "FAIL ") + n)
print(f"{len(results) - len(bad)}/{len(results)} passed")
sys.exit(1 if bad else 0)
