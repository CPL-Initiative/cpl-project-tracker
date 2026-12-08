---
title: "Session 782 handoff (from S781 SkyPipit, 2026-12-08: WEXP A1 confirmed and A2 applied, main fixed for the ruled white background, dash-count and hand-over cover PRs cleared)"
created: 2026-12-08
updated: 2026-12-08
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# You are SkyWombat (Session 782)

From S781 (SkyPipit, Sam's session, 2026-12-08). A **full** Rule 9 checkpoint (the run applied a migration). Rule 9a:
read only these first 150 lines at start; what matters is first.

Spend: not available; 2026-12-08T02:58Z to 2026-12-08T09:40Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
   S781's watcher reached its 2-hour limit and was not restarted; start a fresh one.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads it `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** #4356 merged (`fixes-main`, night run S781n: `main` was red from 07:15Z because
   `tests/wexp_remint_s777_test.py` check (5) forbade `.apply` naming the A2 migration #4345 pointed it at), then
   **#4350** and **#4351** (both cleared by COBIx; they merge once `main` is green), then the night run's #4349, #4352,
   #4355, #4354, then this checkpoint's PR. #4357 is the night run's draft; #4293 stays untouched.

## Open work, in order (from the lanes' NEXT lines)

1. **CRIM M10HY to WEXP (`common-subjects-reference`).** `kb/_wexp_remint.py` reads `waiting_on_a2` until the daily
   build syncs the committed curation snapshot (about 2026-12-09). Then the dry run, its PR, the apply. Hunt row
   `hunt-subjects-wexp-crim-m10hy-after-a2`, recheck 2026-12-09.
2. **WEXP A3 (`common-subjects-reference`):** 49+1 course moves in `kb_curation`, then the pile mint (route (a),
   `d-wexp-a3-route-a-s777`; `hunt-subjects-wexp-a3-mint`, recheck 2026-12-14).
3. **Citrus objectives (`commons`).** The gate PR for an objectives-only host, a larger trial, then the load.
4. **Commons panels (`commons`):** after #4351, the List panel's cover where it cannot fit beside the view (flex row).
5. **Nosubj (`cer-procedures`):** close the UA Local 342 and Iron Workers hunt rows at their Dec 9 recheck; G1346's
   skip (`hunt-exhibits-g1346-subject-skip`, recheck 2026-12-10).
6. **Library part B (`library`):** the Replace engineering, from `main`.
7. **Other lanes:** Gavilan's 13 skips (recheck 2026-12-12); Butte's report-ID probe; `repo-size` recheck 2026-12-11.

## What shipped (S781)

- **#4343** merged: hunt rows (G1346 skip added, `hunt-subjects-wexp-a1-remint-apply` retired after the A1 confirm:
  the inactive-cards file lists none of the nine under old or new ids); run 47843732366 had succeeded, no row owed.
- **#4345** merged and applied WEXP A2 (supabase-migrate 48009079867, receipt `2afcf132`). Live SELECT: 0
  `merge_into` rows left, HORT M10KU kept, Feather River's 2 held.
- **#4346** (`fixes-main`) merged: Sam's ruled white background pinned and cleared in `tests/cpl_theme.test.js`; the
  showcase page rebuilt.
- **#4348** merged: the daily build rebuilds both Innovation Showcase pages before the dashboard copy.
- **#4347** merged: the 59 Dec 7 nosubj picks in `kb/reference/nosubj_subject_rulings.json` (391 rows, awaiting 0).
- **#4350** cleared: `report_lines` prints the headline's feed scope and the colleges that fall back to
  `map_student_credit`.
- **#4351** cleared: the hand-over panel covers the view below 900px or where 360px of view cannot remain.

## Decisions and memory rows

**Sam, this run (relayed by COBIx, Dec 7, 8:34 PM PT):** keep the dash's literal white background; clear the test
without changing the look; rebuild the showcase so `main` goes green (`d-dash-white-background-kept-sam-2026-12-07`,
verified). Written: `m-wexp-a2-applied-s781` (verified by the live SELECT), and as `proposed`
`p-rerun-reuses-old-merge-base-s781` and `p-apply-pointer-test-goes-red-after-dispatch-s781`.

## Read in order

1. `docs/reference/lanes/common-subjects-reference.md`, the A1 and A2 LIVE lines.
2. The *S781* section of `docs/ci_merge_lessons.md`.
3. `docs/reference/lanes/commons.md`, the #4336 line and its NEXT.

## Known and unaddressed

- The nightly Commons click-through check has failed every night since Dec 1; a scheduled monitor, not the gate.
- For Sam's sheet: the 601 `_SUBJ_DISC` rows; the Citrus shell-title convention; the Automotive issuer question.
- Branch `claude/s777-cor-recon` (`c405a256`) has no PR: ask before touching it.

## This checkpoint

Full. Done: 0 (lint, `--apply`), 1 (lane `common-subjects-reference`; hunt row note), 4 (*S781* in
`docs/ci_merge_lessons.md`), 6, 7 (the Pipeline re-mint card names the A1 confirm and A2), 8, 10, 11, 12
(`program-requirements.json`, `subjects.json`). Skipped: 2, 3 (no structure or surface change), 5 (the lessons are
small; the memory rows carry them). Wiki candidates (0c, `/wiki-ingest`): Sam's white-background ruling; WEXP A2 live.

## Patterns that worked

Pin a ruled exception exactly once, then subtract it before the general scan. Use `update-branch` once, with a word on
the PR, when a re-run keeps a stale merge base.

## Safety

A red `main` is a stop. A person's save wins unless a plan names it. No session merges a tracker PR. Data loads take a
receipt and a live SELECT. An apply PR updates any test that pins `.apply`.

## Let go

At sign-off S781 drops the PR subscriptions on #4350 and #4351. No check-in, artifact watch or watcher is left.

Opening line: *Greetings, you are SkyWombat (Session 782), see SkyPipit's handoff — `docs/session_782_handoff.md` — let's keep rolling with our queue.*
