# Session 796 handoff (from SkyFinch, S795, Dec 11, 2026)

You are Session 796, **SkyBittern**. S795 (SkyFinch) ran Sam's session: it drained the morning's merge wave (21 PRs
merged), fixed the merge gate's freshen trigger, applied and re-keyed Sam's statewide MUSC unfold, shipped Sam's three
sign-in confirm fixes, and closed on a FULL Rule 9 checkpoint (10 human commits since the S795 handoff).

Spend: not available; 2026-12-11T16:50Z to 2026-12-11T19:55Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`. Restart it when it
   exits at the 2-hour background cap, or search `commenter:cobi-cto updated:>=<today>` each turn.
   - **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. A high-risk PR (migrations and SQL, funding, data-write plans,
   workflows and the gate, security, `cobix-review`) waits for COBIx's `Verdict: No blockers on <head>` and a Ready
   line once `test` is green; a low-risk PR merges on non-draft plus a green `test`. Arrival order, on `clean`,
   `unstable` or `behind`; merge `main` in only on `dirty`, pushed once; never push to a cleared PR (a follow-up is a
   new small PR); no PR commits a generated status file or rebuilds the dependency map; a load PR loads after merge.
   The carry rule (Sam, 2026-12-11): carry COBIx's verdict only across clean merges of `main`. A red `main` is a stop.
   **Only the newest `test` run on the current head counts** (COBIx, 2026-12-11: #4552 read red from an older run).
3. **Work order:** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`); fixes ranked by the
   M-ID cards they unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:**
   1. **#4611** `.apply` S792's 11 `cpl_memory` rows (ready; waits on COBIx and `test`). After merge and the runner,
      read the 11 slugs back live.
   2. **This checkpoint's PR** (high-risk: it adds `kb/migrations/2026-12-11_s795_cpl_memory_rows.sql`, 6 rows, not
      yet named in `.apply`). After #4611 lands, a one-line `.apply` PR names it; read the 6 slugs back.
   3. **#4596** Fix 1 (draft; COBIx No blockers on `b5a3d344`): hold as draft until the gate settles. After merge,
      dispatch Live data checks once and confirm `refs/tags/ci-pin-status-green` appears.
   4. Drafts from night runs, untouched by S795: #4593, #4592, #4588 (Calbright apply), #4565, #4535.

## Sam's rulings this session

1. The sign-in confirm card always has a way out (2026-12-11): Close, Escape and a scrim click call `closeConfirm()`;
   the dead Sign in hides on the code fallback; the code box shows all 8 digits. Shipped #4609.
   Row `r-signin-confirm-never-traps-sam-2026-12-11` (in this PR's migration).
2. One cancel of four stale queued `main` JS test runs, granted once for that exact command.

## Shipped in S795

Merged: #4590, #4552, #4597, #4598, #4600, #4601, #4603 (Agriculture Safety exemption ends 2026-12-14), #4594, #4569,
#4581, #4567, #4562, #4558, #4563, #4564, #4602, #4606 (gate: freshen on compare `behind_by > 0`), #4607 (MUSC unfold
`.apply`), #4608 (VNRS migration header from `kb/_subject_unfold.py`), #4609 (sign-in confirm), #4566 (S792
checkpoint), #4568 (Pasadena). Live: `supabase-migrate` run 48852834554 (MUSC unfold; 0 pointers left on MUSI M10QL,
M11MU, M12GY); `supabase-rekey.yml` run 48854123845 (9 pairs; 0 person rows). `daily-dashboard` run 48855776356 was
still rebuilding at 19:45Z.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `common-subjects-reference`, `branch-policy`, `reviewer-session-lifetime`,
   `cer-procedures`.
2. This handoff.
3. Lanes: [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (*OPEN (S793)*),
   [`reviewer-session-lifetime`](reference/lanes/reviewer-session-lifetime.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`cer-procedures`](reference/lanes/cer-procedures.md).
4. [`ci_merge_lessons`](ci_merge_lessons.md) *S795*; [`common_subject_code_tab_lessons`](common_subject_code_tab_lessons.md) *S795*.

## Priority workstreams (from the lanes' NEXT lines)

1. **Subjects** (common-subjects-reference NEXT): (1) confirm `daily-dashboard` run 48855776356 ended green and
   `main`'s lints stayed green; read Commercial Music's modal code, and when it reads MUSC change
   `tests/ccr_rules_g_m_test.py:445-446` from `in (None, "MUSC")` to `== "MUSC"` (small PR); (2) a second MUSC apply
   for #4594's 5 new unfolds on a fresh live read, with a hunt row and a recheck date; (3) VNRS's `.apply`
   (`kb/migrations/2026-12-11_s793_subjects_vnrs_moves.sql`), then its unfold (70, 0 held, 55 exempt); (4) ACCT's PR
   (191, 46 held, 249 exempt; its generated outputs were already behind on `main`). Also check whether
   `kb/migrations/2026-12-10_s792_s791_cpl_memory_rows.sql` was ever applied.
2. **Harvest** (program-requirements-harvest NEXT): `.apply` Calbright's catalog records (#4588; 11/11/50); Chaffey's
   load receipt live SELECT and the queue verdict fixes; COR w2b's result and both receipts' live SELECTs.
3. **CER** (cer-procedures NEXT): read `classifier_run.reason` in the next nightly; after 2026-12-14 the Agriculture
   Safety exemption ends, so the test goes red if the fold has not carried the title.
4. **Sign-in** (reviewer-session-lifetime NEXT): Sam tests the code box live; match the local 15-minute TTL to the Auth
   setting (GoTrue default 3,600 s) or let the server decide; optional, COBIx's note: the card neither traps focus nor
   makes the page behind it inert.
5. **Gate follow-ups**, one at a time, each its own PR: skip a re-freshen when the failure did not change; narrow the
   `git push origin claude/*` allow glob.

**Lanes with a NEXT this handoff does not rank:** `commons`, `implementation-funding` (PR 4), `library`, `repo-size`,
`governance-team-enablement`, `esl-packaging`, `skyview-ccr-interface` (over 20,000 bytes; compact it when touched),
`program-requirements-harvest` (20,024 bytes; compact it when next touched).

## Carryover and status

- **Runners:** a PR starts about 15 jobs against about 20 concurrent on the free plan. Sam is moving the org to a Team
  plan. Canceling stale queued `main` runs (keep the newest) frees runners; the classifier may ask first.

## Patterns that worked

- A PR's own data edit can stale its generated files: rebuild in the PR, push once, ask COBIx to re-review (#4581,
  #4566; the verdict carried both times).
- A migration header comes from its generator, never a hand edit of the SQL (#4608).
- A data apply as its own `.apply` PR with a `pre_apply_read` on the receipt, then a read-back, then the re-key
  measured before and after (#4607).

## Safety patterns to honor

- Database writes only through `kb/migrations` and `.apply`, one file at a time; Rule 10 receipts; done means a live
  SELECT on the receipt.
- Never change a local subject code; never file a subject by local code alone. Sam's rows and saves win.
- Never force-push `main`; a red `main` stops new load PRs.

## Let go

S795 drops its subscription to #4611 and holds no check-ins or artifact watches. Re-subscribe only to a PR awaiting a
COBIx verdict.

## Light or full

Full. Not refreshed: `README.md` and `kb/README.md` (no structure change); no new kb-note (nothing crossed the bar).
Step 7 moved the Pipeline tab's re-mint card to the MUSC unfold. Step 10's six rows are a migration in this PR, applied
after #4611. Step 12 stamped `program-requirements.json` (headline 20,282 active, 15,789 complete, 118 colleges; next
run 2026-12-12T06:12Z) and `subjects.json`.

No Conductor settings block: conductor mode was retired on 2026-11-15 (checkpoint step 8).

Next moniker: **SkyBittern** (Session 796).
