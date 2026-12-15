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

## Moved from docs/INDEX.md update history (S812 second checkpoint)

- 2026-12-14 (S806 SkyKnot, Sam's session, full checkpoint): Sam's Team Library mock rulings (lane *S806*; four `cpl_memory` rows); #4740, #4741, #4742 merged; #4745 (COBIx's follow-ups) and #4747 (the draft writer's `quiz` and `as_written` flags, one Ask Sierra chip at publish) open; #4748 (`fixes-main`: the missed Dec 13 census reddened `hunt_owner_recheck_test`); Library lane compacted (text to `library_lessons_archive_3`); no KB note; handoff `session_807_handoff.md` (SkyPlover).
- 2026-12-13 (S805 SkyDunlin, Sam's session, full checkpoint at WARN): #4739 (`scripts/cobi_snapshot.js`, a COBI view captured as PNGs and static copies); #4740 (Library Details cleanup, Retire renamed Delete), #4741 (the publish run removes a deleted piece's public folder; COBIx cleared), #4742 (Start a New Document as a filled button); Library lane compacted to 19,970 B; handoff `session_806_handoff.md`.
