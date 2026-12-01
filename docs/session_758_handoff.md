---
title: "Session 758 handoff (from the CPL Queue routine's 06:12Z run of 2026-11-30, S757 night: 96 records, 39 rereads, the lookup's self-test, the merge block)"
created: 2026-11-30
updated: 2026-11-30
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_760_handoff.md
---

# You are SkyShearwater (Session 758)

Conductor model: Fable 5.2 as configured (`claude-fable-5-2`); `get_session` and `list_sessions` were not among this run's tools, so the serving model is unconfirmed.

From the CPL Queue routine's 06:12Z run of 2026-11-30, collection only, from 06:14Z. Handoff 757 names SkyPuffin
(S757), and Sam's Commons side session (#3998) carries that name, so this run is **S757 night** and its branches are
`claude/s757n-*`. A **light checkpoint** (Sam's work order: "Light /checkpoint"). Lane moved:
`program-requirements-harvest` (under 20 KB; retired text verbatim in `docs/roadmap_archive_8.md`, *(S757 night
checkpoint)*), with its lessons, *S757 night* (the S740 sections moved verbatim to archive 10). Skipped: steps 2 and 3
(no generator or README change), 5 (no KB note), 7 and the Roadmap row (nothing moved), 11 (the vault session note is
the conductor's) and 12 (`kb/status/**`: #3998 holds `kb/status/program-requirements.json`, and the headline needs
Supabase). `cpl_memory` rows drafted for the conductor: `kb/receipts/cpl_memory_s757n_rows_2026-11-30.sql` (9).
No `## Conductor settings` block: conductor mode is retired (checkpoint step 8, Sam, 2026-11-15).

Spend: not available; 2026-11-30T06:12Z to 2026-11-30T09:05Z.

## BLOCKED: no tracker PR merged tonight

The built-in GitHub MCP server was retired mid-run (about 08:00Z: "use `gh api`"), and the repo's
`merge_read_guard.py` refuses a `gh` merge. The conductor did not route around the guard
(`d-merge-guard-not-routed-around-s757n`). Green and unmerged: **#4000** (head `65d31350`, `test` success) and **the
land PR, #4001** (head `ea2d924a`, fifteen colleges, 101 new and 39 replaced by the receipts; `test` success on that head at 09:43Z). The guard needs a path that accepts a `gh api` merge after a `gh api`
read of the thread, or a plain session merges them. A worker's paid `gh api` dispatch (Irvine Valley) was also denied by
the permission check and not routed around (`d-irvine-denied-dispatch-not-relayed-s757n`). Sam was notified. A block is
a block (`r-a-block-is-a-block-sam-2026-11-21`): it is the conductor's and Sam's to clear.

## Open with the standing block

1. **No COBIx watcher** (`d-cobix-watcher-stopped-on-sam-word-s714`). Read a PR's whole thread before you merge it.
1a. **Clone light (Sam, 2026-11-19):** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** at most 3 open PRs (plus #3511 and dependabot's), the oldest finished first, one update from `main`
   right before its merge, `test` green on the head; no dependency-map rebuild inside a PR; no full rerun when the input
   fingerprints match; never a PR on a branch holding another open PR's commits.
2a. **Sam's work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`);
   collection's fixes rank by the M-ID cards they unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order, once the block clears:** the land PR, then #4000, then this checkpoint (#3999, draft). #3998 is Sam's
   side session: never merge, port or close it. #3917 (COBIx's) and #3383 (dependabot) are not ours.

## What shipped (live in the tables; no PR merged)

- 101 new records (the live count at 09:20Z, 19,002 rows in all; Cypress's load inserted 6, and the `cpl_memory` row `m-collection-s757n` still says 96) and 39 replaced by reread, $8.72 in paid reads.
- Allan Hancock's 10 found pages (load 46369774722; bars 60 for eight, 49 for 19906, 35 for 07172).
- #4000 (open, green): the title-and-award lookup's per-college self-test; 78 of 83 site-route colleges on, 0 wrong.
- The lookup's loads: Marin 12, San Jose City 7, Grossmont 3, Pasadena City 7, Santa Barbara City 20.
- Stale rereads: Lake Tahoe, Merritt, Palo Verde, Reedley, Oxnard, Coastline, Napa Valley, Cypress; Southwestern's 12.
- CPLBrain#886 and #887 (session notes) merged; CPLBrain #881, #882, #883, #869, #870, #871, #879, #884 stay drafts.

## Read in order

1. `docs/reference/lanes/program-requirements-harvest.md`: *S757 night's posts*, *NEXT from S756*, *NEXT, in order*.
2. `docs/program_requirements_harvest_lessons.md`: *S757 night* (every run id and program).
3. `docs/reference/lanes/common-subjects-reference.md`: *NEXT (S749)*.

## Findings from the land (#4001), for a person or the next run

- **Coastline 20356 (Management)** now passes from `management-applied-coa`, while the page finder picks
  `management-certificate-achievement` (filed for 20357): one unjudged wrong at Coastline, which two tests now pin. It
  needs a verdict before Coastline counts as a zero-wrong college again.
- **Southwestern 32693** had no live row, so load 46374537743 inserted tonight's read (it places 0 of 15, a low bar
  with its flag); 30344 was restored to `main`'s record. Rollback is the load receipt's key.
- **Reedley 32018 (Physics):** the capture names an Engineering certificate page for it; its record is unchanged.
- Seven records were refused for placing none of their courses (Allan Hancock 42208, 42210; San Jose City 43327, 43328;
  Coastline 11459; Oxnard 38036, 42422).
- The land changed eight tests that pinned counts these records move; each is named in #4001's body.
- The vault session note is draft samueltlee/CPLBrain#888 (it cannot merge either).

## Open work, in order (from the lanes' NEXT lines)

1. **Clear the merge block**, then merge the land PR (#4001), #4000 and this checkpoint; then a census and a display build
   once the records are on `main` (harvest NEXT (2)).
2. **Irvine Valley's paid read** (capture 46365549176, 26 programs, about $2): `college=Irvine Valley College, extract=1,
   step=read, sources_from=46365549176, only=04157,18363,18364,18365,20822,31288,33818,33853,36141,38237,38268,38508,45863,45864,45870,04129,04145,04147,04167,10287,15520,20838,20843,35143,35145,43580`
   on `claude/s757n-stale-irvine`. **Long Beach City's** capture 46365896268 (`claude/s757n-stale-longbeach`): read
   its result. Keep-better before every `step=reread`.
3. **For a person:** Chabot's four false matches (its 3 found pages filed on `claude/s757n-stale-chabot`, not loaded),
   Crafton Hills' false 2 (11766, 41675) and Orange Coast's false 1 (32235); the falses look like oracle errors. Then
   their reads (about $2.50 for 25 and $1.50 for 15; the conductor pastes the worker's `only=` lists at the end of this file).
4. **The lookup's free captures** at the remaining on-colleges, the table's `unsearched` descending
   (`kb/reference/ncl_lookup_per_college_s757.json`); the 35 PDF-route colleges are a later slice (harvest NEXT (4)).
5. **Cosumnes River's `set` step:** a guard on the record's own `ge_pattern` before any reread (harvest NEXT (5)).
6. **A Sky PR, once #3998 releases its files:** the stale parked mentions (`kb/status/program-requirements.json`;
   `commons_eta_clock.js:138`) and the Collections ETA change; the guard test on `claude/s757n-pins-parked` (579a3a24).
7. **Conversion 7's label flag** (`f-conversion7-label-gate-s753`) before a full capture wave.
8. **`common-subjects-reference`** waits behind collection (*NEXT (S749)*: confirm 1,663 picks apply after #3958,
   file COBIx's #3956). The ESL monthly pass is due (the lint, 32 days).
9. **The plain session keeps** El Camino, Diablo Valley, Los Medanos, Citrus, Mission, Taft, Hartnell (harvest *NEXT
   from S756*); Mission also needs its 2026-27 catalog link.

## Decisions this run (the conductor's, reversible; rows drafted)

`d-night-run-is-s757-night-s757n`, `d-lookup-loads-on-false-zero-s757n` (a college's found pages load when its live
capture shows `false` 0), `d-chabot-load-held-s757n`, `d-cosumnes-set-step-not-reread-s757n`,
`d-merge-guard-not-routed-around-s757n`, `d-irvine-denied-dispatch-not-relayed-s757n`. Findings: the merge block, and
the spend undercount (`kb/reference/model_spend_daily.json` keeps a college's latest run only). Sam did not speak.

## Patterns that worked

- One branch per college: fifteen colleges in under three hours, against S754's three in 3.7 hours.
- Keep-better before a reread (Coastline, Reedley, Oxnard); a free capture before every paid read.

## Safety

- The worktree guard refuses `until [ "$(git ls-remote ...)" ]`; use `until ! git ls-remote ... | grep -q <old sha>`.
- `would_extract` does not prove a page survives `sources_from` or that an `only=` name has text: check the text.
- A new JSON under `kb/college_reads/` is read as a plan; one under `kb/status/` must be registered with `check_generated`.
- `scripts/check_generated.sh` resets the index: stage again after it, then commit.

## Let go

No PR subscription, check-in or artifact watch was held this run, and no COBIx watcher. Nothing to drop.

Opening line: *Greetings, you are SkyShearwater (Session 758), see S757 night's handoff — `docs/session_758_handoff.md` — let's keep rolling with our queue.*


## The side session (#3998, declared scope)

#3998 is a declared Commons side session, held for Sam. This run stays off `commons_front.js`, `commons_eta_clock.js`,
`commons_program_records.js`, `kb/_build_commons_status.py`, `kb/_build_commons_data_status.py`,
`kb/_collected_first_listed.py`, `scripts/queue_status.py`, `.github/workflows/harvest-gap-census.yml`,
`kb/status/commons_history.json`, `kb/status/collected_first_listed.json`, the `counting_change` marks in
`kb/status/program-requirements.json`, and their tests. It does not merge, port or close #3998. Per the daytime rule
(`docs/reference/scheduled_sessions.md`, `d-daytime-session-appends-handoff-s683`), the side session adds its own
dated section to the end of this handoff.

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

Spend line: conductor model Fable 5.2 as configured (`get_session` absent, serving model unconfirmed); session cost not available (`get_session` absent); paid reads $8.72 (collection), workers on Fable 5.2, no Opus worker; records collected 101 new (live count at 09:20Z) and 39 replaced by reread; outline rows added 0; substantive PRs merged 0 (#4000 and the land PR #4001 green and unmerged behind the merge block; CPLBrain#886 and #887 merged).


## Daytime session, SkyPuffin (S757 daytime), 2026-11-30

Sam's plain Commons session of 2026-11-30, the side session the night's *The side session* names. Per the daytime rule
(`d-daytime-session-appends-handoff-s683`) it adds this section; the opening, the moniker (SkyShearwater) and the
opening line above stay the night's. **A light checkpoint:** lanes moved `commons` (under 20 KB; #3992's HOLD
paragraph, S756's eLumen paragraph and #3989's line moved verbatim to `docs/roadmap_archive_8.md`, *(S757 daytime
checkpoint)*) and `program-requirements-harvest` (El Camino off *NEXT from S756*). Skipped: steps 2, 3, 5 (no KB note),
7 (the pipeline did not move), 4 (no retired text beyond the archive), 11 (the vault note is the conductor's) and 12
(`kb/status/**`, which needs Supabase). Rows drafted for the conductor: `kb/receipts/cpl_memory_s757_day_rows_2026-11-30.sql` (8).

### What shipped (merged by Sam)

- **#3992:** the Jobs sidebar replaces Needs you, after Sam's look. SkyPuffin merged `main` into it first and resolved
  `kb/status/commons_data.json` by rebuilding (`kb/_build_commons_data_status.py`), never by hand.
- **#3997:** `docs/reference/engineering_ui_practices.md`, *Fix it as high up as you can (Sam, 2026-11-29)*.
- **#3998** (`24ba43575`): the College Collections ETA in one unit per series (programs collected = complete plus gaps
  noted); headline days marked `counting_change` (Nov 28, Nov 29) draw dashed and add only their rise in complete to
  the pace; SLO and objective daily bars. `kb/_build_commons_data_status.py` stamps `commons_history.json` `outcomes`
  from every live read and is its one writer (Nov 29 restamped 29,634 and 22,844). Sam's compact Phase 1 Dates widget
  (his diff, `commons_front.js`); `kb/_collected_first_listed.py` stamps `collected_first` {day: [named, bar]} from
  every census (backfilled from 46 census commits; 696 named Nov 19 to 28, 1,185 bar Nov 29), run by
  `harvest-gap-census.yml`, checked by `check_generated.sh`. A rule day is only a `counting_change` day. Guards
  `tests/commons_eta_one_unit.test.js`, `tests/commons_phase1_widget.test.js`. COBIx reviewed on the thread.
- **Rereads on `main`:** El Camino, 6 records (general education 24-34 to 24; reconcile 46326569714, reread
  46339525285) and San Joaquin Delta, 8 (reconcile 46313940813, reread 46339528560); receipts committed; all 14 rows
  carry their reconcile run (read live).
- Sam's routine (06:13Z) proceeded past this session under #3998's declared scope. SkyPuffin trial-merged its PRs on
  `main` (no conflicts, generated files current, Commons tests pass) and Sam merged #4001, #4000, #3999 and dependabot
  #3383 in that order. The night's merge block is cleared for those four.

### Open for Sam (no default changed)

1. **The pace rule:** COBIx's finding 1 asks whether a `counting_change` day stays out of the pace whole; the shipped
   rule adds its rise in complete. Sam: *"hold for new instructions"*.
2. **Row height:** the Phase 1 stat table's row-name buttons are 15px in 17px rows and fail WCAG 2.2 target size
   (`npm run a11y -- commons-front-open`); 24px rows make the widget about 209px.
3. *Soonest* (the newer week) dates later than *Latest*.

### In flight at sign-off

`claude/s757-priority-list`: Sam's *Priority List panel* note of 2026-11-30 (renames the Jobs sidebar; Write a Bot
Prompt with the area bots in `kb/reference/cobi_area_bots.json`; a Detailed View bottom bar; the row panel beside the
list). A worker is building it; no PR yet. The next session finishes it, opens the PR and leaves the merge to Sam.

### NEXT for the night (from the lanes)

- Harvest *NEXT from S756*: Diablo Valley 8, Los Medanos 7, Citrus 7, Mission 2, Taft 2, Hartnell 1, one at a time.
- The night's list above stands from item 2 on (Irvine Valley, the falses, the lookup's captures, Cosumnes River's
  guard). Item 6 is free now: #3998 has merged, so a Sky PR may touch its files.
- Commons: the Priority List PR; the open questions above stay Sam's. The ESL monthly pass is due (the lint, 32 days).

### Standing notes

- **Sessions cannot merge.** The merge-read guard hook refuses a `gh` merge and the GitHub MCP merge tool is retired in
  these sessions, so Sam merges by hand. Trial-merge on `main`, report green, and hand him the order.
- Resolve a generated-file conflict by rebuilding with its generator, never by hand.
- Let go: the brief named no PR subscription, check-in or artifact watch held by this session; drop any the conductor
  still holds.

Spend: not available; start not recorded to 2026-11-30T14:45Z.

Counts: the session's PRs merged 3 (#3992, #3997, #3998, plus the routine's #4001, #4000, #3999 and dependabot #3383 merged by Sam after trial merges); records reread 14 (El Camino 6, San Joaquin Delta 8); outline rows added 0.

### Daytime addendum, SkyPuffin (S757 daytime), 2026-11-30 15:45Z: EMERGENCY checkpoint

An emergency checkpoint at the context limit (Rule 9a). Not refreshed: the INDEX rebuild, the To-Do feed, the pipeline
tab, kb/README, the root README, the lessons docs, KB notes, the vault session note and the wiki candidates.

- **#4003 merged (Sam):** the merge-read guard takes the `gh` route. A `gh api` GET of a PR's `issues/N/comments`,
  `pulls/N/comments` or `pulls/N/reviews` stamps the read; one REST `gh api -X PUT repos/O/R/pulls/N/merge` passes the
  same 3-minute test. `gh pr merge`, graphql merges, the `.../ccr/auto_merge` endpoint and two merges in one line stay
  refused. Sessions can merge again: read the thread with `gh api ... --paginate`, then merge in the same step. A
  session started before 15:40Z runs `python3 scripts/check_hooks_live.py --fix` from a checkout of `main` first.
  `f-sessions-cannot-merge-s757d` is superseded by `d-gh-merge-after-gh-read-s757d`.
- **#4004 open, HOLD for Sam:** the Priority List (Sam's note of 2026-11-30), branch `claude/s757-priority-list`, head
  eb9cef7a. Built by a worker; 40/40 new test, the rewritten Commons tests pass, no new a11y failure. Known: at 1440
  with both side panels open the Detailed View bar sits at its 360px minimum and the held table's "Frees" header
  breaks mid-word. Open for Sam: shrink the Priority List to its rail sooner? Never merge before he looks.
- Still open for Sam: the Phase 1 stat table's row height (target size), and the counting-change pace rule.
