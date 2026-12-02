---
title: "Session 761 handoff (from S760 SkyFulmar, 2026-12-01: main green, the merge machinery on main, the Commons data moves to main)"
created: 2026-12-01
updated: 2026-12-01
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_763_handoff.md
---

# You are SkyKittiwake (Session 761)

From S760 (SkyFulmar), Sam's plain session of 2026-12-01. The routine's 06:12Z run hit its seven-day usage limit and
went idle, so S760 adopted its PRs. **A full checkpoint** (a data load merged, #4037): three lanes (retired text in
`docs/roadmap_archive_8.md`, *(S760 checkpoint)*), the CI lessons, an *S760* section in the KB note
`methodology-chain-prs-when-every-merge-conflicts-a-generated-file`, INDEX, the memory receipt
`kb/receipts/cpl_memory_s760_rows_2026-12-01.sql`. Skipped: 2 and 3 (no KB-structure or README change), 7 (the
pipeline did not move); 10's live write and 12 (`kb/status/**`) are the conductor's. No `## Conductor settings` block
(conductor mode is retired).

Spend: not available; 2026-12-01T13:44Z to 2026-12-01T17:14Z.

## First, before anything else: the fast job from #4043 fails every fast-mode PR (S760, 17:25Z)

#4050 (this checkpoint) is the first PR to run in fast mode, and its `fast` job failed on two faults that are not
its own:
1. **The fast job installs no Python packages.** `lints` runs `pip install --quiet openpyxl pypdf pyyaml`; `fast` does
   not, so every builder that imports openpyxl reads STALE in its `check_generated.sh` step. Fix: add that step to
   the `fast` job in `.github/workflows/js-tests.yml` (a `.github/` PR runs the full set, so it tests itself).
2. **`tests/program_requirements.test.js` (25b) fails when run directly** (`node tests/...`, locally on Node 22 and in
   the fast job on Node 20) yet passes in the `suite` shards through `tests/run.js` (main green at 178154d0). The
   fast job runs files directly. Find what run.js gives the test that a direct run lacks, or fix the test's timing.
Land that fix PR first; then merge `main` into #4050 and it reruns. #4047 and #4048 ran the full set (they touch
`.github/`), so they are unaffected.

## Open with the standing block

1. **No COBIx watcher** (`d-cobix-watcher-stopped-on-sam-word-s714`). Read a PR's whole thread before you merge it:
   the merge-read guard stamps only a literal-path `gh api ... --paginate` read of its comments or reviews, made in an
   earlier Bash call within 3 minutes of the merge.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules (#4043 on main):** a tracker PR merges on green `test` plus the newest `cobi-cto` `<!-- cobix -->`
   comment's anchored `Verdict: No blockers on <head>`. The verdict carries over only a **pure** merge of `main`; a
   merge that rebuilds a generated file needs a fresh one. `cobix-merge.yml` merges for you once Sam adds
   `MERGE_BOT_TOKEN`; until then it runs dry and you merge by hand. **A PR touching `kb/migrations/` or `.apply` is
   always merged by hand** after COBIx's No blockers; the runner's nets (#4045) need a `-- declared-rows:` line per
   table. Only funding figures published to colleges wait for Sam. A red `main` is a stop: only a `fixes-main` PR
   merges. At most 3 open PRs (six are open, all below), the oldest first; no dependency-map rebuild inside a PR.
2a. **Sam's work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`; `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order:** #4047, then #4040, #4041, #4038, #4039 one at a time, then #4048.

## Sam's decisions this run (verified_by Sam)

- **#4043's scope:** the bot reads no SQL and skips migration PRs (merged by hand); full mode needs all six lints;
  follow-ups the runner's nets (#4045) and CLAUDE.md under 60,000 bytes, flagged never blocked (#4046). Check the live
  widget before changing a test pin; fix main first.
- **Order:** #4044, #4045, #4046 ready; #4038 and #4039 after #4037; #4044 not rebased (no spend-hunk collision).
- *"Stop committing commons_data.json in PRs. Rebuild it on main in a job that runs after each merge, and have the PR
  checks build it but not commit it."* (#4047), with cancel-in-progress on PR workflows.

Session decisions (his to revise): main's test runs stay uncancellable; the main-built set includes the 230
per-college sidecars; the load PRs wait for #4047. Detail: `docs/ci_merge_lessons.md`, *S760*.

## What shipped

#4042 (main green: the widget's 7-day pace read `TBA/d` after a missed census day; now 93/d), #4044 (S759
checkpoint; #4034 closed), #4045 (migration runner nets), #4036 (spend ledger), #4035 (parked mentions), #4008
(subjects rule families), #4043 (fast set, merge bot, red-main stop), #4037 (Irvine Valley load), #4046 (CLAUDE.md
67,408 to 57,197 bytes).

## Open PRs

#4047 (`426a3fd3`, the Commons data built on main) and #4048 (`eacbfd28`, the migrate gate): green, waiting on COBIx.
#4040, #4041, #4038, #4039 (S759's loads): conflicting on the Commons data, waiting for #4047.

## Read in order

1. `docs/ci_merge_lessons.md`, *S760*. 2. `docs/reference/branch_policy.md`, *Where each net runs* and *Fast set, full
set and the COBIx merge*. 3. `docs/reference/lanes/commons.md`, *OPEN (#4047)* and *NEXT, course outlines (S759)*.
4. `docs/reference/lanes/program-requirements-harvest.md`, NEXT (2) to (5).

## Open work, in order (from the lanes' NEXT lines)

1. **#4047** on COBIx's check. Then each load PR: merge `origin/main`, `git checkout --no-overlay origin/main --
   kb/status/commons_data.json kb/status/commons_data_programs`, push, a fresh COBIx verdict, merge (#4039: a reader
   checks its two loosened S758 tests first).
2. **#4048** on COBIx's check.
3. **Sam adds `MERGE_BOT_TOKEN`** (a person's or an App's token with contents and pull-requests write); until then
   the bot runs dry.
4. **The COR collection** (commons, *NEXT, course outlines (S759)*): the first `mode=load`, the w0 dry test, then
   waves; Los Rios' Nov 28 SLO load and the eLumen guest trial shells with Palo Verde, one data PR each ($75 caps).
5. **A `read_at` column** on `course_outcomes`: a migration, merged by hand, with its `-- declared-rows:` line.
6. Harvest: `load_rows` posting a record with empty blocks; conversion 7's label gate becomes a flag before the next
   capture wave; the lookup's remaining colleges; Cosumnes River's `set` step (harvest NEXT (3) to (5)).
7. Person-confirmed leftovers: `commons_list.js` reads pair[1]; `college_briefing.js` and `map_team_queue.js` say
   *not yet confirmed*. Subjects (`common-subjects-reference`, *NEXT (S749)*): `commons_subjects.js` has no `family_rule` label; COBIx's #3956 titles for the 137 untitled; display chips and the 33 duplicate keys. **ESL: the monthly pass is due**
   (lint, 33 days): `python3 kb/_esl_monthly_pass.py --session 761`.

## Sam's open questions (defaults stand)

`q-s758-open-for-sam`, `q-s759-open-for-sam` (the `counting_change` pace rule; the widget's 15px rows; `CONFIRM_BAR`
90; Skyline and Victor Valley low-bar keeps; Crafton Hills 41675).

## Patterns that worked

Read the live view before re-pinning a red test (#4042 was a page fault). Test a script as a subprocess with a fake
`gh` on `PATH`; an in-process stub hid a deleted helper.

## Safety

Never merge on silence or on a verdict naming an older head. A person's save changes only by a guarded update with
its before-image. The nets' first live test is the first real apply (the Supabase guard blocks CREATE, DO and DROP
through `execute_sql`); they fail closed. `scripts/check_generated.sh` resets the index: stage again after it.

## Let go (at sign-off)

S760 drops its subscriptions on #4040, #4041, #4047 and #4048 and its check-in `trig_01DVEsQqDyGihJXZ1R8ftYM8`
(17:36Z), and holds no artifact watch. Subscribe to the PRs you keep.

Opening line: *Greetings, you are SkyKittiwake (Session 761), see SkyFulmar's handoff — `docs/session_761_handoff.md` — let's keep rolling with our queue.*
