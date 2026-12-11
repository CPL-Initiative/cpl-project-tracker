# Session 794 handoff (from SkyLark, S793, Dec 11, 2026)

You are Session 794, **SkyWren**. S793 (SkyLark) ran Sam's session as a conductor and ended on a FULL Rule 9
checkpoint at the WARN threshold. It also wrote the two pieces S792's emergency checkpoint skipped: the vault note
(step 11) and the `kb/status` session fields (step 12; the program-requirements headline and harvest rows wait on the
conductor's Supabase reads, below).

Spend: not available; 2026-12-11T02:01Z to 2026-12-11T05:40Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`. It stops at the
   2-hour background cap (S793 lost it that way): restart it when it exits, or search `commenter:cobi-cto` each turn.
   - **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#the-tiered-merge-gate-sam-2026-12-10)): a high-risk
   PR (migrations and SQL, funding, data-write plans, workflows and the gate, `cobix-review`) waits for COBIx's
   `Verdict: No blockers on <head>`; a low-risk PR merges on non-draft plus a green `test`. Arrival order, on `clean`,
   `unstable` or `behind`; merge `main` in only on `dirty`; never push to a cleared PR; no PR commits a generated
   status file. **A red `main` is a stop.**
3. **Work order:** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`), fixes ranked by
   the M-ID cards they unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge and apply order now:**
   1. **`main` is red** since `3cb91775`: `tests/exhibits_review_list.test.js` fails 2 checks comparing
      `kb/exhibits_review.json` to `kb/credential_title_moves.json`. A worker was fixing it on
      `claude/s793-fixes-main-exhibits-review` (label `fixes-main`); if no PR exists, take it over first.
   2. **COBIx cleared #4578 (MUSC `.apply`) on `b1713ca9` and #4579 (VNRS) on `3d8d47b5`, both "No blockers".** Each
      merges once `test` is green, and `test` waits on the red-main fix. Two non-blocking follow-ups, each a small
      new PR, never a push to the cleared PR:
      - the VNRS migration header (line 7) says a noncredit band is not written, but Crafton Hills VNUR/N files on
        the whole band because it has no common code: add one header line saying why;
      - verify MUSC with the migration's own read-back (`subject_decision` with `common_code='MUSC'`, expect 16 and
        md5 `d7d2e433f6f8f80fd2583b39e1896fab`), not the PR body's cohort-wide count.
   3. **`.apply` queue, one file at a time:** MUSC (#4578, 16 rows, cohort `subjects-s793@bot`); then Calbright
      (`kb/migrations/2026-12-11_s793_calbright_catalog_records.sql`, post-apply SELECT expects 11/11/50); then the
      MUSC unfold delete (from #4581); then VNRS (#4579).
   4. **COBIx cleared #4580 on `58c9771c` and #4581 on `51beb947`.** The conductor re-ran #4581's canceled JS tests
      run, 48720293774. COBIx's two non-blocking notes on #4581, each a follow-up PR:
      - `tests/ccr_rules_g_m_test.py:445-446`: the relaxed `in ("MUSI","MUSC")` check pins nothing; assert MUSC
        outright;
      - the `.apply` PR for the unfold delete states its order in the body: the delete applies, then
        `supabase-rekey.yml` with the MUSC alias map. It also needs #4578's MUSC moves applied before the P3 fresh
        read is repeated.
   5. **#4581**, the MUSC unfold apply (24 courses; alias map in `ALIAS_MAPS`; a 3-pointer delete). It loosened
      `tests/ccr_rules_g_m_test.py`'s real-data check, flagged for COBIx. After merge: `.apply` the delete,
      `supabase-rekey.yml` with 9 pairs, rebuild the blast radius and coci-lookup, then `daily-dashboard.yml`.
   6. **#4579** VNRS (25 decision rows, md5 `b76d5b8d196c584a226da3cbea803470`; dry run 80 unfold, 24 exempt, 21 held).
   7. **#4580** Calbright rollback comment fix (cleared); **#4582** Chaffey title fix (low-risk); **#4567** Outlines card states
      (COBIx cleared `f0991958`; head `8970917b`); **#4564** outcomes sidebar (head `98f9d83b`).
   8. **#4568** Pasadena (draft): after #4564 merges, rebase, add PCC to `WANT` in
      `tests/cor_export_requests_dec9_test.py`, mark ready. **#4569** Path to 2030 (draft) waits on Clarity's source.
   9. **#4566**, S792's checkpoint (the S793 handoff and 11 memory rows), still open with two red lints. It overlaps
      this checkpoint's lane, archive, INDEX and audit files: whichever merges second rebuilds the generated files
      (`kb/_build_docs_index.py`, `kb/_docs_audit.py`) and keeps both INDEX bullets.
   10. **This checkpoint's PR** (docs and status files only).

## Sam's rulings this session (rows drafted in `kb/receipts/cpl_memory_s793_rows_2026-12-11.sql`)

- **Chaffey outline reader (#4411), a Chaffey-only exception to the Dec 10 reader hold:** report 225 HTML, 1225 PDF
  fallback, plain GETs, an identifying UA, stop on any 403. Load SLOs and objectives; "(ACES-ILO: ...)" lines are
  institutional outcomes; skip and note the 6 Historical entries. Then correct the hunt row
  `outline_verdict|Chaffey College` and the "objectives only" queue verdict.
- **Statewide MUSC, VNRS and ACCT moves** per `APPROVED_MOVES.md`: every CLEAR row except Citrus MUS, plus only the 16
  named MIXED rows. Never file by local code alone; leave out the plain-"Music" MUSC colleges; one PR per subject in
  that order; unfold and await re-mint with the top-500, pinned-ready and C-ID/CCN exemptions; net out the Nov 28
  re-mint; check WEXP members against the WEXP holds; never change a local subject code; COBIx reviews each. This is
  Sam's direct confirmation of the unfold rule.
- **Path to 2030 chart** (Dec 10, 5:46 PM PT): rows by `activity_id` 3.1.1, 3.1.2, 3.1.3; targets are each row's 2030
  value (250K goal, 500K stretch); folded into the dash redesign PR.
- **Calbright 2026-27 catalog:** the noncredit IT Support Program pairs with Active 38573, not 46480; 41215 and 42862
  flagged as possibly COCI-only; Calbright stays on the Outlines list.

## Shipped in S793

Merged: #4570 (Chaffey reader), #4572 (MUSC decisions and unfold dry run, `3cb91775`), #4571 (Calbright catalog,
`66793f1e`), #4576 (fixes-main: 9 credential keys retired, CCSF briefing tier, `71f22a52`), #4561 (the Dec 10
fixes-main). Loads: COR w2a succeeded (run 48716583029); w2b dispatched (run 48720928723).

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `common-subjects-reference`, `program-requirements-harvest`, `course-outcomes`,
   `commons`.
2. This handoff (first 150 lines).
3. Lanes: [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (*OPEN (S793)*),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md) (*S793*),
   [`commons`](reference/lanes/commons.md) (the Path to 2030 ruling).

## Priority workstreams (from the lanes' NEXT lines)

1. **Green `main`**, then the `.apply` queue above (common-subjects-reference, program-requirements-harvest).
2. **Chaffey** (program-requirements-harvest NEXT): after #4582 merges, rerun the trial on a fresh `claude/**` branch,
   then the full read with `parts=1`, then `.load` `host=chaffey` (dry run first), the receipt and a live SELECT; then
   fix `chaffey` in `kb/course_outcomes/queue.json`, the hunt row and the queue verdict.
3. **COR waves:** read w2b's run and both receipts' live SELECTs.
4. **Calbright:** set a new recheck date on `hunt-courses-elumen-guest-calbright` (the Dec 9 recheck, run
   48709371888, found 5 departments and 0 courses).
5. **Subjects** (common-subjects-reference NEXT): MUSC, then VNRS, then **ACCT last**: it waits for VNRS to merge;
   check its 31 WEXP members against `kb/subject_title_hunt/20261207_common_picks_sam_rulings_wexp.csv`; COBIx owes
   the full 567-id top-500 list on #4572.
6. **The Commons dash redesign with Path to 2030** (commons NEXT): Clarity's source as a pushed branch, then one PR.

**Lanes with a NEXT this handoff does not rank** (each lane's NEXT line is the work): `implementation-funding`
(#4552 and PR 4), `library`, `repo-size`, `governance-team-enablement`, `cer-procedures`, `esl-packaging`,
`skyview-ccr-interface` (over 20,000 bytes; compact it when next touched).

## Step 12, still to stamp

The session fields of `kb/status/program-requirements.json` and `subjects.json` are written. Run the queries
`python3 scripts/queue_status.py --headline-sql` and `--harvest-sql` print through the Supabase MCP, read
`trig_01L8K64ZKYb5eALdT4HW6NAV`'s `next_run_at`, then `--stamp --next-run ... --headline ...` and `--harvest '<row>'`.

## Patterns that worked

- A five-course live trial before the full read: it caught Chaffey's title field, which the fixture hid
  ([`methodology-a-live-trial-catches-what-a-clean-fixture-hides`](kb-notes/methodology-a-live-trial-catches-what-a-clean-fixture-hides.md)).
- A receipt gate failing on an old branch point is staleness after a daily commit: merge `main` once.
- Follow `merge_into` to the root when counting folds (VNRS: 125, not 74).

## Safety patterns to honor

- Database writes only through `kb/migrations` and `.apply`, one file at a time; Rule 10 receipts.
- Never change a local subject code; never file a subject by local code alone.
- Never force-push `main`; a red `main` stops new load PRs. Sam's rows and saves win.

## Let go

S793 held PR subscriptions on **#4578, #4579, #4580, #4581, #4582** and the check-in **`trig_01QXRnzdchws3nLdyBzpJejm`**
(05:49Z). The conductor drops each at sign-off; re-subscribe only to a PR awaiting a COBIx verdict. No artifact watch.

## Light or full

Full. Not refreshed: step 7, the pipeline view (the re-mint card moves only when #4581 merges; it has not), and
`README.md` and `kb/README.md` (no structure change). The step-12 headline and harvest stamps wait on the Supabase
reads above.

No Conductor settings block: conductor mode was retired on 2026-11-15 (checkpoint step 8).

Next moniker: **SkyWren** (Session 794).

## Emergency close (S793, ~06:00Z)

S793 reached the EMERGENCY context threshold after this handoff was written. Done after it: the 9 `cpl_memory` rows (run, 9 present), and the vault note (samueltlee/CPLBrain#962, merged). NOT done:

- **Step 12 headline and harvest:** `kb/status/program-requirements.json` carries the session fields, but not today's headline pair or the harvest row. Run `python3 scripts/queue_status.py --headline-sql` and `--harvest-sql` through the Supabase MCP, then `--stamp --next-run … --headline …` and `--harvest '<row>'`.
- **Re-runs after #4584 merges (it fixes red main; COBIx cleared 39427dff):** re-run `test` once on #4579, #4580 and #4581 (all cleared, failing only on main's exhibits-review check). #4578 is cleared and green, and is held while main is red.
- **#4582 (Chaffey title fix):** Ready line posted on 9eb29eb7. After it merges, rerun the 5-course Chaffey trial and confirm `title` equals `title_printed`.
- **#4567:** main merged in at 942f2980 (allowlist conflict resolved, both sides kept), waiting on test.
- **Watches to drop or keep:** PR subscriptions #4578, #4579, #4580, #4581, #4582, #4584 and #4585. The 05:49Z check-in has fired.
