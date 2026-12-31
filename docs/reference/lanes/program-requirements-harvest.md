---
title: "Program requirements harvest — lane state"
created: 2026-10-03
updated: 2026-12-31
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

**COURSE OUTLINES, the missing pieces run (S880, Dec 27; [plan](../../plans/missing_pieces_run_plan.md)): eleven colleges are LIVE, 8,305 outlines.** Their names, rows, runs and what each prints: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880, third checkpoint*.

- **Counted again (the census of December 31, 19:32Z):** of 20,282 active programs, 16,163 pass every check, 3,047 hold a record with a named gap, 974 are set aside for the college to confirm, and 97 are left, each with its cause (`kb/status/harvest_gap_census.md`). On December 30, 71,908 of 88,735 courses held outcomes; fifteen colleges hold none of their own, 9,750 courses. By college: the plan.
- **How outlines are matched:** a course outside every active program matches by its own state course number (#5590), and a rule per college says how its outlines name their headings (`TEMPLATE_BY_HOST`, #5591). The Ventura rows carry `source_vcccd_course_search` at confidence 85; whoever changes `kb/course_outcomes/vcccd_course_search.run` next replaces its two `--full` lines, or it reads Moorpark and Oxnard again. **Owed:** eLumen colleges loaded before December 27 may hold rows at 30 that this rule lifts to 90, a guarded update with its own receipt.
- **OUTCOME LISTS, CLEANED:** printed headings, a page's own words, the label before an outcome and the outline form's own words (3,393 lists at 40 colleges; #5901, applied by #5907) no longer stand as outcomes. One rule for every reader and the load: `heading_only()` and `PAGE_BUTTON`. **NEXT:** 2,644 objectives at ten colleges that say *Final examination* and nothing else (`hunt-courses-final-exam-lines-stand-as-objectives-s881`, January 6); El Camino. The unique lists: [`commons`](commons.md).
- **PROGRAM OUTCOMES, seven rounds, are LIVE;** round 7: 520 on 128 programs at 28 colleges (#5940, #5943). A round only adds; its `_rollback.sql` takes it back. **NEXT:** Barstow 39360 and 41251, Folsom Lake 15382 and 32474, Modesto 06683 and Calbright 46480 print outcomes our records lack; then Cerritos's 13 unread pages. **Load College of the Desert (20 records), Berkeley City (19976) and Monterey Peninsula (40936) by control number alone:** a whole-college load would post 22 committed records that hold no live row, course or outcome. Southwestern and Clovis refuse the read, and nobody asks again; North Orange stays Sam's; the rest wait in `rechecks` (`kb/program_outcomes_leads.json`) for the 2027-28 catalogs.
- **692 CATALOG RECORDS are LIVE, in 24 rounds** (one SELECT, 2026-12-31T12:19Z; 606 with outcomes): round 23, 29 at eight colleges (#5933); round 24, 14 at six (#5938). Undo: `kb/program_requirements_college/hand_filed_*`. Every program read there has a verdict (`kb/reference/programs/catalog_check_round_s880*`).
- **RECORDS WITH NO COURSE, OR A NEIGHBOR'S:** 80 programs that showed no course have one answer each (#5917, #5932): 45 are not in the catalog, and the state marks most of those as teach-out, so look there first. 125 more, read from a neighbor's page, have one verdict each (#5953), and the 58 re-reads are live (run 52982254004). Evergreen Valley 30980 is the older version of 46457, in teach-out, and keeps its courses. Left: College of the Desert 45016; three at closed catalogs (`hunt-programs-neighbor-page-closed-catalogs-s881`, January 7); and, before the next paid read of those colleges, the rule that keeps 40 older transfer degrees off the newer version's page (`hunt-programs-older-transfer-degree-newer-page-s881`, January 14). One record's way back: [a playbook](../../kb-notes/playbook-put-right-a-record-read-from-the-wrong-page.md).
- **OUTCOME LISTS SHORTER THAN THE PAGE'S:** 112 program records at nine colleges, 46 of them Antelope Valley's and 27 Glendale's (COBIx's count, #3358, December 31). COBIx builds one round from the printed sets on file, with no new read; a match under 80 keeps its flag and its confidence, and a session runs the load.
- **COLLEGE OF THE DESERT'S CATALOG MOVED:** 321 records follow it in the files (#5991). The live write waits on Sam's yes, in a pull request of its own that points `kb/migrations/.apply` at `2026-12-31_s881_desert_catalog_address.sql`.
- **The mark for a shortened page holds only while the record is filed from that page** (#5985, `other_page`): 78 programs lose it. **NEXT:** #6009 (open) rebuilds `cpl_pathways_roep_data.js`, then the display step writes the 78.
- **A record that holds outcomes shows no note that its page prints none** (#5960): `beside_outcomes()` in `kb/reader_notes.py`; the record keeps the reader's words (`tests/reader_notes_test.py`).
- **THE COLLEGE COURSES LIST holds 142,194 courses** (#5962). No job rebuilds it: run `python3 kb/_build_coci_lookup.py` (`tests/mojibake_repair_test.py` fails when it falls behind). **NEXT:** decide whether the nightly build runs it.
- **Colleges that print their own CPL standing beside each course:** Madera (report 511, kept as `cpl_addendum`), San Jose City (276) and Las Positas (517). None is read whole or shown yet; it would say which courses each college has opened to CPL. **To tell Sam.**
- **Nothing to read:** San Diego Continuing Education prints no course outcomes (its 198 outlines are live with their objectives); Compton's and Calbright's guest lists are empty (recheck January 7); MiraCosta and Pasadena stand as they were.

**Course outlines and the guest road, S828 to S880n:** [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*, and [`roadmap_archive_10`](../../roadmap_archive_10.md) (*S865*, *S856*). Standing: **DECIDED** `d-second-preparation-run-in-unused-full-read-slot-s828`, `d-outline-index-keeps-decimal-codes-mark-s853`, `d-outline-queue-counts-reread-files-outrank-census-s854`, `d-guest-loaded-colleges-get-no-catalog-reread-s855`, `d-golden-west-24-older-rows-stay-newer-read-current-s872n`; Connect item 3 is HELD ([`commons`](commons.md)). **NEXT:** the day's outline runs by `python3 scripts/next_slo_colleges.py --next`; San Diego City's 293 first; a reread skips a page opened within 30 days that printed nothing (#5947, #5955); three reads wait for a full-read slot (Gavilan's eleven and the Sequoias's five common-numbered outlines, Victor Valley's 41 on index 50931905814); Coastline's `cccd` load, `--dry` first; the fresh Peralta index 52238075606 offers rereads of 26 courses at College of Alameda, 16 at Laney and 2 at Berkeley City; College of San Mateo's 23 whole-number rows; Rio Hondo's reread; and, each on its hunt row, Crafton Hills, Los Medanos's 42 empty pages, Hartnell, Copper Mountain (Sam), Ohlone, and the Commons SLO lists that show both rows of a reread.

**The registry and the census (Phase 0, S320):** one row for each college, one write path (`program_source_census_apply`, service role only); the census reads each college's homepage on Sundays at 10:29 UTC (`kb/_program_source_census.py`, `program-source-census.yml`). Sam edits and comments on the plan: [Program Requirements Harvest Plan](https://claude.ai/code/artifact/77ae8cb2-443b-45e3-b287-594c9c9b8744). The rest: [archive 10](../../program_requirements_harvest_lessons_archive_10.md), *Moved from the lane (S881, December 31)*.

**Standing rulings, slices, decisions and older pieces, S320 to S668** (the pilot and the page reader among them): every pointer and slug as it stood, lessons archive 9, *Moved from the lane (S714 checkpoint)*. They stand.

**Paragraphs as they stood until December 31:** [archive 10](../../program_requirements_harvest_lessons_archive_10.md), *Moved from the lane (S881, fifth checkpoint)* and *(S881, seventh checkpoint)*.

**A refusal is on the college's record (Sam, sheet 29 card 3, revised 2026-10-17; `sam-sheet-29-revised-refusal-workarounds-2026-10-17`).** ⚠️ **Automated reads still name the CPL Initiative in the user agent and still respect blocks and robots.txt.** In full: lessons, *S653 checkpoint*.

**Sam's ruling (2026-10-04): no Governance pass**, everything is public record; the tab is labeled **Beta draft** (vault braindump `braindump-2026-10-04-1115-program-requirements-tab-public-record.md`). In full: lessons, *S684 checkpoint*.

**The tab in COBI** (`program_requirements.js`, Beta draft; five views, the List among them; no Sierra, Sam 2026-10-14): lessons, *S680* and *S681 checkpoint*.

**CPL Pathways reads the ROEP record (Sam, 2026-10-04 ~17:20Z):** every record shows with its confidence, none marked confirmed or checked by a person (Sam, 2026-12-30; a reviewer's reading is one measure in it); no record is edited by hand. In full: lessons, *S653 checkpoint*.

**CPL Pathways** has [its own lane](cpl-pathways.md). Standing here: **DECIDED** `d-trained-by-committees-only-s746`, `r-request-adopt-one-form-sam-2026-11-28`.

**The display build** (`kb/_build_roep_display.py`) writes each program's facts once, under one build stamp, to `program_requirement_records.display` (Sierra) and `cpl_pathways_roep_data.js` (the page); guard `tests/roep_display_test.py`. **Live at every college** (#5666), a record filed by hand under 80 among them with its low bar and flag (#5678). **A run writes only the programs whose facts changed (Sam: *"no need to overwrite all with same data"*),** and refuses a page file whose build the committed inputs no longer give (the lessons doc, *Running a display*).

**Course objectives, collected with every SLO read (Sam, 2026-11-02):** `course_outcomes.kind` `objective`, never replacing an SLO row; the `objectives_reread_plan` has no step left. **A common course with none on file takes the statewide outline's, LIVE** (#5941, #5945): 898 rows at 72 colleges, flag `statewide_template`, confidence 90, below every real read, so a college's own objectives always win; the counts leave them out (`STAND_IN_FLAGS`, `kb/loaded_outranks_notes.py`). `public.add_statewide_objectives()` only adds; undo: `kb/migrations/2026-12-31_s881_statewide_objectives_rollback.sql`. **NEXT:** its nightly run, 03:37 UTC, needs one `apply_migration` with Sam there to approve it (`hunt-courses-statewide-objectives-nightly-schedule-s881`, January 4). COBIx: a night past 1,100 rows adds nothing and shows only in `cron.job_run_details`.

**The nightly SLO read (Sam, 2026-11-01):** step 11 of [`scheduled_sessions`](../scheduled_sessions.md); the standing test runs before any `.load` (`p-outcome-load-without-standing-test-s681`). In full: lessons, *S687 checkpoint*.

**Also standing:** the reconcile pass (`sam-reconcile-pass-after-harvest-2026-10-14`; `kb/_program_requirements_reconcile.py`, `step=reconcile`; lessons, *S647*); Sam's rulings of 2026-11-17 (#3461), with the general education open slot OFF behind `GE_AREA_SLOT_FILL` until its self-recall run (lessons, *S691 checkpoint*); parked colleges and running a wave (`d-wave-one-branch-hard-stop-s644`, `d-extraction-gate-every-run-s653`, `d-reads-stop-is-forty-dollars-s685`; [`roadmap_archive_10`](../../roadmap_archive_10.md), *S838 checkpoint*).

**No hard gates (Sam, 2026-11-28; `r-no-hard-gates-confidence-bars-sam-2026-11-28`, `d-places-none-held-only-s753`):** every pass/fail gate in the harvest is a 0-100 confidence bar plus a public flag, with a worst-first triage view; only `HARD_RULES` in `kb/_program_confidence_bar.py` keep a record out. Guards: `tests/program_confidence_bar_s752_test.py`, `tests/no_hard_gates_guard_test.py`. **NEXT before the next capture wave:** conversion 7's label gate becomes a flag (`f-conversion7-label-gate-s753`).

**Collect by Jan 15** (Sam's target; the plan on #4453; #4471 runs the census after every outcomes load; #4472 files `source_found`): the paragraph as it stood, with its NEXT (COBIx's freshness spec on #4455, items 3 to 6), verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *S792 checkpoint 2*.

**Open from S792** (Clovis check 11 done; the Glendale and Merced guest reads; Delta's PLO book, BLOCKED): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *S838 checkpoint*.

**NEXT, first: course objectives and SLOs are the next Collect push** (Sam, December 31, 7:36 AM PT; `r-objectives-and-slos-next-collect-push-sam-2026-12-31`): the 18 colleges that have SLOs and no objectives of their own (14,817 courses), then Fresno City, Chaffey and Evergreen Valley. The plan: `docs/plans/objectives_slos_push_plan.md` on `claude/objectives-push-s881`.

- **A load posts only what a college lacks** (`kind=missing` in `.load`, #5992): the SLO list a page shows stays the one it shows, every skip is named, and a college's own objectives take the statewide outline's place. Each row carries a flag and a confidence (#5999).
- **Live, December 31, each counted with one SELECT** (rows added, objectives / SLOs): Fresno City 230 / 228, Cabrillo 1,525 / 364, Columbia 519 / 105, Lake Tahoe 879 / 468, Modesto 1,200 / 315, Los Medanos 83 / 212, Chaffey 104 / 104, and Mission's first 400 rows. Receipts: #6022, #6031, #6038.
- **NEXT to load:** Mission's rest (#6030), San Joaquin Delta (read 53032950678; #6040 first), Diablo Valley's SLOs alone (its outlines print no objectives), then San Jose City, Contra Costa, Siskiyous and Cerro Coso. **On the college:** Los Rios, Southwestern, San Bernardino Valley, San Francisco, Feather River.
- **Outlines on their own course:** twelve rows went home (#6003, #6008), and 678 rows at nine Los Angeles colleges left another course's page (KIN 386-1 had been filed as KIN 301-1; #6014, #6019). One outline that names several courses loads for each (GEOG 16ABC; #6021, flag `family_outline`). **NEXT:** 28 lists that hold topics in place of objectives (#6040, then six small rereads).
- **The queue offers Fresno City, Chaffey, Evergreen Valley, Madera and Imperial Valley again** (#5996), 524 courses: one sampled page no longer closes a college's site.
- **Source links open pages meant for readers** (#5993): a report is linked only where its college's list marks it public (`outline_links.js`, by `kb/_build_outline_links.py`), an eLumen source links the college's public page, and a report no list covers is named without a link.
- **Waiting on the college:** Los Rios (4,249 courses; its robots.txt closes the outline site), Southwestern and San Bernardino Valley, whose three letters are with Sam; Evergreen Valley, whose objectives sections are empty. Hartnell prints none.

**Beside it, the missing pieces run** ([plan](../../plans/missing_pieces_run_plan.md); Sam, 2026-12-26) **is a reading list, COBIx's since December 31 (#3358): 222 active programs with no catalog record and no verdict** (December 30). 95 have courses on the state's list, which CPL Pathways shows meanwhile (#5937); 127 have none and need their page most. It counts again first, since rounds 23 and 24 filed about 16 of the 95, reads one page at a time on a host, and stays off the outline sites this run reads.

**NEXT, the standing queue behind it** (Sam's work order of Nov 20 ranks collection by the M-ID cards each fix unblocks, `r-collect-for-mids-work-order-sam-2026-11-20`: outline fills first, program records second, **DECIDED** `d-mid-ranking-orders-lane-1-s690`; every block is listed until the Commons shows it, `r-a-block-is-a-block-sam-2026-11-21`; never force a re-extraction blind, never rerun an unexplained read or load, the conductor alone writes `.apply`). The list as it stood, with its pointers and slugs: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*. Still open in it:

- **Program loads:** PR 6 (105 found pages the finder refused), PR 12 (`ncl_lookup` on PDF captures, the 9 `held_for_person` records), PR 16 (the census's `COCI_ONLY` and stalled counts); keep-better before every `step=reread`.
- **The title-and-award lookup:** the smaller colleges, then the 35 whose route is a PDF; Taft's two child pages (#4020); a pin for Santa Monica 45012, whose record stands at confidence 10.
- **Records:** Diablo Valley 39775 and Porterville 33085 under `state_course_not_on_page`; the Porterville 06773 guard first (`f-porterville-06773-flips-on-reconcile-s731`; no Porterville reconcile before it).
- **Reader changes:** Los Angeles Pierce 19181, Grossmont 21402, Sierra's `or_units` (40181, 31922, 31923).
- **Eight hunt rows Sam owns** (recheck was Dec 9), named in [`roadmap_archive_8`](../../roadmap_archive_8.md), *(S754 checkpoint)*.

**The 446 staged records and Sierra's lab codes (S819, S821):** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *S833 checkpoint*; standing `r-staged-446-ccsf-four-glendale-hunt-sierra-seven-hidden-until-subject-sam-2026-12-16`. **NEXT:** the reader's pairing word where a page prints "&", then recheck the ten (`hunt-programs-sierra-lab-taken-with-read-as-alternative-s821`); six records hold courses not their program's own (Sierra 10808, 12059 and 37742, Victor Valley 36761, El Camino 02483, Mt. San Jacinto 08688); Southwestern 08156's reread; Taft 30281 to 30283's award text; two held pair rows to the hunt list.

**curriQunet capture-only waves (S812 to S821n):** [`roadmap_archive_12`](../../roadmap_archive_12.md), *S881, first checkpoint*. **NEXT:** a paid read only under tail mode; Bakersfield 09247's pin waits on a person's confirm; Hancock 45970 stays blocked.

**RULED (Sam, 2026-12-09, #4478)** `r-set-aside-not-in-catalog-ad-sam-2026-12-09`: the not-in-catalog rounds' letters A and D leave the gap as *set aside, college to confirm* (`SET_ASIDE_LETTERS`), out of the programs and program outcomes targets; B and C stay until the title-suffix fix re-runs. `r-catalog-only-programs-count-sam-2026-12-09`: catalog programs missing from COCI count in the target, flagged for the college to fix (the catalog-only census is still to build).

**Keep-better (S864, S865):** a supplied `live_runs` needs `count`, the database's live rows for the college, and stops when they differ (`d-keep-better-needs-whole-live-read-s864`). Ties, later work and pinned records: `kb/_program_reread_keep_better.py`, guard `tests/program_keep_better_later_work_s865_test.py`.

**Program reads in tail mode, S793 to S880n:** [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*, and [`roadmap_archive_10`](../../roadmap_archive_10.md) (*S865*, *S856*). Standing: **RULED, tail mode** (Sam, 2026-12-13): a paid program read fires only at 25 or more ready (`python3 scripts/programs_ready_to_read.py`) or when a hunt row frees a batch; free rotation captures run on Monday's and Thursday's first firing only; no keep-better reread; the live row is read before any paid read (`f-capture-preview-lists-hand-filed-live-rows-s862n`). **NEXT:** Thursday's rotation at 06:12Z Jan 1; Diablo Valley's other 34 empty outline pages, and 46431 (`hunt-programs-diablo-valley-46431-uc-pattern-units-unequal-s878n`); the `outline_source` hunt rows.

**Monterey Peninsula's catalog (COBIx on #3358, comment 8122228028, Dec 27):** the reader skips `catalog.mpc.edu`, listed in `kb/reference/blocked_hosts.json` since Dec 8; asked by hand under the CPL Initiative's name, it answered. **NEXT:** Sam or COBIx says whether the host may leave the list, then one free capture mends both chemistry records (36656, 39344; `hunt-programs-mpc-catalog-challenge-s878n`).