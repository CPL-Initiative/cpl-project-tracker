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
- **#5419, Sierra's student counts refresh each night.** Tests green, *Ready for COBIx* posted. After it merges **and Sam says yes**, a
  one-line `.apply` pull request turns it on; then read AP Psychology back (3,173).
- **#5420, COBIx's list for the lists page** (Sam pasted it Dec 24). Low-risk, merges on green. No change, by COBIx: card heights, and the
  garbled column and chip sizes nobody could reproduce.
- **#5422, the noncredit category picker and its table.** High-risk. Post *Ready for COBIx review on <head SHA>* once `test` is green. It
  names its migration in `.apply`, so it applies on merge; then confirm one save and read it back.
- **#5423, Sierra's course list honors the two set-aside C-ID claims.** High-risk by the derived rule: same Ready line. After it merges,
  read both rows back from `chatbox_college_courses` with no C-ID.
- **Next, asked by Sam on 2026-12-25:** *"Make sure subjects and other blank details cards have numbers."* On `#commons/lists`, seven cards
  show no line under their name: Subjects, Unique SLOs, Unique PLOs, Program PLOs, PPM, Agency Issuers, Training Agencies
  (`PROGRESS` in `commons_canonical_lists.js`), and the last three open to *No numbers set for this list yet* (`KEYS`). Every figure is
  read, never typed. Its own branch, after #5420 merges.
- **Memory sweep:** the student-detail and course-alignment lanes are done with these notes (fifteenth and sixteenth). Next:
  `admin-tab-side-menu`, `ctdl-partner-exchange`.

## Waiting on Sam
1. Turn on the nightly refresh once #5419 merges?
2. Rename two general exhibits *Generic Credit by Exam: <college>* (San Diego City's, filed under refrigeration; Mesa's, under keyboarding)?
3. Edit the dashboard generator for #5410 (seven project cards show old notes)? The privacy check refused that edit before.

## For `cpl_memory` at the checkpoint
- The three students-per-credential views were refreshed by hand and stood still from August (AP Psychology 356 against 3,173).
- Two catch-all exhibits were filed under one course each (Sam's saves, 2026-11-09, untouched).
- The summarize-then-delete plan (#2919) stands at step 3; `map_student_credit` has 918,934 rows.
- The noncredit table and the category file named Basic Skills differently, so each such save would have been refused.
