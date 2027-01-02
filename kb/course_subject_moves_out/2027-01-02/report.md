# The ruled courses: the apply, applied

Sam, typed in session on January 1, 2027, 4:32 PM Pacific: "y to all 551 as recommended!" (r-move-551-as-recommended-by-kind-sam-2027-01-01); 6:20 PM Pacific: "Yes follow my Dec answers" (r-three-551-courses-follow-december-answers-sam-2027-01-01); 3:30 PM Pacific: "put all nurse aide courses under health care ancillaries" (r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01).

| Route | Plan | Now |
|---|---|---|
| recode | 734 | 734 |
| join | 15 | 15 |
| mint | 149 | 149 |
| stays | 0 | 0 |

- 403 common courses take another number (389 re-coded whole, 14 earlier cards that stand again). 35 new homes take a number of their own.
- 331 live rows: 32 repoint, 35 release, 3 fold, 74 course, 43 bulk approval, 144 also listed.
- Courses a person has placed by hand since: none.
- Classes that joined since the ruling and move with their whole common course: none.
- Credit records that follow a course that leaves by itself: 1 of 2. The other 1 name another course and stay.
- Common courses that take the title of the larger group that joins them: HTEC M10DS, Medical Assisting: Clinical, from Clinical Medical Assisting; BSOT M10QB, Word Processing, from Word Processing - Word.
- Common courses that keep an entry and no credit record: WELD M9012. `kb/_identities_rebuild.py --drop-orphans` drops an entry, with a ruling.

## Against the committed plan

No difference.

## The land, in this order

1. After the night's build is done (its last start is 12:17 UTC): file the live rulings (the playbook's first step). Run `--select` on the live table and save its value as READ.json. `python3 kb/_course_subject_moves.py --plan --live READ.json`, then its `--dry-run --tmp DIR`; then this file with `--fresh-read READ.json`; commit. Then `--apply --fresh-read READ.json`, and commit every file it changed in one commit.
2. Add this map to the count in `tests/honors_of_test.py`, run `scripts/check_generated.sh` and refresh what it names.
3. COBIx reviews that pull request. Just before the merge run `before_the_merge` of `kb/course_subject_moves_out/2027-01-02/receipt.json`; when its answer is not the one written there, start at 1.
4. The merge. Then a second pull request writes `kb/migrations/2027-01-02_s881_move_551_courses.sql` in `kb/migrations/.apply`; its receipt must read applied before the next step.
5. `supabase-rekey.yml` with `alias_map_path=kb/course_subject_moves_out/2027-01-02/alias_map.json`.
6. `daily-dashboard.yml`, then `credential-catalog-sync.yml` (the live copy of the credit records), then `python3 kb/_build_cid_pattern_folds.py --refresh`, then `done_when` of `kb/course_subject_moves_out/2027-01-02/receipt.json` on the live table.

Steps 4 to 6 end before 06:17 UTC, the next build's first start.

## The undo, in this order

1. `supabase-rekey.yml` with `alias_map_path=kb/course_subject_moves_out/2027-01-02/undo_rekey_map.json`.
2. `kb/migrations/2027-01-02_s881_move_551_courses_rollback.sql`, through `kb/migrations/.apply`.
3. `python3 kb/_course_subject_moves_apply.py --undo`, one commit. When a build has run since, the undo names the files that moved and writes nothing: revert the land's commit instead.
4. `daily-dashboard.yml`, then `credential-catalog-sync.yml`.
