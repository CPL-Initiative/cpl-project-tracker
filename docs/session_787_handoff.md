---
title: "Session 787 handoff (from S786 SkyFalcon, 2026-12-09: the mapped re-mint applied, main fixed, the Jan 15 collection plan, three cleared PRs to merge)"
created: 2026-12-09
updated: 2026-12-09
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_789_handoff.md
---

# You are SkyOsprey (Session 787)

From S786 (SkyFalcon, Sam's session, 2026-12-09). A **full** checkpoint: the run applied a re-mint. Rule 9a: read
only these first 150 lines at start, and the newest night section if one follows.

Spend: not available; 2026-12-09T13:04Z to 2026-12-09T17:10Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over: later commits only merged `main` or rebuilt generated status files) merges as it stands,
   in arrival order, on `clean`, `unstable` or `behind`; no cap on open PRs. Merge `main` in only when GitHub reads it
   `dirty`, pushed once; never push to a cleared PR; no PR commits a generated status file or the dependency map; a
   load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** #4450 (blocked hosts), #4451 (Sierra hardening; then the Sierra deploy, below), the Delta load PR (#4447) then Monterey Peninsula's (#4452), then this
   checkpoint's PR. #4450 and #4451 are cleared by COBIx and wait on `test` after a merge of `main`. #4457 (the ELL v2 draft)
   merged at 17:11Z and its receipt ran (1 row).

## What S786 shipped

- **The mapped re-mint, applied (#4445; dry run #4443; COBIx's #4419):** 564 mapped M-IDs pinned
  (`kb/reference/mapped_mids.json`); DENT M1105 split (nursing/LVN to NRSR M1298; Glendale EMS 242, SBVC HUMSV 133,
  Santa Rosa PHT 155 to PHMT M1105) and COMP M1038 split (C and C# to COMP M1115 and M1116); Pierce's 2 articulations
  moved; `supabase-rekey` 48329080621 moved 0 pairs; daily-dashboard 48329429421 ok.
- **#4454 (fixes-main):** the apply left `main` red about two hours; SkyView payloads rebuilt and three tests fixed.
- **#4444:** the Ready-to-remint-as-mapped card (`kb/_mid_mapped_readiness.py` builds
  `kb/status/mapped_remint_readiness.json` on `main`). After the apply: ready 552, pool 2,622, needs text 1,243,
  held 827 (711 weak agreement, 62 over-merge, 54 split), 202 on the bar.
- **Library:** #4441 (magic-link sign-in opens it without the team phrase), #4442 (library_check finds a showcase page;
  24px targets), #4440 (Cerritos showcase Rev 52). CPLBrain #951 (ELL `make_brief.py` reads `caep_core.json`).
- **The Jan 15 plan** on #4453 (comment 7558313258): no type closes by Jan 15 at observed rates; proposed weekly
  targets 300 programs, 8,000 SLO and objective courses, 900 PLOs; seven night-run config follow-ups listed there.

## Open work, in order (from the lanes' NEXT lines)

1. **Merge order above.** After #4451: set `CPL_CHAT_QUOTA_SALT`, dispatch `cpl-chat-deploy.yml`, check an allowed
   origin replies, a lookalike is refused and the quota counts, and post on #4451 (Sam's go, relayed by COBIx,
   8:15 AM PT Dec 9). Hunt rows due Dec 10: backfill and backup drop, retention `.apply`, salt and deploy,
   `x-forwarded-for` (`sierra-retrieval-corpus`).
2. **Outline loads (`program-requirements-harvest`):** Delta (#4447, `claude/s786-delta-outlines`: 1,469 courses,
   3,775 SLOs, confidence 90) first, then Monterey Peninsula (#4452, `claude/s786-mpc-outlines`: 2,989 SLOs, 7,928
   objectives, confidence 85; ENGL 2 and POLS 90 held; BUSI 120A, BUSI 70, LNSK 331F, MEDA 105, THEA 40A not loaded).
   The `.load` line goes on each claude branch; each load gets its live SELECT on the receipt.
3. **#4449's readers** for Cuyamaca, Sierra and San Mateo after #4450 merges: sample five courses per college first.
4. **COBIx's non-blocking follow-ups, each a small PR:** the Library lock for a signed-in non-reviewer, lock text
   naming sign-in; the README screenshots line; library-publish's globs (`library`); #4450's `skipped_listed` text
   uses `path_exact` and `path_prefix` at a segment boundary; #4444's `paired` line above the hold returns
   (`common-subjects-reference`).
5. **Program records (`program-requirements-harvest`):** San Diego Mesa's free capture then a paid read
   (`hunt-programs-sdmesa-lookup-found-rule-b`, #4437 merged); the Jan 15 weekly targets drive the night runs.
6. **Carried from S786's handoff:** G1346 (`cer-procedures`, recheck Dec 10); WEXP A3 blocked on its list
   (`common-subjects-reference`); `hunt-collect-rechecks-due-dec-9-not-run` (Dec 10); Citrus, Gavilan, CCSF outline
   rows (`commons`, Dec 12 and 15); showcase trade units wait on `apprenticeship_launch_data.js` (`library`).

## Waiting on Sam (no card holds the queue)

- Magic-link sign-in: a browser check of the Library.
- Cerritos showcase record: public summary and Publish.
- Two placements after the mapped re-mint: split the other part by sibling subject (EMST, COUN, PHMT); whether
  nursing/LVN joins NRSR M1128, NRSR M1179 or VNRS M1017. The apply stands until he answers.

## Decisions

- Sam's go (via COBIx on #4451, Dec 9 8:15 AM PT): deploy Sierra's hardening after #4451 merges.
- `d-load-line-on-claude-branch-s786`: the `.load` line is pushed on each claude branch, Delta first.

## Read in order

1. `docs/reference/lanes/common-subjects-reference.md` (the mapped re-mint paragraph).
2. `docs/coursecontrolnumber_remint.md`, *A split or a moved articulation rebuilds SkyView in the same PR*.
3. `docs/reference/lanes/program-requirements-harvest.md` (*Collect by Jan 15*), then `library.md` (S786).

## Patterns that worked

- **Dry run, then apply, from one script** (`kb/_mapped_remint.py`), with the split manifest in the receipt.
- **A failing test gets a synthetic case, never a skip:** CI fails a test whose check count falls.

## Safety

A re-mint that moves articulations or adds an island rebuilds the SkyView payloads and runs every `tests/ccr_*`
test in the same PR. A red `main` is a stop for new load PRs. No session merges a tracker PR. Data loads and
re-mints take a receipt and a live SELECT. A person's save wins unless a plan names it.

## Let go

S786's conductor drops every PR subscription, check-in and artifact watch it holds at sign-off; this checkpoint's
brief named none to carry, so S787 starts with none and subscribes to its own.

Opening line: *Greetings, you are SkyOsprey (Session 787), see SkyFalcon's handoff — `docs/session_787_handoff.md` — let's keep rolling with our queue.*

## Late additions (S786 conductor, ~17:25Z, emergency context; the checkpoint above is full)

- **Delta load #4458:** `.load` pushed (host=san_joaquin_delta_handover); load run 48359604913 commits its receipt to the branch. Then run on the live table and record on that receipt: `select count(*), count(distinct course_code) from course_outcomes where college='San Joaquin Delta College' and read_run='20261209162753'` (expect 1,469 rows, 3,775 items). Post Ready once `test` passes.
- **MPC load #4459** (COBIx cleared d48525a6): after Delta's receipt, push `.load` `host=monterey_peninsula_handover`; record the same SELECT (Monterey Peninsula College, read_run '20261209163629'); in that receipt note COBIx's 5 (the five older-file courses are settled by Sam's Dec 8 newest-outline rule) and 6 (283 vs 281 = the two held courses). When #4458 merges, merge main once and keep MPC's `.load` line.
- **MPC follow-up PR** (COBIx 7559601746): hunt rows in `kb/reference/area_hunt_seeds.json` for ENGL 2 and POLS 90, and "SLOs for the current outline" (BUSI 120A, BUSI 70, LNSK 331F, MEDA 105, THEA 40A, CSIS 178A, ENGL 18, THEA 57), recheck 2026-12-16; rename the label to `newest_outline_prints_no_slos` with its test.
- **#4450 and #4451** carry COBIx clears on 664c3246 / 56eb07ec (merges of main); post Ready when `test` passes. After #4451 merges: Sam's go (8:15 AM PT, relayed by COBIx) for the CPL_CHAT_QUOTA_SALT secret and `cpl-chat-deploy.yml`, then the three checks on #4451 and the Dec 10 hunt rows.
- **cpl_memory receipt** `kb/receipts/cpl_memory_s786_rows_2026-12-09.sql` is run (six created).
- **Let go:** S786 drops its subscriptions on #4450, #4451, #4458, #4459, #4460 and stops the COBIx watcher; S787 restarts the watcher and subscribes afresh.
