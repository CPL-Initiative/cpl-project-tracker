---
title: "ESL packaging (the first fold) — lane state"
created: 2026-08-28
updated: 2026-12-25
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# ESL packaging (the first fold)

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** the colleges' English as a Second Language courses fold into a few comprehensive common
courses by level and purpose, with the exceptions Sam ruled apart. It was the first subject packaged this way.

**Kept elsewhere:** Sam's level sets are data, in [`esl_level_sets.json`](../../../kb/reference/esl_level_sets.json). Exhibit titles, such as
*ESL - Foundations* moving to *ESL Multiple Skills*, are the [Common CR Reference](common-cr-reference.md)'s. The fold's story is in
[`ccr_atlas_lessons`](../../ccr_atlas_lessons.md). **History:** this lane as it stood before the sweep, in
[`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- ✅ **Live: 16 common courses hold 3,584 ESL courses** (published file of 2026-12-24). There were 2,300 before the fold of 2026-08-24.
- **The seven comprehensives:** Beginning `ESOL M9168` (1,780 courses) · Intermediate `M9256` (964) · Advanced `M1141` (473) · Vocational
  `M9023` (213) · Civic `M9177` (64) · Enrichment `M1152` (45) · Vocational, Healthcare `M91IL` (29).
- **Six stay apart, by Sam's rulings:** the transfer composition courses `M1205`, `M1239`, `M10KY`, `M10PO` and `M10PN`, and the
  noncredit composition course `M9309`.
- **Three are new since the last pass,** all at Santa Ana: `M1380` *Introduction to Academic Speaking Skills*, `M1381` and `M1382`
  *Beginning* and *Intermediate American English Pronunciation Skills*. The next monthly pass places them.
- **The monthly pass has run three times** (2026-09-27, 10-29, 12-04), and none had anything to place.
- **The saves behind it** (`kb_curation`, read live 2026-12-25): 1,912 rows of the first fold, 31 of the first re-level, and the 148 rows of the
  2026-09-27 sheets still in place. Undo is by cohort, from the receipts in `kb/esl_package_out/` and `kb/esl_sheet_out/`.

## Decided (Sam)

- **The comprehensives are existing common courses, renamed,** never new numbers (2026-08-24).
- **A level comes from the length of the college's own ladder** (2026-08-24). A college with four levels reads 1 Beginning, 2 and 3 Intermediate,
  4 Advanced; one with two reads 1 Intermediate, 2 Advanced. Do not even these out.
- **The statewide standard wins over a catalog's wording.** The nine courses placed higher than their catalog says stay, and nothing is rolled back.
- **A ladder re-level needs two or more member courses that agree.**
- **The noncredit rule covers all noncredit,** *"not just NOCE"*, and reads the state's own credit status for each course: *"You should have data for
  each course as credit or noncredit."*
- **A monthly pass** (item 8, 2026-09-26): a session applies what a level or purpose word places and lists the rest for him.
- **Sessions run the writes** (2026-09-27): *"It's not feasible for me to run one-off procedures like this..."*
- **The level rules are interim until the ESL faculty meet** (2026-08-24): they *"will be a bit messy until SME discussions happen."*

## What we learned

- **Test a signal against the colleges' catalogs before ranking by it.** *Beginning by default* was wrong 76.7% of the time, a bare number 49.2%, and
  a level word 6.2% ([note](../../kb-notes/methodology-calibrate-a-signal-before-you-rank-the-queue.md)). Count only the courses the catalog can decide.
- **Which way it errs matters more than how often.** Of the wrong numbers, 85 sat too low and 9 too high. Too high is the harmful side.
- **A course number is not a level.** Santa Rosa's 700s are the noncredit copy of its 300s. A ladder built on numbers was rejected.
- **Reading 0 to 10 needs three guards:** a level word beats a number, a grade range such as K-12 is no level, and Roman numerals stop at VII.
- **Work out a ladder from every ESL course,** never from the folded ones. A short ladder pushes each step too high.
- **A purpose is not a level.** 45 courses name a level inside Enrichment, Civic or Vocational, and moving them by level loses the purpose.
- **A rule that needs a hand-kept list is usually reading the wrong field.**
- **Count a sheet's item after the items that outrank it.** Item 2 read 102 alone and 6 in place.

## Next

1. **Run the monthly pass when it is due,** after 2027-01-04: the docs check says so (`esl_monthly_pass_due`). Run
   `python3 kb/_esl_monthly_pass.py --session <N>`, then `esl-sheet-apply.yml`, dry run first. It should place the two pronunciation courses by their
   level words and list `M1380` for Sam.
2. **When the ESL faculty meet, bring them the level sets.**
3. **A test for the ladder lengths** worked out from every ESL course. The reader, the sets and the monthly split have theirs.
