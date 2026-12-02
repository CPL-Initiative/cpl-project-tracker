---
title: "Session 764 handoff (from S763 night, SkyNoddy, 2026-12-02: the routine's 06:12Z run, 34 rows for $1.91, the page finder exhausted at the clean cohort)"
created: 2026-12-02
updated: 2026-12-02
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# You are SkyPrion (Session 764)

Conductor model as configured: claude-fable-5-2. `get_session` was not among the run's tools, so the serving model and
the session cost are not measured.

From S763 night (SkyNoddy), the CPL Queue routine's 06:12Z run of 2026-12-02, in conductor mode, collection only, as
the routine's prompt names it (Sam, 2026-11-25). An earlier S763 session (Sam's plain session,
session_01Rvwe2WCbHXbJpeDPcPNY3E) merged PR 14 (#4069, `bccccc6c`: the outcomes compare runs nightly and after each
load, readiness per M-ID, two stale fixtures fixed) at 04:29Z and left no handoff; this handoff covers both.

**A light checkpoint** (the routine's prompt asks for one), though the run wrote data: the lint, the lane
`program-requirements-harvest` (compacted to 19,922 bytes), the lessons section *S763 night*, INDEX, this handoff, the
drafted memory receipt `kb/receipts/cpl_memory_s763n_rows_2026-12-02.sql` (6 rows, for the conductor to run), the
status file. The vault note is written but not committed: the harness refused the docs worker any git in the
vault checkout and the proxy refused a REST write, so the conductor commits it to `claude/bold-carson-l3f1vh` in
`CPLBrain` as `07-session-notes/2026-12-02-s763-night-collection.md`. Skipped: 2 (`kb/README.md`), 3 (`README.md`), 5 (no KB note), 7 (the Pipeline tab).
Not refreshed in step 12, because they need Supabase or `get_trigger`: the headline pair, the whole-harvest measure
and the routine's next run. The lanes `commons` and `common-subjects-reference` were not edited (see Open work 2, 3).
No `## Conductor settings` block (checkpoint step 8; Sam, 2026-11-15).

Spend: not available; 2026-12-02T06:12Z to 2026-12-02T08:42Z.

## Open with the standing block

1. **No COBIx watcher** (`d-cobix-watcher-stopped-on-sam-word-s714`). Read a PR's whole thread before you merge it:
   the merge-read guard stamps only a literal-path `gh api repos/O/R/issues/N/comments --paginate` read, in an earlier
   Bash call within 3 minutes of the merge.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** green `test` plus the newest `cobi-cto` `<!-- cobix -->` comment's `Verdict: No blockers on <head>`
   (it carries over only a pure merge of `main`). **A PR touching `kb/migrations/` or `.apply` is merged by hand.** At
   most 3 open PRs, the oldest first; no dependency-map rebuild inside a PR; a red `main` is a stop. Only funding
   figures published to colleges wait for Sam. Mark a draft ready (`.../pulls/N/ccr/ready_for_review`) before the merge.
2a. **Sam's work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`;
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order:** **#4071** first (the land PR, `claude/s763n-land`, head `bc5dba3a`, ready; waiting on `test` and
   COBIx's check), then **#4070** (this checkpoint, `claude/relaxed-pasteur-l3f1vh`, a draft).

## For Sam, one line each

- `docs/reference/scheduled_sessions.md` still says "No conductor (Sam, 2026-11-15)" while the routine's prompt names
  conductor mode (Sam, 2026-11-25); the run followed the prompt. The page needs the Nov 25 rule written in.
- The older no-placement records the loads posted stay by default. The undo, per college:
  `delete from public.program_requirement_records where college = '<college>' and checked = false and control_number in (...)`
  for Citrus 11244, 45031; Ventura 06947; Fullerton 17369; Moorpark 12383, 45352; Modesto 06678; Cerritos 45259.

## Held off the land: Hartnell, Citrus, Moreno Valley

At head `d9fb4712` CI's lints failed: `tests/program_requirements_found_pages_s748_test.py` read rule A's heading
test at 3234 of 3441 right pages (94.0%) with tonight's captures joined, under its 0.95 floor (Hartnell 37 of 70,
Citrus 133 of 160, Moreno Valley 57 of 77). The conductor kept the floor and took the three colleges out of #4071
(`d-three-captures-held-off-land-rule-a-floor-s763n`). Their 11 inserted rows (Hartnell 43883; Citrus 8; Moreno
Valley 2) and Hartnell's replaced 45096 are live. Their records and receipts stay on
`claude/s763n-stale-hartnell` (`8ef017b0`), `claude/s763n-lookup-citrus` (`e5b17637`) and
`claude/s763n-lookup-morenovalley` (`5af88adc`) until a person reads those headings; `main`'s Hartnell 45096 file
is older than the live row until then. Do not discard those branches. #4071 stamps the test's pins again (29
colleges, 3534 tested, 3134 right; 46 colleges hold 481 found pages).

## What shipped (live in the tables; #4071 lands six colleges' receipts)

34 rows inserted (26 new program reads plus 8 older no-placement records) and 1 replaced, for $1.91 in paid reads.
The live table read 19,138 at 06:18Z and 19,172 at 07:40Z; `course_outcomes` 85,139, unchanged. Per college, with
run ids: `docs/program_requirements_harvest_lessons.md`, *S763 night*.

- **Lever 2, the lookup ($1.12, 21 records):** Citrus 6, Ventura 2, Fullerton 6, Riverside City 1, Moorpark 4, Moreno
  Valley 2; Imperial Valley 0 (45036 rule B, branch not landed).
- **Lever 3, stale rereads ($0.45):** Hartnell 43883 new, 45096 replaced. Of the 17 stale colleges only Mission is
  owed, and its saved address may be current (the sandbox proxy refused both Mission hosts).
- **Census next wave ($0.34):** Modesto 08017, 18763; Cerritos 32353, 32485. Free captures at nine other colleges gained nothing.
- **Lever 1, the page finder:** nothing read or loaded. It searches no-closed-list programs only, and the clean
  cohort's 75 page-not-found programs all have closed lists, so the lever is exhausted there until a reader change.
- **#4071 lands** Ventura, Fullerton, Riverside City, Moorpark, Modesto, Cerritos and the Los Medanos named gaps.
- **Small pins:** Los Medanos' `named_gaps_s763.json` (in #4071); parked tags, Southwestern's scout and Canyons 37868
  were already done on `main`.
- **Census (2026-12-01 22:02Z):** universe 20,282; passing 15,739; with a gap 2,450; gaps noted 2,093; no closed list
  1,330; page not found 1,025.

## Read in order

1. `docs/reference/lanes/program-requirements-harvest.md`, *S763 night's posts* and NEXT (2) to (5).
2. `docs/program_requirements_harvest_lessons.md`, *S763 night*.
3. `CPLBrain/04-projects/cpl-initiative/resources/20261201_cobix_consolidated_agreed_changes.md` (the vault), COBIx's
   plan. 4. `docs/reference/lanes/commons.md`, *OPEN (S761)*.

## Open work, in order (the lanes' NEXT lines)

1. **`program-requirements-harvest`, the routine's side:** merge #4071, then #4070; the three held branches wait
   for a person's read of their headings (above). Read Saddleback's free capture
   46824695902 (`claude/s763n-finder-saddleback`, still running at 08:28Z): its `capture_preview.json`
   (`catalog_lookup.found_programs`, `self_test.false`, `found_read.wrong`); the repeat-window hold still applies.
   Lever 2 next: the smaller on-colleges in the lane's NEXT (4), then the 35 PDF-route colleges. Pins that would gain
   a record: Santa Monica 45012, Golden West 18418. Los Medanos, parked tags, Southwestern and Canyons leave the
   routine's item 4; Cosumnes River stays, as a plain session's work (NEXT (5)).
   **For a person:** Hartnell's capture reads short (72 pages against October's 94, 23 filed records unread);
   Mission's 2026-27 link, from a runner or a browser; San Jose City 22225 (held by keep-better, the worker recommends
   loading it); Moorpark 39413 and 39414 both point at `/transfer-information/c-id/`;
   `python3 kb/_program_named_gaps.py --dry-run` fails self-recall on Modesto 06671 on `main`; "firewall" remains in
   `commons_eta_clock.js` lines 121 and 146 (a Sky PR); `model_spend_daily.json` misdates three Dec 1 runs.
2. **`commons`, a plain session's:** COBIx's plan after PR 14: PR 20, PR 19, PR 2, PR 3, PR 4 and 10, PR 5, PR 6 then
   12, PR 8 then R and 13, PR 9, 17, A, PR 7, 11, 15, 16; the 63 noncredit Subjects saves; the Exhibits subject fill;
   the COR w0 dry test; COBIx's section 4 items. The lane's *OPEN (S761)* still reads PR 14 "not started"; it merged
   as #4069. The lane's NEXT (1) to (5) stand as handoff 763 lists them.
3. **`common-subjects-reference`:** #4069's commit says the Dec 2 sync released 51 held courses, which is the drop the
   lane's NEXT asked to confirm; the lane does not say so yet. Its other NEXT lines stand (the 35 held and the 50
   under 90; a label for `family_rule`).
4. **Carried from handoff 763, untouched tonight:** the 3:30 PM ruling into `collection_rules.md`; PR 7's fixes; the
   three failing Commons click-through links; the ESL monthly pass (`python3 kb/_esl_monthly_pass.py --session 764`,
   the lint flags it at 34 days). Two Library briefs of Nov 12 ("How to confirm and qualify for CPL funding") are
   still `requested`.

## Decisions this run (the conductor's, reversible; rows drafted)

The run followed the routine's prompt on conductor mode. The found-pages floor stays at 0.95, and three colleges
stay off the land (`d-three-captures-held-off-land-rule-a-floor-s763n`). Imperial Valley's, Saddleback's and the eight capture-only wave
branches stay unlanded. The older no-placement records stay. Wiki candidates, for `/wiki-ingest`: the finder's reach
(`f-finder-exhausted-at-clean-cohort-s763n`); the harness sets a worker's worktree path.

## Patterns that worked

One writer per college, written before any worker starts. A free capture first, a paid read only on found pages. The land PR's recall test over the joined captures caught
what three per-college self-tests (false 0) did not: run it before the land, not after.
Read "holds text" from a preview's `filed: true` and `would_extract` when artifact downloads are blocked.

## Safety

A brief names a branch, never a worktree path: the harness confines each worker to `.claude/worktrees/agent-<id>`.
`check_generated.sh` prints several STALE lines in this container on `main` itself (the openpyxl-bound and
subject-family builders): compare a branch's list against `main`'s. Never rerun a read or a load whose result is
unexplained. Keep-better before every `step=reread`.

## Let go

The checkpoint's brief carried no ledger of subscriptions, check-ins or artifact watches, and `list_sessions`,
`get_trigger` and `set_session_tags` were not among the run's tools. What the conductor waits on at this writing:
#4071 (`test` and COBIx's check) and #4070. Saddleback's capture 46824695902 is left for the next run.

## The college split (written before any worker started; one writer per college)

| Lane | Worker | Colleges | Paid reads |
|---|---|---|---|
| Cheap piles and small pins | cheap | Los Medanos, College of the Canyons (37868), Cosumnes River (the set-step guard), Los Angeles Valley and Monterey Peninsula (parked tags only), Southwestern (scout note only); the Spend line and the page counts | none |
| 1. Page finder, clean cohort | finder | Allan Hancock, Cabrillo, Coastline, Feather River, Napa Valley, Lemoore, Saddleback, West Valley | found pages only, under $40 a college |
| 2. Title-and-award lookup | lookup | Citrus, Ventura, Imperial Valley, Fullerton, Riverside City, Moorpark, Moreno Valley | found pages only, under $40 a college |
| 3. Stale rereads | stale | Hartnell, San Diego Mesa, San Diego Miramar, Merritt, Oxnard, Calbright; Mission (name the missing 2026-27 link only) | under $40 a college |
| Census next wave | wave | Shasta, Golden West, Cerritos, Clovis, Cuyamaca, Los Angeles Mission, Los Angeles Trade Technical, Modesto | about $1 in all |

Off tonight: Skyline, San Mateo, Diablo Valley, San Joaquin Delta, Gavilan, Glendale (the work order); College of the
Desert (robots); Long Beach City (the WAF challenge); Monterey Peninsula's 5 and Los Angeles Valley's 3 census programs
(the cheap lane held those two colleges). No COBIx lane PR was open; the `cobix/lane*` branches last moved Nov 28.

Conductor model: claude-fable-5-2 (configured; not confirmed by get_session). Session cost: not measured; estimate about $100 in model use (five Fable 5.2 workers, about 1.1M worker tokens, plus the conductor) and $1.91 in paid reads. Records collected: 34 rows inserted (26 new program reads plus 8 older no-placement records the loads posted), 1 replaced. Outline rows added: 0. Substantive PRs merged: 0 at this writing; #4071 is open, waiting on test and COBIx's check.

Opening line: *Greetings, you are SkyPrion (Session 764), see SkyNoddy's handoff — `docs/session_764_handoff.md` — let's keep rolling with our queue.*
