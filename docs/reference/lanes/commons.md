---
title: "The Commons — one tracking system for the common references, and a Commons dash — lane state"
created: 2026-10-18
updated: 2026-12-26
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
| Common Course Reference: SkyView, the Courses List | SkyView, `#commons/lists/courses` | [skyview-ccr-interface](skyview-ccr-interface.md) | built and stable; the auditor's receipt on the Pipeline tab |
| Common CR Reference, with its military half | `#commons/lists/crs` | [common-cr-reference](common-cr-reference.md), [military-ace-cr-reference](military-ace-cr-reference.md) | worklist live; the military half scoped |
| Common Subjects Reference (Sam's addition, Sheet 95) | `#commons/lists/subjects` | [common-subjects-reference](common-subjects-reference.md) | carries all five parts since S425: the Progress view, a procedure per card, the daily scan, the run log |

## Status

**LIVE (S879, Dec 25 and 26, 2026; Sam: *"Let's call it College Collections."*): College Collections (CC), the one Commons view, at `#commons`.** Steps 0 to 8 of the PR order are merged, [#5476](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5476) to [#5507](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5507): [plan](../../plans/college_collections_plan.md) · [brief](../../plans/college_collections_brief.md) · [lessons](../../college_collections_lessons.md). The build log, step by step, and the lists' look and AI Assist before it (S872 to S877): verbatim in [`roadmap_archive_12`](../../roadmap_archive_12.md), *Moved from lanes/commons.md (S879 checkpoint)*. What stands:

- **The files.** `commons_canonical_lists.js` draws the lists, AI Assist and the job rounds; `commons_jobs.js` is the one job table; `commons_addresses.js` the one table of old addresses (20 of 20 read on the live site, Dec 26); `commons_front.js` holds the model, the Collect bar and a course's panel.
- **Every link is held.** `tests/cc_link_map.test.js` says where each one ends; `scripts/commons_clickthrough.js` presses 66 every night; `scripts/commons_clickthrough.json` says what each key number opens. A new number or link with no rule fails.
- **The jobs.** AI Assist hands a job to its area's bot (*Open <area> bot* beside *Copy prompt*), or works it in a round of ten; a save goes where that job's rulings go, with its undo. The Priority List's order (stages, gates, ranking; [`roadmap_archive_10`](../../roadmap_archive_10.md)) lives in `scripts/build_priority_items.js`.
- **RULED (Sam, 2026-12-25, `r-skyview-stays-sam-2026-12-25`): SkyView stays,** *"just in case it comes up as a linked view."* Default, his to change: *Open in SkyView* moves to CC's Courses list when the old one goes.
- **BUILT (S879): retirement item 14. The old Subjects page's work is in the Subjects card, and the page is gone.** *Local subject codes* (`#commons/lists/local_codes`, 10,373 rows, one for each college and code) reads each college's file by the codes round's own rule (`localCodes` in `commons_jobs.js`), so its open rows are the ones the round asks about. `/under/<COMMON>` and `/at/<college>[/<CODE>]` filter exactly, and a code's details list the courses its college files under it. The round (`#commons/lists/subjects/job/codes/<CODE>, <College>`) files a common subject, corrects a name or marks *not a subject*, all on `SUBJ:<college>|<code>|credit` rows; *not a subject* clears a saved name, which the daily build would read first. A common subject's details say what the Minimum Qualifications handbook asks (`kb/status/mq_view.json`: the degree, the Title 5 rule, what to look at), five filters show those subjects, and the 114 noncredit titles are `#commons/lists/noncredit_titles`. Every old address lands on one of these (`commons_addresses.js`). Guards: `tests/cc_local_subject_codes.test.js`, `tests/cc_code_courses.test.js`, `tests/cc_subject_handbook.test.js`, (S2) in `tests/commons_job_round.test.js`, `tests/old_addresses_land.test.js`.
- **Codes whose name points elsewhere** (`…/job/codenames`): a round and a filter for codes whose printed name another common subject holds at 3 times as many colleges (97 on 2026-12-26).
- **BUILT (S879): item 15, part 1, the course editor,** a round of its own at `#commons/lists/courses/job/course/<number>` (`ROUNDS.course` in `commons_jobs.js`). A common course is found by its number or by words in its title; its common subject is kept, moved or joined by a second one, and an M-ID's name corrected, on the rows the old card writes. A save stops if someone saved meanwhile; Undo puts the earlier value back. The 10 MB `unified_courses_data.js` loads only on a look-up. Guard: `tests/cc_course_editor.test.js`.
- **NEXT, in order:** item 15's part 2 (the old card, `ccCard` in `coci_lookup.js`, loses its edits and links there) and part 3 (Gather moves to Collect), then item 12; a PR that retires the two data outputs no page reads now (`kb/status/statewide_code_courses/`, `kb/status/subject_title_guesses.json`); a database guard on Undo (COBIx on #5482; needs Sam's Governance ok).
- **No rush:** Sam's look at the underline trial and the light selected box on the live page; the broad partner names that may repeat a catalog entry under another name need a person's match.

**LOCKED (Sam, 2026-12-19, S844, #5140): the legacy Commons views retire into the one view.** The plan, its dependency audit and the PR order: [`docs/reference/commons_views_retirement_plan.md`](../commons_views_retirement_plan.md). Items 1 to 11 and 13 are done; 12 (exhibit filters and the CER tab), 14 (the old Subjects view) and 15 (a course's Rename, Set the discipline, Confirm) are left. **DECIDED, still in force:** `commons_save.js` is the one save path, where a person outranks a bot and `sam-rulings-s<N>@bot` counts as a person; Undo takes back only the reviewer's own rows, and a CR confirm is changed with Edit; an assisted save also files `_ASSIST::<tab>::<key>`, never under `_CANON_SUBJ4::`; a group needs a signal from its own tab, never shared words alone. The build log (P0.1 to item 11) is in the archive above.

**Gone with the old front page (#5507, Dec 26):** the front page (#3554), its eleven clarity asks and what Sam ruled on each card (#4063), *Needs you* (#3570) and the Priority List's own sidebar (#4937). Their paragraphs, verbatim, stand in the archives these lines named, and the lines themselves, with the open data questions that outlive the page, in [`roadmap_archive_12`](../../roadmap_archive_12.md), *S879 checkpoint*: [`roadmap_archive_8`](../../roadmap_archive_8.md) (*S763*, *S755 checkpoint*), [`roadmap_archive_9`](../../roadmap_archive_9.md) (*S779*), [`roadmap_archive_10`](../../roadmap_archive_10.md) (*S865*) and [`roadmap_archive`](../../roadmap_archive.md) (*plain session, 2026-11-20*).

**LIVE (#5102, S840): the Canonical Lists view** at `#commons/lists` (`commons_canonical_lists.js`, fourteen tabs, one per canonical list, each naming its source), and S842's Subjects tab (#5130 merged; #5131 closed without a merge): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT:** the drafted descriptions, PLOs and skills for the other thirteen tabs; then the next list Sam picks.

**LIVE (S826, S827): the approved table header across the Commons** (centered, the light blue band, three presses a column): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT:** the funding table (`cpl_funding.js`, high risk, waits on COBIx's verdict).

**LIVE (#4949, S823): the Interconnectivity card:** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT** stands there: item 2 (the CurrIQunet census reader on the public report URL; Victor Valley, Napa Valley and Copper Mountain outlines; the Ohlone capture); item 3 HELD until the COMIS fetch retries a timed-out download.

**IN FLIGHT (S823): the Credentials card's four rulings** (#4950, #4953, #4955, #4956; branch `claude/credentials-card-rulings-s823`): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT:** receive the card worker, verify, open its PR.

**LIVE (#4923, S819): Disciplines to confirm:** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT** stands there: the daily audit's scores and count; COBI files KIN to KINE, ART to ARTS, CHICANO to ETHN.

**RULE (Sam, 2026-12-16; #4935): a hunt row is added or folded, never rewritten;** `kb/hunt_rows.py` is the writer and `tests/hunt_rows_no_rewrite_test.py` the guard: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*.

**Moved (S774):** S769's Collect-keeps-its-cards paragraph (#4126; `r-sbbar-views-sam-2026-12-03`, guard `tests/commons_collect_view.test.js`), "Sam acted on this" from durable records (#4123, #4124) and S771's Butte outlines and misfiled SBCC rows (#4141): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S774 checkpoint)*. **NEXT (Butte):** the report-ID probe and objectives load through `kb/course_outline_index/.run` (the sandbox cannot reach butte.curriqunet.com).

**Pointer lines moved (S812, second checkpoint):** S763 and S764's, S812's first move, S779 to S785's loads, *Records with no open NEXT*, and S764's and S776's moved pointers, none with an open NEXT: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S812 second checkpoint), pointer lines*.

**Moved (S821 checkpoint):** the dash paragraph (#4569, #4832, #4837, #4838), the #4834 rank-and-ratchet paragraph (with #4839, merged `9f0d0279`) and the S809/S811 public-names paragraph, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S821 checkpoint)*. Their NEXTs stand there: the cards on Pages in Light and Dark, `pinned.ready_not_pinned` in the readiness file, the first rebuild's `--scrub` notices.

**Pointer lines moved (S821 checkpoint):** S811's blank descriptions, S776's College Data Collection fold, S766's runner fix and Mt. San Antonio, and S723 to S730's Commons top, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S821 checkpoint), pointer lines*, each with its NEXT (the 164 public outlines, the Mt. San Antonio SLOs and programs of study, the nightly auto combining).

**Moved (S822 checkpoint):** #4920's course-card rescore (85 or higher 9,204 on main; the rendered card and `npm run a11y` not verified), the Path to 2030 chart ruling and the split catalog headline ruling, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S822 checkpoint)*.

**Pointer lines moved (S822 checkpoint):** COR still needed (#3981), the course-key fold (S761) and the restricted tables and data-dashboard NEXT (S660, S661), verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S822 checkpoint), pointer lines*.

**NEXT (stage 2, named, not started; COBIx's docs-coherence note):** eight items (`collection_rules.md` the one home of the rules, `holds_registry.json`, the memory load, the dependency map's cron read, area hunt readers, the refusal and round-trip tests, audit fixes 2(c) to 2(g), the quiet-blocker seed rows), verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S769 checkpoint), stage 2*.

**LIVE: hand it over in place, slice 1 (S692, #3608; S693):** the paragraph and its eight-item NEXT, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*; the pickup: [`reference-commons-hand-over`](../../kb-notes/reference-commons-hand-over.md). **NEXT (1):** find why `handover-try-link` answered 503 to Sam's three presses (read the function's log after the next press, then set or renew `HANDOVER_DISPATCH_TOKEN`).

**RULED (Sam, 2026-11-20): *no longer offered* and hand it over in place:** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S700 checkpoint)*. `r-no-longer-offered-sam-2026-11-20` (nothing is set aside until the term reports and the catalog check exist), `r-hand-over-in-place-sam-2026-11-20`; **DECIDED** `d-college-opens-cdc-panel-2026-11-20`.

**LIVE: Needs an M-ID, the one gap pile, the Closest M-ID column and Assign from the panel (S693, S694):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, with its guards, rulings and three NEXT items.

**LIVE (#3893, S736; S746): the lightning round, `#commons/subjects/rapid`:** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a session-start read of `procedure_note` rows with act true.

**LIVE (#3921, S745): Connections, the outside tools:** the paragraph as it stood, its RULED rows and sketch links named, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** the CVC sketch once Sam sends his saved search; send the three request drafts (vault note of 2026-11-27) on Sam's word; then a partner chip on the live cards.

**LIVE (S879): the nightly click-through walks College Collections** (`scripts/commons_clickthrough.js`): each key number and AI Assist link must open what it names, on the first screen, with its rule's count. **Every key number opens what it counts** (Sam, Nov 5): one rule per filter counts the number and shows its rows (`QUEUES`, `inQueue` in `commons_canonical_lists.js`); two filters read `kb/status/commons_filters.json`, which the deploy builds and nothing commits (`kb/_build_commons_filters.py`). One figure stays plain, the MAP wordings that differ from ACE's text: only its count is on file. No details print an internal name (`cleanDetail`). Guards: `tests/cc_numbers_open_what_they_count.test.js`, `tests/cc_no_internal_names.test.js`. **NEXT:** `#commons/lists/held_codes` holds 1,345 practicum, seminar and like courses that no code releases; a rule per kind of title would. Count them by kind, then ask Sam once. As it stood: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S879, item 15*; the old walk: [`roadmap_archive_8`](../../roadmap_archive_8.md), *S755 checkpoint*.

**LIVE (#3998 to #4042, S757 to S760): the College Collections ETA in one unit and Sam's Phase 1 Dates widget:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S761 checkpoint)*. **Still open for Sam:** the pace rule for a `counting_change` day (*"hold for new instructions"*); the row-name buttons at 15px (`q-phase1-row-height-target-size-s757d`); *Soonest* dates later than *Latest*.

**LIVE: the person-confirmed cleanup (#4016, #4017, #4018, S758; Sam's 6:45 AM PT ruling: no person-confirmed count shown or briefed as success):** the paragraph verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S759 checkpoint)*. A confirm raises the bar to at least `CONFIRM_BAR` 90 (a session pick, open for Sam). **NEXT:** `commons_list.js` still reads pair[1]; `college_briefing.js` and `map_team_queue.js` still say *not yet confirmed*.

**NEXT, course outlines (S759):** its five items and holds (Mt. San Antonio's extract arrived, above; North Orange is Sam's), verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. The Default environment allows `portalapi-laccd.elumenapp.com` and eLumen's `bakersfield`, `portalapi-bakersfield`, `api-prod`.

**NEXT, Commons Clarity** (`r-clarity-recs-after-remint-sam-2026-11-28`; item 1 done in #3976): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; items (2) to (4) stand there.

**LIVE, standing in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, with its NEXT:** the pile mint (`LSKL M9004`, S694 #3621, S695 #3626; four NEXT items). The two others there, Subjects by confidence and the Subjects card's design on every card, went with the old front page and Subjects page.

**LIVE (S711, S712): outlines to find by hand,** `#collect/slos` (`d-outline-hunt-ranking-s711`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*. **NEXT:** load each outline Sam hands over, rerun the compare and the list.

**Older records, all standing** (S417 to S683): the pointer line and its DECIDED rows, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S746 checkpoint)*. **NEXT:** on the deployed tab, check that a college's `course_outcomes` rows carry its college name; Subjects' 93 stray codes stay with the curator.

**S680 (2026-11-18), discontinued programs and the Spend line (#3491, #3503):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **RULE (since #4047):** a PR never commits `commons_data.json` or its sidecars; main builds them. **NEXT:** Sam's billing paste after Nov 15; `tests/course_outcomes_objectives_standing_test.py` in `course-outcomes-load.yml` before its load step.

**NEXT (older):** the ASE slice's public copy and the credential bodies after it; the path mock's items (Teach a rule on every reference, the Course auditor's confidence count, the `--cmn` tokens): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*.

**LIVE: rules G and M last in the confidence scorer, and their apply (S683, #3513; #3529, S688):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** rule G's `--fill-members` dry run, then the apply with `--expect` its own count, committing `kb/coci_minted_courses.json` with the receipt.