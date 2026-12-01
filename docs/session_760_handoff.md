---
title: "Session 760 handoff (from S759 SkyPetrel: Sam's evening session of 2026-11-30 and the routine's 06:12Z run of 2026-12-01)"
created: 2026-12-01
updated: 2026-12-01
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 760 handoff (in progress; this file declares the running session)

Conductor model: Fable 5.2 as configured; `get_session` is not among this run's tools, so the serving model is not confirmed.

The routine's 06:12Z firing of 2026-12-01 took the queue as S759 (SkyPetrel) at 06:45Z. Sam's evening session ran
under the same number (#4027, #4030, #4031, #4032), stopped at about 03:11Z and wrote no handoff, so this handoff
covers both. Found at the start: no open `cobi-cto` lane PR (the `cobix/lane1-*` and `cobix/lane2-*` branches date from
Nov 28), no pause line, the daily dashboard run already good for Dec 1, no to-do marked done since Nov 30. `test` is red
on `main` since `32f58e0b`; #4032 is the fix and waits on COBIx's check.

## Conductor settings

Collection only. One conductor, one writer per college. Workers on Fable 5.2; high effort for a worker that writes
shared data. $40 per college per run on the estimate; about $750 for the day.

## College split (written before any worker started)

| Lane | Worker | Colleges | Work |
|---|---|---|---|
| Found pages | s759-found | Skyline, Diablo Valley, College of Alameda, Gavilan, Glendale, Lemoore | finish S758's found-page pass on `claude/s758-found-*`; one data PR |
| Stale rereads | s759-stale | Irvine Valley, Long Beach City, Crafton Hills | Irvine's paid read, Long Beach's capture and read, Crafton Hills 11766 and 41675 |
| Title-and-award lookup | s759-lookup | Mt. San Antonio, Butte, Rio Hondo, Foothill, Victor Valley, Fresno City, Norco | free captures in that order; a paid read only where the live self-test shows false 0 |
| Cheap piles | s759-cheap | Los Medanos, Los Angeles Valley, Monterey Peninsula | Los Medanos' four units gaps by reconcile; the stale parked tags; the Spend line and page counts |

Not worked tonight: the brief's repo slimming and the COR waves (the routine's cost rules keep tooling out of a
conductor run, and the brief holds the first wave load behind slimming item 1); conversion 7's label flag; San Mateo,
Saddleback, West Valley, Napa 11495, El Camino's 24, Delta's 3 and 11; Mission (needs its 2026-27 catalog link).

## Done by the conductor

- **Memory receipts applied (06:55Z, `execute_sql`, each as committed):** `cpl_memory_s758_seven_falses_rows` (4 rows and
  the guarded update: `d-chabot-load-held-s757n` is superseded by `d-chabot-load-cleared-s758`; before-values `proposed`,
  null), `cpl_memory_s758_rows` (7), `cpl_memory_s758_every_pr_rule`, `cpl_memory_s758_cor_wave_rule`,
  `cpl_memory_s758_merge_rule` (1 each). Each file's ROLLBACK comment is the undo. Three summaries are dated as
  written: the Pierce row says the #4010 migration is not applied (#4030 applied it), the read-ranking row says the
  loader still ranks by run number (#4027 fixed it), and the COR-wave row predates the every-PR rule.
- #4032 updated from `main` once (head `5609da91`) and COBIx asked for its check at 06:18Z.

## Cheap piles (worker s759-cheap, reported 07:40Z)

- **Los Medanos' four units gaps are gaps noted; nothing changed.** 01531, 30466, 32029 and 32030 are local degrees
  whose pages print "Units: 60.0" and the major (24, 29, 18, 18 to 20) with no general education figure and no
  electives rule; S602's read of the catalog's own pages gives "at least 24 units", so no printed figure reaches 60
  (`d-list-minimum-units-refused-s748` applies). The worker could not open the page text (the run artifact and the
  catalog host are refused from a session), so this rests on the records' notes and S602's read. 32029 also fails
  coverage on POLS and PSYC.
- **#4035** (`9843a7f2`): the stale parked tags, with the guard test ported from `claude/s757n-pins-parked`.
- **#4036** (`64c6d804`): the spend figures rebuilt from committed run accounts; three Nov 29 rows (Delta $0.82 and
  $0.37, El Camino $0.45) were added by hand from their PRs' summaries, which COBIx was asked to weigh.
- **Page counts were not refreshed:** no census run exists on or after Nov 30; they need `harvest-gap-census.yml` on `main`.

Spend (estimate, extraction runs' committed accounts only): Nov 28 $0.91; Nov 29 $8.02; Nov 30 $14.14 ($11.83 on
`main`, $2.31 on unmerged branches); Dec 1 not counted. All collection; curation and infrastructure have no committed
account. It leaves out every session's own model use and billing totals.

## Stale rereads (worker s759-stale, reported 08:00Z; counts confirmed live by the conductor at 08:02Z)

| College | PR | Head | Paid | Result |
|---|---|---|---|---|
| Irvine Valley | #4037 | `c6201b61` | $2.39 (read 46590378324, 26 programs) | 11 new loaded (receipt `..._college_irvine_valley_46591738792.json`), 13 replaced (`..._reread_irvine_valley_46592113244.json`); keep-better restored 18364; 16 of 171 still missing |
| Long Beach City | #4038 | `dbda274d` | $0.15 (read 46592079970, 3) | 2 replaced, 45849 and 45949 (`..._reread_long_beach_city_46596683237.json`); 02686 not sent: its capture address is the catalog's home page; 23 of 391 missing |
| Crafton Hills | #4039 | `2bf7b736` | $0.17 (read 46594911879, 2) | 11766 replaced (`..._reread_crafton_hills_46598395206.json`); **41675 held**: its own-page read fails coverage (ANTH 107 against ANTHRO 107), the filed record from the sibling page passes and keep-better kept it; the read is at `kb/program_requirements_college/crafton_hills/held_for_person/41675.json` |

For the next reader of #4039: the read used `force=11766,41675` because S758's retarget made both read as already
filed (the reason is in the PR), and the PR loosens two S758 tests that pinned the hand-retarget marks: check that
change before the merge. Keep-better ran from the receipts' before-rows, with no live read. The 26 Crafton Hills
found-page records of #4007 have no load receipt on `main`. The three PRs rewrite the same `kb/status/` files and will
conflict with each other: merge one, then merge `main` into the next and regenerate.

Glendale: the routine's work order of Nov 28 keeps Glendale off; the Nov 30 brief, written later, asks for its paid
extract, and the found-pages worker ran it under the brief (12 records, live).
