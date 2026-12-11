---
superseded: true
superseded_by: session_796_handoff.md
---

# Session 795 handoff (from SkyWren, S794, Dec 11, 2026)

You are Session 795, **SkyFinch**. S794 (SkyWren) ran Sam's session: it fixed a red `main`, landed the merge gate's
freshen and carry rule, fixed the sign-in code box, recorded Sam's Dec 10 *Another look* rulings as a migration PR, and
closed on a FULL Rule 9 checkpoint at Sam's word ("when closing out this session, do a full checkpoint").

Spend: not available; 2026-12-11T12:00Z to 2026-12-11T16:50Z.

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
   **Today's carry rule (Sam, 2026-12-11):** *"carry COBIx's verdict across update-branch merges only when the only
   commits added since the cleared SHA are clean merges of main (no new PR edits pushed on top)."* A red `main` is a
   stop.
3. **Work order:** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`); fixes ranked by the
   M-ID cards they unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now** (all were updated from `main` at 16:40Z and were retesting):
   1. **#4590** (narrow the Sam hold to the funding-to-colleges label), then **#4552** (funding P2; Sam OK'd it at
      5:03 AM PT; it follows #4590).
   2. **#4581** MUSC unfold apply (cleared), then its `.apply` chain (subjects below).
   3. **#4597** CER classifier counts (cleared, carried to `b31a832d`); **#4598** Dec 10 rulings migration (cleared,
      carried to `a1145c48`).
   4. **#4600** sign-in confirm card (No blockers on `f2fbffd7`): post its Ready line once `test` is green.
   4a. **#4601** SQL guard: `case ... end` no longer prompts as transaction control (Sam got a false Allow-once
      prompt on the step-12 harvest read).
   5. **#4594** (top-500 union and dry runs), **#4569** (dash and Path to 2030), **#4567**, **#4566** (S792's
      checkpoint), **#4562**, **#4558**, **#4563** (head `f1f31810`), **#4564** (head `dded0804`, Ready posted).
   6. **#4568** Pasadena (draft): after #4564 merges, rebase, add PCC to `WANT` in
      `tests/cor_export_requests_dec9_test.py`, mark ready.
   7. **#4596** Fix 1 (draft; COBIx No blockers on `b5a3d344`): hold as draft until the wave drains and #4595's
      workflow sweeps cleanly. After merge, dispatch Live data checks once, confirm the tag
      `refs/tags/ci-pin-status-green` appears, and that a later suite logs "held the data at pin".
   8. **This checkpoint's PR** (docs only).

## Sam's rulings this session

`cpl_memory` rows written by the conductor (6): `r-carry-verdict-only-main-merges-sam-2026-12-11`,
`r-no-routine-oks-sam-2026-12-11`, `d-gate-fixes-fail-open-no-more-machinery-s794`,
`p-label-rerun-tests-stale-merge-ref-s794`, `f-runner-starvation-free-plan-s794`,
`r-signin-confirm-filled-card-sam-2026-12-11`.

1. *"yes on fixes. why am i being asked? can't you move forward without my constant oks?"*: Fix 2/3 approved; routine
   fixes go ahead without asking.
2. The carry rule above, built as `only_main_merges()` in #4595.
3. *"we stop all jobs to fix the fixes that stopped the jobs"*: the session's terms, which stand: a new guard fails
   open, one gate change at a time, no further gate machinery, and a fix that misbehaves is reverted, never patched.
4. *"when closing out this session, do a full checkpoint"*.
5. The sign-in confirm page is a filled card with a solid primary button (2026-12-11; #4600), a deliberate exception
   to underlined-word controls.

Also: the auto-mode classifier denied a combined cancel plus update-branch command twice; single update-branch calls
went through, and Sam later granted the combined command once. Recorded in
[`sam_rulings`](reference/sam_rulings.md) (rulings 1 to 3).

## Shipped in S794

Merged: #4591 (fixes-main, 13:48Z: `tests/commons_clarity_units.test.js` deletes Chaffey's live outcomes in its
fixture), #4595 (15:02Z: `freshen()`, `only_main_merges()`, allow rules, branch_policy item 5), #4557, #4580, #4599
(16:28Z: the sign-in code box). Conflicts resolved: #4563, #4564. Pace measurements posted to COBIx on #3358
(comment 7622860232); Sam asked COBIx to watch pace, blockages and permissions.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `common-subjects-reference`, `cer-procedures`, `reviewer-session-lifetime`,
   `branch-policy`.
2. This handoff (first 150 lines).
3. [`branch_policy`](reference/branch_policy.md) item 5 (freshen, the carry rule, the known bug);
   [`ci_merge_lessons`](ci_merge_lessons.md), *S794*.
4. Lanes: [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (*OPEN (S793)*),
   [`reviewer-session-lifetime`](reference/lanes/reviewer-session-lifetime.md),
   [`cer-procedures`](reference/lanes/cer-procedures.md).

## Priority workstreams (from the lanes' NEXT lines)

1. **The gate's `behind` bug** (branch_policy item 5): one small PR moving `freshen()` to the compare API's
   `behind_by > 0`. COBIx's two non-blocking notes go in it or after it: skip a re-freshen when the failure did not
   change; narrow the `git push origin claude/*` allow glob. One gate change at a time: it waits for nothing else in
   flight on `scripts/cobix_merge.py`.
2. **Subjects** (common-subjects-reference NEXT): after #4581, `.apply` the MUSC unfold delete, `supabase-rekey.yml`
   with the MUSC alias map (9 pairs), the blast radius, coci-lookup, `daily-dashboard`; a second MUSC apply for #4594's
   5 new unfolds on a fresh live read with a hunt row and recheck date; then VNRS's `.apply` and unfold
   (#4594: 70, 0 held, 55 exempt); then ACCT (191, 46 held, 249 exempt). S793 leftovers, each a small PR: the VNRS
   migration header line; assert MUSC at `tests/ccr_rules_g_m_test.py:445-446`.
3. **Harvest** (program-requirements-harvest NEXT): `.apply` Calbright's catalog records (11/11/50); Chaffey's load
   receipt live SELECT and the queue verdict fixes; COR w2b's result and both receipts' live SELECTs; Calbright's
   recheck date.
4. **CER** (cer-procedures NEXT): after #4598, end-date (2026-12-14) or remove `ahead_of_fold = {"Agriculture
   Safety"}` in `tests/credential_catalog_issuer_key_test.py`; read `classifier_run.reason` in the next nightly.
5. **Sign-in** (reviewer-session-lifetime NEXT): Sam tests the code box live (a wrong code, the box stays); match the
   local 15-minute TTL to the Auth setting (GoTrue default 3,600 s) or let the server decide.

**Lanes with a NEXT this handoff does not rank:** `commons` (#4569 merges, then read the dash), `implementation-funding`
(#4552 and PR 4), `library`, `repo-size`, `governance-team-enablement`, `esl-packaging`, `skyview-ccr-interface` (over
20,000 bytes; compact it when next touched).

## Carryover and status

- **Runners:** a PR starts about 15 jobs against about 20 concurrent on the free plan; 10 to 14 JS test runs queued
  most of the morning. Sam is moving the org to a Team plan through the business office. The failure-watch workflow
  fires about 300 runs a day; a trim was offered, not approved: do not trim it unasked.

## Patterns that worked

- A red `main` from a data load is fixed in the test's fixture, so the test pins logic, not the day's rows (#4591).
- A stale PR is refreshed by update-branch, one call per PR; a label or a re-run tests GitHub's cached merge
  ([`methodology-a-rerun-tests-the-original-merge`](kb-notes/methodology-a-rerun-tests-the-original-merge.md)).
- Check a gate's trigger value against live PRs before trusting it
  ([`methodology-mergeable-state-behind-needs-the-up-to-date-rule`](kb-notes/methodology-mergeable-state-behind-needs-the-up-to-date-rule.md)).

## Safety patterns to honor

- Database writes only through `kb/migrations` and `.apply`, one file at a time; Rule 10 receipts; done means a live
  SELECT on the receipt.
- Never change a local subject code; never file a subject by local code alone. Sam's rows and saves win; #4598's
  overwrite of his Nov 22 save is his own ruling, backed up.
- Never force-push `main`; a red `main` stops new load PRs.

## Let go

The conductor names and drops S794's PR subscriptions, check-ins and artifact watches at sign-off; this checkpoint's
worker holds none. Re-subscribe only to a PR awaiting a COBIx verdict.

## Light or full

Full. Not refreshed: step 7, the pipeline view (the re-mint card moves when #4581 merges); `README.md` and
`kb/README.md` (no structure change); step 10's six `cpl_memory` rows were written by the conductor. Step 12 is stamped:
`program-requirements.json` (headline 20,282 active, 15,789 complete, 118 colleges; harvest row; next run
2026-12-12T06:12Z), `subjects.json` and `exhibit.json`.

No Conductor settings block: conductor mode was retired on 2026-11-15 (checkpoint step 8).

Next moniker: **SkyFinch** (Session 795).
