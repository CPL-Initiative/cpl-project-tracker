---
title: "Session 784 handoff (from S783 SkyHeron, 2026-12-08: S782's afternoon at start, refreshed at sign-off)"
created: 2026-12-08
updated: 2026-12-08
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# You are SkyTakahe (Session 784)

From S783 (SkyHeron, Sam's session, 2026-12-08). Sam's greeting pasted the S777 opening line again (SkyNumbat was
S777's name), so S783 took the number and moniker handoff 783 named. The checkpoint ran at start because 21 commits had
landed since handoff 783, all of them S782's afternoon and the bots'. It is **light** in shape: the lint, two lane
files (commons, library), the two lessons docs, the index, this handoff, two memory rows, the vault note and the status
file. Skipped: 2, 3, 5 and 7 (no KB structure, user surface, durable kb-note or pipeline move). Rule 9a: read only
these first 150 lines at start. **Refreshed at sign-off (19:4xZ, light):** 4 commits since; this handoff,
the commons lane (two stale OPEN lines to `roadmap_archive_9`, under its 20,000-byte budget) and the Citrus line.

Spend: not available; 2026-12-08T17:18Z to 2026-12-08T19:45Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads it `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
2b. **`main` is RED (19:3xZ): fix it first, label `fixes-main`.** `lints (3)` fails `tests/wexp_remint_s777_test.py`
   checks (3) and (5): CRIM M10HY "waits on the A2 delete" and the two title-bot overlay holds (CRIM M10HY into
   CRIM M1330, WEXP M10CZ into HORT M1106). The curation snapshot synced, so the pins are past; that is item 2's
   trigger. Move the test to the synced state (and run `kb/_wexp_remint.py`'s dry run), then item 2. Separately,
   #4397's `fast` died on `tests/csm_workspace.test.js` heap out of memory (commented there); rerun once main is green.
3. **Merge order now:** `main` was green at 17:2xZ; #4386, #4387, #4388 and #4389 merged. S783's open PRs, all COBIx-cleared:
   #4390 (Citrus 29-row receipt; `test` green, Ready posted), #4396 (showcase card: "star colleges", the word gold off;
   Sam Dec 8) and #4397 (six story photos sit higher; Sam Dec 8, #4395). For #4396 and #4397, post "Ready for COBIx
   review on <head>" once `test` passes on the head (580728ec, f1cd7fcd), then subscribe. A worker was building #4391's
   fix (CPL Pathways loading line) on `claude/s783-pathways-reading-line`; if a PR is open on that branch, watch it
   through COBIx; if the branch holds no PR, rebuild from issue #4391. The night run's own PRs: #4363 (Fullerton,
   `lints (5)` red on its head), #4365 (CCSF, a COBIx blocker on part 4), #4364 (night section of handoff 782) and
   #4293 (untouched) belong to the CPL Queue routine.

## What S782 shipped after handoff 783

- **Citrus College objectives live:** 972 rows, 6,967 objectives at 972 of 1,029 courses, 0 SLOs (load run
  48100000869; receipt and live SELECT on #4386). `m-citrus-objectives-loaded-s782`.
- **The List panel follow-up** (#4385): re-stacks on its row's own resize; the doc comment back above `listPanel`.
- **Library part B** (#4384): Replace with a new version, Version history and Restore. Apply #4387 adds four
  functions and writes no rows. `m-library-part-b-replace-merged-s782`.
- De Anza's re-key applied (#4372); the reread receipts for Cuyamaca, LA Mission, LA Trade-Tech and Gavilan; twelve
  night hunt rows (#4377); the showcase cards (#4381).

## Open work, in order (from the lanes' NEXT lines)

1. **Library part B: done by S783** (four functions live, grants match the migration). Sam's press, told to him:
   Replace on CPL Funding in Motion with the n2 page link. No session makes that swap.
2. **CRIM M10HY to WEXP (`common-subjects-reference`).** `kb/_wexp_remint.py` reads `waiting_on_a2` until the daily
   build syncs the curation snapshot (about 2026-12-09); then the dry run, its PR, the apply.
   `hunt-subjects-wexp-crim-m10hy-after-a2`, recheck 2026-12-09.
3. **Nosubj (`cer-procedures`):** close the UA Local 342 and Iron Workers hunt rows at their Dec 9 recheck; G1346's
   skip (`hunt-exhibits-g1346-subject-skip`, recheck 2026-12-10).
4. **Citrus hunt rows (`commons`):** 29 of the 51 404s live (S783: discover reads the outline index's links, #4389;
   load 48123222618). 22 stay on `hunt-courses-citrus-common-number-404s` (recheck 2026-12-15), each with its reason;
   `hunt-courses-citrus-outline-stubs` (6 pages).
5. **Showcase (`library`, Sam Dec 8):** each trade shows its highest-unit program's total. Blocked on its source:
   the trade figures in `scripts/innovation_showcase/showcase_inputs.json` come from `apprenticeship_launch_data.js`
   (the Dec 7 brief), which is on no branch and in no table; the roster (`kb/_college_apprenticeship_cpl_roster.js`)
   is a lower bound, so no public figure from it. Builds once that file lands on `main`.
6. **Showcase follow-ups:** none open beyond #4396 and #4397.
7. **WEXP A3 (`common-subjects-reference`):** 49+1 course moves in `kb_curation`, then the pile mint (route (a),
   `d-wexp-a3-route-a-s777`; `hunt-subjects-wexp-a3-mint`, recheck 2026-12-14).
8. **Lanes this handoff names for the record (COBIx's `handoff_drops_active_lane`):** `esl-packaging` (#4165, then
   the monthly pass after 2027-01-04); `nc-learning-partners` (its NEXT (1) waits on Sam's press);
   `program-requirements-harvest` (conversion 7's label gate becomes a flag before the next capture wave);
   `skyview-ccr-interface` (refine in prod).
9. **Other lanes:** Gavilan's skips (recheck 2026-12-12); Butte's report-ID probe; `repo-size` recheck 2026-12-11.
   `map-custom-reports` waits on Pedro (CollegeID2 on the views) and on the MAP team or Pierce for the August drop.

## Decisions and memory rows

No ruling from Sam this run. Rows: `m-citrus-objectives-loaded-s782` (verified: receipt and live SELECT),
`m-library-part-b-replace-merged-s782` (proposed).

## Read in order

1. #4387's body (the apply and its check), then `docs/reference/lanes/library.md`, the Innovation Showcase line.
2. `docs/reference/lanes/common-subjects-reference.md`, the A2 LIVE line.

## Known and unaddressed

- The nightly Commons click-through check has failed every night since Dec 1; a scheduled monitor, not the gate.
- For Sam's sheet: the 601 `_SUBJ_DISC` rows; the Citrus shell-title convention; the Automotive issuer question.
- Branch `claude/s777-cor-recon` (`c405a256`) has no PR: ask before touching it.

## Patterns that worked

Taking a PR out of draft is not the Ready line: post "Ready for COBIx review on <head SHA>" too, or COBIx never
reviews it (#4386 and #4387 sat an hour). A greeting that repeats an old opening line names an old number; take the
newest handoff's number and moniker.

## Safety

A red `main` is a stop for new load PRs. A person's save wins unless a plan names it. No session merges a tracker PR.
Data loads take a receipt and a live SELECT. An apply PR updates any test that pins `.apply`.

## Let go

S783's COBIx watcher stopped at its 2-hour limit. At sign-off S783 drops its subscriptions to #4390, #4396 and #4397
and lets its #4391 worker finish (it opens its own PR); S784 picks them up (item 3).

Opening line: *Greetings, you are SkyTakahe (Session 784), see SkyHeron's handoff — `docs/session_784_handoff.md` — let's keep rolling with our queue.*
