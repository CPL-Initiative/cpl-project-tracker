---
title: CPL Project Tracker — Roadmap Archive, part 10
date: 2026-12-15
tags: [archive, roadmap, project-memory, session-history]
related:
  - docs/roadmap_archive.md (part 1)
  - docs/roadmap_archive_9.md (part 9, at the 150 KB archive budget)
status: archive
---

# Roadmap Archive, part 10

Opened on 2026-12-15 (S812's second checkpoint) because part 9 reached the 150 KB archive budget. Text here moved
verbatim from the file it names.

## Moved from lanes/commons.md (S812 second checkpoint)

The #4569 line and Sam's ask of 2026-12-15, as they stood (#4832 then filled the student columns):

**SHIPPED (#4569, 2026-12-11): Clarity's dash redesign and the Path to 2030 chart** (`r-commons-dash-clarity-redesign-sam-2026-12-10`). The S795 NEXT as it stood (the cause, the S795 counts, the build): [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S812 checkpoint)*. **NEXT, top of the queue (Sam, 2026-12-15, end of S812, with a screenshot of the dash's *Credit Recommendations by CCC Discipline* card):** *"check in on the cobi dash and the refresh of the metric tables that seems like it didn't complete. a few of the tables don't have all their data wired in and the gold was supposed to go in favor of blue and the new styling"*. A build, no ask. (a) Fill the four CPL Analytics cards whose student columns read *Not on file yet* (Collaborative vs Local, Discipline, Top 50 Exhibits, Unified Course): `View_StudentAggregatedValues_APIDataset` has no exhibit, collaborative, discipline or course field; `View_StudentDetailsCredits_APIDataset` (staged as `stg_map_student_credit`, loaded nightly into `map_student_credit`) carries ExhibitID at credit-recommendation grain, so count a student once per group from it (a reviewed dedupe, never a credit-rec sum, which double-counts), with `STUDENT_CELL_K` 10 suppression in Python before any HTML; a test. The ruling says data is fixed, never footnoted. (b) Replace the gold on those cards with the blue Clarity specified: `.exhibit-card` (4px `--gold-accent` top border, `--mustard-text` title), `.analytics-export-btn` (the Excel button) and the sort words, all in the dash CSS in `excel_to_dashboard.py`. (c) The Discipline card's *Not Mapped* row is 92.5% of CRs: say why on the card or map them. Change the generator, never the HTML (Rule 1); high-risk (a reviewer-only table feeding a public page), so COBIx reviews it.

The Path to 2030 ruling, as it stood (#4569 merged on 2026-12-11):

**RULED (Sam, 2026-12-10, 5:46 PM PT; confirmed in S793) `r-dash-path-to-2030-goal-rows-by-activity-sam-2026-12-10`: the dash's Path to 2030 chart** picks its `workplan_goals` rows by `activity_id` 3.1.1, 3.1.2 and 3.1.3, never a name substring, and targets each row's 2030 value (goal 250K, stretch 500K), fixed in `excel_to_dashboard.py` (Rule 1) and folded into Clarity's dash redesign PR. #4569 (`claude/s793-path-to-2030`, Clarity 0004 with the chart) is out of draft and in the merge wave (S794). **NEXT:** it merges on a green `test`; then read the dash on Pages.

## Moved from lanes/commons.md (S812 second checkpoint), pointer lines

**S763 and S764 (rulings, PRs #4069 to #4091):** pointer lines verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S778 checkpoint), the pointer lines*.

**Pointer lines moved (S812):** S769's, S777 to S785's and S809's: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S812 checkpoint), pointer lines*.
**LIVE (S779 to S785): Gavilan, Citrus and the Simple Syllabus reader's loads:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S792 checkpoint 2)*.

**Records with no open NEXT** (Course Outline and Catalog Fixes Needed; the Los Angeles district's outlines, #3979 to #3985; the eLumen guest road's first tenants, S756; the Jobs sidebar, #3992, `r-commons-jobs-sidebar-one-name-one-click-sam-2026-11-29`; the Priority List, #4004, guard `tests/commons_priority_list.test.js`; CPL Pathways' Adopt word, #4022; S683 daytime, #3517; M-ID re-clustering Step 1): their pointer lines verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S766 checkpoint), the pointer lines*.

**Pointers moved (S764):** #4047 (the Commons data built on main), S761's hidden-blockers sweep and *NEXT, course outlines (S756)*: verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S764 checkpoint)*.

**Pointers moved (S776 Dec 7):** #3976 and #3978 (the Commons follows the data; `d-census-writes-headline-s755`), the CCR seed re-check and Discipline in doubt, and the Malone-look ruling of S573: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S776 Dec 7 checkpoint), the pointer lines*.

## Moved from lanes/commons.md (S813 checkpoint)

**SHIPPED (#4569, 2026-12-11): Clarity's dash redesign and the Path to 2030 chart** (`r-commons-dash-clarity-redesign-sam-2026-12-10`); Sam's ask of 2026-12-15 and its NEXT as they stood: [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S812 second checkpoint)*. **SHIPPED (#4832, S812; `m-dash-student-columns-filled-s812`): the student columns** on Top 50, Discipline and Collaborative vs. Local, from `map_student_credit` in `excel_to_dashboard.py`: a student is one person at one college; units at *Applied to CPL Plan*, transcribed units at any status; *<10* under 10 students (k=10 in Python). *More than one* rows; discipline also *Credit for Basic Military Service*. Unified Course stays *Not on file yet* (no course identity on student rows). Guard `tests/cpl_analytics_t7_test.py`. **NEXT:** read the cards on Pages after the next `daily-dashboard.yml` run; then, in the generator (high-risk, COBIx reviews), blue for gold (`.exhibit-card` in `EXHIBIT_ANALYSIS_CSS`, `.analytics-export-btn`, the sort words) and the Discipline card's *Not Mapped* row (92.5% of CRs).

**IN REVIEW (#4834, draft, low-risk; S812, `r-commons-rank-and-burndown-eta-sam-2026-12-15`): COBIx's Dec 15 audit built (`handoffs/20261215/sidebar-eta-audit.md`, branch `cobix/handoff-20261215`).** `TAIL_SET_ASIDE` on in `commons_program_records.js` (#4804 changed only its comment, `f-tail-switch-off-until-s812`); test E1 ties it to `kb/_catalog_coverage.py` and the headline's tail (Dec 15: 0 programs left). One `burndown()` for Collect, Curate and new SLO and objective lanes: 14-day done as one total, added and retired apart, and a ratchet: the date never moves later on a day when left fell and nothing was added (`p-eta-mean-of-lumps-drifts-later-s812`; [`methodology-an-eta-needs-a-burndown-and-a-ratchet`](../../kb-notes/methodology-an-eta-needs-a-burndown-and-a-ratchet.md)). **DECIDED** `d-rank-replaces-wave-pillar-order-s812`: a pinned milestone first, then course equivalents freed times readiness, recomputed in `jobItems` every build (`priority_items.json` gains `rank`). The mapped remint pins first when ready M-IDs miss the pinned list (`kb/_mid_mapped_readiness.py` writes the gap: 213 ready not pinned, 141 pinned no longer pass). Rechecks default to the first Monday after the data day. **NEXT:** five older tests (a worker has them); mark it ready; after `commons-data-main.yml` rebuilds, read the live Commons for the pin and the rank lines. Then the SLO lane's hunt set-aside once hunt rows carry course ids; a ranked CTE top-200 builder (none is committed); rerun `mid-outcomes-compare.yml` (1,672 outlines outside its pairs; ready could reach about 845).

## Moved from docs/INDEX.md update history (S812 second checkpoint)

- 2026-12-14 (S807 SkyPlover, Sam's session, light checkpoint): the red main's fix could not reach a green test (#4750: freshen a fixes-main PR on a red main); the census lost its push (#4759: rebuild, never rebase); #4752 and #4753 (My CPL Stories); #4756 and #4757 (the character-reference guard everywhere); four `cpl_memory` rows; handoff `session_808_handoff.md`.
- 2026-12-14 (S806 SkyKnot, Sam's session, full checkpoint): Sam's Team Library mock rulings (lane *S806*; four `cpl_memory` rows); #4740, #4741, #4742 merged; #4745 (COBIx's follow-ups) and #4747 (the draft writer's `quiz` and `as_written` flags, one Ask Sierra chip at publish) open; #4748 (`fixes-main`: the missed Dec 13 census reddened `hunt_owner_recheck_test`); Library lane compacted (text to `library_lessons_archive_3`); no KB note; handoff `session_807_handoff.md` (SkyPlover).
- 2026-12-13 (S805 SkyDunlin, Sam's session, full checkpoint at WARN): #4739 (`scripts/cobi_snapshot.js`, a COBI view captured as PNGs and static copies); #4740 (Library Details cleanup, Retire renamed Delete), #4741 (the publish run removes a deleted piece's public folder; COBIx cleared), #4742 (Start a New Document as a filled button); Library lane compacted to 19,970 B; handoff `session_806_handoff.md`.
