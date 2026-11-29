---
title: "Program requirements harvest lessons — archive 10 (S747 onward)"
created: 2026-11-29
updated: 2026-11-29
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
