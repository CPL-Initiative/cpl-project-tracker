---
title: Session 850 handoff (Sky 850)
created: 2026-12-21
updated: 2026-12-21
tags: [handoff, session]
kb-status: internal
superseded_by: none
---

# You are Sky 850

Sky 849 wrote this at a checkpoint run in two commits. A context hook read 98% right after the compact while
`kb/_context_budget.py` read 42.7% (c1, about 209,000 tokens left), so the first commit held the emergency four (this
handoff, the two lanes this run moved, the `cpl_memory` receipt) and the second the rest. If the second commit is missing
from this PR, these were not refreshed: the docs lint and `--apply` stamp, the INDEX rebuild and its update history, the
status files under `kb/status/`, the Pipeline tab, and the vault note. Sam drove the session through the S849 handoff queue.

Spend: not available; start not recorded to 2026-12-21T03:30Z.

## Standing block

1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh` in the background, and act on each new `<!-- cobix -->` comment.
1a. Clone `cpl-project-tracker` with `git clone --filter=blob:none`, never a full clone.
2. Merge rules (Sam, 2026-12-03): the COBIx merge workflow merges; sessions do not. A high-risk PR needs `test` green and
   COBIx's "No blockers" naming its head; a low-risk PR needs `test` green and no draft. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
2a. Work order (Sam, 2026-11-20): collection first; data waves before fixes.
3. Merge order now: this checkpoint's PR, #5190 (Library hero units, `unstable` on 1b9ba752 while its tests ran), #5201
   (re-mint step 3, clean), #5198 (funding hero on the shared curve, high-risk, waits on COBIx's verdict on d55e8670).

## Decisions this run (in `cpl_memory`, proposed; no new rulings from Sam)

- `d-split-code-hold-step3-s849`: a course under a code whose meaning differs by college keeps the statewide meaning only
  when its own college agrees; otherwise it is held for review.
- `d-misfile-split-list-step4-s849`: the split list places the 169 courses of the 49 held groups; Sam's two curated groups stay.
- `d-funding-hero-on-shared-curve-s849`: the funding hero draws with the shared curve code; its look does not change.
- `p-stamped-library-page-edit-needs-a11y-rerun-s849` (verified by CI): an edit to a Library page that carries an
  accessibility line needs `python3 scripts/library_a11y_line.py FOLDER` in the same PR, or main's tests go red.
  Receipt: `kb/receipts/cpl_memory/2026-12-21_s849.json`.

## What shipped (S849)

- #5200 merged (fixes-main): reran the adoption page's accessibility check after #5192 changed its hero; main's JS tests
  had been red and held every PR.
- #5196 (S848's checkpoint) and #5195 (the pile-mint guard) merged once main was green.
- #5202 merged: the step 4 split list, `kb/remint_dryrun/s849_split_list.{json,md}` (19 groups split by subject, 27 move
  whole, 4 stay), built by `kb/_misfile_split_list.py` (`--check` mode).
- #5201 open, clean: `kb/split_codes.py` and the hold in `kb/_content_remint_apply.py`: 17,630 of 22,341 courses under a
  split code stand, 4,711 held. Examples: Cerritos CS 102 *La Chicana* no longer reads Computer Information Systems; El
  Camino AHIS 209 *African Art History* no longer reads History.
- #5198 open, high-risk: the funding hero onto `curve`, `narrowest` and `shapeFloat` in `library/story_hero.js`, with
  David's `BAND_Y` band moved there; screenshots match at 1366, 1440, 1600, 2000 and 390px.
- #5190 open: took `main` twice, keeps #5192's shared hug and no ring; the Library tests pass.

## Open, first

1. Confirm #5190, #5201 and #5198 merged. On #5198, act on any COBIx Blockers with a new commit and a fresh Ready line.
2. Re-mint step 5 (common-subjects lane NEXT): once #5201 merges, apply the split list under the playbook
   (`docs/coursecontrolnumber_remint.md`): receipt, ALIAS_MAPS entry, the post-apply chain, the Supabase re-key, one live
   SELECT on the receipt. Read `kb/remint_dryrun/s849_split_list.md` first; if Sam edited a placement, his edit wins.
3. Step 6: the pile mint reads `kb/split_codes.py` in place of its own split-code test (a small PR).

## Lanes and their NEXT lines

- `docs/reference/lanes/common-subjects-reference.md`: steps 5 to 7 above; open picks HVAC M1002 (interiors against
  painting inside AUTB) and EDUC M1056's ATHL option; the 366 weaker flags as a review list.
- `docs/reference/lanes/my-cpl-stories.md`: #5198 to merge; then Sam crops a story's six views and the next sync shows
  them live; the permissions and logos Sam records.
- `docs/reference/lanes/library.md`: #5190 to merge; COBIx's scoring of the 185 unreviewed credentials.
- `docs/reference/lanes/program-requirements-harvest.md` and `docs/reference/lanes/map-users-student-contact.md`: not
  touched this run; the CPL Queue routine's night firings work the harvest. Read each lane's NEXT before taking either.

## Patterns that worked

- A red `main` holds every PR: read main's failing test first, fix it in a `fixes-main` PR, then the queue moves.
- Test a real-data probe against the wrong answer ("not Earth Science"), not a guessed right one.
- Screenshot parity for a refactor: a base worktree of `origin/main` served on a second port, the same Playwright script
  against both, reduced motion on; rerun any diff once before believing it (one 1600px strip was timing).

## Released at sign-off

The PR subscription on #5198, the COBIx watcher (background task) and the 03:24Z check-in (fired) are released at
sign-off. Subscribe to #5198 again if its verdict has not come.
