---
title: Program requirements harvest — Decisions & Lessons
date: 2026-10-03
prs: [2101, 2102, 2103, 2104, 2105, 2049, 2050, 2012, 2015, 2016, 1836, 1838, 1839, 1841, 1844, 1845, 1858, 1859, 1860, 1861, 1862, 1863, 1864, 1865, 1866, 1868, 1874, 1876, 1877, 1878, 1894]
tags: [program-requirements, catalog-harvest, census, supabase, playwright, governance, lessons]
artifacts:
  - kb/_program_source_census.py
  - kb/supabase_program_source_registry.sql
  - .github/workflows/program-source-census.yml
  - tests/program_source_census_test.py
  - kb/governance_surface_map.json
related:
  - "[[docs/reference/lanes/program-requirements-harvest]]"
  - "[[docs/cpl_pathways_lessons]]"
---

# Program requirements harvest — Decisions & Lessons

The lane's current state lives in
[`docs/reference/lanes/program-requirements-harvest.md`](reference/lanes/program-requirements-harvest.md).
This doc keeps what each session learned, once, in order.

Earlier sessions live in the archives, moved verbatim:

- [`program_requirements_harvest_lessons_archive.md`](program_requirements_harvest_lessons_archive.md)
- [`program_requirements_harvest_lessons_archive_2.md`](program_requirements_harvest_lessons_archive_2.md)
- [`program_requirements_harvest_lessons_archive_3.md`](program_requirements_harvest_lessons_archive_3.md)
- [`program_requirements_harvest_lessons_archive_4.md`](program_requirements_harvest_lessons_archive_4.md)
- [`program_requirements_harvest_lessons_archive_5.md`](program_requirements_harvest_lessons_archive_5.md)
- [`program_requirements_harvest_lessons_archive_6.md`](program_requirements_harvest_lessons_archive_6.md)
- [`program_requirements_harvest_lessons_archive_7.md`](program_requirements_harvest_lessons_archive_7.md)
- [`program_requirements_harvest_lessons_archive_8.md`](program_requirements_harvest_lessons_archive_8.md)
- [`program_requirements_harvest_lessons_archive_9.md`](program_requirements_harvest_lessons_archive_9.md)
- [`program_requirements_harvest_lessons_archive_10.md`](program_requirements_harvest_lessons_archive_10.md)

## Running a display (S645, S880)

`step=display` on `program-requirements-college.yml` applies the build that `cpl_pathways_roep_data.js` carries on the dispatch ref. From S880 it writes only the programs whose facts changed: a program's *facts* are its display without the two marks, `build` and `built`, and the table keeps their md5 beside them (`display_facts_md5`). Until then the skip test was the mark, so every build wrote every row. Run 52635073220 (2026-12-29) set out to write 20,411 rows again for 14 new programs, eight at a time, and the database stopped answering. The nine builds of December 28 and 29 changed 6,584 rows and planned 182,149 writes.

1. **Dispatch.** `step=display` on `main`. `display_college="<name>"` limits it to one college (#3204). The first run after the column is added also fills 20,000 fingerprints, 50 a request with 2 seconds of rest after each, in about 20 minutes; no later run does. Give it one small college first, then leave `display_college` empty. Leave an hour clear of the daily runs (06:17, 09:17, 12:17 UTC).
2. **What it says.** *plan: 14 to write, 20,397 already hold build …'s facts, 22 missing*. The job stays green with up to max(1% of statements, 30) missing keys (`d-display-missing-threshold-s644`). A row whose display names no build is left alone and named, and the job fails: no receipt could put it back.
3. **A run that stops.** A failed answer, or one slower than 3 seconds, makes the run wait 5 seconds, then 10, up to 60. Eight in a row, or 100 minutes, stop it: state `stopped`, exit 1, its record filed. Before the first write, one request that fails four times stops it too: state `not started`, no display written, and the fingerprints it filled stay. Dispatch it again when the database answers, and it does only what is left. A run writes about 180 programs a minute, so a build that changes every program takes two.
4. **A row's own mark.** `display->>'build'` names the build that last changed the row, so rows carry many builds and an older one is not a row left behind. To check the table against a build, compare `display_facts_md5` (`kb/_build_roep_display.py --verify-sql` prints the query). A count by `display->>'build'` opens every display and no longer answers the question.
5. **The rollback.** Each applied record names every row sent a write and the build it held before, read from the row itself. Rows that had no display go back to null by a guarded update over the keys it lists. The rest return by `step=display` with `force="<that build's stored receipt> <the applied record>"`, once for each build the record names ([`data_write_rollback`](reference/data_write_rollback.md)).

Merging a college PR publishes its display build: the page reads `cpl_pathways_roep_data.js` from `main` through Pages. COBIx's five-record spot-check therefore comes before the merge (`d-merge-is-publication-spot-check-first-s645`).

## Moved from the lane (S741 checkpoint, 2026-11-27)

Verbatim from `docs/reference/lanes/program-requirements-harvest.md`, as the lane stood before the S741 checkpoint (relative links re-pointed to this folder); the lane keeps the current text.

**Display build `9e28519af71f` is live, confirmed by its closing count** (S740, #3886 `0017cd97`; 18,743 rows; the gate at Glendale 45829454750, 242 rows, then the whole build 45830104263): 18,743 rows at the build, the same 32 at older builds and none without a display. The confirming read pages by key, never by offset (**DECIDED** `d-display-keyset-confirm-s687`). The census after it, run 45833723371 on `main` (14:03Z): 15,610 of 20,282 active programs pass, 4,082 have no passing record, 590 are collected with a named gap; the closing census: handoff 741.

**S740's posts** (`m-collection-s740`; #3886 `0017cd97` merged; the land #3892 carries all five working branches): 82 records collected (79 at 16:30Z) for under $2 of paid reads: passing by reread or load (Cerritos 2, Copper Mountain 3, Santa Ana 4, San Jose City 11, Solano 6, San Bernardino Valley 2, Los Angeles Trade-Technical 41150) and named gaps by guarded plans (s740a to s740j 23, s740c1 to s740c6 18, s740r2 7, s740r3 1, s740r4 1), plus one registry row (s740r1: Copper Mountain's catalog address moved to the reissue). New code: the kind `units_within_printed_range` (50) in `kb/_program_named_gaps.py`, filed only by reviewed key lists (`f-units-within-range-by-key-only-s740`); Copper Mountain's and San Jose City's cited `course_renumbers` and `course_units` steps; the reread runs `kb/_program_reread_keep_better.py` first (`p-reread-posts-raw-reconcile-keep-better-first-s740`). No outline rows. Each count and run id, and the holds by key: lessons, *S740*.

**Decisions of S740** (the conductor's, each reversible; rows in `cpl_memory`, one line each in handoff 741): **DECIDED** `d-waived-course-counted-at-range-top-s740`; **DECIDED** `d-copper-mountain-registry-moves-to-reissue-s740`. S739's and the older decisions stand: lessons, *Moved from the lane (S740 checkpoint)*, *(S739 checkpoint)*, *(S731 checkpoint)*, *(S727 checkpoint)*, *(S721 checkpoint)* and *(S720 checkpoint)*, and lessons archive 9, *(S714 checkpoint)*.

**NEXT, in order** (Sam's work order of Nov 20 ranks collection by the M-ID cards each fix unblocks, `r-collect-for-mids-work-order-sam-2026-11-20`: outline fills first, program records second, **DECIDED** `d-mid-ranking-orders-lane-1-s690`; every block is listed until the Commons shows it, `r-a-block-is-a-block-sam-2026-11-21`): (0) Standing, each with its slug: lessons, *Moved from the lane (S740 checkpoint)*, NEXT (0), and [`conductor_mode`](conductor_mode.md). The ones that bite first: never force a re-extraction blind (`d-rccd-pilot-no-blind-force-s671`) and never rerun a read or a load whose result is unexplained (`d-west-valley-no-blind-rerun-s727`); read a PR's whole thread before its merge or any apply of a file it carries (`p-apply-before-thread-read-s685`); a records change reruns both Commons builders (`p-check-generated-misses-commons-data-s697`); the conductor alone writes `.apply`, after an APPLY verdict and a clean pre-read (`d-conductor-owns-applies-s720`); a worker's push counts once `git ls-remote` shows its head (`p-worker-push-proved-by-ls-remote-s731`); a scorer change gets an Opus reader and a statewide self-recall that counts what the rule joins (`p-pooled-change-opus-reader-recall-s731`); the rest of S731's and the older ones, in the moved text. S739's: fetch `main` by name before any worker starts, since the shared clone's `origin/main` can be days stale (`p-shared-clone-origin-main-stale-s739`); a new CI test step with the docs-only skip needs its line in `tests/lints_docs_only_skip.json` (`p-new-ci-step-docs-only-skip-needs-list-s739`); an older plan's test that pins posted runs takes `skip=` for the later plans that post on top (`p-older-pile-tests-pin-runs-later-plans-move-s739`); applied plans land apart from the working branch (`d-land-applied-piles-apart-s739`). (1) **Outline readers** (step 11, [`scheduled_sessions`](scheduled_sessions.md)), by the M-ID cards each improves (`f-outline-ranking-s691`): the queue is empty until a census, a harvest capture or a verdict row changes; De Anza, Palo Verde, College of Marin and Antelope Valley each wait on a reader; the standing test in `course-outcomes-load.yml`, the staff-names question and the 12 still-taught hand-ins: lessons, *Moved from the lane (S727 checkpoint)*, NEXT (1). **For a person:** delete the 30-day artifact `course-outcomes-45026998155-part1`, whose shape-trial pages print an Originator's name (`p-lan-not-outcomes-only-filed-names-s703`). **Golden West's 476 header rows** (`f-golden-west-476-header-rows-s690`; plan on `claude/s690-goldenwest-header` 0995d8b5) wait on a plain session's review. (2) **The display build** carrying S740's records, once no apply is in flight, gate college Glendale, then `harvest-gap-census.yml` on `main`. (3) **Lane 1** (free page reads first; a paid read with `only=`, at most $5 a college on the estimate): the kind `units_within_printed_range` is on `main` and files only by a reviewed key list, each key with a second reader (`f-units-within-range-by-key-only-s740`): Santa Ana 31859 and 21789, Copper Mountain 43854, San Bernardino Valley 35833, and Shasta 32162 (held on the own-page guard); Copper Mountain 14737 and 20094 (`total_differs`, 54.6 against 56, its own procedure's to file); San Diego City 22367: rule B of the reader's page checks reads its entry as descriptions, because its own "Courses" child page prints four course descriptions, so a reader change with its self-recall and a second reader comes first, then one 91-minute capture (`f-rule-b-refuses-san-diego-city-22367-s740`); Santa Ana 12242's long read and Orange Coast 03954, 08664 and 31217's read: their results are in handoff 741's *Pending*; Ventura's read behind a second reader of its `tabs_with_prose` opt-in (`sources_from=45853684392`, `only=35654,37415,44994,44995,40179,06948,08253`, `force=06948,08253`, then its reread); Norco's 11 (a curriQunet reader change: the capture text drops where a "Select one" group ends) and 30061 (a paid reread). Reader and scorer changes, each with a second reader: El Camino 19861, 19866, 38948 and 43993 (the Acalog road never reads `site_pages`), Cuyamaca 18634 to 18636 (the capture window opens below the page title) and 18637 (`page_is_own` compares "Science" with "Sciences"), Modesto 35127 (two learner paths, no kind), Cosumnes River 33542 (`OPTION_PART` misses "OPTION II"), Coastline 43057 (the title rule binds legacy 33014), Reedley 30465 (rule A), Los Angeles Pierce 19181 (number runs), Grossmont 21402, Cuesta 43053 and 41744 (paired halves as alternatives). Held as before: West Valley 35588 (its extraction overran the model's output limit even in two parts); Southwestern 32693 and 36634 and Pasadena City 31599 (rule A refuses each page's heading: a reader change and a second reader); the eLumen follow-up's rest (Antelope Valley 16468 keeps its sister-page record; 02139 and 20148 read unequal, collected with no gap; Mission College's 8 binds move at its next capture, `f-mission-binds-move-s727`); Porterville 06773 keeps s721c's gap, and no Porterville reconcile runs before (6)'s guard. Then a fresh census's wave, read against the programs it relists (`f-census-ignores-college-named-gaps-s727`). College of the Desert's 23 stay behind robots.txt and its 8 keep their gap (`f-desert-prior-catalog-behind-robots-s689`). (4) **Saddleback's `repeat` steps** are live and passing (land 3, S731); before Saddleback's next read, put `units:?\s*2(?:\.0+)?\s*` before the code, drop the second step and rerun the recall (`f-saddleback-repeat-window-s731`). (5) **Lane 2, cheap piles** (each hold by key, with its reason, in lessons *S740* and its plan's receipt): not the program's own page (Shasta 32162, 18625; American River 39731, 39732; Long Beach City 37213; El Camino 19883; Butte 14583; Santa Monica 43767) and no proved live run (Gavilan 08464; Cabrillo 11293, 45306; El Camino 19857; Contra Costa 01400, 40761; Santa Monica 21026) wait on a reread or a page pin; not collectable (Los Angeles Trade-Technical 31280, 45285; Santa Barbara City 30746); no kind true (Gavilan 45357; El Camino 31319, 42541; Contra Costa 33660; Butte 01312; Santa Barbara City 43553); the "Recommended" wording rule (Cabrillo 06352, 06380, 06381, 44992); closed-list rescores (Fullerton 33680, 42143; Santa Barbara City 32775); Glendale 44488 stays held (the college's call) and 45068; Orange Coast's other ten keep s739j's reasons. Next: the rest of S720's and S721's holds (Fullerton 7, City College of San Francisco 9, College of the Sequoias 2, East Los Angeles 6, Porterville 4, Butte's others, Orange Coast 08626, which sits on the wrong page, `f-occ-08626-wrong-page-s727`), then a fresh census's piles. Santa Barbara City 05934 keeps its hold (`d-sbcc-05934-keeps-hold-s727`). Los Medanos stays parked. (6) **The night's one follow-up** (after the waves): first, before any Porterville reconcile, keep the filed arithmetic for a `GAP_HELD` record (`kb/_program_requirements_college.py`, about line 7884), with a test that 06773 still fails (`f-porterville-06773-flips-on-reconcile-s731`); then S731's four: "LIST A" then "LIST B CONTINUED" still joins (`f-continued-heading-list-b-joins-s731`), the waiver shape misses six (`f-waiver-shape-misses-six-s731`), a read whose price step holds a partial capture fails or says so (`f-green-read-files-only-preview-s731`), and the pile guards' cast-error abort with `js-tests.yml`'s Long Beach City comment (`f-follow-up-minors-s731`); El Camino 02487's stale pass by its committed `was` step (`f-elcamino-02487-stale-pass-s739`); Shasta 30580 beside 43618 (`f-shasta-30580-shares-43618-list-s739`); the four new named-gap labels `catalog_list_differs`, `certificate_names_the_major`, `list_printed_as_number_run` and `catalog_renumbered`, each with a census match and a recall test (`f-four-new-named-gap-labels-s739`); confirm the heading-apart fix and its Palomar-shaped guard landed (`f-heading-apart-both-awards-s739`). S740's: the Solano, San Bernardino Valley and San Jose City minors (`extracted_run` str to int on restamped records; the page words live only in test strings; 42041's evidence says Human Services sits on p.303 where 08337's note reads p.304; San Bernardino Valley 04873, 04894, 17829, 22784, 22821 and 39483, Solano 30184, 30185, 43134, 38591, San Jose City 18449 and 38499 by their holds in lessons *S740*); the LATTC and S727 Shasta test edits tied to the S740 receipt; Butte 33579's sentence; Copper Mountain's stale `named_gaps_s739.json` row for 43132 and the CDEV C1000 "ECE-010A + ECE-010B" pair. Then the older items, each with its slug (S713's list, SDCCE's 6 SLO-label rows first; COBIx's `f-cobix-minors-s713` and `f-cobix-minors-s714`; Cerritos 35166's pin; the free rules; S721's minors; S727's three): lessons, *Moved from the lane (S731 checkpoint)*, NEXT (6). (7) **Older levers and holds** (City College of San Francisco's 20 unnamed and its Cal-GETC dry run, a plain session's; MiraCosta 36144 and 36171, a wider text window; Fullerton's 15 off their own page; Sacramento City 07334; Cosumnes River 35364; Las Positas 01037, 09227; Antelope Valley 39295; Santa Rosa Junior 06566, 32298; Glendale 38973 to Copper Mountain): each with its slug, lessons, *Moved from the lane (S727 checkpoint)*, NEXT (3), (6) and (7). (8) **The printed-course files** (`m-printed-catalog-courses-s690`, **DECIDED** `d-course-rows-gzipped-s690`): 17,341 printed courses at 16 colleges; no committed pipeline yet fills an M-ID card's missing description from them (lessons archive 8, *Moved from the lane (S703 checkpoint)*). (9) to (16), the older queue, from Lassen's structured fields ([`reference/roep_display_structured_fields_design`](roep_display_structured_fields_design.md)) to #3465's `spent_usd`: lessons, *Moved from the lane (S720 checkpoint)*. **For a person:** the artifact above (S703); the records s727f held, each reason in its receipt: Santa Monica 03281, Glendale 44488, Clovis 36326 and 39539, East Los Angeles 33013, Los Angeles City 32832, Cerritos 44984 (a reload); and Los Angeles Mission 44849 (no live row). Older lists: lessons, S653, S666, *Moved from the lane (S684 checkpoint)* to *(S731 checkpoint)*.

## S741 (SkyWillet, the CPL Queue routine's 06:12Z collection run of 2026-11-27): 52 records, the display build, three reader changes, the keep-better ranking, the degree-floor steps, pins

A conductor run for collection only under Sam's routine prompt of 2026-11-17 and COBIx's brief on #3358, served by Opus 5.5
(the routine's form names Fable 5.2). One writer (no `list_sessions` or `get_trigger` here). Handoff 742 holds the
declaration, the college split, every split change with its time and every reader's verdict. Sam spoke no word in this
session. Census on `main` after the display build (45959377512, 07:38Z): 15,642 of 20,282 active programs pass, 3,996 have
no passing record, 644 are collected with a named gap; the closing census: handoff 742.

**Merged.** #3900 (`2d0fa074`, 07:07Z), the repair of `main`'s red `test`; #3898 (`de24433f`, 07:34Z), the display build
`a143061a2ae2` (18,746 rows; the gate at Glendale 45951236087, then the whole build 45951699122). The land
`claude/s741-land` carries `keys`, `readers`, `piles` and the three sibling branches (`s741-keys-sbvc`, `s741-keys-cuy`,
`s741-readers-norco` and `s741-readers-sdcity`).

**What ran.** 52 records collected and live: 28 passing, 24 named gaps; paid reads about $3 on their estimates.
- **`keys`** (17): the kind `units_within_printed_range` by reviewed key lists, each with a second reader: Santa Ana 31859
  and 21789 (s741k1); San Bernardino Valley 35833 (s741k3, with 22784 `waived_course_counted`); Copper Mountain 45594
  (`units_within_printed_range`), 14737 and 20094 (`total_differs`), 14710 (`lists_not_closed` on p.78's own sentence,
  reversing S740's hold), s741k2; Solano 30184, 30185 and 38591 (s741k4, `total_differs`). Two per-college reconcile steps,
  `degree_total_minimum`: Copper Mountain from "MINIMUM DEGREE UNITS" (43854 and 14751 pass; the real run flags 9
  records) and Cuyamaca from "Complete 60 transferable units" (18634, 18635, 18636 pass; recall over 180 records: 4
  flagged, right 4, wrong 0). San Bernardino Valley 22821 passes by a `site_pages` pin and a paid read (45960735042, 7 of 7
  placed, 20 against the printed 20).
- **`readers`** (20): rule B's `entry_less_descriptions` (San Diego City 22367 passes: 24 against 24 from its own entry,
  read 45960365618, load); `window_keeps_tabs` (Ventura 06948, 08253, 35654, 37415, 40179, 44994, 44995 pass at read
  45964322406, reread 45969224515; 7 of 174 pages move); `cq_group_ends` (Norco: 74 of 185 pages carry 107 group-end
  lines, no filed program moves); keep-better's ranking (below). Norco: 30061, 30091, 33751, 33854, 40079, 41680, 44792
  pass (read 45964327019); plan s741r1 filed 32830, 37311, 44961 (`ge_units_not_read`) and 39998, 40064
  (`noted_figures_differ`) as named gaps (migrate 45971839433).
- **`piles`** (15): s741a Shasta 32162 under the new own-page form `own_lines`; s741b Orange Coast 08628, 19473, 19474
  (passing by a rename) and 08664; s741c El Camino 31319, 42541; s741d East Los Angeles 38168 (its `plan_code` rule
  holds for 90 of 92 headings, pinned); s741e Contra Costa 01400 and 40761; s741f Orange Coast 32790. Site and pdf pins
  bound American River 39731, 39732 (reads 45962123468, reread 45963855075; $0.16) and 39341 (read 45970104024, an upgrade
  from a wrong-page gap, not counted), and Fullerton 36798 and 35174 (read 45968499315). Step 3 over its colleges filed
  nothing (16 discontinued flags, none new; the units rules' dry run moves 0 rows).
- **Readers** (Sonnet for plans, Fable 5.2 for shared reader code): every plan had an APPLY or GO before the conductor's
  clean md5 pre-read and apply, one apply in flight at a time.

**Decisions (the conductor's, each reversible).**
- `d-reread-before-rebuilt-plan-s741`: the Copper Mountain step's reconcile 45957316339 re-filed 14710, 14737 and 45594, so
  s741k2's plan test failed at that head; the reread of the reconciled run came first, then s741k2 was rebuilt on its
  rows for its second and last round.
- `d-shared-reader-change-reader-on-fable-s741`: a shared reader-code change gets the collection model (Fable 5.2) as
  its second reader; Sonnet stays the plan reader, Opus stays for workers that write shared data or change an apply, under
  Sam's cost rules of 2026-11-25.
- `d-crc-filing-parked-for-moved-pdf-s741`: Cosumnes River's reconcile 45972311864 passed 33542 by OPTION_PART, but the
  college's compiled PDF repaginated (Marketing p.474 to p.473), so the fresh capture moves 04596 and 35899 and two S739
  tests go red. The filing is parked on `claude/s741-keys-crc` and reverted on `claude/s741-keys`.

**Patterns and pitfalls.**
- **`p-noncredit-test-injected-key-collides-with-live-save-s741`:** `tests/subject_decisions_noncredit_test.py` injected a
  Los Angeles Pierce OLD noncredit save and assumed it adds one applied decision; the sync then carried a person's save of
  that very key (2026-11-26T17:06Z), `lints (6)` went red on `main` at the daily run of 06:26Z, and every PR's `test` runs on
  its merge with `main`. #3900 expects one more only while no live save holds the key.
- **`p-conductor-apply-from-detached-head-s741`:** the conductor's apply worktree had checked out the worker's branch name,
  so its pushes moved the worker's local ref. The conductor applies from a detached HEAD and pushes `HEAD:<branch>`.
- **`p-migrate-queue-global-pending-cancels-s741`:** the migrate queue is global: a second pending run cancels the first,
  so s741a, s741b, s741c and s741k2 ran one at a time (45960496863, 45960762506, 45960978175, 45961174423).
- **`f-ela-committed-passes-live-older-s741`:** ten East Los Angeles records whose committed file is the reconcile
  45176404274 sit live on older runs, eight passing in the committed files (35087, 35088, 35888, 37510, 38337, 41132, 43725,
  45987), so the census counts them passed where the live table may not. Keep-better refuses "(Academic Plan E002456C)" as a
  generic heading, though it carries the record's own number.
- **`f-keep-better-major-equal-rank-s741`:** keep-better ranks an "incomplete, major equal" re-read above a filed "unequal"
  (210 such records statewide), but only where the filed record's own major is not equal: a re-read that lost the GE units
  would otherwise beat a filed record holding them (79 filed records at 27 colleges are unequal at the degree with the
  major equal; all 79 keep their filed record under the fix).

**Holds, by key** (each needs shared code or a person): San Bernardino Valley 17829 (the reconcile ranked below the filed
record; the new ranking may admit it), 04873 (the page lists fewer courses than its lists ask), 04894 (the scorer adds MUS
141X2 and MUS 241X2 at 1.5 where the heading's pair totals 2), 39483 (no reading adds to the printed 27-30); Solano 43134
(the state lists World Languages A.A. twice: a person's); San Jose City 18449, 38499; Cuesta 43053 and 41744 (recipe:
`pair_read_as_alternatives` for AVMT 110 and 120); San Diego City 38732, 22352; East Los Angeles 02456, 35088, 35888, 37510
and Santa Monica 43767 (keep-better says no dispatch); `piles`' pins awaiting free captures (Butte 14583, Orange Coast
08663 and 08626, El Camino 19883). Parked branches: `claude/s741-keys-wordtest` (`302c12c5`, the 18637 plural fold; recall
44 right, 0 wrong at 24 colleges; unreviewed) and `claude/s741-keys-crc` (`49e6c644`).

**Readers' MINORs** (for the follow-up): window floor `at - a <= VISIBLE_KEPT_MIN + len(VISIBLE_CUT)` (NIT: 2,501 to 2,561
visible characters ahead of the panels cost up to 38 tab characters); OPTION_PART ranges ("Option II-III", "OPTION VI-B") and
"Option Mix" in the none list; 22784's words "from zero units" where its page prints no "0-4"; 38591's notes say its section
is cut off; 30184's hedged note; 31859's printed low end reachable only through cross-list options the blocks do not
encode; rule B's recall test counts reach, not what it admits; no test pins American River's Level I and II windows or
Fullerton's two; Imperial Valley 01873 moves fail to pass at its next rescore; the Spend builder misses American River's
first read 45962123468 ($0.156), overwritten by a later summary; Norco has no `statewide_cal_getc` entry; Victor Valley
04967's tabs sit past the cap; 26 curriQunet catalogs await a capture for group-end counts. The OPTION_PART scorer change
(recall over 18,970 records: 4 newly named, 2 parts moved, 0 pass to fail) needed `tests/program_piles_s740_sbvc_test.py`
repaired, since it refused 22784 once s741k3 posted it.

## Moved from the lane (S742 checkpoint, 2026-11-27)

Verbatim from `docs/reference/lanes/program-requirements-harvest.md`, as the lane stood before the S742 checkpoint (relative links re-pointed to this folder); the lane keeps the current text.

**S741's posts** (`m-collection-s741`; #3900 `2d0fa074` and #3898 `de24433f` merged; the land `claude/s741-land` carries `keys`, `readers`, `piles` and the sibling branches): 52 records collected and live (28 passing, 24 named gaps) for about $3 of paid reads, no outline rows. Keys 17 (Santa Ana 2, San Bernardino Valley 3, Copper Mountain 6, Solano 3, Cuyamaca 3: the reviewed units key lists, two `degree_total_minimum` reconcile steps), readers 20 (Ventura 7 and Norco 7 passing, Norco 5 named gaps, San Diego City 22367 passing), piles 15 (Shasta 32162, Orange Coast, El Camino, East Los Angeles, Contra Costa, and pins that bound at American River and Fullerton). New code: rule B `entry_less_descriptions`, `window_keeps_tabs`, `cq_group_ends`, keep-better's major-equal rank, OPTION_PART Roman numerals, site and pdf pins, `own_lines`. Each count, run id and hold: lessons, *S741*.

**Decisions of S741** (the conductor's, each reversible; rows in `cpl_memory`, one line each in handoff 742): **DECIDED** `d-reread-before-rebuilt-plan-s741`; **DECIDED** `d-shared-reader-change-reader-on-fable-s741`; **DECIDED** `d-crc-filing-parked-for-moved-pdf-s741`. S740's and the older decisions stand: lessons, *Moved from the lane (S741 checkpoint)*, *(S740 checkpoint)*, *(S739 checkpoint)*, *(S731 checkpoint)*, *(S727 checkpoint)*, *(S721 checkpoint)* and *(S720 checkpoint)*, and lessons archive 9, *(S714 checkpoint)*.

**NEXT, in order** (Sam's work order of Nov 20 ranks collection by the M-ID cards each fix unblocks, `r-collect-for-mids-work-order-sam-2026-11-20`: outline fills first, program records second, **DECIDED** `d-mid-ranking-orders-lane-1-s690`; every block is listed until the Commons shows it, `r-a-block-is-a-block-sam-2026-11-21`): (0) Standing, each with its slug: lessons, *Moved from the lane (S741 checkpoint)*, NEXT (0), and [`conductor_mode`](conductor_mode.md). The ones that bite first: never force a re-extraction blind (`d-rccd-pilot-no-blind-force-s671`) and never rerun a read or a load whose result is unexplained (`d-west-valley-no-blind-rerun-s727`); read a PR's whole thread before its merge or any apply of a file it carries (`p-apply-before-thread-read-s685`); a records change reruns both Commons builders (`p-check-generated-misses-commons-data-s697`); the conductor alone writes `.apply`, after an APPLY verdict and a clean pre-read (`d-conductor-owns-applies-s720`); a worker's push counts once `git ls-remote` shows its head (`p-worker-push-proved-by-ls-remote-s731`); fetch `main` by name before any worker starts (`p-shared-clone-origin-main-stale-s739`). S741's: the conductor applies from a detached HEAD and pushes `HEAD:<branch>`, never from a checkout of the worker's branch name (`p-conductor-apply-from-detached-head-s741`); the migrate queue is global, so one apply in flight and a second pending run cancels the first (`p-migrate-queue-global-pending-cancels-s741`); a plan test that injects a key checks it only while no live save holds that key (`p-noncredit-test-injected-key-collides-with-live-save-s741`); a reread of a reconciled run comes before a plan rebuilt on its rows (`d-reread-before-rebuilt-plan-s741`); a shared reader-code change takes the collection model as its second reader (`d-shared-reader-change-reader-on-fable-s741`). The rest of S731's, S739's and S740's, in the moved text. (1) **Outline readers** (step 11, [`scheduled_sessions`](scheduled_sessions.md)), by the M-ID cards each improves (`f-outline-ranking-s691`): the queue is empty until a census, a harvest capture or a verdict row changes; De Anza, Palo Verde, College of Marin and Antelope Valley each wait on a reader; the standing test in `course-outcomes-load.yml`, the staff-names question and the 12 still-taught hand-ins: lessons, *Moved from the lane (S727 checkpoint)*, NEXT (1). **For a person:** delete the 30-day artifact `course-outcomes-45026998155-part1` (`p-lan-not-outcomes-only-filed-names-s703`). **Golden West's 476 header rows** (`f-golden-west-476-header-rows-s690`; plan on `claude/s690-goldenwest-header` 0995d8b5) wait on a plain session's review. (2) **The display build** carrying S741's records, once no apply is in flight, gate college Glendale, then `harvest-gap-census.yml` on `main`. (3) **Lane 1** (free page reads first; a paid read with `only=`, at most $5 a college on the estimate). **Parked on branches, unreviewed:** `claude/s741-keys-wordtest` (`302c12c5`, the 18637 plural fold in keep-better's word test; recall 44 right, 0 wrong at 24 colleges; review, land, then a paid read of Cuyamaca `only=18637`); `claude/s741-keys-crc` (`49e6c644`, Cosumnes River's reconcile 45972311864 passes 33542 by OPTION_PART, but the repaginated PDF moves 04596 and 35899: either-state edits to `tests/program_piles_s739_cosumnes_test.py` and `tests/program_piles_s739_lever_test.py`, then reread force 45972311864; `d-crc-filing-parked-for-moved-pdf-s741`). **Pins in place awaiting a free capture:** Butte 14583, Orange Coast 08663 and 08626, El Camino 19883. **Holds, by key:** San Bernardino Valley 17829 (tonight's keep-better ranking may now admit its reconcile), 04873, 04894 (the Music pair totals 2, the scorer adds 1.5), 39483; Solano 43134 (the state lists World Languages A.A. twice, a person's); San Jose City 18449, 38499 (cut-off names for several courses); Cuesta 43053 and 41744 (`pair_read_as_alternatives` for AVMT 110 and 120); San Diego City 38732, 22352; East Los Angeles 02456, 35088, 35888, 37510 and Santa Monica 43767 (keep-better says no dispatch; ten East Los Angeles records pass in committed files and sit live on older runs, `f-ela-committed-passes-live-older-s741`); lane 2's own holds in lessons, *S741*. **Reader and scorer changes still open, each with a second reader:** El Camino 19861, 19866, 38948 and 43993 (the Acalog road never reads `site_pages`), Modesto 35127, Coastline 43057 (the title rule binds legacy 33014), Reedley 30465 (rule A), Los Angeles Pierce 19181 (number runs), Grossmont 21402; 26 curriQunet catalogs await a capture for group-end counts. Held as before: West Valley 35588; Southwestern 32693 and 36634 and Pasadena City 31599 (rule A); the eLumen follow-up's rest (Antelope Valley 16468, 02139, 20148; Mission College's 8 binds, `f-mission-binds-move-s727`); Porterville 06773 (no Porterville reconcile before (6)'s guard). Then a fresh census's wave, read against the programs it relists (`f-census-ignores-college-named-gaps-s727`). College of the Desert's 23 stay behind robots.txt and its 8 keep their gap (`f-desert-prior-catalog-behind-robots-s689`). (4) **Saddleback's `repeat` steps** are live and passing; before Saddleback's next read, put `units:?\s*2(?:\.0+)?\s*` before the code, drop the second step and rerun the recall (`f-saddleback-repeat-window-s731`). (5) **Lane 2, cheap piles:** tonight's holds by key are in lessons *S741*; S740's remaining ones (Long Beach City 37213; El Camino 19857; Butte 01312; Santa Monica 21026; Gavilan 08464, 45357; Cabrillo 11293, 45306, 06352, 06380, 06381, 44992; Contra Costa 33660; Los Angeles Trade-Technical 31280, 45285; Santa Barbara City 30746, 43553, 32775; Fullerton 33680, 42143) keep their reasons in lessons *S740*; Glendale 44488 stays the college's call, and 45068 held. Next: the rest of S720's and S721's holds (Fullerton 7, City College of San Francisco 9, College of the Sequoias 2, East Los Angeles 6, Porterville 4, Butte's others, Orange Coast's others), then a fresh census's piles. Santa Barbara City 05934 keeps its hold (`d-sbcc-05934-keeps-hold-s727`). Los Medanos stays parked. (6) **The night's one follow-up** (after the waves): first, before any Porterville reconcile, keep the filed arithmetic for a `GAP_HELD` record (`kb/_program_requirements_college.py`, about line 7884), with a test that 06773 still fails (`f-porterville-06773-flips-on-reconcile-s731`); then S731's four, S739's items and S740's minors (lessons *Moved from the lane (S741 checkpoint)*, NEXT (6)). S741's minors: the window floor `at - a <= VISIBLE_KEPT_MIN + len(VISIBLE_CUT)`; OPTION_PART ranges ("Option II-III", "OPTION VI-B") and "Option Mix" in the none list; 22784's words "from zero units"; 38591's notes say its section is cut off, which its page contradicts; 30184's hedged note; Imperial Valley 01873 moves fail to pass at its next rescore; keep-better's generic-heading test refuses "(Academic Plan E002456C)"; the Spend builder misses American River's first read 45962123468 ($0.156); Norco has no `statewide_cal_getc` entry; Victor Valley 04967's tabs sit past the cap. (7) **Older levers and holds** (City College of San Francisco's 20 unnamed and its Cal-GETC dry run, a plain session's; MiraCosta 36144 and 36171; Fullerton's 15 off their own page; Sacramento City 07334; Cosumnes River 35364; Las Positas 01037, 09227; Antelope Valley 39295; Santa Rosa Junior 06566, 32298; Glendale 38973 to Copper Mountain): lessons, *Moved from the lane (S727 checkpoint)*, NEXT (3), (6) and (7). (8) **The printed-course files** (`m-printed-catalog-courses-s690`, **DECIDED** `d-course-rows-gzipped-s690`): 17,341 printed courses at 16 colleges; no committed pipeline yet fills an M-ID card's missing description from them (lessons archive 8, *Moved from the lane (S703 checkpoint)*). (9) to (16), the older queue: lessons, *Moved from the lane (S720 checkpoint)*. **For a person:** the artifact above (S703); the records s727f held, each reason in its receipt: Santa Monica 03281, Glendale 44488, Clovis 36326 and 39539, East Los Angeles 33013, Los Angeles City 32832, Cerritos 44984 (a reload); and Los Angeles Mission 44849 (no live row). Older lists: lessons, S653, S666, *Moved from the lane (S684 checkpoint)* to *(S731 checkpoint)*.

## S742 (SkyGodwit, the CPL Queue routine's 12:12Z collection run of 2026-11-27): 21 records, the display build, the keep-better folds, the Acalog pins, three reconcile steps, a compact live read

A conductor run for collection only under Sam's routine prompt of 2026-11-17 and COBIx's brief on #3358, served by Opus 5.5
(the routine's form names Fable 5.2). One writer (no `list_sessions` or `get_trigger` here). Handoff 743 holds the
declaration, the college split, every split change with its time and every reader's verdict. Sam spoke no word in this
session. Census on `main` after the display build (46003215768, `3502e99c`): 15,669 of 20,282 active programs pass, 3,950
have no passing record, 663 are collected with a named gap; the closing census: handoff 743.

**Merged.** #3904 (`1a3e3be8`, 12:59Z), the display build `5b80d4de75e9` (18,747 rows; the gate at Glendale 45998506887,
then the whole build 45998968540). The land carries `keys`, `readers`, `piles` and the sibling branches; its number is in
handoff 743.

**What ran.** 21 records collected and live at the 14:44Z count (8 passing, 13 named gaps by guarded plans), paid reads
about $1.10 on their estimates (Cuyamaca $0.25, El Camino $0.50, Butte $0.06, Coastline $0; page reads free). Passing: San
Jose City 38499 (reread 46011334736 after the `JOURN138` renumber); El Camino 19861, 19866, 43993 (paid read 46007782666,
load); East Los Angeles 37510 (reread 46013175731 on `plan_code_own`); Santa Barbara City 32775 (reread of 46010148668);
Fullerton 33680, 42143 (reread of 46010143379). Named gaps: s742k1 Cuesta 43053, 41744 (`pair_read_as_alternatives`);
s742k2 San Bernardino Valley 04873, 39483 (`lists_not_closed`); s742k3 San Bernardino Valley 17829 (`ge_units_not_read`);
s742r1 Modesto 35127 (`units_within_printed_range`); s742r2 El Camino 19883, 38948 (`total_differs`); s742a Santa Monica
21026 (`total_differs`), Butte 01312 (`degree_electives_not_printed`), Cabrillo 45306 and Gavilan 08464
(`lists_not_closed`); s742b East Los Angeles 02456 (`unit_line_not_read`). Upgrades, not counted: Cosumnes River 33542 (gap
to passing, reread 45972311864), Butte 14583 (its own page now, still failing), Santa Barbara City 43553 (rescored, still
failing), East Los Angeles's seven moved to the committed run 45176404274. In flight at 14:44Z: Cuyamaca 18637 (reconcile
on `claude/s742-readers-cuy2`), Cabrillo 06352, 06380, 06381, 44992 (reconcile 46015798176 on `claude/s742-piles-cabrillo`).

**New code** (each passed its reader; verdicts in handoff 743's log): keep-better's plural fold `plural_longer` (round 2:
wrong joins over 3,343,033 sibling pairs fold alone 2, both own pages) and `plan_code_own` (a generic heading printing the
program's own Academic Plan code counts as its own page, admitted only where coverage passes; recall over 92 headings, 0
wrong); the Acalog road reading `site_pages` pins with its host check; Coastline's pin and `site_heading_plural`; San Jose
City's cited `JOURN138` renumber; Cuyamaca's `electives_fill_words` step (recall over 180 records: lands on 18637 alone);
Cabrillo's `recommended_counts` step (4 of 684 records statewide, all Cabrillo); plan modules `kb/_program_piles_s742*.py`;
the compact live-read form `kb/_live_read_expand.py`.

**Decisions (the conductor's, each reversible).**
- `d-applies-on-own-branch-s742`: applies go on `claude/s742-apply`, the plan's files taken from the worker's reviewed head,
  so a worker's branch stays free for its pushes.
- `d-coastline-stage-fix-parked-s742`: Coastline 43057's paid read 46016403916 ended red at its price step and sent nothing
  ($0); the fix (`f3a01a5b`, a bound pin's page stages as read) is shared reader code with no second reader, parked on
  `claude/s742-readers-stagepin`.
- `d-orange-coast-read-parked-s742`: capture 45999669017 binds 08663 (coverage 0.6) and 08626 (1.0, "held_no_gain"); the
  paid read is the next session's.

**Patterns and pitfalls.**
- `p-compact-live-read-s742`: a live read returns `live_runs` grouped by run with a per-college count and md5; the
  conductor expands and verifies it. S742's first full-form reads cost about 35 KB each.
- `p-conductor-carries-ended-worker-s742`: `keys` ended at its run's limit; the conductor ran keep-better and the reread
  for San Jose City 38499.
- `p-paid-read-on-sibling-avoids-cancel-s742`: a paid read on a branch with a pending capture would cancel it; it goes on a
  sibling.
- `f-cosumnes-pdf-unchanged-s742`: the hand-filed PDF's sha256 is unchanged; the capture opens the Marketing window a page
  earlier, which corrects the premise of `d-crc-filing-parked-for-moved-pdf-s741`.

**Holds, by key** (each needs shared code, a plan or a person): San Jose City 18449 (the state's `ComputerGrap` stands for
13 courses under one key); San Bernardino Valley 04894 (its scorer change moves 9 fail to pass and 22 pass to fail); San
Diego City 22352 and 38732 (no entry in the capture's 228, both Teachout Only); Solano 43134 (a person's); El Camino 19857;
Reedley 30465; Los Angeles Pierce 19181; Grossmont 21402; Santa Monica 43767 (live on a run main never filed); Cabrillo
11293; Contra Costa 33660; coverage fails at Los Angeles Trade-Technical 31280 and 45285, Santa Barbara City 30746,
Fullerton 18166, 18749 and 36863, City College of San Francisco 32079 and 41315, Orange Coast 43100; not the program's
own: Long Beach City 37213, City College of San Francisco 19037; a reread or scorer reading: Gavilan 45357, East Los
Angeles 41231, College of the Sequoias 06770 and 45030, Orange Coast 03993, 08670, 36032, 42331. The reasons, by time:
handoff 743's log at 13:46Z, 14:41Z and 14:43Z.

**Readers' MINORs and NITs** (for the follow-up): the Acalog road's `label_score` (the title label reads "Certificate" on
every page; the preview hands 19857 the A.S. page on a tie); `site_pinned`'s swapped title; keying the `JOURN138` renumber by
the name `JournalismJO`, which 8 control numbers share, one unnamed today; `ge_units_not_read` reads the stored score, not
the record; `plan_code_own` compares a bare code with no letter; 04873's note; Cabrillo's quoted text is the worker's copy,
not the page's; s742k1's and s742r2's page text is not committed, only the run ids; s742r1's rollback guard does not check
the record, which the plan leaves unchanged; s742b's before record is the load's image, by design.

## Moved from the lane (S748 checkpoint, 2026-11-28)

Verbatim from `docs/reference/lanes/program-requirements-harvest.md`, as the lane stood before the S748 checkpoint (relative links re-pointed to this folder); the lane keeps the current text.

**NEXT, in order** (Sam's work order of Nov 20 ranks collection by the M-ID cards each fix unblocks, `r-collect-for-mids-work-order-sam-2026-11-20`: outline fills first, program records second, **DECIDED** `d-mid-ranking-orders-lane-1-s690`; every block is listed until the Commons shows it, `r-a-block-is-a-block-sam-2026-11-21`): (0) Standing, each with its slug: lessons, *Moved from the lane (S742 checkpoint)*, NEXT (0), and [`conductor_mode`](reference/conductor_mode.md). The ones that bite first: never force a re-extraction blind (`d-rccd-pilot-no-blind-force-s671`) and never rerun a read or a load whose result is unexplained (`d-west-valley-no-blind-rerun-s727`); read a PR's whole thread before its merge or any apply of a file it carries (`p-apply-before-thread-read-s685`); a records change reruns both Commons builders (`p-check-generated-misses-commons-data-s697`); the conductor alone writes `.apply`, after an APPLY verdict and a clean pre-read (`d-conductor-owns-applies-s720`); a worker's push counts once `git ls-remote` shows its head (`p-worker-push-proved-by-ls-remote-s731`); fetch `main` by name before any worker starts (`p-shared-clone-origin-main-stale-s739`); the conductor applies from a detached HEAD, one apply in flight (`p-conductor-apply-from-detached-head-s741`, `p-migrate-queue-global-pending-cancels-s741`). S742's: an apply goes on its own branch `claude/s742-apply`, the plan's files taken from the worker's reviewed head (`d-applies-on-own-branch-s742`); a live read comes back grouped by run with a count and md5 per college, and the conductor expands and verifies it (`p-compact-live-read-s742`); a paid read goes on a sibling branch, since one on a branch with a pending capture cancels it (`p-paid-read-on-sibling-avoids-cancel-s742`); a worker that ends at its limit leaves its unfinished key to the conductor (`p-conductor-carries-ended-worker-s742`). The rest, in the moved text. (1) **Outline readers** (step 11, [`scheduled_sessions`](reference/scheduled_sessions.md)), by the M-ID cards each improves (`f-outline-ranking-s691`): the queue is empty until a census, a harvest capture or a verdict row changes; De Anza, Palo Verde, College of Marin and Antelope Valley each wait on a reader; the standing test in `course-outcomes-load.yml`, the staff-names question and the 12 still-taught hand-ins: lessons, *Moved from the lane (S727 checkpoint)*, NEXT (1). **For a person:** delete the 30-day artifact `course-outcomes-45026998155-part1` (`p-lan-not-outcomes-only-filed-names-s703`). **Golden West's 476 header rows** (`f-golden-west-476-header-rows-s690`; plan on `claude/s690-goldenwest-header` 0995d8b5) wait on a plain session's review. (2) **The display build** carrying S742's records, once no apply is in flight, gate college Glendale, then `harvest-gap-census.yml` on `main`. (3) **Lane 1** (free page reads first; a paid read with `only=`, at most $5 a college on the estimate). **In flight at the wind-down:** Cuyamaca 18637's reconcile on `claude/s742-readers-cuy2` (the `electives_fill_words` step), then keep-better, then a reread; Cabrillo 06352, 06380, 06381 and 44992's reconcile 46015798176 on `claude/s742-piles-cabrillo` (the `recommended_counts` step), then keep-better and a reread, or its branch stays parked. **Parked, unreviewed:** `claude/s742-readers-stagepin` (`f3a01a5b`, a bound pin's page stages as read, which Coastline 43057 needs; shared reader code, so a Fable second reader first, then the paid read `only=43057`, about $0.15; `d-coastline-stage-fix-parked-s742`); Orange Coast 08663 and 08626's paid read (capture 45999669017 binds both; `only=08663,08626`, force 08626, about $0.15; `d-orange-coast-read-parked-s742`). **Gap plans the rereads unlocked:** Butte 14583 (`noted_section_cut_off`: its own page now, the text stops after the second outcome), Santa Barbara City 43553 (`total_differs`, rescored to its page's figures), East Los Angeles 31017. **Holds, by key:** San Jose City 18449 (the state's `ComputerGrap` stands for 13 courses under one key); San Bernardino Valley 04894 (its scorer change moves 9 fail to pass and 22 pass to fail over 18,970 records); San Diego City 22352 and 38732 (no entry in the capture's 228, both Teachout Only; filed as college-named gaps, no write); Solano 43134 (a person's); El Camino 19857 (its page's figures disagree, eight unlisted courses; the capture ties it to the A.S. page); Reedley 30465 (its page is headed "Child Development, Certificate of Achievement"); Los Angeles Pierce 19181 (number runs); Grossmont 21402 (a named gap with no record; its text is cut at "Certificate o"); Santa Monica 43767 (live on run 37548804006, which main never filed: a person compares); Cabrillo 11293; Contra Costa 33660; coverage fails at Los Angeles Trade-Technical 31280 and 45285, Santa Barbara City 30746, Fullerton 18166, 18749 and 36863, City College of San Francisco 32079 and 41315, Orange Coast 43100; not the program's own: Long Beach City 37213, City College of San Francisco 19037; a reread or scorer reading: Gavilan 45357, East Los Angeles 41231, College of the Sequoias 06770 and 45030, Orange Coast 03993, 08670, 36032, 42331. Each reason is in handoff 743's log. Held as before: West Valley 35588; Southwestern 32693 and 36634 and Pasadena City 31599 (rule A); the eLumen follow-up's rest (Antelope Valley 16468, 02139, 20148; Mission College's 8 binds, `f-mission-binds-move-s727`); Porterville 06773 (no Porterville reconcile before (6)'s guard). Then a fresh census's wave, read against the programs it relists (`f-census-ignores-college-named-gaps-s727`). College of the Desert's 23 stay behind robots.txt and its 8 keep their gap (`f-desert-prior-catalog-behind-robots-s689`). (4) **Saddleback's `repeat` steps** are live and passing; before Saddleback's next read, put `units:?\s*2(?:\.0+)?\s*` before the code, drop the second step and rerun the recall (`f-saddleback-repeat-window-s731`). (5) **Lane 2, cheap piles:** tonight's holds by key are in (3); the rest of S720's and S721's holds (Fullerton 7, City College of San Francisco 9, College of the Sequoias 2, East Los Angeles 6, Porterville 4, Butte's others, Orange Coast's others), then a fresh census's piles. Glendale 44488 stays the college's call, and 45068 held. Santa Barbara City 05934 keeps its hold (`d-sbcc-05934-keeps-hold-s727`). Los Medanos stays parked. (6) **The night's one follow-up** (after the waves): first, before any Porterville reconcile, keep the filed arithmetic for a `GAP_HELD` record (`kb/_program_requirements_college.py`, about line 7884), with a test that 06773 still fails (`f-porterville-06773-flips-on-reconcile-s731`); then S731's four, S739's items and S740's and S741's minors (lessons *Moved from the lane (S741 checkpoint)* and *(S742 checkpoint)*, NEXT (6)). S742's readers' minors: the Acalog `label_score` (every title label reads "Certificate"); `site_pinned`'s swapped title; the `JournalismJO` name key, which 8 control numbers share; `ge_units_not_read` reads the stored score, not the record; a bare code with no letter in `plan_code_own`; 04873's note; Cabrillo's quoted text is the worker's copy, not the page's; the page text of s742k1 and s742r2 is not committed, only the run ids. (7) **Older levers and holds** (City College of San Francisco's 20 unnamed and its Cal-GETC dry run, a plain session's; MiraCosta 36144 and 36171; Fullerton's 15 off their own page; Sacramento City 07334; Cosumnes River 35364; Las Positas 01037, 09227; Antelope Valley 39295; Santa Rosa Junior 06566, 32298; Glendale 38973 to Copper Mountain): lessons, *Moved from the lane (S727 checkpoint)*, NEXT (3), (6) and (7). (8) **The printed-course files** (`m-printed-catalog-courses-s690`, **DECIDED** `d-course-rows-gzipped-s690`): 17,341 printed courses at 16 colleges; no committed pipeline yet fills an M-ID card's missing description from them (lessons archive 8, *Moved from the lane (S703 checkpoint)*). (9) to (16), the older queue: lessons, *Moved from the lane (S720 checkpoint)*. **For a person:** the artifact above (S703); the records s727f held, each reason in its receipt: Santa Monica 03281, Glendale 44488, Clovis 36326 and 39539, East Los Angeles 33013, Los Angeles City 32832, Cerritos 44984 (a reload); and Los Angeles Mission 44849 (no live row). Older lists: lessons, S653, S666, *Moved from the lane (S684 checkpoint)* to *(S731 checkpoint)*.

## Moved from the lane (S750 checkpoint, 2026-11-28)

Verbatim from `docs/reference/lanes/program-requirements-harvest.md`, as the lane stood before the S750 checkpoint (relative links re-pointed to this folder); the lane keeps the current text.

**Display build `229a759101f7` is live** (S746, #3927 `8ae97588`, run 46092611343 on `main`): 18,751 records at the build, 32 at three older builds (`0874a3a15f22` 16, `bef8ef819af7` 15, `4c57fd250cce` 1; reads no current capture files, S747). It reads MAP's live view (`kb/exhibits_adoption.json`) beside the dated feed. Cerritos 42158 reads up to 38 units in the table Sierra reads. S748's 41 records wait on the next build (NEXT (2)). The census at S748's start (46089216929 on `main`, 00:44Z 2026-11-28): 15,680 of 20,282 active programs pass at 118 colleges, 3,927 have no passing record, 675 are collected with a named gap. S748's closing census: 46141774235 (2026-11-28 11:55Z): 15,698 of 20,282 pass, 3,888 without a passing record, 696 collected with a named gap.

**S748's posts** (`m-collection-s748`; the land #3945 `cd464091`; Mt. San Antonio's land #3946 `852db460`): 41 records collected and live, no outline rows, paid reads about $0.34. By guarded plans 24: named gaps under s748a, s748k1, s748r1, s748b, s748g1 and s748r2 (21, at Butte, Santa Barbara City, College of the Canyons, El Camino, Orange Coast, East Los Angeles, Allan Hancock, Mt. San Antonio and Sierra) and coverage read true under s748c's reading `state_course_not_on_page` (Orange Coast 43100, Fullerton 18749, 36863). By rereads and loads 17, each with its arithmetic equal: Cuyamaca 18637; San Bernardino Valley 04894, 31858; Coastline 43057; Orange Coast 08626, 08663; Lassen 18752, 18756; College of Alameda 32765; Mt. San Antonio's eight. New code in the land: Coastline's staging fix (a bound pin's page stages as read); reconcile steps at San Bernardino Valley, Lassen and College of Alameda; Lassen's guard `only_cal_getc`; plan modules `kb/_program_piles_s748*.py`. Each count, run id and verdict: lessons, *S748*.

**Decisions of S748** (the conductor's, each reversible; rows in `cpl_memory`, one line each in handoff 749): **DECIDED** `d-no-display-build-at-start-s748`; **DECIDED** `d-list-minimum-units-refused-s748`; **DECIDED** `d-census-change-left-out-s748`; **DECIDED** `d-found-pages-probe-held-s748`; **DECIDED** `d-sierra-21525-not-reread-s748`; **DECIDED** `d-canyons-37868-not-rerun-s748`; **DECIDED** `d-hancock-s681-entry-is-lane-assignment-s748`.

**NEXT, in order** (Sam's work order of Nov 20 ranks collection by the M-ID cards each fix unblocks, `r-collect-for-mids-work-order-sam-2026-11-20`: outline fills first, program records second, **DECIDED** `d-mid-ranking-orders-lane-1-s690`; every block is listed until the Commons shows it, `r-a-block-is-a-block-sam-2026-11-21`): (0) Standing, each with its slug: lessons, *Moved from the lane (S748 checkpoint)* and *(S742 checkpoint)*, NEXT (0), and [`conductor_mode`](reference/conductor_mode.md). The ones that bite first: never force a re-extraction blind (`d-rccd-pilot-no-blind-force-s671`) and never rerun a read or a load whose result is unexplained (`d-west-valley-no-blind-rerun-s727`); read a PR's whole thread before its merge or any apply of a file it carries (`p-apply-before-thread-read-s685`); a records change reruns both Commons builders (`p-check-generated-misses-commons-data-s697`); the conductor alone writes `.apply`, after an APPLY verdict and a clean pre-read, on its own apply branch (`d-conductor-owns-applies-s720`, `d-applies-on-own-branch-s742`); a paid read goes on a sibling branch (`p-paid-read-on-sibling-avoids-cancel-s742`); a worker's push counts once `git ls-remote` shows its head (`p-worker-push-proved-by-ls-remote-s731`). S748's: a recall's oracle is independent of the rule it tests and a plan's test turns red when a guard is removed, asked for in every brief (`p-recall-oracle-restates-rule-s748`); a reader reports once, after its background jobs end (`p-worker-handback-repeats-s748`). (1) **Outline readers** (step 11, [`scheduled_sessions`](reference/scheduled_sessions.md)), by the M-ID cards each improves (`f-outline-ranking-s691`): the queue is empty until a census, a harvest capture or a verdict row changes; De Anza, Palo Verde, College of Marin and Antelope Valley each wait on a reader; the standing test in `course-outcomes-load.yml`, the staff-names question and the 12 still-taught hand-ins: lessons, *Moved from the lane (S727 checkpoint)*, NEXT (1). **For a person:** delete the 30-day artifact `course-outcomes-45026998155-part1` (`p-lan-not-outcomes-only-filed-names-s703`). **Golden West's 476 header rows** (`f-golden-west-476-header-rows-s690`; plan on `claude/s690-goldenwest-header` 0995d8b5) wait on a plain session's review. (2) **The display build** carrying S748's 41 records, once no apply is in flight, gate college Glendale, then `harvest-gap-census.yml` on `main`. (3) **The found-pages change, round 2**, the largest lever found (`o-found-pages-194-programs-s748`; `claude/s748-readers-found` `e77ff6a8`, off for every college; Skyline's flag on `claude/s748-readers-found-skyline`, which holds S748's free capture): the capture's lookup finds the own page of a program with no closed list and nothing files it as the source. Before any paid read: the extract function accepts an empty closed list (`chatbox/supabase/functions/program-requirements-extract/index.ts`, lines 480 to 484, answers 400 today); `score()` sets coverage false with a named gap at zero listed courses; the opt-in is tied to a per-college open-setting recall. Then a Fable second reader, a one-program paid probe (Skyline 05809), then 194 programs at 14 colleges for about $19 (the list: handoff 749's log, 08:22Z). **DECIDED** `d-found-pages-probe-held-s748`. (4) **The census reads college-named gap files** (`claude/s748-keys` `50bedbf7`, reverted in the land; **DECIDED** `d-census-change-left-out-s748`), fixed per its reader: keep the 78 in the gap under their own cause; apply only where no live row exists; pin `main()`'s hand-in. (5) **Cosumnes River's `set` step** (`claude/s748-keys-crc` `6a4fe94a`; reaches 04600, 12792, 45317; the local pattern is on PDF pages 84 to 86): `tests/program_requirements_reconcile_test.py` pins the college free of a `ge_units` set step, so the test changes with it, under a second reader. (6) **The 11 coverage-omits records to assign** under the reading `state_course_not_on_page`, evidence standing: Cerritos 02235; Citrus 02333; Marin 46242; Diablo Valley 39775; Foothill 11827, 43194; Irvine Valley 44922; Madera 39810; Palomar 08929, 22528; Porterville 33085. (7) **College of the Canyons 37868:** read the log of the failed paid read 46121986278 before any rerun (**DECIDED** `d-canyons-37868-not-rerun-s748`). (8) **Reader changes:** Reedley 30465; Los Angeles Pierce 19181; Grossmont 21402; Mt. San Antonio 43777 and 43999 (department headings); Sierra's `or_units` step (40181, 31922, 31923); Allan Hancock's 27 found pages ride (3). (9) **The follow-up PR** (after the waves): first the Porterville 06773 guard (`f-porterville-06773-flips-on-reconcile-s731`; no Porterville reconcile before it), then the minors, old (lessons, *Moved from the lane (S748 checkpoint)*, NEXT (6)) and S748's (lessons, *S748*, *Readers' MAJORs and MINORs*). (10) **Holds S748 did not reach** stand as the moved text lists them (lessons, *Moved from the lane (S748 checkpoint)*, NEXT (3) to (5)): San Jose City 18449; San Diego City 22352, 38732; Cabrillo 11293; Contra Costa 33660; East Los Angeles 31017 (54-61 around the printed 60; **DECIDED** `d-list-minimum-units-refused-s748`); Santa Barbara City 30746; Sierra 21525 (a tie, **DECIDED** `d-sierra-21525-not-reread-s748`); West Valley 35588; Southwestern, Pasadena City, Antelope Valley and Mission; Saddleback's `repeat` window before its next read (`f-saddleback-repeat-window-s731`); College of the Desert behind robots.txt; Los Medanos parked; Glendale 44488 the college's call. Then a fresh census's wave over its largest gaps (`f-yield-from-census-gaps-s748`). (11) **Older levers, the printed-course files and the older queue:** lessons, *Moved from the lane (S748 checkpoint)*, NEXT (7) to (16). **For a person:** San Jose City 22225 (held on `claude/s748-paid-sjcc`; the state's "RealEstateRE" names two courses); Allan Hancock 19928 (HUSV 120 and 170 may be alternatives); Sierra 33639 (confirm the degree total 60); Reedley 20762 (filed passing from 30465's page); Solano 43134; Santa Monica 43767; the 30-day artifact above; the records s727f held and the older lists: lessons, *Moved from the lane (S748 checkpoint)*.

**LIVE (S746, the record: [`cpl_pathways_lessons`](cpl_pathways_lessons.md)):** (a) the display build reads
MAP's live view (`kb/exhibits_adoption.json`) as a third CPL-here source (`adoption_index`, #3927): 2,395 programs gain
CPL here, 1,573 from none; Cerritos Field Ironworkers 24 of 24, up to 38 units (`f-cerritos-ironworkers-all-24-cpl-s744`
closed), applied as build `229a759101f7`. (b) *Trained by* on the program card (#3925, `kb/_build_program_certs.py`
`trained_by`): **DECIDED** `d-trained-by-committees-only-s746`, training committees only; a bare JATC takes its issuer's
acronym or the issuer; **FINDING** `f-trainer-field-names-one-site-s746` (the field names one college's site on widely
articulated credentials), so widening waits on a cleaned field. (c) Request Adopt in one form on every view (#3930,
**DECIDED** `r-request-adopt-one-form-sam-2026-11-28`; Sam: *"That looks good. please use it"*, *"yes, that's the way to
go. please roll with it"*): the `adopt_panel.js` chip on catalog cards and featured rows, *Request Adopt (N)* and a
*Request Adopt* per row on the B.S. directory, one sidebar, and each credential's MAP line ONE link to the nearest
college's exhibit (`map_links.js` `nearest()`). **FINDING** `f-coci-description-shards-mojibake-s744`: `coci_lookup_desc_*.js`
carries `_x000D_` and cp1252 mojibake. **NEXT (CPL Pathways):** (none from S747). **DONE (S747):** the 06:26Z daily run lists
Cerritos Field Ironworkers' Trained by as Ironworker JATC with the Reinforcing and Structural Period credentials; the
description shards are cleaned at build (#3942; #3943 moves the repair into `kb/_text_repair.py`): `clean_desc` in `kb/_build_coci_lookup.py` decodes Excel's `_x000D_` (78,796)
and repairs cp1252 mojibake, single and double (26,533 of 130,478 descriptions changed, 7 of them only because the
900-character cut moved past an escape); guard `tests/coci_desc_clean_test.py`. **FINDING (S747)** `f-older-display-builds-are-unrefiled-reads-s747`: the 32 records at older
display builds (De Anza 15, Glendale 15, LACC 1, Mt. SAC 1) are earlier reads that no current capture files, so the
build never reaches them. The 2026–27 re-captures hold De Anza's 15 as `would_extract` (found, not yet extracted) and
the other 17 as `not_found` near misses (Glendale Mass Communications A.S.: 3 of 21 listed courses on the page). They
stay as read, labeled with their catalog year; extraction and recall are the routine's collection. **DONE (S747):** the featured B.S. page counts the A.S. major
the catalog prints, the 19-unit core plus the Structural option, 38 units of CPL (was 31.5: Welding I and the Structural
option sat in an uncounted *in progress* section); Reinforcing shows as the alternate path; guard `tests/cpl_pathways.test.js`.

## S750 (SkySandpiper, the CPL Queue routine's 13:12Z collection run of 2026-11-28): the display build for S748's records, seven records by plan, the found-pages gate held on live recall

A conductor run for collection only under Sam's routine prompt of 2026-11-17 and COBIx's brief on #3358, served by Fable
5.2, as the routine's form names. One writer (no `list_sessions`, `get_trigger` or `get_session` here). Handoff 751 holds
the declaration, the college split, every split change with its time and every reader's verdict. Sam spoke no word in
this session. The census at the start (46141774235 on `main`, 11:55Z): 15,698 of 20,282 active programs pass, 3,888 have
no passing record, 696 are collected with a named gap.

**Merged.** #3953 (`91bffc66`), the display land. The found-pages code is #3954 and plan s750a rides its own land;
handoff 751 holds each one's closing state.

**What ran.**
- **The display build `366c5bbc7b2d`** (worker `display`, `claude/s750-display`): 18,754 statements, the build code
  unchanged; San Bernardino Valley 31858 and Coastline 43057 gained a display. The Glendale step 46150062374 first (242
  at the new build, 18,509 at `229a759101f7`, as the worker's count foretold), then the whole build 46157422439: 18,753
  records at the build, 32 at three older builds, none without one. It carried S748's 41 records to the page.
- **Plan s750a** (worker `piles`): the reading `state_course_not_on_page` (coverage true, no gap) drafted at eight
  records, each agreeing with a free page read (46149637666, 46150287204). Its Sonnet reader said APPLY: the eight
  pages' printed rows exclude the state's course and each stated total is met without it; none has Madera's shape;
  eight mutations of the reader's own turn the test red. The conductor's pre-read then found Sam's confirm verdict of
  2026-10-15 (verdict 36) on Cerritos 02235's live record, so the plan narrowed to seven with no second reader round
  for a row removed: Citrus 02333; Marin 46242; Foothill 11827, 43194; Irvine Valley 44922; Palomar 08929, 22528. A
  clean pre-read (7 of 7 on run, record and checks, none checked, no matching confirm), then the apply on
  `claude/s750-apply`; its result is in handoff 751.
- **The census reading college-named gap files, redone** (`0919feab` on `claude/s750-piles`): the 78 stay in the gap,
  labeled `college_named`; pass 15,698, none 3,888, named gap 696 before and after; seven mutations turn its test red.
- **The found-pages code, round 2** (worker `found`, `claude/s750-found`, `f654050f`, #3954): the extract function v13
  reads an empty closed list only beside `no_closed_list: true` (the runner declares it for `catalog_lookup` sources
  only); `score()` sets coverage false at zero listed courses with gap `no_state_course_list` (1,523 passing records
  rescored against an empty list: 0 pass); the capture files found pages at a college only where its own recall is at
  least 0.8 over at least 30 tested with none wrong. Its Fable reader said GO WITH: 3,163 filed records rescore the
  same on both trees and 22,357 filed sources stage the same; 0 false finds of 1,453 with each subject's own page
  removed; four guards removed turn 12 checks red. Its MAJOR, fixed in `f654050f`: the display build's
  `no_state_list()` read `coverage.basis` alone, so a no-list record would have reached CPL Pathways as "0 of 0 placed".

**Refused or held.**
- **No paid read ran.** The five free captures that came back filed no found page, because each college's live recall
  counted a wrong answer and the gate asks for none: Skyline 42 tested, 35 right, 1 wrong; San Mateo 55, 47, 3; Diablo
  Valley 200, 189, 2; San Joaquin Delta 204, 197, 1; Gavilan 81, 72, 2. Of the nine wrongs, four look like the oracle's
  error (a passing record read from another award's page: San Mateo 05745, 10927, 33393; Diablo Valley 12908), two are
  the lookup taking an older catalog version (Skyline 39394, Diablo Valley 12142), three are unread (Gavilan 21292,
  30577; San Joaquin Delta 22252). The conductor held the gate as its reader had just passed it
  (`d-found-pages-gate-held-s750`); the code lands off for every college, with no deploy and no probe.
- **Madera 39810** left the plan before its reader: its page heads the core "41-47 units" over 39.5 units of courses,
  so the page counts the course it omits (`d-madera-39810-for-a-person-s750`).
- **Cerritos 02235** left the plan at the pre-read: a person-settled record stays untouched
  (`d-cerritos-02235-person-confirmed-s750`). Its coverage still reads false.
- **College of the Canyons 37868:** run 46121986278 stopped at the price step, $0, nothing filed. Staging holds the
  program as `not_found` (its source carries neither `page_check` nor `pinned`; rule B then A), and a fresh free capture
  (46157462134, `claude/s750-piles-coc`) reads the same. It needs a `pdf_pages` pin for page 78, a free capture, then a
  paid read of about $0.10 (`d-canyons-37868-needs-pin-s750`).

**Lessons.**
- `f-found-pages-live-recall-counts-wrongs-s750`: recall measured on filed pages cleared eleven colleges, and live
  recall at the capture cleared none of the five that came back. An oracle chosen on course codes still errs where a
  passing record was itself read from another award's page, so a "none wrong" gate reads the oracle's errors as the
  rule's. Read each wrong before changing a gate.
- `p-preread-catches-person-confirm-s750`: a plan's expectation that no row is checked is a forecast. The live
  pre-read looks for a person's confirm on each record, and the plan drops a row a person settled.
- `f-display-no-list-holdback-s750`: the display build held a no-list record back on `coverage.basis` alone; a new
  coverage reason needs the hold-back checked beside the scorer.
- A second reader's MAJOR can sit outside the diff: the display's hold-back was not in the found-pages change.
- Worker commit trailers name Opus 5.5 because `.claude/agents/worker.md` says so; the workers ran Fable 5.2.

**Readers' MAJORs and MINORs** (for the follow-up): a later reconcile rescores coverage false on a record
`state_course_not_on_page` turned true, so s748c and s750a rerun after one; a found-page record stays "no passing
record" (`coverage_fails`) until a `no_state_course_list` rule in `kb/_program_named_gaps.py` writes the gap and
`collected_with_gaps` admits it; Glendale's filed rows name programs by code (8 right of 165), so it does not clear;
the inference that Skyline filed 0 of 55 because it serves each page as `.php` and `.xml` is untested.

**For a person:** Cerritos 02235; Madera 39810.

## S752: no hard gates, the confidence bar and its flags (2026-11-29)

Sam's ruling, 2026-11-28 3:17 PM PT, relayed in S752 (`r-no-hard-gates-confidence-bars-sam-2026-11-28`): every pass/fail gate in the harvest becomes a 0–100 confidence bar plus a public flag, nothing hidden, worst first. It finishes `sam-collect-with-gaps-2026-11-17`. The holds below describe the harvest before it; the lane states the current truth. Superseded: `d-found-pages-gate-held-s750`, `f-display-no-list-holdback-s750`, the per-college zero-wrong found-page gate (#3967), and the lookup's 0.8 skip (`NCL_FLOOR`).

Counts, per conversion, on the committed files (`--committed-only`, universe 22,335) and on the live census of 2026-11-28 22:59Z (universe 20,282: passing 15,704, collected 696, gap 3,882) run through the new code with each live row's flat checks rebuilt from its cause. Neither basis writes a table; the census on `main` gives the live figures after its next run.

| # | Gate | Committed: gap → | Live projection, moved to collected |
|---:|---|---|---:|
| 1 | units do not add up, no named gap (`units_dont_add_up`, bar 20–50) | 4,625 → 3,720 | 753 (unequal 527, incomplete 226) |
| 2 | found page, no state list (`no_state_course_list`; displayed) | 0 today (no record scored against an empty list) | 0 |
| 3 | coverage fails on a share (`list_incomplete`) | 3,720 → 3,697 | 21 |
| 4 | found pages at every college, recall as `page_finder` | 209 found answers (206 Active) at 15 colleges, none filed before; each files at its next capture | 0 until those captures |
| 5 | the lookup's 0.8 self-test floor (`below_floor`, `self_test_score`) | 695 Active programs at 37 colleges filed `not_searched`; each is looked up at its next capture | 0 until then |
| 6 | GE-pattern certificates, listed twice, college-named | 3,697 → 3,419 (190, 8, 80) | 224 (146 and 78) |
| 7 | `MIN_COVERAGE` 0.5 where the title and award match (`low_page_coverage`) | 109 not-found programs gain a source at the next capture (12 stay out: another program holds the page) | 0 until then |
| 8 | places_none after a title-and-award check (`places_none_of_list`, bar 10) | 3,419 → 3,400 | 0 (68 places_none moved under 6) |
| 9 | `keep_no_read` keeps a failing record (`kept_failing_record`) | 0 (a dropped record is gone) | 0 |
| 10 | a read at `TEXT_CAP` is flagged (`text_truncated`) | 1,555 reads at the cap; 164 among the collected | flag only |
| 11 | the catalog list's recall is its confidence (`list_confidence`) | the lane's Merced and Hartnell 17, at their next capture | 0 until then |
| 12 | a course added (`course_added`, a lower list score) | 3,400 → 3,284 | 93 (course_added 2, coverage_fails 91) |
| 13 | minimum tested 10 and 30 become discounts (`small_sample`) | with 4, 5 and 11 | |
| 14 | parking holds spend only | `PARKED` empty; nothing counted by park | 0 |

Totals: committed passing 17,012, collected 698 → 2,039, gap 4,625 → 3,284. Live projection: collected 696 → 1,787, gap 3,882 → 2,791 (passing unchanged, 15,704). Kept hard: a known-wrong record (score 0), rule B, a failing record read from a page another program now holds, a page yield under the self-test floor, the Active universe, empty text, privacy and legal holds, the spend caps. Conversion 15, the PDF-route matcher with no floor, is a separate build (the lane names what it needs).

## S753 (SkyAuk, 2026-11-29): the second reader's findings on the bar, and keeping hard gates from coming back

**What changed (#3971).** S752's conversion 8 kept a places-none record wherever the capture's label scored the title's *words*, so *Viticulture Level 2* stood on the *Viticulture Level 1* page (20 of the 27 it kept were another program's page). The first fix made the page heading's exact title a condition of keeping, and the second reader found the matcher leaking both ways twice. COBIx then named the real fault on #3971: **an exact-title test is a hard gate**, which Sam's 3:17 ruling forbids. The settled design:
- **Score 0 only for a page known to be another program's:** it places none of the listed courses and a program of a *different* title was read from it (`held_by_other`, url_holders; one page holding a program's A.S. and its certificate is not another program's). 9 of the 27 are refused this way.
- **A label that misses the title or award** is a bar of at most 20 and the flag `label_not_title_award` (a renamed program reads the same way); **a heading without the exact title** is a bar of 30 and `heading_not_title` (`exact_label`: only award words may follow the title, a transfer award must agree; a leading award, a campus tail, a catalog code and a site tail are cut). 18 of the 27 stand, 10 flagged; 167 places-none records at large move from the gap to collected (collected with gaps 1,967 → 2,114, gap 3,356 → 3,209).
- Conversion 7's `taken` grows as pages are filed (`file_low_coverage`): two programs no longer file on one near-miss page. Conversion 11 gained its small-sample and empty-list tests.

**Lesson: a new check comes in as a flag, never as a filter.** A matcher whose job is to decide *keep or drop* gets second-read forever, because every miss is a lost record and every false pass a wrong one; the same matcher as a *flag* is cheap to get wrong. Ask "is this a known-wrong record, or a doubt?" before writing a condition that drops anything. Only HARD_RULES may drop.

**Procedure (COBIx's note, relayed by Sam, 2026-11-29), now code:**
1. **One hard-rule list,** `HARD_RULES` in `kb/_program_confidence_bar.py`, with `hard()`; `refusal()` names a rule from it, and `LOAD_SKIPS` maps each of the college load's skip reasons to one. A new hard rule means changing that list, which is Sam's to change.
2. **The guard,** `tests/no_hard_gates_guard_test.py`, fails when a refusal or a load skip names no hard rule, when collection code tests places-none to drop a record outside `refusal()`, or when the load writes an unstated check field. Mutation-tested: an exact-title skip added to `load_rows` fails it.
3. **Receipts compare a stated field list,** `tests/_receipt_fields.py` (`RECEIPT_CHECK_FIELDS`, `receipt_view`), across the 33 pile tests. S752's bar fields broke 31 of them quietly, because the receipts predate the bar. `PENDING_LOAD_FIELDS` holds the bar and its flags until the receipts are regenerated once with them (COBIx's second note): then move them into the stated list so the tests guard the bar too.

**Carried from S752's emergency handoff:**
- `sources_from` staging from a capture-only preview drops the found pages that preview filed (run 46196111389 sent nothing): use a fresh read with `only=`.
- An `only=` that names a program with no capture text refuses the run at $0 (Napa Valley 11495).
- San Mateo: rule B refused 19 of its 21 found pages, on SMCCD `.php` pages. Rule B stays hard; read some of those pages before changing anything.

## S754 (SkyGannet, the CPL Queue routine's 06:12Z run of 2026-11-29): #3969 landed, 71 records from pins, stale rereads and the first found-page wave

**What ran.** #3969 merged at `f9a97815` with display build `ec5874a88566` (18,943 statements; live count 18,779), which carries the bar and its flags to every displayed program. 71 new records went live for about $5.69 in paid reads. Per program:
- **Canyons 37868:** pinned pp. 78-79; read 46238164377, $0.06, passes 10 of 11, bar 80.
- **Los Medanos** (unparked, read again): capture 46238546705 (2026-27, 119 of 119 pages), read 46239766511, 13 programs, $0.98: 30468, 30476 at 100; 32188 93; 42574 87; 38510 67; 31903, 32222 60; 01553 28; 30467 23; 01531, 30466, 32029, 32030 at 20 (units gaps); eleven not found.
- **Golden West** (gap 66): read 46235193055, 11 sent, $1.33: 33206 passes; 03947, 11440, 19676, 21357 found pages at 60; 03893, 03928, 11439 units unequal (38-50); 17960, 19439 units incomplete (18-20); 18419 refused (places none; 18418 holds the page). 55 still missing: 25 with no closed list and no page matched, 14 not found or page claimed, 16 unchanged pages (no blind force).
- **San Diego Miramar** (gap 25): read 46242834508, 4 sent, $0.40: 22273, 22281 found pages at 25; 18184, 18232 units unequal at the 16,000-character cap (45 and 18). **San Diego Mesa** (gap 17): capture 46243273174 would send 0.
- **Taft** (gap 35): read 46253466705, 10 sent, $0.64: 32456 passes; nine found pages at 20 to 60. **Merced** (gap 33): read 46256358412, 15 sent, $0.84: 40266 at 86, seven found pages at 60, the rest 10 to 50.
- **Found pages, the clean cohort:** Lemoore 3 (20341, 35112, 45651; 46234207511; bar 60), Feather River 6 (46237815341; five at 60, 20881 at 20), Cabrillo 9 (46242043578; eight at 60, 10017 at 41). West Valley's one page (45363) is refused by rule B. Allan Hancock's read 46254428490 (10 programs) was still running at sign-off.

**Lessons.**
- **A found page's `source` factor caps its bar at 60.** No found-page record reaches 80, so the worst-first triage view will show every one of them as low. Read that as the cap, not as 71 doubtful reads.
- **Rule B (`wrong_document_type`) is now the main thing keeping found pages out:** Miramar 10 of 14, Mesa 8 of 8, Allan Hancock 17 of 27, San Mateo 19 of 21, Lemoore 1, West Valley 1. Rule B stays hard; a person reads a sample of those pages before any change.
- **`sources_from` staging kept the found pages** at Miramar, Taft, Merced and Los Medanos. S752's lesson (run 46196111389 sent nothing) is narrower than written: it holds for that capture-only preview, not for `sources_from` in general. Correct the S753 section's first carried line by this one.
- **A handoff that orders a display build says whether its records are loaded.** Handoff 753 ordered only the build; the 15 records were not live, and the load came first (46234328205 and two followers, 26 rows).
- **Pin the property, not "none today."** `tests/program_named_gaps_no_list_s752_test.py` pinned zero records scored against an empty list and broke CI's `lints (5)` at the first legitimate one; it now fails any such record whose source is not its found page.
- **Order a stale reread by capture length when the night is short.** Three colleges took 3.7 hours of wall time for 14 records: each capture runs 15 to 75 minutes, one dispatch at a time.

**Decisions (the conductor's, reversible):** the wave was not held for conversion 7's label gate (it files nothing wrong and kept out 10 programs, none a found page; still NEXT before the next wave); the page finder ran only on the confirmed-clean cohort (the 14-college wave waits on the nine wrong pages being judged); the whole display build went out knowing it carries the bars to every displayed program, as #3971 and `r-no-hard-gates-confidence-bars-sam-2026-11-28` intend.

**S752's three carried lessons** are filed in the S753 section above: the `sources_from` one with the correction here; `only=` with no capture text refusing at $0 (Napa Valley 11495); rule B on San Mateo's SMCCD `.php` pages, now part of the rule B line above.

## S755 (SkyAuk, Sam's plain session, 2026-11-29): the blocked-120 pins, low-coverage binds, San Joaquin Delta

**What shipped.** #3982 filed COBIx's blocked-120 catalog check (55 pins, 48 EXACT and 7 CLOSE; 19 listed twice; 7
IGETC and CSU-GE retired at 0; 28 not in the catalog at 25). #3983: round pins bind low (`low_page_coverage`) when only
the coarse net or the 0.50 share refuses (Sam's ruling); Citrus 11242 re-pointed, 11240 pinned EXACT. #3984: a bound
page holds it from later round pins. #3986: `ncl_named` reads a null title share as none. #3987 (open at the
checkpoint): San Joaquin Delta, 19 of 19 bound, 14 extracted for $0.82, 14 inserted and 209 kept. Live complete 15,717
of 20,282.

**Lessons.**
- An EXACT title match is not a course match: Delta's pages print course codes the state lists do not hold, so a pin
  binds the page and the record still carries a gap.
- A bot's own receipt commit (`GITHUB_TOKEN`) starts no CI; merge `main` into the branch so the head has a real change.
- One college at a time, a free capture before any paid read: El Camino's capture crashed on a null title share before
  a dollar was spent, and #3986 fixed the reader first.
- A plain session and the routine split by college: the session holds the pin colleges (Delta, El Camino, Diablo
  Valley, Los Medanos, Citrus, Mission, Taft, Hartnell) until its handoff releases them.

## S756 (SkyTern, 2026-11-29): Delta's five degrees and El Camino's nine pins

- **The `sendable()` fix freed Delta's five degrees for $0.37** (#3987); 32820 and 10257 still fail by the NURSPT ruling, which is right.
- **A paid read of only the bound pins keeps the bill to the pins:** El Camino's 9 cost $0.45; the 26 other programs its capture would extract stay with the routine. Four pins failed at 0 coverage (15492, 19860, 39004, 40635).

## S757 night (the CPL Queue routine's 06:12Z run of 2026-11-30): 96 records, 39 rereads, the lookup's per-college self-test, and no merge

Handoff 757 named SkyPuffin, and Sam's Commons side session (#3998) carries that name, so this run is *S757 night* and its branches are `claude/s757n-*` (`d-night-run-is-s757-night-s757n`).

**What ran.** 101 new records (the live count at 09:20Z, 19,002 rows in all; Cypress's load inserted 6, and the `cpl_memory` row `m-collection-s757n` still says 96) and 39 replaced by reread, for $8.72 in paid reads, every worker on Fable 5.2. Per work order:
- **The page finder.** Allan Hancock's S754 read 46254428490 loaded (46369774722): bars 60 for 07179, 19901, 19902, 19903, 19915, 19925, 19926, 19930; 49 for 19906; 35 for 07172. Coastline (46365947219) and Napa Valley (46365992456) found nothing new. Chabot's capture measured 4 false matches, so its 3 found pages (20652, 37699, 42129; read 46377927773, $0.17) are filed on `claude/s757n-stale-chabot` and not loaded (`d-chabot-load-held-s757n`).
- **The title-and-award lookup** (#4000, `kb/_ncl_lookup_per_college.py`, table `kb/reference/ncl_lookup_per_college_s757.json`): COBIx's 55baa2cc matching is already on `main`; the floor stays 0.8. 78 of 83 site-route colleges are on by their own self-test (10,787 of 11,443 on their own page, 0 wrong; conversion test 3,406 right, 0 wrong). Off: Cerritos, Contra Costa, Madera, MiraCosta, Sierra. The 35 PDF-route colleges (539 programs) are not in this slice; 14 on-colleges are held. The 989 unsearched came from a stale census file; a fresh free capture, not code, opens the unsearched (816 at on-colleges by filed captures). Loaded on a live `false` of 0 (`d-lookup-loads-on-false-zero-s757n`): College of Marin 12 new (46373358199; 46068 reread 46373745988), San Jose City 7 (46373362601), Grossmont 3 (46373367100), Pasadena City 7 (46383216752), Santa Barbara City 20 (46383220088). Held for a person: Crafton Hills (false 2: 11766, 41675; about $2.50 for 25) and Orange Coast (false 1: 32235; about $1.50 for 15).
- **The stale rereads.** Lake Tahoe 19282, Palo Verde 22482, Napa Valley 36865 new; Merritt 01231, 19145, 33371 replaced; Reedley 14 new and 20 replaced (keep-better restored 32018, 41848, 43229); Oxnard 11 replaced; Coastline's 8 moved pages: keep-better restored 18002, 18215, 23050, kept 43490, reread replaced 20356, 41633, 41677, 46077; Cypress 07845 loading; Calbright sends 0. Not done: Irvine Valley (its paid dispatch was denied by the permission check and not re-sent, `d-irvine-denied-dispatch-not-relayed-s757n`), Long Beach City (capture 46365896268 still running at 08:52Z), Mission (its 2026-27 link).
- **The small pins.** Southwestern: 12 new found pages (load 46374537743); 30344 and 32693 read worse and were not reread. Cosumnes River's `set` step under a second reader: free reconcile 46366828890 gave the pattern to five records, right on 04600, 12792, 45317, wrong on 12790, 35175, and turned five passing records failing (07319, 04596, 20197, 35899, 39139); **no reread** (`d-cosumnes-set-step-not-reread-s757n`); the step needs a guard on the record's own `ge_pattern` (`claude/s757n-pins-cosumnes`, not landed). Parked tags: `PARKED` is empty and the census reads 0; a guard test sits on `claude/s757n-pins-parked` (579a3a24, no PR).

**The block.** The built-in GitHub MCP server was retired mid-run, and `merge_read_guard.py` refuses a `gh` merge. The conductor did not route around the guard (`d-merge-guard-not-routed-around-s757n`), so no tracker PR merged: #4000 (head 65d31350) and the land PR are green and unmerged. The guard needs a path that accepts a `gh api` merge after a `gh api` read of the thread, or a plain session merges them.

**Lessons.**
- **The worktree guard refuses the `until [ "$(git ls-remote ...)" ]` wait.** A timed background sleep and one plain `git ls-remote`, or `until ! git ls-remote ... | grep -q <old sha>`, passes.
- **A capture preview's `would_extract` proves neither that a found page survives `sources_from` (Napa 36865) nor that an `only=` name has text** (San Jose City 18738, Southwestern 33630, 38051). Check the source's text before the paid dispatch.
- **Where a new JSON goes decides what reads it.** One under `kb/college_reads/` is read as a page-read plan, and one under `kb/status/` must be registered with `check_generated`; #4000's table went to `kb/reference/`.
- **A changed record needs keep-better before `step=reread`.** Merritt's reread went without it (none worse, by luck); Coastline, Reedley and Oxnard ran it first.
- **A live capture's lookup field is every page read,** so its false matches run higher than the filed-pages table's (Crafton Hills, Orange Coast, Chabot).
- **One branch per college lets captures run side by side:** fifteen colleges in under three hours, against S754's three in 3.7 hours.
- **The spend meter undercounts.** `kb/_spend_meter.py` is a library with no CLI, and `kb/reference/model_spend_daily.json` reads each college's `summary.json`, which keeps only its latest run: a later free run overwrites a paid total (Delta's and El Camino's Nov 29 reads sit at $0.00).

## S763 night (SkyNoddy, the CPL Queue routine's 06:12Z run of 2026-12-02): 34 rows for $1.91, and the page finder exhausted at the clean cohort

Sam's plain session ran as S763 first (session_01Rvwe2WCbHXbJpeDPcPNY3E): it merged PR 14 (#4069, `bccccc6c`, 04:29Z; the outcomes compare runs nightly and after each load, readiness is judged per M-ID, two stale fixtures fixed) and left no handoff. The routine's firing took the queue at 06:16Z under the same number, in conductor mode as its prompt names it (Sam, 2026-11-25), with five workers and one writer per college (the split is in `docs/session_763_handoff.md`, *Night run (S763n), 2026-12-02*). 34 rows inserted (26 new program reads plus 8 older no-placement records the loads posted) and 1 replaced, for $1.91 in paid reads. The live table read 19,138 at 06:18Z and 19,172 at 07:40Z; `course_outcomes` stayed at 85,139. The land PR #4071 (`claude/s763n-land`, head `bc5dba3a`, with the regenerated program ladders, program certs and local subject recommendations) lands Ventura, Fullerton, Riverside City, Moorpark, Modesto, Cerritos and the Los Medanos named gaps. Hartnell's, Citrus's and Moreno Valley's records and receipts are not in it (the first lesson below).

| College | Lever | Paid | Result | Runs (capture, read, load) |
|---|---|---|---|---|
| Citrus | lookup | $0.33 | self-test 181/179/0/0; searched 8, found 6; 6 new; the load also posted 11244, 45031 | 46824001829, 46828239688, 46828520139 |
| Ventura | lookup | $0.16 | 161/154/0/11; 6, 2; 2 new; also 06947 | 46824005440, 46827650446, 46827957086 |
| Imperial Valley | lookup | $0 | 123/113/0/0; 7, 1; 0 new, 45036 rule B; branch not landed | 46824009196 |
| Fullerton | lookup | $0.31 | 311/297/0/1; 6, 6; 6 new; also 17369; the load skipped 18750 by a hard rule | 46824012790, 46828853894, 46829060911 |
| Riverside City | lookup | $0.03 | 143/136/0/2; 6, 1; 1 new (39008) | 46824016115, 46826951662, 46827179140 |
| Moorpark | lookup | $0.22 | 127/113/0/4; 6, 4; 4 new; also 12383, 45352 | 46827600251, 46831106381, 46831324384 |
| Moreno Valley | lookup | $0.07 | 85/81/0/0; 5, 3; 2 new, 30139 rule A | 46826907300, 46828595361, 46828803649 |
| Hartnell | stale reread | $0.45 | 43883 new (bar 20, found page); 45096 replaced (bar 99); 32375 kept as filed; 03571 not sent; 19106, 19107 untouched | 46823895446, read 46826368962, reread 46827468742, load 46827661245 |
| Modesto | census wave | $0.17 | 08017, 18763 new; also 06678 | 46824504390, 46826912796, 46829289482 |
| Cerritos | census wave | $0.17 | 32353, 32485 new; also 45259 | 46824496890, 46828866280, 46829293718 |

(Self-test columns: tested, right, false, false off its own page; then searched, found.) Lookup total $1.12, 21 new records plus 6 older ones.

Free captures that gained nothing: Shasta 18146, 18147, 18152 (rule A, no text; 46824470938); Golden West 18418, 18419 (page lost; 46824492895); Clovis 42839 (no text); Cuyamaca 10418 (the same wrong page); Los Angeles Mission 41447 (unchanged); Los Angeles Trade Technical 36231; Santa Monica 45012 (rule A; pp. 99-100 print 12 of 13 codes, a pin would gain it); Santa Rosa 37014; San Jose City 22225 (held by keep-better; the worker recommends loading it). Golden West 18418 would gain from a pin (`administration-justice-aa/`). No census-named program could be read at any wave college. Unlanded with live rows: Hartnell, Citrus, Moreno Valley (below). Unlanded capture-only branches: `claude/s763n-lookup-imperialvalley`, `-finder-saddleback`, `-wave-shasta`, `-goldenwest`, `-clovis`, `-cuyamaca`, `-lamission`, `-latradetech`, `-santamonica`, `-santarosa`.

- **A land PR's recall test caught what three per-college self-tests did not.** At head `d9fb4712` CI's lints failed: `tests/program_requirements_found_pages_s748_test.py` read rule A's heading test at 3234 of 3441 right pages (94.0%) with tonight's captures joined, under its 0.95 floor (Hartnell 37 of 70, Citrus 133 of 160, Moreno Valley 57 of 77), though each lookup self-test read false 0. The conductor kept the floor and took the three colleges out of the land (`d-three-captures-held-off-land-rule-a-floor-s763n`). Their 11 inserted rows (Hartnell 43883; Citrus 8; Moreno Valley 2) and Hartnell's replaced 45096 are live; their records and receipts stay on `claude/s763n-stale-hartnell` (`8ef017b0`), `claude/s763n-lookup-citrus` (`e5b17637`) and `claude/s763n-lookup-morenovalley` (`5af88adc`) until a person reads those headings, and `main`'s Hartnell 45096 file is older than the live row until then. #4071 stamps the test's pins again (29 colleges, 3534 tested, 3134 right; 46 colleges hold 481 found pages). The three other pin failures were ordinary restamps.
- **The page finder is exhausted at the clean cohort until a reader change.** The finder searches no-closed-list programs only, and all 75 page-not-found programs in the cohort have closed lists: 31 not in the catalog by COBIx's round, 29 whose page a sibling claims, 15 near misses. Examples: Saddleback 09831 and 19594 lose `pgrm_ctvr_ca` and `pgrm_ctvr_as` to siblings; Cabrillo 06362 Nursing's only page prints Nursing 2.0 (46464). Unfound by the Dec 1 census (page not found / no closed list): Lemoore 3/4, West Valley 3/0, Napa Valley 7/8, Coastline 2/4, Feather River 4/6, Cabrillo 8/0, Allan Hancock 23/37 (17 found pages are rule B), Saddleback 25/5. Rule B refuses Allan Hancock degree pages the lookup matched (05849 Computer Science A.A., 05863 Art A.A.). Seven colleges needed no capture: each newest filed capture (Nov 29 to 30) ran after the finder's last matching change (#3968, #3971). Saddleback's free capture 46824695902 was still running at 08:28Z; the next run reads its `capture_preview.json` (`catalog_lookup.found_programs`, `self_test.false`, `found_read.wrong`), and the repeat-window hold still applies (`f-finder-exhausted-at-clean-cohort-s763n`).
- **A fresh capture can read a college short.** Hartnell's capture found 72 pages against October's 94 (31778 Astronomy and 32981 Kinesiology AA-T read short), so 23 filed records stay unread; the branch's `capture.json` says 72 and was not rerun. New Hartnell reads lose the Cal-GETC units, and keep-better ran with an empty checked list. For a person (`f-hartnell-capture-reads-short-s763n`).
- **Of the 17 stale colleges only Mission is owed.** San Diego Mesa is not owed (S754's capture 46243273174 moved 0; 8 found pages are rule B). On record: Merritt's reread 46373837614, Oxnard's 46378974863; Calbright's capture 46369198941 sends 0. The sandbox proxy refused `missioncollege.edu` and `mission.elumenapp.com` (403), so Mission's 2026-27 link is unchecked; 47 of 108 filed pages already end `-2026fa` and COBIx's Nov 28 round calls them 2026-27, so the saved address may be current (`f-mission-saved-address-may-be-current-s763n`).
- **The lookup now finds pages for formerly not-found programs.** Fullerton 8 (44110, 46098), Citrus 5 (31430, 31431), Moorpark 5. Moorpark 39413 and 39414 both point at `/transfer-information/c-id/`, which looks wrong.
- **A load still posts older no-placement records** (`p-load-inserts-older-no-block-records-s759`). Default keep; the undo is `delete from public.program_requirement_records where college = '<college>' and checked = false and control_number in (...)`: Citrus 11244, 45031; Ventura 06947; Fullerton 17369; Moorpark 12383, 45352; Modesto 06678; Cerritos 45259.
- **Small pins.** Parked tags are clear by #4035 (`PARKED = {}`, census 0). Southwestern's scout is already corrected on `main` (`kb/harvest_scouting/scout-2026-11-28.json`). "firewall" remains only in `commons_eta_clock.js` lines 121 and 146 (UI, for a Sky PR). Canyons 37868 was done already (#3964, read 46238164377, load 46240350057). Los Medanos: `kb/program_requirements_college/los_medanos/named_gaps_s763.json` names 01531, 30466, 32029, 32030; 32029 fails coverage on the POLS/POLSC and PSYC/PSYCH spellings, eight older degrees share the 60-with-no-pattern shape, and 36 of 47 collected records flag units. Cosumnes River's `set` step is a plain session's work: `claude/s757n-pins-cosumnes` holds one stale filed reconcile and no code. `python3 kb/_program_named_gaps.py --dry-run` on `main` fails self-recall on Modesto 06671 twice and writes no plan.
- **The harness sets a worker's worktree path.** Each worker is confined to `.claude/worktrees/agent-<id>` and a brief's named worktree path is refused; a brief names the branch, and the worker checks it out where the harness put it (`p-worker-worktree-path-is-harness-set-s763n`). Artifact downloads are proxy-blocked, so "holds text" was read from each preview's `filed: true` and `would_extract`. `check_generated.sh` reads several STALE lines in this container on `main` itself (the openpyxl-bound and subject-family builders), so compare a branch's stale list against `main`'s.
- **Two docs disagree about the conductor.** The routine's prompt names conductor mode (Sam, 2026-11-25) while `docs/reference/scheduled_sessions.md` still says "No conductor (Sam, 2026-11-15)"; the run followed the prompt. `list_sessions`, `get_trigger`, `set_session_tags` and `get_session` were not among the run's tools.
- **Spend from committed accounts** (paid reads by the UTC day the run was created): Nov 29 $8.02, Nov 30 $14.14, Dec 1 $7.60, Dec 2 $1.91. `model_spend_daily.json` prints 17.23 and 4.51 for Nov 30 and Dec 1 because it dates three Dec 1 runs (Irvine Valley 46590378324, Glendale 46591171456, Long Beach City 46592079970) from a kept capture's `started`.
- **Census of 2026-12-01 22:02Z:** universe 20,282; passing 15,739; with a gap 2,450; gaps noted 2,093; no closed list 1,330; page not found 1,025.

## S787 SkyOsprey (2026-12-09): two outline loads and the receipt commit that starts no test

- **Delta (#4458) and Monterey Peninsula (#4459) loaded:** Delta read 20261209162753, run 48359604913, 1,469 live rows (ids 121563-123031); MPC read 20261209163629, run 48364207498, 2,459 live rows (1,226 SLO, 1,233 objective; ids 123032-125490), with COBIx's notes 5 and 6 on its receipt. Main merged into MPC once after Delta landed; its `.load` line stayed, and the push path filter compares before and after, so no second load ran.
- **Pitfall:** the load workflow's github-actions receipt commit starts no `test` (the runs read action_required). The session's live-SELECT push onto the receipt is the next real change `branch_policy` asks for; keep the receipt's indent=1 JSON so that diff stays small.
- Program source census shards 2 to 4 timed out on MPC's branch push (an external TimeoutError, noted on #4459). MPC hunt rows #4461 merged (recheck 2026-12-16); the label rename `newest_outline_prints_no_slos` merged as #4465.

## S788 SkyHarrier (2026-12-09 to 12-10): stale live counts, a source found but not loaded, and main red on a new worklist title

- **Live counts lag a load.** MPC and Delta showed SLOs 0 on the Commons because the live-counts block was read at 09:43Z, before their loads. A dispatched harvest-gap-census (run 48436830354, commit d6e5ac3d) put MPC at 928 and Delta at 874 SLO courses, group A. #4471 adds a `workflow_run` trigger so the census runs after every "Course outcomes load"; COBIx's follow-up: check (8) should also assert live-counts' `if` is main-only.
- **Source found is its own group.** #4472 lands COBIx's 472-record `college_collection_paths` registry in `kb/reference/`; `kb/_cor_source_found.py` builds `kb/reference/cor_source_found.json` (25 colleges whose outline source is found but not loaded). COR still needed files them under group M `source_found` (locally I `none_found` 22 to 8, M 0 to 17), and Collect hunts gets kind `outline_source_found` (19 rows, owner "COBI (load PR)"). It answers step 1 of COBIx's freshness spec on #4455; items 3 to 6 are not started. COBIx's follow-up: carry the record's own evidence string beside the note pointer.
- **A check pinned to a filing goes red when the live worklist grows.** CER procedures run a3dc2a3d added BIM, Concrete Construction and Project Management for Construction to the nosubj worklist that Sam's Dec 7 filing (#4299) does not name, and main went red. #4473 (`fixes-main`) makes the checks follow the live worklist; handover hosts no longer propose a registry link in COR still needed.
- Live 01:2xZ 2026-12-10: 20,282 Active, 15,789 complete, 118 colleges; slo_courses 46,810, program_courses 88,736.

## S793 SkyLark (2026-12-11): Chaffey's reader, Calbright's catalog, and a trial that caught what the fixture hid

- **A five-course trial on the live source catches loader-facing field bugs a fixture misses.** Chaffey's reader (#4570) passed its tests on a fixture whose catalog entry was cleaner than the live one; trial run 48716654993 read 5 courses right on SLOs (HS 15's 5 match the page, the ACES-ILO lines split out) but filed "TOP Code: ... Transfer Status" as the course title, and the loader writes `course_title` from that field. #4582 files the title the outline prints. KB note: [`methodology-a-live-trial-catches-what-a-clean-fixture-hides`](kb-notes/methodology-a-live-trial-catches-what-a-clean-fixture-hides.md).
- **Chaffey is an exception Sam made in session, not a lifted hold.** The Dec 10 reader hold (`d-outline-readers-queued-behind-cobi-s791`) stands for every other college; Chaffey's reader reads report 225 by plain GETs with 1225 as the PDF fallback, names itself in the user agent and stops on any 403.
- **Calbright (#4571):** the 2026-27 catalog's 50 program outcomes and clock hours; the noncredit IT Support Program pairs with Active 38573, not 46480 (Sam); 41215 and 42862 may be COCI-only. A signed-in hunt recheck (run 48709371888) found 5 departments and 0 courses, so Calbright stays on the Outlines list.
- **The receipt gate fails a stale branch point after a daily commit;** merging `main` into the branch fixes it, with no other change.
- **COR waves:** w2a loaded (run 48716583029); w2b dispatched (run 48720928723).

## S808 SkyAvocet (2026-12-14): the new-only rereads, live

The new-only reread (#4770) finished its first round in one day: Allan Hancock 123 of 125 rows (#4781), Cuesta 4
(#4782), City College of San Francisco 2 SLO (#4783), Long Beach City College's eight GED/HSET courses 16 of 17 rows
(#4785, #4787). **Lesson:** when a host prints a subject in its own spelling (LBCC lists HSET as GED/HSET), the route
template takes an alias and retries after a 404 (`kb/cor_route_templates.py`), rather than a per-course hand fix. Ten
LBCC courses still answer 404 and are not on the college's list; whether the college retired them is not recorded.

## S811 SkyPlover (2026-12-15): Not complete yet, in three groups

Sam (Dec 14): unblock wherever possible, on COBIx's write-up `handoffs/20261214/programs-incomplete/`.

- #4817 merged: 102 hand-read records (`hand_filed_20261214`), the title read for programs with no state course list
  (collected with a gap, `no_state_course_list_page_found`), the curriQunet reader taking *Cert of Completion* and
  *Cert of Competency* titles, the lookup taking pins, and PDF title matching (Roman numerals, `&`, award-first
  headings). Set-asides the catalog prints leave the rounds (ARC 40545 among them).
- The seven loads ran after the merge (runs 49450698296 to 49450755851). A live SELECT at 03:29Z Dec 15 reads 102 rows,
  84 public: Hancock 40 (35), Cañada 40 (33), Skyline 7 (3), American River 6 (6), Barstow 6 (5), Bakersfield 2 (1),
  Antelope Valley 1 (1). Each receipt carries its `live_check`.
- #4818 merged: the Collect card splits Not complete yet into still to pass, collected with a gap and set aside
  (2,090, 2,234 and 163 before; about 1,937, 2,383 and 158 projected after the next census). COBIx's blocker was a
  `--check` that read the committed `commons_data.json` as stale for two new fields only main's rebuild writes; the
  check now allows fields the committed file does not have yet. Two census names that resolve to one college add.
- Headline at the checkpoint: 20,282 active, 15,804 complete, 118 colleges.
- **Learned:** a `--check` against a generated file a PR may not commit must accept fields that only the post-merge
  rebuild adds, or every builder change blocks itself.

## S812 SkyDunlin (2026-12-15): curriQunet capture-only waves, and the split as projected

- **A capture-only wave prices a paid read before it is spent.** Waves s812a, s812b and s812c ran with extract=0 ($0)
  and filed their tables on their branches (`kb/program_requirements_wave/<wave>.md`, no PRs). Of 16 colleges in a and b,
  59 new entries would extract (about $5.90 at $0.10 each); Berkeley City (24), Allan Hancock (11) and Cuesta (9) hold
  three quarters of them, and seven colleges hold none. No reread is ready.
- **Count the list before trusting it:** the lane said 28 curriQunet colleges; 27 were found.
- **A projection that holds is worth recording:** the census's three groups filled exactly as S811 projected (gap 1,937,
  collected with a gap 2,383, set aside 158; universe 20,282, passing 15,804).


## S856 Sky 856 (2026-12-21): San Jose City's course codes, two fixes-main PRs and the guest road's new-only mode

- **#5231 merged after COBIx's blocker:** San Jose City's COCI Subject column prints the name first (`Accounting (ACCTG)`); the code is read from inside the parentheses only when it is upper case, so `PSYCH (Psychology)` keeps PSYCH. Over 141,738 course-list rows the rule changes 84 subjects (767 courses) at one college. After coci-offerings-sync run 50836376915, none of the college's 1,529 program-course rows carries a parenthesis. The Commons still read its SLOs 28 of 355 at 08:05Z, so the S854 hunt row stays open until a fresh count moves.
- **#5237 (fixes-main):** the fix made three renumber pairs in `kb/program_requirements_reconcile.json` moot (FMT 105, KINPE 23, KINPE 41). Each cited entry keeps a `retired` block, and `tests/program_reconcile_s740_test.py` pins the 8 standing pairs and `SJCC_RETIRED`. **Learned:** a fix at the source retires the workarounds keyed to the old spelling in the same run, or a later reconcile applies a pair whose left side no longer exists.
- **#5233 (fixes-main):** the daily build loads the outline reader since #5227, so `tests/apply_concurrency_test.py` `NAMED_WALKS` names its three tree walks; lints (5) went green.
- **#5234:** a guest-loaded college's reread row names the guest read (`STALE_CAUSE["outline_reread_guest"]`); `recheck_was` and `recheck_on` appear only when the census moves the date. A new hunt row files San Jose City's 24 courses (76 rows) whose membership-only codes were cut at 12 characters (AccountingAC).
- **#5235 (merged, high-risk, COBIx No blockers):** `--road guest --full --new-only` asks only for Active-program courses with no SLO row. Measured against the filed listings it would ask De Anza 1, Bakersfield 0, Lemoore 8, Marin 8 and Antelope Valley 4, against a live gap of 100. **Learned:** measure a new mode against the filed inputs before promising what it frees; most of this gap is courses the tenant did not list in November.
- **Bakersfield:** handoff 856 said no catalog trial was on file. One trial file exists (`kb/course_outcomes/elumen_trial_bakersfield_46305239588/read.json`, Nov 29), and it is a 4-course guest-road trial, so the 12-page catalog trial is still the open step.

## S858 and S859 Sky 859 (2026-12-21): Hartnell's hand-over, and a load that doubled De Anza

- **Hartnell:** Sam's AY 2026-27 outline PDF gave 578 courses and 1,513 SLOs, live at 20:58Z; a checksum over the live fingerprints equals the filed read's. The outlines could not be compared with Hartnell's own site from the session's network.
- **Learned: compare a hand-over's subjects with the program records' subjects before calling it the college's outlines.** The PDF calls itself the active outlines and holds none for Math, Music and 11 more subjects. The converter's receipt now lists the missing subjects.
- **Learned: a guarded move of live rows changes what a reload posts.** S781n moved 1,705 De Anza rows to the records' codes and left the filed read as printed. The load is insert-only on (college, code, url, kind, fingerprint), so any reload of that folder would insert all 1,705 again, and S858's did. The dry run said "3,572 rows filed against 3,571 live, so 1 new": equal totals hid 1,705 different keys. Compare keys, never totals, before a reload.
- **The guest road's new-only mode (#5235)** found what S856 predicted: almost nothing, since most of the gap is courses the tenants do not list.

## S865 Sky 865 (2026-12-22): keep-better on a tie, and records a test pins

- **A tie is not a reason to replace.** Keep-better replaced a filed record with a fresh read of equal score even when the filed one carried later work: a named gap, a renumber, or a run after the first read. On a tie that record now stands (`restored_later_work`, #5316).
- **A pinned record is restored byte for byte.** A test that names the college and quotes the control number pins the record; 1,183 of 20,081 filed records (6%) at 103 colleges are pinned. Keep-better restores them unchanged (`restored_pinned`) and prints the tests to run before the PR, so a reread never turns a test red on `main`.

## S880 Sky 880 (2026-12-27): the missing pieces run, eleven colleges read and loaded

- **Our own files first, then one page.** San Diego Continuing Education was next for an outline trial. Its 199 outlines were already on file from November 22, and none prints a course outcome, while the same report prints them at City, Mesa and Miramar (588, 1,026 and 615 courses). One public page, read once (run 52151792359), then gave its program outcomes by department. A whole trial would have found nothing.
- **"Holds no outcomes" was our own cut at 15 of 25 colleges.** The text handed to the model kept 2,500 characters before a program's first listed course and 1,500 after the last, or one tab of a page with two. The outcomes stood outside it, so 1,446 records came back empty from pages that print them. Two pages opened at each college showed it. The mend reads the block as the page marks it (`claude/program-outcomes-s880`).
- **A runner's log drops a very long line and everything after it.** Rio Hondo's outcomes vanished that way (run 52158277791). The page reader now prints a line past 40,000 characters in parts.
- **A course outside every active program still has its own state number.** Matching on it lifted 225 of Yuba's outlines and 600 of College of the Canyons', nearly all from 30 to 90 (#5590). Colleges loaded before it may hold rows at 30 for the same reason.
- **A file that starts a read keeps its request until someone clears it.** `kb/course_outcomes/vcccd_course_search.run` still names two full reads that are done (COBIx, #5603). Clear the lines in the pull request that files the read.

## S880, the afternoon (2026-12-27): 788 program records take their outcomes (#5621, #5626, #5627)

- **A page that serves several certificates needs a second source.** One De Anza page prints program outcomes for seven
  certificates, and its set was wrong for five of them. The college's public eLumen view gives the outcomes by control
  number, so that view decides.
- **A thin catalog is not a silent college.** Santiago Canyon's catalog prints the outcomes of one program in 254. Its
  public eLumen view answers each program with its own, and 251 records took theirs from it
  (`kb/_elumen_guest_programs.py`).
- **A set written for a department says so.** San Diego College of Continuing Education prints one list for all the programs
  of a department. Its 100 records carry `outcomes_set_by_the_department` and a lower confidence, and the pages print *Set
  by the department for all its programs.* A reader then knows the words were not written for that program alone.
- **Add-only, all or nothing.** A round stops before it writes if one of its records already holds an outcome, and it
  carries its own undo file. Both rounds read back exactly as declared, 688 records and 100.
- **The leads file holds the count.** Working notes gave Glendale 180, Merced 144 and Contra Costa 56, the records a read
  already reaches. `kb/program_outcomes_leads.json` holds 191, 174 and 57, every record with none. A plan quotes the file.

## S880, the night (2026-12-28): 1,100 more programs take their outcomes, and 142 programs with no record (#5633, #5651)

- **Read whose outcomes a page prints before taking them.** 50 records stay empty in rounds 3 and 4, each with its reason
  on the receipt. San Francisco's Biological Sciences (19037) and Economics (46360) and Reedley's Physics (32018) are three
  of them: the catalog page their record points to belongs to another program.
- **None printed is an answer, with a day to look again.** At nine colleges, 133 records have no outcomes printed for the
  program itself. They stand in `rechecks` (`kb/program_outcomes_leads.json`) for the 2027-28 catalogs, so no session asks
  the same pages again before then.
- **A program with no record is most often a program the catalog does not print.** San Francisco and Skyline had the most,
  142 between them. All 920 pages of San Francisco's 2026-2027 catalog were searched for their titles, and Skyline's whole
  program list was read. Ten print, three print under another control number, and 129 are not in the catalog. The state
  still lists those 129 as active, so reading alone cannot bring the count of programs with no record to zero.
- **Join the rows again right before each apply.** Both rounds were built hours before they ran. Each apply read the live
  rows by college and control number first and found every record still empty, 515 and then 585.

## S880, the small hours of December 29 (2026): a heading is not an outcome ([#5732](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5732), #5735)

- **A reader that takes every line of a list takes the list's own title too.** 715 lines such as *Course Outcomes*, *SLO:* and *Upon completion* labels stood as outcomes on 700 outlines at 13 colleges. The colleges' own templates print a heading inside the list, and each reader had met only some of them.
- **Read the distinct lines, not a sample.** The helper read all 992 different short lines that could be headings: 25 are, 967 stay, none was wrong. That number is small enough to read, and it made the rule exact.
- **A heading in the middle of a list says what follows it.** In 187 rows the lines after it were the course's SLOs filed as objectives: 76 repeated the SLO row and left, 41 became the SLO row the course lacked, and in 70 only the heading left, because the lines after it belong to a prerequisite.
- **The guard counts, then writes.** The file refuses whole unless exactly 673, 27 and 41 rows match by id and fingerprint, so an outline load in between stops it. The 89 related rows were read again two minutes before its pull request opened.
- **Reading three finished rows beside the live table found the next fault:** the website's own button word, *Toggle*, stood after one course's outcomes, and a count found it on about 850 outlines.

## S880, the morning of December 29 (2026): a page's own words, and two branches that file the same lists ([#5739](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5739), [#5741](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5741), [#5730](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5730), [#5731](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5731), [#5742](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5742))

- **A page's furniture reads like a short outcome.** A button (*Toggle*), the first lines of the next section and an empty field's *N/A* stood in 859 lists at 14 colleges. The rule stands beside the headings rule, so both readers and the load share it, and 42 rows that held nothing else left the table with their whole content in the undo.
- **A course's description can run on from its last outcome.** At Foothill it does in all 1,297 lists, and the page's own *Description* mark proves each cut. Look at the longest last line of each college's lists before calling a college clean.
- **Two branches that file records change the same ten files.** The second to finish was joined by hand, with 113 test files run again. The next helpers write their own files first, merge `main`, and add their lines to the shared files last.
- **A merge of `main` started reads nobody asked for.** The push carried other branches' page lists, and three runs set out to ask the colleges' sites for the same pages again until they were stopped by hand. The workflow now skips a list that `main` holds as it stands ([note](kb-notes/methodology-a-merge-of-main-fires-the-push-triggers-it-brings.md)).
- **The builder's count and the table's count can differ and both be right.** 113 records were filed and 113 rows were added, yet the builder's count rose by 106: seven College of the Desert programs had a file in the repository that had never been loaded.

## S880, December 29 (2026), before 7:30 AM PT: outcomes that were read and never shown ([#5748](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5748), [#5750](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5750), [#5756](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5756), [#5759](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5759))

- **A load of one kind held the other kind back, and nothing said so.** Four colleges' reads of November held objectives and outcomes; each load named only the objectives. 400 courses waited from November to December 29. [#5761](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5761) makes the load name what it holds back and puts it in the queue. Compare each filed read with the table once, by course, before calling a college done.
- **A page filed as printing no outcomes can print them under a requisite's list.** At College of the Siskiyous the reader stopped at the prerequisite's own outcomes. A *no outcomes* answer is tested on three pages by eye before it is believed.
- **A record with courses can hold another program's.** The check is the program title the page prints beside the state's.
- **Sister colleges share a description more often than its outcomes.** In Riverside's district the two always go together, in State Center's mostly, in San Diego's almost never (3 of 801), so the agreement is measured for each pair of colleges before one stands in for another ([note](kb-notes/methodology-measure-agreement-before-a-sister-record-stands-in.md)).

## S880, December 29 (2026), before 9:11 AM PT: answers read at the wrong address ([#5757](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5757), [#5760](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5760), [#5763](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5763), [#5771](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5771))

- **A course that a read never asked for reads the same as a course that prints nothing.** Santa Rosa's December read had left 465 active courses unasked, and Mt. San Antonio's outcomes stand at addresses its own site lists, which our guessed addresses missed for 555 courses. Compare the courses asked with the courses needed before a gap is called the college's.
- **A course code keeps its decimal point.** A key without it joins Santa Rosa's HIST 18.1 to HIST 181.
- **A load's course count and the page's measure differ, so say which one is told.** Eleven loads brought outcomes to 908 courses, and 434 of them are in active programs, which is what the coverage figure counts.
- **The readers of a page file are found by content each time.** A kept list of the Exhibits list's tests missed three, and the pull request's own run found them: two looked for the old filter buttons and one caught a label that opened on a question word. `grep -lE "<file>|<class prefix>" tests/*` gives the whole set.

## S880, December 29 (2026), before 11:53 AM PT: labels, one name, and words ([#5775](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5775), [#5779](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5779), [#5782](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5782))

- **A label at the head of an outcome can name another course.** The clean-up cuts a label only when it names the row's own course; the others keep their lines and carry `label_names_another_course` at 75.
- **Two lists feed a program's credit chips.** One names the credential, the other only MAP's own title, so one certificate stood twice; the builder now gives both the common name.
- **A rule added to `CLAUDE.md` needs four places:** the bullet, `PRESENTATION_DOCTRINE`, the test's own list and `BASE_RULES` in `kb/_doctrine_scenarios.py`, which no check runs.
- **A re-run of a failed check uses the old merge commit.** A pull request that failed on `main`'s fault takes `main` in once instead.

## S880, December 29 (2026), before 2:39 PM PT: letters a page broke, and records that show another program ([#5801](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5801), [#5803](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5803))

- **A page's broken letters are mended at the reader, not filed as they came.** The page's text was stored as UTF-8 and read back as Windows-1252, so *resident's* came as *residentâ€™s*. The rule turns only a sequence that is the bytes of one letter back into that letter; *São Paulo* and *l'Âge d'or* stay.
- **Every live row is searched for the fault before the plan is written.** The first count said 79 rows, a wider search 83.
- **Two live checks find a record that shows another program's page.** The page heading a record holds shares no word with the program's title, once the generic words are out; or its courses share almost none with the state's own list. Of 18,826 records 118 failed the first and 34 the second, and 59 look wrong when read. The second alone would mislead: most of the 34 are renumbered or new courses.
- **A missing course list is easier to see than a wrong one.** The earlier rounds looked for records with no course; Lemoore's *Information Technology Specialist* had seven, of *Networking Fundamentals*.

## S880, December 29 (2026), before 5:17 PM PT: a refresh that stopped the database

- **The display step rewrote every row to stamp a new build mark.** 20,433 rows of about 60 KB each, written by eight workers beside three loads, a recount and a site build, on Supabase's smallest size. The database answered nothing from 3:26 to 4:24 PM PT. Sam: *"no need to overwrite all with same data"*. The mend compares each row's facts, without its build mark, and writes the ones that differ ([note](kb-notes/methodology-a-refresh-writes-only-what-changed.md)).
- **A canceled run can still leave its mark on `main`.** Its 40,890-line record was committed because the bucket refused it, and the receipt gate then turned every open pull request red.
- **A record's own heading finds a neighbor's page.** A heading that is the exact title of another program on the state's list names 65 more records, 28 of them older transfer degrees whose page now prints the newer version.

## S880, December 29 (2026), before 8:41 PM PT: the refresh proven, and what small runs do to a long one

- **The refresh that writes only what changed holds at full size.** 20,511 rows: 20,253 fingerprints filled 50 at a time, 185 rows written, 20,310 left alone, no error, and one active session at each look.
- **Many small runs starve a longer job's push.** 25 rereads in a row each committed a receipt, and the 26-minute *Commons data on main* lost its push five times. The next run was green. Small loads go in one stretch, then a pause.
- **A test that reads the first college of a list changes its subject when the data moves.** *bases 5* read Allan Hancock on the day its last program passed, and `main` turned red. It reads one college of each kind now (#5833).
- **Three checks find a record that shows another program:** the page's heading is the program's name, the courses stand under it, and the state's course list shares most of them. 59 records failed; 65 more carry a heading that is another program's exact title.

## S880, December 29 and 30 (2026), before 11:57 PM PT: figures that could not be true, and a count paid on every page

- **A figure above its own total is a reader's or a printer's fault, and one query finds all of them.** 11 of 20,553 programs showed more credit than they hold. Ten were lists read as wholly required; one (Los Angeles Trade-Technical 21842) was right, its evening option adds to a unit more than the total the catalog states. The figure stops at the total now, and the page says what the lists add to (#5839).
- **A noncredit course carries no units,** so a noncredit program with a total in units is a question about the page. 15 of 23 were hours (#5842); the page decides the other eight.
- **Emptying a record can move a count somewhere else.** Two course codes stood at Saddleback only through an emptied record, and a pinned count fell from 1,306 to 1,304. After emptying records, run every test that reads them.
- **A college's own table can name programs the state's list does not hold.** Ten numbers in Los Angeles Trade-Technical's table are on no state row, so they are no missing records.
- **Three joins in one night is the price of one built file.** Every record round rebuilds `cpl_pathways_roep_data.js`, so each merge puts the next in conflict. Send a cleared round through before the next one that builds the file, and tell each helper when `main` moved.

## S880, December 30 (2026), midnight to 3:52 AM PT: a course list older than the programs that name it

- **A program with no credit to adopt can be a gap in our course list.** MiraCosta's nine child development programs showed none on 16 to 19 courses each, while 443 of 517 such programs statewide showed some. Its 14 courses stand on no list of ours. Counted statewide, active programs name 1,540 courses our list lacks. It is a MAP export of May 21 and the programs' lists are of July 16, but 931 of the 1,540 stood in the state's Fall 2025 file, so the export itself leaves courses out.
- **A first count of the same gap said 3,557.** It compared with our cards, where 1,604 courses of our own list never stood, and it kept leading zeros, so AMT 066 was not AMT 66. The second look came from opening five of the rows.
- **One catalog page can print several programs, and a program's own heading says which is its.** Three programs waited outside because the loader read their page as another award's; it reads the heading and the tab now (#5854).
- **A right record can show a confidence of 9.** The machine caps a record that places none of the state's list, and the state's list is sometimes the older one. 22 such records hold courses. They want a reader, not a new rule.
- **The page file is one build behind after each nightly site build.** Its mark carries the night's exhibits, so the display step refuses until the file is built again (#5850). Before a records pull request is marked ready, see that it holds the newest nightly build.
- **A name can stand for two awards.** Two tabs of one catalog carried one title, one for the degree and one for the certificate.

## S880, December 30 (2026), 4 to 8 AM PT: a change is counted in what it takes, too

- **507 courses would have cost 148 programs a chip.** Added to the course list, each finds its common card by its own control number. The rule for a printed common course number ([#5861](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5861)) brought the card's C-ID along only on its last step, for a course no list holds. So a course that joined the list lost the credit filed under the C-ID. A count of the gain alone read *110 programs*. Building all 20,686 programs with and without the courses, and comparing each one, showed the 148. The rule now brings the C-ID whichever way the card is found ([#5870](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5870)), and the same 507 give 115 programs a chip and take none.
- **A C-ID counts only among the courses that hold one.** The rule first asked for more than half of all the courses on the card, so a card whose members mostly leave the C-ID blank lost it, and 175 pages with it. A blank says nothing either way.
- **A page that prints none of the state's list often means renumbered courses.** Of 22 records with a confidence of 9 or 10, 17 print the state's courses under other codes: most were renumbered, and at San José the state's export cuts the code itself. Titles and control numbers show it, and a verdict file says so for each ([#5868](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5868)).
- **One catalog page can carry several programs,** so an exact title in a page's heading says whose page it is. 123 records share a page with the program the heading names.
- **A page file and its records move together.** The display step refuses when the page file is one build behind the records, so each merge of records needs a rebuilt page file before the step runs, and the step runs before the next merge of records. On December 30 a round merged between the two, and the step stopped with nothing written, as it should.
- **ENGL C1000E is not ENGL C1000.** An automatic merge of June 12 had folded the support version into the plain one, inside a batch Sam approved that night. Two official course numbers never fold together, and the merge list keeps such a pair for a person.
