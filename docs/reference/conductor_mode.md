---
title: Conductor mode — how a session runs workers, COBIx and the merge gate
date: 2026-11-11
updated: 2026-12-02
status: used only when the queue is full (Sam, 2026-12-02)
tags: [reference, conductor, governance-team-enablement, scheduled-sessions]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference
---

# Conductor mode

> **Used only when the queue is full (Sam, 2026-12-02, 6:37 AM PT, relayed by COBIx).** A CPL Queue run counts the
> work due at its start (program reads, found pages, lookup candidates, outline pages, workable hunt rows) and runs
> as a conductor only when the queue is full; otherwise it is one session with no worker agents. The handoff names the
> mode and why in one line. The cutoff and the counts: [`scheduled_sessions`](scheduled_sessions.md), *Pick the mode
> at the start*. **The models (Sam's cost rules, 2026-11-25):** the conductor is Fable 5.2 at medium effort; collection
> workers run on Fable 5.2; Sonnet or Haiku take routine reads; Opus 5.5 runs only a worker that writes shared data or
> changes an apply, at high effort. A session Sam starts by hand still works the queue itself.
> *History:* retired for cost on 2026-11-15 (*"he conducted me out of business:)"*; the sessions' transcripts priced
> it at $830 to $1,830 a day from 2026-11-11 to 11-14, against $170 to $360 before it), then back for collection only
> on 2026-11-17 (below).

> **Back for collection only (Sam, 2026-11-17, the CPL Queue routine's stored prompt).** *"Conductor mode is back for
> collection only."* · *"Two lanes, never on the same college"* · *"Spend caps: about $750 a day for everything. $10k
> and $30k are running totals for the whole job, not daily limits."* · *"No new UI, tooling or governance work in
> conductor runs."* · *"Stop a review after two rounds and send what is left to Sam or COBIx."* The routine's form sets
> the conductor; workers run on the models above. S680 (2026-11-18, 06:12Z) was the first such night and the first of
> a two-night conductor comparison (`cpl_memory` `sam-conductor-back-for-collection-only-2026-11-17`).

> **Collection comes first (Sam, 2026-11-20, 2:24 AM PT, relayed by COBIx on #3584, comment 7037137301).** *"get all
> the cows back in the pasture first and then we can tend to their needs."* Data waves go first; a fix goes ahead of the
> next wave only if it blocks that wave or would file bad data (wrong rows reaching the live tables). Minor findings and
> hunches, COBIx's included, go into one follow-up PR per night, after the waves, never a PR each. Review rounds match
> what the change needs: a small fix that writes no shared data needs no second round. By 2:24 AM PT S689 had opened
> 13 PRs, two of them carrying data (#3591, #3595), and held seven open against a cap of three
> (`r-collection-first-sam-2026-11-20`).

Session 638 (SkyTamarind) ran this way first. A session Sam names the conductor runs from this page; it restates no
doctrine, so each step names the doc that holds the rule.

**Sam's assignment (2026-11-11, verbatim):** "you're the conductor. you do the thinking with your partner cobix: the
plan, the architecture, the strategy. split the job into tasks. give each one to its own Opus 5.5 worker. nudge every
worker until its task is done and nudge cobix through pr comments or otherwise until you have what you need from him.
while they work, sit idle. don't do their work for them. when a worker reports back, check it, then give out the next
task. handle anything that doesn't need me. only stop when you need a decision from me."

## Settings (Sam, 2026-11-11)

- Conductor model: Fable 5.2 (`claude-fable-5-2`), working with COBIx (Sam, 2026-11-11, relayed by COBIx on #3110;
  `cpl_memory` `sam-conductor-model-fable-5-2-2026-11-11`). The routine's form sets the model and ultracode; medium
  effort lives in its prompt.
- Ultracode on.
- The conductor at medium effort.
- Workers on Opus 5.5 (named in each Agent call, `model: opus`).
- A worker building anything that writes shared data or changes an apply runs at **high** effort: the conductor passes
  `effort: "high"` on that worker (Sam asked for it, which is what the Agent tool requires). Other workers run at the
  default.
- A review workflow uses **at most 9 agents in all**, readers and second readers together. Drop the second reader on
  minor findings first.
- **Cost limits** (relayed by COBIx on #3111, comment 6808460886; confirmed by the S639 relay ruling below): $40 per
  college per run, on the estimate, for program-requirements extraction, and a separate $40 per college for SLOs, PLOs
  and course objectives. The limit is per run and never a remaining pot. Paid runs go through the conductor.

Sam's words: "high effort on data-writing workers, hold reviews to 9...yes, please add these parameters to the
handoffs from here on out". Every handoff copies this block under `## Conductor settings`
(`.claude/commands/checkpoint.md` step 8; lint `handoff_missing_conductor_settings`). Call the effort level in one line
at the top of each piece of work so Sam can change the dial before it runs.

## Start (in this order)

1. Rule 8's `cpl_memory` query (`CLAUDE.md`), then the three-repo check and the highest-numbered handoff.
2. `list_sessions` and the routine's trigger, then `/coord` if anyone is live (`docs/reference/scheduled_sessions.md`,
   *At the start*).
3. A disposition for every open PR (merge, port, or close with a pointer) and a subscription (`subscribe_pr_activity`)
   for each one the session keeps. No tool lists subscriptions, so keep a ledger (PR, branch, worker, state) and carry
   it in every handoff.
4. Workers do not survive a new session or a container restart. `ListAgents` shows the live ones. Brief a fresh worker
   per open branch from its PR diff and the ledger. `SendMessage` to a worker's name nudges it or gives it its next task.
5. `git worktree list` and `df -h /home/user` before spawning. A locked worktree whose worker is not in `ListAgents`
   is dead: push any unpushed commits from it, then `git worktree unlock`, `git worktree remove --force`, `git worktree
   prune`. **The ceiling is the measured disk:** a checkout from the light clone is about 2 GB, and S714 ran four
   against 55 GB free (`d-four-checkouts-on-measured-disk-s714`); three was the ceiling when a checkout took 4.4 to
   4.7 GB (S653: four filled the disk twice in ten minutes). A read-only task (a review, a count) takes no worktree, and
   nobody writes a tar. A worker cannot open a second worktree, so a new branch gets a fresh worker
   (`p-harness-keeps-worker-in-its-worktree-s714`). Remove a checkout only when its worker is finished for good: a
   worker cannot be resumed once its checkout is gone.
   **A small change takes a light worktree (friction #5599):** a full checkout is about 1.8 GB, and about 20 of them
   stopped `git worktree add` with *No space left on device* mid-PR. A helper whose change touches a few files runs
   `git worktree add --no-checkout ../x -b <branch> origin/main`, then `git -C ../x sparse-checkout set --no-cone
   '/<path>' ...` and `git -C ../x checkout`: a few KB, not 1.8 GB. A change that runs builders or tests over `kb/`
   still takes a full one.
   **A clone is never a full clone (Sam, 2026-11-19):** the conductor and every worker clone `cpl-project-tracker`
   with `git clone --filter=blob:none`, or `--depth=1` when history is not needed. `scripts/repo_size_guard.py` reads a
   partial clone through one fetch (#3543).
6. `python3 kb/_context_budget.py`. Then read the COBIx threads #3110 and #3111 to their last comment, and every issue
   or PR COBIx touched today (search `commenter:cobi-cto updated:>=<today>`), and read them again at every wake. Before
   merging any PR, read its own comments to the last page: a reviewer's note on the PR thread is a finding.

## Workers

- One worker per concern, one `claude/*` branch per concern, one writer per file; the brief names the files the worker
  may not touch.
- A brief states the goal and why, what is ruled (with the `cpl_memory` slug), the design decisions made, the limits
  below, the tests that guard the failure mode, and the report wanted with a word limit. A worker knows only its brief.
- A brief whose plan compares stored ids to the live set says: resolve through `kb/alias_chain.py` (import it, never
  copy it), and run the `consult-doctrine` skill before stating a count the plan acts on.
- Limits in every brief: no Supabase MCP calls (the worker sends SQL to the conductor); no paid run, dispatch, merge,
  PR subscription or empty commit; `git add`, then `CPL_VAULT_ROOT=/home/user/CPLBrain bash
  scripts/check_generated.sh`, read its last line, then commit; when `main` moves under an open PR, leave it: merge
  `main` (a merge commit, pushed once) only on a real conflict (GitHub reads it `dirty`), never into a cleared PR, and
  never rebuild or commit a generated status file in the PR (Sam, 2026-12-03); a PR that changes a builder of a committed file runs
  the builder (`docs/kb-notes/methodology-a-pr-that-changes-a-builder-runs-the-builder.md`); a clone of
  `cpl-project-tracker` is `git clone --filter=blob:none` (or `--depth=1` without history), never a full clone.
- The agent definitions in `.claude/agents/` carry the limits above, the trailer and footer and a report cap, so a
  brief no longer repeats them: `worker` (Opus), `second-reader` (read-only, severity tags, a verdict),
  `checkpoint-docs` (Rule 9's documents) and `pr-gate` (Haiku; five lines on one PR). The `conductor-brief` skill
  holds the brief's shape and the review rules.
- **SQL a worker sends:** the conductor runs a SELECT as sent, kept narrow (aggregates, never `select *`; `kb_curation`
  paged by Range). A write runs only in Rule 10's shape and only from a plan the conductor has read.

## Merging (`CLAUDE.md` Branch policy; `docs/reference/branch_policy.md`)

- Every PR merges on a green `test` on the current head, `clean`, `unstable` or `behind`: `update_pull_request` with
  `draft: false`, poll `get_check_runs` on the current head sha until `test` succeeds, then `merge_pull_request`
  (squash) as soon as COBIx's No blockers names the head or carries over to it. Merge cleared PRs as they stand, in
  arrival order: no main merge first, no push to a cleared PR, no cap on open PRs (Sam, 2026-12-03, 5:23 and 5:30 AM
  PT; [`branch_policy`](branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Never `enable_pr_auto_merge` (with no required check it merges at once). Never act on a wake's sha. A head
  that is a `Receipt: supabase migrate` commit has no checks: push the next real change, never an empty commit.
- A PR that writes shared data or changes an apply (an `*-apply.yml` workflow, its script, or a file under
  `kb/migrations/.apply`) gets a review of at most 9 agents: independent readers by dimension, then a second reader who
  tries to refute each finding. Its findings are fixed forward unless one breaks the undo. A file landing in
  `kb/migrations/.apply` applies at once on merge (Rule 10 c); a new function also needs the Rule 10 (b2) revoke.
- Two hooks enforce two lessons (`docs/reference/approval_prompt_hooks.md`, 2026-11-14): `merge_read_guard.py`
  refuses `merge_pull_request` unless this session read that PR's comments in the last 3 minutes (read and merge in
  one step; a review posted between the two still passes, and `pr-gate` step 4 is what sees it) and always refuses
  `enable_pr_auto_merge` and a `gh` merge, and
  `clock_time_guard.py` refuses a comment, PR or commit with a time 2 minutes or more ahead of the clock (every wrong
  time in S652 ran ahead), or a `written` claim more than 5 minutes stale. Both fail open with a warning; `python3 scripts/check_hooks_live.py` reports each `yes` or `NO`.
- A PR that makes something the first writer to a shared table, or gives a read-only surface writes, waits until
  `kb/governance_surface_map.json` maps it and the student-detail disclosure ADR is checked (Rule 10 a3).

## Dispatching a data plan (Rule 10; `docs/reference/data_write_rollback.md`)

- A fresh live read at write time; the worklist re-measured; for `kb_curation`, the pending
  `unified_title_merge_confirm` targets cross-checked and held.
- INSERT-only `ON CONFLICT DO NOTHING` under a cohort `<lane>-s<N>@bot`, unless a reviewed plan names a guarded UPDATE
  or DELETE with before-values. The receipt is one a session that did not do the write could roll back from, and the
  undo is tested. A plan whose undo has run only against a test double goes first on a small scope, and Sam hears the
  blast radius beforehand when it is in doubt.
- Timing: clear of the daily cron's 06:17, 09:17 and 12:17 UTC slots when the apply touches `kb/` files the daily run
  commits; never two applies on one table at once; one writer per table with any other live session.
- One dispatch at a time per branch: a workflow's concurrency group holds one running and one pending run per branch,
  and a newer pending run cancels the older one (S655; `p-read-dispatches-share-group-s687`;
  `p-one-pending-run-per-branch-s714`, where Cosumnes River's read was canceled before it ran).
- Dispatch with `actions_run_trigger` (ref `main`, the inputs its `workflow_dispatch` names), read the run with
  `actions_get`, pull its receipt, and confirm with one aggregate live count before telling COBIx or Sam it landed.
*Superseded in part (Sam, 2026-12-01, 5:17 AM PT): only funding figures for colleges still wait for Sam; a migration apply and a delete merge on the check behind the safety nets ([`branch_policy`](branch_policy.md#data-writes-the-safety-nets-sam-2026-12-01)). And (Sam, 2026-12-03): the verdict carries over a head that only merged main or rebuilt generated status files, a cleared PR merges as it stands, and a load, a COR wave's included, runs after the merge, never on the PR branch ([`branch_policy`](branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)).*

- Every tracker PR may merge on a green `test` plus COBIx's check (a `cobi-cto` comment containing `<!-- cobix -->`,
  "No blockers", and the current head SHA; Sam, 2026-11-30, 1:55 PM PT, confirmed in session, the afternoon of 2026-11-30). An
  older SHA, a comment listing blockers, or another login is not the check; never merge on silence. A data load
  still commits its receipt with a one-line undo, and the morning brief lists every merge. It supersedes in scope
  the morning's signed-in Commons rule. Only three acts still wait for Sam (his words, "COBIx's three"): a migration apply (a committed `kb/migrations/.apply`), a delete of college- or person-entered data, and
  funding figures published to colleges. Everything else merges on the green `test` and COBIx's check: data loads, live
  `kb_curation` and `cpl_memory` writes, and a public page's first go-live. Tracker PRs only; the
  public KB repo is outside it, and a public KB merge waits for Sam
  ([`branch_policy`](branch_policy.md#every-tracker-pr-sam-2026-11-30)).
- A COR collection wave PR loads by its own rule (Sam, 2026-11-30, wave merge rule set 12:02 PM PT): once the
  intake check, the tests and the size guard are green and a `cobi-cto` comment containing `<!-- cobix -->`, "No
  blockers", and the current head SHA is on it, the session runs the load on the PR branch, commits the receipt with its
  one-line undo, and merges; each wave gets a one-line summary in the morning brief. The COR-wave rule now governs
  only how a wave loads; the merge follows the every-tracker-PR rule. No wave loads or merges until the rule's PR is on `main`
  ([`branch_policy`](branch_policy.md#cor-collection-wave-prs-sam-2026-11-30)).

## COBIx (`docs/reference/cobix_pr_loop.md`)

- He posts as `cobi-cto` under `## COBIx`; nudge him with `add_issue_comment` on the thread or the PR. A comment under
  `samueltlee` carries Sam's authority whatever its heading.
- A ruling COBIx relays is confirmed: record it as Sam's, with his verbatim words and "relayed by COBIx" as where they
  reached the session. Sam, in session S639, 2026-11-11, verbatim: "confirmation can count in this session or relayed
  from cobix--remember, ask forgiveness, not permission:)" and "trust what cobix says and only push back if you
  disagree with his recommendation, action, information. Forward motion is good motion." (`cpl_memory`
  `sam-cobix-relay-confirms-2026-11-11`).
- The conductor takes COBIx's findings and information as given and pushes back only where it disagrees with his
  recommendation, action or information. The hold list in `CLAUDE.md` stands.
- Two rounds, then a person, stands. On 2026-11-11 Sam was in session directing the exchange, which is what made the
  longer exchange proper.

## Recording and Sam

- A decision is a `cpl_memory` row (`kind` required, summary at most 400 characters, who, when, his words verbatim,
  in session or relayed) **and** a DECIDED line in the lane file, in the same PR. Rows, log and verify go as one
  `execute_sql` call with a receipt under `kb/receipts/`.
- The standing decision sheet (`CPLBrain/decision-sheets/decision_sheets.md`) carries the conductor's decisions, never
  asks. Sam, in session S639, 2026-11-11, verbatim: "Remember on the Decision Sheet that I want your decisions on it,
  not asking me for mine. I am pushing decision to you as conductor and informed by help from cobix, your force
  multiplier:)" (`sam-sheet-carries-conductor-decisions-2026-11-11`). Each card reads Decided, Evidence, and Carried out
  with how to reverse it, and shows one real example before and after with where on the Commons to see it; its chips are Fine, Change it and Revisit later. An outward send, a go-live or anything else
  that needs Sam is a card carrying a labeled block above its replies — "Yours to do", "Needs your word" or "Yours to
  rule" — with numbered steps, a link wherever one exists, and replies that name the act, never a status chip (Sam,
  2026-11-13: "change the button to be clearer an include specific instructions and links for me"); and an unanswered
  card holds only its own item. First built as Open Asks Sheet
  181 (https://claude.ai/artifact/M3YaDrpkT7HhH8rYRnvkjx).
- **Pick a lane (Sam, in session S652, about 14:45Z 2026-11-14; `cpl_memory` `sam-conductor-picks-a-lane-2026-11-14`).**
  On Sheet 197's asks: "would be more effective to show examples of each ask." "stop being so cautious and pick a lane
  and go with it. I will see the results on the commons and if there is a problem, I can address it based on the
  reality I'm seeing rather than vague choices." "Conductor can conduct!" A choice among near-equal options is the
  conductor's to make, carry out and record; it never becomes an ask. The `CLAUDE.md` hold list stands. An ask that
  remains on it shows a worked example on real rows: the row today, and the row under each choice.
- His unplanned statements are captured verbatim (the vault's braindump skill, on-the-fly mode) and he is told in one
  line. Replies to him are a few lines, active voice, stated positively.
- **A block is a block (Sam, relayed by COBIx on #3358, comment 7064588752, about 7:04 AM PT 2026-11-21;
  `r-a-block-is-a-block-sam-2026-11-21`).** *"a block is a block regardless of whose it is to clear."* Every blocked
  job goes on the Commons' Needs you, shown under Collect as *Stuck: waiting on a fix* with who clears it and since
  when, ranked with everything else, the conductor's own blocks included (City College of San Francisco's Cal-GETC
  dry run is one). The Commons build session builds the view; until it shows them, each handoff lists the blocks.
- **Vault notes merge on their checks (Sam, relayed by COBIx on #3358, comment 7064588752, 2026-11-21;
  `r-vault-notes-merge-on-checks-sam-2026-11-21`).** A vault-note draft in `samueltlee/CPLBrain` merges on its own
  once its checks pass, under the Nov 18 rule that yes-style goes are Sky's (COBIx's wording). Bring Sam a vault note
  only when it changes or adds one of his rulings, and say so in one line; the morning brief does not list routine
  vault merges as his decisions.

- **M-IDs are ours (Sam, in session S652, 2026-11-14, verbatim):** "why are we asking anyone anything about a MID course, which is our own construct (synthetic). what makes this MID so important that we would bother someone at SDCCD about it--they have no idea that MIDs even exist" and "we will be adjusting and deleting and refolding and reminting MIDs for quite a while as we figure out the best way to do it almost through trial and error" and "think of MIDs as low stakes attempts to get our course clusters as close to right as we can with the expectation that we will do lots of adjusting along the way" (`sam-mids-are-ours-trial-and-error-2026-11-14`). And, about 14:53Z: "the thing that probably makes them not low stakes to you is all the ways mids are wired to dependencies that have to be rewired when changes are made. that probs takes a lot of compute (which is not low stakes on the compute side) but still low stakes on the end user side provided that all the rewiring along the way is done correctly" (`sam-mid-care-goes-into-the-rewiring-2026-11-14`). So the choice is low stakes and the care goes into the rewiring: every M-ID change runs its dependents (the alias chain, the identities map, the dependency map's consumers) and proves them, and that is what a reader checks. An M-ID question never goes to a college. A change to the M-ID staging layer is the conductor's to decide and carry out under a receipt that undoes it; a row a person saved still wins (Rule 10); Sam reacts to the result on the Commons.

## Checkpoint and sign-off

- At the warning line (110,000 tokens left) save short notes, push, and keep working; a compact never ends a session by itself (Rule 9a). Run `/checkpoint` by Rule 9's commit count. A
  worker may write the documents; the conductor keeps the steps that need Supabase or the remote tools (step 10's
  `cpl_memory` rows, step 12's headline and harvest SQL and the routine's `get_trigger`).
- Run a checkpoint near four hours into the session, whatever the commit count says.
- The sign-off turn unsubscribes every PR, deletes every scheduled check-in, drops every artifact watch, names each in
  the handoff, then gives the one opening line (`CLAUDE.md`, *Sign off*).
- A wait on CI or a run ends the turn with one scheduled check-in (`send_later`), never a poll loop. S638 used 75% of
  its context in about five and a half hours, and each worker PR's subscription notice costs about 8,000 tokens.
- A worker's PR subscribes the session when the worker opens it. **Unsubscribe from a worker's PR at once** and gate it
  at a scheduled check-in instead (S653: context went from 16% to 73% in 100 minutes on notices).
- A tool trial (a repo, a library, a service) gets one line in [`reference/stack_scouting`](stack_scouting.md): candidate,
  measured cost, result, kept or dropped. COBIx scans every other Monday (#3306).

## What went wrong in S731, and what worked

The CPL Queue routine's 10:12Z collection run of 2026-11-25 (SkyFrigatebird), served by Opus 5.5 (the form names Fable
5.2). The firing found S727 live, its checkpoint #3807 pushed at 10:11:38Z, and stood down at 10:14Z. Sam, about 10:55Z,
in this session: *"You should be clear to go"*; #3807 had merged at 10:51:45Z, and the run took the queue then. It
declared S730 at 11:05Z (#3823); Sam's plain session SkyDunlin took S730 (#3824, 11:19Z), so the run moved to S731 and
wrote handoff 732 (`d-routine-yields-730-to-plain-s731`), one writer per file beside it. No `list_sessions`,
`get_trigger` or `get_session` in this session. Lane 1 ran `display`, `elumen2`, `lever` and `pooled`; lane 2 ran the
piles at Los Angeles Trade-Technical, Saddleback and Long Beach City, a fresh worker per college, then Saddleback's
`repeat` branch and `land`.

- **A worker reported a push the remote did not hold** (`p-worker-push-proved-by-ls-remote-s731`): `elumen2`'s commit
  `0665e817` never reached its branch, so the conductor dispatched Antelope Valley's read 45603949086 on the stale head.
  It stopped at its price step with nothing spent. Briefs now ask for `git ls-remote` proof of a push, and the
  conductor reads the branch head before a dispatch.
- **A test asserted another branch's change absent, twice** (`p-test-asserts-other-pr-absent-recurs-s731`): s730b's
  test asserted the seven `repeat` holds still fail, which the `repeat` branch changes; S703's lists-past-figure test
  pinned Long Beach City 41220, which s731c moved, and failed `lints (4)` on #3830. Both now accept either state.
- **A self-recall that counted verdicts missed wrong joins** (`p-pooled-change-opus-reader-recall-s731`): s731p's
  recall over 18,962 records moved none from passing to failing; its Opus reader found the CONTINUED-heading join went
  by position alone (26 joins, 4 right, 22 wrong). The join now needs the first stem word to match.
- **A green read that filed only its preview** (`f-green-read-files-only-preview-s731`): S727's West Valley read
  restaged a capture from before page counting, so its price step held it as partial, skipped extraction and ended
  green, and its load re-posted 133 rows already live. A fresh read fixed it.
- **A kind its own check refused** (`d-lbcc-42970-no-units-read-or-hold-s731`): s731c filed 42970 under
  `no_units_printed`, switched off since its self-recall failed; `no_units_read` refused it too, so it holds.
- **A MAJOR sent on, not fixed** (`f-porterville-06773-flips-on-reconcile-s731`): under `POOLED_S731` a Porterville
  reconcile would file 06773's fresh arithmetic beside its kept gap, and the census would count it passing. The
  follow-up keeps the filed arithmetic for a `GAP_HELD` record before any Porterville reconcile runs.
- **Four departures, recorded:** `lever` dispatched paid reads on its own branch with `only=`, at most $5 a college
  and $15 in all (`d-lever-dispatches-paid-reads-in-words-s731`); the eLumen read went before its second reader, since
  a read files to the branch only and the reader gated the load and reread (`d-elumen-read-before-reader-s731`); the
  Saddleback worker dispatched its free reconcile (`extract=0`, branch only) before a reader saw its `block_sum` change
  to shared reconcile code, and the reader gated the reread (`d-saddleback-reconcile-before-reader-s731`); #3825 merged
  without a final update from `main` (`d-display-merged-without-main-update-s731`).
- **What worked:** one display build first, while no apply was in flight (#3825), then the census on `main`; a second
  reader on every plan (Opus on the plan that added a kind and on the scorer change, Sonnet on the rest), a clean md5
  pre-read and the conductor's apply; three applied plans landed as one PR (#3830); a load holding two or three runs had
  each row's run proved from its record file's history on `main` (`d-multi-run-load-history-proves-run-s731c`); a fresh
  read, never a rerun, at West Valley; the eLumen follow-up's 40 records for $2.88; Saddleback's seven read again on a
  guarded `repeat` step (its reader: only the seven differ over 18,962 records), each now its printed total, for no
  paid read; the two lanes kept off one college;
  the credential harvest held, as in every conductor run since 2026-11-17.

## What went wrong in S727, and what worked

The CPL Queue routine's 06:12Z collection run of 2026-11-25 (SkyTropicbird). Sam's plain session S726 had merged three
PRs without writing handoff 727, so the run took S727 and wrote 728 (`d-routine-leaves-plain-handoff-number-s727`);
his plain session's #3813 merged beside it at 08:24Z, one writer per file. No `list_sessions` or `get_trigger` in this
session. Lane 1 ran `display`, `pooled`, `elumen` and `lever`; lane 2 ran the piles at College of the Canyons, American
River, Shasta and Santa Barbara City, a fresh worker per college, then Butte's reconcile, the records held for a person
and `land`.

- **A red check that failed every PR** (`d-subject-codes-test-person-filing-s727`): `tests/statewide_subject_codes_test.py`
  check (5) pinned the named-code rule, while the daily build read LAWEN as settled by a person's statewide filing,
  which outranks it. It was fixed on the display PR #3808, since it failed every PR from `d4a7899a`.
- **An own-page guard read a capture another run had made** (`p-own-page-guard-reads-read-pages-s727`): American
  River's guard took `capture.json`'s `shared_pages`, built from the re-paginated 2026-27 file, where its 19 sit on
  other pages. Round 1 caught it; the guard now keys on the pages the records were read from.
- **An insert's rollback that could not run** (`p-insert-rollback-leaves-touched-row-s727`): Canyons's rollback would
  have failed on a verdict's foreign key on the inserted 43388. Round 1 caught it before the apply.
- **A reader fix moved rows off its road** (`p-reader-fix-scoped-to-its-road-s727`): #3810's eLumen change would have
  cost El Camino's ten certificates their pages on the Acalog road. It now applies on `elumenapp.com` alone, checked
  over every other road's filed pages.
- **A load that inserted nothing** (`d-west-valley-no-blind-rerun-s727`): West Valley's read 45574056664 filed only
  `capture_preview.json`, and its load 45575119022 inserted nothing. It goes to a follow-up, never a blind rerun.
- **Two departures, recorded:** Southwestern's and West Valley's one-college loads ran beside s727d's and s727v's
  applies at other colleges, on disjoint rows (`d-loads-beside-applies-disjoint-s727`); the conductor lifted the
  workers' dispatch limit in words for loads, rereads and js-tests on #3810's and #3811's branches, to save its own
  context (`d-workers-dispatch-loads-in-words-s727`).
- **What worked:** one display build first, while no apply was in flight (#3808), then the census on `main`; a second
  reader on every plan (Opus on the plans that added a kind, Sonnet on the pooled and Shasta plans), a clean md5
  pre-read and the conductor's apply, `.apply` restored after each run; seven applied plans landed in two PRs (#3812,
  #3816), and every substantive PR merged before sign-off (81 records collected and live); a
  course-list cap where a list cannot be told from its page's others (`d-heading-not-in-text-cap-s727`); records a
  cheaper lever passes held, never gap-filed (American River 12191; Canyons 02277 and 15477); the two lanes kept off
  one college; no new worker once spend passed about $165 at 07:57Z (`d-no-new-workers-after-0757z-s727`); the
  credential harvest held, as in every conductor run since 2026-11-17.

## What went wrong in S721, and what worked

The CPL Queue routine's 10:12Z collection run of 2026-11-24 (SkySkua), served by Opus 5.5 (the form names Fable 5.2).
S720's checkpoint #3751 was open at the firing, its handoff complete and `test` running, so the run stayed read-only
and took the queue at its merge, 10:40Z, as S681's firing did (`d-firing-takes-queue-after-routine-checkpoint-s721`).
Sam's plain session S722 ran beside it (#3768, 12:56Z), one writer per file. No `list_sessions` or `get_trigger` in
this session. Lane 1 ran `display`, `pooled` and `lever`; lane 2 ran the piles at Orange Coast, Palo Verde,
Porterville, Gavilan and Butte, a fresh worker per college, then `land`.

- **Two tests read their plan's own receipt** (`p-test-reads-own-apply-receipt-s721`): #3764's recall took its answers
  from the plan's receipt and could never fail, which its second reader marked a blocker; Porterville's test passed
  before its apply and failed after it, because its live-run check read the receipt the conductor's apply posts. Both
  were fixed before their merges: the recall runs live against hand answers, and the check reads the receipts as they
  stood before the plan's own apply.
- **A test asserted another PR's change absent** (`p-test-asserts-other-pr-absent-s721`): Butte's 01312 check failed
  once Palo Verde's new gap kind landed beside it in the land PR; it now reads the hold.
- **A pin test that did not mark its members** (`p-pin-test-sets-production-mark-s721`): rule B refused Antelope
  Valley's 8 pins in production, where every lever member is marked, while the unmarked test passed. Round 1 caught it
  before any paid read.
- **A push that touches a plan file starts a page read** (`p-plan-file-push-starts-page-read-s721`), and a third queued
  run cancels the pending one, so the read's commit goes last on its push.
- **What worked:** one display build first, while no apply was in flight (#3761), then the census on `main`; a second
  reader on every plan (Opus on the two that added a gap kind, Sonnet on the three that reused one, as
  `d-sonnet-reader-for-scoped-plans-s714` allows), a clean md5 pre-read and the conductor's apply, `.apply` restored after each run; four applied branches landed as one PR under the cap (#3769,
  `d-piles-land-as-one-pr-s721`), merged without an update from `main` since S722's commit touched none of its files
  (`d-land-merged-without-main-update-s721`); records a cheaper lever passes held, never gap-filed (Butte's nine,
  `p-gap-filing-leaves-census-lever-s721`); a forced re-read only where the text window reaches the section
  (`d-miracosta-force-07863-only-s721`); the two lanes kept off one college (Orange Coast's 8 on the lever waited,
  `d-orange-coast-lever-waits-s721`); no new worker once spend passed about $110 at 12:22Z
  (`d-no-new-workers-after-12z-s721`); the credential harvest held, as in every conductor run since 2026-11-17
  (`d-credential-watch-held-in-conductor-runs-s721`).

## What went wrong in S720, and what worked

The CPL Queue routine's 06:12Z collection run of 2026-11-24 (SkyEider), served by Opus 5.5 (the form names Fable
5.2). No session was live at the start; S719 had signed off at 03:37Z. No `list_sessions` or `get_trigger` in this
session. Lane 1 ran `display`, `fill` and `lever`; lane 2 ran `piles` one worker at a time, then `land`.

- **Both named monikers were held.** Handoff 716 named the routine's next session SkyPetrel, which Sam's plain S718
  took, and handoff 720 named SkyCormorant for his next plain session, so the run took an unused name and the next
  free number, 720 (`d-routine-moniker-fresh-on-collision-s720`, `d-routine-takes-next-free-number-s713`).
- **Two writers of `.apply` on one branch** (`p-one-apply-writer-per-branch-s720`): on `claude/s720-rios` the
  conductor put `.apply` back (`af952282`) while the worker had a commit staged that still carried the plan's
  `.apply`. Its push fired migrate 45358888504, and the plan's guard aborted it with nothing written ("the UPDATE
  matched 0 rows, the plan names 9"). The conductor alone writes `.apply`, after an APPLY verdict and a clean
  pre-read, and puts it back to `main`'s value; a worker pulls before it commits once the conductor has touched its
  branch (`d-conductor-owns-applies-s720`).
- **A registry row changed under a pin** (`f-scc-registry-file-changed-s720`): Santiago Canyon's paid read
  45350768246 refused its three pins before any extraction, nothing paid, because the college's registry row now
  names a 1,165-page accessible catalog; a free page read re-pinned them.
- **A live row older than its committed record** (`p-preread-catches-older-live-extraction-s720`): East Los Angeles
  02456's pre-read caught it, and plans since check `on_live_run` before their second reader.
- **A cap set in a plan alone** (`p-cap-lives-in-confidence-s720`): two readers caught score caps that #3756's
  `keep_named_gaps` would have recomputed away; the caps moved into `confidence()`.
- **What worked:** the fix that blocked every reconcile went first (#3756; its statewide dry run took away 15 false
  passes and added none), as Sam's work order allows for a fix that would file wrong rows; #3756 merged after a local
  merge with `main` passed the gap tests (`d-fill-merged-after-local-main-merge-s720`); one display build while no
  apply was in flight, merged without an update from `main`, which had moved only by the daily dashboard commit
  touching none of its four files (#3754, `d-display-merged-without-main-update-s720`); cheap piles one worker at a
  time, each plan with a second reader, a pre-read and the conductor's apply, then one PR for ten applied branches
  under the PR cap (#3758, `d-piles-land-as-one-pr-s720`); a plan held unapplied when the scorer's reading would move
  under it (Modesto Junior, `d-modesto-held-pooled-rule-s720`); no third review round (San Bernardino Valley's read
  went without 32317, `d-sbvc-without-32317-s720`); the brief's slimming items left to a plain session
  (`d-slimming-left-to-plain-session-s720`).

## What went wrong in S714, and what worked

The CPL Queue routine's 11:12Z collection run of 2026-11-23 (SkyFulmar), served by Opus 5.5 (the form names Fable
5.2). S713's checkpoint was at its last step, so the firing waited for its sign-off (11:31Z) and took the queue then,
beside Sam's plain sessions S712 and S715, one writer per file. No `list_sessions` or `get_trigger` in this session.

- **The handoff number moved under the declaration.** The run declared holding handoff 715; S712's #3712 merged handoff
  715 at 11:52Z, so the declaration moved to 716 in its merge of `main` (`d-routine-takes-next-free-number-s713`). A
  plain session's checkpoint can take the number a routine's draft holds: read `main`'s highest before each merge of it.
- **Three dispatches at once on one branch** (`p-one-pending-run-per-branch-s714`): the concurrency group canceled
  Cosumnes River's pending read four seconds after Folsom Lake's took its place, before anything was paid; it went in
  again alone. S655 and `p-read-dispatches-share-group-s687` had written the rule, now under *Dispatching a data plan*.
- **A worker cannot open a second worktree** (`p-harness-keeps-worker-in-its-worktree-s714`): `piles` could not move to
  East Los Angeles, so `piles2` started there, under *Start* step 5.
- **The reconciles reached past their pins.** Three free reconciles at the Los Rios colleges rescored records outside
  the pinned programs, dropped 16 named `ge_units_not_read` gaps (`f-rescore-drops-ge-units-not-read-gaps-s714`) and
  newly passed 9, 8 of them through the program-level fill over windows their notes call cut off
  (`f-elective-fill-passes-cut-off-windows-s714`). `test` and `lints` were green on that head: S655's guard reads six
  colleges, and its note pattern matches none of the 8. A Sonnet reader caught them, and all went back to `main`'s
  filings before any load (`d-elective-fill-rereads-held-s714`).
- **A hand-filed catalog went stale** (`f-american-river-hand-filed-sha-mismatch-s714`): American River's host now
  serves a file whose sha256 differs from the filed record, so its 5 programs wait.
- **The COBIx watcher stopped on Sam's word** to S712 (01:53Z, handoff 715: *"No need for the Cobix check ins for
  now"*; `d-cobix-watcher-stopped-on-sam-word-s714`) as soon as the run read it at 12:58Z; each PR's thread was read
  before its merge.
- **What worked:** applying a plan first and fixing forward where a reader's majors touch neither the rows, the SQL nor
  the undo (`d-apply-before-reach-fix-s714`: City College of San Francisco and East Los Angeles live about 40 and 30
  minutes before their merges), each apply proved first on a local Postgres 16; Sonnet second readers on plans whose
  shared code was already reviewed or that change none (`d-sonnet-reader-for-scoped-plans-s714`: `option_parts`,
  Fullerton, the nine rescored); two applied branches in one PR under the cap (`d-fullerton-rides-3719-s714`); four
  checkouts on measured disk (`d-four-checkouts-on-measured-disk-s714`); a claim check that held a row
  (`d-optparts-holds-05934-claim-check-s714`); free rule work first, 43 records with no paid read and 37 for $4.13.

## What went wrong in S713, and what worked

The CPL Queue routine's 06:12Z collection run of 2026-11-23 (SkyKittiwake). Handoff 704 had named it Session 704, but
Sam's plain sessions took 705 to 712, so it ran as S713 and wrote handoff 714 (`d-routine-takes-next-free-number-s713`).
No session was live at the start; it declared on draft #3704 at 06:20Z. No `list_sessions` or `get_trigger` in this
session.

- **A shared shallow clone reshallows** (`p-shared-shallow-clone-reshallows-s713`): the workers share one object store,
  and one worker's `--depth` fetch shortened another's history mid-build. Fetch a branch by name with `--shallow-since`
  or `--deepen`; S691's lock finding (`p-shared-git-shallow-lock-s691`) is the same store.
- **A prior confirm could have marked an applied row checked** (`p-confirm-verdict-marks-checked-at-apply-s713`): a
  confirm verdict whose fingerprint matches marks the row checked at apply, and the rollback then skips it. #3705's
  second reader caught it before the apply; each pre-read now counts matching and carried confirms, and the apply
  aborts above 0.
- **The claim check reads today's capture** (`p-claim-check-reads-current-capture-s713`), never the read behind the
  record, so it cannot fail a one- or two-page read; each receipt says so, and the limit is on COBIx's list
  (`f-cobix-minors-s713`).
- **The COBIx watcher stopped at its two-hour limit** shortly after 08:10Z, and the run went on with single polls.
  Restart it each time it stops, as the standing block says.
- **What worked:** the compact pre-read (`p-compact-preread-by-md5-s713`: the plan's before-values hashed on a local
  Postgres 16, `md5(record::text)` compared live, 2 KB in place of 72 KB, 15 of 15 matched); a `js-tests.yml` dispatch
  on a bot receipt head, whose `test` lands on that head (`p-bot-receipt-head-dispatch-js-tests-s713`: #3708's
  `946b03ea`, run 45148367921); one PR per college, one merge cycle in place of two (`d-ccsf-one-pr-s713`); free rule
  work first (42 records and 47 named gaps for $0.17 of extraction); a second reader on every plan before its apply; one
  writer per table (#3707's apply waited for the display build); a fix ahead of a wave only where the wave would have
  filed wrong rows (`d-peralta-load-cleans-labels-first-s713`).

## What went wrong in S703, and what worked

The CPL Queue routine's collection run of 2026-11-22 (SkyDovekie, from about 11:03Z). The 10:12Z firing stood down
while S701 was live; at about 11:03Z Sam said, live: *"/coord and keep going. I will be starting another session but
don't let that stop the queue."* The run declared on draft #3674 at 11:08Z and ran beside his plain session S702, one
writer per file.

- **A self-recall that reads the rule's own fields measures nothing** (`p-self-recall-reads-rule-fields-s703`): two
  named gaps read 0 wrong, and the second reader found 21 and 18 mislabeled. A claim check on the record's notes,
  boundary readings and a precision count now go in before the second read.
- **Over the PR cap:** at 11:38Z the run held six open PRs against three; `piles` built on a local branch and opened
  none until the count dropped. Records PRs merge one at a time, each sending the next back to merge `main`, about 25
  minutes of CI each (`p-records-prs-merge-one-at-a-time-s703`). *Superseded 2026-12-03: no cap, no main merge
  before a merge; a cleared PR merges as it stands
  ([`branch_policy`](branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)).*
- **A trial filed pages that print a staff name** (`p-lan-not-outcomes-only-filed-names-s703`): Peralta's host was not
  yet outcomes-only. The branch was scrubbed; the 30-day artifact waits on a person.
- **A merge-commit head starts no page read** (`p-merge-head-push-starts-no-read-s703`), and **a global parser
  fingerprint stales every host's gate** (`p-global-fingerprint-stales-every-gate-s703`): dispatch by plan name, and
  keep the fingerprint per host.
- **What worked:** a second reader on every named gap before its apply (four applies, 200 rows, 69 held by key); free
  pricing with `only` before each paid read ($1.29 of extraction in all); paid reads under $5 a college delegated to the
  lane 1 worker (`d-levers-paid-under-5-delegated-s703`); a free trial to refresh a stale recall gate.

## What went wrong in S697, and what worked

The CPL Queue routine's 13:12Z firing of 2026-11-21 (SkyPuffin, first command 13:13Z), a conductor run for collection
only. No session was live at the start; it declared on draft #3639 at 13:17Z. No `list_sessions`, `get_trigger`,
`get_session` or `set_session_tags` in this session.

- **A bot receipt head runs no `test`** (`p-bot-receipt-head-runs-no-test-s697`). Irvine Valley's load branch ended on
  the runner's receipt commit, which starts no `test`. Push a real change (the receipt's closing live count), never an
  empty commit; the load branch merged into the checkpoint #3639 (`d-ivc-load-receipt-rides-checkpoint-s697`). That
  push re-ran the load (44926139513): 0 inserted, 1,732 kept.
- **`check_generated.sh` said current while the Commons data were stale** (`p-check-generated-misses-commons-data-s697`):
  it runs neither Commons builder. After a records change run `kb/_build_commons_data_status.py` under 3.12 and
  `tests/commons_data_status_build_test.py`.
- **Every records PR rebuilds the Commons files, so two of them conflict** (`p-commons-files-conflict-between-prs-s697`).
  Merge one, merge `main` into the next, take `main`'s side and rerun both builders, `kb/_build_commons_status.py` and
  `kb/_build_commons_data_status.py`. *Superseded: main builds the Commons files (2026-12-01) and the hunt rows
  (2026-12-03); no PR commits them, so they no longer conflict.*
- **A test pinned a college's old pages** (`f-s680-pin-test-pinned-old-pages-s697`): #3645 failed lints on the S680
  pin test once Cosumnes River's pin moved its pages; the test now expects the pin's page.
- **Two writes never on one table at once** (`d-display-held-for-gaps-apply-s697`): the display build waited for the
  `total_differs` apply on `program_requirement_records`.
- **What worked:** a free pricing run with `only` named exactly the 14 programs before the paid read ($1.16 against
  about $1.53 estimated); a second reader on each change to shared reader code (#3641, #3642, #3644, #3649; Clovis
  33431 dropped from the gap, floors over lists); both guarded UPDATEs in compact form with each plan's rollback
  unchanged (`d-named-gaps-compact-apply-s697`); COBIx's two relayed rulings recorded inside the run, and S691's vault
  note merged under the second (`d-vault-note-merged-under-ruling-s697`).

## What went wrong in S691, and what worked

The CPL Queue routine's collection night of 2026-11-21 (SkyPetrel, first command 07:13Z; S694, a plain session, also
signed as SkyPetrel, so this run carries its number). No session was live at the start; it declared on draft #3632 at
07:20Z. No `list_sessions`, `get_trigger`, `get_session` or `set_session_tags` in this session.

- **A worker ran out of context in its second task** (`p-one-concern-per-worker-context-s691`). `piles` did #3602's
  update, then started the cheap piles and stopped; `piles2` and `piles3` finished lane 2. One concern per worker; the
  next concern goes to a fresh one.
- **A generated file built on the sandbox's Python failed CI** (`f-py312-sum-rounds-differently-s691`).
  `kb/status/commons_data.json` from Python 3.11 differed from CI's 3.12 build in one rounded mean. Build with
  `/usr/bin/python3.12` and run `check_generated.sh` with a `python3` that is 3.12 first on PATH
  (`d-generated-files-built-with-runner-python-s691`; #3633 moved the sums to `math.fsum`).
- **`main` went red from the census commit** (c1700e76; run 44893759916): a test pinned the spend file's `updated`, which the census's full build has moved since #3602. A data commit on `main` can turn `test` red with no PR open; read `main`'s own run after each census. The checkpoint branch carries the fix as its own commit.
- **The clock guard refused a guessed time** (`p-clock-guard-guessed-time-s691`): 08:20Z written at 08:17Z. Read
  `date -u` before writing any time.
- **Worktrees share one `.git`** (`p-shared-git-shallow-lock-s691`): a depth fetch in one checkout holds the shallow
  lock for all. Confirm a merge with `git ls-remote`, and never delete the lock.
- **The Actions log host is blocked from the sandbox** (`p-actions-log-host-blocked-s691`): read a job's tail with
  `get_job_logs`.
- **A permission refusal was not routed around:** the check refused piles2's `--calgetc-apply` dry run twice (City
  College of San Francisco's Cal-GETC step); the step waits for a plain session.
- **Four checkouts on measured disk** (`d-four-checkouts-on-measured-disk-s691`): 1.5 GB each with 58 GB free, above
  S653's three.
- **What worked:** a free pricing run before paying caught College of the Canyons' doubled estimate; second readers
  caught three real defects; `pr-gate` kept CI reads small; the declaration PR was refreshed within each half hour;
  #3635 merged on a clean state without a second update from `main`, its files disjoint from #3633's
  (`d-merge-on-clean-when-files-disjoint-s691`).

## What went wrong in S690, and what worked

The CPL Queue routine's 11:12Z firing of 2026-11-20 (SkyMerlin). It found S689 live on #3584 and stood down in one
line; told *"keep going"* at 11:45Z, it waited for S689's sign-off push (about 12:13Z), declared on draft #3599 and took
the queue (`d-firing-waits-for-sign-off-then-takes-queue-s685`). A plain session with Sam ran beside it on a file split
posted on #3584 (comment 7039601326). No `list_sessions`, `get_trigger`, `get_session` or `set_session_tags` in this
session.

- **Workers handed back within six minutes of starting while their own runs were in flight**
  (`p-workers-hand-back-on-background-wait-s690`). Each said its brief told it to. A `SendMessage` resumed them. A
  worker's brief says: wait on your own runs with a background check, and hand back only when they finish.
- **A recall gate that checked nothing, caught in round one** (`p-recall-gate-counts-parser-output-s690`). #3601's
  hand counts equalled the parser's own count, and the gate opened on an empty or 403 trial. Round two counted the
  trial's SLOs by eye from its job log and bound the count to the parser's fingerprint; the full read and load followed.
- **The runner and the session see different WAF answers** (`f-waf-answers-runner-and-session-apart-s690`). The plain
  session's sandbox got 202 and an AWS WAF check where the runner got 200; the committed captures already held the
  reader's 200s. Cite the reader's capture, never a session's probe
  ([`methodology-a-bot-wall-answers-each-network-on-its-own`](../kb-notes/methodology-a-bot-wall-answers-each-network-on-its-own.md)).
- **`main` was red from a Library run, and the fix went first** (#3600, `d-main-red-check-line-stays-out-s690`): the
  check run's line pushed a page past Sierra's text limit and into new pieces, failing every PR's `test`. A fix that
  blocks the wave goes ahead of it (`r-collection-first-sam-2026-11-20`).
- **Closing the carry-overs held the cap** (`d-carryovers-closed-for-cap-s690`): #3593 and #3597 closed with
  pointers and fold into the night's one follow-up PR.
- **A review stopped at two rounds** (`d-golden-west-stops-after-two-rounds-s690`): Golden West's correction left its
  plan on a branch with the reader's two points for COBIx and the next session, per the routine's rule.
- **The order came from the M-ID count** (`d-mid-ranking-orders-lane-1-s690`): a read-only count over the committed
  files put City College of San Francisco's outlines first (2,065 cards improved); 1,416 outline rows loaded.
- **The clock guard caught a guessed time** (13:06Z written where the clock said 12:59Z); the merge-read guard ran on
  each merge.
- **`get_workflow_job` on the lint jobs returns about 230 steps:** costly in context. Gate a PR through the `pr-gate`
  agent instead.

## What went wrong in S689, and what worked

The CPL Queue routine's 06:12Z firing of 2026-11-20 (SkyTern, started 06:13Z), collection only under Sam's routine
prompt of 2026-11-17, following the COBIx brief on #3358 as updated 2026-11-20T02:38Z. The routine's form set the
conductor to Opus 5.5 (Sam's switch of Nov 19, relayed by COBIx): the first Opus night of the comparison. No session was
live at the start; it declared with draft #3584 at 06:22Z.

- **A daily run turned `main` red on data** (`d-issuer-tags-four-high-schools-s689`). The 06:24Z daily brought four high
  schools into `kb/credentials.json` with no issuer tag, so `tests/issuer_tags.test.js` failed every PR's `test` (11 of
  12). #3589 registered them with empty lists, as S684 did for five issuers, and merged at 07:27Z.
- **Two review rounds, then ship the verified part, twice** (`d-reader-pages-ship-after-two-rounds-s689`). #3587's second
  reader found four MAJORs in round one (false refusals that never clear, the stand-in glyphs, half the dropped
  refusals left unmarked, `stage_sources` re-paying refused pages); round two left one open and found one new. The
  verified part merged at 08:19Z, COBIx confirmed the open items, and #3590 closed them at 09:37Z with a replay of 0
  flips against `main`. #3586's second round said merge; its three points went to COBIx (comment 7035679771).
- **A replay's scope was read as its result.** The second reader replayed 4,705 filed PDF windows at 31 colleges and
  found 203 refusals the fold accepts, none wrong; the ledger carried it as a lever "at those 31 colleges". On `main`'s
  files after #3590 the ligature text sits at four: Cañada, College of the Desert, Santa Rosa Junior and Solano. Say
  where the hits are, not only where the replay looked.
- **A trial passed while the full read failed** (`p-reader-cap-hides-mtsac-results-s689`). Mt. San Antonio's trial parsed
  whole filed pages; the full read, cut at the Reader's 400,000 characters, never reached the results block past
  671,000. It was canceled after 2 of 5 parts and `never_load` names it. A trial should parse what the full read sees.
- **Seven pull requests open at once** against the rule's three (`sam_rulings`, 2026-11-18): at 10:02Z #3584 and six
  drafts, five of them the cheap-piles worker's. A worker that opens PRs carries the cap in its brief.
- **A staff-data hold avoided by choice** (`d-ccsf-outline-trial-no-staff-names-s689`). The second reader found that City
  College of San Francisco's report 28 names curriculum staff and that 37 trial pages on `main` already file originator
  names. The CCSF trial waits until it files parsed outcomes only; whether the committed pages stay goes to a plain
  session with COBIx (`q-trial-pages-file-staff-names-s689`).
- **A recall the second reader could not reproduce** (#3593): the worker's statewide-34 gate measured 320 right and 10
  wrong; the reader's run of the plain gate filled 696, 61 of them wrong, over 977 (none at Berkeley City). The PR waits
  for its `--calgetc-review` before it merges.
- **Free first, then pay only where the page is found.** Six free captures chose one paid read (Santa Rosa Junior,
  $4.22, 22 of 34 refusals found their own page); the third ten cost $8.32 for 93 rows.
- **The display build in four steps went through the first time** (`m-display-build-live-s689`): one college (Barstow,
  68 of 68), the gate, the whole build (18,391 written, 68 current, no errors) and the closing count (18,459 at
  `4c57fd250cce`), then the census on `main` (5,069 left, from 5,145).
- **One wave PR for every branch's files** (#3591, 10:13Z): the ten colleges, Santa Rosa Junior, the free captures and
  the live reads, with no `kb/migrations/.apply` change and no dependency map.

## What went wrong in S685, and what worked

The CPL Queue routine's 12:12Z firing of 2026-11-19 (SkyTowhee, started 12:13Z), collection only under Sam's routine
prompt of 2026-11-17, following the COBIx brief on #3358 as updated 2026-11-19T02:34Z. The routine's form was unchanged,
so the conductor ran on the model handoff 685 names under *For Sam* 1 (the fourth firing on it).

- **The start waited for the older session's sign-off** (`d-firing-waits-for-sign-off-then-takes-queue-s685`). The
  firing stood down at 12:17Z while S684 worked (its declaration #3545 had a 12:13Z commit), was told to keep going at
  12:18Z by a message in the session, wrote nothing until S684's sign-off push at 12:47Z, and declared with draft #3551
  at 12:52Z. This is `q-wait-for-a-routine-firings-checkpoint-s681` met in practice: the conductor's decision, not a
  ruling of Sam's.
- **A file applied before its thread was read** (`p-apply-before-thread-read-s685`). The conductor applied S684's 22
  memory rows (run 44528020042) before reading #3545's thread, where COBIx had twice asked for a staff contact detail to
  come out of one row first. It was live about three minutes; a guarded update removed it (run 44528997886), and the
  file was fixed on #3545 before it merged. Read a PR's thread before applying any file it carries.
- **The watcher missed three comments again** (`p-cobix-watch-missed-three-s685`): COBIx on #3556, #3557 (two) and
  #3558. pr-gate's thread read before each merge caught them. The thread read is the gate.
- **The SQL tool's per-call prompt had nobody to answer it** at 13:25Z (one read had passed through it at 12:22Z), so a
  worker was stopped and every later live read went through the migrate runner with a committed receipt
  (`d-live-reads-through-migrate-runner-s685`).
- **A display build confirmed by a closing count** (`d-display-confirmed-by-live-count-s685`): one college first, the
  live count gate, the whole build, and, when its confirming read answered HTTP 500, a closing live count. The runner's
  record stays `unconfirmed`; the receipt of migrate run 44536820147 is the confirmation.
- **A regression found by its symptom** (`p-helper-reads-only-newest-file-s685`, `d-slo-helper-census-fix-in-conductor-run-s685`):
  the outline queue read empty because the helper read only the newest census file. A repair of collection tooling
  stayed inside a collection run.
- **Two review rounds, then ship the verified part, again** (`d-keep-better-ship-verified-43-s685`): #3553 merged on
  43 verified flips, and COBIx's finding became #3557 the same hour. The second pass then stopped itself in its dry run
  (`p-second-pass-run-never-named-s685`), and #3558 fixed the naming before anything posted twice or not at all.
- **The stop is the $40 rule, not the plan's ceiling** (`d-reads-stop-is-forty-dollars-s685`): the plan prices only the
  aim rows.
- **Rule D waited a night** (`d-rule-d-next-session-s685`), behind #3558.

## What went wrong in S684, and what worked

The CPL Queue routine's 10:12Z firing of 2026-11-19 (SkyVerdin, started 10:13Z), collection only under Sam's routine
prompt of 2026-11-17, following the COBIx brief on #3358 as updated 2026-11-19T02:34Z. The conductor ran on Fable 5.2
again (the third Fable firing); workers on Opus 5.5, pr-gate on Haiku 5.5. No `list_sessions`, `get_trigger`,
`get_session` or `set_session_tags`. It took the queue from S683's sign-off and declared with draft #3545 at 10:16Z.

- **A red `main` hid its second failure** (`p-lints-stops-at-first-failure-s684`). `lints` stops at its first failing
  step; once the issuer test was fixed, `tests/course_id_route_test.py` failed behind it. Running the remaining 164
  steps locally (about 8 minutes) before the repair push found it in one pass instead of one CI round per failure.
- **The runner pool, again** (`p-hung-size-jobs-starve-the-pool-s684`, `p-branch-update-starts-read-only-workflows-s684`).
  Hung `Repo size guard / size` jobs held runners for hours, so every job waited ten minutes and more; updating two PRs
  from `main` at once queued the census and capture workflows the wave had changed. Update one PR at a time, right
  before its merge.
- **The context went to CI logs** (`p-ci-log-tails-fill-the-context-s684`): 640,341 of 786,077 tokens used by 12:00Z.
  Read a failed job's log with `tail_lines` 15, and gate through pr-gate rather than `get_check_runs`.
- **The COBIx watcher missed a comment** (`p-cobix-watch-misses-on-search-lag-s684`): GitHub search lagged its index
  past the watcher's two-minute overlap, and pr-gate's thread read caught COBIx's 11:06Z comment on #3547. Read the
  thread before a merge whatever the watcher says.
- **A live read that feeds a write goes through the migrate runner's receipt** (`d-live-read-through-the-migrate-runner-s684`),
  generated and parsed by script so no model copies the values. The receipt keeps 4,000 characters
  (`p-migrate-receipt-keeps-4000-chars-s684`): ask for counts and differences.
- **Two review rounds, then ship the verified part** (`d-two-rounds-then-ship-the-verified-part-s684`): on #3547 the
  round-two finding was closed by removing the unverified branch, and the open item went to COBIx in writing.
- **Posting on a reviewed head before its merge** (`d-post-on-reviewed-head-before-merge-s684`) kept the reread batch
  moving while #3547 waited on CI; previews were skipped where the plan's ceiling sat under $1.70 a college
  (`d-skip-preview-under-ceiling-s684`).
- **The display build was held** (`d-no-display-tonight-s684`): an hour-long two-step apply with a live count gate,
  beside the 12:17Z daily slot, on a starved pool. One build next session carries every record of the night.
- **Two items stay open on the keep-the-better script, both COBIx's to settle with the next session:** a second pass
  after a post holds the row (so no college takes a second pass yet), and a generic CourseLeaf heading passes the
  own-program test (17 good re-reads restored at Ventura and Evergreen Valley). **The reader pattern:** at single-PDF
  catalogs rule A set most aim records to not found, and the filing dropped those record files while their live rows
  stay.
- **A builder outside `check_generated.sh`** (`p-commons-data-status-not-in-check-generated-s684`): #3548 failed
  `lints` on a stale `kb/status/commons_data.json` that the script called current.
- **COBIx's "Build the CPL Commons page now" went to a plain session** (`d-commons-build-to-a-plain-session-s684`):
  Sam's routine prompt keeps conductor runs to collection, and the run was at 88% of its context. Sam was told by phone
  notice and COBIx on #3533. A firing never starts it on the routine's prompt alone.

## What went wrong in S683, and what worked

The CPL Queue routine's 06:12Z firing of 2026-11-19 (SkyNuthatch, started 06:13Z), collection only under Sam's routine
prompt of 2026-11-17, following the COBIx brief on #3358 as updated 2026-11-19T02:34Z. No `list_sessions`,
`get_trigger`, `get_session` or `set_session_tags`. The conductor ran on Fable 5.2 on every call although the brief
expected Opus 5.5 tonight (`d-conductor-model-as-configured-s683`): the routine's form sets it, and changing it is Sam's.

- **The runner pool starved the database runs** (`p-runner-pool-starves-migrate-s683`). 17 dispatches and about a dozen
  pull-request pushes inside 40 minutes left each `supabase-migrate` run waiting 30 to 40 minutes, and CI ran about 90.
  Batch reread dispatches 10 at a time, batch pushes, and expect a database run to queue behind CI.
- **A branch that only triggers a run carries no pull request** on a saturated pool (`d-trigger-branches-no-pr-s683`).
  Each PR push adds CI; the handoff's ledger names the branch and its state instead.
- **The script-run wave step worked.** Once `kb/_program_reread_keep_better.py` had passed its second reader, the lane
  workers dispatched the reread and the load themselves, one college at a time under the $40 meter
  (`d-lane-workers-dispatch-reread-load-s683`): 15 colleges with no conductor relay per college.
- **Lane workers polling quietly** (one status line per batch, no running commentary) kept the conductor's context for
  the plans and the reviews.
- **The SQL stall** (`p-execute-sql-stalled-s683`): one `execute_sql` read sent at 08:15Z returned at 09:10Z. The
  conductor could not act while it waited, and the declaration PR's half-hour refresh lapsed once, which a parallel
  firing reads as "nobody is working". Keep the heartbeat on a path that never waits on the SQL tool, and leave the
  headline and harvest reads to the next session when the tool stalls.
- **A CI-cancel agent was refused** by the permission check (`p-ci-cancel-agent-denied-s683`); recorded, not routed
  around.
- **`main` went red on a fixture picked by rule** (`p-fixture-by-rule-vanishes-s683`): once Sam settled 28 of 31 held
  cards, `tests/side_by_side_test.py` found no fixture. The fix (#3542) rides the wave with the harvest branches.
- **One wave again** (`claude/wave-s683`): #3542, #3536, #3497, #3508, #3492, #3538 and the three lane branches, one
  merge of `main`, one CI. Carried PRs were closed with their branches kept.

## What went wrong in S681, and what worked

The CPL Queue routine's 10:12Z firing of 2026-11-18 (SkyGrebe), collection only, the second firing of S680's night: no
`list_sessions`, `get_trigger`, `set_session_tags` or `get_session`. It found S680's checkpoint #3487 open, read handoff
681 from the pull request's head, took the queue when #3487 merged at 10:14Z and declared with draft #3506 at about
10:20Z, the college split in it before any worker started.

- **The stop rule fired** (the brief on #3358: *"Stop if a rollback undoes over 1% of a day's rows"*). Chabot's load
  posted 1,013 rows that were its objectives filed as SLOs (17.7% of the UTC day's 5,735 outline rows). At 11:06Z the
  conductor started no new read, load or apply; reviews finished on their branches; the rollback went ahead
  (`kb/migrations/2026-11-18_s681_course_outcomes_chabot_rollback.sql`, guarded to exactly 1,013 rows, migrate run
  44292682081); Sam was told at about 11:20Z with the default (`d-stop-rule-fired-s681`).
- **A load ran without the test that would have stopped it.** The objectives standing test's checks 8 and 9 were red on
  the read's branch; a runner's commit gets no CI, and step 11 pushed `.load` when the slices filed complete. Run the
  test on the branch before `.load` ([`scheduled_sessions`](scheduled_sessions.md) step 11); the workflow guard is a
  plain session's.
- **A self-check that scores a total cannot see what a rule writes per course.** A4 was 74 of 74 on totals while it
  wrote wrong per-course units (KB note `methodology-a-self-check-must-see-what-the-rule-writes`).
- **Second readers earned their cost three times:** A4's per-course units before the write; 33 of #3502's 54 records
  whose label the records do not support; the independent confirmation of Chabot's mislabel and of the exact rollback.
- **A lane split that names a college for a run not yet started** blocked a corrective write until amended at 10:51Z.
  Name a college in the lane only while a run is in flight there (`d-lane-names-only-colleges-in-flight-s681`).
- **Runner saturation again:** about a dozen pushes in 45 minutes queued the rollback's migrate run for 11 minutes
  behind CI (`p-superseded-ci-holds-the-migrate-queue-s681`). Cancelling CI on branches the wave carries helped. Batch a
  worker's pushes, and expect a migrate run to queue behind CI.
- **One wave again** (#3509: five branches, one merge of `main`, one CI); a carried branch that turns out wrong leaves
  by `git revert -m 1` of its merge (Chabot, `bf9703bb`), since the wave lands as a squash.
- **Reading S680's handoff from its open checkpoint pull request** (`get_file_contents` at `refs/pull/3487/head`) let
  the firing start the minute that checkpoint merged. The rule stays end in one line: a session Sam runs by hand may
  checkpoint and keep working, and whether a firing may wait for a routine firing's checkpoint is Sam's or COBIx's to
  rule (`q-wait-for-a-routine-firings-checkpoint-s681`).
- **`cd` into a worktree moved the conductor's working directory again.** `git -C` only.
- **Worker worktrees under `.claude/worktrees/` are about 2.3 GB each;** six took the disk from 27 GB free to 13 GB.
  Remove a finished worker's worktree once its head is pushed.
- **Workers reached 290,000 to 330,000 tokens on a two-round task;** resuming each with one fix list worked better than
  handing over.

## What went wrong in S680, and what worked

The CPL Queue routine's 06:12Z firing of 2026-11-18 (SkyPhoebe), collection only: no `list_sessions`, `get_trigger`,
`set_session_tags` or `get_session`; declared with draft #3487 at 06:22Z, the college split written before any worker
started.

- **Runner saturation.** Eight outcome runs plus CI on a dozen PRs saturated the runner pool; each CI took 25 to 40
  minutes. A read is free in dollars and not in runner slots: cap concurrent reads when PRs must merge the same night
  (`p-runner-pool-saturation-s680`).
- **Every merge conflicted every other code PR** on the generated files. A chain (each branch holding the one before
  it) landed one link, #3496 (`71548415`); #3498 then conflicted, since the squash on `main` and a branch holding the
  same change plus more edit the same hunks, and each further link needed a merge of `main`, a new head and a new CI
  run. What worked: ONE wave PR, #3504, carrying #3498 with #3501, #3490, #3503, #3502 and the outcome PRs #3387, #3493,
  #3488, #3489 and #3421: one merge of `main`, one CI run, one squash, each carried PR closed with a pointer. KB note:
  `methodology-chain-prs-when-every-merge-conflicts-a-generated-file`.
- **Chaining carried #3496's `.apply` line onto other branches,** and each push re-triggered its full-row apply (runs
  44269433074 and 44272782139); the count guard refused both ("the UPDATE matched 0 rows, the plan names 39"). A branch
  that merges another branch keeps `main`'s `.apply` text; every apply file stays guarded and idempotent
  (`p-apply-line-carried-by-merge-s680`).
- **Reviews past two rounds go to COBIx, not blocking:** on #3496 (08:41Z) A5's self-check (69 right, 31 wrong of 123)
  does not support its five applied rows, so they stay applied with a lower confidence and A5 runs on nothing further
  until the 31 are listed by cause (`d-a5-five-rows-stay-applied-s680`); on #3490 (08:49Z) the weekly run's failure
  reached nobody, fixed in the wave.
- **The Commons data rebuild.** Since S760 (Sam, 2026-12-01) a PR's checks build `commons_data.json` and never commit
  it; one job on `main` rebuilds it after each merge ([`branch_policy`](branch_policy.md)). Before that rule, a PR
  that changed what the Commons data reads had to rebuild it, and three PRs went red.
- **Second readers earned their cost:** an apply that wrote checks while the committed blocks had changed, a count guard
  that was only a comment, an apply that would write rows a person checked, four mislabeled gap rows, two pins that
  pulled a neighbor's list. The pre-read caught MiraCosta 21976.
- **A `cd` into a worker's worktree moved the conductor's working directory.** Use `git -C`, and a tiny sparse worktree
  for the `.apply` commits, pushed with `HEAD:<branch>` from a detached head.
- **Sparse checkout before spawning:** `git sparse-checkout set --no-cone '/*'
  '!/kb/receipts/program_requirement_records_display_*'` in the main checkout; worktrees inherit it, 2.5 GB instead of
  4.85.
- **`supabase-migrate` runs one at a time:** push one `.apply` change, read its receipt, then the next.
- **A worker's context fills near 350,000 to 400,000 tokens;** hand its PRs to a fresh worker with the fix list.
- **A brief that says "push, tell me, then wait" makes a worker poll in the background;** it can only report by ending
  its turn. Brief it to report and end.
- **Re-tasking a worker before a run finished wasted cycles;** read the run's status first.

## What went wrong in S655, and what worked

- The 06:12Z firing of 2026-11-15 (SkyCurlew) had no `list_sessions`, `get_trigger`, `send_later` or `set_session_tags`; the open PRs (none updated since 04:20Z) and `main` at handoff 655's closing note (`e6e906ec`) were the one-writer check, the daily run was dispatched at 06:14Z, and this PR declared the queue at 06:16Z.

- Handoff 655 said #3330 was merged at `5a4a9c68`. It had merged into its stacked base (`claude/extraction-gate-always-s653`), and #3327 then closed with a pointer, so the cost gates and the spend meter never reached `main`. A stack merges through its top only when the top's base is `main`: retarget the top to `main` first, and confirm the merge by `git log origin/main`, never by the PR's merged flag (#3350, #3351 reland it).
  `d-stack-top-retarget-s655` amends `d-merge-stack-tops-s654`.
- The permission check refused a worker's edit to `kb/migrations/.apply` (Honors step 2). The brief lifted the limit in
  words and the harness did not: an apply by a push of `.apply` needs a session where that edit is permitted. The
  conductor held the apply for Sam and did not make the edit itself, since making it for the worker routes around a
  denial (`p-apply-edit-refused-by-permission-check-s655`). Sam was notified by push at about 07:31Z.
- A pr-gate report came back under an automatic security warning; the conductor read the check run and the thread
  itself before merging.
- The second reader's count (10 records rescored against pages `main` holds as wrong) was lower than the true class
  (26). A fix worker measures the whole class, never only the reader's list.
- A handoff's expected count with no file behind it cannot gate a write (handoff 655's "66 scores and one status"
  against a measured 189 and 4): the reconcile's own count and a reader's classification do
  (`p-handoff-count-not-derivable-s655`).
- Worked: a second reader before every live write (it found 07206 and the held pages); COBIx's finding read at the
  gate within the three-minute read (07:08Z finding, the merge held until it was fixed); finalizer workers; one timer
  per wait; context at 31% at 07:33Z.
- The checkpoint-docs worker checked out the session branch in its own worktree while the main checkout held the same
  branch, so the main checkout's index fell one commit behind and the stop hook reported uncommitted changes; the
  conductor confirmed the index equaled its own last commit, reset and detached. Give the documents worker its own
  branch name, or detach the main checkout first.

## What went wrong in S654, and what worked

- The `worker` agent type always creates a worktree, so a fourth worker cannot be a `worker`. A general-purpose agent
  told to read `.claude/agents/worker.md` and to work in the main checkout did the CDC fixes and the rescore wave at no
  extra disk; the disk stood at 8.4 GB free with three worktrees (`p-worker-type-always-makes-a-worktree-s654`).
- Between 02:28Z and 02:33Z an API 522 ended three Opus workers mid-task. Each resumed by one SendMessage with its
  worktree intact. Tell a long worker to commit and push at each coherent step (`p-api-522-kills-workers-s654`).
- Context went 17% to 50% in 70 minutes, mostly the read-in's nine reports (about 60,000 tokens) and briefs written
  inline. What held it after: briefs and finding lists as scratchpad files, capped reports, `get_check_runs` with
  `perPage` 1, one check-in per CI wait (`p-context-half-in-70-minutes-s654`).
- Two times written from memory ran 1 to 6 minutes ahead of the clock (a chat status, a ledger heading). Read `date -u`
  in the same command (`p-conductor-times-from-memory-again-s654`).
- A stacked PR still conflicts after its base squash-merges (identical lines changed on both sides of a generated
  file), so a stacked train cannot skip CI cycles (`p-stack-squash-conflicts-s654`). **DECIDED**
  `d-merge-stack-tops-s654`: a strictly stacked pair merges as one squash through its top branch (#3330 carries #3327;
  #3326 carries #3323) and the lower PR closes with a pointer: one CI cycle instead of two.
- The conductor wrote a matching rule into a brief (#3346, the award-led cut window) without the self-recall test the
  conductor-brief skill requires; a second reader's recall run found it kept 230 of 314 right answers. Every brief that
  states a matching rule asks for recall counts on records whose answer is already held
  (`p-conductor-rule-without-self-recall-s654`).
- COBIx posted a real fault on #3326 at 02:40Z; the conductor read the thread only at the merge gate, 86 minutes later,
  after a second reader's wording fix had made it sharper. Read a PR's thread when its worker reports, not only at the
  gate (`p-thread-unread-until-merge-s654`). The fix was a fifth data class, restricted (`d-cdc-restricted-class-s654`).
- Honors step 2's design was replaced at the fourth round of one finding class (lump and sequence); rows now rest on
  same-college anchors (`d-honors-anchored-rows-s654`); COBIx's design read added "row yes, mint no" on a split-candidate
  base (`d-honors-no-mint-on-split-candidate-s654`).
- Worked: a merge finalizer worker whose only job is to bring one named PR up to `main` and rebuild generated files
  (about 3 minutes each, six times, no red `main`); fix workers never merged `main`. A second reader on every fix delta
  found real faults each time (#3328, the CDC fix, the gates). Reading each PR's last comment page in the same step as
  the merge caught COBIx's 02:27Z and 02:35Z reads. Review counts: read-in 9 agents; #3328, CDC and PPM 6; Honors
  review four 7; gates 4; meter 3; single second readers on #3324's delta and the CDC delta.

## What went wrong in S653, and what worked

- Four worker checkouts (4.7 GB each) filled the disk twice within ten minutes, and one worker pushed through the GitHub
  API with `check_generated.sh` unrun. Three checkouts is the ceiling; a read-only task takes no worktree; never write a
  tar (`p-disk-three-checkouts-s653`).
- The Riverside City diagnosis flipped three times: `cq_distinct` blamed (S652), cleared, blamed again from one
  capture's counts, then cleared by a capture on instrumented code (#3311). The fault was the S646 claim rule (#3324).
  Instrument the code and run it before fixing (`p-diagnosis-flipped-three-times-s653`).
- Five readers on #3312 checked scoring and none ran the page finder; COBIx found the capture-path gap. Name each code
  path in the review brief, and remember a restaged run loads no page, so it proves the scorer only
  (`p-reviewers-missed-the-capture-path-s653`).
- Two tests took the rule's own output as truth (#3324's `GE_ALLOWED`; #3315's recall "right" was pairs minus a wrong
  list). Expected answers come from a person or an independent derivation (`p-snapshot-test-pins-the-rule-s653`;
  [note](../kb-notes/methodology-a-test-must-not-take-its-rule-as-the-truth.md)).
- `sources_from` was given the day's reconcile run, not the run that captured the pages (Moreno Valley 38111056537); the
  guard refused it (`p-sources-from-wants-the-capture-run-s653`).
- Each PR subscription notice cost about 8,000 tokens, and workers' PRs subscribed the session: context went 16% to 73%
  in 100 minutes. Unsubscribe from a worker's PR at once (`p-subscription-notices-cost-context-s653`).
- A worker's comment opened "@COBIx", not his login (`cobi-cto`); it was edited out
  (`p-at-mention-in-worker-comment-s653`).
- A worker could not be resumed after its checkout was removed (`p-worker-not-resumable-after-worktree-removed-s653`).
- Worked: one finding list per PR, with a refuter; replacing a design at the second recurrence of a finding class
  (`would_join` to a trial check; the GE sibling rule; Honors step 2); splitting the safe part of a data write off
  (Honors step 1, #3329) so it could land; `pr-gate` before each merge; two sessions from one opening line agreeing one
  writer per file by message before either wrote (`d-two-sessions-one-writer-s653`).

## What went wrong in S653b, and what worked

- A PR that conflicts with `main` starts no `pull_request` run: `get_check_runs` reads 0 and the state is `dirty`. Merge
  `main` into it first (`p-dirty-pr-starts-no-ci-s653b`).
- Every PR that adds a test or a workflow rebuilt the dependency map, so each merge put the other open PRs in conflict:
  five PRs cost four extra merges of `main` (`p-dependency-map-conflicts-serial-merges-s653b`). Since Sam's rule of
  2026-11-18 a PR no longer commits the map: `dependency-map.yml` rebuilds it on `main` after each merge
  ([`sam_rulings`](sam_rulings.md)).
- `list_events` on a busy session returned about 40,000 tokens of subagent events and thinking signatures. Ask for few
  events, or read the saved file by script (`p-list-events-floods-context-s653b`).
- Worked: one `send_message` before any write settled the split with the older session in a minute
  (`d-two-sessions-one-writer-s653`); briefs as scratchpad files kept workflow arguments and completion notices small; a
  clean-up stage at the end of each task freed its checkout, so the disk never held more than three; reading each PR's
  thread in the same step as its check runs caught COBIx's reviews on #3332 and #3334 before the merge. The second
  session's subscription notice for each new PR costs about 3,000 tokens.

## What went wrong in S652, and what worked

- The 12:12Z firing of 2026-11-14 (SkyAvocet) had no `list_sessions`, `get_trigger`, `send_later` or `set_session_tags`; the open PRs (none updated since 10:55Z) and `main` at the S651 checkpoint (`5278e928`) were the one-writer check, and this PR declared the queue at 12:19Z.

- The conductor merged the display design (#3296) twelve minutes after COBIx posted four findings on its thread, without reading them; they became a follow-up. Read the PR's own comments in the same batch of calls as the check runs, every time (S642's lesson again).
- The sheet's type-ahead pickers showed Sam no options (Sheet 196 card 4: he typed "Go" twice). A picker's choices are buttons printed on the card.
- A worker's delete was refused by the permission check; the conductor surfaced it to Sam, who was in session, and ran the one command itself on his word. The refusal went to a person and was never worked around.
- A second reader's self-recall test (look up each program whose page is already held as if it were unknown) measured a new matcher at 63% before it ran on any college. Ask for that test in the brief of any new lookup.
- Times written from memory were wrong twice: a note on #3299 said 13:05Z where GitHub stamped 12:59Z, and the conductor's messages put Sam's words at 13:15Z where the clock read 13:07Z. Run `date -u` before writing any time, and take a comment's time from its GitHub stamp.
- A stray `inspect.py` in the shared scratchpad shadowed the standard library in a worker's run. Workers run scripts with `python3 -I`, from a subfolder of their own.
- `git ls-remote` with several patterns dropped a branch line three times. Ask for one ref per call.
- The Agent tool's worktree isolation failed once, when the shell's directory had reset to `/home/user`. `cd` into the checkout before spawning a worker with a worktree.
- Worked: check runs read on the current head each time a PR was marked ready and merged right after; second readers who rebuilt the evidence from independent sources (seven for the prefix aliases, which removed Los Rios's ENGL for ENGWR); one daily-run dispatch after two stacked data PRs, so every list rebuilt once.
- A reader's findings on slice A stopped being a new class at round three; the conductor merged the residue fix without a fourth round because nothing consumes the field yet. COBIx's one finding was a design point three code readers missed (the order of evidence: pages before the catalog list). Ask him for design, the readers for code.
- The checkpoint's lane compaction dropped a link a test reads (`objectives_reread_plan`), and the lints job failed. After compacting a lane, run the Python tests that read lanes and status files before the push.
- The conductor wrote times from memory five times this session, each wrong by 2 to 10 minutes. Every time written comes from `date -u` in the same command.
- A config change proved on a fresh capture measured the reader, not the change: Riverside City's fresh capture lost 191 pages to `cq_distinct`. Prove a config change on the filed pages (`sources_from`).
- Two written lessons recurred the same day (the unread review on #3296; times written from memory, every one ahead
  of the clock), so each became a hook that refuses the act, and the forty lines every brief repeated became agent
  definitions and the `conductor-brief` skill (#3306, #3307).

## What went wrong in S651, and what worked

- The 09:12Z firing of 2026-11-14 (SkyDunlin) had no `list_sessions`, `get_trigger`, `send_later` or `set_session_tags`; the open PRs (none updated since 08:26Z) and `main` at the S650 checkpoint were the one-writer check, and this PR declared the queue at 09:14Z.
- A second reader before the capture cleared Lassen's ten and found the holds lived only in a plan a rebuild erases; the worker moved one into the config before the reconcile ran. The review then kept five of the ten, and two passed: a dry run's count is an upper bound until the review's `fail_to_pass_kept` is read.
- A read-only reader settled a question three sessions had left as "not checked" (the August drop: one college) in under a minute, from three commits of one file. Ask a reader before carrying an unknown forward.
- A per-college live read (118 rows) cost about 8,000 tokens to relay to a worker as a file. Have the worker's SQL return one JSON value, and save it with a script.
- A display rule built into a college PR was withdrawn before the merge (`7f0f1b91`): it quoted `reconciled[].words` as "the catalog's words" across 724 rows at 26 colleges, and a second reader found only 225 led clean. `words` holds curator notes, not catalog quotations. A rule that rewrites free text across colleges gets its second reader before it is built into a college PR, and goes out as its own design item (`d-display-rule-withdrawn-structured-fields-s651`).
- Disclosing a borderline pass on the PR (Lassen 32083, a word match on the next program's page) let COBIx rule on it at once ("leave it as loaded"), and turned the pitfall into a count he asked for before the rule changes.
- The outcomes helper never prints **load** for an objectives reread: the earlier SLO receipt makes the colleges read as done. Write `.load` by hand (`host=`, `kind=objective`) once every slice is filed.
- `list_workflow_runs` and `get_workflow_run` on a run whose head is a squash merge return the whole squash message (about 9,000 tokens each, twice this session). Find a run's state from the branch's "Applied record" commit or a live read instead.
- A relayed count can differ from a dry run's (noncredit Total Hours: COBIx's relay 118, the dry run 45). Post both on the thread and let the rescore decide on captured text; do not reconcile them by assumption.

## What went wrong in S650, and what worked

- The 06:12Z firing of 2026-11-14 (SkyPlover) had no `list_sessions`, `get_trigger`, `send_later` or `set_session_tags`; the open PRs and `main` since handoff 650 were the one-writer check, and this PR declared the queue at 06:20Z.
- Reusing one finished worker's worktree for four tasks in turn held the disk at four worktrees; it fell to 4.7 GB free with four. Removing a merged worktree needs `git worktree unlock` first.
- A second reader on a shared-data plan, before the free capture, found a false-pass class the worker's plan would have loaded (the degree electives fill; `p-degree-electives-fill-false-pass-s650`). Put the second reader before the capture, not after the load.
- COBIx and the second reader found the same fault on #3285 independently (a browser-tab return put the reviewer on card 1 with the Teach draft open); it was fixed before the merge.
- Relaying a 10-row draft table through the conductor's context cost about 15,000 tokens. A worker's SELECT returns scalars and lengths only.
- Merging one dependency-map PR at a time, with a `main` merge on the next, worked five times with no red `main`.
- Background `sleep` timers were the only wait (no `send_later`); one timer per wait, one batch of calls per wake.
- The conductor used `gh api` once for check runs, against the rule. MCP `get_check_runs` with `perPage` 1 is the way.
- A worker copied #3265's Claude-Session trailer into #3283's first commit; it was left, since a push would start a second reader. A brief names the session's own trailer.
- A college load changes `kb/status/commons_data.json` and `commons.json`: #3288's `test` failed in lints on head 74a05742 after Cosumnes River's 136 to 138. Since S760 (Sam, 2026-12-01) a PR's checks build `commons_data.json` and never commit it; `main` rebuilds it after each merge ([`branch_policy`](branch_policy.md)).
- Worked: the checkpoint's documents went to one worker while the conductor kept the Supabase reads and the memory receipt's run.

## What went wrong in S649, and what worked

- Times written from memory ran 20 minutes ahead of the clock again in the first half hour (dispatch notes said 22:50Z at 22:30Z). Read `date -u` first (a fourth time).
- Reviewers copied the repository into the scratchpad twice (4.7 GB each) despite the brief (`p-reviewer-copies-repo-s649`). A reviewer brief names a READ-ONLY worktree to serve from, and the conductor checks `du` on the scratchpad during each review.
- A test asserting a non-empty live queue turned `main` red when Sam's saves emptied it (`p-test-reads-live-review-file-s649`; S643's lesson a second time). A test pins a measured fixture, never a live file's size.
- Merging two PRs in a row without re-running the second on the new `main` worked only because both had merged `main` minutes before; `main` went red for an unrelated reason (the live-data test above).
- Each worker PR's subscription notice still cost about 4,000 tokens (seven PRs). Context: 47% at 2 h 10 m with four workers.
- Worked: reviewers serving a worker's worktree read-only instead of copying; a second reader on every PR found a real fault after round one each time; COBIx's thread read by a low-effort reader agent (one tally for five PRs); workers answering COBIx themselves; one `send_later` per wait; a declared side session (SkyOriole-B) taking the untouched lanes, writing no numbered handoff and sending its ledger to the conductor.
- After the first checkpoint: merging two PRs back to back left a generated status file stale twice (`kb/status/commons_data.json` after #3262, and again on #3265 once its new read files landed; `p-back-to-back-merges-stale-status-s649`). A PR that adds inputs to a builder rebuilds its output, and the second of two merges re-runs its tests on the new `main` before it merges.
- The conductor printed a load receipt's 2,536 rollback ids into its own context (S641's lesson again). Read a receipt with a script that prints scalars only.
- A summary over 400 characters failed the memory table's check on a row the conductor wrote by hand. Length-check every row by script, the conductor's own included.
- Container restarts (about 02:40Z and 02:53Z) stopped workers mid-wait. A run on GitHub finishes without them: read the branch, then resume the worker by message (its worktree survived).
- Worked: Sam's sheet answers arriving through the artifact's comment wake within a minute of Complete; a worker proving each migration against a throwaway Postgres; the conductor's live reads before and after every write; the side session's message naming the stale file and its cause.

## What went wrong in S648, and what worked

- Every worker PR subscribes the session; each notice cost about 4,000 tokens to read and drop, nine PRs about 36,000. A brief says the worker's PR will subscribe the conductor, and the conductor unsubscribes without reading the body.
- A `get` on a PR (#3227) cost about 6,000 tokens for its body. Use `get_check_runs` for the gate and a reader agent for the comments.
- A worker's interim and finished task notices repeat, and each wake costs context: 61% after 90 minutes.
- Glendale's free read went out before the second reader reported; the reader found a fault in `assign()` and the run was canceled (free, minutes lost). When a change touches shared reader code, the reader reports before the dispatch (S646's lesson, repeated).
- Reading free catalog text by pattern for the Cal-GETC figure failed three review rounds; per-college evidence in the reconcile config ended it. The conductor and three review rounds also treated a transfer degree passing with its major and GE past its total as a scorer fault; it is Sam's ruling (Sheet 82 card 2, `sam-sheet-82-rulings-2026-10-14`), and nobody read it. Before reviewing a rule, read the memory rows for the checks it leans on.
- Handoff 648 missed issue #3229, and Sam had to point at it. At start, list the issues COBIx opened or commented on that day and check each against the handoff's open work.
- A NOT YET RUN receipt was never tested against the table's constraints: three S647 summaries broke the 400-character check. A prepared receipt is length-checked when it is written.
- Worked: second readers who ran the code, not only read it, found the faults that mattered; a compare before each load caught College of the Desert 10195; workers answering COBIx on the PR thread; reusing a finished worker's worktree for the next branch (about 9 GB free with three or four worktrees).
- After the first checkpoint: Glendale's load plan, built from `main`'s 260 filed records, was wrong about the table (226 live; 34 filed records place no course and were never live). The conductor's write-time read caught it. A load plan is measured against a live read, never against files (`p-load-plan-from-live-read-s648`).
- The same plan's hold guard failed open: the workflow's file step dropped the hold list from `summary.json`, so the load would have refused nothing. A second reader found it; the load now derives the refused tabs itself. A guard that reads a list another step writes is tested with that list missing.
- The conductor's insert-only preference produced a worse plan for the BUSI split than the delete it avoided (residue in M1228 and a second identity beside a live one). When the clean route needs a delete, put the delete to Sam; do not build a workaround.
- The conductor wrote a time from memory in a receipt (18:55Z for 18:47Z), and its record's later times ran ahead of the clock (the addendum's "written 20:27Z" against a machine and GitHub clock near 20:12Z). Read `date -u` before writing any time (S640's lesson, a third time).

## What went wrong in S647, and what worked

- The first half (08:55Z) stopped at about 10:12Z with no handoff. With the database refusing every query from about 09:29Z, it rightly held every apply: a session that cannot read a table back does not start a write to it. The 11:12Z firing read the stop from a green PR with COBIx's check left unmerged for an hour and every thread quiet at once, declared with draft #3221 before any other write, and took the queue under the same number.
- The declaration PR must be refreshed within each half hour, or the next firing reads the session as stopped.
- Reading three COBIx check comments in full cost about 25,000 tokens. Have a worker read the thread and report the tally.
- `list_workflow_runs` on the college workflow returned every run's whole commit message (about 8,000 tokens). Find a run by its branch head or the applied record on `main`, then `get_workflow_run` by id.
- A data receipt written as a `do` block cost a round trip: the repo's Supabase guard refuses it. Write one plain statement whose writes hang on one guard CTE. The conductor passes a receipt's text through a tool call, so a receipt that embeds a page costs its length twice.
- Free disk fell to 5.3 GB with four worktrees. Remove a worker's worktree the moment its PR merges.
- Worked: resuming a finished worker for the next branch; workers posting their own answer to COBIx on the PR thread; COBIx's reviews arriving within minutes of each push; a free capture before the paid read (College of the Desert's first capture failed for a reason unrelated to the change, at no cost).
- The afternoon (14:30Z to 16:20Z, Sam in session): three PRs that each regenerate the dependency map cost two extra sync rounds. Merge the first, then have the others merge `main` before their last test run. (Superseded: the map is built on `main` since 2026-11-18, and a cleared PR merges as it stands since 2026-12-03.)
- A review workflow of three or four agents found real faults in every PR it read after COBIx had cleared it: an inert leak, a key that could reach a committed file, a false privacy sentence. Run it on every view and every keyed job, whatever the diff's size.
- A worker's TBA reason and COBIx's correction were both wrong about program outcomes until a reader opened a record. Check a claim about the data against a file.
- A stale index in the shared checkout once held the pre-fix copies of two files. Never commit on a stop-hook's word without reading the staged diff.
- Reading three COBIx comments in full still costs about 8,000 tokens each; the last page at `perPage` 1 is enough to decide.
- The Supabase connector was down from about 12:40Z to the end of the session, so the afternoon's `cpl_memory` rows and Sam's earlier answers wait in two NOT YET RUN receipts; the next session runs them first.

## What went wrong in S646, and what worked

- The conductor's decision 16(b) put a guard in `file_run`, which every college shares, and the second reader refuted it (decision 18 removed it). This is the third session running that a conductor design rule was wrong and review caught it: a decision that changes a pinned test gets a reader before anything is built on it.
- A `get` on issue #3111 cost about 20,000 tokens again at the start, against this page's warning: read its comments from the last page and never `get` it.
- A paid run on a new route (Glendale's `route=slow`) crashed in `capture()` at no cost, because its tests called the reader directly and the reader was briefed in parallel with the dispatch. When the route is new, brief the reader first and dispatch after.
- The firing had no `send_later`, `list_sessions`, `get_trigger` or `set_session_tags`: one background `sleep` timer per wait brought the session back, and the open PRs and `main` since the handoff were the one-writer check.
- Worked: resuming a finished worker for the next task on its branch (four worktrees, 5.8 GB free throughout); readers with no worktree reading refs with `git show`; a compare tool before each load; a free capture on the final head before each paid read; workers reading capture results, so the conductor's context stood at 33% after 1 h 45 m.

## What went wrong in S645, and what worked

- The conductor's decision 9 on #3201 had every college PR regenerate and `--check` a committed snapshot, so each would conflict on one 335 KB file; it was corrected to the gap census's pattern (a dispatch-only workflow writes the snapshot).
- Its title test refused right blocks: in a catalog whose number lines all vote one way, 16 of 17 refused records were right. Bind by the number line there (decisions 13 and 14).
- The display step writes the whole committed build and ignored `college`, so the first live run went out on one college through a new `display_college` input (#3204), and the whole build followed once the live count matched.
- A dated-reads job fails its verify unless the branch carries `main`'s latest refresh (Diablo Valley, after #3200): merge `main` first.
- A wave over colleges whose records are all filed extracts nothing (wave s645a): read the census before naming a wave.
- Merging a college PR publishes its display build to the page, so COBIx's spot-check comes before the merge.
- A worker's PR subscribes the session, and each notice costs context: drop the subscription when the PR opens.
- The disk allowance held three worktrees, so finished workers were resumed for the next task instead of new ones.
- A `get` on issue #3111 and a full-comment read of the scout file cost about 40,000 tokens at the start: page from the last comment, read files by section.
- Worked: one college first, a count gate, then the whole build (two runs, 0 errors); a compare gate before each reread; the permission refusal left to Sam, not worked around.

## What went wrong in S644, and what worked

- A new workflow file cannot be dispatched until it is on `main` (the wave runner, #3191): merge first, then trial on
  a branch.
- The conductor missed COBIx's 00:21Z reply for forty minutes, and his finding on #3191's own thread was caught only
  because the thread was read before the merge. Read COBIx's threads at every wake, not only before merging.
- A fetch of ten full comments on #3111 cost about 10,000 tokens. Page with `perPage` 1 from the last page.
- A regex reading of free catalog text (the no-colon hours reading, #3193) took three review rounds and still passed
  constructed pages; gating it per college with positive evidence in the record's own section ended it. Gate first.
- The conductor's own design rules were wrong twice (the price rate rule, widening `passes_live`), and review and the
  existing tests caught both. A decision that changes a pinned test reverses someone's earlier decision: read why the
  test exists before changing it.
- `get_job_logs` returns the runner's cleanup as its tail; reproduce a lint failure locally.
- A first-read college PR cannot go green without the display build (`tests/roep_display_test.py`), so plan the dated
  reads and the build as part of the read (#3197 moves the dated reads to a runner job).
- A worker's PR subscribes the session on its own, and each notice costs context.
- Worked: the gap census before choosing work (one cause and one lever per program); one wave, one branch, one filing
  job, agreed with COBIx before the build; COBIx's offers taken on Sam's relayed go. The container restarted at about
  01:38Z and pushed work survived.

## What went wrong in S643, and what worked

- A test that read held cards from live `kb/exhibits_review.json` turned `main` red when a reviewer ruled on one
  (#3178). A brief that adds a test against committed data says: pin the rule to a fixture.
- `supabase-migrate.yml` applies a migration on the PUSH of its `kb/migrations/.apply` change to a `claude/**` branch,
  never on merge, so the review happens before that push. Its receipt-commit head gets no `test` run; the worker
  stopped and asked. Brief the next one: push a real change after the receipt, never an empty commit.
- `grep` on `tests/check_floor.json` prints a `_note` of about 10,000 tokens: always `cut -c1-200`.
- A stacked PR conflicts once its base squash-merges: merge `main`, take `main`'s copy of the base's files.
- Six first-round PRs touched `tests/check_floor.json` and the dependency map, so each conflicted with `main` once.
- A completed worker's notification repeats its report. Deleting a check-in that covered two PRs dropped one; re-arm.
- The Agent tool's worktree isolation fails when the shell's directory has reset to `/home/user`: `cd` into the
  tracker first. Disk: 6.2 GB free with four worktrees of 4.4 GB on 252 GB, so cap at four and remove each at merge.
- The container restarted at about 22:20Z and stopped the documents worker mid-checkpoint. Its unpushed commit and
  staged files survived in its worktree, and its vault commit had already been pushed. Push each repo as soon as it
  has a coherent commit.
- Worked: one combined finding list per PR after all its readers report; a second reader briefed to refute the fixes
  (First Light: five majors, then three more). COBIx had not commented on any S643 PR by 22:05Z; the conductor posted
  on #3110, #2962 and #3153.

## What went wrong in S642, and what worked

- The conductor merged and ran #3158 (the ghost-row delete) without reading COBIx's 13:13Z note on the PR's own thread;
  it had read #3153 and its reviewers. His two findings became #3166 after the 230 rows were gone, and neither touched
  them. Read each PR's own comments, last page included, before merging it (*Start* step 6).
- Sam had to point at #3111 and #2962: the conductor read #3153 at the start and not the standing threads. Read #3110,
  #3111 and every issue COBIx touched today at the start and at each wake.
- Three PRs failed `suite (6)` for one reason: `tests/check_ledger.test.js` needs each new test file's floor in
  `tests/check_floor.json`, and `main` sits at the 60% line. Every brief that adds a test says so.
- Workers stopped a full local `npm test` past 30 minutes; CI is the gate. Briefs say: run the tests that touch your
  files plus `check_ledger`, `pages_size_guard` and the tab and nav inventory tests, then let CI run the rest.
- `list_workflow_runs` and `get_job_logs` (tail) returned huge or useless output again; `actions_get`
  `get_workflow_run` by id, and a `git fetch` of `main` for the receipt commit, were enough.
- `scripts/check_generated.sh` reports *credential title resolver, one copy* stale in a checkout that holds worker
  worktrees under `.claude/worktrees/` (the test scans them): a local false alarm.
- The vault's open-asks sheet check fails locally until Sheet 183's card 6 and Sheet 184's card 11 are settled in the
  builder; the sheet is rebuilt at the checkpoint.
- Worked: one worker per concern, each opening its own PR; readers by dimension, then one second reader on the delete;
  COBIx reviewing each push within minutes; one `send_later` per wait; worktrees removed at merge (the disk held 11 to
  24 GB free).
- Worked: a plan receipt read by keys and counts, then a 12-row sample of the risky class (ghosts with students) before
  the apply.
- Workers' commits carry the harness's attribution line (Opus 5.5), which is right for them.
- Publishing a sheet the conductor did not write cost about 45,000 tokens: the tool requires reading the whole file
  first. Have the vault worker keep the sheet under 60 KB, or publish from a session with room.

## What went wrong in S641, and what worked

- The 06:12Z firing stopped with no handoff, and the 10:12Z firing had no `list_sessions`. What worked: read every
  channel (open PRs, `main`, runs, #3110, `cpl_memory`), watch `git ls-remote` for 23 minutes, then open a draft PR
  declaring the queue before any other write (`scheduled_sessions.md`, *A session that stopped without a handoff*).
- A bare `git fetch origin` on the shallow clone pulled over a gigabyte for 302 branches. Fetch a branch by name, with
  `--depth`.
- The conductor printed a load receipt's 1,549 rollback ids into its context. Read a receipt's keys and counts.
- A reviewer copied the repository (4.4 GB) into the scratchpad despite the brief. The round-two brief said why not, and
  the conductor checks `du` on the scratchpad after each review.
- `get_check_runs` with `perPage` 1 shows `test` first only once it has finished; while it runs another job is first.
- A worker's change beyond its brief (narrowing #3135's call 2a) needed its own second reader, who found it bought a
  paid read every run. One reader on a worker's delta is cheap, and here it paid.
- Two PRs that regenerate `kb/dependency_map.json` merged in sequence cleanly; the third (#3152) conflicted. Merge them
  one at a time and expect a `main` merge on the rest.
- The conductor wrote "10:55Z" on #3110 for a note posted about 10:45Z. Read `date -u` first (S640's lesson, again).
- Worked: a verifier compared each paid read's records with `main`'s before the load and caught a passing record that
  lost coverage (American River 11566, 15 of 20 courses to 9); #3154 guards it. A new test file needs its floor in
  `tests/check_floor.json` (`tests/check_ledger.test.js` check 4), or `test` fails on the PR that adds it.
- Worked: replacing #3150's design after round one instead of patching an imitation of the runner; mutation checks by
  workers; a proof dispatch right after merging a workflow change, while the session is there to revert it.

## What went wrong in S640, and what worked

- Context went fast: 370,000 tokens in the first 85 minutes. Largest first: a review workflow's completion notice
  echoes its whole `args` (about 10,000 tokens each with a long context string); `get_check_runs` and
  `list_workflow_runs` return full job and commit text; each PR subscription sends two long notices (about 6,000
  tokens). What worked from 05:15Z: the review's context in a scratchpad file and a one-line `context` argument;
  `get_check_runs` with `perPage` 1 or 2 (`test` lists first once it exists); `list_workflow_runs` filtered to
  `status: in_progress, branch: main` to see whether an apply or the daily run is in flight.
- The conductor wrote clock times from memory twice in notes to COBIx, five to twenty minutes off, and corrected both.
  Read `date -u` before writing a time.
- A capture that met HTTP 503s filed a partial read as if complete (Rio Hondo: 34 pages of 328), and the reconcile
  measured against almost no fresh text. Check a capture's pages answered before reading its measure.
- Three of #3135's five capture proofs compared against reads `main` filed a month earlier, so the drift was the
  reader's. A proof run takes a same-day baseline by `main`'s reader on a scratch branch
  (`docs/kb-notes/methodology-a-proof-run-needs-a-same-day-baseline.md`).
- A second write path (#3140's hand-run SQL, then its separate job, then the apply itself) left a live row with no way
  back or a replay on the wrong apply in each of five review rounds. A fix that needs a fourth round is a design to
  replace; the conductor stopped #3140 and recommended read-time resolution.
- `tests/partner_crosswalk_test.py` fails on `main` and no workflow runs it. A test outside every workflow goes red
  unseen; the governance lane carries the fix.
- Worked: disk held at four worktrees of 4.4 GB, with reviews reading refs (`git show`, `git diff`) and never copying,
  and a finished worker's worktree removed once its PR merged or its branch was pushed with nothing left to resume.
- Worked: readers by dimension, then a second reader on each finding: three breaks-the-undo findings on #3140, a
  fingerprint that dropped bare unit figures on #3135.
- Worked: a documents worker wrote the checkpoint while the conductor kept the Supabase and remote steps.

## What went wrong in S639

- Reviewers copied the repo three times into the session scratchpad (12 GB) and filled the disk. Every review brief
  now names the one existing checkout to read and forbids copies, and the conductor runs `df -h /home/user` before
  each fan-out.
- A worker whose worktree the conductor removed cannot be resumed. Remove a worktree only when its PR has merged.
- The review of #3122 and #3123 found the same fault in both appliers: each built its receipt from a write's response,
  so a lost response left nothing to roll back. A receipt is now filed from a fresh read after the writes, and rollback
  works from the planned lists.
- S638's two ASE applies deleted 13 rows people had saved after COBIx had asked to leave them. `load_plan` now refuses
  such a plan.
- The #3123 merge touched generated `kb/` files while the 23:42Z daily-dashboard run was in flight, and the run lost
  its push to a rebase conflict; a fresh run committed at 00:28Z. Merge such a PR only when no daily, cer, rename or
  family apply run is in flight (read the workflow runs first).
- `cred-rename-apply.yml` has no dry-run-only mode, so the conductor ran `kb/_cred_rename_dryrun.py --only-plan` locally
  before the dispatch. Do the same until the workflow gains one.
- The review of #3127 read the code and the plan, and `main` went red after the apply: two checks in
  `tests/credential_family_test.py` read committed titles and expected the pre-rename state. A review of an apply also
  runs the suite against the data as it will stand after the apply.
- A dry run that exits 0 has not said it is correct. Read its summary line in the job log (the last 36 lines or so).
- The session's tool connections dropped four times in an hour, and each reconnection cost context. Keep briefs and
  reads short when the connections are unsteady.

## What went wrong in S638

- Sky told Sam COBIx had not replied when he had (read the threads at every wake); read a stale summary file as a
  finished run (confirm the commit and run that wrote a figure); took Sam a question one web search answers (ASE MIL3).
- #3116 went through three review rounds (14, 8, 8 findings). A third round of the same class means the design is
  wrong; it was redesigned.
- #3119 changed a builder of `kb/status/commons.json`, passed CI, and broke `main` when the nightly run wrote the file.
- GitHub's runner queue stalled `test` for an hour, and a worker pushed an empty commit to restart it. Wait instead.
- A container restart lost the live workers; their reports were recovered from their transcripts.
