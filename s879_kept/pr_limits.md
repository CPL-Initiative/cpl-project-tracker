## What changes
A daily limit on the rows three public forms add: *Add a credential* (200 a day), *Ask us to prioritize this credential* (500 a day) and the rating of a Sierra answer (1,000 a day). The limits sit far above what people send: the two credential forms have filled no day yet, and the most ratings in one day are 57.

- **One trigger function, `rows_in_a_day()`, on the three tables.** It runs after a new row, counts the last 24 hours by `created_at`, and refuses the row past the limit with 429 and plain words. A changed rating is an update, so it still saves on a full day.
- **The two credential forms say what to do:** *Today's additions are full. Send it again tomorrow.* What a person typed stays in the form.
- **Nothing else moves.** The three forms' own functions, their checks, every permission and every row stay as they are. EXECUTE on the new function is revoked from public, anon and authenticated.
- **Undo:** `kb/migrations/2026-12-26_s879_form_day_limits_rollback.sql` takes the three triggers and the function away and touches no row.

It serves Sam's ruling of Dec 26 that upkeep of this kind goes first (`docs/reference/sam_rulings.md`), and it applies by itself from `main` once this merges (`kb/migrations/.apply`).

## Checks
- `tests/form_day_limits_sql_proof.py`, 19 checks in a throwaway Postgres, now a step of the JS tests: the row at the limit is taken and the next refused with 429; yesterday's rows free their place; one full table stops no other; a changed rating saves on a full day; a form's own check still answers first; no visitor may call the function; the undo leaves no trace and every row.
- `public_adopt` 143 and `credential_submissions` 35 (one new check each): a full day says to come back tomorrow and keeps the form.
- Every test that names a changed file: 35 files, none red. Dry run of the apply: DRY_HERE

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01Rvwe2X6Dpxyt5JzuMAcusJ
