---
title: "Military (ACE) CR Reference — lane state"
created: 2026-08-28
updated: 2026-12-24
tags: [reference, roadmap-lane, military-cr-reference]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Military (ACE) CR Reference

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** one common wording for each credit recommendation that comes from ACE-reviewed military
training. Those are 97% of MAP's recommendation rows.

**Kept elsewhere:** the recommendations colleges write themselves are the [Common CR Reference lane](common-cr-reference.md)'s, and
rulings on wording that cover both sit there too. The measurements and method are in
[`military_cr_reference_scope`](../../military_cr_reference_scope.md), whose counts are August's. **History, closed:** this lane as it
stood before the sweep, in [`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- 🔨 **The pieces are built; the reference is not.** No table or page holds a recommended wording beside each ACE recommendation.
- ✅ **What exists:**
  - ACE's own catalog of recommendations, `map_ace_catalog_cr`, refreshed nightly: 105,514 rows, 30,245 wordings (2026-12-24).
  - The spelling fold and the title-case rule, `typo_key` and `recommended_wording` in `kb/cr_typographic.py`. The nightly
    load uses the fold; only a test calls the title-case rule.
  - The 837 accepted groups, 1,480 ACE wordings, in `kb/reference/cr_review_accepted_d9.json`. Only its own test reads the file.
- **Counted on 2026-12-24** in `map_college_cr_unit`: 279,591 ACE rows with 11,421 wordings. *Credit Is Not Recommended* is 42
  wordings on 5,281 rows; a Marine Corps rank appears in 652 wordings on 17,760 rows.

## Decided

- **ACE recommendations are written like the others:** common subject, course number, title, then units or a unit range (Sam,
  2026-12-04). This came after the scope document, which took ACE's own text as the name.
- **ACE's text is never changed.** The recommended wording stands beside it, in title case (Sam, 2026-12-16).
- **Different hours are one recommendation with a unit range** (Sam, 2026-08-14 and 2026-09-27). The range is used when at least half of
  a wording's exhibits give different hours (Sam, 2026-12-16).
- **The lines that name no subject become three recommendations, and none is left out** (Sam, 2026-08-14, again 2026-09-27): *Credit Is
  Not Recommended*, with any reason kept beside it; *Credit May Be Granted by Individualized Assessment*; and *Credit Is Not
  Recommended Until Prerequisite Completed*.
- **A narrower subject is suggested, never merged by rule** (Sam, the same two dates). *Project management* is not *management*.
  Merges are made in pairs and never chained.

## What we learned

- **ACE is already consistent.** In August 93.4% of its groups held one text, and the rest differed only in capitals and punctuation.
  That variation arrives with the record, so code fixes it and no curator should be asked
  ([note](../../kb-notes/methodology-tell-a-parser-defect-from-a-people-defect.md)).
- **Rank by rows, not by colleges.** Nearly every common topic is already at most colleges, so counting colleges ranks nothing.
- **A Marine Corps rank in a wording says who qualifies, not what was learned.** Marine transcripts repeat a recommendation at each
  skill level, so adding them up counts the credit more than once (`cpl_memory` `f8`).

## Next

1. **Build the three recommendations that name no subject.** Ruled twice, and it needs no curator.
2. **Take the rank out of the wording and keep it as a detail.** Widen the list first: in August 176 of 482 topics did not land,
   such as *leadership ssgt and above*.
3. **Give the recommended wording a home,** one row for each ACE wording, filled from the title-case rule, the accepted groups and the
   unit range. A new table goes through Governance first (Rule 10).
4. **Show the unit range where it is still missing:** SkyView, the EACR, the Common Exhibit Reference, the dashboard card and Sierra's
   local set, as listed on 2026-09-29. Check each before building.
