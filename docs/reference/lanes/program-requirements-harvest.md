---
title: "Program requirements harvest — lane state"
created: 2026-10-03
updated: 2026-12-01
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

**Parked, displayed or standing as filed earlier** (no college is parked: the census reads `parked_college` 0, S754; eleven colleges, Monterey Peninsula to Butte; Redwoods and De Anza open; a choose-courses list's printed units are its floor, Sheet 144 card 2): lessons, *Moved from the lane (S644)*. **A refused read follows [`blocked_sources`](../blocked_sources.md) before any card.**

**Running a college:** `program-requirements-college.yml` (`college`, `extract` default `1`, so leaving it out spends; `limit`, `step`, `force` adds programs and never limits; `route`). A run files to the branch it ran on: a paid run goes on the college's branch, never `ref main`.
**A wave** (`program-requirements-wave.yml`, #3191): up to eight colleges on distinct hosts, one branch, one PR, one filing job, no table written (lessons, *Running a wave*). **DECIDED** `d-wave-one-branch-hard-stop-s644`, `d-wave-price-rate-floor-s644`.
**The display apply (#3190, #3204, #3495):** `step=display` writes the whole build, `display_college` one college; no display receipt is committed (the private bucket `cpl-receipts` holds it). The two paragraphs as they stood: lessons, *Moved from the lane (S687 checkpoint)*.

**No hard gates (Sam, 2026-11-28 3:17 PM PT, relayed in S752; `r-no-hard-gates-confidence-bars-sam-2026-11-28`):** every pass/fail gate in the harvest is a 0-100 confidence bar plus a public flag, with a worst-first triage view. The fields are named once, in `kb/_program_confidence_bar.py` (`confidence_bar`, `flags`; only `HARD_RULES` keep a record out). The paragraph as it stood, the kept-hard list included, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S755 checkpoint)*. Guard: `tests/program_confidence_bar_s752_test.py`.

**Display build `ec5874a88566` is live** (S754, #3969; it carries `checks.confidence_bar` and `checks.flags` to every displayed program; the census of 2026-11-29 on `main`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S758 checkpoint)*.

**Standing pieces moved at the S739 checkpoint** (the extraction gate and one spend meter, `d-extraction-gate-every-run-s653` and `d-one-spend-meter-s654`; cheap piles under Sam's collect-with-gaps ruling, `sam-collect-with-gaps-2026-11-17`; the unblocker step, `scheduled_sessions` step 12; Rule D, `d-rule-d-from-committed-previews-s687`): each as it stood, lessons archive 9, *Moved from the lane (S739 checkpoint)*. They stand.

**The reader's page checks (#3514, #3587, #3590) and the reread waves** (rules A to D and `fold`; `refused_filed`; keep-the-better; the S683 reread plan, worked through row 73 in S691; the $40 stop per college per run, `d-reads-stop-is-forty-dollars-s685`): the paragraph as it stood, with its slugs, lessons archive 9, *Moved from the lane (S714 checkpoint)*.

**NEXT from S749** (the catalog speed-up, `r-catalog-speedup-recs-sam-2026-11-28`; the signed-in verdicts, `f-program-verdict-needs-signed-in-reviewer-s749`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S757 night checkpoint)*; its open items are in NEXT (2) to (4) and (11).

**S742's and S750's posts and decisions:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S745 checkpoint)* and *(S754 checkpoint)*.

**S754's posts and decisions** (SkyGannet, the routine's 06:12Z run of 2026-11-29; `m-collection-s754`, `d-wave-not-held-for-conversion7-s754`, `d-finder-clean-cohort-only-s754`, `d-whole-display-build-carries-bars-s754`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S755 checkpoint)*; counts per program: lessons, *S754*.

**S755's posts** (SkyAuk, Sam's plain session of 2026-11-29: the blocked-120 pins #3982 to #3986, `r-round-pins-bind-low-coverage-sam-2026-11-29`, `f-round-pins-thin-match-s755`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S756 checkpoint)*.

**S756's posts** (SkyTern, Sam's plain session of 2026-11-29: San Joaquin Delta landed, El Camino's nine pins): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S757 night checkpoint)*.

**S757 night's posts** (the routine's 06:12Z run of 2026-11-30; `m-collection-s757n`; the merge block it hit cleared with #4003): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S758 checkpoint)*.

**NEXT from S756, the pins:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S758 checkpoint)*; what stands of it is S758's pins PR (#4020) below.

**S758's posts** (SkyShearwater, Sam's plain session of 2026-11-30: #4007's seven falses, the pins #4020, the pin check #4011, El Camino's crosswalk #4021) **and IN FLIGHT (S758)** (the found-page pass): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S759 checkpoint)*.

**S759's posts** (SkyPetrel, the routine's 06:12Z run of 2026-12-01; `m-collection-s759`): 127 new programs (131 rows inserted, 16 replaced by reread) for about $7.60. **#4037** (Irvine Valley: 11 new records, 13 rows replaced, $2.39) merged in S760; the other four merged in S761 after #4047, one at a time: #4038 (`a82485ee`), #4039 (`7364ccc4`), #4041 (`96eee0e6`), #4040 (`5d5b8e07`; the census test kept both sides, the S741 count 1848 + 3 = 1851). **#4040** found pages (Diablo Valley 20, Alameda 11, Gavilan 7, Glendale 12, Skyline 31; Lemoore 0), Skyline loaded under the pages floor (`d-skyline-loaded-under-pages-floor-s759`); **#4038**, **#4039** the stale rereads (Crafton Hills 41675 held, `d-crafton-41675-sibling-record-stays-s759`); **#4041** the lookup, 36 rows at six colleges; a load also posts older no-block records (`p-load-inserts-older-no-block-records-s759`). Counts: lessons, *S759*.

**DECIDED (S753, #3971)** `d-places-none-held-only-s753`: only `HARD_RULES` keep a record out; a label or heading miss is a bar and a flag (guard `tests/no_hard_gates_guard_test.py`); the paragraph verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S758 checkpoint)*. **NEXT before the next capture wave:** conversion 7's label gate becomes a flag (`f-conversion7-label-gate-s753`).

**NEXT, in order** (Sam's work order of Nov 20 ranks collection by the M-ID cards each fix unblocks, `r-collect-for-mids-work-order-sam-2026-11-20`: outline fills first, program records second, **DECIDED** `d-mid-ranking-orders-lane-1-s690`; every block is listed until the Commons shows it, `r-a-block-is-a-block-sam-2026-11-21`): (0) Standing, each with its slug: lessons, *Moved from the lane (S750 checkpoint)*, *(S748 checkpoint)* and *(S742 checkpoint)*, NEXT (0), and [`conductor_mode`](../conductor_mode.md). The ones that bite first: never force a re-extraction blind (`d-rccd-pilot-no-blind-force-s671`) and never rerun a read or a load whose result is unexplained (`d-west-valley-no-blind-rerun-s727`); read a PR's whole thread before its merge or any apply of a file it carries (`p-apply-before-thread-read-s685`); since #4047 (S761) a PR never commits `commons_data.json` or its sidecars, main builds them; the conductor alone writes `.apply`, after an APPLY verdict and a clean pre-read, on its own apply branch (`d-conductor-owns-applies-s720`, `d-applies-on-own-branch-s742`); a paid read goes on a sibling branch (`p-paid-read-on-sibling-avoids-cancel-s742`); a worker's push counts once `git ls-remote` shows its head (`p-worker-push-proved-by-ls-remote-s731`). S748's and S750's standing lessons: there, too. (1) **Outline readers** (step 11, [`scheduled_sessions`](../scheduled_sessions.md)), by the M-ID cards each improves (`f-outline-ranking-s691`): the queue is empty until a census, a harvest capture or a verdict row changes; De Anza, College of Marin and Antelope Valley ride the eLumen guest road and the other new readers ([`commons`](commons.md), *NEXT, course outlines (S755)*); Palo Verde waits on a reader; the standing test in `course-outcomes-load.yml`, the staff-names question and the 12 still-taught hand-ins: lessons, *Moved from the lane (S727 checkpoint)*, NEXT (1). **For a person:** delete the 30-day artifact `course-outcomes-45026998155-part1` (`p-lan-not-outcomes-only-filed-names-s703`). **Golden West's 476 header rows** (`f-golden-west-476-header-rows-s690`; plan on `claude/s690-goldenwest-header` 0995d8b5) wait on a plain session's review. (2) **Merges on the check, one at a time:** the S759 loads all landed in S761 (#4047 first, then #4038, #4039, #4041, #4040), and the checkpoint #4050 kept its side of `kb/status/program-requirements.json` plus the census's `gaps_noted` 2093. The next program loads follow COBIx's plan (`CPLBrain/04-projects/cpl-initiative/resources/20261201_cobix_consolidated_agreed_changes.md` (the vault)): PR 6 (105 found pages the finder refused; `HARD_RULES` stay Sam's list) then PR 12 (`ncl_lookup` on PDF captures, the 9 `held_for_person` records; Taft 46197 is 16725 renamed, 46319 a real program kept with a not-yet-in-catalog note), and PR 16 (the census's `COCI_ONLY` and stalled counts). Mission needs its 2026-27 catalog link. Keep-better before every `step=reread`. (3) **The found pages are loaded at five colleges** (#4040: Diablo Valley, Alameda, Gavilan, Glendale, Skyline); out of it: Gavilan 06111 (empty list), Lemoore 33017 (rule B), Skyline 39394 (a wrong found_read) and 07651 (13 units against a printed 18 to 19, page not read by hand), San Mateo's 18 (rule B), Saddleback (its repeat window), Napa 11495 (narrative), El Camino's 24 and Delta's 3 (only from a fetch the catalog accepts), Delta's 11 rule-B pages; the 26 Crafton Hills found-page records of #4007 have no load receipt on `main`. The wider wave (`o-found-pages-194-programs-s748`, `d-finder-clean-cohort-only-s754`) follows a person's read of a sample under rule B. **Next run:** `load_rows` posts a record with empty blocks though hard rule `no_record` names it. (4) **The title-and-award lookup** (`kb/reference/ncl_lookup_per_college_s757.json`): done at Mt. San Antonio, Butte, Rio Hondo, Foothill, Victor Valley, Fresno City and Norco (#4041); remaining on-colleges, `unsearched` descending: Citrus 8, Ventura 6, Imperial Valley 6, Fullerton 6, Riverside City 5, Moorpark 5, Moreno Valley 4 and smaller; the 35 PDF-route colleges are a later slice; Taft's two child pages (#4020). (5) **The stale parked mentions landed (#4035, S760)** with the parked guard test; next **Cosumnes River's `set` step:** guard it on the record's own `ge_pattern` before any reread (`d-cosumnes-set-step-not-reread-s757n`; `claude/s757n-pins-cosumnes`). (6) **The coverage-omits records left to assign** under the reading `state_course_not_on_page`: Diablo Valley 39775; Porterville 33085 (after the 06773 guard, (9)). A later reconcile rescores coverage false on a record the reading turned true, so s748c and s750a rerun after one (s750a's reader, MINOR). (7) **Los Medanos' four units gaps are gaps noted** (01531, 30466, 32029, 32030; no printed figure reaches 60, `f-los-medanos-four-units-gaps-noted-s759`). (8) **Reader changes:** Los Angeles Pierce 19181; Grossmont 21402; Mt. San Antonio 43777 and 43999 (department headings); Sierra's `or_units` step (40181, 31922, 31923). (9) **The follow-up PR** (after the waves): first the Porterville 06773 guard (`f-porterville-06773-flips-on-reconcile-s731`; no Porterville reconcile before it), then the minors, old (lessons, *Moved from the lane (S748 checkpoint)*, NEXT (6)) and S748's (lessons, *S748*, *Readers' MAJORs and MINORs*). (10) **Holds S748 did not reach** stand as the moved text lists them (lessons, *Moved from the lane (S748 checkpoint)*, NEXT (3) to (5)): San Jose City 18449; San Diego City 22352, 38732; Cabrillo 11293; Contra Costa 33660; East Los Angeles 31017 (54-61 around the printed 60; **DECIDED** `d-list-minimum-units-refused-s748`); Santa Barbara City 30746; Sierra 21525 (a tie, **DECIDED** `d-sierra-21525-not-reread-s748`); West Valley 35588; Southwestern 30344 and 32693 (read worse, not reread), Antelope Valley; Saddleback's `repeat` window before its next read (`f-saddleback-repeat-window-s731`); College of the Desert behind robots.txt; Glendale 44488 the college's call. Then a fresh census's wave over its largest gaps (`f-yield-from-census-gaps-s748`). (11) **Older levers, the printed-course files and the older queue:** lessons, *Moved from the lane (S748 checkpoint)*, NEXT (7) to (16). **For a person** (Cerritos 02235, Madera 39810, San Jose City 22225, Allan Hancock 19928, Sierra 33639, Reedley 20762, Solano 43134, Santa Monica 43767, with their slugs): [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S754 checkpoint)*; the older lists: lessons, *Moved from the lane (S748 checkpoint)*.
