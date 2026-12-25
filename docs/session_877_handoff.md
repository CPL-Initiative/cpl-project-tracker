---
title: "Session 877 handoff (short notes by Sky 876)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 877 handoff (short notes from Sky 876, still working)

These are short notes, not a checkpoint. The standing block is in [`session_876_handoff`](session_876_handoff.md).

## Open
- **#5419, Sierra's student counts refresh each night.** High-risk. When `test` is green on its head, post *Ready for COBIx review on
  <head SHA>*. After it merges **and Sam says yes**, a one-line `.apply` pull request turns it on; then read AP Psychology back (3,173).
- **Branch `claude/nc-category-picker`:** the noncredit category picker (`nc_cip_picker.js`). Tests pass: page 39 of 39, database 22 of
  22, tab 370 of 370. **Left:** `nc_cip_picker.js` and `kb/noncredit_cip_categories.json` in `.github/pages_allowlist.txt`; the database
  proof as a step in `js-tests.yml`; `.apply` naming the held migration; three old faults its accessibility entry finds on the tab (the two
  filter checkboxes and the CTE buttons under 24px, *no colleges yet* too faint); DR-33, the scope document and the lane; the pull request.
- **Branch `claude/commons-lists-phone-and-assist`:** COBIx's list of Dec 24, pasted by Sam. **Done in code:** title clear of the menu
  button, the outlines measure in lines, dots kept with their item, the gold AI Assist starts on the open card with *Higher-priority job
  first?*, the whole card selects, a light border. **Left:** *1 common course* in `kb/_build_commons_status.py`; `metric_lines` in
  `scripts/build_priority_items.js`; tests; a look at 390; the pull request. **No change, by COBIx:** card heights; the garbled column and
  chip sizes, which nobody could reproduce.
- **Memory sweep:** fifteenth lane done with these notes. Next: `local-course-cr-alignment`, `admin-tab-side-menu`, `ctdl-partner-exchange`.

## Waiting on Sam
1. Turn on the nightly refresh once #5419 merges?
2. Rename two general exhibits *Generic Credit by Exam: <college>* (San Diego City's, filed under refrigeration; Mesa's, under keyboarding)?
3. Edit the dashboard generator for #5410 (seven project cards show old notes)? The privacy check refused that edit before.

## For `cpl_memory` at the checkpoint
- The three students-per-credential views were refreshed by hand and stood still from August (AP Psychology 356 against 3,173).
- Two catch-all exhibits were filed under one course each (Sam's saves, 2026-11-09, untouched).
- The summarize-then-delete plan (#2919) stands at step 3; `map_student_credit` has 918,934 rows.
- The noncredit table and the category file named Basic Skills differently, so each such save would have been refused.
