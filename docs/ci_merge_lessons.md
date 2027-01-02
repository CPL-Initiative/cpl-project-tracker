---
title: CI and merge machinery — Decisions & Lessons
date: 2026-12-01
updated: 2027-01-02
prs: [4011, 4027, 4028, 4032, 4042, 4043, 4045, 4046, 4047, 4048, 4052, 4053, 4054, 4056, 4058, 4061, 4138, 4139, 4144, 4148, 4149, 4151, 4154, 4183, 4184, 4185, 4186, 4187, 4188, 4189, 4190, 4591, 4595, 4596, 4599, 4600, 6119, 6223, 6228]
tags: [lessons, ci, merge, branch-policy, cobix, testing, migrations]
artifacts:
  - .github/workflows/js-tests.yml
  - .github/workflows/supabase-migrate.yml
  - docs/reference/branch_policy.md
  - kb/_outcome_read_order.py
  - scripts/supabase_migrate.py
  - scripts/cobix_merge.py
  - .github/workflows/cobix-merge.yml
related:
  - "[[docs/reference/branch_policy]]"
  - "[[docs/test_suite_speed_lessons]]"
  - "[[docs/kb-notes/methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh]]"
---

# CI and merge machinery — Decisions & Lessons

How a tracker PR reaches `main`: the `test` check, COBIx's check, the fast set, and the workflows that merge and
apply. The rules themselves live in [`branch_policy`](reference/branch_policy.md); this doc keeps what was learned.

## S759 (SkyPetrel, 2026-12-01): the merge rule widens, and main goes red on data

**Sam's rulings this day.** At 5:17 AM PT: only funding figures published to colleges wait for him; a migration apply
and a delete merge on green `test` plus COBIx's check, behind the safety nets (a backup copy before any delete or
overwrite, the receipt's undo line, a hard stop on DROP, TRUNCATE or more rows than declared, and the morning brief
listing changes to people's saves); migrations apply only from `main` after the merge; no *Fine* card for a migration
(`r-only-funding-waits-for-sam-sam-2026-12-01`). In session: COBIx's *No blockers* carries to a head that only merged
`main` in; Sam does not review diffs; a red `main` is a stop; PRs run a fast set; no merge queue yet
(`r-ci-fast-set-cobix-carryover-red-main-stop-2026-12-01`).

**#4043, the machinery (open at checkpoint, head `7642af79`).** Gate modes full, fast and carry
(`scripts/ci_fast_select.py`, `scripts/pr_change_same.py`); `cobix-merge.yml` with `scripts/cobix_merge.py`, which
merges only with the secret `MERGE_BOT_TOKEN` and reads an anchored `Verdict: No blockers on <40-hex>` line; a red-main
stop in `cor-wave-intake`; a `merge_group` trigger with no merge queue (its ruleset blocks the bots' direct pushes;
Sam: *"Fine, no queue yet"*); `supabase-migrate.yml` applies only from `main`. COBIx's eight findings are addressed, and
COBIx routes this PR to Sam once a head is clean. #4043 moves merge-rule prose out of CLAUDE.md, which still reads 65,018 bytes against the 60,000 budget; at ~13:35Z Sam deferred the rest: *"let .md go for now and we can clean up later."* The cleanup is later work, never a blocker, and the merge-rule tests read the moved passages in their new home.

**Lessons.**

- **A test pinned to live committed data breaks on a data day.** Three times on 2026-12-01: the seven-falses test after
  #4019 (#4028), the widget and noncredit-decisions tests (#4032), then three Commons tests after the 07:59Z census.
  Pin a fixture: [`methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh`](kb-notes/methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh.md).
- **Two test-fix PRs can deadlock.** Each is red on the failure the other fixes, so neither passes `test`. Put every fix
  for one red `main` in one PR, labeled `fixes-main`.
- **A merge made with the built-in workflow token starts no push workflows.** GitHub suppresses runs triggered by that
  token, so a bot merge with it leaves `main`'s push jobs (census, dependency map, migrate) unrun. That is why
  `cobix_merge.py` needs a separate `MERGE_BOT_TOKEN`.
- **A merge queue needs its ruleset to admit the bots' pushes.** The queue's required ruleset blocked the cron's
  direct pushes to `main`, so it waits.
- **A read ranking keys on the read's date, never the run number's size** (#4027, `kb/_outcome_read_order.py`):
  `int(run)` orders runs from different workflows arbitrarily. The loader ranks by the slices' `at`; the readers by
  `loaded_at`, standing in for the read date until a `read_at` column exists
  (`d-read-order-loaded-at-stands-for-read-date-s759`).
- **Postgres `en_US` collation is not byte order**, so an md5 over an ordered aggregate differs by sort alone. Sort with
  `collate "C"` in a receipt's read-back.

## S760 (SkyFulmar, 2026-12-01, 13:44Z on): main green, the machinery on main, the Commons data moves to main

Sam's plain session. The routine's 06:12Z run hit its seven-day usage limit and went idle, so S760 adopted its PRs.

**What landed.** #4042 fixed main: the census for Nov 30 ran 14 hours late (07:54Z on Dec 1), so the series had no Nov
30 row, and `commons_front.js` took each day's rise against the calendar day before. The live widget read `TBA/d`;
the fix takes the rise against the closest earlier day with a count, within 7 days, and reads 93/d. #4045 put the
safety nets in the migrate runner (`scripts/supabase_migrate.py`: one transaction per file, `-- declared-rows:
<schema.table> <N>` per table, a BEFORE UPDATE OR DELETE trigger copying rows into `<table>_backup_m<version>`,
`pg_stat_xact_user_tables` counts that must match, a dropped or truncated pre-existing table rolled back; 53 checks
against a real Postgres in CI). #4043 merged on Sam's go: the fast set on PRs, the full set on main, `cobix-merge.yml`
(merges on a green `test` and an anchored `Verdict: No blockers on <head>`, skips any PR touching `kb/migrations/`,
full mode needs all six lints, a red main is a stop); the bot runs dry until Sam adds `MERGE_BOT_TOKEN`. #4046 took
CLAUDE.md from 67,408 to 57,197 bytes on main (rarely used detail moved verbatim to reference docs; a test pins that
the size check flags and never blocks). Also merged: #4044 (the S759 checkpoint, with the routine's #4034 folded in and
closed), #4036 (the spend ledger), #4035 (parked mentions), #4008 (subjects rule families), #4037 (Irvine Valley).
Open at checkpoint: #4047 (the Commons data built on main) and #4048 (`supabase-migrate.yml` applies only a commit
that `commits/{sha}/pulls` shows in a PR merged into main), both green and waiting on COBIx.

**Sam's decisions (verified_by Sam).**
1. #4043's scope, in session: restore the `gh` helpers with an end-to-end dry-run test; take the SQL parsing out of
   `cobix_merge.py`, so the bot skips PRs touching `kb/migrations/` or `.apply` and a session merges those by hand
   after COBIx's No blockers (that hand merge was superseded on 2026-12-03, 12:59 PM PT: the merge workflow now
   merges a migration PR on COBIx's No blockers, #4138); the full set needs all six lints; `cobix_pr_loop.md` points at the verdict line.
   Follow-ups: the nets in the migrate runner (#4045), and a CLAUDE.md cleanup under 60,000 bytes where the size check
   flags but never blocks (#4046). Check the live widget before changing a test pin; fix main first.
2. Mark #4044, #4045 and #4046 ready; #4038 and #4039 after #4037; rebase #4044 only if its spend hunk collides with
   #4036 (it did not: a local merge and both builders agreed).
3. *"Stop committing commons_data.json in PRs. Rebuild it on main in a job that runs after each merge, and have the PR
   checks build it but not commit it."* Also cancel-in-progress concurrency on PR workflows. Relayed: *"merge #4043 as
   soon as test passes and COBIx has cleared its newest head"*, done.

**Session decisions (recorded, his to revise).** Main's JS-test runs stay uncancellable: `js-tests.yml` and
`secret-scan.yml` already cancel an outdated PR run per PR number, and a canceled main run would make the red-main
check read GitHub's `cancelled` conclusion and could stall merges. The main-built set includes the 230 per-college sidecars in
`kb/status/commons_data_programs/`, which conflicted too. #4045 merged before #4043, so #4043's wording was flipped to
"the nets are built". The load PRs wait for #4047 rather than take another rebuild round.

**Lessons.**

- **A red test on a data day can be a real page fault.** S759 read the three red Commons tests as pins on live data;
  the live widget showed `TBA/d`, so the page was wrong, and #4042 fixed `commons_front.js` and added two checks that
  take a day out of the series. Read the live view before re-pinning a test.
- **A generated file every load PR rewrites serializes the PRs.** Each merge conflicted the rest: #4036 conflicted
  #4037, #4040 and #4041; #4037 then conflicted #4040 and #4041. Building the file on main after each merge (#4047)
  removes the conflict instead of re-running the rebuild round per PR
  ([`methodology-chain-prs-when-every-merge-conflicts-a-generated-file`](kb-notes/methodology-chain-prs-when-every-merge-conflicts-a-generated-file.md), *S760*).
- **A COBIx verdict carries over only a pure merge of main.** A merge that also rebuilds a generated file changes the
  diff, so it needs a fresh verdict (COBIx said so on #4037). *Superseded (Sam, 2026-12-03, 5:23 AM PT): the
  verdict also carries over commits that only rebuild the generated status files, and no PR commits those files now
  ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)).*
- **An in-process stub of a module function hides its deletion.** #4043's tests stubbed `gh()` and `pages()` in
  process, so deleting them left the suite green. Run the script as a subprocess with a fake `gh` on `PATH`; the
  end-to-end dry-run test failed under the mutation that deletes them.
- **The merge-read guard counts only a literal-path `--paginate` read** of a PR's comments or reviews, made in an earlier
  Bash call within 3 minutes of the merge (`scripts/merge_read_guard.py`). A path built from a variable, or the read and
  the merge in one command line, does not stamp.
- **A workflow triggered only on main cannot diff against main.** Its gate compares `HEAD^..HEAD`;
  `course_outline_index` check 6 now accepts that.
- **The nets' first live test is the first real apply.** The repo's Supabase guard blocks CREATE, DO and DROP through
  `execute_sql`, so no live probe ran; the runner fails closed.
- **The runner pool's weight is main's full runs.** GitHub ran 17 queued runs at once on 2026-12-01; each merge starts
  one full set on main, so a burst of merges queues behind itself.


## S761 (SkyKittiwake, 2026-12-01, 17:46Z to 23:45Z): the fast job's three faults, a docs PR turns main red, the add-only max

Sam's plain session. COBIx's kickoff asked for a sweep before PR 1; the sweep (#4056) and the plan it fed are in
[`commons`](reference/lanes/commons.md), *OPEN (S761)*.

**What landed.** #4052 (the fast job installs openpyxl, pypdf and pyyaml), #4053 (the open-asks vault line is a notice
on a runner with no vault, `CPL_VAULT_CHECKED_ELSEWHERE=1`), #4054 (`tests/program_requirements.test.js` (25b) waits
for the 600 ms 503 retry), #4048 (`supabase-migrate.yml` applies only a commit from a merged PR), #4047 (the Commons
data built on main; `pages.yml` redeploys on *Commons data on main*), then the four S759 loads one at a time (#4038,
#4039, #4041, #4040), #4050 (the S760 checkpoint), #4051 (the funding page's memo link to ESS 26-75, merged by
`cobi-cto` on Sam's word for his 11 AM talk), #4056 (the sweep report) and #4058 (`fixes-main`: `kb/reports` withheld
from Pages). #4060 (PR 1) merged as `fe4c8d11` at about 23:41Z and `supabase-migrate` run 46772133834 applied it. Open at
checkpoint: #4061 (PR 18, main merged, waiting on its verdict), #4057 (PR S, draft). All four, #4061, #4057, #4063 and #4064, merged in S762.

**Lessons.**

- **A new CI mode needs one run per fault class before PRs depend on it.** The fast job's first runs failed on three
  faults no full-set run had met: no `pip install` (every openpyxl builder read STALE), no vault on the runner (the
  open-asks line failed), and a timing race in (25b) that passed only under `tests/run.js` (the fast job runs files
  directly). Each surfaced on a different PR, one CI round apiece.
- **A docs-only PR in fast mode can turn main red.** #4056 added the new folder `kb/reports/`; the fast set selects tests
  by the paths a PR touches and did not pick `pages_allowlist`, so the PR went green and main's full set went red.
  #4058 withheld the folder. Not yet fixed in the selector: a change that adds a path should select every whole-tree
  check, whatever names it touches ([`methodology-a-fast-test-set-cannot-see-a-new-path`](kb-notes/methodology-a-fast-test-set-cannot-see-a-new-path.md)).
- **The merge-read guard stamps only a literal-path read.** `gh api repos/O/R/issues/N/comments --paginate`, in an
  earlier Bash call, within 3 minutes of the merge; a path built from variables does not count.
- **Two load PRs that append to the same test's running count conflict.** Resolve by summing (#4040's census test
  kept both sides; the S741 count 1848 + 3 = 1851) and let the test measure it.
- **A checkpoint PR that lands after its loads conflicts on the status file.** #4050 kept its side of
  `program-requirements.json` plus the census's `gaps_noted` 2093.
- **An add-only load declares a max, never an exact count** (Sam, 2:59 PM PT): `ON CONFLICT DO NOTHING` inserts fewer
  rows whenever a key exists, so an exact count fails a correct load. Rows past the max go to `public.load_overflow`
  (3:01 PM PT). #4061 carries it; COBIx's blocker there (a temp `_mig_report` that outlived its transaction) was
  fixed by dropping it first, with a two-loads-in-one-session test.
- **One shared `.apply` makes every migration PR collide.** #4060, #4061 and #4057 each need it the same day; the
  plan's PR 19 (a per-file `-- apply-on-merge` marker) ends that.


## S771 (SkyDibbler, 2026-12-03): migration PRs merge on the check, a trigger that never starts, the token's Workflows permission

Sam's session; the merges were the COBIx workflow's.

**What landed.** #4138 (`scripts/cobix_merge.py` drops its `kb/migrations/` hold: a migration PR merges on COBIx's
No blockers, Sam, 2026-12-03, 12:59 PM PT; the funding-to-colleges hold stays), #4139 (`cobix-merge.yml` gains
`pull_request_target: types: [ready_for_review]`), #4144 (this doc's pointer: S760's migration hand merge is
superseded), and through the workflow #4106, #4141 (Butte), #4142 and #4143.

**Lessons.**

- **`pull_request_target` on `ready_for_review` ends in `startup_failure`, zero jobs, every run** (relayed after
  3:26 PM PT). The workflow file parsed and its tests passed; only a live event shows a trigger that never starts. The
  relay planned here was dropped (#4146 closed): GitHub restricts `pull_request_target` on public repositories by
  default, and the merge-delay audit below (#4151) replaced the trigger with the session's Ready comment.
- **A merge token needs the Workflows permission for any PR that edits `.github/workflows/*`.** The sweeps of #4142
  failed until Sam added it to `MERGE_BOT_TOKEN` (3:26 PM PT); contents and pull-requests write are not enough.
- **Two migration PRs share `kb/migrations/.apply`, so the second needs a main merge.** #4140 conflicted with the Butte
  migration #4141 on that one line and took `main` in (head `1148b29c`); a real conflict, so the re-merge was due.
- **A new committed `kb/reference` file needs its `pages_allowlist` line** in the same PR, or main's full set fails.

## Merge-delay audit (Sam's session, 2026-12-03, 3:55 PM PT): no dropped sweeps, a ready trigger, a retry on unknown

The audit, relayed for Sam's session, found three delays in `cobix-merge.yml` and `scripts/cobix_merge.py`. This PR
replaces the relay in #4146 (closed).

**Lessons.**

- **A workflow-level concurrency group counts skipped runs.** A run whose only job its `if` skips (a session's own
  comment, a JS tests run on a branch push) still takes the group's one pending slot and cancels the real pending run:
  workflow_run 47223243919 was canceled at 23:00:46Z by comment run 47223249402, itself skipped, and 47 of 100 runs
  that day ended canceled. The group now sits on the `decide` job, where a skipped job never enters it.
- **`pull_request_target` never started on this public repository.** GitHub's default policy restricts it there, so
  all six `ready_for_review` runs ended in startup_failure (47221242743 first, 47229575816 last). The file was fine. A
  session's "Ready for COBIx review on <head SHA>" comment now starts the sweep; its body is read only in the job's `if`.
- **Main going green is an event.** A held PR waits on main's JS tests, so a JS tests run on a push to main now starts
  a sweep, beside the runs on pull requests.
- **GitHub computes mergeability lazily.** The first read after a push often says `unknown`, and the sweep used to leave
  that PR for the next event. `run()` now re-reads every 5 s for up to 40 s, then decides, and logs the raw state of a
  `blocked` PR.
- **Name the events, never the cron's minutes.** The cron is a backstop; a doc that cites its minutes as the schedule
  tells a session to wait for a clock the events already beat.

## S772 (SkyQuokka, 2026-12-04): a test that read main's rebuilt file, the Ready comment sweep, a pinned-words conflict

Sam's session; the merges were the COBIx workflow's.

**What landed.** #4149 (`fixes-main`), #4151 (the merge-delay audit), #4154 (`CLAUDE.md`'s merge line names the
events), #4150 (the held Subjects codes), #4148 and #4153 (noncredit chip PR B and its page), #4156 (the display run on
its receipt), #4152 (the ESL monthly pass), and the carried #4122, #4120 and #4145; #4121 closed as superseded.

**Lessons.**

- **A test must not assert on a file main rebuilds.** `tests/commons_card_format.test.js` F3 read
  `kb/status/local_subject_titles.json`, which the nightly build rewrites; #4142 changed its generator (generated titles
  leave the Subjects queue), so main went red with no test-side change. #4149 gives F3 its own fixture. A test reads a
  fixture it owns, or the generator's output for a fixed input, never the committed product of a rebuild
  (`p-test-reads-nightly-rebuilt-status-s772`).
- **The Ready comment merges in minutes.** With #4151 a session's "Ready for COBIx review on <head SHA>" comment starts
  a sweep: #4149 went from Ready to merged in 2m45s, #4150 in 1m22s, #4156 in about 3 minutes
  (`f-ready-comment-sweep-merges-in-minutes-s772`). Post the comment once `test` passes on the head; never wait for the
  backstop cron.
- **Resolve only the conflicting hunks on a PR that pins Sam's words.** Merging `main` into #4148 and repairing #4122
  (whose text quotes his Dec 3 rulings verbatim), the session took `main`'s side only where the hunks collided and left
  every quoted line byte-for-byte; a resolution that rewords a pinned quote launders his words into the session's.
- **A hand-kept total cannot catch a misplaced row.** A worker on #4159 filed its hunt row in
  `kb/reference/area_hunt_seeds.json`'s `gaps` array instead of `rows`; no test failed, because `totals` is typed by
  hand and nothing compares it to the arrays. COBIx caught it (fixed at `63e01d71`); #4160 adds
  `tests/area_hunt_seeds_totals_test.py` so the file checks its own count and no full hunt row sits in `gaps`; it
  also surfaced 3 orphan `gaps` entries on `main` whose ids are not in `rows`.

## S773 (SkyPotoroo, 2026-12-04): a shallow clone's unrelated histories, a conflict decided by a ruling, the vault merge guard

- **A shallow clone refuses an old PR branch's merge as "unrelated histories".** `git merge origin/main` on #4101's
  branch (last touched S766) failed that way in a `--depth`-limited checkout: the merge base sat below the shallow
  boundary. `git fetch --deepen=300 origin main <branch>` found it (`50e80dee`) and the merge ran. Deepen before
  reading "unrelated" as real; never `--allow-unrelated-histories`.
- **A conflict whose sides are two rulings resolves to the newer ruling.** #4101 conflicted with `main` on `JOB_CARD`
  and the bots' `cards`: the branch had the Collect bottom-bar keys (`bar/outlines`, `bar/catalogs`), and `main` had
  the Collect cards Sam restored on Dec 3 (6:58 AM PT, `r-sbbar-views-sam-2026-12-03`). Taking `main`'s keys and
  adding only the PR's own three fold jobs kept COBIx's clear (it carried over in one comment) and the full local
  `npm test` passed.
- **COBIx's non-blocking notes become their own small PRs, in a row.** #4158's note 2 became #4163 (wording), and
  #4163's own non-blocking note became #4164 (the second key's fixture); each merged or cleared within minutes of
  Ready. Never push them onto the cleared PR.
- **The vault merge guard wants the comment read in a separate, earlier call.** `gh api .../merge` on a CPLBrain PR is
  refused until that PR's issue comments and reviews were read with `--paginate` in a prior tool call within 3
  minutes; a read in the same command does not count.
- **A gap orphan is now a test failure.** #4162 removed the 3 `gaps` entries whose rows S763 and S765 retired, and
  `tests/area_hunt_seeds_totals_test.py` check (4) fails any gap whose id names no row (it fails on the old file with
  exactly those 3 ids).

## S774 (SkyBettong, 2026-12-04): a loop that fails open, a family tried and removed, a fold with a fallback

- **A `for` loop inside a bash command substitution fails open.** COBIx's blocker on #4190: the history-rewrite
  workflow read the run statuses on `main` with `x=$(for s in queued in_progress ...; do gh api ...; done)`. The
  substitution's exit status is the last pass's, so a failed read on an earlier status left `x` short and the
  "nothing running" check passed. The fix (`2414db85`) guards each read inside the loop,
  `gh api ... || { echo "::error::could not read $s runs on main; refusing." >&2; exit 1; }`: the `exit` leaves the
  substitution's subshell at once with 1, the assignment takes that status, and Actions' default `bash -e` stops the
  step. `set -e` alone does not catch it: bash does not carry it into a substitution, and the assignment takes the loop's last status.
  Methodology note: `methodology-a-loop-in-a-command-substitution-fails-open`.
- **Try a rule's family at its source, then read what colleges did with its titles.** Batch 1 of the 601 credentials
  with no Common SUBJ added four issuer families; IBEW and the Iron Workers came out again because colleges credit
  their lineman, wireman and Level titles to CNST, HVAC and WEXP courses, and one family subject would have held those
  titles for a person. ICC (CBIT) and IAI (CRIM) stayed: 15 credentials (#4185).
- **A fold that draws another page's figures needs its own failure word.** #4188 folded College Data Collection's
  figures onto four Commons cards through `tiles()`; COBIx's note 3 found that a throw there emptied them silently.
  #4189 shows "TBA (they could not be drawn)" on each card instead, the funding vocabulary's word for an unmeasured
  figure, and check F8 breaks `tiles()` to prove it.
- **Done means live, on the receipt.** #4183's migration receipt was written `not applied` at merge; the apply
  (supabase-migrate run 47385210954) and the live SELECT (2026-12-04T17:30Z, 8 rows) are recorded on it at the
  checkpoint, so the receipt, not the chat, says the rows are there.

## S781 (SkyPipit, 2026-12-08): a re-run keeps its merge base, a ruled literal pinned by a test, a showcase rebuild placed by job

- **Re-running a PR's failed jobs reuses the original merge base.** #4348 went red because `main` was red; after
  #4346 fixed `main`, the single re-run still tested the old merge (`34c0f777`) and failed the same way. Only
  `update-branch` (once, explained on the PR) picked up the fixed `main`. A re-run answers "was it flaky", never
  "is `main` fixed now".
- **A ruled exception is pinned, then subtracted.** Sam's dark-mode call (Dec 7, 8:34 PM PT, relayed by COBIx) keeps
  the dash's literal white background. #4346 checks each ruled declaration appears exactly once, then strips both
  before the no-raw-hex scan, so the exception cannot grow and the look does not change.
- **Put a rebuild in the job that owns its inputs.** The Innovation Showcase rebuild first went into
  `commons-data-main.yml` and broke `commons_data_main_built_test.py`, which pins that job to the Commons files. It
  moved to the daily build (#4348), before the dashboard copy step, with the block count pinned 57 to 58.
- **Done means live, on the receipt.** WEXP A2 (#4345) applied in supabase-migrate 48009079867; receipt `2afcf132`
  records the live SELECT (0 `merge_into` rows left, HORT M10KU kept, Feather River's 2 held).

## S794 (SkyWren, 2026-12-11): a label re-run tests a stale merge, `behind` never comes, the gate stops growing

- **A label re-run tests GitHub's cached merge ref.** The night run (S794n) gave nine cleared PRs a fresh `test` by
  adding the `cobix-review` label. Each new run checked out the PR's merge ref as GitHub had last computed it, which
  predated the morning's `main` fixes, and every one failed on the old red `main`. Only a real branch update
  (update-branch, or merging `main` in) recomputes the merge. Note:
  [`methodology-a-rerun-tests-the-original-merge`](kb-notes/methodology-a-rerun-tests-the-original-merge.md).
- **GitHub never reported `mergeable_state` `behind` here.** #4595's `freshen()` (update-branch for a cleared PR whose
  `test` failed behind `main`) keys on `behind`, yet #4590 at `behind_by` 4 read `unstable` and #4552 at `behind_by`
  61 read `clean`: the repo has no require-up-to-date rule. Known bug; the follow-up keys on the compare API's
  `behind_by > 0`. Note:
  [`methodology-mergeable-state-behind-needs-the-up-to-date-rule`](kb-notes/methodology-mergeable-state-behind-needs-the-up-to-date-rule.md).
- **Red `main` from a data load, fixed in the fixture.** Chaffey's outlines loaded at 12:19Z and hid a line
  `tests/commons_clarity_units.test.js` expected; #4591 (13:48Z) deletes Chaffey's live outcomes inside the fixture,
  so the test pins the logic, not the day's data.
- **The carry rule (Sam, 2026-12-11):** *"carry COBIx's verdict across update-branch merges only when the only commits
  added since the cleared SHA are clean merges of main (no new PR edits pushed on top)."* Built as
  `only_main_merges()` in #4595 (15:02Z), with the standing allow rules in `.claude/settings.json`.
- **Fail open, one gate change at a time.** Sam's worry, *"we stop all jobs to fix the fixes that stopped the jobs"*,
  set the session's terms: a new guard fails open, one gate change lands before the next, and a fix that misbehaves is
  reverted, never patched over. Fix 1 (#4596, draft, COBIx No blockers on `b5a3d344`) pins the JS suite's live data
  at `refs/tags/ci-pin-status-green` and fails open; it waits until the wave drains and #4595 sweeps cleanly.
- **Runner starvation is the real queue.** A PR starts about 15 jobs against about 20 concurrent runners on the free
  plan, so 10 to 14 JS test runs queued most of the morning. Sam is moving the org to a Team plan through the
  business office. The failure-watch workflow fires about 300 runs a day (most skipped, 10 to 20 s each); a trim was
  offered, not approved.
- **The auto-mode classifier refuses a combined command.** A cancel plus update-branch in one Bash call was denied
  twice; the same update-branch calls one by one went through, and Sam later granted the combined command once.


## S795 (SkyFinch, 2026-12-11): the `behind` fix, and a red check after the clear

- **The gate's freshen keys on the compare API now (#4606).** `freshen()` ran only on `mergeable_state == "behind"`,
  which GitHub reports only under a require-up-to-date rule this repo does not set, so it never fired. It now reads
  `repos/.../compare/main...<head>` and freshens when `behind_by > 0` and `test` failed; a compare error gives `None`,
  which never freshens (fail open). Tests in `tests/cobix_merge_test.py` hold it at 0 and at `None`.
- **A PR's own data change can turn its lints red.** #4581's universe edits staled `kb/side_by_side.json` and
  `prototype/ccr_remint_blast.json` (lints 5 and 6); #4566's handoff `Spend:` line staled
  `kb/reference/model_spend_daily.json` (lints 3). The fix is the PR's own rebuild, pushed once, then a direct ask for
  COBIx's re-review; it carried the verdict both times.
- **Read a check's newest run before calling a PR red.** COBIx corrected #4552: its failure was the older 13:22Z run and
  the 15:18Z run passed. A PR's check list keeps every run; only the newest on the current head counts.
- **Cancel only stale `main` runs to free runners.** Four queued `main` JS test runs were canceled (the newest kept);
  the classifier refused the loop until Sam granted that exact command once.

## S802 SkyPhalarope (2026-12-13): a pin of bot data held a code-derived file

- **`main` went red on a file the pin held, not on a code fault.** Run 49046711474 failed admin_tab's
  "cobi_admin_surface.js in sync": `scripts/pin_status_data.sh` restores every file changed since the pin only by
  `github-actions` commits, and `kb/dependency_map.json` is one of them (a bot rebuilds it hourly) though it is derived
  from code. A person's commit built from the current copy then read stale against the pinned one.
- **Fix #4694 (`fixes-main`)** excludes `kb/dependency_map.json` from the pin; reproduced locally both ways;
  `pin_status_data_test` 15/15. Its first CI red was staleness (`receipt_move_gate` wanted `kb/row_audit/2026-12-13.md`
  from `main`) plus a checkout fetch failure, left to the merge workflow's freshen. Note:
  [`methodology-a-data-pin-must-exclude-files-derived-from-code`](kb-notes/methodology-a-data-pin-must-exclude-files-derived-from-code.md).
- **The rule:** who commits a file does not say what it is. A pin of bot-written files excludes every file a generator
  derives from code, or the pin and the code disagree.

## S816 SkyDunlin (2026-12-15): three causes of one red main, and the pin's siblings

`main` went red at 16:38Z and #4863 (`fixes-main`, merged 18:08Z) fixed three causes at once. (1) #4852 and #4853 each
passed alone and disagreed on the order of the Stories sync `mode` options; check H in `tests/stories_sync_now.test.js`
now compares the choices as a set, since the order carries no meaning. (2) A person's save in the Stories manager
marked Valencia for the closing panel (sync run 49589820243), and `tests/innovation_showcase_pages.test.js` asserted
the page never says *valencia*: a test that pins a person's current choice in data fails on that person's next save.
The guard moved to the template, whose closing figure holds only the placeholder. (3) `scripts/pin_status_data.sh`
restored a stale `cobi_admin_surface.js` beside the current `docs/reference/dependency_map.md`, failing
`admin_tab.test.js` in CI only; both joined `CODE_DERIVED`. S802 met the same class with one file: a file the hourly
job builds from code must leave the pin together with every sibling built from the same code, or the pin pairs a
stale file with a fresh one. Four cleared PRs (#4858, #4859, #4860, #4862) waited only on main's green run.
Rows: `status-pin-code-derived-siblings`, `test-pins-persons-choice-in-data`.

## S817 SkyKilldeer (2026-12-15): a test that reads bot-added data fails only under the status pin

`main`'s JS tests went red on 6b1e3da (run 49623192284, Sam's report); #4872 (`fixes-main`, merged `ee291abd`) fixed two
causes. (1) `tests/library_team_library.test.js`'s logo check read live story data. CI's suite job runs
`scripts/pin_status_data.sh` (pin `5676afc7`), which sets aside files a bot added after the pin, including the 14 logos
under `library/my-cpl-story/logos/`, so in CI no story had a logo. The test now sets a logo on the tab's own copy of the
stories. (2) `tests/cpl_funding_dialogs_center.test.js` printed *7 checks, 0 failed*, a shape `tests/lib/check_ledger.js`
cannot read, so its floor of 7 (recorded with #4866) read as a lost count; it now prints *7/7 checks passed*. Both
reproduced by running the pin script in a scratch worktree. A test passes locally and fails in CI when it reads data a
job writes: give it its own fixture, and print the ledger's `N/N checks passed` shape. Rows:
`status-pin-removes-bot-added-files-tests-need-fixtures`, `check-ledger-reads-only-n-of-n-shapes`.

## S821 SkyPhalarope (2026-12-16): main green on the pin, every PR red on the tree, and a run that started too early

- **What happened.** #4923 (merged) put a third job under *COBI is working on* (the subject rulings). `main`'s full
  suite reads the Commons data pinned at `ci-pin-status-green` and stayed green; each PR's `fast` job reads its merge
  tree and failed `tests/commons_cor_source_rulings.test.js` D7, which expected one or two jobs. #4930's `fast` job and
  #4933's `test` went red on a check neither PR touched.
- **The fix.** #4932 (test-only, label `live-data`) computes the expected count from the data.
- **The trap after the fix.** #4933's run started seconds before #4932 merged, so it tested a merge commit without the
  fix. One re-run of failed jobs reused that same merge ref and failed the same way. A cleared PR is never pushed to,
  so it waits on the merge workflow's freshen step (a cleared PR whose `test` failed behind `main`; Sam, 2026-12-11).
- **Lesson.** When every PR fails one check and `main` does not, compare the pinned data with the tree before touching
  the PRs. After a fix merges, spend no re-run on a run that started before it. The note:
  [`methodology-a-rerun-tests-the-original-merge`](kb-notes/methodology-a-rerun-tests-the-original-merge.md), *Main can
  be green while every PR is red*.

## S822 SkyDunlin (2026-12-16): the same red-PR pattern twice, and a library the quick job lacks

- **The card-format test (#4942).** `tests/commons_card_format.test.js` F6 failed on every PR while `main` stayed green:
  main's suite reads the pinned Commons data and a PR's quick job reads the PR tree, where the Subjects card had newer
  jobs the fixture did not clear. The fix made the fixture clear them. S821 met the same shape with a different test;
  the lesson stands: compare the pin with the tree first.
- **Pillow in the quick job (#4940).** A test that imported Pillow bare failed the quick CI job, which does not install
  it. Guard the import and print the skip, so the job says what it did not check
  (`p-ci-fast-job-has-no-pillow-s822`).
- **The Supabase write guard refuses `replace()`.** The repo's guard on data statements refused one that called
  `replace()`; write the literal values instead.
- **The vault's merge-read guard** wants the PR's comments and reviews read in a separate call before the merge call.

## S823 SkyGodwit (2026-12-16): red tests a PR does not touch, and a single-source guard

- #4950 failed two test groups on files it never touches (`priority_order_of_operations.test.js` O7;
  `innovation_showcase_pages`, `library_team_library`, `public_library`), all passing locally on main `cc48c45f` and on
  the head merged with main. The answer was one re-run of failed jobs once the run finished, not a code change.
- A PR that reads the credential rename maps itself fails `tests/credential_title_resolver_single_source_test.py` in
  CI's quick check; import `kb/credential_aliases.py`, the one resolver.
- The privacy plugin refuses some Bash commands that read `excel_to_dashboard.py` or `index.html`, or append with a
  heredoc; the Read, Grep, Edit and Write tools work.

## S880 (2026-12-28): two checks the short run skipped ([#5720](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5720))

- **The Pages list was never picked for a new file.** [#5714](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5714) added `kb/cert_graduate_first.json`; its short run was green and
  `main` went red. `tests/pages_allowlist.test.js` (5 seconds) now runs on every pull request, by the picker's `ALWAYS` list.
- **A comparison with no base passed.** The tracked rows' test reads its base from the merge commit's first parent now, and a
  pull request's run fails when it cannot find one.
- **One suite sat on *setup-node* for 45 minutes** while the other thirteen parts of `main`'s run finished in 20. The 60-minute
  limit in `js-tests.yml` is what frees `main`'s queue. The merges behind it waited.
- **A failed checkout is not a red test.** GitHub answered HTTP 408 to one part's fetch. Read the job's log to the first error,
  wait until the whole run has finished, and run the failed jobs again once.
- The how and why, for any repository: [`methodology-a-fast-test-set-cannot-see-a-new-path`](kb-notes/methodology-a-fast-test-set-cannot-see-a-new-path.md).

## S881 (January 1, 2027): one build turned `main` red in four places ([#6119](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6119))

- **A list joined the nightly build, and the tests met its first night.** The daily build of 12:24 AM PT rebuilt the College
  Courses list for the first time. One red check was a fault: the Adult Ed page named five issuers by the raw catalog. Two
  pinned data that now moves ([note](kb-notes/methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh.md)).
  Before a list joins a nightly build, run that build in a scratch copy, and the whole test set on what it wrote.
- **The fourth fault hid behind the first three.** A lints job stops at its first failure, and GitHub's list of a job's skipped
  steps is not whole. The 57 steps on that list ran by hand and passed, and the one that reads `kpi_history.json` for gaps was
  not on it. Take the steps behind a failure from `js-tests.yml` itself (175 more that night).
- **The night's own build had already failed** at its second conflict, because loads and merges landed while it ran (run
  53099161515). The next one went through once nothing else landed (53109590548). The rule stands in
  [`pipeline_reference`](reference/pipeline_reference.md), section 6.

## S881 (January 2, 2027): an edited verdict, and a day's answers that met the tests at night ([#6228](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6228))

- **A verdict that COBIx edits holds its pull request, and nothing on the page says so.** `scripts/cobix_merge.py` reads an
  edited comment as no verdict, by design, since any writer can edit one. COBIx cleared [#6223](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6223) at 8:58 PM PT and edited the
  comment 14 seconds later. Its `test` passed at 9:08 PM, and it stood until the same verdict came as a new comment at 11:28 PM.
  When a cleared pull request does not merge, compare `updated_at` with `created_at` on COBIx's newest comment, and ask for the
  same verdict as a new comment.
- **A file of answers is green in its own pull request and red a build later.** The 391 subject listings ([#6221](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6221),
  [#6222](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6222)) went live at 8:45 PM PT, and the daily build brought them into the committed files at 10:35 PM. Six tests were red
  on `main` from 10:41 PM to 12:33 AM, and only their fix merged. Four asked for the answer that a listing had just replaced, and one
  found a common subject that the listings had put back in use still hidden from a pick list. A check that carries a dated
  ruling reads the newest saved answer for its college and code now, and the ruled value where none is saved
  (`tests/newest_subject_answer.py`). Before the next file of answers is applied, run the build with them in a scratch copy, and
  the tests on what it wrote ([note](kb-notes/methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh.md)).
- **A scan is as old as the map it reads.** The sixth test named *My College* as a tab that nobody had ruled on. The scan reads
  the dependency map, which `main` rebuilds once an hour, and the tab had left the site since. It proposes only tabs that the menu
  holds now.
