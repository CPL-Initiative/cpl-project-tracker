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
passed at 19:48Z.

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

1. **Subjects** (common-subjects-reference NEXT): `daily-dashboard` run 48855776356 passed after the re-key, and all
   54 Commercial Music M-IDs read MUSC (the modal helper omits a one-code discipline, so
   `tests/ccr_rules_g_m_test.py:445-446` stays as written). Next: (2) a second MUSC apply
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

## Night run (S796n), 2026-12-12

The 06:12Z firing (10:12 PM PT, Dec 11), the night's first. No session was live: #4623 last moved at 03:01Z and #4592
at 01:34Z, and no run was in flight but `main`'s own. No S796 session had started, so SkyBittern's number is untouched.
`daily-dashboard.yml` already had three good runs this UTC day (the newest 48938892132), so none was dispatched.

Mode: single (2 PRs to land; 72 colleges in the outline queue's gap state, every offer a reread, with 0 trials and 0
index runs on offer; 147 hunt rows with a recheck date of Dec 12 or earlier; programs due for a read or reread not
counted, no counter was found; one session because `main` was red and no lane had 25 programs counted).

**`main` was red from 01:13Z to this firing (three JS test runs: 48911387449, 48920914931, 48938917751).** The merge
workflow left #4623 and #4592 alone from 03:09Z for that reason. The failure was
`tests/commons_acted_durable.test.js` (A4). The CER procedures run of 01:02Z (48908643089) put a held title that
holds its own parentheses, "COMM C1000: Public Speaking - Credit by Exam (ACE CR)", first in
`kb/exhibits_review.json`; the test's fetch mock cut the `course_id=in.(...)` list at the first closing parenthesis.
**#4624** (`fixes-main`, low-risk, test-only) reads the list to the parenthesis that closes it, in the four Commons
tests that share the line. Before: 10/11; after: 11/11, 8/8, 27/27, 23/23, run locally.

**Read back live (Supabase, 06:20Z and 06:21Z):**
- Calbright's apply (#4588, migrate run 48910323792): 11 rows, 11 with outcomes, 11 in hours, 50 outcomes, the
  11/11/50 the migration expects.
- Chaffey College: 875 `slo` and 883 `objective` rows, the receipt's 1,758. `course_outcomes` holds 131,336.
- COR waves w2a and w2b: 10,808 of 10,808 rows live, one college per receipt id range (American River 1,543,
  Sacramento City 1,104, Cosumnes River 900, Folsom Lake 620, San Bernardino Valley 827, Southwestern 819, El Camino
  1,282, Grossmont 1,457, Santa Rosa Junior 2,256).

**#4625: the nine COR wave receipts reach `main`.** They sat on `cor-wave-receipts/w2a-48716583029` and
`cor-wave-receipts/w2b-48720928723` with no pull request since Dec 11. #4625 carries them from a `claude/` branch,
each the runner's file plus `live_select` and `undo`. Receipts only; no row is written. The skipped rows do carry
reasons (the `why` field): El Camino 137 (65 pages 404, 1 HTTP 0, 61 with objectives and no SLO, 10 with neither),
Grossmont 15 (13 with objectives and no SLO, 2 HTTP 0).

**Course outlines (step 11): no run started.** `next_slo_colleges.py --next` again offers City College of San
Francisco the four-part reread on `index_44696736058`, the read COBIx's Blockers on #4365 closed (it repeats the Nov
23 read). The queue holds no trial and no index run; every other offer is a reread of the same kind. The fix (a
reread that asks only for courses with no SLOs on file) is `hunt-courses-reread-repeats-loaded-read` and sits behind
the Dec 10 reader hold.

**#4592's failed `test` (01:47Z)** was `tests/commons_clarity_units.test.js`; it passes 18/18 on the PR's head merged
with today's `main`, run locally. It needs a fresh run on today's `main`.

**Not run:** the page finder and title-and-award lookup, rereads by district, a preparation run, steps 6 to 10
(`hunt-collect-s794n-0912z-collection-steps-not-run`, updated, recheck Dec 13). `kb/status/program-requirements.json`
was not stamped.

### Hunt rows

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-el-camino-grossmont-pages-not-read-s796n` (new) | 68 outline pages not read in w2b: El Camino 65 at 404 and 1 at HTTP 0, Grossmont 2 at HTTP 0 | The CPL queue (nightly) | Dec 13 |
| `hunt-courses-cor-wave-w2-receipts-no-pr` | leaves when #4625 merges; owner moved from COBIx to the queue | The CPL queue (nightly) | Dec 13 |
| `hunt-courses-chaffey-full-read-load-owed` | leaves when #4592 merges | The CPL queue (nightly) | Dec 13 |
| the four City College of San Francisco outline rows | reread not started, same reason | Sky (Courses), the CPL queue | Dec 13 |
| `hunt-collect-rechecks-due-dec-9-not-run` | 147 rows due at the start; nine rechecked | The CPL queue (nightly) | Dec 13 |

Memory, for the next checkpoint's migration: `p-test-mock-id-list-parenthesis-s796n`: "A test's REST mock that reads
`course_id=in.(...)` with `[^)]*` breaks when a title holds its own parentheses; live data put one first on
2026-12-12 and turned main red for five hours (#4624)." `m-collection-s796n-1`: "S796n night, 06:12Z firing of Dec
12: main fixed (#4624); Calbright's apply read back 11/11/50; COR waves w2a and w2b read back 10,808 of 10,808 and
their nine receipts opened as #4625; no outline run (every offer a reread that repeats a loaded read)."

**At the close (06:40Z).** #4624 merged at 06:34Z on a green `test`; `main`'s own JS test run on it had not finished.
#4623 (low-risk, `clean`, green) and #4625 (low-risk, ready, green on `73098a7d`) wait only for that run; the merge
workflow lands them. #4592 needs `main` merged into its branch once for a fresh `test`: the permission check refused
that step for this firing (Update branch on the pull request), so it was not done and not routed around. Sam, or a
later firing with the standing rule of #4595, presses Update branch on #4592.

Mode: single (2 PRs to land, 72 outline colleges offered rereads only, 147 hunt rows due; programs due not counted).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads;
06:12-06:40 UTC. Collected: 0/0 rows; outline rows 0 (10,808 COR rows and 1,758 Chaffey rows read back live, loaded on
Dec 11). Substantive PRs merged: 1 (#4624). Waiting on COBIx: none (#4623, #4592, #4625 and this section's PR are
low-risk). Hunt rows added: 1, and 9 updated.

Let go: no PR subscription, check-in or artifact watch was taken. The queue lock is released at the end.
