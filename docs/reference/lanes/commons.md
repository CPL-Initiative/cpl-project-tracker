---
title: "The Commons — one tracking system for the common references, and a Commons dash — lane state"
created: 2026-10-18
updated: 2026-12-03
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

**S763's rulings, LIVE and OPEN PRs** (Sam's Dec 2 rulings relayed by COBIx: no source goes silent, hunt rows, the quiet-blocker watch, unblock first; #4069, #4073, #4072, #4074, #4075; #4076 and #4077, both merged): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S764 checkpoint)*; rows in `kb/receipts/cpl_memory_s763_rows_2026-12-02.sql`.

**LIVE (S764) and S764's PRs** (#4085 the cards' goals, #4086 the Kinesiology doubt page, #4082 the noncredit band route; #4088 to #4091, merged in S765): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S765 checkpoint)*.

**DECIDED (S769, SkyKowari, 2026-12-03): Collect keeps its cards; a click opens its view in a side or bottom bar.** Sam,
6:58 AM PT, correcting the reading of his Dec 2, 3:30 PM PT ruling (`r-sbbar-views-sam-2026-12-03` supersedes
`r-cdc-bottom-bar-sam-2026-12-02`): he did not ask to move Collect into a bottom bar. The Collect column (Colleges and
catalogs, Programs, Courses data) is back beside Curate and Connect with its marks; the sticky Collect bar #4102 built is
gone. A Collect card's figure or College Data Collection link opens the Collect detail view (Colleges, Catalogs,
Programs, Outlines, Sources and More tables, the college picker, the grip) in a bottom bar under the cards, at
`#commons/bar/<tab>[/college/<slug>]`, and the page never changes; a college name in a table narrows the view in place.
Goals, `cobi_area_bots.json` owners and `build_priority_items.js` are back on the card keys. The rule holds for every
Commons card: the Collect cards convert in this PR, each other card at its UI pass. Guard:
`tests/commons_collect_view.test.js`.

**LIVE (S766, SkyQuoll, 2026-12-02): the Priority List's three pillars and the Kinesiology doubt page (#4098, `1b149980`).** Each card carries Collect, Curate and Connect marks (needs action, waits on, done) from one rule, `jobStates`; a card Sam acted on says "Sam acted on this M-D-YY" and its bot prompt is rebuilt after he acts (Sam, 3:20 and 3:22 PM PT). The doubt page carries a listed card until a person rules or curates it (`d-doubt-card-leaves-only-by-a-person-s766`), dates the ruled cards, names the similar cards' owner and recheck, adds an as-of line and the header "Dashboard last updated"; a hunt row whose recheck passed unmade states a cause and takes the 2026-12-09 floor (`d-hunt-passed-recheck-cause-and-floor-s766`). Sam's Kinesiology rulings (3:09 PM PT, `r-kine-m1656-m1806-sam-2026-12-02`): M1656 to Health (C-ID PH 100), M1806 stays Kinesiology (C-ID PH 107), loaded INSERT-only, 7 rows, cohort `sam-rulings-s766@bot`, receipt `kb/receipts/sam_rulings_kine_doubt_2026-12-02_s766.sql`. Rulings recorded: `r-priority-list-marks-sam-2026-12-02`.

**OPEN (S766):** **#4100** (`claude/s766-priority-items`): `priority_items.json` is built on main by `scripts/build_priority_items.js` in `commons-data-main.yml`, never committed in a PR; `cobi_area_bots.json` gains Viz and Connect, hunts go to Courses, sign-in to Connect with Courses assisting; the held card owners (colleges, courses-data, credentials, plan) waited on COBIx, who gave "No blockers" on head `4ba9bac1` at 01:27Z 2026-12-03; it merges after an update from `main`. **Sam, 8:16 PM PT Dec 2:** the Credentials card goes to the Credentials bot; Plan stays a COBIx and Clarity roll-up with no sweep bot (not Viz); Programs to Colleges and catalogs, Courses to Courses and M-IDs, Connect to Interconnectivity; #4100's head `37562a93` (S768) clears their `held_cards`. **#4102** (`claude/s766-cdc-bottom-bar`, head `31833af7`, draft; Sam, 3:30 PM PT, `r-cdc-bottom-bar-sam-2026-12-02`): College Data Collection as a Commons bottom bar; it deletes the cards colleges, programs and courses-data, and the new goal keys are `bar.catalogs`, `bar.programs` and `bar.outlines`. Whichever of #4100 and #4102 merges second re-keys the `cobi_area_bots.json` cards and their test. **a11y, check on main first:** the Phase 1 Dates widget's row buttons are 15px tall (under 24px) on the new bar views and on `commons-front-open` and `commons-fold`, so the finding is likely already on main (`q-phase1-row-height-target-size-s757d`), not #4102's.

**Moved (S766):** S765's runner fix (#4092) and its follow-up, and Mt. San Antonio's outlines (#4096) with the SLOs and programs-of-study plan: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S766 checkpoint)*. **NEXT (migration runner):** after an UPDATE file, fail when a backup row still equals its live row ([`data_write_rollback`](../data_write_rollback.md), *Follow-ups*). **NEXT (Mt. San Antonio):** #4096 (head `9c355ab7`: Mt. SAC out of Sam's group G into `on_file_no_link`; the `cor_still_needed` check binds everywhere again) merges after #4094, then main is merged in and `collect_hunts.json` rebuilt; then the `.load`, the SLOs and the programs of study (`claude/s765-mtsac-pos`), as the moved text lists.

**NEXT (stage 2, named, not started; COBIx's docs-coherence note):** (1) `collection_rules.md` the one home of the rules, with a `rules_coherence_test`; (2) `holds_registry.json` and its lint (Sky recommends required); (3) the memory load: supersede `d-hunt-only-still-taught-colleges-2026-11-20`, update `r-area-bot-prs-one-dataset-sam-2026-12-01`; (4) `kb/_build_dependency_map.py` reads a commented cron as a schedule; (5) area hunt readers and the quick actions; (6) a wrong-band course-save refusal test and the receipt round-trip check (COBIx on #4075); (7) audit fixes 2(c) weekly census and dated skips, 2(d) dated verdicts (lift Long Beach City and Palo Verde, recheck Chaffey), 2(e) the step 11 rule, 2(f) the 28 unscheduled workflows and program-course-fetch, 2(g) parked rows, the 27 colleges with no reread offer; (8) the quiet-blocker items (Subjects, Exhibits, Common CRs, Programs a to h, Courses a to f): the seed rows on #4077.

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

**LIVE (#3976, #3978, S755): the Commons follows the data** (Needs you counts the 57 held courses a decision frees; the census writes the clock's headline day; the front page reads committed files; `COCI_ONLY=713` stays asked): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S756 checkpoint)*. **DECIDED** `d-census-writes-headline-s755`.

**LIVE (#3981, S755): COR still needed** (`#collect/outlines-blocked`, every college in one group A to J by `kb/_cor_still_needed.py`; the proposed registry values in `cor_needed.proposed_registry` are **not applied**): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S756 checkpoint)*. **RULED** `r-cor-wording-and-cor-still-needed-sam-2026-11-29`, `r-elumen-guest-access-as-delegate-sam-2026-11-29` (COBI may use eLumen's guest sign-in as Sam's delegate; no other bot may).

**LIVE (#3998 to #4042, S757 to S760): the College Collections ETA in one unit and Sam's Phase 1 Dates widget:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S761 checkpoint)*. **Still open for Sam:** the pace rule for a `counting_change` day (*"hold for new instructions"*); the row-name buttons at 15px (`q-phase1-row-height-target-size-s757d`); *Soonest* dates later than *Latest*.

**LIVE: the person-confirmed cleanup (#4016, #4017, #4018, S758; Sam's 6:45 AM PT ruling: no person-confirmed count shown or briefed as success):** the paragraph verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S759 checkpoint)*. A confirm raises the bar to at least `CONFIRM_BAR` 90 (a session pick, open for Sam). **NEXT:** `commons_list.js` still reads pair[1]; `college_briefing.js` and `map_team_queue.js` still say *not yet confirmed*.

**LIVE (#4063 PR C1, `98e760a6`; #4064 PR C2, `87517d56`; S762): what Sam ruled shows, and every card reads done of total:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. **NEXT:** (1) Interconnectivity's headline, pill and the sign-in job read `kb/status/cdc_integrations.json` (still literals); (2) a "stays held" mark for the four courses the mint keeps held; (3) the Programs job metric still says "of 20,282" (the card says of 19,569); (4) a folded card's unit words (`.cmf-rest`); (5) held codes: Curate on the list, Connect on the card (one word if Sam wants Connect). (6) the Exhibits subject fill to write (3:43 PM PT): 232 credentials, flagged with a confidence; the 196 under Sam's titles never overwrite his save.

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

**The CCR seed re-check (ruling 4) and Discipline in doubt (S614, #3025; `#coci-lookup/list/doubt`):** both stand; the lines as they stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*.

**RULED: every Commons view in Malone's look, and the path (Sam, S573, 2026-11-04):** [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*; its NEXT is (2) above.

**DECIDED (S761)** `d-course-key-folded-s761` supersedes `d-course-key-normalized-s648`: [`course_key_collisions`](../../../kb/reports/course_key_collisions.md).

