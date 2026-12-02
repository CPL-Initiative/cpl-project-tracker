---
title: "The Commons — one tracking system for the common references, and a Commons dash — lane state"
created: 2026-10-18
updated: 2026-12-02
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

**OPEN (S763, Sam's rulings of Dec 2, relayed by COBIx; rows in `kb/receipts/cpl_memory_s763_rows_2026-12-02.sql`):** no source goes silent (3:31 AM PT: *"We don't want any rules that cause sources to go silent or dormant or on hold and then forgotten"*); any wait shows its reason and a recheck date. COBIx's seven dormancy-audit fixes 2(a) to 2(g) approved (4:34 AM). Anything COBI cannot reach or read by machine gets a hunt row in the Commons sidebar (4:37 AM), a ranked Collect item in his CCC lightning round with source, reason, date found, recheck date and quick actions; it leaves only on a read or his resolve (4:38 AM). The quiet-blocker watch (4:46 AM): area bots report to COBIx with 2 or 3 examples, a PR review flags a new wait with no hunt row, a weekly sweep on main. 5:44 AM: unblock first, then workflow and rules; a night run never takes the next number (#4076). COBIx's plan, dormancy audit, quiet-blocker report and docs-coherence audit are in Sam's Downloads; handoff 764 asks for them in the vault.

**LIVE (S763):** #4069 (PR 14, `bccccc6c`) and #4073 (`550c9b70`): the outcomes compare runs nightly (05:11 UTC) and after each Course outcomes load, judged per M-ID; proof run 46894616036 (`56234ae1`), AED 74 ready, 53 held. #4072 (PR 20, `9d1a6ff2`): a reread that found nothing new ranks lower, never waits. #4074 (2(b), `15d4b044`): a route in `kb/cor_routes.json` outranks a census skip; Foothill and Long Beach City on trial; Long Beach's route answers HTTP 202 with an AWS WAF challenge. #4075 (`23ca699e`): a course-level save releases its course (held 1,340, released 54). Lessons: [`commons_lessons`](../../commons_lessons.md), *S763*.

**OPEN PRs (S763):** #4076 (the night-run numbering; blocker fix `11871e20` waits on COBIx's re-verdict). #4077 (`claude/s763-collect-hunts`): `kb/_collect_hunts.py` writes `kb/status/collect_hunts.json`, 218 rows from the census skips, verdicts, read faults, `outline_hunt.json` and the area bots' seeds (`kb/reference/area_hunt_seeds.json`, edits in `_edits`); `#collect/hunts` read-only; quick actions next PR, approved CO reviewers only. The eLumen guest read of the 5 trial shells (Calbright 30, Coalinga 271, Compton 491, Glendale 1,004, Merced about 618; about 2,414 courses) as Sam's delegate under his Nov 29 ruling; nothing sent; the eLumen API email stays unsent (Nov 28); hunt rows recheck 2026-12-09.

**NEXT (stage 2, named, not started; COBIx's docs-coherence note):** (1) `collection_rules.md` the one home of the rules, with a `rules_coherence_test`; (2) `holds_registry.json` and its lint (Sky recommends required); (3) the memory load: supersede `d-hunt-only-still-taught-colleges-2026-11-20`, update `r-area-bot-prs-one-dataset-sam-2026-12-01`; (4) `kb/_build_dependency_map.py` reads a commented cron as a schedule; (5) area hunt readers and the quick actions; (6) a wrong-band course-save refusal test and the receipt round-trip check (COBIx on #4075); (7) audit fixes 2(c) weekly census and dated skips, 2(d) dated verdicts (lift Long Beach City and Palo Verde, recheck Chaffey), 2(e) the step 11 rule, 2(f) the 28 unscheduled workflows and program-course-fetch, 2(g) parked rows, the 27 colleges with no reread offer; (8) the quiet-blocker items (Subjects, Exhibits, Common CRs, Programs a to h, Courses a to f): the seed rows on #4077.

**LIVE (#3554, `5a7a6f24`; #3533, Sam's go Nov 19): the CPL Commons front page:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. **NEXT:** the open data questions
on the ask (the 6-college status file against 0 blocked, the kinesiology rulings, the readable-course count, a COCI-only
recount); the generators' `#commons/data` links to `#collect`. Guard `tests/commons_front.test.js`. **DECIDED** `d-commons-front-page-routes-3554`, `d-commons-front-card-layout-3554`.

**LIVE (PR "Commons page clarity", Sam's eleven asks of 2026-11-21):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a per-college credential count for the CDC card's third line; the readable-course count so SLOs and objectives join the collection date; `commons_handover_summary()` carrying the term our reader names.

**LIVE: Needs you, one path per item, a way back, live saves (#3570 `c2ef4ce1`, S687):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (plain session, 2026-11-20)*. Guard `tests/commons_needs_you.test.js`. **DECIDED** `d-commons-needs-you-ranking-s687`.

**LIVE: Course Outline and Catalog Fixes Needed (Sam's work order, 2026-11-20), met by the front page (S737 read):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. No NEXT stands.

**LIVE: hand it over in place, slice 1 (S692, #3608; S693):** the paragraph and its eight-item NEXT, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*; the pickup: [`reference-commons-hand-over`](../../kb-notes/reference-commons-hand-over.md). **NEXT (1):** find why `handover-try-link` answered 503 to Sam's three presses (read the function's log after the next press, then set or renew `HANDOVER_DISPATCH_TOKEN`).

**RULED (Sam, 2026-11-20): *no longer offered* and hand it over in place:** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S700 checkpoint)*. `r-no-longer-offered-sam-2026-11-20` (nothing is set aside until the term reports and the catalog check exist), `r-hand-over-in-place-sam-2026-11-20`; **DECIDED** `d-college-opens-cdc-panel-2026-11-20`.

**LIVE: Needs an M-ID, the one gap pile, the Closest M-ID column and Assign from the panel (S693, S694):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, with its guards, rulings and three NEXT items.

**LIVE (S723 to S730): the Commons top, Gather, the adapt gather, the folds:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. **NEXT:** the nightly auto combining that reads saved filters (its confidence score first); the SLOs and objectives look-in and the add bars (each a new write surface, Rule 10 a3); mount a list under the trail once one renders into a given container; Subjects, Credit Recommendations and Exhibits on the anchor pattern; Sam's remaining doubt rulings; "Noncredit Course for MUS 15" into the review file's held list; "2 Rename batch" to curator work. ESL: the monthly pass after 2026-11-29.

**LIVE (#3893, S736; S746): the lightning round, `#commons/subjects/rapid`:** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a session-start read of `procedure_note` rows with act true.

**LIVE (#3921, S745): Connections, the outside tools:** the paragraph as it stood, its RULED rows and sketch links named, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** the CVC sketch once Sam sends his saved search; send the three request drafts (vault note of 2026-11-27) on Sam's word; then a partner chip on the live cards.

**LIVE (#3928, S746; #3941, S747): the Commons click-through agrees with the List (#3555):** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** 3 of 13 links fail on main (run 46766627874: `#exhibits/list/left`, `#exhibits/list/nosubj`, `#program-requirements/list/fail`); read that run's `out/commons_clickthrough.json`, fix the landings, and close #3555 once a run comes back clean.

**LIVE (#3976, #3978, S755): the Commons follows the data** (Needs you counts the 57 held courses a decision frees; the census writes the clock's headline day; the front page reads committed files; `COCI_ONLY=713` stays asked): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S756 checkpoint)*. **DECIDED** `d-census-writes-headline-s755`.

**LIVE (#3979, #3980, #3985, S755): the Los Angeles district's course outlines are loaded:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint, second pass)*.

**LIVE (#3981, S755): COR still needed** (`#collect/outlines-blocked`, every college in one group A to J by `kb/_cor_still_needed.py`; the proposed registry values in `cor_needed.proposed_registry` are **not applied**): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S756 checkpoint)*. **RULED** `r-cor-wording-and-cor-still-needed-sam-2026-11-29`, `r-elumen-guest-access-as-delegate-sam-2026-11-29` (COBI may use eLumen's guest sign-in as Sam's delegate; no other bot may).

**LIVE (S756, SkyTern): the eLumen guest road, first tenants** (Bakersfield, #3990; West Valley, De Anza, Marin and Solano on `claude/s756-elumen-guest-seven`, run 46312672023): the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S757 daytime checkpoint)*. **RULED** (Sam): a 30 loads with its flag; only a hard stop stays out. #3989's line moved there too.

**LIVE (#3992, S756; merged by Sam after his look, 2026-11-30): the Jobs sidebar replaces Needs you:** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S757 daytime checkpoint)*. **DECIDED** `r-commons-jobs-sidebar-one-name-one-click-sam-2026-11-29`.

**LIVE (#3998 to #4042, S757 to S760): the College Collections ETA in one unit and Sam's Phase 1 Dates widget:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S761 checkpoint)*. **Still open for Sam:** the pace rule for a `counting_change` day (*"hold for new instructions"*); the row-name buttons at 15px (`q-phase1-row-height-target-size-s757d`); *Soonest* dates later than *Latest*.

**LIVE (#4004, merged by Sam 2026-11-30, `c8e2a2f2`): the Priority List** (the Jobs sidebar renamed; Write a Bot Prompt; the Detailed View bottom bar): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S760 checkpoint)*. Guard `tests/commons_priority_list.test.js`.

**LIVE: the person-confirmed cleanup (#4016, #4017, #4018, S758; Sam's 6:45 AM PT ruling: no person-confirmed count shown or briefed as success):** the paragraph verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S759 checkpoint)*. A confirm raises the bar to at least `CONFIRM_BAR` 90 (a session pick, open for Sam). **NEXT:** `commons_list.js` still reads pair[1]; `college_briefing.js` and `map_team_queue.js` still say *not yet confirmed*.

**LIVE (#4022, S758): CPL Pathways' Adopt word** (`adopt_panel.js`; Moreno Valley 30165 not verified; #4023 closed): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S759 checkpoint)* and *(S760 checkpoint)*.

**NEXT, course outlines (S756):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; what stands of it is below.

**LIVE (#4047, S761): the Commons data is built on main:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S762 checkpoint)*.

**LIVE (#4063 PR C1, `98e760a6`; #4064 PR C2, `87517d56`; S762): what Sam ruled shows, and every card reads done of total:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. **NEXT:** (1) Interconnectivity's headline, pill and the sign-in job read `kb/status/cdc_integrations.json` (still literals); (2) a "stays held" mark for the four courses the mint keeps held; (3) the Programs job metric still says "of 20,282" (the card says of 19,569); (4) a folded card's unit words (`.cmf-rest`); (5) held codes: Curate on the list, Connect on the card (one word if Sam wants Connect). (6) the Exhibits subject fill to write (3:43 PM PT): 232 credentials, flagged with a confidence; the 196 under Sam's titles never overwrite his save.

**S761: the hidden-blockers sweep and COBIx's plan** (PR 1 #4060 and PR 18 #4061 merged; the plan's remaining rows lead the handoff): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S762 checkpoint)*.

**NEXT, course outlines (S759):** its five items and holds (Mt. San Antonio waits on Pedro; North Orange is Sam's), verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. The Default environment allows `portalapi-laccd.elumenapp.com` and eLumen's `bakersfield`, `portalapi-bakersfield`, `api-prod`.

**NEXT, Commons Clarity** (`r-clarity-recs-after-remint-sam-2026-11-28`; item 1 done in #3976): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; items (2) to (4) stand there.

**LIVE, first record: the pile mint** (`LSKL M9004`, S694 #3621, S695 #3626): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; its four NEXT items stand there.

**LIVE: Subjects, by confidence (#3620 to #3771):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; its NEXT (1), derived titles as their own column, stands there.

**LIVE (#3743, #3748, S719): every Commons card but Plan takes the Subjects card's design:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; its NEXT stands there.

**LIVE (S711, S712): outlines to find by hand,** `#collect/slos` (`d-outline-hunt-ranking-s711`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*. **NEXT:** load each outline Sam hands over, rerun the compare and the list.

**Older records, all standing** (S417 to S683): the pointer line and its DECIDED rows, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S746 checkpoint)*. **NEXT:** on the deployed tab, check that a college's `course_outcomes` rows carry its college name; Subjects' 93 stray codes stay with the curator.

**The restricted tables (S660), the College Collections ETA (S661) and the data dashboard NEXT (MIS course matches, COE regional demand, Copper Mountain's `catalog_url`, the College view on Sam's word):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*.

**S680 (2026-11-18), discontinued programs and the Spend line (#3491, #3503):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **RULE (since #4047):** a PR never commits `commons_data.json` or its sidecars; main builds them. **NEXT:** Sam's billing paste after Nov 15; `tests/course_outcomes_objectives_standing_test.py` in `course-outcomes-load.yml` before its load step.

**S683 daytime (#3517):** the paragraph as it stood, its NEXT included, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S701 checkpoint)*.

**NEXT (older):** the ASE slice's public copy and the credential bodies after it; the path mock's items (Teach a rule on every reference, the Course auditor's confidence count, the `--cmn` tokens): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*.

**IN PROGRESS: the Common Course Reference tab retires into the Courses List (SkyJujube, 2026-11-04; #2776):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **NEXT:** the ways in, then the auditor's other triage tags as List filters, then delete the tab and its `uc_*` suites. Handoff: `docs/courses_retirement_handoff.md`.

**M-ID re-clustering Step 1, the identities map and Honors steps 1 and 2:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S745 checkpoint)*.

**LIVE: rules G and M last in the confidence scorer, and their apply (S683, #3513; #3529, S688):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** rule G's `--fill-members` dry run, then the apply with `--expect` its own count, committing `kb/coci_minted_courses.json` with the receipt.

**The CCR seed re-check (ruling 4) and Discipline in doubt (S614, #3025; `#coci-lookup/list/doubt`):** both stand; the lines as they stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*.

**RULED: every Commons view in Malone's look, and the path (Sam, S573, 2026-11-04):** [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*; its NEXT is (2) above.

**DECIDED (S761)** `d-course-key-folded-s761` supersedes `d-course-key-normalized-s648`: [`course_key_collisions`](../../../kb/reports/course_key_collisions.md).

