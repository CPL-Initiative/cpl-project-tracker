---
title: "Noncredit CIP categories — lane state"
created: 2026-08-28
updated: 2026-12-24
tags: [reference, roadmap-lane, noncredit-cip]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Noncredit CIP categories

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** which of the Chancellor's Office's ten noncredit categories a program belongs to, and what
that means for CDCP eligibility and funding.

**The authority on scope and numbers** is [`noncredit_cip_category_scope`](../../noncredit_cip_category_scope.md); its counts are
August's and were not taken again for this note. **History, closed:** [`cip_crosswalk_lessons`](../../cip_crosswalk_lessons.md), and
this lane as it stood before the sweep, in [`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- 🔨 **Scoped, not built.** None of the five build phases has its file on `main`. What shipped in August was a blanket rule, live for about
  20 minutes and taken back (#1192, #1194).
- ✅ **Where a confirmed category is saved is settled:** its own table (Sam, Sheet 169, 2026-11-07). The migration is written and held in
  `kb/migrations/2026-11-07_nc_cip_category_decisions.sql` until the picker is ready to write to it.
- ⏳ **It waits on Jenni** for the Basic Skills codes, below.

## Decided

- **`32.0111` is for Short-Term Vocational only** (Jenni). ESL, job preparation and some Basic Skills are eligible on other codes.
- **A credit CIP on a Short-Term Vocational program is not an error.** It is the second code, naming the subject. August found 1,789 of
  1,796 already agree with the program's own TOP, so no TOP clean-up is needed.
- **The category is confirmed before CTE is.** CTE decides funding.
- **The final September 2026 CIP Taxonomy is the CTE authority** (2026-11-28), ahead of the July file. For the CTE re-mint, a code marked
  *Both* counts as CTE only on a vocational TOP (Sam, 2026-11-29); ask before applying that here.
- **A proposal says *proposed · COCI has X*,** never *changed from*, which claims a person decided. It is computed, never stored.

## What we learned

- **TOP cannot decide the category,** even when it is right: in August it pointed to one category for 28.8% of programs.
- **Check every pair of a table passed along by hand.** One arrived with its Basic Skills labels shifted by one row.
- **The record may already hold the better signal**
  ([note](../../kb-notes/methodology-the-record-may-already-hold-a-better-signal-than-the-field-you-are-repairing.md)).

## Next

1. **Ask Jenni for the Basic Skills codes and labels.** That answer alone opens phases 1 to 3: the categories as data, the count by
   category, and the picker, whose pull request also applies the held migration.
2. **Then ask her three more:** are `32.0199` and `35.0101`, in use and off her list, allowed; will the second CIP become a COCI field;
   and can a category that is not CDCP be CTE. Phases 4 and 5 wait on the last two.
3. **Do not ship the rule *a noncredit TOP must start with 49*.** It would flag 1,601 programs whose goal is CTE.
