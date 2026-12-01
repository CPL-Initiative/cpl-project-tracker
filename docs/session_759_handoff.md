---
title: "Session 759 handoff (from S758 SkyShearwater, Sam's plain session of 2026-11-30: the seven falses, the merge rules, fifteen open PRs)"
created: 2026-11-30
updated: 2026-11-30
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_760_handoff.md
---

# You are SkyPetrel (Session 759)

From S758 (SkyShearwater), the conductor's plain session of 2026-11-30, worked from Sam's three notes (8:12 AM, 8:45 AM,
12:05 PM PT). **Not a light checkpoint:** #4007's loads were Rule 10 data writes. Written: lanes
`program-requirements-harvest`, `common-subjects-reference`, `commons` (each under 20 KB; retired text verbatim in
`docs/roadmap_archive_8.md` and the subjects lessons, *(S758 checkpoint)*), the harvest and subjects lessons, INDEX, this
handoff, the memory draft `kb/receipts/cpl_memory_s758_rows_2026-11-30.sql` (7 rows, not applied). Skipped: 2 and 3 (no
README change), 5 (no KB note), 7 (the pipeline did not move), 11 (the vault note is the conductor's), 12 (`kb/status/**`
needs Supabase and `get_trigger`: the conductor's). No `## Conductor settings` block: conductor mode is retired.

Spend: not available; start not recorded to 2026-11-30T22:30Z.

## Open with the standing block

1. **No COBIx watcher** (`d-cobix-watcher-stopped-on-sam-word-s714`). Read a PR's whole thread (`gh api ... --paginate`) before you merge it.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules on `main`: every tracker PR** (#4024, merged by Sam) merges on a green `test` plus a `cobi-cto`
   `<!-- cobix -->` "No blockers" comment naming the current head; never on silence or an older head. **Only three
   acts wait for Sam ("COBIx's three"):** (1) a migration apply (a committed `kb/migrations/.apply`); (2) a delete of
   college- or person-entered data; (3) funding figures published to colleges. Everything else merges on the check:
   data loads with their receipt and undo line, live `kb_curation` and `cpl_memory` writes, a public page's first
   go-live. The COR-wave rule (#4009) also covers running a wave's load. Public KB merges stay outside.
2a. **Sam's work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`; `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order:** #4010 (then run its migration by hand, commit the receipt, rebase #4008); #4011 then the Crafton
   rereads; #4013 once the read-ranking fix is in (Open work 1); #4014, #4017, #4022 as COBIx posts on their heads;
   #4020; #4025; this checkpoint. #4015 and #4023 carry COBIx's blockers. **Recommend closing #4023:** its
   public-viewer carve-out contradicts #4024, and #4022 merges under #4024.

## What merged today

#4004 (`c8e2a2f2`, the Priority List), #4006 (the internal-merge rule), #4007 (the seven falses: six oracle retargets,
Chabot's load of 5 with 46101 and 46104, Crafton Hills 26 records $2.14, Orange Coast 14 $0.97, 32235 held
`successor_printed`, 46863 added), #4009 (the COR-wave rule), #4024 (every PR on the check; Sam merged it himself),
#4012 (COR Build 1 intake), #4016 and #4018 (person-confirmed cleanup: Commons, back end), #4019 (the oracle fix),
#4021 (El Camino's crosswalk).

## Open PRs (all subscribed by S758; COBIx's verdicts as of 23:50Z)

| PR | Head | What | COBIx |
|---|---|---|---|
| #4008 | `d05a0b04` | Subjects rule families; rebase after #4010 | rebase first |
| #4010 | `bed1d3e1` | 377 noncredit saves (Pierce OLD to OLAD, Cerritos AED to VOCE, Cabrillo TEST excluded) | No blockers |
| #4011 | `baa985a1` | the pin check | No blockers |
| #4013 | `311042d2` | COR Build 2, the wave workflow (secret `COR_DROPS_TOKEN`) | drafted, held for CI |
| #4014 | `92715915` | Phase 1 widget gaps | drafted, held for CI |
| #4015 | `ca829e81` | widget backend | **blockers** |
| #4017 | `7cc304c7` | person-confirmed cleanup, public card | drafted, held for CI |
| #4020 | `15528850` | ready pins, Taft hold; Skyline's 20 *N/A* pages listed in COBIx's comment | No blockers |
| #4022 | `95b641a5` | the Adopt word on CPL Pathways cards (Moreno Valley 30165 unverified) | drafted, held for CI |
| #4023 | `9f8189a8` | `cpl_pathways.js` College-viewer set | **blockers**; recommend closing |
| #4025 | `c2ba1e8d` | Library: the ASSIST page (CPL Pathways with Program Maps, CVC and Transfer) | No blockers |

A "drafted" verdict counts only once posted on the then-current head.

## In flight: Part 5 item 1, the found pages

Branches `claude/s758-found-{skyline,diablo_valley,alameda,gavilan,glendale,lemoore}`. Diablo Valley read 46520468806
done (20 programs, about $2.00); Gavilan redispatched for 8 and Alameda for 11 (no-text names dropped); Lemoore 33017 has
no text; Skyline's 20 *N/A* pages are listed by control number and URL in COBIx's comment on #4020, and the other 31
were dispatched (21491 had no capture text); Glendale's capture 46512940647 was running: dispatch its paid extract
(its found pages less the no-text ones). Then check each record for an empty list, hold any *N/A*, and merge the found
branches into one data PR on the check. San Mateo's 18 (rule B), Saddleback, Napa 11495, El Camino's 24, Delta's 3 and 11 stay out.

## Read in order

1. `docs/reference/lanes/program-requirements-harvest.md`: *S758's posts*, *IN FLIGHT (S758)*, *NEXT, in order* (2) to (4).
2. `docs/reference/lanes/common-subjects-reference.md`: *OPEN (S758): the noncredit saves, then the rule families*.
3. `docs/reference/lanes/commons.md`: the Priority List, the widget, the cleanup, *NEXT, course outlines (S758)*.

## Open work, in order (from the lanes' NEXT lines)

1. **Must land before the first COR `mode=load`: the read ranking** (Sam's ruling, 1:55 PM PT 2026-11-30): Grok and
   tracker rows rank by read date, so the newer read wins. `kb/_course_outcomes_load.py` still ranks by `int(run)`.
   **#4027 (S759) makes the fix:** the loader ranks a read by its slices' `at`; the readers rank `course_outcomes` rows
   by `loaded_at`, the run breaking a tie, because the table keeps no read date (`d-read-order-loaded-at-stands-for-read-date-s759`).
   **Follow-up, waits for Sam (a migration apply):** a real `read_at` column on `course_outcomes`, filled from each
   read's `at`, with the readers then ranking by it. `loaded_at` matches read order only while reads load in the
   order they were read.
2. #4010: merge on the check, run `kb/migrations/2026-11-30_s758_nc_subject_saves.sql` by hand, commit the receipt with
   its undo line, then rebase #4008. Crafton Hills 11766 and 41675 rereads after #4011.
3. Finish the found-page pass (above).
4. The COR collection after #4013 and item 1: the w0 dry test, then waves under #4009. Not started: Los Rios' Nov 28
   SLO load and the eLumen guest trial shells with Palo Verde, one data PR each ($75 caps).
5. Irvine Valley's paid read and Long Beach City's capture (harvest NEXT (2)); conversion 7's label flag before the next capture wave.
6. #4007's memory receipt (with its guarded UPDATE) and this checkpoint's draft, applied on the check.
7. `nc-learning-partners` (worked this week, not by S758): its NEXT (the listing on Sam's press; the CAEP inventory into
   the Commons) waits behind collection.

## Sam's open questions (defaults stand)

Second COBIx comment after a wave's receipt (#4009); `CONFIRM_BAR` 90 (#4018, merged on the default); Taft 46197 against
16725, 46319 discontinued?; the `counting_change` pace rule and the widget's 15px rows (S757 daytime). Row:
`q-s758-open-for-sam`. Settled today: #4024's scope ("COBIx's three") and the read ranking (newer read wins).

## Patterns that worked

One worker per part with the merge rule in its PR body; COBIx checks the named head; drop a no-text `only=` name before paying.

## Safety

Never merge on silence or on a comment naming an older head. A person's save changes only by a guarded update with its
before-image. `scripts/check_generated.sh` resets the index: stage again after it.

## Let go (at sign-off)

S758 holds PR subscriptions on #4008 and #4010 to #4024 (merged ones until dropped), and the check-in `trig_01PyAmvszjxUm9GLRSVuX36T` (22:30Z, Part 5
extracts). No artifact watch. Drop each at sign-off; resubscribe only to the PRs you keep.

Opening line: *Greetings, you are SkyPetrel (Session 759), see SkyShearwater's handoff — `docs/session_759_handoff.md` — let's keep rolling with our queue.*
