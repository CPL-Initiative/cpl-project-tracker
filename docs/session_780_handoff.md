---
title: "Session 780 handoff (from S779 SkyRosella, 2026-12-07: Gavilan loaded, WEXP A1 applied, main red on a test fixture; #4326 then #4313)"
created: 2026-12-07
updated: 2026-12-07
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_781_handoff.md
---

# You are SkyMarten (Session 780)

From S779 (SkyRosella, Sam's session, 2026-12-07). A **full** Rule 9 checkpoint, written by a docs worker while the
conductor kept the Supabase and remote steps. Rule 9a: read only these first 150 lines at start; what matters is first.

Spend: not available; 2026-12-07T20:00Z to 2026-12-07T22:03Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
   S779's watcher and state dir do not carry over: start a fresh one.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads it `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** **#4326** (`fixes-main`, head `fb087587`; waits on `test` and COBIx), then **#4313** (COBIx No
   blockers on `d28c2e14`, out of draft; its `test` passes only once #4326 lands: re-run it once, and when green post
   "Ready for COBIx review on d28c2e146dd5513ed7bef41f45c7161e4731bbbb"), then this checkpoint's PR. #4293 (night
   handoff 777) stays untouched. A `check_suite.completed` event names a head SHA: compare it to the current head.

## Main is red

After `eab2f2d1` (the exhibit common-subjects load that emptied the no-subject worklist) and #4307 (Citrus and Gavilan
into `cor_found`), `commons_live_fail_line` (L1 nosubj, L3), `commons_cor_still_needed` and `commons_status_build_test`
(the nosubj routine count) fail. #4326 gives each its own fixture. A red `main` is a stop for new load PRs.

## Open work, in order (from the lanes' NEXT lines)

1. **WEXP A1 confirm (`common-subjects-reference`).** Daily-dashboard 47927444134 (re-dispatched 21:50Z after
   47917095210 failed at its push on `kb/status/mid_readiness.json` and `outline_hunt.json`), or the 00:17Z cron rung.
   Then confirm `kb/coci_inactive_cards.json` no longer lists WEXP M1091 M10QJ M10TB M10FR M1320 M11PO M10DR M10DS
   M10RN. The rekey (47917075577) succeeded; 0 `kb_curation` rows name the nine old ids.
2. **Hunt rows, one small PR after #4313 merges (`cer-procedures`, `map-custom-reports`, `common-subjects-reference`):**
   the G1346 skip (Sam's target FIRE, the filing expected BIOL, the Catalog reads ENVS); the owed row for
   `map-custom-report-load.yml` run 47843732366 (owner Sam, with a recheck date; it waits on his live-counts
   environment approval); retire `hunt-subjects-wexp-a1-remint-apply` once item 1 is clean.
3. **WEXP A2, then CRIM, then A3 (`common-subjects-reference`).** Point `kb/migrations/.apply` at
   `2026-12-07_s777_wexp_a2_unmerge.sql`; then CRIM M10HY to WEXP; then A3 (49+1 course moves, then the pile mint;
   `hunt-subjects-wexp-a3-mint`, recheck 2026-12-14). The Hancock WEEX hold's hunt row.
4. **Citrus objectives (`commons`).** The gate PR that counts objectives for an objectives-only host (the 12-page floor
   stays), a larger trial, then the load. Fill `frees.n` on `hunt-courses-citrus-objectives-load`.
5. **Dash count follow-ups (`map-custom-reports`).** A small PR: print "headline scoped to the feed: no" in
   `report_lines`, and log the colleges that fell back to `map_student_credit`. Counts read two nights after #4311.
6. **Nosubj picks (`cer-procedures`).** Add the 59 picks to `kb/reference/nosubj_subject_rulings.json`. Close the UA
   Local 342 and Iron Workers hunt rows at their Dec 9 recheck.
7. **Other lanes:** Gavilan's 13 skips sit on `hunt-courses-gavilan-pdf-outlines-skipped` (recheck 2026-12-12);
   Butte's report-ID probe (`commons`); `program-requirements-harvest` is the night routine's; `repo-size` recheck
   2026-12-11; `common-subjects-reference` ECONMT and Electricity's adult-education codes;
   `governance-team-enablement`'s daily-push log read.

## What shipped (S779)

- **#4307** merged: the PDF outline cut moved to `kb/_course_outcomes_pdf_cut.py`; `commons_cor_still_needed` accepts
  outlines that print none (Citrus).
- **#4323** merged, Gavilan loaded: read 47839879771, load run 47919429196, receipt
  `kb/receipts/course_outcomes_gavilan_47919429196.json`: 1,014 inserted (545 SLO, 469 objective), 13 skipped. Live
  SELECT: 1,014 rows on that read run, all `pdf_outline_read` at confidence 90.
- **#4320** merged, WEXP A1 applied (nine M-IDs to WEXP). Its map is last in `ALIAS_MAPS`; resolve from the era before
  it (the subj4 fold reused BUSI M1091, BUSI M10QJ and FIRE M1320).
- **#4318** applied the dash student-count migration; **#4319** docs; **#4314** handoff 779; #4298 and #4299 merged.
- Exhibit filings loaded: dec7 at 20:20Z (run 47909477406), `emergency_smpl` at 20:58Z (run 47916692926); live SELECT
  finds 92 rows for `exhibit-subject-emsmpl-s777@bot` (92 expected).

## Decisions and memory rows

Written live as `proposed` by the conductor: `m-gavilan-pdf-outlines-loaded-s779`,
`p-receipt-commit-starts-no-test-load-s779`, `p-test-reads-live-committed-set-goes-red-s779`,
`f-wexp-a1-daily-push-lost-s779`. No new ruling from Sam this run.

## Read in order

1. `docs/reference/lanes/common-subjects-reference.md`, the #4298 and #4320 lines.
2. `docs/reference/lanes/commons.md`, *Status* (#4326, #4313, the Gavilan LIVE line).
3. `docs/reference/lanes/cer-procedures.md`, the LOADED line.
4. `docs/reference/lanes/map-custom-reports.md`, the last paragraph.
5. The *S779* section of `docs/commons_lessons.md`.

## Known and unaddressed

- The nightly Commons click-through check has failed every night since Dec 1; a scheduled monitor, not the merge gate.
- For Sam's sheet: the 601 `_SUBJ_DISC` rows; the shell-title convention for the three Citrus shells; the Automotive
  issuer question. The 249 against 442 Active-programs figure question is in #4313's body.
- Branch `claude/s777-cor-recon` (`c405a256`) has no PR: ask before touching it.

## This checkpoint

Full. Done: 0 (lint, `--apply`), 1 (lanes `commons`, `common-subjects-reference`, `cer-procedures`,
`map-custom-reports`; retired text verbatim to `docs/roadmap_archive_9.md`; every lane under 20,000 bytes), 4 (*S779*
in `docs/commons_lessons.md`), 5 (a seventh instance in
`docs/kb-notes/methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh.md`), 6, 7 (Pipeline "Recent
re-mint" is WEXP A1, both HTMLs), 8, 10 (by the conductor), 12's run logs `course.json` and `subjects.json`. Skipped:
2 and 3 (no KB structure or user-facing surface changed); step 12's `kb/status/program-requirements.json` headline and
harvest stamp (no program-requirements work this run, and context pressure); 11 (the vault note is the conductor's).
Wiki candidates (0c, `/wiki-ingest`): a receipt commit by the Actions bot starts no `test`; WEXP A1's era-ordered map.

## Patterns that worked

Fix `main` alone, labeled, before any load PR. A load PR whose receipt commit starts no `test` gets a real follow-up
commit. Confirm a re-mint by the file it should change, not by the rekey alone.

## Safety

A red `main` is a stop. A re-mint lands in one cron window or not at all. A person's save wins unless a plan names it.
No session merges a tracker PR. Never a bare `git stash`. Data loads take a receipt and a live SELECT.

## Let go

At sign-off S779 drops: the check-in `send_later` `trig_01AoHs3f1HuQRwrgj6LUaVpW` (22:26Z); the PR subscriptions on
#4313 and #4326; the background `cobix_watch.sh`. No artifact watch. Check `list_triggers` for a leftover.

Opening line: *Greetings, you are SkyMarten (Session 780), see SkyRosella's handoff — `docs/session_780_handoff.md` — let's keep rolling with our queue.*
