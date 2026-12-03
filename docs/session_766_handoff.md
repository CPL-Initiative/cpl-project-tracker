---
title: "Session 766 handoff (from S765 SkyPetrel, 2026-12-02: the runner's UPDATE fix, item 1 in review, Mt. SAC's outlines, the noncredit chip)"
created: 2026-12-02
updated: 2026-12-02
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_767_handoff.md
---

# You are SkyQuoll (Session 766)

From S765 (SkyPetrel), Sam's plain session of 2026-12-02. **A full checkpoint** (the run re-applied a guarded UPDATE
through the migration runner): the lint, lanes `program-requirements-harvest`, `commons`, `nc-learning-partners` and
`library` (each under 20,000 bytes; retired text moved verbatim to `roadmap_archive_8` and `library_lessons_archive_3`),
`docs/reference/data_write_rollback.md` (the trigger fix and its *Follow-ups*), lessons *S765* in
`docs/commons_lessons.md`, one KB note, INDEX, this handoff, the status files `program-requirements.json` and
`course.json`. Skipped: 2 and 3 (no KB-structure or nav change), 7 (the Pipeline tab did not move). Step 10 (the
`cpl_memory` rows) is the conductor's, outside this commit. Step 12 ran `queue_status.py --stamp` without the live
headline or harvest row (no Supabase reads to spare): the Progress view's headline keeps S764's pair of 2026-12-02.

Spend: not available; 2026-12-02T16:30Z to 2026-12-02T22:48Z.

## Open with the standing block

1. **No COBIx watcher.** Read a PR's whole thread (`gh api repos/O/R/issues/N/comments --paginate`) before a merge and at
   every check-in: a verdict can land with no wake.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** green `test` plus the newest `cobi-cto` `Verdict: No blockers on <head>`; a PR touching
   `kb/migrations/` or `.apply` is merged by hand; at most 3 open, the oldest first; one update from `main` right before a
   merge; no dependency-map rebuild inside a PR; a red `main` is a stop.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`;
   `r-collect-for-mids-work-order-sam-2026-11-20`); Sam, Dec 2: unblock first, then workflow and rules.
3. **Merge order:** #4094 (item 1), #4096 (Mt. SAC outlines), #4095 (Library part A), then the Mt. SAC programs-of-study
   PR (`claude/s765-mtsac-pos`) and the noncredit PR A as slots free (`claude/s765-noncredit-mirror-pairs` @ `4586df42`). This checkpoint's branch, `claude/s765-checkpoint`, is
   pushed with no PR; the conductor opens it.

## Decisions this run

- **Sam, Dec 2, 2:36 PM PT:** approved PR C, the Adult Ed page's noncredit changes (`library/adult-ed-cpl-starting-points/`).
- **COBIx's load notes, relayed by Sam ("nothing needed from Sam"):** Mt. SAC's WebCMS outlines (#4096: load flagged,
  courses with no program record kept as `not_in_program_records`) and its programs of study (a new INSERT-only table
  `program_webcms_extract`, `(college, fingerprint)` unique, 284 rows after 9 duplicates collapse, row classes 219 agree,
  6 `coci_award_null`, 44 `award_conflict`, 4 `not_in_coci`, 11 `no_control_number`, with their confidences and flags;
  never writes `program_requirement_records`, `coci_college_programs` or `course_outcomes`; sha256 `38122f19...` checked first).
- **Sam, on #4095:** keep both departures from the Library mock: no Note field in Publish, and the Knowledge Base view
  keeps its magic-link sign-in.
- **The noncredit chip, COBIx's combined note:** Mode of Learning N decides noncredit-sourced; Credit By Exam comes from
  the official CPL type; NCE is not an exhibit filter; the words are "the credit version of this course", never mirror or twin.

## What shipped

Merged: #4091 (`31175562`), #4090 (`0d3d6607`), #4089 (`735eb7a9`), #4092 (`e02e95a0`), #4093 (`9d0b0c78`, the S764
checkpoint). #4090's guarded UPDATE did not take: the runner's backup trigger ended `return old;`, so it wrote the old row
back while the count net and the receipt read applied. #4092 returns OLD on DELETE and NEW on UPDATE (tests 128 of 128 on
local PG16) and re-applied the rename: run 46983652023, receipt
`kb/receipts/migration_s765_asl_beginner_reapply_46983652023.json`, read back "Elementary American Sign Language 1".

## Read in order

1. `docs/reference/lanes/program-requirements-harvest.md`, *S765's posts* and NEXT (2); `commons.md`, *LIVE (S765)* and
   *OPEN (S765)*; `nc-learning-partners.md`, *IN FLIGHT (S765)*; `library.md`, *OPEN (S765)*.
2. `docs/commons_lessons.md`, *S765*; `docs/kb-notes/methodology-a-count-check-cannot-see-an-update-that-changes-nothing.md`.
3. `docs/session_765_handoff.md` and `docs/session_764_handoff.md` for the carried items' full text.

## Open work, in order (the lanes' NEXT lines)

1. **#4094, Programs item 1** (head `ce6dcbdf`, awaiting COBIx's re-review): bucket a 380 (222 pinned; 158 under hunt
   rows: `page_held` 97, `pdf_page_candidate` 29, `other_college_page` 21, `weak_heading` 11); bucket b 134 flagged
   `coci_only_not_in_catalog`; bucket c 187 as 21 hunt rows plus one row for 18 short-listing programs (Irvine Valley,
   Feather River, San Bernardino Valley). Recheck 2026-12-09.
2. **The paid read** (35 sequential runs from `claude/s765-item1-paid-read` on the first 233 pins, $16.47, first run
   46984555809): after #4094 merges, open its records PR; the body lists the 11 `weak_heading` pins it still read.
3. **#4096, Mt. SAC outlines** (2,086 objective rows, 60,655 items, source under `kb/reference/mtsac/`). After merge: a
   live SELECT, commit `kb/course_outcomes/.load` (host `mtsac_webcms`, kind `objective`), a SELECT after, then the
   `kb/cor_routes.json` note. Then the **SLOs** (2,104 outlines, 1,348 with text) as kind `slo` under the same
   `course_code`/`source_url`, own PR. The fetch was at the S765 scratchpad's `slo/mtsac_slos.json`; scratchpads do not
   survive, so re-fetch with `read_slos.py`'s logic (`www.mtsac.edu` is allowed).
3a. **Mt. SAC programs of study, the next PR after #4096:** built on `claude/s765-mtsac-pos` @ `c28c043c`, no PR yet. Dry
   run matches COBIx (293 read, 9 collapsed, 284 to load: 219/6/44/4/11). Two migrations through `.apply`, one per merge or
   apply run: the table `2026-12-02_s765_program_webcms_extract_table.sql`, then the load
   `2026-12-02_s765_mtsac_webcms_pos_load.sql` (`284 max`, read_run 2026120201); the receipt's `live` block holds the
   SELECTs to run before and after. Flag counts that differ from the note (from the COCI export of 2026-06-17 and 400
   record files): top_differs 16 (note 23), approved_in_coci 51 (52), plo_present 45 (46), units_differs 28 (23 when only
   the minimum is compared), plo_text 92 loaded (96 before the collapse). Three hunt rows (award conflict 44, no control
   number 11, gone in WebCMS but Active in COCI 8), recheck 2026-12-09; the governance map dismisses the table with its
   reason.
4. **#4095, Library part A** (`claude/focused-keller-s4nslm`, main merged in, push pending; spec
   `docs/reference/library_mock/` there). Then **part B** from `main`: a migration with `cpl_library_replace_version` and
   `cpl_library_restore_version`, `kb/reference/library_replace_config.json`, the Now/New preview, version history with
   Restore, and the optional "Your edits were saved; the listing was not made" message. COBIx's Film to Video blocker
   is fixed. Sam ruled to keep both mock departures: no Note field in Publish, and the Knowledge Base view keeps its
   magic-link sign-in.
5. **Noncredit chip** (`nc-learning-partners`): open **PR A** when a slot frees (3,738 rows, 104 colleges, bands
   2,354/451/568/365). Flag for COBIx: Mt. SAC EMT 90 / VOC EMT90 scores 100, not the note's 40; Cabrillo ACCT 151A/451A
   sit under BUSI M1020, not M1019; Cabrillo has 142 rows, 77 at 100 ("all 59 at 100" does not reproduce). **PR B**:
   `_build_roep_display.py` and `cpl_pathways.js`, the chip wording above, a pair under 100 adds "Matched by course title;
   the college hasn't confirmed this match yet.", join exhibits by exhibit id too (AP 14A, AP 32A, MUS 57B; Cabrillo 59 to
   62). **PR C** after B: each noncredit program row lists "Exam credit through the credit version of a course" (join
   college + program title; Cabrillo's 12 match, e.g. ACCT 463 through ACCT 163, MAPCBEN-Q-1-001), an "All noncredit
   programs" list per college from COCI (Cabrillo 38 of 80), one hunt row for Cabrillo's 5 exhibits with no articulated
   course; one page and `caep_core.json`, no `commons_data.json`.
6. **Migration runner follow-up:** after an UPDATE file, fail when a backup row still equals its live row (COBIx on #4092;
   `data_write_rollback.md`, *Follow-ups*).
7. **COBIx follow-ups (`commons`):** the Courses card's 16 in doubt against the doubt page's 14; the Interconnectivity
   "blocked" line has no source; `commons_ruled_marker`'s header says "2 codes". **a11y:** the front trend table's row
   buttons at 15px, one PR. **Subjects (`common-subjects-reference`):** the 63 noncredit saves; a label for
   `family_rule` in `commons_subjects.js`; the stray codes' 35 held and 50 under 90; ECONMT and Electricity's
   adult-education codes.
8. **ESL monthly pass, overdue** (lint: 34 days): `python3 kb/_esl_monthly_pass.py --session 766`, then
   `esl-sheet-apply.yml`.
9. **Carried from handoff 764 (full text there):** 3d to 3f (Programs job 4 items 2 to 5), 4 (the eLumen guest read of the
   5 shells), 4a (SBCC's currIQunet reader), 4b (Chaffey, Long Beach City, Palo Verde), 6 (stage 2), 7 (ask Sam once about
   the four COBIx documents for `CPLBrain/04-projects/cpl-initiative/resources/`).

## Patterns that worked

Read a guarded UPDATE's row back; a count cannot see it. A paid read on a sibling branch survives the re-review pushes of
the PR it serves. A finished fourth PR waits ready with its head named. A spec's sample numbers are tested and the
differences flagged, never tuned to.

## Safety

Never route around a permission denial. Keep-better before every `step=reread`. A Rule 10 write is add-only with a
declared `max` and a cohort receipt; a guarded UPDATE or DELETE carries its before-values and a read-back.

## Let go

The conductor names at sign-off the PR subscriptions it drops (#4094, #4095, #4096 and the merged #4089 to #4093), any
check-in, and its artifact watches; this checkpoint holds none.

Opening line: *Greetings, you are SkyQuoll (Session 766), see SkyPetrel's handoff — `docs/session_766_handoff.md` — let's keep rolling with our queue.*
