---
title: "Session 839 handoff (from SkyPetrel, S838, Dec 18, 2026)"
date: 2026-12-18
tags: [handoff, session-839]
superseded: true
superseded_by: session_840_handoff.md
---

# Session 839 handoff (from SkyPetrel, S838, Dec 18, 2026)

You are Session 839, **SkyShearwater**. S838 (SkyPetrel) ran on Dec 18, Sam driving: the subject filings applied,
Refresh now fixed and pressed live, Sam's #5045 photo-editor asks, and his over_merged ruling. This is a **FULL**
checkpoint, started at the WARN line (about 108,000 tokens left); S838 then ended on the EMERGENCY context line, and the
conductor did no further work after this checkpoint.

## First priority: `main` is red (a stop)

1. **Fix `main` first, a small PR labeled `fixes-main`.** `tests/library_team_library.test.js` fails "the hero holds
   one slide per story ... -- 39" on `main` and on every PR head (it fails `fast` on #5045 head b5a37371). Cause: the
   Stories sync run 50320352350 (commit 63440e76, after Sam's Refresh now press) set `"fit": true` on a story, and
   `library.js` draws a fit slide with two images (the blurred `img.sh-back` backdrop plus the photo, near lines
   532-533), while the test counts `#lib-teamhero .lib-slide img`: 38 stories give 39 images. Fix: count `.lib-slide`
   elements (or `img:not(.sh-back)`) near line 82, and keep the `photos/` path check on the non-backdrop images.
2. **#5045** (Stories photo editor and the Refresh progress popup) is ready, with COBIx's No blockers on b5a37371. It
   merges once `fast` and `test` pass after the `main` fix (merge `main` in once, or let the workflow freshen it).
3. **#5080** (the over_merged removal plus the could-adopt recompute in `kb/coci_articulations.json` and
   `kb/_identities_rebuild.py`) is a draft a worker was still finishing. Check its report and tests, mark it ready, and
   post the Ready line for COBIx if it is high-risk (`HIGH_RISK_PATHS`).

Spend: not available; 2026-12-18T13:15Z to 2026-12-18T16:15Z.

**Refreshed:** the lint (`kb/docs_audit/2026-12-18.md`); lanes `common-subjects-reference` (the filings APPLIED),
`my-cpl-stories` (Refresh now live), `program-requirements-harvest` (#5071; compacted under budget); the stories lessons
(*S838*); the KB note `methodology-a-live-trial-catches-what-a-clean-fixture-hides` (a second case);
`scheduled_sessions` (night-section PRs); the docs index; this handoff; `kb/status/program-requirements.json` and
`subjects.json`. `cpl_memory` rows were written by the conductor. **Skipped:** `kb/README.md`, `README.md`, the pipeline
tab (no M-ID re-mint or auditor count), the decision sheet ([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz)
stands, current; no NEEDS-SAM changed).

## Standing block

1. **Step 0:** `python3 scripts/queue_lock.py acquire "<session> <start>"`; release it last. Restart the COBIx watcher
   (`bash scripts/cobix_watch.sh` in the background) or search `commenter:cobi-cto updated:>=<today>` each turn.
   **Clone rule:** `git clone --filter=blob:none`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk (`HIGH_RISK_PATHS` in `scripts/cobix_merge.py`) waits
   for COBIx's `No blockers on <head>` after a Ready line on a green `test`; low-risk merges on non-draft plus a green
   `test`. Never push to a cleared PR; no PR commits a generated status file.
3. **Work order:** Sam's direct asks first, then collection (tail mode, Sam, Dec 13; `r-collection-first-sam-2026-11-20`,
   ranked by the M-ID cards each fix unblocks). A red `main` comes before both.
4. **Night-section PRs (COBIx, #3055 items 4 and 18, Dec 18):** they were 13 of 49 merges in 24 hours; S836n opened
   seven, two for one firing (#5068, #5069). Fold a night section into the run's real PRs or batch it into at most one
   night-section PR per night run; never two for one firing ([`scheduled_sessions`](reference/scheduled_sessions.md)).
5. **Before a handoff PR:** `python3 kb/_build_spend_daily.py --sessions-only`; read `main`'s own test run at start.

## Merge order

1. The `fixes-main` PR above. 2. **#5045** on its green checks. 3. **#5080** (over_merged removal) once ready and,
if high-risk, cleared by COBIx. 4. **#4893** (content remint dry run, draft): waits on Sam's CNST M1107 merge pointer;
the three subject filings settle the 94 held groups on its plan once `main` rebuilds the subject decisions.

## Landed this session

- **#5071 applied** (the night run's index on `program_requirement_records (loaded_at)`): in use, an index-only scan.
- **#5076** moved `.apply` to the KIN, ART and CHICANO filings (local KIN under common subject KINE Kinesiology, ART
  under ARTS Art, CHICANO under ETHN Ethnic Studies); supabase-migrate run 50304266348 applied it; **#5077** recorded
  the apply on the receipt (live read: 3 rows, cohort `subjects-s836n@bot`).
- **#5078** `stories-sync-now` falls back to `LIBRARY_DISPATCH_TOKEN` (every Refresh now press since Dec 15 answered
  503). Deployed on Sam's go (cpl-chat-deploy run 50319356294); Sam pressed it at 14:54Z: 200, stories-sync run
  50320352350 succeeded. By hand: Actions, Stories sync, Run workflow.
- **#5045 (ready, Sam's go to merge):** Sam's A to E done: one fixed-size draggable glass lens is the focal point for all four surfaces;
  the preview sits above Photo; the explainer text is gone; the MAP website card's own fields and Source are removed
  and its previews read the story fields (no data deleted). COBIx's `.cst-cards` collision fixed (`.cst-gallery`,
  `.cst-gcard`). Refresh now opens a progress popup that follows the sync, then the deploy, and closes on success
  (COBIx's timing blocker fixed in 3954551b).

## DECIDED (Sam's rulings, in `cpl_memory`)

- **A6 (Sam: "Use that plan"):** the lens replaces Left-to-right and both Top-to-bottom sliders; Zoom and Show the
  whole photo stay; nudges go in a "More framing" fold.
- **Remove the over_merged M-ID gate entirely (Sam, 2026-12-18):** could-adopt is every college teaching a course in
  the M-ID; subject spread stays a plain number for information; TOP and CIP never gate. The gate withheld 9,797 of
  47,922 could-adopt pairs on 108 M-IDs (EMT EMST M1058 730; Real Estate Principles REAL M1040 506; CNA HLTH M1033,
  spread 9, 19 colleges, one TOP). Public statewide could-adopt totals rise about 25%. During the SLO/PLO remint the
  outline split hold in `kb/_mid_mapped_readiness.py` replaces it. #5080 carries it and the eacr lane's DECIDED line. It also recomputes `adoption_leverage` on folded M-IDs, which `kb/_identities_rebuild.py` had left stale (CNA HLTH M1033, KINE M1013).

## Open work, from the lanes' NEXT lines

1. **Stories** ([`my-cpl-stories`](reference/lanes/my-cpl-stories.md)): after #5045 merges, **F and G** (the
   Organization selector; the Audience multi-select with per-audience views) as their own PR
   (COBIx; Sam said the newer decision stands). Their lane text rides #5045's branch; do not copy it to `main`.
2. **Subjects** ([`common-subjects-reference`](reference/lanes/common-subjects-reference.md)): read the rebuilt subject
   decisions and Priority List; confirm `subject_filings_owed.json`'s three rows read settled.
3. **Collection** ([`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md)): from 00:00Z
   Dec 19, Merced's full guest read (`road=guest`, `tenants=mccd`), then Glendale's and Coalinga's, one a night; Napa
   Valley's index run (`pdflist=`, `slugs=napa_valley`), then a PDF reader trial; Victor Valley's leftovers.
4. **Funding** ([`implementation-funding`](reference/lanes/implementation-funding.md)): COBI sends the Nudge as
   map@rccd.edu after Governance maps the sender.
5. **MAP users** ([`map-users-student-contact`](reference/lanes/map-users-student-contact.md)): waits on a MAP sync
   change; no session step.

6. **Lanes worked this week that S838 did not touch,** each with its own NEXT in the lane file: `cer-procedures` (the subject carry at the source, a Rule 10 `kb_curation` write), `common-cr-reference` (Sam works the head groups), `commons` (its NEXT list), `governance-team-enablement` (the lints rebalance), `map-custom-reports` (the MAP team or Pierce on the re-upload question), `my-college-action-page` (the live count after the rebuild). Read the lane before taking one; none is blocked on S838's work.

## Patterns that worked / safety

- A button that calls a deployed function is done when one live press returns 200 (the 503 hid for three days).
- One `.apply` at a time: #5072 waited for #5071 to free the trigger, then #5076 moved it.
- Measure a gate's effect on live pairs before removing it (9,797 of 47,922), and name examples Sam knows.

Let go: S838 unsubscribed from #5045 and #5080 at the end; it holds no other PR subscription, check-in or artifact
watch. Queue lock `S838 2026-12-18T13:15Z` released last.

Next moniker after you: **SkyAlbatross**.
