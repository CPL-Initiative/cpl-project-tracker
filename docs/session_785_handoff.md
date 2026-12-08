---
title: "Session 785 handoff (from S784 SkyTakahe, 2026-12-08: main fixed, WEXP A2 applied, the Pathways Reading line)"
created: 2026-12-08
updated: 2026-12-08
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# You are SkyKiwi (Session 785)

From S784 (SkyTakahe, Sam's session, 2026-12-08). A **full** checkpoint: the run applied a re-mint (WEXP A2). Written
by the checkpoint's documents worker; the conductor wrote the memory rows and the status files. Rule 9a: read only
these first 150 lines at start.

Spend: not available; 2026-12-08T19:40Z to 2026-12-08T21:30Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over: later commits only merged `main` or rebuilt generated status files) merges as it stands,
   in arrival order, on `clean`, `unstable` or `behind`; no cap on open PRs. Merge `main` in only when GitHub reads it
   `dirty`, pushed once; never push to a cleared PR; no PR commits a generated status file or the dependency map; a
   load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** `main` is green; #4406 (the CRIM M10HY hunt row retired) merged. #4407 (`check_generated.sh`
   checks the four era-keyed files a re-mint apply must rebuild; COBIx No blockers on 3690cb3d), then this checkpoint's
   PR. S783's #4399 is closed as folded into this checkpoint. The night run's own PRs (#4363, #4365, #4364, #4293) belong to the CPL Queue routine.

## What S784 shipped

- **`main` fixed** (#4400, `fixes-main`): `tests/wexp_remint_s777_test.py` (3) and (5) pinned the pre-sync A2 state;
  each check now branches on the overlay.
- **WEXP cleanup A2 applied** (Sam, Dec 7, 5:52 AM PT): `kb/_wexp_remint.py` learned an A2 phase (scope
  `wexp-cleanup-a2`); dry run #4401, apply #4404 (`f93fb852`). CRIM M10HY (Santa Barbara City College AJ 290, Work
  Exp: Admin of Justice) is WEXP M10HY, number kept; fresh read 0 rows; every gate passed; the map is last in
  `ALIAS_MAPS`; promotions and CR/NC mirrors re-keyed; the four era-keyed flag files rebuilt in the PR (COBIx's
  block). `supabase-rekey` 48163732068 succeeded; a live SELECT finds 0 `kb_curation` rows on either id.
  daily-dashboard dispatched about 21:20Z.
- **CPL Pathways' Reading line** (#4402, S783's worker, issue #4391): no pilot count while the table loads; the list
  shows before its counts; a failed read names the pilot count.
- S783's showcase PRs #4396 (veterans card: star colleges, no *gold*) and #4397 (six story photos higher) merged;
  #4390 (Citrus 29 rows) merged earlier.

## Open work, in order (from the lanes' NEXT lines)

1. **Check the A2 daily build (`common-subjects-reference`).** The build after #4404 should drop WEXP M10HY from
   `kb/coci_inactive_cards.json` (COBIx on #4404). If it still lists it, find why before A3.
2. **Nosubj (`cer-procedures`):** close the UA Local 342 and Iron Workers hunt rows at their Dec 9 recheck; G1346's
   skip (`hunt-exhibits-g1346-subject-skip`, recheck 2026-12-10); then the next batch.
3. **Citrus (`commons`):** `hunt-courses-citrus-outline-stubs` (6 pages, recheck 2026-12-12); 22 codes stay on
   `hunt-courses-citrus-common-number-404s` (recheck 2026-12-15) with reasons.
4. **Gavilan (`commons`):** `hunt-courses-gavilan-pdf-outlines-skipped` (recheck 2026-12-12).
5. **WEXP A3 (`common-subjects-reference`):** 49+1 course moves in `kb_curation`, then the pile mint (route (a),
   `d-wexp-a3-route-a-s777`; `hunt-subjects-wexp-a3-mint`, recheck 2026-12-14). Rerun the four era-keyed flag
   builders in the apply PR (below).
6. **Showcase (`library`, Sam Dec 8):** each trade shows its top program's units. Blocked until
   `apprenticeship_launch_data.js` lands on `main`; the roster is a lower bound, so no public figure from it.
7. **Library part B (`library`):** applied (run 48120024046); Sam presses Replace on CPL Funding in Motion with the n2
   page link. No session makes that swap.
8. **Other lanes:** `repo-size` recheck 2026-12-11; Butte's report-ID probe; `map-custom-reports` waits on Pedro
   (CollegeID2 on the views) and on the MAP team or Pierce for the August drop.

## Decisions and memory rows

No ruling from Sam this run. The conductor files this run's `cpl_memory` rows.

## Read in order

1. `docs/reference/lanes/common-subjects-reference.md`, the WEXP A2 LIVE line and A3's NEXT.
2. `docs/coursecontrolnumber_remint.md`, *Register the alias map before the post-apply chain* (the new flag-file
   bullet), before any A3 apply.
3. `docs/commons_lessons.md`, the S784 section.

## Known and unaddressed

- `kb/_wexp_remint.py`'s "Next:" message omits the four flag builders (`_build_not_applicable.py`,
  `_build_inactive_cards.py`, `_build_retired_cards.py`, `_build_noncredit_mirror_pairs.py`); a small PR can add them.
- The nightly Commons click-through check has failed every night since Dec 1; a scheduled monitor, not the gate.
- For Sam's sheet: the 601 `_SUBJ_DISC` rows; the Citrus shell-title convention; the Automotive issuer question.
- Branch `claude/s777-cor-recon` (`c405a256`) has no PR: ask before touching it.

## Patterns that worked

- **A re-run tests the original merge.** A PR whose `test` started before a `fixes-main` merge stays red on
  rerun-failed-jobs; merge `main` into the branch once (a merge-only commit keeps COBIx's clear). KB note
  [`methodology-a-rerun-tests-the-original-merge`](kb-notes/methodology-a-rerun-tests-the-original-merge.md).
- **A new alias map moves the era.** Rebuild the era-keyed flag files in the apply PR, as A1 and A2 did.
- **One worker per issue.** Check for a sibling's PR before starting a worker; S784 stopped its duplicate on #4391.

## Safety

A red `main` is a stop for new load PRs. A person's save wins unless a plan names it. No session merges a tracker PR.
Data loads and re-mints take a receipt and a live SELECT. An apply PR updates any test that pins `.apply` or a
pre-sync state.

## Let go

S784 drops what it holds at sign-off: the COBIx watcher and its PR subscriptions (#4407 and this checkpoint's PR);
#4404 and #4406 merged and dropped on their own. At start,
`list_sessions` (or the open PRs and `main`'s commits since this handoff) and agree one writer.

Opening line: *Greetings, you are SkyKiwi (Session 785), see SkyTakahe's handoff — `docs/session_785_handoff.md` — let's keep rolling with our queue.*
