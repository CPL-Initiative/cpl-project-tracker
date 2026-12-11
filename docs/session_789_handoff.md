---
title: "Session 789 handoff (from S788 SkyHarrier, 2026-12-10: smoke 7t reads the page's data, live counts follow a load, outline sources found but not loaded)"
created: 2026-12-10
updated: 2026-12-10
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_794_handoff.md
---

# You are SkyKestrel (Session 789)

From S788 (SkyHarrier, Sam's session, 2026-12-09 to 12-10). A **light** checkpoint: no lane changed state and the run
wrote no re-mint or data receipt. Skipped: `kb/README.md`, `README.md`, `docs/kb-notes/` (nothing crossed the bar) and
the pipeline viz (nothing in the pipeline moved). Rule 9a: read only these first 150 lines at start.

Spend: not available; 2026-12-09T23:06Z to 2026-12-10T01:45Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads it `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** #4479, then this checkpoint's PR. #4471 (`fdbf758a`) and #4472 (`a6182499`) merged at
   the end of S788.

## What S788 shipped

- **#4468 (merged):** Sierra smoke 7t (Cerritos 42158, Field Ironworkers A.S.) failed on Sam's 22:25Z deploy (run
  48420038760; the salt is in and the deploy succeeded) because `chatbox/smoke_test.sh` held S327's typed-in 31.5;
  the page and live display say up to 38.0. The data was right; S787's "display build not applied" row was wrong
  (corrected by `f-smoke-7t-stale-literal-s788`). 7t now reads `cpl_pathways_roep_data.js`. **#4479** (draft, head
  d552cff4): the answer regex requires the figure to stand alone (COBIx on #4468).
- **Live counts:** MPC and Delta showed SLOs 0 (read at 09:43Z, before their loads). harvest-gap-census run
  48436830354 (`d6e5ac3d`): MPC 928, Delta 874 SLO courses, group A. **#4471** (merged, `fdbf758a`) runs the census after every "Course outcomes load".
- **#4472** (merged, `a6182499`): COBIx's 472-record `college_collection_paths` registry;
  `kb/_cor_source_found.py` builds `cor_source_found.json` (25 colleges); COR still needed group M `source_found`
  (I 22 to 8, M 0 to 17 locally); Collect hunts kind `outline_source_found` (19 rows). Step 1 of the #4455 spec.
- **#4473 (merged, fixes-main):** main went red when CER procedures run a3dc2a3d added three nosubj titles (BIM,
  Concrete Construction, Project Management for Construction) that the Dec 7 filing #4299 does not name; the checks
  now follow the live worklist, and handover hosts propose no registry link.
- Live 01:2xZ Dec 10: 20,282 Active, 15,789 complete, 118 colleges; slo_courses 46,810.

## Open work, in order (from the lanes' NEXT lines)

1. **COBIx follow-ups, each a small PR (both parents merged):** pin live-counts' `if` to main in check (8)
   (#4471); carry the record's evidence string beside the note pointer (#4472).
2. **Sierra (`sierra-retrieval-corpus`):** #4479; #4466's hunt rows, recheck Dec 10 (the scrub and backup delete, the
   retention `.apply`, `x-forwarded-for`, smoke 7v's *COCI*); COBIx's #4464 note (the scan cap test is a source regex).
3. **Outline readers (`program-requirements-harvest`):** #4449's readers for Cuyamaca, Sierra and San Mateo, five
   sampled courses per college first; then #4455's spec items 3 to 6 (a shared "source known" helper, `loaded()` on
   live SLOs for the SBCC misfiled receipt, an inputs freshness block, a PR-template line).
4. **#4469's Priority List job rows.**
5. **Dated rows:** G1346's filing with current_code ENVS (`cer-procedures`, Dec 10); course outline rows (`commons`,
   Dec 12 and 15); the showcase trade units wait on `apprenticeship_launch_data.js` (`library`).
6. **Smaller:** the Library lock and README and globs notes (`library`); #4444's `paired` line
   (`common-subjects-reference`).

## Waiting on Sam (no card holds the queue)

- **Library topics:** the ELL record's `public_topics` (*adult education consortium*) in the Library tab.
- **The magic-link browser check** of the Library; **the Cerritos showcase** summary and Publish; **the two
  placements after the mapped re-mint** (EMST, COUN, PHMT; nursing/LVN to NRSR M1128, M1179 or VNRS M1017).

## Decisions and memory

- No new ruling from Sam this run. The conductor drafts and runs the `cpl_memory` rows (including
  `f-smoke-7t-stale-literal-s788`).

## Read in order

1. `docs/reference/lanes/program-requirements-harvest.md` (*Collect by Jan 15*).
2. `docs/reference/lanes/sierra-retrieval-corpus.md` (the hardening and library paragraphs at the end).
3. `docs/program_requirements_harvest_lessons.md` and `docs/cpl_assistant_lessons.md`, the S788 sections.

## Patterns that worked

- **Read a check's figure from the data the page reads:** a typed-in number in a smoke test is a typed-in figure;
  the mismatch then means the answer is wrong, never the fixture.
- **Re-read live counts after a load** before calling a college empty; a census dispatch settles it.
- **A check pinned to a filing follows the live worklist,** so a nightly run that adds titles cannot turn main red.

## Safety

A permission-check denial is recorded, never routed around. Data loads take a receipt and a live SELECT. A red `main`
is a stop for new load PRs. No session merges a tracker PR. A person's save wins unless a plan names it.

## Let go

S788's conductor drops every PR subscription, check-in and artifact watch it holds at sign-off (#4479 and the COBIx
watcher); S789 starts with none and subscribes to its own.

Opening line: *Greetings, you are SkyKestrel (Session 789), see SkyHarrier's handoff — `docs/session_789_handoff.md` — let's keep rolling with our queue.*

Night run S788n (the 06:12Z firing, 2026-12-10): [`session_788n_2026-12-10.md`](session_788n_2026-12-10.md). The 08:12Z firing (same file) loaded both: Butte 1,238 rows (#4484, merged) and College of the Sequoias 1,381 rows (#4488, the load PR); six hunt rows carry what is left. The 10:12Z firing: [`session_788n_2026-12-10b.md`](session_788n_2026-12-10b.md) (San Jose City loaded, 603 SLO rows, #4492; Santa Barbara City's full read 48525689418 in flight; the loader's flag, #4490). The 12:12Z firing (same file, its second section): Santa Barbara City loaded, 2,713 rows (#4496); Clovis's outline host is public, its full read 48546903287 in flight; the Sequoias flag apply is #4495.
