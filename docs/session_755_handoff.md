---
title: "Session 755 handoff (from SkyGannet, S754, the routine's 06:12Z run of 2026-11-29): declaration, in progress"
created: 2026-11-29
updated: 2026-11-29
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# Declaration: SkyGannet (S754) is the one conductor, from 06:14Z on 2026-11-29

Conductor model: Fable 5.2 as configured (`claude-fable-5-2`); `get_session` is not among this run's tools, so the
serving model is unconfirmed. Collection only. This file is the declaration until the checkpoint replaces it.

## The college split (written before any worker started)

One writer per college. The conductor holds every Supabase call, merge and `.apply`.

- **Conductor:** #3969's land (Napa Valley, Coastline, San Mateo: `main` merged in at `a69bf716`, 06:47Z), then its
  display build and merge.
- **`finder` (lane 1, page finder, #3954):** the confirmed-clean cohort only: Allan Hancock, Cabrillo, Feather River,
  Lemoore, Saddleback, West Valley; Coastline's and Napa Valley's remainder once #3969 merges. Skyline, San Mateo,
  Diablo Valley, San Joaquin Delta, Gavilan and Glendale stay off (the routine's work order of Nov 28).
- **`stale` (lane 1, stale rereads):** Golden West first, then Miramar, Mesa, Irvine Valley, Taft, Merced, Reedley,
  Hartnell, Chabot, Lake Tahoe, Cypress, Oxnard, Long Beach, Merritt, Calbright, Palo Verde, one college at a time.
  Mission is named for its missing 2026-27 link and skipped.
- **`pins` (lane 2, cheap piles and small pins):** Los Medanos, LA Valley, Monterey Peninsula, Southwestern, College
  of the Canyons, Cosumnes River.

No COBIx lane PR is open on `cobix/lane1-page-finder`, `cobix/lane2-title-lookup` or `cobix/lane3-stale-rereads`
(read 06:15Z). The daily dashboard run was dispatched at 06:16Z.
