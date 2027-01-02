---
title: "Branch policy — the full record (CLAUDE.md offload)"
created: 2026-08-28
updated: 2027-01-02
tags: [reference, branch-policy, auto-merge, ci, claude-md-offload]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference
related:
  - "[[CLAUDE]]"
---

> **Moved verbatim from `CLAUDE.md` on 2026-08-28** (Session 206, the
> consolidation), under the assignment rule: *push what a session cannot know
> to ask for, pull everything else.* Every operative **rule** stayed in
> `CLAUDE.md` — a merge rule that has to be looked up has already failed. What
> moved here is the **evidence**: Sam's wording when he expanded the trust, the
> specific PRs each rule was written against (#221/#223, #202, #222, #348), and
> the dated history of his repo toggles.
>
> Read it when a merge decision is genuinely ambiguous, or when you want to know
> why a rule says what it says. This is always-current policy, not an archive.

# Branch policy — the full record

- Work on feature branches; open a PR to `main`.
- Claude sessions: use `claude/<short-description>` branches (the session
  harness handles this automatically). **Sibling branches authorized (Sam,
  2026-06-11):** a session may create additional `claude/<desc>` branches
  off `main` for INDEPENDENT PRs, instead of serializing unrelated changes
  through one branch (the Session-41 friction: 3 stacked PRs, each needing
  a post-squash rebuild). One concern per branch; the assigned branch stays
  the default for the session's main workstream.
- **Artifact policy (added Session 41, 2026-06-11):** prefer CODE-ONLY PRs —
  ship generator/consumer changes without committing the regenerated
  `unified_courses_*.js` / `credential_reference_data.js` artifacts, and let
  the daily cron (or a `workflow_dispatch`) publish them. Committing ~100MB
  of artifacts from a session is what made #348 conflict with the mid-PR
  backstop cron (generated-file conflicts are never resolvable by picking
  sides — you rebuild + regen). Manual live-on-merge artifact commits remain
  the FALLBACK when same-hour liveness matters and no dispatch path exists.
  ✅ **Dispatch GRANTED + CONFIRMED 2026-06-11** (Sam accepted the Claude
  GitHub App's Actions permission; a session dispatched `daily-dashboard.yml`
  via `mcp__github__actions_run_trigger` the same minute — 204). The
  post-merge dispatch is now the DEFAULT: merge the code-only PR, dispatch
  the workflow, let the runner publish artifacts. Manual artifact commits
  only when the workflow itself is broken.
- **The Commons data is built on main, never in a PR (Sam, S760, 2026-12-01):** *"Stop committing
  commons_data.json in PRs. Rebuild it on main in a job that runs after each merge, and have the PR checks
  build it but not commit it. That ends the conflict chain between #4037, #4040 and #4041."* Every load PR
  rebuilt `kb/status/commons_data.json` and its sidecars under `kb/status/commons_data_programs/`, so each
  merge made the other open load PRs conflict. `.github/workflows/commons-data-main.yml` now rebuilds both
  after each push to main and commits them when they changed (written_at aside), resetting onto a newer main
  and rebuilding after a lost push, never forcing; it holds while a Harvest gap census run on main is filing
  those files and runs again when the census ends. `js-tests.yml` builds them in the runner, uncommitted,
  before the suite shards, every lints shard and the fast set, and its gate fails a pull request that changes
  either path. `kb/status/priority_items.json` and, since Sam's 2026-12-03 ruling,
  `kb/status/collect_hunts.json` are main's to build the same way. `scripts/check_generated.sh` reports them
  on a notice line and fails a branch that commits them, with the fix (no main merge): restore the copy main
  had at the branch point, as [the Dec 3 section](#ending-the-reviewmerge-loop-sam-2026-12-03) gives it.
  The dependency map follows the same rule (Sam, 2026-11-18). Pinned by
  `tests/commons_data_main_built_test.py`.
- **Sam's one-time repo toggles — ALL SET 2026-06-11:** ① **Allow
  auto-merge** ✅ (a session can `enable_pr_auto_merge` after marking ready);
  ② **Automatically delete head branches** ✅ (the post-merge 403 branch
  leftovers end); ③ Claude GitHub App **Actions: Read and write** ✅
  (self-dispatch works — cron self-heal + the artifact policy above are
  live).
- **Always watch PRs.** When a Claude session opens a PR, subscribe to its
  activity (CI + review comments) and follow through — fixing small/clear
  issues, asking when ambiguous — until the PR is merged or closed.
  COBIx's comments arrive on the same thread; how that loop runs and what a
  COBIx finding may and may not do: [`cobix_pr_loop`](cobix_pr_loop.md)
  (`docs/reference/cobix_pr_loop.md`).
- **Auto-merge authorization (added Session 11, 2026-05-27; broadened
  Session 12, 2026-05-27 — Bruh Dec; trust-expanded 2026-05-30 — Sam:
  "change rules to not require my review before you squash-merge. I trust
  you at this point, Bruh!").** Claude sessions merge **every** PR they
  open in this project as soon as the universal gates below are met.
  **Sam's review/approval is NOT a gate — do not wait for him to review,
  and do not wait for an explicit "merge" go-ahead.** Open the PR (as a
  draft per the harness default), let CI run, then mark it ready and
  squash-merge the moment CI is green. The "confirm-before-merging for
  architecturally significant PRs" carve-out was removed: the real safety
  mechanisms for re-mints / schema migrations / Excel→Supabase phases are
  inside the workstream itself (pre-merge dry-run review, in-script V1–V4
  apply gates, `workflow_dispatch` manual triggers on the apply workflow),
  not at the PR-merge button. Merging an apply-script PR doesn't auto-run
  the apply.
  - **CI gate = required checks pass; merge on `clean` OR `unstable`.** "Green"
    means the *required* check(s) (TruffleHog, plus any push-only checks like
    CodeQL when they apply) passed. In GitHub's `mergeable_state`, that is **both
    `clean`** (everything green) **and `unstable`** (mergeable; only a
    *non-required* check is still pending/failing — a pending/failing *required*
    check reads **`blocked`**, never `unstable`). **So merge on `unstable` too —
    do NOT wait for it to flip to `clean`.** Only **`blocked`** (required check
    failing/pending) or **`dirty`** (merge conflict) gate. **`behind` no longer gates**
    (Sam, 2026-12-03, 5:30 AM PT: *"Merge cleared PRs as they stand ... Don't merge main
    into it first"*; [the Dec 3 section](#ending-the-reviewmerge-loop-sam-2026-12-03)).
    (Over-waiting for `clean` on `unstable` PRs — then ending the turn so the
    CI-success event never woke the session — is what made #221/#223 sit until
    Sam nudged "Go!", 2026-06-01. Don't.)
  - **Poll CI via the MCP `github` tools, NOT `curl` (Session 76).** The remote
    sandbox's `GH_TOKEN`/`curl` against `api.github.com` returns *"GitHub access
    is not enabled for this session"* — only the **MCP `github` server** can reach
    GitHub. So a `Monitor`/Bash loop that curls the check-runs API to watch CI
    **silently times out** (it never gets data). Check status with
    `pull_request_read {method:"get"}` (small — read `mergeable_state`) or
    `actions_list {method:"list_workflow_runs"}` (large — parse the saved
    tool-result file with python, don't read it inline). Webhooks don't deliver
    CI *success*, so you must poll. ⚠️ **A `check_suite.completed` wake is NOT a green light** —
    it names a `head_sha`, and on this repo it is routinely a SUPERSEDED one (Session 187 hit
    this twice; Sky188 got four in a row, the last of which reported a suite the session had
    just CANCELED as "completed"). Always re-read `get_check_runs` on the CURRENT head before
    acting.
  - **Autonomous engineering PRs → merge on green; don't wait for a comment,
    review, or "Go!".** For the session's *own* work (refactors, migrations, bug
    fixes, dead-code deletes, generator/doc changes it initiated), Sam's
    review/comment is **not a gate** — he trusts the session to merge. If a
    reviewer comment **already exists** and is an unresolved change-request,
    address it (fix, or ask when ambiguous) first; absent that, a
    mergeable-on-green PR is squash-merged, full stop. (#221/#223 should have
    merged on `unstable` instead of ending the turn to wait for Sam's "Go!" —
    2026-06-01.)
  - **Carve-out — hold for input ONLY when you have a concrete reason to.** The
    default is always merge-on-green (above), **including for docs Sam
    commissioned** — being a thing he asked for is **not** itself a reason to hold.
    Hold (ready, not draft) only when there's a specific, articulable reason the
    merge genuinely benefits from his input first: the deliverable has a known
    **gap** pending something only he supplies (a screenshot to finish a section),
    or an embedded **decision** only he can make. That concrete reason is what made
    the #222 hold right — §5 had an explicit placeholder for his screenshot. (Sam,
    2026-06-01: *"Good call on holding 222"* + *"hold for comment only if you have
    a reason to hold."*) **No reason → merge**, even if he asked for it; fold later
    polish into a follow-up. When you DO hold: mark **ready**, state the reason,
    merge on his nod. Never leave it in *draft*.
  - **Merge promptly — never PARK a PR in DRAFT.** Mark it **ready immediately** (a
    PR can be ready while CI runs). For autonomous work, squash-merge the instant
    it's mergeable on green (`clean` OR `unstable`) — in the SAME turn, rather than
    ending the turn to "wait." Draft-parking is the sin (#202 left in draft during
    recon, 2026-05-30); a *ready* PR held briefly for Sam's input on a deliverable
    he commissioned is fine (#222).
  - **Backstop — auto-merge is ENABLED (Sam's toggle ①, 2026-06-11):** after
    marking ready, call `mcp__github__enable_pr_auto_merge` (squash) and GitHub
    merges the instant required checks pass — no turn-ending wait, no nudge
    needed. Note it refuses while a required check is still in-progress; poll
    checks via the MCP github tools and retry, or squash-merge manually per the
    rules above.
  - **Method: squash and merge** — collapses to one commit on `main` with
    the PR title + body. Matches the existing `Merge pull request #N`
    history pattern.
  - **Feature branches auto-delete on merge** (Sam's toggle ②, 2026-06-11).
    Don't run `git push origin --delete` from a session — the session token
    403s on branch deletes; GitHub's auto-delete handles it.
  - **Never force-push `main`** (Rule 5 — Pages serves from it).
  - Use `mcp__github__merge_pull_request` with `merge_method: "squash"`.
  - The session-end handoff still notes any architecturally-significant
    PR that landed so the next session has context, even though no
    pre-merge pause happened.

## The `test` gate is doctrine, not branch protection (Sam, 2026-08-30)

Sam's E ruling (2026-08-29, "option 2!") made `js-tests` a
required-but-conditional-fast check; the gate itself landed in #1400. Making
it a REQUIRED check at the platform level then failed on measured fact:

- The repo had NO branch protection at all before 2026-08-30 (the standing
  claim that "the required check is a secret scanner" was refuted by
  inspection — nothing was ever required).
- A branch ruleset requiring `test` was created Active and tested live
  against a dispatched daily-dashboard run. **GitHub rejected all five of
  the cron's push attempts** with `GH013: Repository rule violations —
  Required status check "test" is expected` (run 33291464601, 2026-08-30
  04:04–04:05 UTC). Rulesets gate every ref update, not just PR merges,
  and GitHub offers no bypass actor for the Actions bot — so "required
  check + working cron" is not purchasable as configured.
- **Sam's ruling, 2026-08-30: option (b)** — the requirement moves into
  doctrine ("the `test` check must have SUCCEEDED on the current head
  before you merge"), and the ruleset keeps only what tested clean:
  **Block force pushes** and **Restrict deletions** on `main`, Enforcement
  Active — the first mechanical enforcement of Rule 5. The deploy-key
  bypass alternative (a long-lived credential + rewiring ~12 pushing
  workflows) stays in the drawer in case the team grows past
  policy-following mergers.

Consequences for the merge flow: `merge on clean OR unstable` survives for
every check EXCEPT `test`; the E gate's skip-list is what keeps the wait
cheap (docs-only diffs ~2.5 min, code ~7 since the 2026-09-24 sharding, ~20
before it); and `enable_pr_auto_merge`
cannot do the waiting (with no required checks it merges immediately), so
sessions poll `get_check_runs` and merge after success.

## `test` is a fan-in over four shards (2026-09-24, #1682)

Sam, 2026-09-24: *"would it make sense to chunk our npm tests for git--they're
taking 20 mins + each now."* Measured before the change: the `npm test` step
alone read 18 min, and `cpl_funding_*` was 56 files and 87% of the suite's
serial time; `tests/run.js` is memory-bound at four files wide on one 16 GB
runner, so more machines was the only lever left. `js-tests.yml` now runs
`gate` → `suite` (a matrix of four shards, `node tests/run.js --shard i/N`)
beside `lints` → **`test`**, the fan-in that keeps the name this doctrine
polls for. It runs on `!cancelled()` and reads every need's result, so a
failed or skipped shard still reports; the E gate's `if:` sits on the shard
jobs and never on `test` (a skipped required check never reports).
`tests/js_suite_gate_test.py` pins the shape. The shard count is the matrix
list and nowhere else. Rationale and the timing table:
[`methodology-a-memory-bound-suite-scales-across-machines-not-workers`](../kb-notes/methodology-a-memory-bound-suite-scales-across-machines-not-workers.md).

**A receipt commit starts no `test` (S491, 2026-10-26).** `supabase-migrate.yml` commits its receipt
to the PR branch as `github-actions[bot]` with the workflow's own token, and GitHub starts no workflow
for that push, so a PR whose head is a `Receipt: supabase migrate` commit shows no checks at all
(#2474: head b205c968, zero check runs). Pull the receipt and push the next real change before the
merge; never an empty commit.

## Auto-merge procedure (relocated from `CLAUDE.md`, 2026-09-09)

*The GATE is PUSH and stays in `CLAUDE.md`: `test` must have succeeded on the
current head, then merge on `clean`, `unstable` or `behind`, with no main merge
first (Sam, 2026-12-03). This is the procedure you read once you are at the
merge button.*

- **Poll CI via the MCP `github` tools, NOT `curl`.** The sandbox cannot reach
    `api.github.com`; a curl loop watching CI silently times out. Use
    `pull_request_read {method:"get"}` or `get_check_runs`. Webhooks do not
    deliver CI *success*, so you must poll. ⚠️ **A `check_suite.completed` wake
    is NOT a green light** — it names a routinely SUPERSEDED `head_sha`. Always
    re-read `get_check_runs` on the CURRENT head before acting.
  - **Hold only with a concrete reason** — a known gap pending something only
    Sam supplies, or a decision only he can make. Being a thing he asked for is
    **not** a reason to hold. When you hold: mark **ready**, state the reason.
  - **Never PARK a PR in DRAFT.** Mark ready immediately (a PR can be ready
    while CI runs) and squash-merge the instant it is mergeable, in the SAME
    turn rather than ending the turn to wait.
  - **Backstop:** `mcp__github__enable_pr_auto_merge` (squash) — but with no
    required checks configured, GitHub auto-merge fires IMMEDIATELY, so it
    cannot do the `test` wait for you. Call it (or merge manually) only
    AFTER `test` reports success on the current head.

## Data writes: the safety nets (Sam, 2026-12-01)

Sam, in session, 2026-12-01, 5:17 AM PT (`r-only-funding-waits-for-sam-sam-2026-12-01`): only one act now waits for
him, **funding figures published to colleges**. A migration apply and a delete of college- or person-entered data
merge on a green `test` and COBIx's No blockers on the head, like every other tracker PR. This replaces "COBIx's
three" of 2026-11-30 (below). Migrations get no *Fine* card. A migration applies only from `main`, after its PR
merges, never on a push to a `claude/**` branch (`supabase-migrate.yml` runs on a push to `main` that changes
`kb/migrations/.apply`).

The safety nets every data write carries:
- **A backup copy first.** The runner copies every row a declared table has updated or deleted into
  `<table>_backup_m<version>` before the row changes (a trigger it adds for the one transaction).
- **A declared row count.** The migration names each table it writes and the rows it touches there in all,
  `-- declared-rows: <schema.table> <N>`; the runner rolls the whole migration back when a count differs, or when a
  table the header does not name was written. An add-only load declares `<schema.table> <N> max` instead: 0 to N
  load, each skipped key is named on the receipt, and rows past N go to `public.load_overflow` (Sam, 2026-12-01,
  relayed by COBIx; [`data_write_rollback`](data_write_rollback.md#an-add-only-load-declares-a-maximum-sam-2026-12-01)).
- **An undo line.** The receipt carries the line that restores the rows from the backup table (and, for an insert,
  the cohort delete), per [`data_write_rollback`](data_write_rollback.md).
- **The hard stops**, rolled back at apply whatever the review said: dropping or truncating a table that existed
  before the migration (`DROP TABLE`, `DROP SCHEMA`, `TRUNCATE`, also from dynamic SQL or a function), or a table
  rewrite the header does not name.
- **The morning brief lists any change to people's saves** (a guarded update or delete of a person's or college's
  row), with its receipt and undo line.

**Where each net runs (Sam, S760, 2026-12-01; the merge, Sam, 2026-12-03, 12:59 PM PT).** The merge bot reads no SQL.
COBIx's review reads it: `scripts/cobix_merge.py` merges a PR that touches `kb/migrations/` (the `.apply` pointer, a
rollback file, or a rename out of there) like any other, once `test` is green and COBIx's
`Verdict: No blockers on <head>` is on it. No person or session merges it; this replaces S760's hand merge. The nets run where the
migration applies, in `scripts/supabase_migrate.py`, the step `supabase-migrate.yml` runs (#4045): one transaction,
the affected rows backed up first, and a rollback when the rows touched differ from the declared count or the
migration drops or truncates a table. A migration that writes rows names each table and its count in a
`-- declared-rows: <schema.table> <N>` line ([`data_write_rollback`](data_write_rollback.md)). COBIx's re-review of
`7642af79` showed why: a diff scan cannot see the file `.apply` points at, nor a quoted, aliased or dynamic write. The
bot still holds the `funding-to-colleges` label for Sam; since 2026-12-11 the funding pages (`cpl_funding_public.html`,
`funding-model/`) are high-risk paths COBIx clears, never a Sam hold.

## The tiered merge gate (Sam, 2026-12-10)

Sam, in session, 2026-12-10, about 3:10 PM PT (S791), asked whether to stop having COBIx check every PR because it was
slowing the work. Sky proposed a tiered gate, and Sam answered: *"yes, go ahead with the procedure changes and if you
can think of anything else to be more aggressive on iteration speed, add it as well."* This section governs the
clearance a PR needs; where an older passage on this page says every PR waits for COBIx's verdict, this one wins.

**The tiers.** `scripts/cobix_merge.py` reads the PR's changed files from the REST files endpoint (new and old names)
and its labels, and every sweep line names the tier and the matched path (`[tier high-risk: kb/migrations/x.sql
matches kb/migrations/**]`). `HIGH_RISK_PATHS` in that script is the one list; `tests/cobix_merge_test.py` fails when
this page or the script's docstring drops one of its patterns.

- **High-risk** PRs still need COBIx's anchored `Verdict: No blockers on <head>`, exactly as before (carry-over
  included). A PR is high-risk when it changes any of:
  - `kb/migrations/**` (the `.apply` pointer included) or any other `*.sql`;
  - the funding figures and text colleges see: `kb/funding_config_edits_out/**`, `funding/**`, `funding-model/**`,
    `cpl_funding*.js`, `cpl_funding_public.html`, `edit_page.js`;
  - a data-write plan or apply path: `kb/*_apply/**` or an `*_apply.py` writer;
  - security, Sierra's included: auth, RLS, sign-in and reviewer-list checks (COBIx, relaying Sam's 2:41 PM PT
    review-by-risk ruling the same day). That is the Edge Functions and their auth helpers,
    `chatbox/supabase/functions/**` (Sierra's `cpl-chat` among them); the sign-in, session and team-phrase code,
    `cpl_session.js`, `reviewer_signin.js` and `team_phrase*.js`; the Worker, `cloudflare-worker-proxy.js`; and any RLS
    policy or `is_allowed_reviewer`/`team_pass` function, which lives in a `*.sql` file;
  - the gate itself: `.github/workflows/**` or `scripts/cobix_merge.py`;
  - anything a database-writing workflow triggers on or runs, **derived, never hand-listed** (COBIx's blocker on
    #4549, from Sam's 2:41 PM PT ruling that "anything touching the database or migrations" stays under COBIx). In
    every workflow on main that names a database secret (`SUPABASE_SERVICE*`, `SUPABASE_DB*`, `DATABASE_URL`,
    `service_role`), each `paths:` entry and each script a `run:` step calls is high-risk: for example
    `chatbox/sync_program_courses.py` (it prunes rows) and the COCI files `coci-offerings-sync.yml` triggers on,
    `kb/course_outline_census/.run`, the harvest records `harvest-gap-census.yml` triggers on, and every dispatch
    apply's script. The sweep checks out main's `.github/workflows` to derive the set. The one exception is
    `ADD_ONLY` in the script, the add-only loads, each with a comment naming its undo: `kb/course_outcomes/.load`
    (INSERT-only; the receipt's rollback deletes the inserted ids) and `kb/reference/area_hunt_seeds.json` (hunt
    rows, no write of their own). `tests/cobix_merge_test.py` reads every database-secret workflow on its own and
    fails when a trigger path or called script is neither high-risk nor on `ADD_ONLY`, so a new loader cannot slip in;
  - or it carries the label `cobix-review`, which lets anyone opt a PR in.
- **Low-risk** is every other PR. It merges once it is not a draft and `test` succeeded on its current head. It needs
  no Ready line and no COBIx comment (Sam, 2026-12-10, 5:02 PM PT: *"for low-risk PRs, a non-draft PR with a green
  test on its current head counts as ready; drop the separate Ready comment requirement in scripts/cobix_merge.py and
  stop posting Ready lines on low-risk PRs. A COBIx Blockers still holds. Keep draft as the way to say 'not done
  yet'."*). A draft means not done yet. While COBIx's newest verdict is `Verdict: Blockers` on the head (or on a
  commit the head carries over from, or naming no SHA), the PR holds. A fix that moves the PR's own change past the
  named SHA, or COBIx's new verdict, clears it (COBIx on #4549).
- **Every hold stays, for both tiers:** the `hold` label, a red main (only a `fixes-main` PR with a full-mode `test`
  merges), a review requesting changes, funding figures for colleges (the `funding-to-colleges` label alone; Sam,
  2026-12-11: the public funding pages are high-risk and wait for COBIx, never for Sam), a draft, and `dirty` or
  `blocked`.
- **COBIx reviews low-risk PRs after the merge,** when it has time. A problem found then becomes a follow-up PR or a
  `git revert`, never a hold on the next PR.

**COBIx hands work over as a pushed branch.** A patch or a project from COBIx arrives as a `cobix/<topic>` branch
pushed to origin, or as a patch comment carrying its sha256, never as a path on COBIx's own machine. On 2026-12-10 the
patch for #4478 was stranded that way: the comment named a file only COBIx's machine holds.

**Speed extras (the "anything else" in Sam's answer).**
- A worker keeps its PR a draft until the work is done, then marks it ready; a low-risk PR then merges on the next
  green `test` on its head, and a session posts a Ready line only on a high-risk PR.
- Low-risk PRs that touch disjoint files run in parallel; a session may run up to five workers at once.
- A follow-up never waits on a review of the PR before it: it branches from `main` once its predecessor merges, or
  stands alone when it touches other files.
- Generated-file and doc-index refreshes are main's job: no PR blocks on them. A PR's own builder output still
  joins it when `scripts/check_generated.sh` names it.

The PR that carried this rule changes the gate itself, so it was high-risk and waited for COBIx under both the old and
the new rules.

## Ending the review/merge loop (Sam, 2026-12-03)

Two rulings, relayed by COBIx: 5:23 AM PT (`r-generated-status-on-main-and-carryover-sam-2026-12-03`) and 5:30 AM PT
(`r-merge-cleared-prs-as-is-sam-2026-12-03`). The cause: every PR re-merged main and rebuilt and committed
`kb/status/collect_hunts.json`, so each merge moved every other PR's head, voided COBIx's exact-head clear and
restarted the wait. They replace the exact-head reading, "one update from main right before its merge", "at most 3
open PRs", and the COR wave's load on the PR branch. This is the merge procedure; where an older passage on this page
or elsewhere says otherwise, this section governs.

1. **No PR commits a generated status file.** `kb/status/collect_hunts.json` joins `kb/status/commons_data.json`, its
   sidecars under `kb/status/commons_data_programs/` and `kb/status/priority_items.json`: `commons-data-main.yml`
   rebuilds and commits all of them on main after each merge. PR checks build them to test them and never commit
   them; the `js-tests.yml` gate and `scripts/check_generated.sh` fail a PR that changes one, and
   `course-outline-census.yml` commits the hunt rows only on main. The fix restores the copy main had at the branch
   point, with no main merge:
   `git reset -q "$(git merge-base origin/main HEAD)" -- kb/status/commons_data.json kb/status/commons_data_programs kb/status/priority_items.json kb/status/collect_hunts.json`,
   then commit. `tests/commons_data_main_built_test.py` pins it.
2. **Merge cleared PRs as they stand.** Sam: *"If a PR has green CI and a cobi-cto \"Verdict: No blockers on <its
   current head>\", merge it now. Don't merge main into it first. GitHub refuses a merge that really conflicts, and CI
   on main after each merge catches anything else."* Since 11:30 AM PT the COBIx merge workflow carries this out, never a session (below). It merges in arrival order, on
   `clean`, `unstable` or `behind`;
   `dirty` and `blocked` hold. There is no cap on open PRs.
3. **The verdict carries over.** A `Verdict: No blockers on <40-hex>` carries to a new head when the later commits only
   merge main or rebuild the generated status files above, and the PR's own (non-generated) diff is unchanged
   (`scripts/pr_change_same.py`; `scripts/cobix_merge.py` merges on it).
4. **No push to a cleared PR.** *"Stop pushing to cleared PRs. Every push moves the head and costs a re-clear. Put
   follow-up fixes in a new small PR instead of adding commits to a cleared one."*
5. **Merge main only on a real conflict.** *"If you must merge main (real conflict only), push once and wait for
   COBIx's carry-over comment, usually within minutes. Don't rebuild generated files in the PR."*
   **The workflow freshens a stale PR (Sam, 2026-12-11, relayed by S793).** When a cleared PR is `behind` main and
   its `test` failed, `scripts/cobix_merge.py` (`freshen`) calls GitHub's update-branch, pinned to the head, instead
   of waiting on a session: a staleness check (the receipt gate, a status file rebuilt from the tree, a floor main
   moved) then reads the main it merges into. The new head only merged main, so the clearance carries (item 3), and it
   merges once `test` is green. It never freshens on a red `main`, a `hold`, or a PR with no clearance. The clearance
   carries across it only when every commit since the cleared SHA is a clean merge of main (its second parent on main)
   or only rebuilt a generated status file; any PR edit pushed on top needs a fresh verdict (`only_main_merges`; Sam,
   2026-12-11).
   **It keys on the compare API's `behind_by > 0` (S795, 2026-12-11).** The first build keyed on `mergeable_state ==
   "behind"`, which GitHub reports only under a require-up-to-date rule this repo does not have (#4590 at `behind_by`
   4 read `unstable`, #4552 at 61 read `clean`), so it never fired
   ([`methodology-mergeable-state-behind-needs-the-up-to-date-rule`](../kb-notes/methodology-mergeable-state-behind-needs-the-up-to-date-rule.md)).
   An unread count never freshens.
   A label or a re-run does not refresh the merge; only a branch update does
   ([`methodology-a-rerun-tests-the-original-merge`](../kb-notes/methodology-a-rerun-tests-the-original-merge.md)).
   **The gate's terms (Sam's concern, 2026-12-11: *"we stop all jobs to fix the fixes that stopped the jobs"*):** a new
   guard fails open, one gate change lands before the next, and a fix that misbehaves is reverted, never patched over.
6. **Fix blockers only.** *"Keep the diff to the named finding."*
7. **"Data loads get one test."** *"A load PR's script and .load step are reviewed once; the load runs after merge.
   Don't re-run the reread or re-collect on later pushes."* A COR wave loads after its merge too, never on the PR
   branch.
8. **Wake on COBIx.** COBIx reviews on every push (a GitHub trigger). A session acts as soon as a COBIx comment lands
   on the exact head or a valid carry-over (fix on Blockers; on No blockers the workflow merges), never on a timer or a later
   1 AM or 5 AM firing.

**Unchanged:** `test` green on the head; one real review per actual change; the anchored `Verdict:` line; never merge
on silence, on a comment listing blockers, or on another login's comment; squash; never force-push `main`; a red `main`
is a stop; only funding figures published to colleges wait for Sam; a migration PR merges on COBIx's No blockers (Sam, 12:59 PM PT);
a finding is never an approval.

Other generated files checked on 2026-12-03: `library/adopt/adopt_data.json`, `adopt_more.json` and
`kb/exhibit_cert_links.json` appear only in #4106, beside a change to their builder, so they cause no loop today. A
generated file that starts appearing in most PRs joins this list the same way.

## Fast set, full set and the COBIx merge (in session, 2026-12-01)

*Since 2026-12-10 only a high-risk PR waits for COBIx's verdict; a low-risk PR clears once it is not a draft and its
`test` is green, with no Ready line ([the tiered merge gate](#the-tiered-merge-gate-sam-2026-12-10)).*

**Live since 2026-12-03, 11:30 AM PT: the workflow merges, sessions do not.** Sam added `MERGE_BOT_TOKEN` then, and
`cobix-merge.yml` ran live at 11:31 (`HAS_BOT` true). It sweeps after each cobi-cto comment, each session's "Ready for
COBIx review on <head SHA>" comment and each JS tests run on a PR or on main, with a backstop cron; it re-reads a PR
GitHub reads as unknown every 5 s for up to 40 s before it decides. A session
does not merge a tracker PR (no `gh api -X PUT .../pulls/N/merge`; it would race the sweep). It posts "Ready for
COBIx review on <head SHA>" once `test` passes on its head, and names to Sam a cleared PR the workflow holds by design:
one with funding figures for colleges or one labeled `hold` (a migration PR merges on COBIx's No blockers, Sam, 12:59 PM PT). The session-side merge
permission (#4133, closed) is not needed; if the workflow is down, a person presses Merge.

The ask, in session 2026-12-01 (S759): *"let's get the tracker out of the test-and-restart loop. COBIx now reviews
every PR's diff as soon as it opens, without waiting for CI. Its No blockers carries over to a new head that only
merges main, so don't wait on a fresh COBIx round after a main merge. Sam doesn't review diffs."* Five items: auto-merge
on a green check and COBIx's No blockers; GitHub's merge queue with `merge_group` on the JS tests; a fast set on every
push and the full set in the queue; no CI restart for a main-only merge; a red main as a stop.

**What landed (#4043, hardened on COBIx's review of 2026-12-01).**
- **The fast set.** `js-tests.yml`'s gate, run from main's `scripts/` and `tests/` (never the PR's), reads the changed
  paths from the API and names a mode. `fast` (a pull request): one `fast` job runs every `tests/*_test.py`,
  `tests/*.test.js` and `tests/*_sql_proof.py` that is a changed file or names one (by path, a code file's basename or
  module, a record folder; `scripts/ci_fast_select.py`), then `scripts/check_generated.sh` as the data checks.
  `full`: push to main, `merge_group`, dispatch, the schedule, the nightly, a PR labeled `fixes-main`, and a PR that
  changes the harness, any `.github/` file, the carry or merge scripts, a migration's SQL, or a `kb/status/` or
  `kb/reference/` file no test names by path (read indirectly, as `commons_phase1_widget` reads
  `kb/status/collected_first_listed.json` through a builder's `--check`). `carry`: the new head only merged main into a
  head whose `test` passed (`scripts/pr_change_same.py`: GitHub's compare, each head's own files, previous names,
  statuses and blobs), so nothing runs and `test` passes. In practice the fast set is the data and load PRs' path; a
  code PR that registers a step in `js-tests.yml` runs full.
- **The merge.** `cobix-merge.yml` (on a cobi-cto comment, a session's "Ready for COBIx review" comment, a finished
  JS tests run on a PR or on main, a backstop cron, or dispatch) sweeps every open, ready PR on main with `scripts/cobix_merge.py` (main's copy). A PR merges, squash, pinned to its
  head, only when: open and ready, based on main, its head in this repository, `clean`, `unstable` or `behind` (Sam, 2026-12-03; `dirty` and `blocked` hold); the GitHub
  Actions `test` check succeeded on the head; the newest cobi-cto (a User) `<!-- cobix -->` comment, never edited,
  carries one anchored line `Verdict: No blockers on <40-hex>` naming the head or one of the PR's commits the head
  only merged main into or only rebuilt the generated status files after (`Verdict: Blockers` or no verdict line holds it); no reviewer's latest review requests
  changes; no `hold` label; no funding figures for colleges. A PR under `kb/migrations/` merges the same way, COBIx having
  read its SQL (Sam, 2026-12-03, 12:59 PM PT; [the safety nets](#data-writes-the-safety-nets-sam-2026-12-01)). The
  sweep skips a draft; once a session marks a PR ready, its "Ready for COBIx review on <head SHA>" comment starts
  a sweep, so a PR COBIx cleared as a draft merges then (S770: #4134). The comment replaced a `pull_request_target`
  trigger, which GitHub restricts on public repositories by default (merge-delay audit, 2026-12-03). A PR editing `.github/workflows/*` merges only because `MERGE_BOT_TOKEN` holds the
  Workflows permission (Sam added it, 2026-12-03, 3:26 PM PT; sweeps before then failed on #4142). While main's last full JS tests run is
  anything but a success, only a `fixes-main` PR merges, and only after a full-mode `test` on its head: `test` and
  all six `lints (N)` shards green. It reads every comment and review page first. **It merges only with `MERGE_BOT_TOKEN`** (a
  person's or an App's token with contents and pull-requests write): a merge with the built-in token starts no
  workflow, and about thirty start on a push to main (`course-outcomes-load` on `.load` and `supabase-migrate` on
  `.apply` among them). Without the secret it posts what it would do and merges nothing. **An edited COBIx comment holds a
  cleared PR, and nothing on the PR says so:** ask for the same verdict as a new comment ([lessons](../ci_merge_lessons.md), S881).
- **A migration applies only from `main`** (Sam, 2026-12-01): `supabase-migrate.yml` runs on a push to `main` that
  changes `kb/migrations/.apply`, after the PR merges; a push to a `claude/**` branch applies nothing.
- **A red main is a stop.** `cor-wave-intake.yml`'s dry run (which opens a wave's load PR) refuses unless main's last
  full JS tests run succeeded, and the merge holds every PR but a `fixes-main` one that passed in full.

**Not done: the merge queue.** It needs a ruleset with required checks, and that ruleset gates every ref update: on
2026-08-30 it rejected all of the nightly's pushes (GH013, above), and fifteen workflows push to main today. The
in-session answer of 2026-12-01: *"Fine, no queue yet."* `merge_group` is on the JS tests' triggers so the queue runs
them the day it is switched on, which needs a GitHub App credential on the ruleset's bypass list and the pushing
workflows moved to it. Until then two green PRs can land together and turn main red; the full set on main finds it,
and the stop above repairs it first.

**Measured (2026-12-01).** The full set on a receipt-only PR (#4030, run 46562176901): 22 min wall, the lints shards
9 to 15 min each. The fast set on the same diff selects 1 test (3 s locally) plus `check_generated.sh` (80 s locally),
so about 4 to 5 min in CI with the checkout and `npm install`. A code PR that touches `.github/` runs the full set.

## Every tracker PR (Sam, 2026-11-30)

**Superseded in part (Sam, 2026-12-01, 5:17 AM PT):** of "COBIx's three" below, only funding figures for colleges
still wait for Sam; see [the safety nets](#data-writes-the-safety-nets-sam-2026-12-01). **And (Sam, 2026-12-03):** the
exact-head reading and "wait for a new comment" give way to the carry-over and the as-is merge in
[Ending the review/merge loop](#ending-the-reviewmerge-loop-sam-2026-12-03).

Sam's rule of 1:55 PM PT on 2026-11-30, as COBIx relayed it on #4014 and #4011 the same day: *"Merge path: under
Sam's 1:55 PM PT rule, every tracker PR merges on green tests plus a cobi-cto "No blockers" comment naming its
current head, once that rule is recorded on main."* Sam confirmed it in session, the afternoon of 2026-11-30: *"yes, that was my
ruling"* ([`sam_rulings`](sam_rulings.md), `r-every-tracker-pr-merges-on-cobix-check-sam-2026-11-30`). Asked which
acts still wait for him, he answered in session the same afternoon: *"COBIx's three"*.

**What it covers.** Every PR in `CPL-Initiative/cpl-project-tracker`, whatever files it changes. It widens the signed-in
Commons rule below from signed-in Commons pages to every tracker PR, and it supersedes that rule in scope for the merge
itself; the Commons section stays as the record of the morning's rule and its file lists. The COR-wave rule now governs
only how a wave loads (its section is below).

**The rule.** A tracker PR may merge once both hold:

1. `test` has succeeded on the current head, and
2. a comment from the GitHub login `cobi-cto` contains the marker `<!-- cobix -->`, says "No blockers", and names the
   current head SHA (the full SHA or its short form).

**Two parts that ride with every merge.** A PR that carries a data load still commits its receipt with a one-line undo.
The morning brief lists every merge.

**Comment hygiene, the same as the signed-in Commons rule.** A comment on an older SHA does not count. A comment that
lists blockers does not count. Never merge on silence. A comment from any other login is not the check, Sam's
`## COBIx` relays included. After a new push, wait for a new comment that names the new head. *Superseded 2026-12-03
(`r-generated-status-on-main-and-carryover-sam-2026-12-03`, `r-merge-cleared-prs-as-is-sam-2026-12-03`): the verdict
carries over a head that only merged main or rebuilt generated status files, a cleared PR merges as it stands, and
nothing is pushed to it; [Ending the review/merge loop](#ending-the-reviewmerge-loop-sam-2026-12-03) governs.*

**What it does not change.** Squash, merge on `clean` or `unstable` (`behind` too since 2026-12-03), the merge-read guard (a `gh api` read of the
thread in the last 3 minutes, then one `gh api -X PUT .../pulls/N/merge`), and "never force-push `main`" are unchanged.

**Only three acts still wait for Sam ("COBIx's three").** Once `test` is green and COBIx's check names the current
head, only these still wait for Sam's go:

1. a migration apply (a committed `kb/migrations/.apply`, which `supabase-migrate.yml` applies on merge);
2. a delete of college- or person-entered data;
3. funding figures published to colleges.

**Everything else merges on the green `test` and COBIx's check:** data loads (the receipt with its one-line undo, listed
in the morning brief), live `kb_curation` and `cpl_memory` writes, and a public page's first go-live.

**This rule's own PR.** Sam merges this rule's PR himself (in session, the afternoon of 2026-11-30: *"i will merge
4024"*).

**Tracker PRs only.** The rule covers PRs in this repo. The public KB repo (`CPL-Initiative/cpl-knowledge-base`) is
outside it, and a public KB merge stays a hold.

## Signed-in Commons pages (Sam, 2026-11-30)

*Superseded in scope for the merge itself by the every-tracker-PR rule above (Sam, 2026-11-30, 1:55 PM PT). This
section stays as the record of the morning's rule; its file lists still say which pages are public.*

Sam, 2026-11-30, 8:12 AM PT, in session, approving the three items of the day's note: *"do all 3"*. This is the
merge rule of the three ([`sam_rulings`](sam_rulings.md), `r-internal-commons-merge-on-cobix-check-sam-2026-11-30`).

Changes that touch only signed-in (internal) Commons pages may merge on a green `test` plus COBIx's check. Sam looks
at them live afterward, and any of them can be reverted. Public pages, the Worker, auth, RLS, migrations, secrets, and
data deletes still wait for Sam.

It amends the auto-merge authorization (2026-05-30) and the ask-test hold list in `CLAUDE.md`; it replaces neither.
The `test` check on the current head, merge on `clean` or `unstable`, squash, the merge-read guard (a `gh api` read of
the thread in the last 3 minutes, then one `gh api -X PUT .../pulls/N/merge`), and "never force-push `main`" are
unchanged. What changes is which PRs still wait for Sam's click. The hold list's exception, in full: a public KB
merge stays a hold; *a change that touches only signed-in Commons pages is not this hold: it may merge on a green
`test` plus COBIx's check — a `cobi-cto` comment containing `<!-- cobix -->`, the phrase "No blockers", and the
current head SHA — and Sam looks at it live afterward, with revert available.*

### What "COBIx's check" is

A comment on the PR from the GitHub login **`cobi-cto`** whose body:

1. contains the marker `<!-- cobix -->`,
2. contains the exact phrase **`No blockers`**, and
3. names the PR's **current head SHA**.

A comment on an older SHA does not count. A comment that lists blockers does not count, even if it also says no
blockers on a subset. After a new push, wait for a new comment that names the new head (superseded 2026-12-03 by the
carry-over in [Ending the review/merge loop](#ending-the-reviewmerge-loop-sam-2026-12-03)). If COBIx has not commented,
nudge with a comment as the loop already allows; never merge on silence. A comment from any other login, Sam's
`## COBIx` relays included, is not this check ([`cobix_pr_loop`](cobix_pr_loop.md)). The comment is still a finding,
never an approval: "No blockers" on the current head plus a green `test` is the check the rule asks for, and Sam
looks afterward. `git revert` of the squash, or its Rule 10 receipt, has to be available.

How to check, in the same step as the merge-read guard: read the PR's issue comments with
`gh api repos/CPL-Initiative/cpl-project-tracker/issues/N/comments --paginate`; confirm one comment has
`user.login == "cobi-cto"`, a body containing `<!-- cobix -->` and `No blockers`, and the current head SHA in that
body (the full SHA or its short form); then merge with `gh api -X PUT .../pulls/N/merge` (`merge_method=squash`).

### Internal or public: classify by the files changed

Classify the PR by the files it changes, not by the tab you had in mind. **Anything unclear counts as public** and
waits for Sam.

**Internal** only if every changed file is in this set, plus tests and fixtures that cover only these files:

- `commons.js`, `commons_front.js`, `commons_subjects.js`, `commons_page.js`, `commons_list.js`, `commons_look.js`,
  `commons_data.js`, `commons_data_cards.js`, `commons_data_integrations.js`, `commons_data_sharing.js`,
  `commons_eta_clock.js`, `commons_curation_eta.js`, `commons_gather.js`, `commons_handover.js`, `commons_ase.js`,
  `commons_program_records.js`, `commons_progress.js`
- `csr_local_subjects.js` (the Local subjects list, signed-in)
- `kb/reference/cobi_area_bots.json` (the Priority List's area-bot config; signed-in only)
- `.github/pages_allowlist.txt` only when the added or removed line is a Commons-only signed-in asset
- `tests/commons_*.test.js`, `tests/csr_local_subjects*.js` / `tests/csr_local_subjects*.test.js`, and a11y targets in
  `a11y.config.js` only when the edit is to a signed-in Commons route

Signed-in Commons routes include `#commons`, `#commons/jobs…`, `#commons/subjects…`, `#commons/card/…`,
`#commons/course/…`, `#commons/ase/…`, and the College Data Collection / hand-over hashes those files draw
(`#collect/…` views rendered by `commons_*.js`).

**Public** (always waits for Sam) if the PR touches any of: `fact-sheet/**`; `library/**`; `sierra/**` (the public
CPL assistant); `funding-model/**`; `veteran-sprint-map/**`; `kb-portal/**`; `privacy.html`;
`prototype/common_subj_explainer.html`, `prototype/skyview.html`, `prototype/funding_video/**`; the signed-out
Implementation Funding "Public page view" and the public Credential Catalog views; `index.html` or
`CPL_Dashboard.html` unless the diff provably changes only a signed-in Commons hash route and no signed-out markup;
`cloudflare-worker-proxy.js` or any Worker config; auth or session code, Supabase RLS, login or invite flows;
`kb/migrations/**` or any other migration; secrets, tokens, workflow permissions, or a credential; anything that
deletes data; a public KB merge (`CPL-Initiative/cpl-knowledge-base`), or funding figures published to colleges.

A PR that mixes an internal Commons file with any public or unclear file is public. Generated `kb/status/**` updates
riding along with a Commons UI change do not on their own make the PR public; a status rebuild that also changes a
public page's data does.

## COR collection wave PRs (Sam, 2026-11-30)

Sam, 2026-11-30, in the afternoon note (Part 1, Build 0): *wave merge rule set 12:02 PM PT*. It now governs only how
a COR wave loads ([`sam_rulings`](sam_rulings.md), `r-cor-wave-merge-on-cobix-check-sam-2026-11-30`); the merge follows
the every-tracker-PR rule above. It
sits beside the signed-in Commons rule above and borrows its comment hygiene.

**When it starts.** No wave loads or merges until this rule's PR is on `main`. Sam merges the rule
PR himself; it is not a wave PR, and the signed-in Commons rule does not cover it.

**What it covers.** This rule covers only COR collection wave PRs: the PRs that bring one wave of course outline
(COR) reads from the drop repo into the tracker and load them into `course_outcomes`. The COR-wave rule now governs
only how a wave loads: load on the PR branch, commit the receipt with its one-line undo, and give the wave one line in
the morning brief. Other data PRs, Los Rios and eLumen included, merge under the every-tracker-PR rule above.

**The rule.**

1. Sam no longer approves COR collection wave PRs, and he no longer runs the load himself.
2. A COR collection wave PR may load and merge once all of these hold: the intake check, the tests and the size guard
   are green on the current head, and `cobi-cto` has posted a comment starting with `<!-- cobix -->` that says
   "No blockers" and names the current head SHA.
3. In that comment COBIx checks the counts, the flags, and samples against the live pages.
4. Then the session runs the load on the PR branch, commits the receipt with its one-line undo, and merges (squash,
   after the merge-read guard, as for any PR).
5. Each wave gets a one-line summary in the morning brief. Sam can undo any wave from its receipt's undo line.

*Step 4 is superseded (Sam, 2026-12-03, 5:30 AM PT, `r-merge-cleared-prs-as-is-sam-2026-12-03`): "Data loads get one
test. A load PR's script and .load step are reviewed once; the load runs after merge." A wave merges on its clear and
loads from `main`; its receipt lands then. [Ending the review/merge loop](#ending-the-reviewmerge-loop-sam-2026-12-03)
governs.*

**Comment hygiene, the same as the signed-in Commons rule.** A comment on an older SHA does not count. A comment that
lists blockers does not count. Never merge on silence. A comment from any other login is not the check.

The `test` check on the current head, merge on `clean` or `unstable`, the merge-read guard, and "never force-push
`main`" are unchanged.

## Moved from CLAUDE.md (S759, 2026-12-01)

Verbatim, the Branch policy merge bullets as they stood before Sam's 5:17 AM PT ruling of 2026-12-01 shortened them
in `CLAUDE.md`. "COBIx's three" below is superseded by [the safety nets](#data-writes-the-safety-nets-sam-2026-12-01):
only funding figures for colleges wait for Sam. The exact-head reading, the COR wave's load on the PR branch, and
`behind` as a gate are superseded by [Sam's 2026-12-03 rulings](#ending-the-reviewmerge-loop-sam-2026-12-03).

- **Auto-merge authorization (Sam, trust-expanded 2026-05-30).** Claude sessions
  merge **every** PR they open, as soon as the gates below are met. **Sam's
  review is not a gate** — do not wait for him to review, and do not wait for an
  explicit "merge" go-ahead. There is no carve-out for architecturally
  significant PRs: the real safety mechanisms live inside the workstream
  (dry-runs, in-script apply gates, `workflow_dispatch`), not at the merge button.
  - **Every tracker PR (Sam, 2026-11-30, 1:55 PM PT, relayed by COBIx on #4011 and #4014; confirmed in session).**
    Any PR in this repo may merge once `test` has succeeded on the current head and a `cobi-cto` comment containing
    `<!-- cobix -->` says "No blockers" and names the current head SHA. An older SHA, a comment listing blockers, or
    another login is not the check; never merge on silence. A data load still commits its receipt with a one-line
    undo, and the morning brief lists every merge. Only three acts still wait for Sam (his words, "COBIx's three"):
    a migration apply (a committed `kb/migrations/.apply`), a delete of college- or person-entered data, and funding
    figures published to colleges. Everything else merges on the green `test` and COBIx's check: data loads, live
    `kb_curation` and `cpl_memory` writes, and a public page's first go-live. Tracker PRs only;
    the public KB repo is outside it. It supersedes
    the signed-in Commons rule (8:12 AM PT) in scope for the merge. Full rule:
    [`branch_policy`](docs/reference/branch_policy.md#every-tracker-pr-sam-2026-11-30).
  - **COR collection wave PRs (Sam, 2026-11-30, wave merge rule set 12:02 PM PT).** Once the intake check, `test` and
    the size guard are green and a `cobi-cto` comment with `<!-- cobix -->`, "No blockers" and the current head SHA is
    on the PR: load on the PR branch, commit the receipt with its one-line undo, merge, and give each wave one line in
    the morning brief. The COR-wave rule now governs only how a wave loads; the merge follows the every-tracker-PR rule.
    No wave loads or merges until this rule's PR is on `main`. Full rule:
    [`branch_policy`](docs/reference/branch_policy.md#cor-collection-wave-prs-sam-2026-11-30).
  - **Fast set, COBIx carry-over, red-main stop, the COBIx merge (in session, 2026-12-01):** [`branch_policy`](docs/reference/branch_policy.md#fast-set-full-set-and-the-cobix-merge-in-session-2026-12-01).
  - **The `test` check must have succeeded on the current head before you
    merge (Sam's E ruling, amended to doctrine-level 2026-08-30).** GitHub
    cannot make it a required check without rejecting the cron's direct
    pushes (measured; `branch_policy`), so the requirement is doctrine: poll
    `get_check_runs` on the head until `test` (from `js-tests.yml`) reports
    success — a docs-only diff finishes in ~2.5 min, a code diff ~11 — and
    never merge past a pending or failing `test`. A failing `test` on your
    PR is yours to fix. Waiting for it is the one sanctioned merge wait.
  - **Beyond `test`, merge on `clean` or `unstable`.** `unstable` from any
    other non-required check still merges — do not wait for it to flip to
    `clean`. Only `blocked`, `dirty` (conflict) or `behind` gate beyond that.
  - **Method: squash and merge** (`mcp__github__merge_pull_request`,
    `merge_method: "squash"`).
  - **Branches auto-delete on merge.** Never run `git push origin --delete` from
    a session — the token 403s; GitHub handles it.
  - **Never force-push `main`** (Rule 5 — Pages serves from it).
  - The session-end handoff still notes any architecturally-significant PR that
    landed, even though no pre-merge pause happened.
