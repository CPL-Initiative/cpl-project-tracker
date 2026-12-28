---
title: "Program requirements harvest — lane state"
created: 2026-10-03
updated: 2026-12-27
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

**COURSE OUTLINES, the missing pieces run (S880, Dec 27; [plan](../../plans/missing_pieces_run_plan.md)). Eleven colleges are LIVE, 8,305 outlines:** Mendocino 991, Barstow 460, Woodland 320, Palo Verde 414, Imperial Valley 537, Madera 459, Yuba 801, College of the Canyons 1,960, Ventura 870, Moorpark 853 and Oxnard 640. Rows, runs and what each prints: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880, third checkpoint*.

- **The last five loads' receipts are filed (#5616),** with their live counts (Yuba 799 courses, Canyons 1,950, Ventura 867, Moorpark 850, Oxnard 633); `hunt-courses-canyons-outlines-emailed` is closed. The loads met the Courses goal that the second mapped re-mint waited on ([`common-subjects-reference`](common-subjects-reference.md)). **NEXT:** count the missing pieces again. Left as it is, `kb/course_outcomes/vcccd_course_search.run` starts nothing; whoever changes it next replaces its two `--full` lines, or Moorpark and Oxnard are read a second time.
- **How they are matched:** an active course outside every active program is matched by its own state course number (#5590), and a rule per college says how its outlines name their headings (`TEMPLATE_BY_HOST`, #5591). The Ventura rows carry `source_vcccd_course_search` at confidence 85. Madera's outlines name their authors, so its page files stay off. **Owed:** eLumen colleges loaded before December 27 may hold rows at 30 that this rule lifts to 90, a guarded update with its own receipt.
- **San Diego Continuing Education prints no course outcomes.** Its 198 outlines are live with their objectives; its program outcomes are live too (next line).
- **PROGRAM OUTCOMES are LIVE on 788 more program records, 2,451 outcomes** ([#5621](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5621) the files, #5626 and #5627 the applies, each read back as declared, 22:24Z and 22:40Z): De Anza 225 records and 759 outcomes, Rio Hondo 212 and 932, Santiago Canyon 251 and 438, San Diego College of Continuing Education 100 and 322. Add-only: a round writes nothing if one of its records already holds an outcome, and each has its `_rollback.sql`. San Diego prints one list a department, so its 100 carry `outcomes_set_by_the_department` (96 at confidence 50, four at 30) and the pages say *Set by the department for all its programs.* Where a page serves several certificates, the college's public eLumen view decides, by control number.
- **The rest of the 25 colleges that lack the most hold 2,038 records with none** (`kb/program_outcomes_leads.json`). **NEXT, in work on `claude/program-outcomes-2-s880`: thirteen colleges, 1,148 records.** Five need no new read (Glendale 191, Merced 174, Antelope Valley 65, Contra Costa 57, San Francisco 48); eight take one read each (Reedley 192, Hartnell 92, Merritt 70, Santa Ana 69, Cuesta 54, Irvine Valley 49, Feather River 44, Foothill 43). The same branch writes the live counts of the first two rounds into `kb/_program_outcomes_add.py` (`LIVE_RESULT`). Then five colleges that print a set a department, 585 records: Victor Valley 185, El Camino 162, Mt. San Jacinto 114, Sierra 73, Cañada 51. None found at Mt. San Antonio (125); Southwestern (51) and Clovis (44) refuse the read, and nobody asks again; 85 at Rio Hondo and Santiago Canyon matched nothing printed. North Orange's 81 stay Sam's.
- **Colleges that print their own CPL standing beside each course:** Madera (*Credit for Prior Learning Addendum*, kept as `cpl_addendum`; its report 511), San Jose City (report 276, 845 rows) and Las Positas (*CPL Request*, 517, 944 rows). None is read whole or shown yet; it would say which courses each college has opened to CPL. **To tell Sam.**
- **Nothing to read:** Compton's and Calbright's guest lists are empty (recheck Dec 29); MiraCosta and Pasadena stand as they were.

**Course outlines and the guest road, S828 to S880n:** [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint* (the night runs of Dec 23 to 27) and [`roadmap_archive_10`](../../roadmap_archive_10.md) (*S865* and *S856 checkpoint*). Standing: **DECIDED** `d-second-preparation-run-in-unused-full-read-slot-s828`, `d-outline-index-keeps-decimal-codes-mark-s853`, `d-outline-queue-counts-reread-files-outrank-census-s854`, `d-guest-loaded-colleges-get-no-catalog-reread-s855`, `d-golden-west-24-older-rows-stay-newer-read-current-s872n`; Connect item 3 is HELD ([`commons`](commons.md)). **NEXT:** the day's outline runs by `python3 scripts/next_slo_colleges.py --next`; three reads wait for a full-read slot (Gavilan's eleven and the Sequoias's five common-numbered outlines, Victor Valley's 41 on index 50931905814); Coastline's `cccd` load, `--dry` first; Crafton Hills's ten outlines with no SLO parsed print none (ten older outlines, read Dec 28), and the reread needs a per-course record of that before the queue stops offering them (`hunt-courses-crafton-hills-ten-outlines-no-slo-parsed-s880n`, recheck Jan 4); Los Medanos's reread is live (33 courses, #5641) and 42 of its codes have no page in the 2026-2027 catalog (`hunt-courses-los-medanos-42-empty-pages-s880n`); the fresh Peralta index 52238075606 offers rereads of 26 courses at College of Alameda, 16 at Laney and 2 at Berkeley City; the Commons SLO lists show both rows of a reread (`hunt-courses-commons-slo-list-shows-superseded-reads-s872n`); College of San Mateo's 23 whole-number rows; Rio Hondo's reread; Copper Mountain (Sam) and Ohlone on their hunt rows.

**S858 and S859 (Hartnell's 578 outlines live; De Anza's double load undone, #5257; Bakersfield, San Jose City):** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S865 checkpoint)*. Open: `hunt-courses-hartnell-handover-lacks-thirteen-subjects-s859`.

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

**CPL Pathways (S744 to S747):** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S856 checkpoint)*; the record is [`cpl_pathways_lessons`](../../cpl_pathways_lessons.md). Standing: **DECIDED** `d-trained-by-committees-only-s746`, `r-request-adopt-one-form-sam-2026-11-28`.

**The display build** (`kb/_build_roep_display.py`) writes each program's facts once, under one build stamp, to `program_requirement_records.display` (Sierra) and `cpl_pathways_roep_data.js` (the page); guard `tests/roep_display_test.py`. Its history (S327-S336): the lessons doc, *Moved from the lane (S346 compaction)*.

**Course objectives, collected with every SLO read (Sam, 2026-11-02):** `course_outcomes.kind` `objective`, never replacing an SLO row; the `objectives_reread_plan` has no step left; an objectives `.load` is written by hand. The paragraph as it stood: lessons, *Moved from the lane (S687 checkpoint)*.

**The nightly SLO read (Sam, 2026-11-01):** step 11 of [`scheduled_sessions`](../scheduled_sessions.md); the standing test runs before any `.load` (`p-outcome-load-without-standing-test-s681`). The paragraph as it stood: lessons, *Moved from the lane (S687 checkpoint)*.

🔨 **The reconcile pass (S392; `sam-reconcile-pass-after-harvest-2026-10-14`):** `kb/_program_requirements_reconcile.py` applies each college's steps (`kb/program_requirements_reconcile.json`) at extraction and on filed records (`step=reconcile`, no model call). The paragraph as it stood: lessons, *Moved from the lane (S647)*.

🔨 **Sam's rulings of 2026-11-17** (#3461, [`sam_rulings`](../sam_rulings.md); carried out in #3478, applied by run 44224714543, S679): the general education open slot stays OFF behind `GE_AREA_SLOT_FILL` until its self-recall run (NEXT (12)). The paragraph as it stood: lessons, *Moved from the lane (S691 checkpoint)*.

**Parked colleges and running a wave; the standing reader pieces and San Diego Mesa** (`d-wave-one-branch-hard-stop-s644`, `d-extraction-gate-every-run-s653`, `d-reads-stop-is-forty-dollars-s685`): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S838 checkpoint)*.

**No hard gates (Sam, 2026-11-28 3:17 PM PT, relayed in S752; `r-no-hard-gates-confidence-bars-sam-2026-11-28`):** every pass/fail gate in the harvest is a 0-100 confidence bar plus a public flag, with a worst-first triage view. The fields are named once, in `kb/_program_confidence_bar.py` (`confidence_bar`, `flags`; only `HARD_RULES` keep a record out). The paragraph as it stood, the kept-hard list included, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S755 checkpoint)*. Guard: `tests/program_confidence_bar_s752_test.py`.

**Display build `ec5874a88566`** (S754): [`roadmap_archive_9`](../../roadmap_archive_9.md), *S792 checkpoint 2, display build*.

**DECIDED (S753, #3971)** `d-places-none-held-only-s753`: only `HARD_RULES` keep a record out; a label or heading miss is a bar and a flag (guard `tests/no_hard_gates_guard_test.py`); the paragraph verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/program-requirements-harvest (S758 checkpoint)*. **NEXT before the next capture wave:** conversion 7's label gate becomes a flag (`f-conversion7-label-gate-s753`).

**Collect by Jan 15** (Sam's target; the plan on #4453; #4471 runs the census after every outcomes load; #4472 files `source_found`): the paragraph as it stood, with its NEXT (COBIx's freshness spec on #4455, items 3 to 6), verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/program-requirements-harvest (S792 checkpoint 2, Collect by Jan 15)*.

**Open from S792** (Clovis check 11 done; the Glendale and Merced guest reads; Delta's PLO book, BLOCKED): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S838 checkpoint)*.

**NEXT, first: the missing pieces run** ([plan](../../plans/missing_pieces_run_plan.md); Sam, 2026-12-26).

**NEXT, the standing queue behind it** (Sam's work order of Nov 20 ranks collection by the M-ID cards each fix unblocks, `r-collect-for-mids-work-order-sam-2026-11-20`: outline fills first, program records second, **DECIDED** `d-mid-ranking-orders-lane-1-s690`; every block is listed until the Commons shows it, `r-a-block-is-a-block-sam-2026-11-21`; never force a re-extraction blind, never rerun an unexplained read or load, the conductor alone writes `.apply`). The list as it stood, with its pointers and slugs: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*. Still open in it:

- **Program loads:** PR 6 (105 found pages the finder refused), PR 12 (`ncl_lookup` on PDF captures, the 9 `held_for_person` records), PR 16 (the census's `COCI_ONLY` and stalled counts); keep-better before every `step=reread`.
- **The title-and-award lookup:** the smaller colleges, then the 35 whose route is a PDF; Moorpark 39413 and 39414 both point at `/transfer-information/c-id/`, which looks wrong; Taft's two child pages (#4020); pins that would gain a record at Santa Monica 45012 and Golden West 18418.
- **Records:** Diablo Valley 39775 and Porterville 33085 under `state_course_not_on_page`; the Porterville 06773 guard first (`f-porterville-06773-flips-on-reconcile-s731`; no Porterville reconcile before it).
- **Reader changes:** Los Angeles Pierce 19181, Grossmont 21402, Mt. San Antonio 43777 and 43999, Sierra's `or_units` (40181, 31922, 31923).
- **Eight hunt rows Sam owns** (recheck was Dec 9), named in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S754 checkpoint)*.

**Not complete yet, unblocked (S811, S812):** **DECIDED** `d-hand-read-batch-public-line-s811`; 102 hand-read records LIVE: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S856 checkpoint)*.

**The 446 staged records and Sierra's lab codes (S819, #4899, #4919; Sierra's lab rows, S821, #4930 merged 2026-12-16):** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S833 checkpoint)*; standing `r-staged-446-ccsf-four-glendale-hunt-sierra-seven-hidden-until-subject-sam-2026-12-16`. **NEXT:** the reader's pairing word where a page prints "&", then recheck the ten on Dec 23 (`hunt-programs-sierra-lab-taken-with-read-as-alternative-s821`); Sierra 10808 and 12059 read the wrong section; Southwestern 08156's reread; Taft 30281 to 30283's award text; two held pair rows to the hunt list.

**curriQunet capture-only waves (S812, S813, read by S821n):** the paragraph as it stood, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S821 checkpoint)*. Landing the four wave branches moves no count (`hunt-programs-capture-waves-unlanded-s821n`, recheck Dec 18). **NEXT:** a paid read only under tail mode (25 or more ready, or a hunt row frees a batch); Bakersfield 09247's pin waits on a person's confirm; Hancock 45970 Barbering stays blocked.


**RULED (Sam, 2026-12-09, about 5:31 PM PT, #4478)** `r-set-aside-not-in-catalog-ad-sam-2026-12-09` amends `r-not-in-catalog-abc-sam-2026-11-28`: the not-in-catalog rounds' letters A and D leave the gap as *set aside, college to confirm* (the census's `set_aside` block; `kb/_program_confidence_bar.py` `SET_ASIDE_LETTERS`), out of the programs and program outcomes targets, replacing the typed `COCI_ONLY = 713`; B and C stay until the title-suffix fix re-runs. `r-catalog-only-programs-count-sam-2026-12-09`: catalog programs missing from COCI count in the target, flagged for the college to fix (the catalog-only census is still to build). Rows: `kb/migrations/2026-12-10_cobix_4478_cpl_memory_rows.sql`.

**Keep-better (S864, S865):** a supplied `live_runs` needs `count`, the database's live rows for the college, and stops when they differ (#5312, `d-keep-better-needs-whole-live-read-s864`). On a tie the filed record stands when it carries a named gap, a renumber, or a run later than the first read (`restored_later_work`); a record a test pins (a test names the college and quotes the control number) is restored byte for byte (`restored_pinned`), and the run prints the tests to run before the PR (#5316, `kb/_program_reread_keep_better.py`, guard `tests/program_keep_better_later_work_s865_test.py`). Pins hold 1,183 of 20,081 filed records (6%) at 103 colleges. Both hunt rows are closed.

**Program reads in tail mode, S793 to S880n:** [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint* (Thursday's rotation of Dec 25: American River, Los Medanos, Diablo Valley, Southwestern, Merritt) and [`roadmap_archive_10`](../../roadmap_archive_10.md) (*S865* and *S856 checkpoint*). Standing: **RULED, tail mode** (Sam, 2026-12-13): a paid program read fires only at 25 or more ready (`python3 scripts/programs_ready_to_read.py`) or when a hunt row frees a batch; free rotation captures run on Monday's and Thursday's first firing only; no keep-better reread; a preview lists a program whose record was filed by hand, so the live row is read before any paid read (`f-capture-preview-lists-hand-filed-live-rows-s862n`). **NEXT:** Monday's rotation at 06:12Z Dec 29; Diablo Valley's other 34 empty outline pages, and 46431 (`hunt-programs-diablo-valley-46431-uc-pattern-units-unequal-s878n`); the `outline_source` hunt rows; COBIx on #5023: record 13639 names PSYC 39 as an alternative to CDEV C1000 (a cross-listing), flagged `catalog_addition`.

**Monterey Peninsula's catalog, corrected (COBIx on #3358, comment 8122228028, Dec 27):** the runs of Dec 25 and 27 (51791132899, 52093485945) never asked `catalog.mpc.edu`. They skipped it, because `kb/reference/blocked_hosts.json` has listed it since Dec 8, and the log still said that robots.txt answered a challenge. Asked by hand with the agent that names the CPL Initiative, its robots.txt, its sitemap and both chemistry pages answered for 2026-2027 (36656 at `chemistry-as`, 39344 at `chemistry-as-uc-t`). The reader's user agent does not change. **NEXT:** Sam or COBIx says whether the host may leave the list, then one free capture mends both records (`hunt-programs-mpc-catalog-challenge-s878n`, recheck Dec 28).