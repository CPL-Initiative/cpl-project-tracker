---
title: "Program requirements harvest — lane state"
created: 2026-10-03
updated: 2026-12-16
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
 - "[[CLAUDE]]"
 - "[[docs/reference/lanes/sierra-retrieval-corpus]]"
 - "[[docs/program_requirements_harvest_lessons]]"
---

# Program requirements harvest

**What this lane is:** for every active program at the 115 credit colleges, a
record of how its courses count toward the award (required, choose N courses or
units from a list, open elective), the program total, the catalog year and the
source, plus the recommended term sequence where a college publishes one. From
it: which courses a learner qualifies for through CPL, and the units saved.

## Status

🔨 **Phase 0 (the census) built (S320, #1836; reader corrections S321-S322),
and the registry filled by apply on `main`.** Sam's three
statements that opened the lane are verbatim in the vault:
`CPLBrain/03-professional/braindumps/braindump-2026-10-03-1433-program-requirements-from-local-catalogs.md`.
The plan is a Claude Doc Sam edits and comments on:
[Program Requirements Harvest Plan](https://claude.ai/code/artifact/77ae8cb2-443b-45e3-b287-594c9c9b8744).

**The registry** (`kb/supabase_program_source_registry.sql`, four migrations applied live 2026-10-03): one row per college, a history table, one write path (`program_source_census_apply`, service role only), anon SELECT. Columns and Sam's 2026-10-03 rulings: lessons, S419.

**The census** (`kb/_program_source_census.py`, `program-source-census.yml`): reads each college's homepage on a runner, scores and dates its catalog link, applies weekly on `main` (Sundays 10:29 UTC). Its rules, politeness limits and governance note: lessons archive, S334. Guard: `tests/program_source_census_test.py`.

**Standing rulings, slices and decisions, S334 to S668** (Sheets 23 to 77; Phase 2; catalog-first collection; slices A, B and C; the course-id rescore; a GE-pattern page's one owner; the catalog sweep; Grok; the passing dry run; the structured-fields design; S639's five decisions): every pointer and slug as it stood, lessons archive 9, *Moved from the lane (S714 checkpoint)*. They stand.

**Older standing pieces** (the pilot, Phase 1: 20 records pass all four checks, capture `kb/_program_requirements_pilot.py`, guard `tests/program_requirements_pilot_test.py`; catalog addenda, `program_source_addenda`; outcomes beside the credential skills; the Cerritos Ironworker proof, the page reader `kb/_college_page_read.py` and `program_source_procedure_set`): each as it stood, lessons archive 9, *Moved from the lane (S714 checkpoint)*.

**A refusal is on the college's record (Sam, sheet 29 card 3, revised 2026-10-17; `sam-sheet-29-revised-refusal-workarounds-2026-10-17`).** ⚠️ **Automated reads still name the CPL Initiative in the user agent and still respect blocks and robots.txt.** The paragraph as it stood: lessons, *Moved from the lane (S653 checkpoint)*.

**Sam's ruling (2026-10-04): no Governance pass**, everything is public record; the tab shows its records marked **Beta draft** (vault braindump `braindump-2026-10-04-1115-program-requirements-tab-public-record.md`). The paragraph as it stood: lessons, *Moved from the lane (S684 checkpoint)*.

**The tab is in COBI** (Beta draft, #1860, `program_requirements.js`; five views: Progress, Catalogs, Sequences, Procedures and the List; no Sierra, Sam 2026-10-14): the paragraph as it stood, lessons, *Moved from the lane (S681 checkpoint)*.

**The List (`#program-requirements/list`):** one row per active COCI program, read only, and the workspace (a program's side panel carries its record's card). The paragraph as it stood: lessons, *Moved from the lane (S680 checkpoint)*.

**CPL Pathways reads the ROEP record (Sam, 2026-10-04 ~17:20Z):** every record shows, checked or not, each marked; no record is edited by hand. The paragraph as it stood: lessons, *Moved from the lane (S653 checkpoint)*.

**CPL Pathways (S744, S745):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S746 checkpoint)*; the record is [`cpl_pathways_lessons`](../../cpl_pathways_lessons.md).
**CPL Pathways, live (S746, S747):** verbatim in the lessons doc, *Moved from the lane (S750 checkpoint)*; the record is [`cpl_pathways_lessons`](../../cpl_pathways_lessons.md). Standing from it: **DECIDED** `d-trained-by-committees-only-s746` and `r-request-adopt-one-form-sam-2026-11-28`; the 32 records at older display builds stay as read (`f-older-display-builds-are-unrefiled-reads-s747`).

**The display build** (`kb/_build_roep_display.py`) writes each program's facts once, under one build stamp, to `program_requirement_records.display` (Sierra) and `cpl_pathways_roep_data.js` (the page); guard `tests/roep_display_test.py`. Its history (S327-S336): the lessons doc, *Moved from the lane (S346 compaction)*.

**Course objectives, collected with every SLO read (Sam, 2026-11-02):** `course_outcomes.kind` `objective`, never replacing an SLO row; the `objectives_reread_plan` has no step left; an objectives `.load` is written by hand. The paragraph as it stood: lessons, *Moved from the lane (S687 checkpoint)*.

**The nightly SLO read (Sam, 2026-11-01):** step 11 of [`scheduled_sessions`](../scheduled_sessions.md); the standing test runs before any `.load` (`p-outcome-load-without-standing-test-s681`). The paragraph as it stood: lessons, *Moved from the lane (S687 checkpoint)*.

🔨 **The reconcile pass (S392; `sam-reconcile-pass-after-harvest-2026-10-14`):** `kb/_program_requirements_reconcile.py` applies each college's steps (`kb/program_requirements_reconcile.json`) at extraction and on filed records (`step=reconcile`, no model call). The paragraph as it stood: lessons, *Moved from the lane (S647)*.

🔨 **Sam's rulings of 2026-11-17** (#3461, [`sam_rulings`](../sam_rulings.md); carried out in #3478, applied by run 44224714543, S679): the general education open slot stays OFF behind `GE_AREA_SLOT_FILL` until its self-recall run (NEXT (12)). The paragraph as it stood: lessons, *Moved from the lane (S691 checkpoint)*.

**Parked colleges, running a college, a wave and the display apply** (`program-requirements-college.yml`, `program-requirements-wave.yml`, `step=display`; `d-wave-one-branch-hard-stop-s644`, `d-wave-price-rate-floor-s644`): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S793 checkpoint), running*.

**No hard gates (Sam, 2026-11-28 3:17 PM PT, relayed in S752; `r-no-hard-gates-confidence-bars-sam-2026-11-28`):** every pass/fail gate in the harvest is a 0-100 confidence bar plus a public flag, with a worst-first triage view. The fields are named once, in `kb/_program_confidence_bar.py` (`confidence_bar`, `flags`; only `HARD_RULES` keep a record out). The paragraph as it stood, the kept-hard list included, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S755 checkpoint)*. Guard: `tests/program_confidence_bar_s752_test.py`.

**Display build `ec5874a88566`** (S754): [`roadmap_archive_9`](../../roadmap_archive_9.md), *S792 checkpoint 2, display build*.

**Standing pieces, the reader's page checks, the S742 to S766 posts and San Diego Mesa's found pages** (`d-extraction-gate-every-run-s653`, `d-one-spend-meter-s654`, `d-reads-stop-is-forty-dollars-s685`; next for Mesa, one free capture then a paid read of what it files, `hunt-programs-sdmesa-lookup-found-rule-b`): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S793 checkpoint), standing*.

**DECIDED (S753, #3971)** `d-places-none-held-only-s753`: only `HARD_RULES` keep a record out; a label or heading miss is a bar and a flag (guard `tests/no_hard_gates_guard_test.py`); the paragraph verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S758 checkpoint)*. **NEXT before the next capture wave:** conversion 7's label gate becomes a flag (`f-conversion7-label-gate-s753`).

**Collect by Jan 15** (Sam's target; the plan on #4453; #4471 runs the census after every outcomes load; #4472 files `source_found`): the paragraph as it stood, with its NEXT (COBIx's freshness spec on #4455, items 3 to 6), verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S792 checkpoint 2, Collect by Jan 15)*.

**Open from S792:** Clovis check 11 (the reader fix is #4913, S821n, 2026-12-16; **NEXT** the reread and one load of both kinds, `hunt-courses-sjcc-clovis-outline-leads`, recheck Dec 17), the Glendale and Merced guest reads, Delta's PLO book (BLOCKED); the paragraph verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S808 checkpoint)*.

**NEXT, in order** (Sam's work order of Nov 20 ranks collection by the M-ID cards each fix unblocks, `r-collect-for-mids-work-order-sam-2026-11-20`: outline fills first, program records second, **DECIDED** `d-mid-ranking-orders-lane-1-s690`; every block is listed until the Commons shows it, `r-a-block-is-a-block-sam-2026-11-21`): (0) Standing, each with its slug (never force a re-extraction blind, never rerun an unexplained read or load, read a PR's whole thread first, the conductor alone writes `.apply`, no PR commits `commons_data.json`): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S792 checkpoint)*. (1) **Outline readers** (step 11, [`scheduled_sessions`](../scheduled_sessions.md)), by the M-ID cards each improves (`f-outline-ranking-s691`): the queue is empty until a census, a harvest capture or a verdict row changes; De Anza, College of Marin and Antelope Valley ride the eLumen guest road and the other new readers ([`commons`](commons.md), *NEXT, course outlines (S755)*); Palo Verde waits on a reader; the standing test in `course-outcomes-load.yml`, the staff-names question and the 12 still-taught hand-ins: lessons, *Moved from the lane (S727 checkpoint)*, NEXT (1). The 30-day artifact and Golden West's 476 header rows (hunt rows, recheck 2026-12-03): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S786 checkpoint)*. (2) **Merges on the check, one at a time:** #4071 merged (`a278214e`). Rule A's matcher (#4084) and the three held colleges' land (#4087) are done. Item 1's S768n paid reads: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S786 checkpoint)*. **S773n's four firings** (item 1's land PRs, rule A's floor and heading tail, the passed-over pins, the lookup taking the pin as the next PR with a second reader, `hunt-programs-i1read-pins-not-tried-s773n`): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S786 checkpoint)*. The next program loads follow COBIx's plan (his consolidated list of 2026-12-01; the handoffs carry its order, and no committed copy exists): PR 6 (105 found pages the finder refused; `HARD_RULES` stay Sam's list) then PR 12 (`ncl_lookup` on PDF captures, the 9 `held_for_person` records; Taft 46197 is 16725 renamed, 46319 a real program kept with a not-yet-in-catalog note), and PR 16 (the census's `COCI_ONLY` and stalled counts). Stale rereads (Mission's address) and Hartnell's short capture: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S786 checkpoint)*. Keep-better before every `step=reread`. (3) **The found pages at five colleges (#4040) and the finder's state:** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S811 checkpoint)*. (4) **The title-and-award lookup** (`kb/reference/ncl_lookup_per_college_s757.json`): done at the seven colleges of #4041 and S763 night's six (Citrus and Moreno Valley held off the land, above); remaining: the smaller on-colleges, then the 35 PDF-route colleges; Moorpark 39413 and 39414 both point at `/transfer-information/c-id/`, which looks wrong; Taft's two child pages (#4020). **Pins that would gain a record:** Santa Monica 45012 (pp. 99-100 print 12 of 13 codes), Golden West 18418 (`administration-justice-aa/`). S786n's Cuesta, Los Medanos and Imperial Valley 38186 reads (`hunt-programs-los-medanos-six-pins-not-read`, `hunt-programs-imperial-valley-38186-page-claimed`): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S787 checkpoint)*. (5) **Cosumnes River's `set` step** and Modesto 06671's self-recall: verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *(S811 checkpoint)*. (6) **The coverage-omits records left to assign** under the reading `state_course_not_on_page`: Diablo Valley 39775; Porterville 33085 (after the 06773 guard, (9)). A later reconcile rescores coverage false on a record the reading turned true, so s748c and s750a rerun after one (s750a's reader, MINOR). (7) Los Medanos' four units gaps: *(S811 checkpoint)* in `roadmap_archive_9`. (8) **Reader changes:** Los Angeles Pierce 19181; Grossmont 21402; Mt. San Antonio 43777 and 43999 (department headings); Sierra's `or_units` step (40181, 31922, 31923). (9) **The follow-up PR** (after the waves): first the Porterville 06773 guard (`f-porterville-06773-flips-on-reconcile-s731`; no Porterville reconcile before it), then the minors, old (lessons, *Moved from the lane (S748 checkpoint)*, NEXT (6)) and S748's (lessons, *S748*, *Readers' MAJORs and MINORs*). (10) **Holds S748 did not reach** (San Jose City 18449 to Glendale 44488, then a fresh census's wave): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S786 checkpoint)*. (11) **Older levers, the printed-course files and the older queue:** lessons, *Moved from the lane (S748 checkpoint)*, NEXT (7) to (16). **Hunt rows, owner Sam, recheck 2026-12-09** (Cerritos 02235, Madera 39810, San Jose City 22225, Allan Hancock 19928, Sierra 33639, Reedley 20762, Solano 43134, Santa Monica 43767, with their slugs): [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S754 checkpoint)*; the older lists: lessons, *Moved from the lane (S748 checkpoint)*.


**Not complete yet, unblocked (S811):** **DECIDED** `d-hand-read-batch-public-line-s811`; 102 hand-read records LIVE
(84 public; rollback `checks->'hand_filed'->>'batch'='hand_filed_20261214'`; guard
`tests/program_requirements_hand_filed_s811_test.py`). The paragraph as it stood: [`roadmap_archive_9`](../../roadmap_archive_9.md),
*Moved from lanes/program-requirements-harvest (S812 checkpoint)*. **LIVE (S812, Dec 15):** the census filled the
three-group split as projected: gap 1,937, collected with a gap 2,383, set aside 158 (universe 20,282, passing 15,804).

**LIVE (S819, Dec 16): the 446 staged records and Sierra's lab codes.** #4899 merged 06:52Z: 441 of the 446 loaded at 18 colleges, 246 public (live check 07:07Z); the gap census at 07:12Z reads 18,674 of 19,803 offered programs collected, 1,129 left, 18 colleges at 100%. **RULED (Sam, Dec 16)** `r-staged-446-ccsf-four-glendale-hunt-sierra-seven-hidden-until-subject-sam-2026-12-16`: CCSF 09178, 17952, 30907 and 36386 do not load (hunt row, recheck Dec 23); Glendale 11180 stays on its hunt row; the Sierra seven stay hidden until their codes carry a subject. #4919 merged 15:53Z (`kb/_program_requirements_lab_subject.py`; reread run 49838645865): a Sierra lab code takes its lecture's subject; live at 16:00Z, ten Sierra records are public and none shows a bare lab code. **NEXT:** remove the four Sierra hunt rows; the reader's `&` pairs (where a page prints "&", a lab still shows as its lecture's alternative); Sierra 10808 and 12059 read the wrong section; Southwestern 08156's reread; Taft 30281 to 30283's award text; two held pair rows to the hunt list.

**curriQunet capture-only waves (S812, Dec 15; extract=0, $0 spent):** filed on branches `claude/harvest-wave-s812a`,
`-s812b` and `-s812c` (no PRs; each holds `kb/program_requirements_wave/<wave>.md`). New entries that would extract, at
$0.10 each: s812a Berkeley City 24, Allan Hancock 11, Cuesta 9, Chaffey 2, Moreno Valley 2, Butte 0, Chabot 0, San
Diego City 0; s812b Fresno City 5, Gavilan 4, Imperial Valley 1, Norco 1, Feather River 0, Irvine Valley 0, Laney 0,
San Diego Mesa 0 (59 entries, about $5.90, across a and b). s812c (run 49523398771: Las Positas, Madera, Merritt,
Palomar, Reedley, Riverside City, San Diego Miramar, Rio Hondo) was still on Rio Hondo's capture at S813's checkpoint,
so `s812c.md` is not filed. 27 curriQunet colleges were found, not 28. No reread is ready in a or b. **S813:** wave
`s813a` (run 49549293914, dispatched 13:18Z Dec 15, branch `claude/harvest-wave-s813a`, `extract=0`, $0) captures the
last three: Saddleback, Santa Ana, College of Alameda; in progress at the checkpoint. **S821n read all four** (127 listed, s813a 64: 108 are rereads of filed records, 19 have no record and 10 of those found a page,
Fresno City's five at 100%; landing the branches moves no count, since the census reads `sources.json`:
`hunt-programs-capture-waves-unlanded-s821n`, recheck Dec 18). **NEXT:** a paid read only under tail mode (25 or more ready, or a hunt row frees a batch);
Bakersfield 09247's pin waits on a person's confirm; Hancock 45970 Barbering stays blocked.

**RULED (Sam, 2026-12-09, about 5:31 PM PT, #4478)** `r-set-aside-not-in-catalog-ad-sam-2026-12-09` amends `r-not-in-catalog-abc-sam-2026-11-28`: the not-in-catalog rounds' letters A and D leave the gap as *set aside, college to confirm* (the census's `set_aside` block; `kb/_program_confidence_bar.py` `SET_ASIDE_LETTERS`), out of the programs and program outcomes targets, replacing the typed `COCI_ONLY = 713`; B and C stay until the title-suffix fix re-runs. `r-catalog-only-programs-count-sam-2026-12-09`: catalog programs missing from COCI count in the target, flagged for the college to fix (the catalog-only census is still to build). Rows: `kb/migrations/2026-12-10_cobix_4478_cpl_memory_rows.sql`.

**S793 to S803n before the re-plan, tail mode, the bounded builds, the Collect headline's tail rule and the rotation (S803n to S812n):** the paragraph as it stood, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S819 checkpoint)*. Standing from it: **RULED, tail mode** (Sam, 2026-12-13): a paid program read fires only at 25 or more ready (`python3 scripts/programs_ready_to_read.py`) or when a hunt row frees a batch; free rotation captures run on Monday's and Thursday's first firing only; no keep-better reread. **NEXT:** Thursday Dec 17's rotation (the next five by newest `loaded_at`); the `outline_source` hunt rows; Porterville after the 06773 guard. Pasadena #4568 merged 2026-12-11.
