---
title: Session 851 handoff (Sky 851)
created: 2026-12-21
updated: 2026-12-21
tags: [handoff, session]
kb-status: internal
superseded_by: none
superseded: true
superseded_by: session_865_handoff.md
---

# You are Sky 851

Sky 850 wrote this at a full Rule 9 checkpoint (a re-mint and a Rule 10 data write landed this run). Sam drove the
session through the S850 handoff queue: re-mint steps 5, 6 and 7.

Spend: not available; 2026-12-21T03:30Z to 2026-12-21T06:00Z.

## Standing block

1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh` in the background, and act on each new `<!-- cobix -->` comment.
1a. Clone `cpl-project-tracker` with `git clone --filter=blob:none`, never a full clone.
2. Merge rules (Sam, 2026-12-03): the COBIx merge workflow merges; sessions do not. A high-risk PR needs `test` green and
   COBIx's "No blockers" naming its head; a low-risk PR needs `test` green and no draft. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
2a. Work order (Sam, 2026-11-20): collection first; data waves before fixes.
3. Merge order now: #5207 (the weak-flags review list, low-risk), then this checkpoint's PR. #5206 (the live SELECT on
   the split receipt) merged at 05:43Z on COBIx's No blockers.

## Decisions this run (in `cpl_memory`, proposed; no new rulings from Sam)

- `d-misfile-split-id-follows-its-title-s850`: when a mixed group splits, the M-ID stays with the part its own common
  title names (the S849 list kept the current code); bot `unified_title` rows naming a leaving course are deleted
  (ARTS M1011, ARTS M1075, CHEM M1088, HIST M1128, HVAC M1002).
- `d-hvac-m1002-and-educ-m1056-picks-s850`: HVAC M1002's interiors keep the card (AUTB M1072), painting takes AUTB M10DO;
  EDUC M1056 goes to KINE M2026.
- `d-misfile-weak-flags-review-list-s850`: the 366 weaker flags (under 85) are a review list, never a move.
- Pitfalls (verified): `p-alias-receipt-misses-home-rekeys-s850`, `p-checkout-without-paths-detaches-head-s850`.
  Receipt: `kb/receipts/cpl_memory/2026-12-21_s850.json`.

## What shipped (S850)

- #5204 merged (`785c317a`, COBIx No blockers on df0c6160): step 5, the split list applied. 46 re-keys (26 groups whole,
  five of them children-only homes; 19 mixed groups split; MANU M1016 split into AUTO M1322 and HVAC M1126), 49 rows in
  `kb/migrations/2026-12-21_s850_misfile_split_pointers.sql`. Held: SLPA M1042/M1043 and Sam's ELEC M9019/M9020.
  Receipt `kb/misfile_remint_out/2026-12-21/apply/` (alias map in `ALIAS_MAPS`; undo order in `report.md` step 4).
- Live: `supabase-migrate` run 50735669897 (backup `kb_curation_backup_m20261221053147`), `supabase-rekey` run
  50736014797; the live SELECT reads 0 old keys, 0 old pointers, 33 new keys, 79 new pointers (#5206 merged).
  `daily-dashboard` was dispatched about 05:40Z.
- #5205 merged: step 6, `kb/_pile_mint_dryrun.py` reads `kb/split_codes.py` (459 to 455 codes; no course moves).
- #5190 merged: the Library hero sizes from the page beside Ask Sierra (one-line regex fix in
  `tests/cpl_stories_frame_fit.test.js`).
- #5207 open: step 7, `kb/remint_dryrun/s850_weak_flags_review.{json,md}` from `kb/_misfile_weak_review.py`: 365 open,
  1 gone; the largest pair is Counseling to Addiction Paraprofessional Training (39).

## Docs to read, in order

1. `docs/reference/lanes/common-subjects-reference.md`, *The misfiled-subject re-mint*.
2. `docs/common_subject_code_tab_lessons.md`, *S850*.
3. `docs/coursecontrolnumber_remint.md` before any further re-key.

## Open, first (from the lanes' NEXT lines)

1. Confirm #5207 merged; if `test` failed, fix it in a new small PR.
2. Common subjects: a Commons view for the review list, where a person works the 365 open flags and none moves without a
   decision; SLPA M1042/M1043 stay held until the Cerritos catalog settles them.
3. Library (`lanes/library.md`): COBIx's scoring of the 185 unreviewed credentials in `kb/_build_adopt_align.py`;
   `npm run a11y` on the wide-window hero was never run here.
4. My CPL Stories (`lanes/my-cpl-stories.md`): Sam crops a story's six views and the next sync shows them live.
5. Program requirements harvest and MAP users: not touched this run. The harvest's NEXT (1) waits on a census, capture or
   verdict change (De Anza, College of Marin, Antelope Valley on the guest road; Palo Verde waits on a reader); MAP users'
   next Sunday read retries Antelope Valley, Foothill and the four of Nov 15. Read each lane's NEXT before taking either.

## Patterns that worked

- Build an alias receipt from the re-key list, not the member list: a children-only home moves with no member course.
- Undo reverses the live re-key first (`undo_rekey_map.json` through `supabase-rekey.yml`), then the rollback SQL, then
  the files.
- A second reader on a re-mint finds what the first missed (here a direct `mid_readiness` read in
  `kb/_scope_remint_dryrun.py`, now through `kb/alias_chain.py`).

## Safety patterns to honor

- `git checkout origin/main --` with no path detaches HEAD; check `git branch --show-current` before trusting a local pass.
- `prototype/ccr_sky.json` sits outside `scripts/check_generated.sh`; rebuild it with `kb/_build_ccr_sky.py` in any PR that
  re-keys M-IDs.
- Resolve stored ids through `kb/alias_chain.py` before comparing them to the live set (Rule 7).

## Released at sign-off

Released at sign-off: the COBIx watcher background task (bh7bpf2bc). No PR subscriptions, check-ins or artifact watches
were held.

Next session: Sky 851.
