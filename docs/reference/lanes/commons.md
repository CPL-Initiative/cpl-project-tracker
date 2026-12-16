---
title: "The Commons — one tracking system for the common references, and a Commons dash — lane state"
created: 2026-10-18
updated: 2026-12-15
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

**IN REVIEW (#4923, S819; Sam, 2026-12-16): Disciplines to confirm.** The Priority List gains *Disciplines to confirm* (cards carrying `seed_untouched_discipline` in `kb/row_audit/latest.json`, counted by `kb/_disciplines_to_confirm.py` into the Courses row's `facts.to_confirm`, opening `#coci-lookup/list/seedless`) and, under *COBI is working on*, *Subject rulings made, statewide filing owed* (`kb/reference/subject_filings_owed.json`: KIN to KINE and ART to ARTS, Sam 2026-12-16 7:19 AM PT; CHICANO to ETHN, Sam 2026-12-15 4:46 PM PT, [`sam_rulings`](../sam_rulings.md); owner COBI, recheck 2026-12-18). Batch 1 is `kb/status/remint_evidence.json` when it is in the tree, else the committed copy of its ids, `kb/reference/remint_batch1_mids.json` (443, from #4893's branch at `e9802905`). The Courses List's seedless view offers a confirm by common subject at `#coci-lookup/list/seedless/confirm/<discipline>`, INSERT-only into `kb_curation`, skipping any card a person saved, any card with a doubt ruling and any card waiting on a statewide filing; *Take this confirm back* deletes that press's rows by their exact stamp. **RULED (Sam, 2026-12-16, 8:59 AM PT): credit by choice.** *Batch 1 only* (the default) writes field `discipline`, a full human confirm; *all cards* writes field `discipline_bulk_confirm`, which `kb/_apply_curation.py` folds into the overlay's `_bulk_confirms` and `kb/_row_audit.py` scores at the partial-credit setting (`kb/status/confidence_settings.json`), as the Nov 24 bulk confirm. The Courses goal line reads *Cards waiting on a person: N in doubt to rule on and N with a discipline to confirm*. Guards `tests/commons_needs_you.test.js` (D), `tests/coci_confirm_by_subject.test.js`, `tests/commons_status_build_test.py`, `tests/course_rescore_test.py` (6). **DECIDED (S819):** the scope marker is the row's own `field`, the one existing column that can say it with no schema change; `kb/governance_surface_map.json` is unchanged (`table:kb_curation`, DR-04). **NEXT:** COBI files the three statewide decisions (not in #4923); their cards then join the confirm.

**Moved (S774):** S769's Collect-keeps-its-cards paragraph (#4126; `r-sbbar-views-sam-2026-12-03`, guard `tests/commons_collect_view.test.js`), "Sam acted on this" from durable records (#4123, #4124) and S771's Butte outlines and misfiled SBCC rows (#4141): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S774 checkpoint)*. **NEXT (Butte):** the report-ID probe and objectives load through `kb/course_outline_index/.run` (the sandbox cannot reach butte.curriqunet.com).

**Pointer lines moved (S812, second checkpoint):** S763 and S764's, S812's first move, S779 to S785's loads, *Records with no open NEXT*, and S764's and S776's moved pointers, none with an open NEXT: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S812 second checkpoint), pointer lines*.

**SHIPPED (#4569, Dec 11; #4832, S812): Clarity's dash and the student columns;** their paragraphs as they stood: [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S813 checkpoint)*. **SHIPPED (#4837, S813, `5676afc7`; `d-dash-cards-blue-for-gold-s813`): the cards read blue** (`r-dash-refresh-wire-and-blue-sam-2026-12-15`): in `EXHIBIT_ANALYSIS_CSS` the card's gold parts take `--seal-blue-text`, `--lib-head-bg`, `--border-strong`; Excel is the underlined word *Download Excel*. Lowest measured pair 5.47:1. Guard `tests/dashboard_ui_pass.test.js`. It merged as low-risk (green `test`, no Ready line). **SHIPPED (#4838, merged 13:29:25Z, `9847cd10`; `d-dash-ge-areas-row-s813`): a *General Education Areas* row on the Discipline card;** *Not Mapped* keeps the real gap; discipline counts leave both rows out; an exhibit keeps a real discipline over GE over Not Mapped (doctrine [`reference-ap-credit-ge-area-canonicalization`](../../kb-notes/reference-ap-credit-ge-area-canonicalization.md)). Live `chatbox_exhibits` (synced 04:02Z Dec 15; `f-not-mapped-is-ge-area-rows-s813`): of about 337,770 Not Mapped CRs, 336,827 are Standardized Assessment rows with a blank TOP code whose Course names a GE area or a placeholder. Expected after the next run: GE Areas about 336,750, Not Mapped about 1,000 (before: 338,375 of 365,810, 92.5%). Guard `tests/cpl_analytics_t7_test.py`. 58 TOP ids missing from `TOP_Code_Lookup.xlsx`: [`data_sources`](../data_sources.md). **NEXT:** when `daily-dashboard.yml` run 49551420038 (dispatched on `9847cd10`, queued 13:29:46Z) ends, read the cards on Pages in Light and Dark against the expected figures, with #4832's three student columns; do not dispatch again. Noticed, not fixed: a body row shows around the sticky Total row on the Discipline card; `kb/_test_light_theme.py` fails 3 checks on main (lessons, *S813*).

**LIVE (#4834, merged `9366c2af`; S812, `r-commons-rank-and-burndown-eta-sam-2026-12-15`): COBIx's Dec 15 audit** (`TAIL_SET_ASIDE` on, one `burndown()` with a ratchet, the Priority List ranked by what a job frees; **DECIDED** `d-rank-replaces-wave-pillar-order-s812`); the paragraph as it stood: [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S813 checkpoint)*; method [`methodology-an-eta-needs-a-burndown-and-a-ratchet`](../../kb-notes/methodology-an-eta-needs-a-burndown-and-a-ratchet.md). **Live read (S813, `f-remint-pin-waits-on-readiness-rebuild-s813`):** `priority_items.json` on Pages (built 13:09:04Z) holds 14 jobs, all ranked, no pin: `mapped_remint_readiness.json` on main had no `pinned` block (the 13:09Z rebuild read main before #4834); run 49549935263 (#4837's push) should write it. **IN REVIEW (#4839, ready, low-risk, head `361b0a9d`; `d-rank-words-follow-owner-s813`): #4834's three follow-ups:** *Courses w/ objectives* opens a *Courses with objectives* view in the line sidebar; the Curate date reads TBA on a thin week; a COBI-owned job reads *COBI can act on it now* (`rankWho`; scores unchanged). **NEXT:** read `pinned.ready_not_pinned` in the rebuilt readiness file, then the Commons for *Next big move* and each row's *Ranked by what it frees* line. Then the SLO lane's hunt set-aside once hunt rows carry course ids; a ranked CTE top-200 builder (none is committed); rerun `mid-outcomes-compare.yml` (ready could reach about 845).

**S809 and S811: no person's name on a public page (#4805, merged Dec 15).** Its rulings and the paragraph as it stood: [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S811 checkpoint)*. Migration `s809_strip_name_attributions` (run 49438970984): a live read finds 0 rows with the stripped text. **NEXT:** the first rebuild's `--scrub` notices; a *Sam (retire…* form in `kb/status/commons.json` the patterns miss; the S810 handoff's three *Late addendum* follow-ups.

**S811 SkyPlover (2026-12-15): blank course descriptions and Not complete yet** (#4816, #4818, #4822 merged): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S812 checkpoint)*. **LIVE (S812):** `blank_description` reads 537 on main; #4827 folded the stale comment into `rebuild()`. **NEXT:** the 164 public outlines and the Peralta sample from a runner (`public_outline_found_not_read`); `scripts/pin_status_data.sh` restores or skips paired files together (`harvest_gap_census.json` with `commons_history.json`; S812's pin split, `commons_lessons` *S812*); the ETA chart shows no spend until billing past Nov 15 is pasted into `kb/reference/model_spend_daily.json`.

**Moved (S776 Dec 7):** S774's College Data Collection fold into the Commons (#4188, #4189; `d-cdc-fold-into-commons-sam-2026-12-04`, guard `tests/commons_cdc_fold.test.js`) and S775's header stamp (#4201, #4203 merged): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S776 Dec 7 checkpoint)*. **Sam's call, not session work:** the Phase 1 Dates row-name buttons at 15px wait on his card `q-phase1-row-height-target-size-s757d`.

**Moved (S766):** S765's runner fix (#4092) and its follow-up, and Mt. San Antonio's outlines (#4096) with the SLOs and programs-of-study plan: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S766 checkpoint)*. **Done (migration runner, S776):** an UPDATE file whose updated rows all stand unchanged rolls back ([`data_write_rollback`](../data_write_rollback.md), *Follow-ups*). **NEXT (Mt. San Antonio):** #4096 merged (S768); confirm its `.load` ran with a live read, then the SLOs and the programs of study (`claude/s765-mtsac-pos`), as the moved text lists.

**NEXT (stage 2, named, not started; COBIx's docs-coherence note):** eight items (`collection_rules.md` the one home of the rules, `holds_registry.json`, the memory load, the dependency map's cron read, area hunt readers, the refusal and round-trip tests, audit fixes 2(c) to 2(g), the quiet-blocker seed rows), verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S769 checkpoint), stage 2*.

**LIVE (#3554, `5a7a6f24`; #3533, Sam's go Nov 19): the CPL Commons front page:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. **NEXT:** the open data questions
on the ask (the 6-college status file against 0 blocked, the kinesiology rulings, the readable-course count, a COCI-only
recount); the generators' `#commons/data` links to `#collect`. Guard `tests/commons_front.test.js`. **DECIDED** `d-commons-front-page-routes-3554`, `d-commons-front-card-layout-3554`.

**LIVE (PR "Commons page clarity", Sam's eleven asks of 2026-11-21):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a per-college credential count for the CDC card's third line; the readable-course count so SLOs and objectives join the collection date; `commons_handover_summary()` carrying the term our reader names.

**LIVE: Needs you, one path per item, a way back, live saves (#3570 `c2ef4ce1`, S687):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (plain session, 2026-11-20)*. Guard `tests/commons_needs_you.test.js`. **DECIDED** `d-commons-needs-you-ranking-s687`.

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

**NEXT, course outlines (S759):** its five items and holds (Mt. San Antonio's extract arrived, above; North Orange is Sam's), verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. The Default environment allows `portalapi-laccd.elumenapp.com` and eLumen's `bakersfield`, `portalapi-bakersfield`, `api-prod`.

**NEXT, Commons Clarity** (`r-clarity-recs-after-remint-sam-2026-11-28`; item 1 done in #3976): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; items (2) to (4) stand there.

**RULED (Sam, 2026-12-10) `r-dash-path-to-2030-goal-rows-by-activity-sam-2026-12-10`: the dash's Path to 2030 chart picks its `workplan_goals` rows by `activity_id`** (3.1.1 to 3.1.3), never a name substring; it shipped with #4569. The paragraph as it stood: [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S812 second checkpoint)*.

**LIVE, standing in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, each with its NEXT:** the pile mint (`LSKL M9004`, S694 #3621, S695 #3626; four NEXT items), Subjects by confidence (#3620 to #3771; NEXT (1), derived titles as their own column), and every Commons card but Plan taking the Subjects card's design (#3743, #3748, S719).

**LIVE (S711, S712): outlines to find by hand,** `#collect/slos` (`d-outline-hunt-ranking-s711`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*. **NEXT:** load each outline Sam hands over, rerun the compare and the list.

**Older records, all standing** (S417 to S683): the pointer line and its DECIDED rows, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S746 checkpoint)*. **NEXT:** on the deployed tab, check that a college's `course_outcomes` rows carry its college name; Subjects' 93 stray codes stay with the curator.

**The restricted tables (S660), the College Collections ETA (S661) and the data dashboard NEXT (MIS course matches, COE regional demand, Copper Mountain's `catalog_url`, the College view on Sam's word):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*.

**S680 (2026-11-18), discontinued programs and the Spend line (#3491, #3503):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **RULE (since #4047):** a PR never commits `commons_data.json` or its sidecars; main builds them. **NEXT:** Sam's billing paste after Nov 15; `tests/course_outcomes_objectives_standing_test.py` in `course-outcomes-load.yml` before its load step.

**NEXT (older):** the ASE slice's public copy and the credential bodies after it; the path mock's items (Teach a rule on every reference, the Course auditor's confidence count, the `--cmn` tokens): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*.

**IN PROGRESS: the Common Course Reference tab retires into the Courses List (SkyJujube, 2026-11-04; #2776):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **NEXT:** the ways in, then the auditor's other triage tags as List filters, then delete the tab and its `uc_*` suites. Handoff: `docs/courses_retirement_handoff.md`.

**LIVE: rules G and M last in the confidence scorer, and their apply (S683, #3513; #3529, S688):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** rule G's `--fill-members` dry run, then the apply with `--expect` its own count, committing `kb/coci_minted_courses.json` with the receipt.

**DECIDED (S761)** `d-course-key-folded-s761` supersedes `d-course-key-normalized-s648`: [`course_key_collisions`](../../../kb/reports/course_key_collisions.md).

**RULED (Sam, 2026-12-09, #4478) `r-split-catalog-headline-sam-2026-12-09`, merged S791 (#4545, #4544):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S802 checkpoint)*. The `stuck` job is now five active colleges; settled and parked ones moved out (S802, below).
