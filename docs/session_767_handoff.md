---
title: "Session 767 handoff (from S766 SkyQuoll, 2026-12-02: Priority List marks, SkyView's college filter, C-ID pattern folds, the weekly census)"
created: 2026-12-03
updated: 2026-12-03
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_773_handoff.md
---

# You are SkyNumbat (Session 767)

From S766 (SkyQuoll), Sam's plain session of 2026-12-02. **A full checkpoint** (the run wrote a Rule 10 data receipt):
the lint, lanes `skyview-ccr-interface`, `commons`, `program-requirements-harvest`, `cer-procedures` and
`common-subjects-reference` (each under 20,000 bytes; retired text moved verbatim to the new `docs/roadmap_archive_9.md`),
lessons *S766* in `docs/commons_lessons.md`, INDEX, this handoff, the memory receipt. Skipped: 2 and 3 (no KB-structure or
user-facing README change), 5 (no KB note crossed the bar), 7 (the Pipeline tab did not move). Steps 10 and 11 are the
conductor's (rows applied live, receipt `kb/receipts/cpl_memory_s766_checkpoint_rows_2026-12-02.sql`); step 12's
headline, harvest row and `get_trigger` are the conductor's too, so the status files were not restamped here.

Spend: not available; 2026-12-02T19:00Z to 2026-12-03T01:00Z.

## Open with the standing block

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`
   comment. Read a PR's whole thread (`gh api repos/O/R/issues/N/comments --paginate`) before a merge, in a separate call
   within 3 minutes of it.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** green `test` plus the newest `cobi-cto` "No blockers" naming the head; a PR touching `kb/migrations/`
   or `.apply` is merged by hand; at most 3 open, the oldest first; one update from `main` right before a merge; no
   dependency-map rebuild inside a PR; a red `main` is a stop.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`;
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order:** #4094 then #4096 (re-merge `main`, rebuild `collect_hunts.json`); #4100; #4101 after SkyView batch 1
   coordination; the census PR (`claude/s766-weekly-census`); #4102 (the CDC bottom bar); the Credential Catalog
   clear fix (`claude/s766-adopt-clear-status`: clearing Credit status shows every status again; `adopt.js` and
   `tests/public_adopt.test.js` only; Sam reported it 4:35 PM PT Dec 2, COBIx reproduced it), then credential batch 1
   (`claude/s766-credential-cleanup-1`), which re-merges `main` first because both edit `adopt.js`; SkyView batch 1 (`claude/s766-skyview-batch1`). Whichever of #4100 and #4102 merges
   second re-keys the `cobi_area_bots.json` cards and their test.

## Sam's rulings this run (all 2026-12-02, PT; rows in the receipt above)

- 3:09 PM: Kinesiology M1656 to Health (C-ID PH 100), M1806 stays Kinesiology (C-ID PH 107) (`r-kine-m1656-m1806-sam-2026-12-02`).
- 3:20 and 3:22 PM: Priority List marks, "Sam acted on this M-D-YY", the rebuilt prompt after he acts (`r-priority-list-marks-sam-2026-12-02`).
- 3:30 PM: College Data Collection as a Commons bottom bar (`r-cdc-bottom-bar-sam-2026-12-02`).
- 3:35 PM, approved 4:18 PM: the C-ID pattern-fold rule (`r-cid-pattern-fold-sam-2026-12-02`).
- 3:43 PM: a weekly outline census, no wait to Dec 9 (`r-weekly-outline-census-sam-2026-12-02`).
- 3:45 PM: SkyView's college filter over courses and exhibits, Highlight default and Isolate, mode in the URL; 4:23 PM: the
  Credit-label fold (`r-skyview-college-filter-sam-2026-12-02`). 8:16 PM: Isolate's drop targets stay drawn,
  faded, while a course is carried.
- Nov 12 (Sheet 183 card 6, receipt `chatbox_ghost_delete_2026-11-12T13-37-23Z`): the ghost-row delete; COBIx read on Dec 2
  that its scope covers Sierra's 89 ghost rows (`r-sierra-ghost-delete-89-sam-2026-12-02`).

## What shipped

Merged: #4097 (S765 checkpoint), #4098 (Kinesiology doubt page fixes, Priority List three-pillar marks, `1b149980`),
#4099 (SkyView college filter, `f03b5373`). Live data write: 7 INSERT-only `kb_curation` rows, cohort
`sam-rulings-s766@bot`, receipt `kb/receipts/sam_rulings_kine_doubt_2026-12-02_s766.sql`.

## Read in order

1. `docs/reference/lanes/commons.md` *LIVE (S766)* and *OPEN (S766)*; `common-subjects-reference.md` *OPEN (S766)* and the
   re-mint readiness NEXT; `program-requirements-harvest.md` *S766's posts*; `cer-procedures.md` *IN FLIGHT (S766)*;
   `skyview-ccr-interface.md` NEXT.
2. `docs/commons_lessons.md`, *S766*; `docs/session_766_handoff.md` for carried items.

## Open work, in order (the lanes' NEXT lines)

1. **#4094** (head `2d7597e2`, programs item 1; paid-read hunt row): COBIx "No blockers" 00:50Z 2026-12-03; then **#4096** (head `9c355ab7`,
   Mt. SAC outlines; `cor_still_needed` binds everywhere), then the `.load`, SLOs and programs of study (`commons`).
2. **Re-mint readiness** (`common-subjects-reference`): rerun `kb/_mid_outcomes_compare.py --source live` after #4096
   (expect ready 259 to 280); then items 2 and 3 (type C members only; hunt rows for 151 M-IDs); item 4 held for Sam.
3. **#4100** (priority items built on main; COBIx "No blockers" 01:27Z 2026-12-03) and **#4102** (the CDC bar, draft, head
   `31833af7`; goal keys `bar.catalogs`, `bar.programs`, `bar.outlines`). a11y: the Phase 1 Dates row buttons at 15px also
   fail on `commons-front-open` and `commons-fold`; check `main` before blaming #4102.
4. **#4101** (C-ID pattern folds, head `84d9af1c`): on its next push the owner text reads Courses; COBIx names bar P's 259.
5. **The weekly census** (`program-requirements-harvest`): run 46997695085 in progress; the PR opens after it commits back.
6. **Credential batch 1** (`cer-procedures`): the Sierra 89 APPLY (`confirm_count=89`, `allow_unaliased=false`) is the
   conductor's after COBIx checks the plan, between the 06:17, 09:17 and 12:17 UTC rebuilds.
7. **SkyView batch 1, then the later batch** (`skyview-ccr-interface`).
8. **Allan Hancock's paid read:** 34 dispatches at about 2 hours each; reuse `sources_from`.
9. **ESL monthly pass, overdue** (lint: 35 days): `python3 kb/_esl_monthly_pass.py --session 767`.
10. Carried from handoff 766 (untouched this run, so their NEXT lines stand as written): the noncredit chip PRs A to C
    (`nc-learning-partners`), Library part A #4095 and part B (`library`), the migration-runner follow-up and COBIx's
    Commons follow-ups (`commons`).

## Patterns that worked

Carry a listed card until a person rules. Give a recheck a scheduled cause. A paid read on a sibling branch. Workers in
their own worktrees, one concern per branch.

## Safety

Never a bare `git stash` (the stack is shared across worktrees). Never route around a permission denial. A Rule 10 write
is add-only with a declared max and a cohort receipt.

## Let go

This session dropped every PR subscription and its check-in at sign-off (the conductor does it) and holds no artifact
watch. Re-subscribe to #4094, #4096, #4100, #4101, #4102 and the branches `claude/s766-weekly-census`,
`claude/s766-credential-cleanup-1`, `claude/s766-adopt-clear-status` and `claude/s766-skyview-batch1` as their PRs open.

Opening line: *Greetings, you are SkyNumbat (Session 767), see SkyQuoll's handoff — `docs/session_767_handoff.md` — let's keep rolling with our queue.*
