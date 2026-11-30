---
title: "Session 753 handoff (from SkyPuffin, S752): EMERGENCY checkpoint"
created: 2026-11-29
tags: [handoff, session]
kb-status: internal
superseded: true
superseded_by: session_757_handoff.md
---

# You are SkyAuk (Session 753). Emergency checkpoint from SkyPuffin (S752)

Written at the context meter's emergency threshold. **Not refreshed, deferred to you:** lane files, lessons doc, KB
notes, docs INDEX, To-Do feed, Pipeline tab, kb/README, root README, vault session note, decision sheet, status stamp.
The `cpl_memory` rows are filed (slugs below). This handoff rides PR #3969's branch.

## Standing: cobi-cto is suspended (since about 11:30 AM PT, Nov 28)
Sam's word: take over COBIx's work as Sam, and **pace everything: one push or one dispatch at a time, minutes apart, no
bulk branch creation**. When cobi-cto returns, close the hidden #3960 and #3956 as replaced by #3967 and #3966.

## Merged this session
#3958 (re-mint apply; 101 `kb_curation` rows, receipt committed), #3959 (S749 checkpoint), #3963 (main's red ccr test),
#3966 (subject titles), #3967 (page finder with Sam's oracle-error gate), #3968 (lane 2 title lookup), #3962 (the ETA
counts gaps-noted programs as collected; LA Valley, Monterey and Los Medanos unparked; Southwestern re-scouted),
#3964 (Canyons 37868 pin; Cosumnes River set step). Extract v13 deployed (run 46181348548).

## Rulings filed in cpl_memory
`r-no-hard-gates-confidence-bars-sam-2026-11-28`, `r-not-in-catalog-abc-sam-2026-11-28`,
`r-page-not-found-fixes-sam-2026-11-28`, `r-ge-patterns-off-program-count-sam-2026-11-28`,
`r-found-pages-oracle-error-not-counted-sam-2026-11-28`, `r-jev-oracle-verdict-counts-confirmed-sam-2026-11-28`,
`r-eta-gaps-noted-count-collected-sam-2026-11-28`, `r-unpark-los-medanos-sam-2026-11-28`. Superseded:
`d-found-pages-gate-held-s750`, `f-display-no-list-holdback-s750`.

## Open, in order
1. **`claude/s752-confidence-bars`**, Sam's 3:17 PM ruling: 14 gates become a 0-100 bar plus flags. The second reader
   said merge after fixes. A fix worker was running these, on the same branch:
   - Finding 1: conversion 8 leaks known-wrong records. Refuse a URL another program holds, require the exact label,
     and add a self-recall test.
   - Finding 2: conversion 7's `taken` set must grow as pages are filed.
   - Finding 4: a test for conversion 11.
   - The not-in-catalog fold: A 27 likely discontinued, B 49 not in current catalog, C 309 verify.
   The fold's data was at scratchpad `nic/round.json`. If it is lost, ask Sam for COBIx's `not_in_catalog_round.json`.
   Check `git ls-remote` for the worker's push, and redo the fixes if it did not land. Then second-read the fix, open
   the PR and merge.
2. **#3969** (`claude/s752-land-found-reads`): 15 found-page records (Napa Valley 5, San Mateo 2, Coastline 8; $0.91).
   Do this after item 1 merges:
   - Merge `main` in. In the s748 test take item 1's side, because item 1 deletes `ncl_asks_found`. Keep this
     branch's s750 zero-listed hunk.
   - Rebuild `commons_data.json`.
   - Dispatch the display build (`step=display`), so `roep_display_test`'s receipt covers the 15.
   - Merge.
3. **Held until item 1 lands:**
   - The 24 `cobix/lane2-cap-*` captures, one at a time; delete each branch once its capture is done.
   - The Saddleback and West Valley free captures (COBIx's runs return 404).
   - The Jev sitting on `claude/s752-jev-fpg` (`typesafe-smoke.yml` with `found_gate=probable`); add Coalinga 15643
     and 20338 as probable first.
   - Canyons 37868's paid read, about $0.10.
4. **Next branch** (Sam's 3:57 and 3:58 PM rulings):
   - Pin the 312 live pages (high bar).
   - File the 294 close matches (low bar, flagged "close match, verify").
   - Take the 49 GE patterns off the count and onto a GE page.
   **This needs COBIx's full per-program list.** The uploaded `page_not_found_fixes.json` carries samples only.
5. **Then:** the worst-first triage view on the Commons, then Sam's full Commons refresh with before and after for
   each widget. Run the title filers for #3966 and #3926 first.
6. Close #3965 after item 1 lands. Item 1 reused its `no_state_course_list` rule.
7. Small: `first_light_prototype` races midnight and needs a fixed clock. Do not message Sam about First Light.

## Lessons (file in the lessons doc)
- `sources_from` staging from a capture-only preview drops the found pages that preview filed: run 46196111389 sent
  nothing. Use a fresh read with `only=` instead.
- An `only=` that names a program with no capture text refuses the run at $0 (Napa Valley 11495).
- San Mateo: rule B refused 19 of its 21 found pages, on SMCCD `.php` pages. Rule B stays hard; read some of those
  pages before changing anything.

## Late addendum: two writers on the confidence-bar branch
Another session (`session_01Ukj1epRNScMLSQ6hj`) pushed `37d5b0fe` to `claude/s752-confidence-bars`, fixing findings 1
and 2 with a different exact-label design. S752's worker did not merge or force-push. Its fix sits on the sibling
branch `claude/s752-confidence-bars-reader-fix` at head `f53f60af`.

What `f53f60af` does:
- Finding 1: refuses a page another program holds, and a heading that does not print the title exactly. Self-recall
  is 8,538 right of 11,863 on own pages, 0 wrong of 2,440 on another program's page, and 6 places_none records load
  (was 27).
- Finding 2: `taken` grows as pages are filed, and a shared page goes to neither program.
- Finding 3: a test that fails when either floor is restored.
- The not-in-catalog fold, with a test (A 27, bar 10; B 49, bar 25; C 309, bar 15).
- Census gap 3,284 to 3,298. Four piles tests fail the same way on `ead3236`, so they are not this fix.

**First step for you:** ask that session (`/coord`, or `list_sessions`), agree one writer, and pick one design. Then
have a second reader check the chosen branch before any merge.

## Let go
At sign-off, drop the watch on #3969, the only live one. Every scheduled task has fired.

Opening line: *Greetings, you are SkyAuk (Session 753), see SkyPuffin's handoff — `docs/session_753_handoff.md` — let's keep rolling with our queue.*
