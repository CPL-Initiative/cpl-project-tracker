---
title: "Session 759 handoff (from S758 SkyShearwater, Sam's plain session of 2026-11-30: the seven falses, the merge rules, fifteen open PRs)"
created: 2026-11-30
updated: 2026-11-30
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# You are SkyPetrel (Session 759)

From S758 (SkyShearwater), the conductor's plain session of 2026-11-30, worked from Sam's three notes (8:12 AM, 8:45 AM,
12:05 PM PT). **Not a light checkpoint:** #4007's loads were Rule 10 data writes. Written: lanes
`program-requirements-harvest`, `common-subjects-reference`, `commons` (each under 20 KB; retired text verbatim in
`docs/roadmap_archive_8.md` and the subjects lessons, *(S758 checkpoint)*), the harvest and subjects lessons, INDEX, this
handoff, the memory draft `kb/receipts/cpl_memory_s758_rows_2026-11-30.sql` (6 rows, not applied). Skipped: 2 and 3 (no
README change), 5 (no KB note), 7 (the pipeline did not move), 11 (the vault note is the conductor's), 12 (`kb/status/**`
needs Supabase and `get_trigger`: the conductor's). No `## Conductor settings` block: conductor mode is retired.

Spend: not available; start not recorded to 2026-11-30T22:30Z.

## Open with the standing block

1. **No COBIx watcher** (`d-cobix-watcher-stopped-on-sam-word-s714`). Read a PR's whole thread (`gh api ... --paginate`) before you merge it.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules on `main`:** the internal-merge rule (#4006: a signed-in Commons page merges on green `test` plus a
   `cobi-cto` `<!-- cobix -->` "No blockers" naming the current head; unclear is public) and the COR-wave rule (#4009: a
   wave PR loads, commits its receipt with its undo line and merges on the same check). **Pending, Sam merges:** #4023
   (`cpl_pathways.js` internal for a College-viewer change) and #4024 (every tracker PR merges on green `test` plus
   COBIx's check; Sam: *"yes, that was my ruling"*; the merge button only: an `.apply`, a push load, a delete or a live
   `kb_curation` or `cpl_memory` write still needs Sam). Until #4024 is on `main`, everything else waits for Sam.
2a. **Sam's work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`; `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order:** #4024, #4023 then #4022; #4010 then #4008 (rebased); #4011 then the Crafton rereads; #4012 then #4013;
   #4014 then #4015; #4016 to #4018; #4019, #4020, #4021; this checkpoint.

## What merged today (Sam)

#4006 (the internal-merge rule), #4004 (`c8e2a2f2`, the Priority List with the number rail and the Open-bot allowlist),
#4007 (21:28Z; the seven falses: six oracle retargets, Chabot's load of 5 with 46101 and 46104, Crafton Hills 26 records
$2.14, Orange Coast 14 records $0.97, 32235 held `successor_printed`, 46863 added), #4009 (21:28Z, the COR-wave rule).

## Open PRs (all subscribed by S758; each body names its merge rule)

| PR | Head | What | Merge |
|---|---|---|---|
| #4008 | `d05a0b04` | Subjects rule families; rebase after #4010 | Sam |
| #4010 | `5ea60e71` | 377 noncredit saves (Pierce OLD to OLAD, Cerritos AED to VOCE, Cabrillo TEST excluded) | Sam, then he runs the migration |
| #4011 | `baa985a1` | the pin check (COBIx: no blockers) | Sam |
| #4012, #4013 | `dc96e23a`, `5ec03b71` | COR Build 1 intake, Build 2 workflow (needs `COR_DROPS_DEPLOY_KEY`) | Sam |
| #4014, #4015 | `74334c37`, `56ddef5a` | Phase 1 widget gaps, backend | #4014 internal: awaits COBIx's re-check; #4015 Sam |
| #4016, #4017, #4018 | `13ab9a33`, `ef689b9f`, `97e48f81` | person-confirmed cleanup: Commons, public card, back end | Sam |
| #4019, #4020, #4021 | `b1ba2723`, `15528850`, `6fd8d334` | oracle fix; ready pins and Taft hold; El Camino crosswalk | Sam |
| #4022 | `61c54e75` | the Adopt word on CPL Pathways cards (Moreno Valley 30165 unverified) | after #4023: green + COBIx |
| #4023, #4024 | `9f8189a8`, `ef99cf05` | the two merge rules | Sam |

## In flight: Part 5 item 1, the 108 found pages

Branches `claude/s758-found-{skyline,diablo_valley,alameda,gavilan,glendale,lemoore}`. Diablo Valley read 46520468806
done (20 programs, about $2.00); Gavilan redispatched for 8 and Alameda for 11 (no-text names dropped); Lemoore 33017 has
no text; Skyline dispatched about 22:17Z for 32; Glendale's capture 46512940647 was running: dispatch its paid extract
(its found pages less the no-text ones). Then check each record for an empty list, hold any *N/A*, and merge the found
branches into one data PR for Sam. San Mateo's 18 (rule B), Saddleback, Napa 11495, El Camino's 24, Delta's 3 and 11 stay out.

## Read in order

1. `docs/reference/lanes/program-requirements-harvest.md`: *S758's posts*, *IN FLIGHT (S758)*, *NEXT, in order* (2) to (4).
2. `docs/reference/lanes/common-subjects-reference.md`: *OPEN, Sam merges (S758)*.
3. `docs/reference/lanes/commons.md`: the Priority List, the widget, the cleanup, *NEXT, course outlines (S758)*.

## Open work, in order (from the lanes' NEXT lines)

1. The merges above, then the data each unblocks: Crafton Hills 11766 and 41675 rereads after #4011; #4008's rebase after #4010.
2. Finish the found-page pass (above).
3. The COR collection after #4012 and #4013: the w0 dry test, then waves under #4009. Not started: Los Rios' Nov 28 SLO load and the eLumen guest trial shells with Palo Verde, one data PR each for Sam ($75 caps).
4. Irvine Valley's paid read and Long Beach City's capture (harvest NEXT (2)); conversion 7's label flag before the next capture wave.
5. #4007's memory receipt (with its guarded UPDATE) waits for Sam to apply.

## Sam's open questions (defaults stand)

Second COBIx comment after a wave's receipt (#4009, #4024); the 14-digit Grok `read_run` ranking (#4012); a go-live
carve-out in #4024; `CONFIRM_BAR` 90 (#4018); Taft 46197 against 16725, 46319 discontinued?; the `counting_change` pace
rule and the widget's 15px rows (S757 daytime). Row: `q-s758-open-for-sam`.

## Patterns that worked

One worker per part with the merge rule in its PR body; COBIx checks the named head; drop a no-text `only=` name before paying.

## Safety

Never merge on silence or on a comment naming an older head. A person's save changes only by a guarded update with its
before-image. `scripts/check_generated.sh` resets the index: stage again after it.

## Let go (at sign-off)

S758 holds PR subscriptions on #4008 and #4010 to #4024, and the check-in `trig_01PyAmvszjxUm9GLRSVuX36T` (22:30Z, Part 5
extracts). No artifact watch. Drop each at sign-off; resubscribe only to the PRs you keep.

Opening line: *Greetings, you are SkyPetrel (Session 759), see SkyShearwater's handoff — `docs/session_759_handoff.md` — let's keep rolling with our queue.*
