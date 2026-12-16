# Content remint plan: every M-ID with enough samples, strongest batch first (Dec 15, 2026)

COBIx, for Sam's ask of Dec 15, 4:17 PM PT ("plan to do a remint for all the courses where we have sufficient samples of descriptions, SLOs, objectives ... biggest batch with the strongest sampling. should it run in the queue? are we ready?"), his 4:18 PM add ("collaborate with Sky on it and let's have a solid attack") and his 4:22 PM requirement (every remint determination records its evidence, per source, as part of its confidence score; visible on the course card; a test that no remint row ships without its evidence block).

Read-only. Built on origin/main 50263e0154 (Dec 15, 2026, 4:11 PM PT). Nothing was pushed to main, applied, loaded or posted. Scripts and outputs: handoffs/20261215/remint/analysis/ on branch cobix/handoff-20261215-remint.

## What already exists (build on it, don't duplicate)

| Piece | Where | What it gives us |
|---|---|---|
| Outcomes compare (Step 1 of #2962) | kb/_mid_outcomes_compare.py, kb/status/mid_outcomes_compare_2026-12-12.json.gz, workflow mid-outcomes-compare.yml (daily 05:11 UTC and after each Course outcomes load) | Per M-ID class (Confirmed / Split / Merge candidate) at strong / partial / limited; TF-IDF stems of SLOs+objectives, link at cosine 0.30; district guard (one district = one voice); descriptions and titles as second signal |
| Mapped readiness (Sam's Dec 8 bar) | kb/_mid_mapped_readiness.py, kb/status/mapped_remint_readiness.json | Eligibility (credit, no C-ID/CCN carrier, pattern folds applied), bar (>=3 districts, >=25% of eligible members), holds (weak agreement, over-merge, split) |
| Mapped remint, applied Dec 9 | kb/_mapped_remint.py, kb/reference/mapped_mids.json (564 pinned), kb/mapped_remint_out/2026-12-09/, PRs #4443/#4445 | Allocator (kb/_authority_recode_dryrun.Allocator), gates V0-V7, alias map + forwarding, split rehearsal, report |
| Card descriptions carry | kb/_card_descriptions.py | carry() so a re-keyed card keeps its description; flag-based undo |
| Blast radius | kb/_build_remint_blast_radius.py | What one re-key touches |
| Courses confidence rescore (dry) | Courses bot, box: /workspace/commons-bots/courses/courses-card-rescore-dry-run-2026-12-15.md; patch copied to handoffs/20261215/remint/rescore_patch/ | ai-checked state, _load_receipts / _apply_receipts: the receipt-credit rule this plan reuses |
| Sam's Nov 9 rules (#2962 Step 2) | issue #2962 | Keep M-ID ids stable; splits/merges are undoable re-keys, never a from-scratch remint; show Sam only disagreements, about 6 at a time |

No open PR or Sky session note has remint work in flight: open PRs are #4887 and #4726 (neither remint); session notes 817-819 say "no re-mint".

## 1. Sufficient sampling: how measured

Unit: one M-ID (current group). Counted members = eligible courses per kb/_mid_mapped_readiness.py (credit, no C-ID/CCN, pattern folds applied; noncredit and carriers stay members but are not scored). For each member:
- Description: a member description of 60+ characters in unified_courses_member_desc.js (not the legacy marker).
- SLOs / objectives: the kind present in the committed reads under kb/course_outcomes/ (the compare's own reader).
- Outline text: the compare's "enough text" (2+ statements and 12+ stems after boilerplate), SLOs or objectives.

Universe (script analysis/sample_by_mid.py over unified_courses_members.js generated 2026-12-16 00:03 UTC = Dec 15, 4:03 PM PT): 41,471 M-IDs with an eligible member; 90,069 eligible courses; 84,803 with a description, 39,347 with SLOs, 31,398 with objectives, 29,785 with all three, 38,577 with enough outline text. (Different universe from the 88,736 courses on programs Active in COCI that the Courses data card shows: this one is every eligible M-ID member.)

Why not "80% with all three": among the 5,415 M-IDs at 3+ colleges, only 381 have 80%+ of members with all three (analysis/dist.py). Descriptions are near-universal (median 100%); objectives are the binding source (only 69 colleges have objective reads; median member share 33%). So the bar is on outline text from independent districts, with descriptions required, and all-three reported per group as evidence, not as the gate.

## 2. Tiers (analysis/tiers.py; source files above)

| Tier | Rule | Groups | Courses | CTE | Non-CTE (GE/transfer) | TOP not in table | Members with outline text | With all three | Already pinned mapped |
|---|---|---|---|---|---|---|---|---|---|
| 1 Strong | 5+ colleges; outline text from 5+ districts AND 50%+ of members; descriptions 80%+ | 558 | 9,892 | 309 | 196 | 53 | 6,145 | 4,625 | 210 |
| 2 Good | 5+ colleges; meets Sam's Dec 8 bar (3+ districts, 25%+), not Strong | 1,138 | 14,140 | 556 | 481 | 101 | 6,509 | 5,046 | 307 |
| 3 Thin | 5+ colleges; below the bar | 926 | 10,462 | 408 | 375 | 143 | 2,984 | 2,446 | 47 |
| 4 Small | 3-4 colleges | 2,793 | 10,636 | 1,377 | 1,136 | 280 | 4,938 | 3,878 | 0 |
| 5 Too few | 1-2 colleges (not remintable by sampling; merge-candidate source later) | 36,056 | 44,939 | 20,911 | 11,947 | 3,198 | 18,001 | 13,790 | 0 |

Tiers 1-3 = the 2,622-M-ID pool in kb/status/mapped_remint_readiness.json. Every tier spans 115 colleges. CTE = the modal member TOP code's CTE flag in kb/reference/top_categories.json; "TOP not in table" = modal TOP code absent from that table.

Threshold choice (sensitivity, Strong count / Good count): 4 districts & 50%: 812 / 884; **5 & 50%: 558 / 1,138**; 5 & 60%: 343 / 1,353; 6 & 50%: 399 / 1,297; 5 & 40%: 709 / 987. 5 districts / 50% is where the median member of a Strong group has outline text (so a split can be argued from text, not one college's suite) and it is 2x Sam's Dec 8 district floor, which matches "strongest". Going to 60% halves the tier for little gain.

How the compare reads the Strong tier (mid_outcomes_compare_2026-12-12): Split limited 305, Confirmed partial 137, Split partial 73, Confirmed limited 41, Split strong 2. Readiness states: ready 203, held weak agreement 295, held split 49, held over-merge 11.

## 3. Batch 1 (analysis/batch1b.py, list in analysis/batch1.json)

Strong tier minus two carve-outs:
- 21 groups / 355 courses: Dance (DANC) and Fine Arts General (TOP 1001.00/1008.00), off per Sam's standing rule for the CTE remint list.
- 94 groups / 1,804 courses with members under the pending subject rulings (KIN 39 groups, ART 66, CHICANO 2; overlapping), held until those rulings land.

**Batch 1 = 443 M-IDs, 7,733 eligible courses, 115 colleges; 266 CTE, 142 non-CTE, 35 TOP not in table; 159 already pinned mapped.**

What the remint does to each (compare class x readiness state):
| Action | Groups | Apply rule |
|---|---|---|
| A Confirm and pin as mapped (ready, outcomes confirm) | 105 | applies in the batch PR: no id change, pin + evidence |
| B Ready by the bar but the compare reads a split | 44 | evidence only; held for review (no pin change for the 159 already pinned) |
| C Split proposal, strong or partial | 46 | re-key dry run with the Allocator; applies only if the evidence rule in Decision 2 passes |
| D Limited split (outcomes alone) | 216 | evidence only; review queue, never auto-applied (the compare's rule: an SLO never overrides on its own) |
| E Held, outcomes confirm | 32 | evidence only; re-read agreement after the reads refresh |

Merges (857 merge candidates statewide in the compare) are out of batch 1: splits and confirms first, merges in batch 2 with the same evidence block.

Top 20 batch-1 groups by eligible courses:
| M-ID | Title | Courses | Colleges | Districts w/ text | % text | % all 3 | TOP | CTE | State | Compare | Pinned |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ENGL M1113 | Introduction to African American Literature | 90 | 71 | 27 | 59 | 47 | 1501.00 | non-CTE | held weak | Split limited | no |
| HIST M1129 | History of California | 76 | 74 | 31 | 53 | 39 | 2205.00 | non-CTE | held weak | Split limited | no |
| FREN M1035 | Elementary French 1 | 65 | 50 | 21 | 58 | 37 | 1102.00 | non-CTE | held weak | Split limited | no |
| REAL M1040 | Real Estate Principles | 64 | 64 | 29 | 66 | 52 | 0511.00 | CTE | ready | Confirmed partial | yes |
| ETHS M1065 | Introduction to African History | 63 | 46 | 18 | 62 | 49 | 2205.00 | non-CTE | held weak | Split limited | no |
| ANTH M1101 | Magic, Witchcraft, and Religion | 62 | 62 | 25 | 65 | 50 | 2202.00 | non-CTE | ready | Split limited | yes |
| SLNA M1028 | American Sign Language I (Module A) | 61 | 56 | 24 | 54 | 43 | 0850.00 | non-CTE | held weak | Confirmed limited | no |
| HUMA M1110 | World Religions | 60 | 59 | 23 | 63 | 47 | 1510.00 | non-CTE | held weak | Split limited | no |
| SLNA M1033 | American Sign Language 2 (Module A) | 58 | 53 | 23 | 53 | 41 | 0850.00 | non-CTE | held weak | Split limited | no |
| REAL M1014 | Legal Aspects of Real Estate | 57 | 57 | 27 | 68 | 51 | 0511.00 | CTE | ready | Confirmed limited | yes |
| BIOL M1214 | General Microbiology and Public Health | 55 | 51 | 20 | 75 | 56 | 0403.00 | non-CTE | held split | Split limited | no |
| REAL M1032 | Real Estate Finance | 55 | 55 | 26 | 73 | 49 | 0511.00 | CTE | ready | Confirmed partial | yes |
| ETHS M1060 | African American Studies | 55 | 50 | 19 | 53 | 40 | 2203.00 | non-CTE | ready | Confirmed partial | yes |
| BIOL M1126 | Marine Biology (Non-Laboratory) | 54 | 52 | 25 | 61 | 44 | 0401.00 | non-CTE | held weak | Confirmed partial | yes |
| BUSI M1082 | Payroll Tax Accounting with Accounting Software | 54 | 53 | 23 | 61 | 39 | 0502.00 | CTE | ready | Confirmed partial | yes |
| REAL M1012 | Appraisal 2: Residential Real Estate Appraisal | 52 | 45 | 21 | 71 | 50 | 0511.00 | CTE | ready | Split limited | no |
| BUSI M1420 | Principles of Marketing | 50 | 50 | 21 | 74 | 54 | 0509.00 | TOP n/a | ready | Confirmed partial | yes |
| REAL M1038 | Real Estate Practice | 49 | 49 | 26 | 63 | 39 | 0511.00 | CTE | ready | Split limited | yes |
| PHIL M1109 | Philosophy of Religion | 48 | 43 | 21 | 67 | 52 | 1509.00 | non-CTE | held weak | Confirmed limited | no |
| SLNA M1036 | American Sign Language 3 (Module A) | 46 | 43 | 22 | 63 | 41 | 0850.00 | non-CTE | held weak | Split limited | no |

Titles are the compare's display titles; several (ENGL M1113 at 71 colleges, ANTH M1101 at 62) read as one member's title on a broad group, which is exactly what a content remint should split or retitle. (CTE flag missing for 0509.00 because top_categories.json lacks that code: a small data gap, listed in section 4.)

## 4. Readiness: not ready to apply; ready to start the batch-1 dry run now

Method that exists: similarity scoring (compare), district guard, bar and holds (readiness), stable-id re-keys with Allocator, alias map, forwarding, V-gates, rehearsal, description carry, blast radius, receipts and flag undo. Reviewer: Sam for disagreements (Nov 9 rule), COBIx verdict on the apply PR (high-risk: writes identity data).

Blockers to the apply (each is built in the dry run unless marked Sam):
1. **Evidence block and composed confidence don't exist** (Sam, 4:22 PM). The compare blends SLOs and objectives into one vector; there is no per-source sub-score, no receipt per source, no TOP/CIP, units or program-outcome signal, and no card display. Build in the dry run.
2. **Receipt-credit weights wait on Sam** (Courses rescore asks, still open): partial credit 0.75, and whether the Nov 24 bulk confirm by subject code (1,309 of 1,320 filings in a minute) counts as a human confirm. The evidence composer needs both; the dry run can carry the weight as a parameter.
3. **Committed reads lag the live outcomes table**: 1,672 outlines the compare read live are not in the committed reads (1,029 M-IDs; 307 ready M-IDs) per mapped_remint_readiness.json. Every sub-score must come from committed reads with a receipt, so refresh the committed reads (or have the builder take the compare's links) before the scored run. Hunt row hunt-courses-outlines-not-in-pairs already tracks it.
4. **Pending subject rulings** (KIN to KINE, ART to ARTS, CHICANO to ETHN): 94 Strong groups carved out of batch 1 until Sam rules (Sam).
5. **Pinned list drift**: 564 pinned vs 636 ready now; 213 ready not pinned, 141 pinned not ready (mapped_remint_readiness.json pinned). Batch 1 must say per group whether the pin stays, joins or is questioned; never unpin silently.
6. **Split apply rule** (Sam, Decision 2): 306 of batch 1's 443 groups read as splits in the compare (44 ready-but-split, 46 strong/partial, 216 limited); without a rule, all go to Sam about 6 at a time (about 51 sittings).
7. Small data gaps, non-blocking: 35 batch-1 groups have a modal TOP code missing from top_categories.json (1004.00 in 15 groups, 0508.00 in 4, 0509.00, 0506.40 and 3020.20 in 3 each, others 1-2); PLOs exist only in program records (Program outcomes 5,182 items on the Collect card), so the program-outcome source will be sparse and must show its own count.
8. No migration needed if the evidence ships as committed JSON the card reads (recommended). A Supabase column would add a migration and high-risk review for no gain now.

Not blockers: C-ID/CCN exclusion and noncredit exclusion are already in the eligibility code; crnc_mirrors pairs are untouched (credit-only scope).

**Verdict: not ready for batch 1's apply. Ready for batch 1's dry run today** (blockers 1, 3, 5, 7 are dry-run work; 2, 4 and 6 are Sam's three answers below).

## 5. Queue or not

Recommendation: **a bounded one-off build outside the nightly queue first, then event-driven via the existing workflow chain, never the nightly LLM queue.**
- The scoring is deterministic Python on committed files, no model calls: my full-universe sampling pass (41,471 M-IDs, members + descriptions + all committed outline reads) ran in 98 s on the box; the compare's daily workflow does the same class of work. Cost per batch: about $0 in reads and minutes of CI.
- The nightly CPL queue (docs/routines/cpl_queue_prompt.md, tail mode since Dec 13) is a model-run collection session with $40-per-college paid-read limits; a remint is not collection and would spend session context for nothing. Sam's tail-mode rule also puts new job types in bounded builds first.
- Sky's cost: one session to build the dry run (estimate: one normal session, similar to the S786 mapped remint, #4443/#4444), one for the apply PR after Sam's answers.
- Optional AI second read of the 216 limited splits (to draft the reviewer's one-line why): about 8k tokens per group read (members' titles, descriptions and SLO lines trimmed) = about 1.7M tokens for batch 1. Estimate is group size x 500 chars x ~10 members + prompt, not measured. Only if Sam wants it; the evidence block alone may be enough.
- After batch 1: re-score is event-driven (after Course outcomes load -> MID outcomes compare -> evidence rebuild); a group crossing into Strong surfaces as a dry-run PR when 25+ groups are new (same trigger size as the program tail rule), never an unattended apply.

## 6. Sam's decisions (only the true ones)

1. **Tiers and batch 1**: Strong = 5+ colleges, outline text from 5+ districts and 50%+ of members, descriptions 80%+; batch 1 = 443 M-IDs / 7,733 courses (Strong minus Dance/Fine Arts General and the 94 pending-subject groups). Recommended: yes.
2. **When a split applies without you**: a split applies in the batch PR only when the outline groups each hold text from 2+ districts AND a second independent source (description or title) separates the same way at partial or better, AND the evidence confidence is 85+. Outline-only (limited) splits go to the Commons review about 6 at a time. Recommended: yes. Today's count: 46 strong/partial split proposals could qualify; 216 limited go to review.
3. **Receipt credit** (already asked by Courses): 0.75 for an AI-checked value with a receipt and a passed check; the Nov 24 bulk subject-code confirm counts as human for subject/discipline evidence only, not as a grouping ruling. Recommended: yes to both.
(Pending subject rulings KIN/ART/CHICANO are already in Sam's queue; answering them releases the 94 groups to batch 1b.)

## 7. Spec for Sky

See handoffs/20261215/remint/FOR_SKY.md on branch cobix/handoff-20261215-remint (also on the box at /workspace/cobix/notes/20261215-remint-FOR_SKY.md).
