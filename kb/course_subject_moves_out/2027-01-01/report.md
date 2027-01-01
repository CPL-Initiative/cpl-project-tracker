# The 551 courses: the apply, dry run

Sam, typed in session on January 1, 2027, 8:13 AM Pacific: "Move all 551" (r-move-551-courses-at-next-renumbering-sam-2027-01-01).

| Route | Plan | Now |
|---|---|---|
| recode | 288 | 288 |
| join | 8 | 8 |
| mint | 222 | 222 |
| stays | 33 | 33 |

- 294 common courses take another number (265 re-coded whole, 29 earlier cards that stand again). 107 new homes take a number of their own.
- 236 live rows: 3 repoint, 66 release, 157 course, 9 bulk approval, 1 also listed.
- Courses a person has placed by hand since: none.
- Courses off the list that move with a common course a ruling moves whole: 9 with ARCH M1009 Advanced AutoCAD; 2 with EDTC M1002 Adobe Illustrator Overview.
- Credit records that follow a course that leaves by itself: 10 of 13. The other 3 name another course and stay.
- Common courses that keep an entry and no credit record: HLTH M1033, HUMA M1057, INDT M1032, INDT M1040, INDT M1094, WELD M1181, WELD M9012, WELD M9046. `kb/_identities_rebuild.py --drop-orphans` drops an entry, with a ruling.

## Against the committed plan

No difference.

## The land, in this order

1. After the night's build is done (its last start is 12:17 UTC): file the live rulings (the playbook's first step). Run `--select` on the live table and save its value as READ.json. `python3 kb/_course_subject_moves.py --plan --live READ.json`, then its `--dry-run --tmp DIR`; then this file with `--fresh-read READ.json`; commit. Then `--apply --fresh-read READ.json`, and commit every file it changed in one commit.
2. Add this map to the count in `tests/honors_of_test.py`, run `scripts/check_generated.sh` and refresh what it names.
3. COBIx reviews that pull request. Read the live rows again; when the read differs, start at 1.
4. The merge. Its `kb/migrations/.apply` names `kb/migrations/2027-01-01_s881_move_551_courses.sql`, which must read applied before the next step.
5. `supabase-rekey.yml` with `alias_map_path=kb/course_subject_moves_out/2027-01-01/alias_map.json`.
6. `daily-dashboard.yml`, then `credential-catalog-sync.yml` (the live copy of the credit records), then `python3 kb/_build_cid_pattern_folds.py --refresh`, then `done_when` of `kb/course_subject_moves_out/2027-01-01/receipt.json` on the live table.

Steps 4 to 6 end before 06:17 UTC, the next build's first start.

## The undo, in this order

1. `supabase-rekey.yml` with `alias_map_path=kb/course_subject_moves_out/2027-01-01/undo_rekey_map.json`.
2. `kb/migrations/2027-01-01_s881_move_551_courses_rollback.sql`, through `kb/migrations/.apply`.
3. `python3 kb/_course_subject_moves_apply.py --undo`, one commit. When a build has run since, the undo names the files that moved and writes nothing: revert the land's commit instead.
4. `daily-dashboard.yml`, then `credential-catalog-sync.yml`.
