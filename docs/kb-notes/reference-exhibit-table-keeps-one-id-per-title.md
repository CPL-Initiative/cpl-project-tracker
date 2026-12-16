---
title: Our exhibit table keeps one exhibit ID per college and title, and reads the Articulation College column
created: 2026-12-16
updated: 2026-12-16
tags: [reference, exhibits, map, chatbox-exhibits, counts, discrepancy, funding, sierra]
kb-status: internal
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[docs/reference/lanes/implementation-funding]]"
  - "[[docs/reference/lanes/map-custom-reports]]"
artifacts:
  - chatbox/sync_chatbox_exhibits.py
  - chatbox_exhibits (Supabase)
  - map_colleges (Supabase)
---

# Our exhibit table keeps one exhibit ID per college and title

**Read this first when someone reports that a count of exhibits here disagrees with MAP.** Nothing in this note is
fixed yet. Malone asked for the record on 2026-12-16 and asked that no data source change until the two pulls below are
reconciled: *"your data may be coming from a slightly different data set, so I don't want to make changes there yet."*

## What was measured (2026-12-16)

Malone pulled `View_ArticulatedMAPExhibits_APIDataset` from MAP's custom reporting module at 10:55 AM PT with four
columns (ExhibitID, College, Exhibit Title, Credit Recommendation). It was compared with `chatbox_exhibits` as the
daily build left it at 7:04 PM PT on 2026-12-15.

| | Malone's pull | `chatbox_exhibits` |
|---|---|---|
| Rows read | 365,866 | 365,743 (sum of `rec_count`) |
| Institutions | 110 | 105 |
| College and exhibit ID pairs | 12,829 | 12,346 |

The two hold nearly the same rows and disagree on 483 pairs, every one a pair in MAP that our table lacks. 44
institutions match exactly and 66 differ. The comparison was by exhibit ID per college (a count and a fingerprint for
106 institutions, ID by ID for four); titles and credit recommendations were not compared line by line.

## Cause 1: one row per college and title keeps one exhibit ID (241 pairs, confirmed)

`chatbox/sync_chatbox_exhibits.py` groups the view by (Articulation College, Exhibit Title), the table's unique key,
and stores `ids[0]`, the first exhibit ID in sort order. When a college holds two or more exhibits with the same
title, the other IDs are not stored anywhere. Running that rule over Malone's pull loses 241 IDs (152 college and
title groups hold more than one ID).

The worked example: San Jose City College has three exhibits titled *Google IT Support Professional Certification*
(`MAPICI-CCC5-1-001`, `MAPICI-GISP-1-001`, `MAPICI-GISP1-1-001`). The table keeps `MAPICI-CCC5-1-001`, so a lookup of
`MAPICI-GISP-1-001` finds it at no college.

## Cause 2: the Articulation College column against the College column (242 pairs, inferred)

The sync reads the view's **Articulation College** column. Malone's pull carries **College**. The 242 remaining pairs
appear under College and not under Articulation College. This is an inference: his file has no Articulation College
column to compare. The row counts support it, since his pull has 123 more rows than ours and 242 new pairs would need
at least 242. A pull with both columns settles it.

What only the College column shows:

- Five institutions absent from our table: North Orange Continuing Education (9 exhibits), Launch Apprenticeship (6),
  San Diego College of Continuing Education (5), Calbright College Non-Credit (3), MiraCosta College (1).
- Orange Coast College: 51 exhibits against 5 here; the 46 are apprenticeship exhibits.
- `MAPICI-P-BL-1-001` (the POST basic academy certificate): 25 colleges against 21 here.

This supersedes `cpl_memory` row `f-standalone-nc-still-zero-2026-12-05-s775` in one respect: the three noncredit-only
institutions hold no exhibits under Articulation College, and they do hold exhibits under College.

## A third gap, in the college lookup

`map_colleges` holds one MAP entry for each noncredit-only institution. MAP holds two (*Calbright College Credit* and
*Calbright College Non-Credit*; *North Orange Continuing Education* and *North Orange Continuing Education Credit*).
`map_student_credit` carries student rows under ids 122 (Calbright College Credit) and 131 (North Orange Continuing
Education Credit), which `map_colleges` does not list, so a join through it drops those students. The names for both
ids are in `map_dash_student_totals_daily`.

## What reads the table, so what can run short

- **The funding page's noncredit exhibit counts** (`nc_exh`, through `cpl_funding_nc_counts()`): the channel count
  and, since 2026-12-16, the student-articulation count for NOCE, San Diego Continuing Ed and Calbright. Both are
  floors. An exhibit on a student whose ID the table dropped counts zero colleges; the builder's receipt names those
  IDs each day (*at no college in the exhibit list*).
- **Sierra's exhibit search and college profiles** (`chatbox_exhibits`, `chatbox_college_profiles`).
- **Any count of colleges per exhibit ID or of exhibits per college** drawn from `chatbox_exhibits`.

A count grouped by title (the Exhibit Adoption table, the CER) does not lose anything to cause 1.

## When a discrepancy comes up

1. Ask which column the other count used: College or Articulation College.
2. Check whether the college holds several exhibits under the one title.
3. Check whether the institution is a "... Credit" entry missing from `map_colleges`.
4. Treat MAP as right for a count by exhibit ID until the table stores every ID.

## Not decided

Whether the table should store every exhibit ID, which college column each consumer should read, and whether
`map_colleges` should list both MAP entries. Each changes published counts, so each waits for Malone and Sam.
