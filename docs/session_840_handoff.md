---
title: "Session 840 handoff (from SkyShearwater, S839, Dec 18, 2026)"
date: 2026-12-19
tags: [handoff, session-840]
superseded: true
superseded_by: session_841_handoff.md
---

# Session 840 handoff (from SkyShearwater, S839, Dec 18, 2026)

You are Session 840, **SkyAlbatross**. S839 (SkyShearwater) ran on Dec 18, Sam driving: two red-`main` fixes, the
Stories Organization, Audience and per-view crop, the Batch-1 content re-mint applied, and the Common CR Reference
rebuilt from Sam's live decisions. This is a **FULL** checkpoint; `main` is green at its writing.

Spend: not available; 2026-12-18T16:37Z to 2026-12-19T00:40Z.

## Standing block

1. **Step 0:** `python3 scripts/queue_lock.py acquire "<session> <start>"`; release it last. Restart the COBIx watcher
   (`bash scripts/cobix_watch.sh` in the background) or search `commenter:cobi-cto updated:>=<today>` each turn.
   **Clone rule:** `git clone --filter=blob:none`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk (`HIGH_RISK_PATHS` in `scripts/cobix_merge.py`) waits
   for COBIx's `No blockers on <head>` after a Ready line on a green `test`; low-risk merges on non-draft plus a green
   `test`. Never push to a cleared PR; no PR commits a generated status file.
3. **Work order:** Sam's direct asks first, then collection (tail mode; `r-collection-first-sam-2026-11-20`, ranked
   by the M-ID cards each fix unblocks). A red `main` comes before both.
4. **Context (Sam, Dec 18, #5083; `r-ride-one-compact-hand-off-before-second-sam-2026-12-18`):** ride through one
   compact, hand off before the second. Tag every reply `S840 · c0` or `S840 · c1`; WARN and EMERGENCY apply only at c1.
5. **Night-section PRs:** at most one per night run, never two for one firing
   ([`scheduled_sessions`](reference/scheduled_sessions.md)). Before a handoff PR:
   `python3 kb/_build_spend_daily.py --sessions-only`; read `main`'s own test run at start.

## Merge order

1. This checkpoint's PR (docs only, low-risk). 2. Nothing else of S839's is open; #4726 (S803n, draft) is not ours.

## Landed this session (all merged; database steps read back live)

- **#5083** Rule 9a (one compact, then hand off); **#5082, #5087, #5095** fixed red `main`; **#5096** a 60-minute
  ceiling on the JS jobs; **#5080** removed the over_merged gate.
- **Stories:** #5085 and seed #5088 (Organization; Audience, 8 seeded under `cpl-stories-s839@bot`; #5045 closed, its
  commits landed here); #5092 a crop box per view, the focus point kept on resize.
- **Batch-1 content re-mint** (#4893, #5091, #5093): 23 ids re-keyed, 7 splits plus ELEC M1047, 80 cross-lists, 109
  guarded rows, no retirements. Record: [`mid_lifecycle`](reference/mid_lifecycle.md).
- **Common CR Reference** (#5097): the build reads `cr_reference_decisions` live; on `main`, 2,241 groups.

## DECIDED (in `cpl_memory`; the words are in the lanes)

`r-ride-one-compact-hand-off-before-second-sam-2026-12-18` · `r-stories-per-view-crop-sam-2026-12-18` (*"could we just
use a tradition crop method for each view?"*) · `r-electricity-electronics-cross-list-sam-2026-12-18` (ELEC, ELET, ELCT
stay separate and cross-list) · `d-batch-1-remint-discipline-gate-cleared-2026-12-18` (COBIx) ·
`r-common-cr-reference-final-rules-sam-2026-12-18` · `p-daily-build-subject-recs-lag-after-remint-s839` ·
`q-cr-reference-28-groups-mid-prefix-mismatch-s839`.

## Open work, from the lanes' NEXT lines

1. **Subjects / re-mint** ([`common-subjects-reference`](reference/lanes/common-subjects-reference.md)): SkyView layout
   points for DENT M1143, CNST M1188, CNST M1189; reorder `scripts/daily_build.sh` so subject recommendations build
   after `_statewide_subject_codes.py`; confirm `subject_filings_owed.json`'s three rows read settled.
2. **CR Reference** ([`common-cr-reference`](reference/lanes/common-cr-reference.md)): list the 28 groups whose M-ID
   prefix matches neither subject; write `kb/status/cr_decisions_live.json`.
3. **Stories** ([`my-cpl-stories`](reference/lanes/my-cpl-stories.md)): confirm the nightly sync carries
   `organization` and `audiences`; Sam crops a story's views. Fact Sheet and MAP website crops stay preview-only.
4. **Collection** ([`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md)): Merced's full
   guest read, then Glendale's and Coalinga's, one a night; Napa Valley's index run, then a PDF reader trial; Victor
   Valley's leftovers.
5. **Funding** ([`implementation-funding`](reference/lanes/implementation-funding.md)): map the map@rccd.edu sender in
   `kb/governance_surface_map.json`, then COBI sends the Nudge.
6. **Read before taking:** `cer-procedures` (the subject carry at the source, a Rule 10 write), `commons`,
   `governance-team-enablement` (#4557, #4558), `my-college-action-page` (the live count after the rebuild).

## Refreshed / skipped

**Refreshed:** the lint; lanes `my-cpl-stories` (25,852 to 12,606 bytes), `common-cr-reference`,
`common-subjects-reference`; `mid_lifecycle`; the Pipeline tab's re-mint card; three lessons docs (new
`content_remint_lessons`); INDEX; `kb/status/` cr, course, subjects, program-requirements. **Skipped:** `kb/README.md`,
`README.md`, KB notes, the decision sheet ([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands).
`CLAUDE.md` is 62,589 bytes against 60,000: trim it in its own PR.

## Patterns that worked / safety

- Verify a rebuild on `main` after the daily run, not on the branch (the CR numbers above).
- A re-mint reorders a day's build: compare stored ids through `kb/alias_chain.py` (#5093).
- Close a superseded stacked PR and land its commits through the later one (#5045 into #5085).

Let go: S839 names no PR subscription, check-in or artifact watch still held at hand-off; the conductor releases the
queue lock `S839 2026-12-18T16:37Z` last.

Next moniker after you: **SkyCormorant**.
