---
title: "Program requirements harvest lessons — archive 10 (S747 onward)"
created: 2026-11-29
updated: 2027-01-01
tags: [lessons, archive, program-requirements, catalog-harvest]
kb-status: internal
obsidian-folder: cpl-project-tracker/lessons
related:
  - docs/program_requirements_harvest_lessons.md
  - docs/program_requirements_harvest_lessons_archive_9.md
---

# Program requirements harvest — Decisions & Lessons, archive 10

Moved verbatim from `docs/program_requirements_harvest_lessons.md` at the S753 compaction (2026-11-29).

## S747 (SkyShearwater, 2026-11-28): the 32 records at older display builds; the COCI descriptions cleaned at build

**The 32 older-build records.** `program_requirement_records` holds 32 rows at display builds other than
`229a759101f7` (De Anza 15 and LACC 1 at `0874a3a15f22`, Glendale 15 at `bef8ef819af7`, Mt. San Antonio 1 at
`4c57fd250cce`). No current capture files them: the 2026-27 re-captures list De Anza's 15 as `would_extract` (found,
not extracted) and the other 17 as `not_found` near misses (Glendale Mass Communications A.S.: the page named 3 of 21
listed courses). The display build reads only filed records, so these keep their last build. They stay as read, with
their catalog year; extraction and recall are the routine's collection. `f-older-display-builds-are-unrefiled-reads-s747`.

**The COCI descriptions (#3942, #3943).** `clean_desc` in `kb/_build_coci_lookup.py` decodes Excel's `_xHHHH_`
escapes (78,796 `_x000D_`) and repairs cp1252 mojibake with the one repair module, `kb/_text_repair.py`: `fix_moji`
first, then `fix_moji_runs` (new in #3943), which repairs run by run to a fixed point for the 54 descriptions that mix
correct characters with mojibake, where the whole-string round trip fails. #3942 first shipped its own copy; the
checkpoint found the September KB note and #3943 moved the repair into the shared module, the shards byte-identical. Two shapes the repair cannot reach are handled by name: a bare `Â` left
where the extract dropped a no-break space's second byte (147), and a right quote whose ™ was spelled out (`â€TM`).
26,533 of 130,478 descriptions changed; the main data file and course keys are byte-identical. Guard
`tests/coci_desc_clean_test.py` (lints shard 3).

**Lessons.**
- Count the markers after a repair, not only before: one pass raised `â€` from 1,959 to 7,653 by peeling one layer off
  double-encoded text.
- Search `docs/kb-notes/` for the problem's words before writing a repair: `mojibake` named the September note and its
  module, which this run reimplemented and then had to fold back in.
- Read a C1 control character back as its own byte: cp1252 leaves 0x81, 0x8D, 0x8F, 0x90 and 0x9D undefined, and a
  closing curly quote ends in 0x9D.

## S748 (SkyStilt, the CPL Queue routine's 06:12Z collection run of 2026-11-28): 41 records, the staging fix, general education steps at Lassen and Alameda, the found-pages lever, a refused kind

A conductor run for collection only under Sam's routine prompt of 2026-11-17 and COBIx's brief on #3358, served by Fable
5.2, as the routine's form names. One writer (no `list_sessions`, `get_trigger` or `get_session` here). Handoff 749 holds
the declaration, the college split, every split change with its time and every reader's verdict. Sam spoke no word in
this session. The census at the start (46089216929 on `main`, 00:44Z): 15,680 of 20,282 active programs pass, 3,927 have
no passing record, 675 are collected with a named gap. No display build ran: S746's build `229a759101f7` (01:29Z) was
current when the run started (`d-no-display-build-at-start-s748`). The closing census: handoff 749.

**Merged.** #3945 (`cd464091`, 10:48Z), the land: 33 records' code and receipts, Coastline's staging fix, the reconcile
steps, the plan modules. Mt. San Antonio's eight ride a second land; its number is in handoff 749.

**What ran.** 41 records collected and live, no outline rows, paid reads about $0.34 on their receipts (Coastline
$0.06, San Bernardino Valley $0.09, San Jose City $0.06, Orange Coast $0.13; College of the Canyons' read failed).
- By guarded plans, 24. Named gaps, 21: s748a Butte 14583 (`noted_section_cut_off`) and Santa Barbara City 43553
  (`total_differs`); s748k1 College of the Canyons 38686, 44273 and 45610 (`no_hours_read`); s748r1 El Camino 19857
  (`total_differs`: 27 under "Required Core: 30 units", then 6, under "Total Units: 36"); s748b Orange Coast 03993
  (`figure_within_variable_units`) and East Los Angeles 41231 (`total_differs`); s748g1 Allan Hancock 7 and Mt. San
  Antonio 2; s748r2 Sierra 33639, 33646, 36718 and 39209. Coverage read true, 3: s748c Orange Coast 43100 and Fullerton
  18749 and 36863, under the reading `state_course_not_on_page`.
- By rereads and loads, 17, each with its arithmetic equal: Cuyamaca 18637 (reread at 46017556328); San Bernardino
  Valley 04894 (two reconcile steps of existing kinds, reread at 46118801512) and 31858 (paid read 46121983588, 28 of 28
  placed); Coastline 43057 (paid read 46119872022, 9 of 9 placed); Orange Coast 08626 and 08663 (paid read
  46122364368); Lassen 18752 and 18756 (46122727267); College of Alameda 32765 (46122729926); Mt. San Antonio 02990,
  08045, 16544, 30762, 36697, 39709, 39710 and 44689 (reconcile 46124747415: unequal on record and live row while
  today's scorer passes them; keep-better kept exactly the eight and restored 323).

**New code** (each passed its reader; verdicts in handoff 749's log): the staging fix (a bound pin's page stages as
read; recall over 231 held answers: 230 right and 1 wrong before, 231 and 0 after; over 22,335 filed sources it changes
one staging, 43057's); San Bernardino Valley's two reconcile steps of existing kinds for 04894 (recall over 221 records: 1 fail
to pass, 0 pass to fail); Lassen's `set` step for `ge_units` 34 (the catalog's printed figure, PDF page 72) with the
guard `only_cal_getc` (0 differences over 37,940 reconciles at 118 colleges); College of Alameda's pattern reading
"Elective Courses" beside "Elective Units"; the reading `state_course_not_on_page` (used in s748c alone; 2,658 of 16,913
passing records already pass with a listed course unplaced); `on_live_run()` in `kb/_program_piles_s727_canyons.py`
(Canyons 43388 alone); plan modules `kb/_program_piles_s748*.py`.

**Refused or left out.**
- `list_minimum_units` (a new reconcile kind for East Los Angeles 31017): NO GO from its Fable reader, accepted with no
  second round. The pass came from a ceiling the catalog does not print (the page's Subtotal 20-27 gives the degree
  54-61 around the printed 60), and the step's exactly-3 passed only because its trial-score gate picked the reading the
  scorer likes. Removed (`16f341f6`); 31017 stays held (`d-list-minimum-units-refused-s748`).
- The census reading college-named gap files (`50bedbf7`: 3,927 becomes 3,849): FIX THEN LAND, left out. None of its 78
  has a live row or `checks.gaps`: 68 place none of their listed courses, 2 are extraction errors, 8 have no record, and
  the Commons would read "Passing now" 16,355 as 16,433 (`d-census-change-left-out-s748`).
- The found-pages change (`claude/s748-readers-found`, `e77ff6a8`; S652's slice B, never built): the capture's lookup
  finds the own page of a program with no closed list and nothing files it as the source; 194 programs at 14 colleges,
  $19.40 on the estimator. GO WITH, the paid probe held: the extract function answers 400 on an empty closed list, and a
  record scored against zero listed courses passes on arithmetic alone (966 of 974 live-passing records rescored against
  an empty list still pass). The free Skyline capture ran so the next run has its sources
  (`d-found-pages-probe-held-s748`, `o-found-pages-194-programs-s748`).
- Cosumnes River's `set` step (`6a4fe94a`): parked, since a test pins the college free of a `ge_units` set step.
- Sierra 21525: a tie on every step and neither record passes; a reread would rewrite twelve live records for no gain
  (`d-sierra-21525-not-reread-s748`). College of the Canyons 37868: its paid read 46121986278 failed and is not rerun
  unexplained (`d-canyons-37868-not-rerun-s748`). San Jose City 22225: 2 of 3 placed, held for a person.

**Lessons.**
- `p-recall-oracle-restates-rule-s748`: twice in one night a recall's oracle restated the rule under test (the staging
  fix's test 4c; the found-pages recall, whose "wrong 0" was structural, the honest figure 1 wrong in 1,969 found), and
  twice a plan's test stayed green with a guard removed (s748k1, part of s748b). Every brief now asks for an oracle
  independent of the rule and a test that turns red on each guard's removal.
- `f-yield-from-census-gaps-s748`: the brief's named lists were largely collected already (Santa Ana, Copper Mountain,
  Ventura and Norco in S741; Los Angeles Pierce and Grossmont as college-named gaps). The yield came from ranking the
  census's gap by college: Sierra 99, Skyline 93, Allan Hancock 87, Mt. San Antonio 83, mostly no closed list or page
  not found.
- `p-worker-handback-repeats-s748`: a worker that leaves background jobs running hands back again as each ends; a
  reader's brief says to report once, after its jobs end.
- `f-harness-pins-worker-to-worktree-s748`: the harness pins a worker to its own worktree and refuses a git command it
  cannot verify stays inside it, so a worker's commands are plain and separate, run from its worktree.
- `d-hancock-s681-entry-is-lane-assignment-s748`: `kb/collection_lane.py`'s S681 entry for Allan Hancock is a lane
  assignment no session lifted, not a person's hold; s748g1 applied on that reading.
- A recall and a capture can differ: Lassen's recall moved five to passing and its capture passed two (18752, 18756);
  keep-better kept the two and restored the rest.

**Readers' MAJORs and MINORs** (for the follow-up): the staging fix's test 4c restates the rule, so its docstring should
say "one case, regression pin"; a refused program's pinned PDF page would now stage (none today; City College of San
Francisco 31602, 36964 and 42318 the nearest); s748k1's test (fixed to fail on four mutations at `keys` stop 4) and
s748b's unfinished mutation check; 45610 may fit `section_cut_off` better; the S740 test's edit should tie to
`total_differs_list()`; 04894's two page reads' printed output is not committed; Allan Hancock 19928's gap may come from
the reading; 33639's words ask a reviewer to confirm the degree total of 60; the found-pages opt-in is a hand-edited
name set (Glendale: 8 of 165 right); San Bernardino Valley 22830's page holds two other certificates.

**For a person:** San Jose City 22225; Allan Hancock 19928; Sierra 33639; Reedley 20762 (filed passing from 30465's
page); East Los Angeles 31017; Sierra 21525.

## Moved at the S757 night checkpoint (2026-11-30)

Moved verbatim from `docs/program_requirements_harvest_lessons.md`.

## Moved from the lane (S740 checkpoint, 2026-11-26)

Verbatim from `docs/reference/lanes/program-requirements-harvest.md`, as the lane stood before the S740 checkpoint (relative links re-pointed to this folder); the lane keeps the current text.

**Display build `3a699eddc8c9` is live, confirmed by its closing count** (S739, #3880 `075d1ee8`; 18,727 records; the gate at Glendale 45768078451, 242 rows, then the whole build): 18,727 rows at the build, the same 32 at older builds and none without a display. The confirming read pages by key, never by offset (**DECIDED** `d-display-keyset-confirm-s687`). The census after it, run 45771011713 on `main` (06:55Z): 15,578 of 20,282 active programs pass, 4,175 have no passing record; the closing census: handoff 740.
**Headline:** the run log, `kb/status/program-requirements.json`; Sam's rulings of 2026-11-13 stand (`sam-headline-counts-own-list-2026-11-13`): the paragraph as it stood, lessons, *Moved from the lane (S681 checkpoint)*.

**S739's posts** (`m-collection-s739`; #3880 `075d1ee8`, #3881 `48966ffa`, #3882 `1caef64a`, #3883 `2e4ccabb` merged; land 4 carries `piles2`, `waveA` and `waveB`): 99 records collected for about $1.23 of paid reads, 22 live by reads and loads (the lever's 3, the pooled reading's 5, `waveA`'s 8, `waveB`'s 6) and 77 by guarded plans (14 passing on a rescore by a rename, 63 named gaps: s739l 2, s739a 5, s739b 12, s739c 13, s739d 3, s739e 6, s739f 2, s739g 1, s739h 2, s739i 11, s739j 4 less 41373 rolled back, s739k 5, s739m 5, s739n 7), plus 30 named gaps for programs with no record. The shared `kb/_program_piles_s739.py` carries an own-page guard on the record's own heading (a same-title sister only where the awards differ and the heading names this record's) and a rename rescore (S721 Porterville's form); `LiveRuns` reads live runs for a college with no earlier module. Four new named-gap labels sit in `waveA`'s inert files (`f-four-new-named-gap-labels-s739`). No outline rows. Each college's count and run id: lessons, *S739*.

**Decisions of S739** (the conductor's, each reversible; rows in `cpl_memory`, one line each in handoff 740): **DECIDED** `d-free-page-read-workflow-in-lift-s739`; **DECIDED** `d-land-applied-piles-apart-s739`; **DECIDED** `d-within-range-sums-hold-for-units-kind-s739`; **DECIDED** `d-one-land-for-piles2-and-waves-s739`. S731's, S727's, S721's, S720's, S714's and S713's decisions stand: lessons, *Moved from the lane (S739 checkpoint)*, *(S731 checkpoint)*, *(S727 checkpoint)*, *(S721 checkpoint)* and *(S720 checkpoint)*, and lessons archive 9, *(S714 checkpoint)*.

**NEXT, in order** (Sam's work order of Nov 20 ranks collection by the M-ID cards each fix unblocks, `r-collect-for-mids-work-order-sam-2026-11-20`: outline fills first, program records second, **DECIDED** `d-mid-ranking-orders-lane-1-s690`; every block is listed until the Commons shows it, `r-a-block-is-a-block-sam-2026-11-21`): (0) Standing, each with its slug: lessons, *Moved from the lane (S739 checkpoint)*, NEXT (0), and [`conductor_mode`](conductor_mode.md). The ones that bite first: never force a re-extraction blind (`d-rccd-pilot-no-blind-force-s671`) and never rerun a read or a load whose result is unexplained (`d-west-valley-no-blind-rerun-s727`); read a PR's whole thread before its merge or any apply of a file it carries (`p-apply-before-thread-read-s685`); a records change reruns both Commons builders (`p-check-generated-misses-commons-data-s697`); the conductor alone writes `.apply`, after an APPLY verdict and a clean pre-read (`d-conductor-owns-applies-s720`); a worker's push counts once `git ls-remote` shows its head (`p-worker-push-proved-by-ls-remote-s731`); a scorer change gets an Opus reader and a statewide self-recall that counts what the rule joins (`p-pooled-change-opus-reader-recall-s731`); the rest of S731's and the older ones, in the moved text. S739's: fetch `main` by name before any worker starts, since the shared clone's `origin/main` can be days stale (`p-shared-clone-origin-main-stale-s739`); a new CI test step with the docs-only skip needs its line in `tests/lints_docs_only_skip.json` (`p-new-ci-step-docs-only-skip-needs-list-s739`); an older plan's test that pins posted runs takes `skip=` for the later plans that post on top (`p-older-pile-tests-pin-runs-later-plans-move-s739`); applied plans land apart from the working branch (`d-land-applied-piles-apart-s739`). (1) **Outline readers** (step 11, [`scheduled_sessions`](scheduled_sessions.md)), by the M-ID cards each improves (`f-outline-ranking-s691`): the queue is empty until a census, a harvest capture or a verdict row changes; De Anza, Palo Verde, College of Marin and Antelope Valley each wait on a reader; the standing test in `course-outcomes-load.yml`, the staff-names question and the 12 still-taught hand-ins: lessons, *Moved from the lane (S727 checkpoint)*, NEXT (1). **For a person:** delete the 30-day artifact `course-outcomes-45026998155-part1`, whose shape-trial pages print an Originator's name (`p-lan-not-outcomes-only-filed-names-s703`). **Golden West's 476 header rows** (`f-golden-west-476-header-rows-s690`; plan on `claude/s690-goldenwest-header` 0995d8b5) wait on a plain session's review. (2) **The display build** carrying S739's records, once no apply is in flight, gate college Glendale, then `harvest-gap-census.yml` on `main`. (3) **Lane 1** (free page reads first; a paid read with `only=`, at most $5 a college on the estimate): the units within-range kind, a twin of `hours_within_printed_range` with a self-recall, for Gavilan 08460, 19378, 38787 and 41394, Orange Coast 41373, Shasta 32162 and College of the Canyons 36793 (`d-within-range-sums-hold-for-units-kind-s739`); reader and scorer changes, each with a second reader: El Camino 19861, 19866, 38948 and 43993 (the Acalog road never reads `site_pages`), Cuyamaca 18634 to 18636 (the capture window opens below the page title) and 18637 (`page_is_own` compares "Science" with "Sciences"), Modesto 35127 (two learner paths, no kind), Cosumnes River 33542 (`OPTION_PART` misses "OPTION II"), Coastline 43057 (the title rule binds legacy 33014), Reedley 30465 (rule A), Los Angeles Pierce 19181 (number runs), Grossmont 21402, Cuesta 43053 and 41744 (paired halves as alternatives); Copper Mountain 41085 (the registry names a 404; the reissued catalog is `https://www.cmccd.edu/wp-content/uploads/2026/11/Final-26-27-Catalog-11.18.26r1.pdf`); long fresh captures for San Diego City 22367 (91 minutes) and Santa Ana 12242 (two hours). Held as before: West Valley 35588 (its extraction overran the model's output limit even in two parts); Southwestern 32693 and 36634 and Pasadena City 31599 (rule A refuses each page's heading: a reader change and a second reader); the eLumen follow-up's rest (Antelope Valley 16468 keeps its sister-page record; 02139 and 20148 read unequal, collected with no gap; Mission College's 8 binds move at its next capture, `f-mission-binds-move-s727`); Porterville 06773 keeps s721c's gap, and no Porterville reconcile runs before (6)'s guard. Then a fresh census's wave, read against the programs it relists (`f-census-ignores-college-named-gaps-s727`). College of the Desert's 23 stay behind robots.txt and its 8 keep their gap (`f-desert-prior-catalog-behind-robots-s689`). (4) **Saddleback's `repeat` steps** are live and passing (land 3, S731); before Saddleback's next read, put `units:?\s*2(?:\.0+)?\s*` before the code, drop the second step and rerun the recall (`f-saddleback-repeat-window-s731`). (5) **Lane 2, cheap piles** (each hold by key, with its reason, in its plan's receipt): rereads for American River 39731 and 39732, Shasta 18625, Santa Barbara City 30746 and 43553, Los Angeles Trade-Technical 45285 and 31280, Long Beach City 37213, Santa Monica 03281, Los Angeles City 32832, Gavilan 45357 and Ventura 06948, 08253, 35654, 37415, 44994 and 44995; an alias and a free reconcile for Shasta 18655 and Los Angeles Trade-Technical 31089 and 41150; a reload for Cerritos 44984; Glendale 44488 stays held (its invented check fails; the college's call). Next: Cabrillo's 13, then S720's rest (Fullerton 7, City College of San Francisco 9, Santa Monica 3, College of the Sequoias 2, East Los Angeles 6, Glendale 1, Contra Costa 6, El Camino 8) and S721's (Porterville 4, Butte 3, Orange Coast's 14, and 08626, which sits on the wrong page, `f-occ-08626-wrong-page-s727`), then a fresh census's piles. Santa Barbara City 05934 keeps its hold (`d-sbcc-05934-keeps-hold-s727`). Los Medanos stays parked. (6) **The night's one follow-up** (after the waves): first, before any Porterville reconcile, keep the filed arithmetic for a `GAP_HELD` record (`kb/_program_requirements_college.py`, about line 7884), with a test that 06773 still fails (`f-porterville-06773-flips-on-reconcile-s731`); then S731's four: "LIST A" then "LIST B CONTINUED" still joins (`f-continued-heading-list-b-joins-s731`), the waiver shape misses six (`f-waiver-shape-misses-six-s731`), a read whose price step holds a partial capture fails or says so (`f-green-read-files-only-preview-s731`), and the pile guards' cast-error abort with `js-tests.yml`'s Long Beach City comment (`f-follow-up-minors-s731`); El Camino 02487's stale pass by its committed `was` step (`f-elcamino-02487-stale-pass-s739`); Shasta 30580 beside 43618 (`f-shasta-30580-shares-43618-list-s739`); the four new named-gap labels `catalog_list_differs`, `certificate_names_the_major`, `list_printed_as_number_run` and `catalog_renumbered`, each with a census match and a recall test (`f-four-new-named-gap-labels-s739`); confirm the heading-apart fix and its Palomar-shaped guard landed (`f-heading-apart-both-awards-s739`). Then the older items, each with its slug (S713's list, SDCCE's 6 SLO-label rows first; COBIx's `f-cobix-minors-s713` and `f-cobix-minors-s714`; Cerritos 35166's pin; the free rules; S721's minors; S727's three): lessons, *Moved from the lane (S731 checkpoint)*, NEXT (6). (7) **Older levers and holds** (City College of San Francisco's 20 unnamed and its Cal-GETC dry run, a plain session's; MiraCosta 36144 and 36171, a wider text window; Fullerton's 15 off their own page; Sacramento City 07334; Cosumnes River 35364; Las Positas 01037, 09227; Antelope Valley 39295; Santa Rosa Junior 06566, 32298; Glendale 38973 to Copper Mountain): each with its slug, lessons, *Moved from the lane (S727 checkpoint)*, NEXT (3), (6) and (7). (8) **The printed-course files** (`m-printed-catalog-courses-s690`, **DECIDED** `d-course-rows-gzipped-s690`): 17,341 printed courses at 16 colleges; no committed pipeline yet fills an M-ID card's missing description from them (lessons archive 8, *Moved from the lane (S703 checkpoint)*). (9) to (16), the older queue, from Lassen's structured fields ([`reference/roep_display_structured_fields_design`](roep_display_structured_fields_design.md)) to #3465's `spent_usd`: lessons, *Moved from the lane (S720 checkpoint)*. **For a person:** the artifact above (S703); the records s727f held, each reason in its receipt: Santa Monica 03281, Glendale 44488, Clovis 36326 and 39539, East Los Angeles 33013, Los Angeles City 32832, Cerritos 44984 (a reload); and Los Angeles Mission 44849 (no live row). Older lists: lessons, S653, S666, *Moved from the lane (S684 checkpoint)* to *(S731 checkpoint)*.

## S740 (SkySkimmer, the CPL Queue routine's 13:12Z collection run of 2026-11-26): 82 records, the display build, the units kind, three colleges' reads, two colleges' reconciles, lane 2's piles

The routine's 13:12Z firing, a conductor run for collection only under Sam's routine prompt of 2026-11-17 and COBIx's
brief on #3358, served by Opus 5.5 (the routine's form names Fable 5.2). One writer (no `list_sessions` or `get_trigger`
here; the open PRs and `main` showed dependabot's #3383 alone). Handoff 741 holds the declaration, the college split,
every split change with its time and every reader's verdict. Sam spoke no word in this session. Census on `main` after the
display build (45833723371, 14:03Z): of 20,282 active programs, 15,610 pass, 4,082 have no passing record, 590 are
collected with a named gap. 79 records were collected by 16:30Z; the closing census and count: handoff 741.

**Merged.** #3886 (`0017cd97`, 13:54Z), the display build `9e28519af71f` (18,743 rows; the gate at Glendale 45829454750,
then the whole build 45830104263). The land `claude/s740-land` (#3892, `7f00b827`) carries `reads`,
`reconcile`, `piles`, the Cerritos branch and the Copper Mountain read branch as one PR.

**What ran.**
- **`reads`** (Fable 5.2): Copper Mountain 41085, 43132 and 18519 passing (the reissued catalog's PDF, 184 pages; reads
  45836803063, 45842624535 and 45855512160 with its reread 45855997214; about $0.91 in all); fourteen `course_renumbers`
  pairs (BI to BIOL, PE to KINE), each cited by the reissue's "Formerly known as" sentence; registry plan s740r1 (the
  catalog address moved to the reissue, the old one answering 404); Santa Ana's first reconcile entry (one `pool_lists`
  step for the Liberal Arts emphases) restamped 66 rows with 18581, 18582, 19268 and 31980 now passing and 0 pass to
  fail (reconcile 45841675928; the long read 45842667274 of 12242 was in flight at 16:30Z); plan s740r2 (Santa Ana, 7
  named gaps), s740r3 (Copper Mountain 42178) and s740r4 (Registered Nursing 16657, `prerequisites_counted`).
- **`reconcile`** (Fable 5.2): cited `course_renumbers` and one San Jose City `course_units` step in
  `kb/program_requirements_reconcile.json`; free reconciles at Solano (45840125172), San Jose City (45840981324) and San
  Bernardino Valley (45844530701); 19 records pass by reconcile and reread (Solano 6, San Jose City 11, San Bernardino
  Valley 2); 18 named gaps (s740c1 Norco 2 `lists_not_closed`, s740c2 Solano 3, s740c3 San Bernardino Valley 6, s740c4 San
  Jose City 4, s740c5 San Jose City 2, s740c6 Solano 42041). Keep-better (`3b22ef61`) restored Solano 20973, 36420, 42205
  and San Bernardino Valley 38013, 38014, 39191, 40280, 17829 from `main` before the rereads.
- **`piles`** (Fable 5.2): the kind `units_within_printed_range` (50) in `kb/_program_named_gaps.py`; s740a Gavilan 4,
  s740b Orange Coast 41373, s740c College of the Canyons 36793 (all within-range), s740d Cabrillo 7, s740e El Camino 4,
  s740f Santa Monica 1, s740g Contra Costa 2, s740h Butte 1, s740i Shasta 18655, s740j Los Angeles Trade-Technical 31089
  (23 named gaps in all); free reconciles for Shasta 18655 and Los Angeles Trade-Technical 41150 and 31089 (41150 passes
  on the catalog line "DIGLMD 100 Introduction to Digital Media 3"); Cerritos 44984 and 20504 reloaded by the conductor
  (reread 45837760519, receipt `1a0bd569`), both passing. Step 6 (discontinued flags, units rules, retired courses) filed
  nothing over lane 2's colleges.
- **Readers** (Sonnet, seven): every plan had an APPLY or GO before the conductor's clean md5 pre-read and apply
  (migrate 45839224932, 45839553639, 45839834306, 45847730410, 45848030080, 45849528191, 45849791694, 45850056682,
  45851366093, 45853194962, 45853610378, 45854815868, 45855074670, 45855882400, 45857815541, 45858064730); `.apply` was
  restored on each branch after each.

**Decisions (the conductor's, each reversible).**
- `d-waived-course-counted-at-range-top-s740`: San Bernardino Valley 22771 and 22776 sum at the top of their printed
  ranges (24 in 20-24, 44 in 40-44), and `waived_course_counted` stands for both, since the gap names the record's own
  reading fault (it counted the 0-4 unit course the page lets a student waive, so its low end misses the printed one),
  which S739's within-range rule (a record with nothing wrong) does not cover.
- `d-copper-mountain-registry-moves-to-reissue-s740`: plan s740r1 moved Copper Mountain's registry row (Sam's Sheet 88
  correction, applied by S405) to the same 2026-2027 catalog's reissue; one row, guarded, the history trigger and the
  receipt hold the before-row; new source evidence reopens a person's save (`CLAUDE.md`, *Person-settled wins*).

**Patterns and pitfalls.**
- **`f-units-within-range-by-key-only-s740`:** the self-recall of a units rule fails: on 28 held answers the figures
  alone were right on 6 and wrong on 22, so no matcher files the kind; it files only by reviewed key lists (12,141
  passing records and 48,486 held readings: 0 wrong past the listed keys). MINORs: the S739 Gavilan and Orange Coast
  tests now accept "none or this kind"; 38787's core prints 42-48 over courses summing to 47, carried as a note.
- **`p-reread-posts-raw-reconcile-keep-better-first-s740`:** a reread posts the raw reconcile, so Solano lost three
  overall passes on ligature text until `kb/_program_reread_keep_better.py` ran against a live read of the two colleges'
  checked rows. Run keep-better first, from a live read, every time.
- **`p-staged-read-predating-page-counts-held-by-price-step-s740`:** a staged read whose capture predates page counts
  ends green and extracts nothing (the price step holds it, no charge), so a long capture is needed (run 45836017170).
- **`p-free-reconcile-cannot-reach-moved-address-records-s740`:** a free reconcile cannot reach records read from an
  address the registry has since moved (the moved-page guard leaves them as filed), so a paid read of the reissue does
  it (Copper Mountain's eight, about $0.75).
- **`f-rule-b-refuses-san-diego-city-22367-s740`:** rule B of the reader's page checks reads 22367's entry as
  descriptions, because its own "Courses" child page prints four course descriptions; the 90-minute read 45836824944
  refused at the price step (`only= refused: 22367 has no text in the capture`). A reader change with a self-recall and
  a second reader first, then one more capture; `CPL_READER_PAGE_CHECKS=0` would turn the rules off statewide, so no
  switch. 22333 stays S739's named gap.
- **`p-sandbox-python-311-check-generated-false-stale-s740`:** the sandbox's default `python3` is 3.11 and
  `check_generated.sh` prints false STALE lines under it; a 3.12 shim at `/home/user/wt/.py312bin` runs the generators.
- **`p-harness-pins-worker-worktree-s740`:** the harness pins each worker to its own `.claude/worktrees/agent-*`
  worktree whatever path the brief names, and worker report times ran a few minutes ahead of the conductor's clock.

**Holds by key** (each reason in its plan's receipt).
- Not the program's own page: Shasta 32162, 18625; American River 39731, 39732; Long Beach City 37213; El Camino 19883;
  Butte 14583; Santa Monica 43767. No proved live run: Gavilan 08464; Cabrillo 11293, 45306 (on no live run,
  44090886950); El Camino 19857; Contra Costa 01400, 40761; Santa Monica 21026. Not collectable: Los Angeles
  Trade-Technical 31280, 45285; Santa Barbara City 30746 (its page prints no PSY 200). No kind true: Gavilan 45357; El
  Camino 31319, 42541; Contra Costa 33660; Butte 01312; Santa Barbara City 43553 (page prints 26-29, 6-8, total 35-41; the
  record adds 30-37). The "Recommended" wording rule: Cabrillo 06352, 06380, 06381, 44992. Unexamined, earlier reasons
  stand: Santa Monica 03281, Los Angeles City 32832, Los Angeles Trade-Technical 41011, Glendale 45068 (the capture's
  16,000-character cap) and 44488 (the college's call), Orange Coast's other ten. Closed-list rescore candidates:
  Fullerton 33680, 42143; Santa Barbara City 32775.
- Norco: 11 for a curriQunet reader change (the capture text drops where a "Select one" group ends; reads 45835049303 and
  45840110369 show the page's data nests the rows); 30061 a paid reread. Solano 30184, 30185, 43134 (own-page guard);
  38591 (a page pin and a paid reread). San Bernardino Valley: 04873 (no filed kind); 04894, 17829, 22784 (run posted by no
  receipt); 35833 (within range, by key); 39483 (a paid reread); 22821 (its own page prints "Total Units 20"; a
  `site_pages` pin needs S720's pin test changed, then a paid read). San Jose City 18449 and 38499 still fail coverage
  (cut-off names that stand for several courses).
- Santa Ana 31859 (computed 19-19.5 inside the printed 18-19.5) and 21789 hold for the units kind by key; 04238 read from
  English A.A.-T 32436's entry; 32533 a substitute list counted. Copper Mountain 14737 and 20094 (Vocational Nursing, 54.6
  against 56: `total_differs`, its own procedure's); 43854 (58-67 holds the printed 60: the units kind by key); 14751,
  45594, 14710: no reading closes them. CDEV C1000's sentence also names "ECE-010A + ECE-010B", which no record lists yet.
- Ventura's read waits on a second reader of its `tabs_with_prose` opt-in (shared reader config no reader has seen):
  `sources_from=45853684392`, `only=35654,37415,44994,44995,40179,06948,08253`, `force=06948,08253`, then its reread
  (leave out 46400, 46401 passing, and 45355 with no record). Orange Coast 03954, 08664 and 31217: paid read 45858495107
  dispatched 16:24Z on `claude/s740-piles`; its reread follows if it files passing.

**Readers' MINORs for the follow-up.** Contra Costa 33370's sum 42.5-73.5 straddles the printed 47 (defensible; the
heading figures close it); the LATTC and S727 Shasta test edits accept the refiled state without tying it to the S740
receipt; 02520's computed 64.5 equals the printed Program Total, which its words could name; 41394's STAT C1000 stands for
the closed list's MATH 5; 22239's careers check flips (not a live check); the BIOL 020 units step also fills 38426 (true,
verdict unchanged); KINPE56 to `KINPE 9B` joins one state control number printed as two courses at 32260 (placed rows
unchanged); `extracted_run` str to int on restamped records; 42041's evidence says Human Services sits on p.303 where
08337's note reads p.304; 19268's pool admits list d into list e's choice (the count stays 18); Copper Mountain's display
link becomes the PDF; `kb/status/commons.json` keeps its committed worklist date because `git_stamp` reads a shallow
clone's boundary as a change. Both Commons sidecars were built before the reconcile filed and are rebuilt after the reread
posts.

## Moved at the S788 checkpoint (2026-12-10)

The S758 and S759 sections that follow, verbatim from `docs/program_requirements_harvest_lessons.md`.

## S758 (SkyShearwater, Sam's plain session, 2026-11-30): the seven falses were the oracle's, and the found-page pass

- **An oracle's false is a claim to test.** The lookup's self-test called six Chabot and Crafton Hills programs false; COBIx's live read showed the oracle had filed misprinted copies (Chabot's 6084 pages) and sibling awards (Crafton's Master Teacher for Teacher; Social Justice: Ethnic Studies for Social Justice Studies). #4007 retargeted and pinned them, and #4019 makes the check general: test a false against the live page, and never file a parent or department index as the program page. Taft's two CLOSE pins are the same shape and stay unfiled (#4020).
- **A heading need not carry the award.** The paid extract refused Crafton Hills 11766 and 41675 because the heading check wanted the title with the award; Sam's Nov 29 ruling files an EXACT or CLOSE pin that binds with page text without it. #4011 loosens the check; the two rereads follow as a data PR.
- **A successor printed on the page is a named gap, not a false.** Orange Coast 32235's only page prints 46863 (Mathematics 2.0); 32235 is held `successor_printed` and 46863 joined through reconcile `added_programs`.
- **Found is not extractable.** Of 156 found no-closed-list pages, 108 show a real list; 20 Skyline pages print *Total Required Units: N/A*, Napa 11495 is narrative, El Camino's 24 and Delta's 3 could not be fetched. Drop an `only=` name whose capture holds no text before the paid read (Gavilan 4, Alameda 1, Lemoore 1).
- **Renumbered courses need a crosswalk, not a looser match.** El Camino's filed records place few courses because 8 of 9 programs print new numbers (BUS 1A to BUS 150); #4021 maps title and units, cited, and leaves title matching as it was.
- Spend on `main`: Crafton Hills $2.14 (26 records), Orange Coast $0.97 (14); Chabot's load used no new paid read. Diablo Valley's found-page read (46520468806) about $2.00, on its branch.

## S759 (SkyPetrel, the CPL Queue routine's 06:12Z run of 2026-12-01): 131 rows on five open PRs, and main red twice

Sam's evening session ran as S759 too (#4027, #4030, #4031 closed into #4032, #4032) and stopped about 03:11Z with no handoff; the routine's firing took the queue at 06:45Z under the same number. Four workers, one writer per college (the split is in `docs/session_760_handoff.md`). 127 new programs, 131 rows inserted and 16 replaced by reread, for about $7.60 in paid reads; every row is live, every receipt sits on an unmerged PR branch.

| College | PR | Paid | Result |
|---|---|---|---|
| Diablo Valley | #4040 | (S758's read) | 20 found-page records loaded |
| College of Alameda | #4040 | (S758's read) | 11 loaded |
| Gavilan | #4040 | (S758's read) | 7 loaded; 06111 held, empty list |
| Glendale | #4040 | $0.55 | 12 loaded |
| Skyline | #4040 | $2.39 (46590587809) | 31 loaded; the load also inserted 45600, 45698, 45699 |
| Lemoore | — | $0 | 0; 33017 rule B |
| Irvine Valley | #4037 | $2.39 (46590378324) | 11 new, 13 replaced; keep-better restored 18364; 16 of 171 missing |
| Long Beach City | #4038 | $0.15 (46592079970) | 45849, 45949 replaced; 02686 not sent; 23 of 391 missing |
| Crafton Hills | #4039 | $0.17 (46594911879) | 11766 replaced; 41675 held |
| Mt. San Antonio | #4041 | $0.79 | self-test 342/234/0/5; 14 read, 14 inserted |
| Butte | #4041 | $0.11 | 159/150/0/13; 1, 1 |
| Rio Hondo | #4041 | $0.28 | 279/263/0/9; 7, 7 |
| Foothill | — | $0 | 65/42/0/0; 19 searched, none found |
| Victor Valley | #4041 | $0.25 | 172/163/0/0; 5 read, 4 inserted (07547, 07558 held); also 04967 |
| Fresno City | #4041 | $0.32 | 168/145/0/1; 5, 5; found_read shows 11 wrong, none read |
| Norco | #4041 | $0.20 | 67/60/0/2; 5, 5 |

(Self-test columns: tested, right, false, false off its own page.)

- **A load posts older no-block records.** Skyline's load inserted three records read from index pages that earlier loads skipped (bar 9 to 10), and Victor Valley's one from a department landing page; `load_rows` posts a record with empty blocks though hard rule `no_record` names it. Each PR body carries the one-line delete; a person decides, default keep.
- **A capture under the pages floor can still load on its records' own pages.** Skyline's capture answers 421 of 476 pages twice (0.884 against the 0.9 floor that holds a restaged capture); the conductor loaded each record on its own page (`d-skyline-loaded-under-pages-floor-s759`).
- **A retarget can make a reread read as filed.** Crafton Hills' read needed `force=11766,41675` because S758's retarget marked both filed; 41675's own-page read fails coverage (ANTH 107 against ANTHRO 107), so the filed sibling-page record stays (`d-crafton-41675-sibling-record-stays-s759`). #4039 loosens two S758 tests that pinned the hand-retarget marks.
- **Los Medanos' four units gaps are gaps noted.** 01531, 30466, 32029, 32030 print 60 units and a major of 24, 29, 18, 18 to 20 with no GE figure or electives rule; no printed figure reaches 60 (`d-list-minimum-units-refused-s748`).
- **A scheduled census commit can break pinned tests.** `3acbcba9` (07:59Z) broke three Commons tests on `main` an hour after #4032's fix waited on its check (`p-census-commit-breaks-pinned-commons-tests-s759`).
- **COBIx's check came once, six hours later.** #4032 was asked 06:18Z and merged by `cobi-cto` at 12:19Z; every data PR waited behind it. Ask early and batch (`f-cobix-check-arrives-hours-later-s759`).
- **The five S758 memory receipts were applied** at about 06:55Z as committed; three summaries are dated as written (Pierce's migration, the read ranking, the COR-wave row).
- Spend from committed accounts (collection only): Nov 28 $0.91; Nov 29 $8.02; Nov 30 $14.14.

## Moved from the lane (S881, December 31)

Paragraphs of [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md) as they stood on December 30, 2026, word for word, with their links pointed from here. What is still true of them is in the lane.

### Superseded by the day's work

- **Counted again (live, Dec 30, 11:14 AM PT):** 19,105 of 20,282 active programs hold a catalog record and 1,177 do not; 16,156 pass every check, at 118 colleges. On Dec 29, 17,548 held program outcomes and 71,907 of 88,735 courses held outcomes; fifteen colleges hold no course outcomes. By college: the plan.

- **OUTCOME LISTS, CLEANED:** printed headings, a page's own words, three colleges' form words ([#5750](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5750)) and the label before an outcome (3,352 lists, [#5781](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5781)) no longer stand as outcomes. One rule for every reader and the load: `heading_only()` and `PAGE_BUTTON`. **NEXT:** the `.apply` for the outline form's own words, 3,393 lists at 40 colleges ([#5901](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5901), merged), before those colleges load again; El Camino. The unique lists: [`commons`](reference/lanes/commons.md).

- **PROGRAM OUTCOMES, five rounds, are LIVE:** 1,888 records at 17 colleges, then 549 at five (#5686). A round only adds; its `_rollback.sql` takes it back. The rest wait in `rechecks` (`kb/program_outcomes_leads.json`) for the 2027-28 catalogs; Southwestern and Clovis refuse the read, and nobody asks again; North Orange stays Sam's. As they stood: [`roadmap_archive_12`](roadmap_archive_12.md), *S880, tenth checkpoint*.

- **641 CATALOG RECORDS are LIVE, in 21 rounds:** the last are #5855 (16), #5858 (21), #5871 (23); undo: `kb/program_requirements_college/hand_filed_*`. Every program read there has a verdict (`kb/reference/programs/catalog_check_round_s880*`). 38 records with no course or another program's have their own ([#5748](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5748)); round 2 (#5835) read 81 more: 11 mended, 58 emptied, 4 right. **NEXT:** rounds 23 and 24, program outcomes 6 and 7, and [the missing courses plan](plans/missing_courses_plan.md), step 3 (handoff, *In flight*).

- **RECORDS THAT HOLD NO COURSE (S881, Dec 30): 230 files.** Where the state lists the courses, the page shows that list ([#5889](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5889)). Most were read from a neighboring page; the way back is [a playbook](kb-notes/playbook-put-right-a-record-read-from-the-wrong-page.md). Citrus's two are filed ([#5896](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5896); then `step=reread`, `force=52838713431`). Next, `claude/no-course-records-s881`: 80 programs, 10 filed, 45 not in the catalog (the state marks 38 as teach-out: check that first), 15 with no list, 10 closed.

### Older standing pieces, kept in the lane in fewer words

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

**CPL Pathways (S744 to S747):** verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/program-requirements-harvest.md (S856 checkpoint)*; the record is [`cpl_pathways_lessons`](cpl_pathways_lessons.md). Standing: **DECIDED** `d-trained-by-committees-only-s746`, `r-request-adopt-one-form-sam-2026-11-28`.

## Moved from the lane (S881, fifth checkpoint)

Paragraphs as they stood in the lane until December 31, 2026, 7:50 AM PT, word for word, with their links pointed from here.

- **RECORDS WITH NO COURSE, OR A NEIGHBOR'S:** 80 programs that showed no course have one answer each (#5917, read back in #5932): 10 filed, 45 not in the catalog (the state marks most as teach-out: look there first), 15 with no list printed, 10 closed. **125 more, read from a neighbor's page, have one verdict each (#5953, merged December 31, 4:46 AM PT):** 27 get their own page's courses and 90 stop showing another program's; three at closed catalogs come back January 7 (`hunt-programs-neighbor-page-closed-catalogs-s881`). **Under way:** the 58 re-reads in `kb/program_requirements_college/reread_20261231_namesake.json`, no load, then the display step. Left: College of the Desert 45016, Antelope Valley 46295, Evergreen Valley 30980. **A risk:** a later paid read of those colleges could hand the newer version's page back to 40 of the 71 older transfer degrees, unless the reader looks at the answers on file first. One record's way back: [a playbook](kb-notes/playbook-put-right-a-record-read-from-the-wrong-page.md).

**COURSE OUTLINES, the missing pieces run (S880, Dec 27; [plan](plans/missing_pieces_run_plan.md)). Eleven colleges are LIVE, 8,305 outlines:** Mendocino, Barstow, Woodland, Palo Verde, Imperial Valley, Madera, Yuba, College of the Canyons, Ventura, Moorpark and Oxnard. Rows, runs and what each prints: [`roadmap_archive_12`](roadmap_archive_12.md), *S880, third checkpoint*.

- **PROGRAM OUTCOMES, seven rounds, are LIVE.** Round 6: 741 on 151 programs at 16 colleges (#5872, #5880). Round 7: 520 on 128 programs at 28 colleges (#5940, applied by #5943; read back 2026-12-31T06:12Z). A round only adds; its `_rollback.sql` takes it back. Of the 327 it asked, 179 print none and 15 pages were not read (Cerritos 13, Monterey Peninsula 2). **NEXT:** Barstow 39360 and 41251, Folsom Lake 15382 and 32474, Modesto 06683 and Calbright 46480 print outcomes our records lack; then Cerritos again. **Load College of the Desert (20 records), Berkeley City (19976) and Monterey Peninsula (40936) by control number alone:** a whole-college load would post 22 committed records that hold no live row, course or outcome. Southwestern and Clovis refuse the read, and nobody asks again; North Orange stays Sam's; the rest wait in `rechecks` (`kb/program_outcomes_leads.json`) for the 2027-28 catalogs. Rounds 1 to 5: [`roadmap_archive_12`](roadmap_archive_12.md), *S880, tenth checkpoint*.

**The List (`#program-requirements/list`):** one row per active COCI program, read only, and the workspace (a program's side panel carries its record's card). In full: lessons, *S680 checkpoint*.

**The tab is in COBI** (Beta draft, #1860, `program_requirements.js`; five views: Progress, Catalogs, Sequences, Procedures and the List; no Sierra, Sam 2026-10-14): in full, lessons, *S681 checkpoint*.

**Course objectives, collected with every SLO read (Sam, 2026-11-02):** `course_outcomes.kind` `objective`, never replacing an SLO row; the `objectives_reread_plan` has no step left; an objectives `.load` is written by hand (lessons, *Moved from the lane (S687 checkpoint)*). **A common course with none on file takes the statewide outline's, LIVE** (#5941, applied by #5945, run 52915671370; read back 2026-12-31T06:27Z): 898 rows at 72 colleges, 601 of them courses with nothing on file before. `public.add_statewide_objectives(most default 1100)` holds the 66 templates' words (`kb/_statewide_objectives.py`) and only adds: `source_system` `ccn_template`, flag `statewide_template`, confidence 90, a `read_run` below every real read's, so a college's own objectives always win. The counts of what is collected leave the flag out (`STAND_IN_FLAGS`, `kb/loaded_outranks_notes.py`). Undo: `kb/migrations/2026-12-31_s881_statewide_objectives_rollback.sql`. **NEXT:** its nightly run is not set (`2026-12-31_s881_statewide_objectives_schedule.sql`, 03:37 UTC): one `apply_migration`, with Sam there to approve it in the app. COBIx: a night past 1,100 rows raises, adds nothing and shows only in `cron.job_run_details`.

**No hard gates (Sam, 2026-11-28 3:17 PM PT, relayed in S752; `r-no-hard-gates-confidence-bars-sam-2026-11-28`):** every pass/fail gate in the harvest is a 0-100 confidence bar plus a public flag, with a worst-first triage view. The fields are named once, in `kb/_program_confidence_bar.py` (`confidence_bar`, `flags`; only `HARD_RULES` keep a record out). The paragraph as it stood, the kept-hard list included, verbatim in [`roadmap_archive_8`](roadmap_archive_8.md), *S755 checkpoint*. Guard: `tests/program_confidence_bar_s752_test.py`.

**DECIDED (S753, #3971)** `d-places-none-held-only-s753`: only `HARD_RULES` keep a record out; a label or heading miss is a bar and a flag (guard `tests/no_hard_gates_guard_test.py`); the paragraph verbatim in [`roadmap_archive_8`](roadmap_archive_8.md), *S758 checkpoint*. **NEXT before the next capture wave:** conversion 7's label gate becomes a flag (`f-conversion7-label-gate-s753`).

**NEXT, first: the missing pieces run** ([plan](plans/missing_pieces_run_plan.md); Sam, 2026-12-26). **Now a reading list: 222 active programs with no catalog record and no verdict** (December 30, 8:05 PM PT): 95 have courses on the state's list, which CPL Pathways shows meanwhile (#5937), and 127 have none and need their page most. Rounds 23 and 24 filed about 16 of the 95, so count again first (`chosen()` in `kb/_build_state_list_programs.py`, `absent_programs()` in `kb/_build_pathways_index.py`); start once #5953's re-reads are done, never two reads on one host.

🔨 **The reconcile pass (S392; `sam-reconcile-pass-after-harvest-2026-10-14`):** `kb/_program_requirements_reconcile.py` applies each college's steps (`kb/program_requirements_reconcile.json`) at extraction and on filed records (`step=reconcile`, no model call). In full: lessons, *S647*.

🔨 **Sam's rulings of 2026-11-17** (#3461, [`sam_rulings`](reference/sam_rulings.md); carried out in #3478, applied by run 44224714543, S679): the general education open slot stays OFF behind `GE_AREA_SLOT_FILL` until its self-recall run (NEXT (12)). In full: lessons, *S691 checkpoint*.

**Parked colleges and running a wave; the standing reader pieces and San Diego Mesa** (`d-wave-one-branch-hard-stop-s644`, `d-extraction-gate-every-run-s653`, `d-reads-stop-is-forty-dollars-s685`): verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *S838 checkpoint*.

## Moved from the lane (S881, seventh checkpoint)

Paragraphs as they stood in [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md) until December 31, 2026, 11:05 AM PT, word for word, with their links pointed from here.

- **RECORDS WITH NO COURSE, OR A NEIGHBOR'S:** 80 programs that showed no course have one answer each (#5917, #5932): 10 filed, 45 not in the catalog (the state marks most as teach-out: look there first), 15 with no list printed, 10 closed. 125 more, read from a neighbor's page, have one verdict each (#5953): 27 get their own page's courses and 90 stop showing another program's. **The 58 re-reads are done, none failed, and the display step wrote 2,998 of 2,998** (run 52982254004, December 31). Looked at live, and right: Merced 03476 (8 courses) and American River 04536. Left, in COBIx's check: College of the Desert 45016, Antelope Valley 46295, Evergreen Valley 30980; three at closed catalogs (`hunt-programs-neighbor-page-closed-catalogs-s881`, January 7); and, before the next paid read of those colleges, the rule that keeps 40 older transfer degrees off the newer version's page (`hunt-programs-older-transfer-degree-newer-page-s881`, January 14). One record's way back: [a playbook](kb-notes/playbook-put-right-a-record-read-from-the-wrong-page.md).

- **A record that holds outcomes shows no note that its page prints none** (#5960): `beside_outcomes()` in `kb/reader_notes.py`, asked by the display build. 1,414 notes leave whole and 1,006 are shortened; the record keeps the reader's words. Guard `tests/reader_notes_test.py`.

- **THE COLLEGE COURSES LIST has the added courses** (#5962): 142,194 courses, from 141,687. All 507 are on it, 175 with a common course; 396 garbled titles read as written; 69 local subject codes join the Subjects page, each with a suggested title. No job rebuilds it: run `python3 kb/_build_coci_lookup.py` (`tests/mojibake_repair_test.py` fails when it falls behind). Looked at live. **NEXT:** decide whether the nightly build runs it.

**NEXT, first: course objectives and SLOs are the next Collect push** (Sam, December 31, 7:36 AM PT; `r-objectives-and-slos-next-collect-push-sam-2026-12-31`): the 18 colleges that have SLOs and no objectives of their own (14,817 courses), then Fresno City, Chaffey and Evergreen Valley. The labeled statewide objectives stay where a college publishes none, and live writes follow the usual sign-off. The plan, `docs/plans/objectives_slos_push_plan.md` on `claude/objectives-push-s881`, puts seven eLumen colleges first (4,865 courses), then San Joaquin Delta. Los Rios (4,249) cannot go first: its robots.txt closes the outline site. Southwestern and San Bernardino Valley wait on the college too; Hartnell prints none. COBIx looks for second sources at those seven (#3358).

**Beside it, the missing pieces run** ([plan](plans/missing_pieces_run_plan.md); Sam, 2026-12-26) **is a reading list, COBIx's after its five jobs (#3358): 222 active programs with no catalog record and no verdict** (December 30, 8:05 PM PT). 95 have courses on the state's list, which CPL Pathways shows meanwhile (#5937); 127 have none and need their page most. Count again first, since rounds 23 and 24 filed about 16 of the 95 (`chosen()` in `kb/_build_state_list_programs.py`, `absent_programs()` in `kb/_build_pathways_index.py`), and never two reads on one host.

**Keep-better (S864, S865):** a supplied `live_runs` needs `count`, the database's live rows for the college, and stops when they differ (#5312, `d-keep-better-needs-whole-live-read-s864`). On a tie the filed record stands when it carries a named gap, a renumber, or a run later than the first read (`restored_later_work`); a record a test pins (a test names the college and quotes the control number) is restored byte for byte (`restored_pinned`), and the run prints the tests to run before the PR (#5316, `kb/_program_reread_keep_better.py`, guard `tests/program_keep_better_later_work_s865_test.py`).

**RULED (Sam, 2026-12-09, about 5:31 PM PT, #4478)** `r-set-aside-not-in-catalog-ad-sam-2026-12-09` amends `r-not-in-catalog-abc-sam-2026-11-28`: the not-in-catalog rounds' letters A and D leave the gap as *set aside, college to confirm* (the census's `set_aside` block; `kb/_program_confidence_bar.py` `SET_ASIDE_LETTERS`), out of the programs and program outcomes targets, replacing the typed `COCI_ONLY = 713`; B and C stay until the title-suffix fix re-runs. `r-catalog-only-programs-count-sam-2026-12-09`: catalog programs missing from COCI count in the target, flagged for the college to fix (the catalog-only census is still to build).

**Course outlines and the guest road, S828 to S880n:** [`roadmap_archive_12`](roadmap_archive_12.md), *S880 checkpoint*, and [`roadmap_archive_10`](roadmap_archive_10.md) (*S865*, *S856*). Standing: **DECIDED** `d-second-preparation-run-in-unused-full-read-slot-s828`, `d-outline-index-keeps-decimal-codes-mark-s853`, `d-outline-queue-counts-reread-files-outrank-census-s854`, `d-guest-loaded-colleges-get-no-catalog-reread-s855`, `d-golden-west-24-older-rows-stay-newer-read-current-s872n`; Connect item 3 is HELD ([`commons`](reference/lanes/commons.md)). **NEXT:** the day's outline runs by `python3 scripts/next_slo_colleges.py --next`; San Diego City's 293 first; a reread skips a page opened within 30 days that printed nothing (#5947, #5955); three reads wait for a full-read slot (Gavilan's eleven and the Sequoias's five common-numbered outlines, Victor Valley's 41 on index 50931905814); Coastline's `cccd` load, `--dry` first; Crafton Hills's ten older outlines, which print none (`hunt-courses-crafton-hills-ten-outlines-no-slo-parsed-s880n`, Jan 4); Los Medanos's 42 empty pages (`hunt-courses-los-medanos-42-empty-pages-s880n`); the fresh Peralta index 52238075606 offers rereads of 26 courses at College of Alameda, 16 at Laney and 2 at Berkeley City; the Commons SLO lists show both rows of a reread (`hunt-courses-commons-slo-list-shows-superseded-reads-s872n`); College of San Mateo's 23 whole-number rows; Rio Hondo's reread; Hartnell's thirteen subjects (`hunt-courses-hartnell-handover-lacks-thirteen-subjects-s859`); Copper Mountain (Sam) and Ohlone on their hunt rows.

**The registry and the census (Phase 0, S320):** one row for each college, one write path (`program_source_census_apply`, service role only), anon SELECT; the census reads each college's homepage on a runner, Sundays at 10:29 UTC (`kb/_program_source_census.py`, `program-source-census.yml`; guard `tests/program_source_census_test.py`). Sam edits and comments on the plan: [Program Requirements Harvest Plan](https://claude.ai/code/artifact/77ae8cb2-443b-45e3-b287-594c9c9b8744). His three opening statements, the columns and the politeness limits: [archive 10](program_requirements_harvest_lessons_archive_10.md), *Moved from the lane (S881, December 31)*.

**The display build** (`kb/_build_roep_display.py`) writes each program's facts once, under one build stamp, to `program_requirement_records.display` (Sierra) and `cpl_pathways_roep_data.js` (the page); guard `tests/roep_display_test.py`. Its history: the lessons doc, *Moved from the lane (S346 compaction)*, and [`roadmap_archive_9`](roadmap_archive_9.md), *S792 checkpoint 2, display build*. **Live at every college** (#5666), a record filed by hand under 80 among them with its low bar and flag (Sam: *"Show the 220 programs"*; #5678). **A run writes only the programs whose facts changed (Sam: *"no need to overwrite all with same data"*),** and refuses a page file whose build the committed inputs no longer give: the lessons doc, *Running a display*.

**Course objectives, collected with every SLO read (Sam, 2026-11-02):** `course_outcomes.kind` `objective`, never replacing an SLO row; the `objectives_reread_plan` has no step left; an objectives `.load` is written by hand (lessons, *Moved from the lane (S687 checkpoint)*). **A common course with none on file takes the statewide outline's, LIVE** (#5941, #5945): 898 rows at 72 colleges, flag `statewide_template`, confidence 90, below every real read, so a college's own objectives always win; the counts leave them out (`STAND_IN_FLAGS`, `kb/loaded_outranks_notes.py`). `public.add_statewide_objectives()` only adds; undo: `kb/migrations/2026-12-31_s881_statewide_objectives_rollback.sql`. **NEXT:** its nightly run, 03:37 UTC, needs one `apply_migration` with Sam there to approve it (`hunt-courses-statewide-objectives-nightly-schedule-s881`, January 4). COBIx: a night past 1,100 rows adds nothing and shows only in `cron.job_run_details`.

**Program reads in tail mode, S793 to S880n:** [`roadmap_archive_12`](roadmap_archive_12.md), *S880 checkpoint*, and [`roadmap_archive_10`](roadmap_archive_10.md) (*S865*, *S856*). Standing: **RULED, tail mode** (Sam, 2026-12-13): a paid program read fires only at 25 or more ready (`python3 scripts/programs_ready_to_read.py`) or when a hunt row frees a batch; free rotation captures run on Monday's and Thursday's first firing only; no keep-better reread; a preview lists a program whose record was filed by hand, so the live row is read before any paid read (`f-capture-preview-lists-hand-filed-live-rows-s862n`). **NEXT:** Thursday's rotation at 06:12Z Jan 1; Diablo Valley's other 34 empty outline pages, and 46431 (`hunt-programs-diablo-valley-46431-uc-pattern-units-unequal-s878n`); the `outline_source` hunt rows; COBIx on #5023: record 13639 names PSYC 39 as an alternative to CDEV C1000 (a cross-listing), flagged `catalog_addition`.

**Standing rulings, slices, decisions and older pieces, S320 to S668** (Sheets 23 to 77, Phase 2, slices A to C, the course-id rescore, a GE-pattern page's one owner, the catalog sweep, the structured-fields design; the pilot, `kb/_program_requirements_pilot.py`; catalog addenda; the page reader, `kb/_college_page_read.py`): every pointer and slug as it stood, lessons archive 9, *Moved from the lane (S714 checkpoint)*. They stand.

**The 446 staged records and Sierra's lab codes (S819, #4899, #4919; Sierra's lab rows, S821, #4930 merged 2026-12-16):** verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *S833 checkpoint*; standing `r-staged-446-ccsf-four-glendale-hunt-sierra-seven-hidden-until-subject-sam-2026-12-16`. **NEXT:** the reader's pairing word where a page prints "&", then recheck the ten (`hunt-programs-sierra-lab-taken-with-read-as-alternative-s821`); six records hold courses not their program's own (Sierra 10808, 12059 and 37742, Victor Valley 36761, El Camino 02483, Mt. San Jacinto 08688); Southwestern 08156's reread; Taft 30281 to 30283's award text; two held pair rows to the hunt list.

- **PROGRAM OUTCOMES, seven rounds, are LIVE;** round 7: 520 on 128 programs at 28 colleges (#5940, #5943). A round only adds; its `_rollback.sql` takes it back. **NEXT:** Barstow 39360 and 41251, Folsom Lake 15382 and 32474, Modesto 06683 and Calbright 46480 print outcomes our records lack; then Cerritos's 13 unread pages. **Load College of the Desert (20 records), Berkeley City (19976) and Monterey Peninsula (40936) by control number alone:** a whole-college load would post 22 committed records that hold no live row, course or outcome. Southwestern and Clovis refuse the read, and nobody asks again; North Orange stays Sam's; the rest wait in `rechecks` (`kb/program_outcomes_leads.json`) for the 2027-28 catalogs. Rounds 1 to 5: [`roadmap_archive_12`](roadmap_archive_12.md), *S880, tenth checkpoint*.

- **Colleges that print their own CPL standing beside each course:** Madera (*Credit for Prior Learning Addendum*, kept as `cpl_addendum`; its report 511), San Jose City (report 276, 845 rows) and Las Positas (*CPL Request*, 517, 944 rows). None is read whole or shown yet; it would say which courses each college has opened to CPL. **To tell Sam.**

## Moved from the lane (S881, ninth checkpoint)

Paragraphs as they stood in [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md) until December 31, 2026, 3:45 PM PT, word for word, with their links pointed from here.

- **OUTCOME LISTS SHORTER THAN THE PAGE'S:** 112 program records at nine colleges, 46 of them Antelope Valley's and 27 Glendale's (COBIx's count, #3358, December 31). COBIx builds one round from the printed sets on file, with no new read; a match under 80 keeps its flag and its confidence, and a session runs the load.

- **The mark for a shortened page holds only while the record is filed from that page** (#5985, `other_page`): 78 programs lose it. **NEXT:** #6009 (open) rebuilds `cpl_pathways_roep_data.js`, then the display step writes the 78.

- **A record that holds outcomes shows no note that its page prints none** (#5960): `beside_outcomes()` in `kb/reader_notes.py`; the record keeps the reader's words (`tests/reader_notes_test.py`).

- **A load posts only what a college lacks** (`kind=missing` in `.load`, #5992): the SLO list a page shows stays the one it shows, every skip is named, and a college's own objectives take the statewide outline's place. Each row carries a flag and a confidence (#5999).

- **Live, December 31, each counted with one SELECT** (rows added, objectives / SLOs): Fresno City 230 / 228, Cabrillo 1,525 / 364, Columbia 519 / 105, Lake Tahoe 879 / 468, Modesto 1,200 / 315, Los Medanos 83 / 212, Chaffey 104 / 104, and Mission's first 400 rows. Receipts: #6022, #6031, #6038.

- **NEXT to load:** Mission's rest (#6030), San Joaquin Delta (read 53032950678; #6040 first), Diablo Valley's SLOs alone (its outlines print no objectives), then San Jose City, Contra Costa, Siskiyous and Cerro Coso. **On the college:** Los Rios, Southwestern, San Bernardino Valley, San Francisco, Feather River.

- **Outlines on their own course:** twelve rows went home (#6003, #6008), and 678 rows at nine Los Angeles colleges left another course's page (KIN 386-1 had been filed as KIN 301-1; #6014, #6019). One outline that names several courses loads for each (GEOG 16ABC; #6021, flag `family_outline`). **NEXT:** 28 lists that hold topics in place of objectives (#6040, then six small rereads).

- **The queue offers Fresno City, Chaffey, Evergreen Valley, Madera and Imperial Valley again** (#5996), 524 courses: one sampled page no longer closes a college's site.

- **Source links open pages meant for readers** (#5993): a report is linked only where its college's list marks it public (`outline_links.js`, by `kb/_build_outline_links.py`), an eLumen source links the college's public page, and a report no list covers is named without a link.

- **Waiting on the college:** Los Rios (4,249 courses; its robots.txt closes the outline site), Southwestern and San Bernardino Valley, whose three letters are with Sam; Evergreen Valley, whose objectives sections are empty. Hartnell prints none.

**NEXT, the standing queue behind it** (Sam's work order of Nov 20 ranks collection by the M-ID cards each fix unblocks, `r-collect-for-mids-work-order-sam-2026-11-20`: outline fills first, program records second, **DECIDED** `d-mid-ranking-orders-lane-1-s690`; every block is listed until the Commons shows it, `r-a-block-is-a-block-sam-2026-11-21`; never force a re-extraction blind, never rerun an unexplained read or load, the conductor alone writes `.apply`). The list as it stood, with its pointers and slugs: [`roadmap_archive_12`](roadmap_archive_12.md), *S880 checkpoint*. Still open in it:

- **Program loads:** PR 6 (105 found pages the finder refused), PR 12 (`ncl_lookup` on PDF captures, the 9 `held_for_person` records), PR 16 (the census's `COCI_ONLY` and stalled counts); keep-better before every `step=reread`.

- **The title-and-award lookup:** the smaller colleges, then the 35 whose route is a PDF; Taft's two child pages (#4020); a pin for Santa Monica 45012, whose record stands at confidence 10.

- **Records:** Diablo Valley 39775 and Porterville 33085 under `state_course_not_on_page`; the Porterville 06773 guard first (`f-porterville-06773-flips-on-reconcile-s731`; no Porterville reconcile before it).

- **Reader changes:** Los Angeles Pierce 19181, Grossmont 21402, Sierra's `or_units` (40181, 31922, 31923).

- **Eight hunt rows Sam owns** (recheck was Dec 9), named in [`roadmap_archive_8`](roadmap_archive_8.md), *(S754 checkpoint)*.

## Moved from the lane (S881, twelfth checkpoint)

Paragraphs as they stood in [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md) until December 31, 2026, 10:14 PM PT, word for word, with their links pointed from here.

**COURSE OUTLINES, the missing pieces run (S880, Dec 27; [plan](plans/missing_pieces_run_plan.md)): eleven colleges are LIVE, 8,305 outlines.** Their names, rows, runs and what each prints: [`roadmap_archive_12`](roadmap_archive_12.md), *S880, third checkpoint*.

- **Counted again (the census of December 31, 23:45Z):** of 20,282 active programs, 16,163 pass every check, 3,047 hold a record with a named gap, 974 are set aside for the college to confirm, and 97 are left, each with its cause (`kb/status/harvest_gap_census.md`). On December 30, 71,908 of 88,735 courses held outcomes; fifteen colleges hold none of their own, 9,750 courses. By college: the plan.

- **OUTCOME LISTS, CLEANED:** printed headings, a page's own words, the label before an outcome and the outline form's own words (3,393 lists at 40 colleges; #5901, applied by #5907) no longer stand as outcomes. One rule for every reader and the load: `heading_only()` and `PAGE_BUTTON`. **NEXT:** 2,644 objectives at ten colleges that say *Final examination* and nothing else (`hunt-courses-final-exam-lines-stand-as-objectives-s881`, January 6); El Camino. The unique lists: [`commons`](reference/lanes/commons.md).

- **PROGRAM OUTCOMES, seven rounds, are LIVE;** round 7: 520 on 128 programs at 28 colleges (#5940, #5943). A round only adds; its `_rollback.sql` takes it back. **NEXT:** Barstow 39360 and 41251, Folsom Lake 15382 and 32474, Modesto 06683 and Calbright 46480 print outcomes our records lack; then Cerritos's 13 unread pages. **Load College of the Desert (20 records), Berkeley City (19976) and Monterey Peninsula (40936) by control number alone:** a whole-college load would post 22 committed records that hold no live row, course or outcome. Southwestern and Clovis refuse the read, and nobody asks again; North Orange stays Sam's; the rest wait in `rechecks` (`kb/program_outcomes_leads.json`) for the 2027-28 catalogs.

- **692 CATALOG RECORDS are LIVE, in 24 rounds** (one SELECT, 2026-12-31T12:19Z; 606 with outcomes): round 23, 29 at eight colleges (#5933); round 24, 14 at six (#5938). Undo: `kb/program_requirements_college/hand_filed_*`. Every program read there has a verdict (`kb/reference/programs/catalog_check_round_s880*`).

- **RECORDS WITH NO COURSE, OR A NEIGHBOR'S:** 80 programs that showed no course have one answer each (#5917, #5932): 45 are not in the catalog, and the state marks most of those as teach-out, so look there first. 125 more, read from a neighbor's page, have one verdict each (#5953), and the 58 re-reads are live (run 52982254004). Evergreen Valley 30980 is the older version of 46457, in teach-out, and keeps its courses. Left: College of the Desert 45016; three at closed catalogs (`hunt-programs-neighbor-page-closed-catalogs-s881`, January 7); and, before the next paid read of those colleges, the rule that keeps 40 older transfer degrees off the newer version's page (`hunt-programs-older-transfer-degree-newer-page-s881`, January 14). One record's way back: [a playbook](kb-notes/playbook-put-right-a-record-read-from-the-wrong-page.md).

- **OUTCOME LISTS SHORTER THAN THE PAGE'S:** 112 records at nine colleges, each held beside the printed set on file (#6054, on `main`; its apply is #6068). 103 at six colleges take every outcome their page prints: 216 become 443, and 18 rows carry confidence 75 and a flag. Nine stand as they are. Undo: `kb/migrations/2026-12-31_s881_plo_partial_rollback.sql`. **Left:** Glendale 11161 and 02598 want their courses read again (`hunt-programs-glendale-two-read-from-another-section-s881`, January 7).

- **Two notes leave a record by themselves:** that its page prints no outcomes, once it holds some (`beside_outcomes()` in `kb/reader_notes.py`, #5960), and that its page was shortened, once it is filed from another page (`other_page`, #5985; 78 programs, #6009).

- **THE COLLEGE COURSES LIST holds 142,194 courses** (#5962). No job rebuilds it: run `python3 kb/_build_coci_lookup.py` (`tests/mojibake_repair_test.py` fails when it falls behind). **NEXT:** decide whether the nightly build runs it.

**Course outlines and the guest road, S828 to S880n:** [`roadmap_archive_12`](roadmap_archive_12.md), *S880 checkpoint*, and [`roadmap_archive_10`](roadmap_archive_10.md) (*S865*, *S856*). Standing: **DECIDED** `d-second-preparation-run-in-unused-full-read-slot-s828`, `d-outline-index-keeps-decimal-codes-mark-s853`, `d-outline-queue-counts-reread-files-outrank-census-s854`, `d-guest-loaded-colleges-get-no-catalog-reread-s855`, `d-golden-west-24-older-rows-stay-newer-read-current-s872n`; Connect item 3 is HELD ([`commons`](reference/lanes/commons.md)). **NEXT:** the day's outline runs by `python3 scripts/next_slo_colleges.py --next`; San Diego City's 293 first; a reread skips a page opened within 30 days that printed nothing (#5947, #5955); three reads wait for a full-read slot (Gavilan's eleven and the Sequoias's five common-numbered outlines, Victor Valley's 41 on index 50931905814); Coastline's `cccd` load, `--dry` first; the fresh Peralta index 52238075606 offers rereads of 26 courses at College of Alameda, 16 at Laney and 2 at Berkeley City; College of San Mateo's 23 whole-number rows; Rio Hondo's reread; and, each on its hunt row, Crafton Hills, Los Medanos's 42 empty pages, Hartnell, Copper Mountain (Sam), Ohlone, and the Commons SLO lists that show both rows of a reread.

**The display build** (`kb/_build_roep_display.py`) writes each program's facts once, under one build stamp, to `program_requirement_records.display` (Sierra) and `cpl_pathways_roep_data.js` (the page); guard `tests/roep_display_test.py`. **Live at every college** (#5666), a record filed by hand under 80 among them with its low bar and flag (#5678). **A run writes only the programs whose facts changed (Sam: *"no need to overwrite all with same data"*),** and refuses a page file whose build the committed inputs no longer give (the lessons doc, *Running a display*).

- **LIVE: fifteen colleges on December 31, one SELECT each** (rows added, objectives / SLOs): Fresno City 230 / 228, Cabrillo 1,525 / 364, Columbia 519 / 105, Lake Tahoe 879 / 468, Modesto 1,200 / 315, Los Medanos 83 / 212, Chaffey 104 / 104, San Joaquin Delta 973 / 1, Mission 964 / 276, San Jose City 74 / 0, Diablo Valley 0 / 531, Cerritos 2,173 / 382, Contra Costa 728 / 245, Redwoods 621 / 297, Cerro Coso 32 / 210, Cerritos again 5 / 3. Receipts: #6022, #6031, #6038, #6048, #6061, #6080, #6086, #6090 to #6092.

- **NEXT, in this order:** (1) #6096: 87 outlines at 15 colleges move to their own course (169 rows), applied in a pull request of its own. (2) The renamed courses (HIS 2, HIST 2; flag `renamed_outline`): 1,139 rows for 616 courses in the live plan, none loaded; read a fresh plan after (1). An outline stands under its own number (#6079); *[none]* is an empty field (#6081).

- **Outlines on their own course:** twelve rows went home (#6003, #6008), 678 at nine Los Angeles colleges left another course's page (#6014, #6019), and one outline that names several courses loads for each (#6021, flag `family_outline`). **28 lists that held topics hold the outline's objectives now** (#6046, live 3:52 PM PT, December 31).

- **The queue offers rereads** (#5996, #6028) at Fresno City, Chaffey, Evergreen Valley, Madera and Imperial Valley: one sampled page no longer closes a college's site.

**Beside it, the missing pieces run** ([plan](plans/missing_pieces_run_plan.md); Sam, 2026-12-26) **is a reading list, COBIx's since December 31 (#3358): 222 active programs with no catalog record and no verdict** (December 30). 95 have courses on the state's list, which CPL Pathways shows meanwhile (#5937); 127 have none and need their page most. It counts again first, since rounds 23 and 24 filed about 16 of the 95, reads one page at a time on a host, and stays off the outline sites this run reads.

## Moved from the lane (S881, thirteenth checkpoint)

Paragraphs as they stood in [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md) until January 1, 2027, 1:50 AM PT, word for word, with their links pointed from here.

- **Courses, one SELECT at 9:46 PM PT, December 31:** of 88,650 in Active programs, 62,712 hold SLOs and objectives, 15,288 lack SLOs, 23,170 lack objectives and 12,520 lack both. Most with neither: Fullerton 1,382, Santa Monica 1,331, Pasadena 1,307, Cypress 1,043, Ohlone 726.

- **How outlines are matched:** a course outside every active program matches by its own state course number (#5590), and a rule per college says how its outlines name their headings (`TEMPLATE_BY_HOST`, #5591). The Ventura rows carry `source_vcccd_course_search` at confidence 85; whoever changes `kb/course_outcomes/vcccd_course_search.run` next replaces its two `--full` lines, or it reads Moorpark and Oxnard again. **Owed:** eLumen colleges loaded before December 27 may hold rows at 30 that this rule lifts to 90, a guarded update with its own receipt.

- **THE COLLEGE COURSES LIST holds 142,194 courses** (#5962; `python3 kb/_build_coci_lookup.py`, run by hand so far). **NEXT:** `claude/courses-list-nightly-s881` (high-risk, ready to open) mends four faults, and the nightly build then rebuilds the list: 142,084 courses after its first run, without Citrus's 110 copies of College of the Desert's.

**NEXT, first: course objectives and SLOs are the next Collect push** (Sam, December 31, 7:36 AM PT; `r-objectives-and-slos-next-collect-push-sam-2026-12-31`): the 18 colleges that have SLOs and no objectives of their own (14,817 courses), then Fresno City, Chaffey and Evergreen Valley. [The plan](plans/objectives_slos_push_plan.md); ten of the 21 wait on the college.

- **LIVE, the evening of December 31:** 622 renamed courses at 59 colleges take the outline on file under their newer code (HIS 2, HIST 2; 1,139 rows, flag `renamed_outline`, #6102), and 22 more at Diablo Valley and Los Medanos take SLOs (run 53096566537). Rereads of outlines no read had opened add 336 rows at Santa Ana, Riverside City, Moreno Valley, Rio Hondo, Feather River and Alameda (#6106). San Diego's three colleges share one list of objectives: 235 rows (flag `listed_by_sister_college`, #6104).

- **NEXT, in this order:** (1) #6107 merges by itself (the reader stops at a refusal on five more hosts). (2) The second round of rereads, ready on `claude/slo-rereads-second-s881`: 148 courses at 22 colleges with neither list and an outline no read has opened (counted December 31), San Francisco 27, Imperial Valley 27 and Madera 16 first, one host at a time. (3) The Santa Ana form's headings (*Diversity:*, *Communication Skills:*) leave 12 lists of nine courses at Santa Ana and Santiago Canyon, and HSENG 065 loads. (4) The Los Angeles district's library is being read again (395 pages, run 53097304408; #6101): seven courses back, and every outline approved since November 29; then its load. (5) `claude/renamed-proofs-s881` (high-risk): three more proofs for a renamed course, then that load again, about 409 rows. (6) 4,099 courses at 89 colleges have no reread left and need the count Cerritos got (the plan).

- **A short read adds to a college's full read and never stands for it** (the Commons card, #6105; the loader's rule for two in a row comes with (5)). A reread asks too for courses only the State's list names (#6104). An outline stands under its own number (#6079); *[none]* is an empty field (#6081).

## Moved from the lane (S881, fourteenth checkpoint)

The lane's paragraphs as they stood on January 1, 2027, before 3:30 AM PT.

- **LIVE, the night of December 31:** renamed courses take the outline on file under their newer code: 1,560 rows in three loads (flag `renamed_outline`; #6102, #6111; the last, 53103293163). They mend the counts; no program page changed, for its record prints the newer code. Two rounds of rereads add 336 rows at six colleges (#6106) and 292 lists for 161 courses at 21. San Diego's three colleges share one list of objectives: 235 rows (flag `listed_by_sister_college`, #6104). The Los Angeles library, read again (53097304408), gives 62 lists (53115852444): of its 6,536 courses on Active programs, 277 lack SLOs and 240 objectives. The outline form's headings left 12 lists at Santa Ana and Santiago Canyon (#6110, #6114).

- **NEXT, in this order:** (1) #6120. **DECIDED** `d-statewide-objectives-give-way-to-own-s881`: the state's list leaves where the college prints its own. 220 stand beside one at 16 colleges, and six show in its place (the outline prints *ARTHC 1100* for ARTH C1100). Then its `.apply` alone, one SELECT, and the nightly run. (2) **DECIDED** `d-lead-in-or-form-line-is-no-outcome-s881`: the form's own beginning (*the student will be able to:*) and its word to the writer are no outcome. 14 lists in Los Angeles hold one: the rule first (`claude/lead-in-rule-s881`), then one migration, its `.apply` alone. (3) The third round of rereads, running (`claude/slo-rereads-third-s881`): College of San Mateo first, up to 174 courses with neither list, then Sierra, Clovis, Butte, Napa Valley and the Sequoias. (4) The records: `claude/slo-rereads-second-records-s881`, `claude/la-library-records-s881`. (5) San Joaquin Delta's ENG 49A (rows 233526, 233559): two of the state's files give ENGL 49A two control numbers. (6) 4,099 courses at 89 colleges need the count Cerritos got (the plan).

## Moved from the lane (S881, seventeenth checkpoint)

The lane's paragraphs as they stood on January 1, 2027, before 10:53 AM PT.

- **OUTCOME LISTS, CLEANED** (3,393 lists at 40 colleges; #5901, #5907): printed headings, a page's own words and the outline form's own words no longer stand as outcomes, by one rule for every reader and the load (`heading_only()`, `PAGE_BUTTON`). **NEXT:** 2,644 objectives at ten colleges that say *Final examination* and nothing else (`hunt-courses-final-exam-lines-stand-as-objectives-s881`, January 6); El Camino. The unique lists: [`commons`](commons.md).

- **692 CATALOG RECORDS are LIVE, in 24 rounds,** 606 with outcomes (#5933, #5938). Undo: `kb/program_requirements_college/hand_filed_*`. Every program read there has a verdict (`kb/reference/programs/catalog_check_round_s880*`).

From *Records with no course, or a neighbor's*: 80 and 125 programs have one verdict each (#5917, #5932, #5953), and the 58 re-reads are live.

- **OUTCOME LISTS SHORTER THAN THE PAGE'S, LIVE** (#6054, #6068): 103 programs at six colleges hold every outcome their page prints, and nine stand as they were. Undo: `kb/migrations/2026-12-31_s881_plo_partial_rollback.sql`. **Left:** Glendale 11161 and 02598 want their courses read again (`hunt-programs-glendale-two-read-from-another-section-s881`, January 7).

- **LIVE, the night into January 1:** renamed courses take the outline on file under their newer code, 1,560 rows (flag `renamed_outline`; #6102, #6111). Four rounds of rereads: 1,635 rows (#6106, #6124, #6143, #6157). San Diego's three colleges share one list, 235 objective rows (flag `listed_by_sister_college`, #6104). The Los Angeles library: 62 lists (#6123). **Sources no read had opened:** Cañada's reports of December 2018, 307 SLO lists (flag `slo_report_2018`, #6144); Grossmont's Word outlines, both lists for 132 courses (`word_outline_read`, #6146); 389 lists from rows Palomar's index had passed over (#6147); 122 courses at Foothill, Laney and Santa Ana, and 78 from Laney's sheet of fall 2025 (#6148); and, for 101 courses at El Camino and Foothill, dated copies of outlines taken down and El Camino's SLO lists of 2013 to 2019 (#6158). Undo: each receipt.

- **LIVE, five corrections of January 1:** 220 statewide lists gave way to the college's own (#6134; **DECIDED** `d-statewide-objectives-give-way-to-own-s881`), 21 lists at the Los Angeles colleges (#6152; **DECIDED** `d-lead-in-or-form-line-is-no-outcome-s881`), College of San Mateo's 84 older rows (#6153), the broken dash in three of the state's titles (#6159), and 431 lists at 14 colleges that showed a line break as `\n` (#6139, #6162). **NEXT, by its own apply, with one live SELECT:** Palomar's 194 lists of objectives that stand as SLOs too (#6145).

- **NEXT, first: two colleges that show a neighbor's outlines,** from a public list both serve. Crafton Hills holds 166 rows for 83 courses that are San Bernardino Valley's (load 44522694613), and Santiago Canyon 498 rows for 250 courses that are Santa Ana's (load 44285667921; 22 courses show them today). Each gets its correction, and the reader a guard.

- **NEXT, reads:** San Bernardino Valley's 893 outlines on the list it shares (Sam, January 1: `r-read-san-bernardino-valley-outlines-sam-2027-01-01`); a course that takes its college's outline under another code of the same title (about 300 on Active programs, `claude/same-title-outlines-s881`); fresh indexes at the colleges the plan names; and the count Cerritos got, for the courses no reread reaches. **On Sam's word:** Gavilan's 29 outlines, and the state's C-ID descriptors for 2,206 courses with no objectives (not known to print any).

- **Outlines on their own course:** 847 rows left another course's page (#6014, #6019; #6096, #6099, undo: `kb/migrations/2026-12-31_s881_own_course_rollback.sql`), and one outline that names several courses loads for each (#6021, flag `family_outline`).

From *Waiting on the college*: **No public source found** for 135 courses at Santa Ana, 125 at Grossmont, 92 at Cuesta (#6148).

From *Nothing to read*: Compton's and Calbright's guest lists are empty (recheck January 7).

## Moved from the lane (S881, sixteenth checkpoint)

The lane's paragraphs as they stood on January 1, 2027, before 8:16 AM PT.

- **Two notes leave a record by themselves:** *prints no outcomes*, once it holds some (`beside_outcomes()` in `kb/reader_notes.py`, #5960), and *shortened*, once it is filed from another page (`other_page`, #5985, #6009).

- **LIVE, the night into January 1:** renamed courses take the outline on file under their newer code, 1,560 rows (flag `renamed_outline`; #6102, #6111). Three rounds of rereads: 336 rows at six colleges (#6106), 292 at 21 (#6124) and 845 at five (#6143). San Diego's three colleges share one list of objectives, 235 rows (flag `listed_by_sister_college`, #6104). The Los Angeles library: 62 lists (#6123). **Cañada:** 307 SLO lists from its reports of December 2018, confidence 25 to 55 (flag `slo_report_2018`, #6144). **Grossmont:** both lists for 132 courses, from its Word outlines (flag `word_outline_read`, #6146). **Palomar:** 160 SLO and 229 objective lists, from outlines our index had passed over (#6147). **Foothill, Laney and Santa Ana:** 69, 31 and 22 courses from outlines not read for them before; 78 SLO lists at Laney from its fall 2025 sheet (#6148). Undo: each receipt.

- **NEXT: six applies, held since 2:56 AM PT, January 1,** because the apply workflow's access token is refused (run 53128444733, *401*). Only Sam can renew it. Then one at a time, each with one live SELECT: (1) #6120's, by its failed job run again (**DECIDED** `d-statewide-objectives-give-way-to-own-s881`). (2) Los Angeles (#6131, 21 rows; **DECIDED** `d-lead-in-or-form-line-is-no-outcome-s881`: the form's lead-in and its word to the writer are no outcome). (3) College of San Mateo's 84 older rows (#6137). (4) Three of the state's titles with a broken dash (#6138). (5) 432 lists at 14 colleges that show a line break as `\n` (#6139): **until it has run, no load for the Coast district and no new read of the other eleven.** (6) Palomar's 194 lists of objectives that stand as SLOs too (#6145).

- **NEXT, records and reads:** the receipts of these seven loads (#6150, open); El Camino's SLO reports (91 courses) and a fourth round, 118 outlines at eleven colleges, being read (Gavilan's 29 wait on Sam); fresh indexes at the colleges #6147 names; seven San Mateo outlines (#6136); and, for the courses no reread reaches, the count Cerritos got (the plan). **On Sam's word:** the state's C-ID descriptors, for 2,206 courses on Active programs with no objectives; whether they print objectives is not known.

From *Course objectives, collected with every SLO read*: 898 rows at 72 colleges. `public.add_statewide_objectives()` adds where a course has none. **Written, not live:** it also takes a statewide row away where the college's own list stands (220 rows; #6120, the first apply below). **NEXT after it:** the nightly run.

From *Waiting on the college*: Southwestern and San Bernardino Valley, whose letters, with Los Rios's, are with Sam; 52 at El Camino and 22 at Foothill (#6148).

## Moved from the lane (S881, fifteenth checkpoint)

The lane's paragraphs as they stood on January 1, 2027, before 5:54 AM PT.

- **Nothing to read:** San Diego Continuing Education prints no course outcomes (its 198 outlines are live with their objectives); Compton's and Calbright's guest lists are empty (recheck January 7); MiraCosta and Pasadena stand as they were.

- **LIVE, the night into January 1:** renamed courses take the outline on file under their newer code, 1,560 rows in three loads (flag `renamed_outline`; #6102, #6111); no program page changed, for its record prints the newer code. Three rounds of rereads: 336 rows at six colleges (#6106), 292 lists at 21 (#6124), and 845 lists for 432 courses at College of San Mateo, Sierra, Butte, Napa Valley and the Sequoias. San Diego's three colleges share one list of objectives: 235 rows (flag `listed_by_sister_college`, #6104). The Los Angeles library gives 62 lists (#6123): of its 6,536 courses on Active programs, 277 lack SLOs and 240 objectives. The outline form's headings left 12 lists at Santa Ana and Santiago Canyon (#6110, #6114).

- **NEXT: a queue of applies, held since 2:56 AM PT, January 1,** because the apply workflow's access token is refused (run 53128444733, *401*; nothing changed live). Only Sam can renew it; loads go on, except at the colleges of (5). Then one at a time, each with one live SELECT: (1) #6120's, by its failed job run again. **DECIDED** `d-statewide-objectives-give-way-to-own-s881`: the state's list leaves where the college prints its own. (2) Los Angeles (#6131, 21 rows). **DECIDED** `d-lead-in-or-form-line-is-no-outcome-s881`: the form's own beginning (*the student will be able to:*) and its word to the writer are no outcome. (3) College of San Mateo's 84 older rows (#6137). (4) Three of the state's titles with a broken dash (#6138). (5) 432 lists at 14 colleges that show a line break as `\n` (#6139, which says when their loads and new reads wait). Also open: seven San Mateo outlines (#6136 names them), public outlines for MiraCosta, Cañada, Skyline and Palomar, and the count Cerritos got for the courses no reread reaches (the plan).

- **A short read adds to a college's full read and never stands for it** (the Commons card, #6105; the loader, #6111). A reread asks too for courses only the State's list names (#6104). The reader stops at the first refusal or sign-in page on 22 more hosts (#6107, #6112).

- **A load posts only what a college lacks** (`kind=missing` in `.load`, #5992; `missing_slo` where the outlines print no objectives, #6051). The SLO list a page shows stays the one it shows, every skip is named, a page's newest read speaks for it (#6046), and a college's own objectives take the statewide outline's place. Each row carries a flag and a confidence (#5999).

- **Outlines on their own course:** 678 rows at nine Los Angeles colleges (#6014, #6019) and 169 at 15 colleges (#6096, #6099; undo: `kb/migrations/2026-12-31_s881_own_course_rollback.sql`) left another course's page, and one outline that names several courses loads for each (#6021, flag `family_outline`).

- **Source links open pages meant for readers** (#5993): a report is linked only where its college's list marks it public (`outline_links.js`, by `kb/_build_outline_links.py`; eight more colleges, #6050), an eLumen source links the college's public page, and a report no list covers is named without a link.

- **Waiting on the college:** Los Rios (4,249 courses; its robots.txt closes the outline site, #6052), Southwestern and San Bernardino Valley, whose three letters are with Sam; Taft, asked about December 11, and Cerritos's and Cerro Coso's own share (#6100); San Francisco; Feather River; Evergreen Valley, whose objectives sections are empty. Hartnell prints none.

**Monterey Peninsula's catalog (COBIx on #3358, comment 8122228028, Dec 27):** the reader skips `catalog.mpc.edu`, listed in `kb/reference/blocked_hosts.json` since Dec 8; asked by hand under the CPL Initiative's name, it answered. **NEXT:** Sam or COBIx says whether the host may leave the list, then one free capture mends both chemistry records (36656, 39344; `hunt-programs-mpc-catalog-challenge-s878n`).

From *Course outlines and the guest road*: Its first offer, San Diego City, has 283 opened outlines that print no SLOs.

From *the missing pieces run*: (December 30; rounds 23 and 24 filed about 16 since).

## Moved from the lessons document at S881's ninth checkpoint (December 31, 2026)

The two sections below stood in [`program_requirements_harvest_lessons`](program_requirements_harvest_lessons.md), and moved here word for word when that file passed its size.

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

## Moved from the lane (S881, eighteenth checkpoint, January 1, 2027)

As it stood on January 1, 2027, before 1:15 PM PT. Every load it names is live, and so is Palomar's correction. Its links are written from the lane's folder, `docs/reference/lanes/`.

Compton's is too (its own search: read January 1);

and the next line's. **NEXT, by its own apply, with one live SELECT:** Palomar's 194 lists of objectives that stand as SLOs too (#6145).

- **NEXT, loads, one at a time:** `host=same_title_outlines` (#6170), the college's own outline of the same title under another code (flag `same_title_outline`; two levels of one title never share): its run of January 1 posted nothing (856 lists, over the ceiling of 540), so the plan is made again (`claude/same-title-plan-again-s881`). Then 194 SLO and 243 objective lists for 248 courses at Santa Ana, Cuesta, Rio Hondo, San Joaquin Delta and Saddleback, from outlines older lists had passed over (#6177); three rows at Siskiyous (run 53171442589); and **Compton's 530 outlines,** from its public list, found January 1 (compton.curriqunet.com, run 53173824932): 490 print SLOs and all print objectives; 491 courses on Active programs have none of their own. A *Lecture* or *Lab* label before each item leaves first (`claude/lecture-lab-labels-s881`).
- **NEXT, reads:** San Bernardino Valley's 989 outlines are read (`r-read-san-bernardino-valley-outlines-sam-2027-01-01`; #6181, open): SLOs for 187 courses and objectives for 987, to load next. Then the count Cerritos got, for the courses no reread reaches. **On Sam's word:** Gavilan's 29 outlines, and the state's C-ID descriptors for 2,206 courses with no objectives (not known to print any).

- **A neighbor's outlines, from a list two colleges share.** Crafton Hills is right again (9:06 AM PT, January 1): its own lists for 82 courses are in (168 rows, #6165), and 166 rows of San Bernardino Valley's are gone (#6172). Santiago Canyon: 498 rows of Santa Ana's are gone and ten of its own stand (#6169, #6178); 12 courses on Active programs then hold nothing (`hunt-courses-santiago-canyon-12-not-on-own-list-s881`, January 15). A read takes only the rows its list names for the college (#6173, `kb/outline_colleges.py`).
