# Headings filed as learning outcomes: 707 lines in 696 course outlines at 12 colleges

## Goal and why
A course card on CPL Pathways lists a course's learning outcomes. On about 480 Golden West College courses the first "outcome" is the words
*Course Outcomes*: the printed heading was filed as if it were an outcome. A live read on December 29, 2026 (07:05 UTC) found 707 such lines in 696
rows of `public.course_outcomes` (162,173 rows): Golden West 479 first and 5 in the middle (`courseleaf`); College of the Siskiyous 118 middle, 10 last, 1
first (`elumen`, kind `objective`, words like *CSLOs*, *Learning Outcomes*, *SLO:*); College of the Redwoods 48 middle (*Outcomes*); Los Angeles
Southwest 17 middle (*SLO:*); El Camino 10 first, and nothing else in the row (`pdf`, *Outcomes:*); Contra Costa 6 middle; East Los Angeles 4 first
(*COURSE OBJECTIVES*); Victor Valley 2; one each at Long Beach City, Coastline, College of the Desert, Riverside City, Moreno Valley and Norco.
The last three read *outcome.*, the tail of a broken sentence: look before you call it a heading.
It serves Sam's "making sure all the different working parts are working on the CPL pathways" (December 27, 2026) and the collection rule "Fix a wrong
rule at its source, not its mistakes one by one" (CLAUDE.md, *Collection rules*). It also keeps a later scoring run from reading a heading as an outcome.

## Where to work
- Worktree `/tmp/claude-0/s/191517059510/scratchpad/links`, and nowhere else. It is clean and its last pull request has merged. First:
  `git fetch origin main && git checkout -B claude/outcome-headings-s880 origin/main`.
- Scratch files go in `/tmp/claude-0/s/191517059510/scratchpad/headings/`, your scripts in a subfolder, run with `python3 -I` when they read downloaded data.
- Two other helpers write in the worktrees `official` and `synth`; do not write there, nor in `front`, `plo`, `fold`, `notes`.
- Start with: `kb/_course_outcomes_read.py` (the reader), `kb/_course_outcomes_load.py` (its guards, its `fingerprint` and what a second load of the same
  course does), `docs/reference/data_write_rollback.md`, `scripts/supabase_migrate.py` (its docstring: backups, `-- declared-rows:`), and
  `kb/migrations/2026-12-28_s880_mid_titles*.sql` with its receipt as the pattern for a guarded update with an undo.

## What is ruled (do not reopen)
- A data write is a committed migration with a receipt that holds the before-values, and an undo file that restores them. It applies from `main`
  only, after its merge. You apply nothing, dispatch nothing and touch no workflow, `.apply` or `.run` file.
- Nothing drops silently: every changed or removed line is counted, by college and by reason.
- An outcome's own words are never edited. Only a line that is a heading and nothing else leaves a list.
- No paid model read, and no page read from a college's site: the committed read files under `kb/course_outcomes/` and the live table hold all you need.

## Decisions made
1. **One rule, one place**: a small function in the reader (for example `heading_only(text)`) that says whether a line is only a heading, used where the
   reader cleans its lists, so the next read files no such line. Test it against the whole table for false matches first: a real outcome that is short
   must never match. Report right and wrong counts from your own reading of at least 60 lines, the odd ones all.
2. **First and last places**: the heading leaves the list, the rest stays as it is.
3. **Middle of a list**: read at least 10 at the Siskiyous, 5 at the Redwoods, 5 at Los Angeles Southwest and all 6 at Contra Costa first. Where an
   *objective* list names outcomes in the middle, what follows are the course's learning outcomes. If the course's own `slo` row already holds the same
   statements, the lines after the heading leave the objective list with it. If it holds none, they become the `slo` row. If you cannot tell, take
   the heading out alone and count the course as such.
4. **El Camino's 10 rows hold only the heading**: a row with no outcome leaves the table through the same migration, its whole row kept on the receipt.
   Say in the report why the reader found nothing under that heading (its page may print the outcomes in a shape the reader misses).
5. The new `fingerprint` of a changed row comes from the loader's own function, so the next read of the same course finds it unchanged.
6. The update is guarded: it changes a row only where its `outcomes` still equal the value read. One run of the migration, its undo, then the
   migration again, must be shown on a local copy (`python3 scripts/supabase_migrate.py --trigger … --dry` if the tool allows it, or your own small
   Postgres if one is installed; otherwise say plainly that it was not run).
7. The built files that carry these words (`git grep` on `main`: `kb/cpl_ai/`, `library/adopt/`, `unified_courses_details.js`): count them and name the
   step that rebuilds each. Change none by hand.

## The database
Read it with `mcp__Supabase__execute_sql`, project `hvuwhnbuahrtptokpqfh`, SELECT only, never a write and never `pg_sleep`; the guard also refuses a statement
that holds the word *replace* (`regexp_replace` passes). If a call is refused, write the SELECT in your report and go on with the rest.

## Tests that guard it
In `tests/course_outcomes_read_test.py` or a new file named in the same workflow step: each heading form found is dropped, five real short outcomes are kept, a
list in the middle is split as decided, and the test fails when the rule is taken out. A new test file must run in a pull-request step
(`tests/every_test_runs_test.py`). Run the `course_outcomes_*` tests, `python3 kb/_build_docs_index.py --check`, and
`CPL_VAULT_ROOT=/home/user/CPLBrain timeout 500 bash scripts/check_generated.sh` before the push.

## Limits
- A guard's, hook's or permission check's refusal is reported in your words, never got around: no split names, no encoded values, no other tool for the
  same act. Delete nothing you did not create.
- Four processors, two other helpers: look at `/proc/loadavg` before a long run and split slow commands.
- Public repository: no email address, no person's name, no model name, nothing about security or privacy gaps, American spelling, plain active
  words. Commit messages end with
  `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01Rvwe2UaMAdgvtiW7Xsxb43`.
- Open one **draft** pull request (`gh api -X POST repos/cpl-initiative/cpl-project-tracker/pulls …`; `gh pr` does not work here) with what changes, the counts by
  college, two courses before and after, the tests and the undo. Its text ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)` and the
  session link. Add no `.apply` file: I open that one after the merge. Do not mark it ready, comment or merge.
- Commit and push after each finished part.

## The report (at most 250 words)
The pull request and head sha; rows changed, removed and added, by college; right and wrong counts of the rule; what follows the middle headings, with one
example; why El Camino's ten were empty; which built files need a rebuild; what you could not do or run.
