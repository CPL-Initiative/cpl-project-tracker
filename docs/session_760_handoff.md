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
