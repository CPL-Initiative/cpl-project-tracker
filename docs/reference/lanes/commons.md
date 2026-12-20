---
title: "The Commons — one tracking system for the common references, and a Commons dash — lane state"
created: 2026-10-18
updated: 2026-12-17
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

**LOCKED (Sam, 2026-12-19, S844, #5140; COBIx No blockers): the legacy Commons views retire into `#commons/lists`.** The plan, its dependency audit and the PR order: [`docs/reference/commons_views_retirement_plan.md`](../commons_views_retirement_plan.md). **DONE (S845):** P0.1 (#5143, the lists page loads course details itself), P0.2 (#5144, `commons_save.js`, the one save path: a person outranks a bot, and `sam-rulings-s<N>@bot` counts as a person), P0.2a (#5145, `cr_reference_decisions` DDL and RLS: only a signed-in reviewer saves, under their own email, and deletes only their own rows; live check posted on #5145 by S846, all three write policies as written). **DONE (S846):** P0.3 (#5147): Subjects and CRs save through `commons_save.js`, and Curate never falls back to the in-memory panel while the save tools load or fail. P0.4a (#5152): `commons_assist.js` groups like items (word overlap 0.6 or more plus a same-tab signal, seed-centered, at most 25) with the abbreviation folds in `kb/title_abbreviations.json`, shared with the CR build. **IN REVIEW:** P0.4b (#5154, COBIx No blockers on `7eda5770`): the AI Assist lightning round in the lists sidebar. **DECIDED (S846, #5154):** CRs group by topic family (`familyOf`, matching `topic_families` on 600 real keys); Subjects holds the seed alone, since the code is its only same-tab signal and every discipline with one is settled; an assisted save also files `_ASSIST::<tab>::<key>` `assist_via`, never under `_CANON_SUBJ4::`; Undo takes back only the reviewer's own `kb_curation` rows, and a CR confirm is changed with Edit, never deleted from the page. **NEXT:** P0.4b merges; a small follow-up makes Accept the rest wait on its `assist_via` save and restore the shown status on Undo (COBIx's non-blocking note); then P0.4c (Copy prompt on the tabs without a save adapter).

**LIVE (#5102, merged, S840): the Canonical Lists view** at `#commons/lists` (`commons_canonical_lists.js`). Fourteen tabs, one per canonical list: Subjects, Courses, Common CRs, Exhibits, Credentials, Programs, Unique SLOs, Course SLOs, Unique PLOs, Program PLOs, Skills, PPM, Agency Issuers and Training Agencies. Each tab names its source (a committed file or a live table) and counts only the rows that source returned. **S842 with Sam, the Subjects tab:** #5130 (merged) hides any column and resizes to any width, Proposed title hidden on Subjects by default; #5131 (open) carries the approved mock (white-to-blue background, 14 equal tabs with their counts, the light-blue header), plain words on every tab ("What depends on this list", "Official list"), and the Subjects side panel: no Detail line, no SLOs, the drafted description, PLOs and skills (`kb/reference/subject_synthesized_drafts.json`, 182 of 247; 65 have nothing to draw on), CIP sector and code before TOP code and category, Common courses counted as C-IDs, CCNs and M-IDs, and a Basis section last (the MQ discipline, the code's grounds, the local codes, the review). DECIDED (Sam, typed): a reviewed batch is curated; the status stays Curated. **NEXT:** #5131 merges; the drafted descriptions, PLOs and skills for the other thirteen tabs (Sam: "that's gonna be a request for all the different canonical tabs"); then the next list Sam picks.

**LIVE (S826, S827; Sam, 2026-12-16, `sam_rulings.md` row "maybe no bold on headers"): the approved table header across the Commons.** Centered, the light blue band, dark blue words at normal weight, gray lines, one small arrow on the sorted column, and three presses a column (first direction, the other, then the order the table opened in). Landed: the List engine #4982, its panel grips #4984, Gather #4981, Subjects #4989 (new `--cmn-head-bg` in `commons.js`'s three palettes and `commons_look.js`'s copy), Commons Data's college list #4990. **NEXT:** the funding table (`cpl_funding.js`, high risk, waits on COBIx's verdict); the Library's quiet List keeps its own header (Sam's mock of 2026-12-11).

**LIVE (#4949, merged `8c35339c`, S823; Sam's Connect rulings items 1 and 4, 2026-12-16): the Interconnectivity card.** CVC live (6 of 16), a *not needed* status in `kb/cdc_integrations.json` so `kb/reference/commons_card_goals.json` measures *Ruled not needed* and *Blocked*, the stale ACE and MAP CR ID wording fixed, no person's name on the card. **Item 2 not started:** re-point the CurrIQunet census reader at the public report URL; load outlines for Victor Valley (reportId=270), Napa Valley and Copper Mountain (reportId=148); take Copper Mountain off the parked list; the Ohlone browser capture (the `program-requirements-harvest` lane). **Item 3 HELD:** the COMIS weekly fetch has never fetched (run 49140859548 on Dec 13 only compared files; the four fetch runs that day failed: East Los Angeles and Sierra downloaded, Skyline timed out, then 0 rows fetched). Fix owed: retry a timed-out download and keep the colleges already fetched; the Sunday schedule stays off until then.

**IN FLIGHT (S823, Sam's Credentials rulings block of 2026-12-16, four items): the Credentials card.** Item 1 is #4950; item 2 the card worker, #4953 and #4955; item 3 the card worker and #4956; item 4 #4956 (the `cer-procedures` lane). The worker, branch `claude/credentials-card-rulings-s823`, replaces TBA lines with live counts, counts `with_issuer_skills` on its own, gives the skills job pillar *Collect* and owner *Credentials bot*, reads *ask the MAP team's lead for Credential Engine*, drops *Training locations* from *100% means*, and counts the two lists separately. **NEXT:** receive it, verify, open its PR.

**LIVE (#4923, S819; Sam, 2026-12-16): Disciplines to confirm,** with his credit-by-choice ruling (batch 1 writes `discipline`, all cards `discipline_bulk_confirm`) and S822's four batch-1 rulings: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S823 checkpoint)*. **NEXT:** read the next daily audit for the cards' scores and the *Disciplines to confirm* count (not yet seen); COBI files the three statewide decisions (KIN to KINE, ART to ARTS, CHICANO to ETHN; recheck 2026-12-18); their cards then join the confirm.

**LIVE (#4937, merged; built S821, reviewed and marked ready S822): the Priority List in Commons order of operations** (Sam, 2026-12-16, in session, "approved by Sam today"). Stages upstream to downstream: 1 Sources, 2 Subjects/disciplines, 3 Courses (ending in the remint), 4 Programs, 5 Connect, 6 Credentials/skills. Each card in `kb/reference/commons_card_goals.json` gains `stage`, `depends_on`, `unblocks`, `gate {metric, threshold, counts_manual_grabs}` and `hopper`; Interconnect, automated college connections, per-college data playbooks, hunts and the programs tail are hopper items, ranked last and never blocking a stage. Ranking: the first unmet gate that blocks the most downstream work is #1, with Sam's decisions on that path first; *Disciplines to confirm* is #1 and *Next big move: the second mapped remint* follows it. Each card shows only its own latest action, keyed to that one card, and drops actions older than the card's current state; a card title stays on the triangle's line. Gates as Sam gave them: Sources all 118 catalogs (met; his hand grabs count); Disciplines all 132 unconfirmed batch-1 M-IDs confirmed, PHIL M1056, CRIM M1213, BUSI M1378 and INDT M1129 ruled one by one; Courses 524 or fewer of the 2,622-M-ID pool below the Dec 8 text bar, after the pair reads for the 237 M-IDs that pass on outlines not yet in the reads are committed and re-scored; Programs 95% of Offered; Connect CR wordings settled for 80% of exhibit uses; Credentials issuer skills on 50% of the 220 credentials in MAP (the builder counts 2 twice: 223 shown, 221 real). Both collection gates count hand grabs. **DECIDED (S822, yours to revise):** the Programs gate counts a program a curator grabs by hand. Recorded, not blocking: the Connect gate names no job. **NEXT:** read the rebuilt Priority List on main: *Disciplines to confirm* first, the second mapped remint after it.

**RULE (Sam, 2026-12-16; #4935, merged): a hunt row is added or folded, never rewritten.** `kb/hunt_rows.py` (`add`, `add --replaces`, `fold`, `correct`, `recheck`, `check`) is the writer; `tests/hunt_rows_no_rewrite_test.py` compares `kb/reference/area_hunt_seeds.json` with `main` and fails on a change to an existing row's `leaves_when`, `frees` or `owner` unless the row carries a `_row_edits` entry with a reason and main's value before; recheck dates and notes change freely; a removed row is not held. Replayed, #4707's merge `d3d8ea23` and #4593's `eca6e359` both fail it. **DECIDED (S821, yours to revise):** `_edits` stays prose and `_row_edits` is the structured record. The rule also sits in [`scheduled_sessions`](../scheduled_sessions.md), *Nothing goes quiet*, and [`collection_rules`](../collection_rules.md). **NEXT:** night runs write hunt rows only through `kb/hunt_rows.py`.

**Moved (S774):** S769's Collect-keeps-its-cards paragraph (#4126; `r-sbbar-views-sam-2026-12-03`, guard `tests/commons_collect_view.test.js`), "Sam acted on this" from durable records (#4123, #4124) and S771's Butte outlines and misfiled SBCC rows (#4141): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S774 checkpoint)*. **NEXT (Butte):** the report-ID probe and objectives load through `kb/course_outline_index/.run` (the sandbox cannot reach butte.curriqunet.com).

**Pointer lines moved (S812, second checkpoint):** S763 and S764's, S812's first move, S779 to S785's loads, *Records with no open NEXT*, and S764's and S776's moved pointers, none with an open NEXT: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S812 second checkpoint), pointer lines*.

**Moved (S821 checkpoint):** the dash paragraph (#4569, #4832, #4837, #4838), the #4834 rank-and-ratchet paragraph (with #4839, merged `9f0d0279`) and the S809/S811 public-names paragraph, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S821 checkpoint)*. Their NEXTs stand there: the cards on Pages in Light and Dark, `pinned.ready_not_pinned` in the readiness file, the first rebuild's `--scrub` notices.

**Pointer lines moved (S821 checkpoint):** S811's blank descriptions, S776's College Data Collection fold, S766's runner fix and Mt. San Antonio, and S723 to S730's Commons top, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S821 checkpoint), pointer lines*, each with its NEXT (the 164 public outlines, the Mt. San Antonio SLOs and programs of study, the nightly auto combining).

**Moved (S822 checkpoint):** #4920's course-card rescore (85 or higher 9,204 on main; the rendered card and `npm run a11y` not verified), the Path to 2030 chart ruling and the split catalog headline ruling, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S822 checkpoint)*.

**Pointer lines moved (S822 checkpoint):** COR still needed (#3981), the course-key fold (S761) and the restricted tables and data-dashboard NEXT (S660, S661), verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S822 checkpoint), pointer lines*.

**NEXT (stage 2, named, not started; COBIx's docs-coherence note):** eight items (`collection_rules.md` the one home of the rules, `holds_registry.json`, the memory load, the dependency map's cron read, area hunt readers, the refusal and round-trip tests, audit fixes 2(c) to 2(g), the quiet-blocker seed rows), verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S769 checkpoint), stage 2*.

**LIVE (#3554, `5a7a6f24`; #3533, Sam's go Nov 19): the CPL Commons front page:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. **NEXT:** the open data questions
on the ask (the 6-college status file against 0 blocked, the kinesiology rulings, the readable-course count, a COCI-only
recount); the generators' `#commons/data` links to `#collect`. Guard `tests/commons_front.test.js`. **DECIDED** `d-commons-front-page-routes-3554`, `d-commons-front-card-layout-3554`.

**LIVE (PR "Commons page clarity", Sam's eleven asks of 2026-11-21):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a per-college credential count for the CDC card's third line; the readable-course count so SLOs and objectives join the collection date; `commons_handover_summary()` carrying the term our reader names.

**LIVE: Needs you, one path per item, a way back, live saves (#3570 `c2ef4ce1`, S687):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (plain session, 2026-11-20)*. Guard `tests/commons_needs_you.test.js`. **DECIDED** `d-commons-needs-you-ranking-s687`.

**LIVE: hand it over in place, slice 1 (S692, #3608; S693):** the paragraph and its eight-item NEXT, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*; the pickup: [`reference-commons-hand-over`](../../kb-notes/reference-commons-hand-over.md). **NEXT (1):** find why `handover-try-link` answered 503 to Sam's three presses (read the function's log after the next press, then set or renew `HANDOVER_DISPATCH_TOKEN`).

**RULED (Sam, 2026-11-20): *no longer offered* and hand it over in place:** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S700 checkpoint)*. `r-no-longer-offered-sam-2026-11-20` (nothing is set aside until the term reports and the catalog check exist), `r-hand-over-in-place-sam-2026-11-20`; **DECIDED** `d-college-opens-cdc-panel-2026-11-20`.

**LIVE: Needs an M-ID, the one gap pile, the Closest M-ID column and Assign from the panel (S693, S694):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, with its guards, rulings and three NEXT items.

**LIVE (#3893, S736; S746): the lightning round, `#commons/subjects/rapid`:** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a session-start read of `procedure_note` rows with act true.

**LIVE (#3921, S745): Connections, the outside tools:** the paragraph as it stood, its RULED rows and sketch links named, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** the CVC sketch once Sam sends his saved search; send the three request drafts (vault note of 2026-11-27) on Sam's word; then a partner chip on the live cards.

**LIVE (#3928, S746; #3941, S747): the Commons click-through agrees with the List (#3555):** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** 3 of 13 links fail on main (run 46766627874: `#exhibits/list/left`, `#exhibits/list/nosubj`, `#program-requirements/list/fail`); read that run's `out/commons_clickthrough.json`, fix the landings, and close #3555 once a run comes back clean.

**LIVE (#3998 to #4042, S757 to S760): the College Collections ETA in one unit and Sam's Phase 1 Dates widget:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S761 checkpoint)*. **Still open for Sam:** the pace rule for a `counting_change` day (*"hold for new instructions"*); the row-name buttons at 15px (`q-phase1-row-height-target-size-s757d`); *Soonest* dates later than *Latest*.

**LIVE: the person-confirmed cleanup (#4016, #4017, #4018, S758; Sam's 6:45 AM PT ruling: no person-confirmed count shown or briefed as success):** the paragraph verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S759 checkpoint)*. A confirm raises the bar to at least `CONFIRM_BAR` 90 (a session pick, open for Sam). **NEXT:** `commons_list.js` still reads pair[1]; `college_briefing.js` and `map_team_queue.js` still say *not yet confirmed*.

**LIVE (#4063, #4064, S762): what Sam ruled shows, and every card reads done of total:** the paragraph and its six NEXT items, verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S779 checkpoint), the #4063 paragraph*; they stand there.

**NEXT, course outlines (S759):** its five items and holds (Mt. San Antonio's extract arrived, above; North Orange is Sam's), verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. The Default environment allows `portalapi-laccd.elumenapp.com` and eLumen's `bakersfield`, `portalapi-bakersfield`, `api-prod`.

**NEXT, Commons Clarity** (`r-clarity-recs-after-remint-sam-2026-11-28`; item 1 done in #3976): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; items (2) to (4) stand there.

**LIVE, standing in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, each with its NEXT:** the pile mint (`LSKL M9004`, S694 #3621, S695 #3626; four NEXT items), Subjects by confidence (#3620 to #3771; NEXT (1), derived titles as their own column), and every Commons card but Plan taking the Subjects card's design (#3743, #3748, S719).

**LIVE (S711, S712): outlines to find by hand,** `#collect/slos` (`d-outline-hunt-ranking-s711`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*. **NEXT:** load each outline Sam hands over, rerun the compare and the list.

**Older records, all standing** (S417 to S683): the pointer line and its DECIDED rows, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S746 checkpoint)*. **NEXT:** on the deployed tab, check that a college's `course_outcomes` rows carry its college name; Subjects' 93 stray codes stay with the curator.

**S680 (2026-11-18), discontinued programs and the Spend line (#3491, #3503):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **RULE (since #4047):** a PR never commits `commons_data.json` or its sidecars; main builds them. **NEXT:** Sam's billing paste after Nov 15; `tests/course_outcomes_objectives_standing_test.py` in `course-outcomes-load.yml` before its load step.

**NEXT (older):** the ASE slice's public copy and the credential bodies after it; the path mock's items (Teach a rule on every reference, the Course auditor's confidence count, the `--cmn` tokens): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*.

**IN PROGRESS: the Common Course Reference tab retires into the Courses List (SkyJujube, 2026-11-04; #2776):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **NEXT:** the ways in, then the auditor's other triage tags as List filters, then delete the tab and its `uc_*` suites. Handoff: `docs/courses_retirement_handoff.md`.

**LIVE: rules G and M last in the confidence scorer, and their apply (S683, #3513; #3529, S688):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** rule G's `--fill-members` dry run, then the apply with `--expect` its own count, committing `kb/coci_minted_courses.json` with the receipt.