# Refile patch, Dec 15, 2026 rulings (staged, not loaded)

Read from main 99059e28880e52fd3c2e442861967d1c537ccd3a. Nothing is applied. Local subject codes are untouched: every row changes only the common code a college's code reads.

## Rulings (owner, Dec 15, 4:46 PM PT, relayed)
- "Yes, refile to KINE": PE, PEDS to KINE. 30 rows, 1,530 courses (1,519 credit, 11 noncredit).
- "Yes, all three": Antelope Valley CA to ITIS (23 courses), Madera PLS, LEGL to HORT (16), Modesto PLSC, POLS to HORT (11). 3 rows, 50 courses.
- "Yes, ETHN": CHICANO already reads ETHN at all 9 colleges (101 courses), so no row is staged. See excluded.json.
- Total staged: 33 rows, 1,580 courses.

## Files
- refile.json / refile.sql: one kb_curation subject_decision row per college and local code, key SUBJ:<slug>|<local code>|credit, same shape as kb/migrations/2026-12-11_s793_subjects_musc_moves.sql. decided_by "Sam", cohort reviewer_email subjects-refile-20261215@bot. Skyline, College of San Mateo and Cañada print the code as P.E., so their keys use P.E.
- undo.json / undo.sql: deletes only this cohort's 33 rows. None of these keys holds a college save today, so deleting them restores the prior values (statewide filing for PE, PLS, PLSC; no common code for Antelope Valley CA).
- receipts.csv: per row, old and new common code, courses, the PLO program and outcome line where one exists, MQ basis, the owner's words, unfold counts.
- excluded.json: rows left out, with reasons.

## Load
Review, then load refile.sql through the migration runner as the MUSC moves were loaded (INSERT only, ON CONFLICT DO NOTHING). Read back: cohort_rows 33. A key a person saved first keeps their row and is named as skipped.

## Undo
Run undo.sql after a live read; hold out any row changed since the apply.

## Notes for the load
- Antelope Valley CA: the ruling says "from CULN", but the live college row has no common code. CA is on the subject map's deliberately-unmapped list, so the statewide CA filing (CULN) does not reach it. The row sets ITIS from none.
- Noncredit: 11 PE courses (Reedley 8, Allan Hancock, Redwoods, Contra Costa 1 each) and 1 Antelope Valley CA course are noncredit. As in the MUSC moves, only the credit band is written, so these stay as they are.
- Orange Coast PE is catalog-only with 0 state-list courses and is not one of the 30.

## Unfold-rule impact (check before applying)
Under the approved Dec 10 rule, a course whose ruled recode moves it to a different discipline than its merged M-ID gets a new id under the new common code, the old id is aliased and never reused, and it waits in "awaiting re-mint". Top-500, pinned-ready and C-ID/CCN M-IDs are exempt. Counts below are credit courses sitting in an M-ID; exemptions are not applied, so they are upper bounds.

| Ruling | Credit courses in an M-ID whose prefix differs from the new code | ... whose M-ID discipline differs from the new code |
|---|---|---|
| PE to KINE | 412 | 148 |
| Antelope Valley CA to ITIS | 5 | 5 |
| Madera PLS to HORT | 15 | 15 |
| Modesto PLSC to HORT | 10 | 10 |

For PE the prefix count is larger because many ATHL ids carry the Kinesiology discipline (KINE). The discipline count is the one the rule uses. Run kb/_subject_unfold.py style dry run for the fates (exempt, held, unfold) before any unfold.
