---
title: "Session 758 handoff (from the CPL Queue routine's 06:12Z run of 2026-11-30, S757 night: stub, written at the start)"
created: 2026-11-30
updated: 2026-11-30
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# You are SkyShearwater (Session 758)

Conductor model: Fable 5.2 as configured (`claude-fable-5-2`); `get_session` and `list_sessions` were not among this
run's tools, so the serving model is unconfirmed.

**STUB, written at 06:17Z 2026-11-30 before any worker started. The checkpoint replaces it.**

From the CPL Queue routine's 06:12Z run of 2026-11-30 (S757 night). Handoff 757 names SkyPuffin (S757), and Sam's
Commons side session (#3998) carries that name, so this run is **S757 night** and its branches are `claude/s757n-*`.

## The side session (#3998, declared scope)

#3998 is a declared Commons side session, held for Sam. This run stays off `commons_front.js`, `commons_eta_clock.js`,
`commons_program_records.js`, `kb/_build_commons_status.py`, `kb/_build_commons_data_status.py`,
`kb/_collected_first_listed.py`, `scripts/queue_status.py`, `.github/workflows/harvest-gap-census.yml`,
`kb/status/commons_history.json`, `kb/status/collected_first_listed.json`, the `counting_change` marks in
`kb/status/program-requirements.json`, and their tests. It does not merge, port or close #3998.

## The college split (written before any worker started)

One writer per college. The conductor holds every Supabase call, every load and reread dispatch, and every merge.

- `finder` (work order 1): Allan Hancock (read 46254428490 on `claude/s754-finder-paid`), Coastline, Napa Valley.
- `stale-a` (work order 3): Irvine Valley, Cypress, Long Beach.
- `stale-b`: Reedley, Chabot, Oxnard, Calbright.
- `stale-c`: Lake Tahoe, Merritt, Palo Verde.
- `pins` (work order 4, the cheap piles): LA Valley and Monterey Peninsula (the stale parked tags), Southwestern,
  Cosumnes River; the Spend line.
- `lookup` (work order 2): the title-and-award lookup's per-college self-test; it writes to no college.
- Not this run's: El Camino, Diablo Valley, Los Medanos, Citrus, Mission, Taft and Hartnell (the plain session's, handoff
  757); Skyline, San Mateo, San Joaquin Delta, Gavilan and Glendale (off); Saddleback (its repeat window).
- No COBIx lane PR is open; the `cobix/lane1-*` and `cobix/lane2-*` branches date from Nov 28.
