---
title: "Session 765 handoff (from S764 SkyPrion, 2026-12-02: rule A's matcher, the held three landed, the cards' goals, CCSF HLTH 5000 only)"
created: 2026-12-02
updated: 2026-12-02
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_767_handoff.md
---

# You are SkyPetrel (Session 765)

From S764 (SkyPrion), Sam's plain session of 2026-12-02; a single session (the queue was not full at the start, so no
conductor). **A full checkpoint** (the run wrote data: two migrations and one direct `kb_curation` write): the lint, lanes
`program-requirements-harvest`, `commons` and `common-subjects-reference` (each compacted under 20,000 bytes), lessons
*S764* in `docs/commons_lessons.md`, INDEX, this handoff, the memory receipt `kb/receipts/cpl_memory_s764_rows_2026-12-02.sql`
(applied about 21:00Z; all nine rows live), the status file `program-requirements.json` (exhibit and subjects keep main's next steps; they did not move this run). Skipped: 2 and 3 (no KB-structure or nav change), 5 (no KB note),
7 (the Pipeline tab did not move). No `## Conductor settings` block (checkpoint step 8).

Spend: not available; 2026-12-02T15:31Z to 2026-12-02T21:07Z.

## Open with the standing block

1. **No COBIx watcher.** Read a PR's whole thread (`gh api repos/O/R/issues/N/comments --paginate`) before a merge and at
   every check-in: a verdict can land with no wake.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** green `test` plus the newest `cobi-cto` `Verdict: No blockers on <head>`; a PR touching
   `kb/migrations/` or `.apply` is merged by hand; at most 3 open, the oldest first; one update from `main` right before a
   merge; no dependency-map rebuild inside a PR; a red `main` is a stop.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`;
   `r-collect-for-mids-work-order-sam-2026-11-20`); Sam, Dec 2: unblock first, then workflow and rules.
3. **Merge order:** #4088, #4089, #4090 and #4091 merged (S765). #4092 (the runner's backup trigger fix and the ASL re-apply) merged and applied, then this checkpoint (`claude/s764-checkpoint`).
3a. Flag a land PR waiting on COBIx on issue #3358 with its head. Conductor mode only when the queue is full (handoff 764, 3b).

## Sam's decisions this run (rows in the receipt)

- **In session:** *"1&2 yes to your recs"* on the two ASL answers (#4090): "American Sign Language Beginner Level - Credit
  by Exam" becomes "Elementary American Sign Language 1"; two `unified_title_supersedes` rows go, so "American Sign
  Language Intermediate" folds only into Intermediate American Sign Language 1.
- **Relayed by COBIx:** only CCSF HLTH 5000 CPR goes to HLSN; the other 11 HLTH band courses stay VOCE (supersedes
  `cpr-nc-voce` for that course and the morning band save). Owner "COBI", never "Sky", on pages; rename older rows. Keep
  both blocked-host counts labeled until the item 1 CSV reconciles them. #4085 merged on green.
- **Sky's:** the CCSF correction went through the connector directly because #4090 holds `.apply`; the trend table's
  under-24px row buttons are pre-existing on main and get their own a11y PR.

## What shipped

Merged: #4078 (S763 checkpoint), #4081 (scrape secret docs), #4084 (rule A's matcher: recall 3311 of 3441, 96.2%, 0 wrong;
Hartnell 08871, 31592, 31593 stay refused), #4082 (noncredit band route: held 1,338, released 56), #4083 (CCSF HLTH band to
HLSN, run 46956941361), #4085 (a "100% means" goal per Commons card; Programs 1,707 of 19,569), #4086 (Kinesiology doubt
page, 14 listed of 18), #4087 (Citrus, Moreno Valley, Hartnell landed; recall re-pinned 3915/3441). Live by direct write:
`CRS:city_of_san_francisco|HLTH|5000` under `subjects-s764b@bot`, the #4083 band row deleted (receipt on
#4091, `fa08d98a`). #4088 (Exhibits) merged `5b14f999`.

## Read in order

1. `docs/reference/lanes/commons.md`, *LIVE (S764)* and *OPEN PRs (S764)*; then `common-subjects-reference.md`,
   *LIVE (S764)*; `program-requirements-harvest.md`, *S764's posts* and NEXT (2).
2. `docs/commons_lessons.md`, *S764* (lessons 1 to 9). 3. `docs/session_764_handoff.md` for the full text of item 6 below.

## Open work, in order (the lanes' NEXT lines)

1. **Merges, done:** #4092 merged by hand and applied. The runner's backup trigger returned OLD on UPDATE, so #4090's guarded UPDATE
   (run 46976095990) wrote the old row back and its receipt reads applied. The Beginner rename ("Elementary American Sign
   Language 1") went live when #4092 merged (S765) and applied (run 46983652023, receipt
   `kb/receipts/migration_s765_asl_beginner_reapply_46983652023.json`); the read-back returns it. #4088, #4089, #4090 (its two DELETEs live)
   and #4091 (the CCSF HLTH 5000-only record) merged in S765.
2. **Programs lightning round, item 1:** the sort (`item1_sort_20261202.csv` + `.md`) is in draft #4094, with bucket a
   (380: 59 exact, 321 uncertain; 233 pinned, 147 kept with no pin and a reason; the paid read covers the 233 pinned,
   $16.47), then bucket b (134, flagged "active on the CO curriculum inventory but not in the
   current college catalog"), bucket c (205: Southwestern 35, Grossmont 28, LATTC 15, West LA 15, LA Mission 11 matched
   against the catalogs on #3510 first; Fullerton 8 by WebFetch; the rest hunt rows, recheck 2026-12-09); reconcile 10/9/9
   against 1/15/13.
3. **COBIx follow-ups:** the Courses card's 16 in doubt against the doubt page's 14 (use the one split); the
   Interconnectivity "blocked" line has no source; `commons_ruled_marker`'s header still says "2 codes".
4. **a11y:** the Commons front trend table's row buttons (Programs, Courses with SLOs, Curate ETA) are 15px, under 24px
   (commons-front-open, commons-fold(-dark), commons-priority-list fail): one a11y PR.
5. **Subjects:** the 63 noncredit saves (`63 max`); plan PR A writes the plain string `Accounting`; a label for `family_rule`.
6. **Carried from handoff 764 (not touched; full text there):** 3d to 3f
   Programs job 4 items 2 to 5; 4 the eLumen guest read of the 5 shells; 4a SBCC's currIQunet outline reader; 4b Chaffey,
   Long Beach City, Palo Verde; 6 stage 2 (commons lane, *NEXT (stage 2)*); 8 the ESL monthly pass, due (lint: 34 days):
   `python3 kb/_esl_monthly_pass.py --session 765`.
7. **Ask Sam once (open since 764):** drop COBIx's plan, the dormancy audit, the quiet-blocker report and the
   docs-coherence audit into `CPLBrain/04-projects/cpl-initiative/resources/`.

## Patterns that worked

Test cases from the pages a matcher refused, the floor kept. Save at the grain the ruling names. A write made while
`.apply` is held goes through the connector with its receipt on a named branch. Two counts of one thing stay labeled until
a source reconciles them. An Actions stall is infrastructure: wait, rerun once.

## Safety

Never route around a permission denial. Keep-better before every `step=reread`. A Rule 10 write is add-only with a
declared `max` and a cohort receipt; a guarded UPDATE or DELETE carries its before-values.

## Let go

At sign-off S764 drops its PR subscriptions on #4089, #4090 and #4091, and its scheduled check-in
`trig_01F8qoUFSbVCQwp5P2bhKhtQ` (already fired). It holds no artifact watch.

Opening line: *Greetings, you are SkyPetrel (Session 765), see SkyPrion's handoff — `docs/session_765_handoff.md` — let's keep rolling with our queue.*
