---
title: "The Commons — one tracking system for the common references, and a Commons dash — lane state"
created: 2026-10-18
updated: 2026-12-08
tags: [reference, roadmap-lane, commons, program-requirements, cer, ccr, cr-reference, csr]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
  - "[[program-requirements-harvest]]"
  - "[[cer-procedures]]"
  - "[[skyview-ccr-interface]]"
  - "[[common-cr-reference]]"
---

# The Commons

**What this lane is:** the Program Requirements way of working (procedures that handle the gaps, a Progress dash, a
feedback loop) carried to every common reference, with one look across their dashes and a Commons dash above them.
Sam, 2026-10-18 ~14:28Z, in chat (vault braindump `braindump-2026-10-18-1430-commons-dash-one-tracking-system`;
`cpl_memory` `sam-commons-dash-one-tracking-system-2026-10-18`): *"each of our "common" projects should have the same
approach and tracking and feedback system. Would be nice to get used to the screen appearance and as we make changes to
one, keep the other related dashes aligned... It all needs to culminate in a "Commons" dash that brings all the efforts
together and places them in some order of priority and completion and known issues and settled procedures and..."*

## The pattern, named

Five parts, from Program Requirements: a universe and a definition of complete, versioned procedures, machine checks
on every item, milestones and parts, a run log. The list as it stood: [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*.

## The common references

| Reference | Tab | Lane | Where it stands |
|---|---|---|---|
| Program Requirements (Catalog ROEP) | `#program-requirements` | [program-requirements-harvest](program-requirements-harvest.md) | carries all five parts |
| Common Exhibit Reference | `#credential-reference` | [cer-procedures](cer-procedures.md) | procedures run nightly; the Progress view since S436 |
| Common Course Reference, SkyView | `#unified-courses`, SkyView | [skyview-ccr-interface](skyview-ccr-interface.md) | built and stable; the auditor's receipt on the Pipeline tab |
| Common CR Reference, with its military half | `#cr-reference` | [common-cr-reference](common-cr-reference.md), [military-ace-cr-reference](military-ace-cr-reference.md) | worklist live; the military half scoped |
| Common Subjects Reference (Sam's addition, Sheet 95) | `#canonical-subj4` | [common-subjects-reference](common-subjects-reference.md) | carries all five parts since S425: the Progress view, a procedure per card, the daily scan, the run log |

## Status

**S763 and S764 (rulings, PRs #4069 to #4091):** pointer lines verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S778 checkpoint), the pointer lines*.

**Moved (S774):** S769's Collect-keeps-its-cards paragraph (#4126; `r-sbbar-views-sam-2026-12-03`, guard `tests/commons_collect_view.test.js`), "Sam acted on this" from durable records (#4123, #4124) and S771's Butte outlines and misfiled SBCC rows (#4141): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S774 checkpoint)*. **NEXT (Butte):** the report-ID probe and objectives load through `kb/course_outline_index/.run` (the sandbox cannot reach butte.curriqunet.com).

**Moved (S777):** S776's seven Commons items (#4270 to #4278), #4280 (a job leaves Sam's Priority List when nothing awaits him; `cplCommons.cardFold.v2.priority.cobiWorking`; **DECIDED** the link-blue Prompt Bot button stays, Sam, Dec 6 5:51 PM PT) and #4281 (the live-read-failed line): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S777 checkpoint)*.
**Moved (S779):** the #4313 and #4307 OPEN lines as S778 left them: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S779 checkpoint)*.
**Moved (S778):** #4297's paragraph (a ruled job waits on its PR), S777's Gavilan and Citrus IN PROGRESS block and COBIx's #4281 notes as they stood: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S778 checkpoint)*.
**Moved (S785):** the #4336 and #4306 lines: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S785 checkpoint)*.
**Moved (S783):** the #4326 and #4313 OPEN lines as S779 left them (#4326 merged): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S783 checkpoint)*.
**LIVE (#4307, `4c8ee658`; #4323, `5c24b10e`; S779): Gavilan's PDF outlines loaded.** Read 47839879771, load run
47919429196, receipt `kb/receipts/course_outcomes_gavilan_47919429196.json`: 1,014 inserted (545 SLO, 469 objective),
13 skipped; a live SELECT (21:3xZ) finds 1,014 rows with that read run, all `pdf_outline_read` at confidence 90. The
cut lives in `kb/_course_outcomes_pdf_cut.py`; `commons_cor_still_needed` accepts outlines that print none (Citrus).
The 13 skips (11 C-numbered common courses, SPAN 23, PHIL 23 cut by `pdf_items_cut`) sit on
`hunt-courses-gavilan-pdf-outlines-skipped` (recheck 2026-12-12). Undo:
`select public.course_outcomes_delete_by_flag('pdf_outline_read', true)` (confirms 1,014 ids), then `false`.
**Sam's ruling (Dec 7, 8:20 AM PT, relayed by COBIx on #4307):** Citrus
SLOs on hold; objectives only, from its public CourseLeaf outlines. **LIVE (S782, #4370, #4386): Citrus objectives
loaded,** 972 rows (6,967 objectives at 972 of 1,029 courses, 0 SLOs), load run 48100000869, receipt
`kb/receipts/course_outcomes_citruscollege_48100000869.json` with its live SELECT (ids 116775 to 117746);
`hunt-courses-citrus-objectives-load` retired. **LIVE (S783, #4389, #4390): 29 common-number courses** read from the catalog's C-less addresses, load run 48123222618, ids 117747 to 117775, live SELECT on the receipt; #4390 merged (`ecce8cd5`). **NEXT (Citrus):** 22 codes stay on `hunt-courses-citrus-common-number-404s` (recheck 2026-12-15) with reasons; `hunt-courses-citrus-outline-stubs` (6 pages).
**MERGED (#4418, S785, issue #4409): the Simple Syllabus reader** (`kb/_simple_syllabus_read.py`), one syllabus per course (Sam, Dec 8 PM). Read 48193440338: Cerritos 930 courses (917 with SLOs, 30 with objectives; dry run 947 rows), Fresno City 1,424 (1,421 SLOs, 1,418 objectives; dry run 2,839 rows); person lines cut, `person_free` stops any. **LIVE (#4420 merged 06:30Z Dec 9; #4423 marks the failed run's rollback do-not-run):** Cerritos 947 rows (run 48207785293), Fresno City 2,839 (run 48208170496), live SELECT on each receipt; Cerritos left `queue.json`. `source_kind` admits only course_outline, catalog, other (test 12). Citrus SLOs wait on a CourseLeaf API (Sam, Dec 8, 2:15 PM PT): `hunt-courses-citrus-slos-wait-courseleaf-api`, recheck 2027-03-09.
**Known, not addressed:** the nightly Commons click-through check has failed every night since Dec 1
(`#coci-lookup/list/nomid`, `#exhibits/list/nosubj`); it is a scheduled monitor, not the merge gate. **Needs a
person:** delete the never-merge branch `claude/priority-list-screens` (head 5165a8249) on GitHub.

**Moved (S776 Dec 7):** S774's College Data Collection fold into the Commons (#4188, #4189; `d-cdc-fold-into-commons-sam-2026-12-04`, guard `tests/commons_cdc_fold.test.js`) and S775's header stamp (#4201, #4203 merged): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S776 Dec 7 checkpoint)*. **Sam's call, not session work:** the Phase 1 Dates row-name buttons at 15px wait on his card `q-phase1-row-height-target-size-s757d`.

**Moved (S769):** S766's Priority List LIVE paragraph and its OPEN line (#4100 and #4102 both merged in S768): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S769 checkpoint)*.

**Moved (S766):** S765's runner fix (#4092) and its follow-up, and Mt. San Antonio's outlines (#4096) with the SLOs and programs-of-study plan: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S766 checkpoint)*. **Done (migration runner, S776):** an UPDATE file whose updated rows all stand unchanged rolls back ([`data_write_rollback`](../data_write_rollback.md), *Follow-ups*). **NEXT (Mt. San Antonio):** #4096 merged (S768); confirm its `.load` ran with a live read, then the SLOs and the programs of study (`claude/s765-mtsac-pos`), as the moved text lists.

**NEXT (stage 2, named, not started; COBIx's docs-coherence note):** eight items (`collection_rules.md` the one home of the rules, `holds_registry.json`, the memory load, the dependency map's cron read, area hunt readers, the refusal and round-trip tests, audit fixes 2(c) to 2(g), the quiet-blocker seed rows), verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S769 checkpoint), stage 2*.

**LIVE (#3554, `5a7a6f24`; #3533, Sam's go Nov 19): the CPL Commons front page:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. **NEXT:** the open data questions
on the ask (the 6-college status file against 0 blocked, the kinesiology rulings, the readable-course count, a COCI-only
recount); the generators' `#commons/data` links to `#collect`. Guard `tests/commons_front.test.js`. **DECIDED** `d-commons-front-page-routes-3554`, `d-commons-front-card-layout-3554`.

**LIVE (PR "Commons page clarity", Sam's eleven asks of 2026-11-21):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a per-college credential count for the CDC card's third line; the readable-course count so SLOs and objectives join the collection date; `commons_handover_summary()` carrying the term our reader names.

**LIVE: Needs you, one path per item, a way back, live saves (#3570 `c2ef4ce1`, S687):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (plain session, 2026-11-20)*. Guard `tests/commons_needs_you.test.js`. **DECIDED** `d-commons-needs-you-ranking-s687`.

**Records with no open NEXT** (Course Outline and Catalog Fixes Needed; the Los Angeles district's outlines, #3979 to #3985; the eLumen guest road's first tenants, S756; the Jobs sidebar, #3992, `r-commons-jobs-sidebar-one-name-one-click-sam-2026-11-29`; the Priority List, #4004, guard `tests/commons_priority_list.test.js`; CPL Pathways' Adopt word, #4022; S683 daytime, #3517; M-ID re-clustering Step 1): their pointer lines verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S766 checkpoint), the pointer lines*.

**LIVE: hand it over in place, slice 1 (S692, #3608; S693):** the paragraph and its eight-item NEXT, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*; the pickup: [`reference-commons-hand-over`](../../kb-notes/reference-commons-hand-over.md). **NEXT (1):** find why `handover-try-link` answered 503 to Sam's three presses (read the function's log after the next press, then set or renew `HANDOVER_DISPATCH_TOKEN`).

**RULED (Sam, 2026-11-20): *no longer offered* and hand it over in place:** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S700 checkpoint)*. `r-no-longer-offered-sam-2026-11-20` (nothing is set aside until the term reports and the catalog check exist), `r-hand-over-in-place-sam-2026-11-20`; **DECIDED** `d-college-opens-cdc-panel-2026-11-20`.

**LIVE: Needs an M-ID, the one gap pile, the Closest M-ID column and Assign from the panel (S693, S694):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, with its guards, rulings and three NEXT items.

**LIVE (S723 to S730): the Commons top, Gather, the adapt gather, the folds:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. **NEXT:** the nightly auto combining that reads saved filters (its confidence score first); the SLOs and objectives look-in and the add bars (each a new write surface, Rule 10 a3); mount a list under the trail once one renders into a given container; Subjects, Credit Recommendations and Exhibits on the anchor pattern; Sam's remaining doubt rulings; "Noncredit Course for MUS 15" into the review file's held list; "2 Rename batch" to curator work. ESL: the monthly pass after 2026-11-29.

**LIVE (#3893, S736; S746): the lightning round, `#commons/subjects/rapid`:** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a session-start read of `procedure_note` rows with act true.

**LIVE (#3921, S745): Connections, the outside tools:** the paragraph as it stood, its RULED rows and sketch links named, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** the CVC sketch once Sam sends his saved search; send the three request drafts (vault note of 2026-11-27) on Sam's word; then a partner chip on the live cards.

**LIVE (#3928, S746; #3941, S747): the Commons click-through agrees with the List (#3555):** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** 3 of 13 links fail on main (run 46766627874: `#exhibits/list/left`, `#exhibits/list/nosubj`, `#program-requirements/list/fail`); read that run's `out/commons_clickthrough.json`, fix the landings, and close #3555 once a run comes back clean.

**LIVE (#3981, S755): COR still needed** (`#collect/outlines-blocked`, every college in one group A to M by `kb/_cor_still_needed.py`; the proposed registry values in `cor_needed.proposed_registry` are **not applied**): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S756 checkpoint)*. **RULED** `r-cor-wording-and-cor-still-needed-sam-2026-11-29`, `r-elumen-guest-access-as-delegate-sam-2026-11-29` (COBI may use eLumen's guest sign-in as Sam's delegate; no other bot may).

**LIVE (#3998 to #4042, S757 to S760): the College Collections ETA in one unit and Sam's Phase 1 Dates widget:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S761 checkpoint)*. **Still open for Sam:** the pace rule for a `counting_change` day (*"hold for new instructions"*); the row-name buttons at 15px (`q-phase1-row-height-target-size-s757d`); *Soonest* dates later than *Latest*.

**LIVE: the person-confirmed cleanup (#4016, #4017, #4018, S758; Sam's 6:45 AM PT ruling: no person-confirmed count shown or briefed as success):** the paragraph verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S759 checkpoint)*. A confirm raises the bar to at least `CONFIRM_BAR` 90 (a session pick, open for Sam). **NEXT:** `commons_list.js` still reads pair[1]; `college_briefing.js` and `map_team_queue.js` still say *not yet confirmed*.

**LIVE (#4063, #4064, S762): what Sam ruled shows, and every card reads done of total:** the paragraph and its six NEXT items, verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S779 checkpoint), the #4063 paragraph*; they stand there.

**Pointers moved (S764):** #4047 (the Commons data built on main), S761's hidden-blockers sweep and *NEXT, course outlines (S756)*: verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S764 checkpoint)*.

**NEXT, course outlines (S759):** its five items and holds (Mt. San Antonio's extract arrived, above; North Orange is Sam's), verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. The Default environment allows `portalapi-laccd.elumenapp.com` and eLumen's `bakersfield`, `portalapi-bakersfield`, `api-prod`.

**NEXT, Commons Clarity** (`r-clarity-recs-after-remint-sam-2026-11-28`; item 1 done in #3976): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; items (2) to (4) stand there.

**LIVE, first record: the pile mint** (`LSKL M9004`, S694 #3621, S695 #3626): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; its four NEXT items stand there.

**LIVE: Subjects, by confidence (#3620 to #3771):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; its NEXT (1), derived titles as their own column, stands there.

**LIVE (#3743, #3748, S719): every Commons card but Plan takes the Subjects card's design:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; its NEXT stands there.

**LIVE (S711, S712): outlines to find by hand,** `#collect/slos` (`d-outline-hunt-ranking-s711`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*. **NEXT:** load each outline Sam hands over, rerun the compare and the list.

**Older records, all standing** (S417 to S683): the pointer line and its DECIDED rows, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S746 checkpoint)*. **NEXT:** on the deployed tab, check that a college's `course_outcomes` rows carry its college name; Subjects' 93 stray codes stay with the curator.

**The restricted tables (S660), the College Collections ETA (S661) and the data dashboard NEXT (MIS course matches, COE regional demand, Copper Mountain's `catalog_url`, the College view on Sam's word):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*.

**S680 (2026-11-18), discontinued programs and the Spend line (#3491, #3503):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **RULE (since #4047):** a PR never commits `commons_data.json` or its sidecars; main builds them. **NEXT:** Sam's billing paste after Nov 15; `tests/course_outcomes_objectives_standing_test.py` in `course-outcomes-load.yml` before its load step.

**NEXT (older):** the ASE slice's public copy and the credential bodies after it; the path mock's items (Teach a rule on every reference, the Course auditor's confidence count, the `--cmn` tokens): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*.

**IN PROGRESS: the Common Course Reference tab retires into the Courses List (SkyJujube, 2026-11-04; #2776):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **NEXT:** the ways in, then the auditor's other triage tags as List filters, then delete the tab and its `uc_*` suites. Handoff: `docs/courses_retirement_handoff.md`.

**LIVE: rules G and M last in the confidence scorer, and their apply (S683, #3513; #3529, S688):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** rule G's `--fill-members` dry run, then the apply with `--expect` its own count, committing `kb/coci_minted_courses.json` with the receipt.

**Pointers moved (S776 Dec 7):** #3976 and #3978 (the Commons follows the data; `d-census-writes-headline-s755`), the CCR seed re-check and Discipline in doubt, and the Malone-look ruling of S573: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S776 Dec 7 checkpoint), the pointer lines*.

**DECIDED (S761)** `d-course-key-folded-s761` supersedes `d-course-key-normalized-s648`: [`course_key_collisions`](../../../kb/reports/course_key_collisions.md).

**RULED (Sam, 2026-12-09, about 5:31 PM PT, #4478)** `r-split-catalog-headline-sam-2026-12-09`: the Colleges and catalogs headline reads catalog items (programs and program outcomes) and course outline items (course SLOs and objectives), the pooled figure under them (`catalog_coverage.statewide.split`). Same PR: the Priority List job *Catalog data still to collect* (`catalogdata`), the `stuck` job renamed *Colleges with no course outlines loaded*, with stuck as nothing loaded and no read can run (the builder's `slo_next`), *Catalog websites pre-checked* moved off the card, and *Colleges with every Active program collected* (a college the live census lists nothing for reads 0 left).
