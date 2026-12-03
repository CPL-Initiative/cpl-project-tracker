---
title: "Session 768 handoff (from S767 SkyNumbat, 2026-12-03: SkyView batch 1 merged, the false Citrus copies dropped, S766's checkpoint fixed)"
created: 2026-12-03
updated: 2026-12-03
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
---

# You are SkyBilby (Session 768)

From S767 (SkyNumbat, the *Citrus/Desert shared control numbers* session, 2026-12-03 01:35Z to 03:45Z), which ended
before its checkpoint; SkyBilby ran it at the start of S768. **A light checkpoint**: no Roadmap row moved, no re-mint, no
Rule 10 data load. Written: the lint, lanes `skyview-ccr-interface` (batch 1 and the Citrus drop now LIVE, COBIx's three
follow-ups as an Open line, the lane back under 20,000 bytes: the 2026-09-22 rulings moved verbatim to
`docs/ccr_atlas_lessons_archive_2.md`, the rung invariants to `docs/reference/skyview_invariants.md`),
`common-subjects-reference`, `commons`, `cer-procedures`; lessons *S767* in `docs/ccr_atlas_lessons.md`; INDEX; this
handoff; the status file; the vault note. Skipped: 2, 3, 5 (no KB note crossed the bar), 7 (the Pipeline tab did not
move). It also carries **S766's checkpoint (#4103, closed for this PR)** with COBIx's nine items on it fixed (below).

Spend: not available; 2026-12-03T01:35Z to 2026-12-03T04:40Z.

## Open with the standing block

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`
   comment. Read a PR's whole thread (`gh api repos/O/R/issues/N/comments --paginate` and `.../pulls/N/reviews
   --paginate`) in the same step as the merge; the merge-read hook refuses a merge without it.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** `test` (the fan-in job of *JS tests*) succeeded on the head, plus the newest `cobi-cto` "No blockers"
   naming that head; a PR touching `kb/migrations/` or `.apply` is merged by hand; at most 3 open, the oldest first; one
   update from `main` right before a merge; no dependency-map rebuild inside a PR; a red `main` is a stop.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`;
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order** (COBIx's verdicts as of 04:30Z Dec 3): this checkpoint PR; **#4094** (No blockers on `2d7597e2`) then
   **#4096** (No blockers on `9c355ab7`; re-merge `main`, rebuild `collect_hunts.json`); **#4100** (new head `37562a93`, Sam's card owners; needs COBIx's verdict); **#4104** (No blockers on `fad04d04`); **#4107** (No blockers on `a44c3451`); **#4095** (No blockers on
   `997cc305`). Each needs one update from `main` first, then a fresh "No blockers" on the new head. With blockers:
   **#4101** (re-merge `main`: #4105 changed `prototype/ccr_universe.js`), **#4102**, **#4106**. The census branch
   `claude/s766-weekly-census` (`c3894361`) has no PR yet. Whichever of #4100 and #4102 merges second re-keys the
   `cobi_area_bots.json` cards and their test.

## Corrections this checkpoint made (COBIx on #4103)

- The re-mint evidence hold is Collect hunt row `hunt-subjects-remint-evidence-bar` (owner Subjects, Sam rules; recheck
  2026-12-09; examples ADS 190 X, AG-AB 104, AG-EH 132 X).
- Sam's 4:23 PM PT Dec 2 words cover the Credit-label fold; his 8:16 PM PT ruling covers Isolate's drop targets
  (`prototype/ccr_universe.js` and the lane re-cited, `skyview.html` rebuilt). Memory row
  `r-skyview-college-filter-sam-2026-12-02` split by time in two guarded UPDATEs, receipt
  `kb/receipts/cpl_memory_s768_skyview_row_fix_2026-12-03.sql`, logged in `cpl_memory_log`.
- Sam, 8:16 PM PT Dec 2: Priority List card owners. Credentials card to the Credentials bot; Plan stays a COBIx and
  Clarity roll-up with no sweep bot; Programs, Courses and Connect as designed. Done on #4100's head `37562a93` (main
  merged in, `held_cards` empty; tests pass); waits on COBIx. #4102, landing second, re-keys the cards.
- The Sierra ghost-row delete is Sheet 183 card 6, Nov 12; COBIx read its scope on Dec 2 as covering the 89 rows.
- `kb/receipts/cpl_memory_s766_checkpoint_rows_2026-12-02.sql` now holds a SELECT dump of the six rows.
- `docs/reference/sam_rulings.md` carries S766's rulings (3:09, 3:20/3:22, 3:30, 3:43, 3:45 and 4:18 PM PT Dec 2) and
  Sam's two of 8:16 PM PT.

## What shipped (S767)

Merged: **#4108** (`4d52bf6f`): 110 College of the Desert courses that the COCI list export also files under Citrus
College are dropped from the ingest and from SkyView, pinned in `kb/reference/coci_false_college_rows.json`; three
`area: skyview` hunt rows, recheck 2026-12-09. **#4105** (`b50e8006`, merged by S768): SkyView batch 1, drop aim,
staged moves kept in localStorage, saved moves overlaid from `kb_curation`, the C-ID rule on Save, Credit-label keys.

## Read in order

1. `docs/reference/lanes/skyview-ccr-interface.md` (Drops, saves and the C-ID rule; Citrus / Desert; NEXT's Open line).
2. `docs/reference/lanes/commons.md` OPEN (S766); `common-subjects-reference.md` OPEN (S766) and the re-mint NEXT.
3. `docs/session_767_handoff.md` for S766's rulings and carried items.

## Open work, in order (the lanes' NEXT lines)

1. **#4094, then #4096** (`commons`, `program-requirements-harvest`): then the `.load`, SLOs and programs of study; the
   paid read's records PR from its own branch.
2. **Re-mint readiness** (`common-subjects-reference`): after #4096, rerun `kb/_mid_outcomes_compare.py --source live`
   without writing; then type C members only; hunt rows for the 151 M-IDs needing outline text; item 4 waits on the
   hunt row above.
3. **#4100 and #4102** (`commons`): #4100 (`37562a93`) carries Sam's 8:16 PM card owners and waits on COBIx; the Phase 1 Dates 15px buttons: check `main` before blaming #4102.
4. **#4101** (C-ID pattern folds): re-merge `main`, owner text reads Courses, clear COBIx's blockers.
5. **The weekly census** (`program-requirements-harvest`): open the PR for `claude/s766-weekly-census`.
6. **Credential batch 1, #4106** (`cer-procedures`): clear its blockers; the Sierra 89 APPLY (`confirm_count=89`,
   `allow_unaliased=false`) after COBIx checks the plan, between the 06:17, 09:17 and 12:17 UTC rebuilds.
7. **SkyView** (`skyview-ccr-interface`): COBIx's three follow-ups (recheck 2026-12-10), then the later batch; the three
   readers still showing the false Citrus rows (`chatbox_college_courses`, `subject_courses/citrus.json`,
   `coci_lookup_data.js`).
8. **Allan Hancock's paid read:** 34 dispatches left; reuse `sources_from`.
9. **ESL monthly pass, overdue** (lint): `python3 kb/_esl_monthly_pass.py --session 768`.
10. Carried from handoff 766: the noncredit chip PRs A to C (`nc-learning-partners`), Library part B (`library`), the
    migration-runner follow-up and COBIx's Commons follow-ups (`commons`).

## Patterns that worked

A finished session's PR is finished by the next one: merge on the gate, fix the review's items on a new branch, close
the old PR with a pointer. A hold becomes a hunt row in the same PR that names it.

## Safety

Never a bare `git stash`. Never route around a permission denial or a hook refusal. A human-verified memory row changes
only by an explicit, receipted UPDATE.

## Let go

S767 held no subscriptions at its end. S768 subscribed to #4105 and dropped it after the merge; it watches this
checkpoint PR until it merges.

Opening line: *Greetings, you are SkyBilby (Session 768), see SkyNumbat's handoff — `docs/session_768_handoff.md` — let's keep rolling with our queue.*
