# Programs with no catalog record: Pasadena (33), San Jose City (33), College of the Canyons (30) and Shasta (29)

## Goal and why
Sam, December 26, 2026 (relayed): *"... I would like to make another run at the missing pieces of our college collections next.
Maybe there are untried options to get the remaining catalog data and cors data needed as well as new procedures ..."*
About 1,759 active programs on the state's list have no catalog record in COBI. Eight colleges were answered one by one (#5651, #5700,
#5716, #5722). You do the next four by the same way: **every active program with no record gets one verdict, and each one the current
catalog prints gets a record.** One college at a time, in this order: Pasadena, San Jose City, College of the Canyons, Shasta.
Push after each college, so nothing is lost if you stop.

## Where to work
- Worktree `/tmp/claude-0/s/191517059510/scratchpad/synth` (yours alone; clean). Start with
  `git fetch origin main && git checkout -B claude/missing-records-6-s880 origin/main`. Stay in it. Scratch files go in
  `/tmp/claude-0/s/191517059510/scratchpad/missing5/`. Never write in any other worktree; other helpers are at work.
- Read first: `docs/plans/missing_pieces_run_plan.md` (step 3), #5722's text and its files (`gh api
  repos/cpl-initiative/cpl-project-tracker/pulls/5722` and `/files`; it is the newest worked example, copy its shape), COBIx's comment on it
  (its first note: a new record whose catalog prints no outcomes gets a rechecks row in `kb/program_outcomes_leads.json`; do it here for your
  records; San Diego's 13 are the first helper's), the docstrings of `kb/_program_requirements_hand_filed.py`, `kb/_catalog_check_round.py`,
  `kb/_program_confidence_bar.py` (`not_in_catalog_round`, `catalog_checks`), `kb/_reader_page_checks.py`,
  `.github/workflows/college-page-read.yml` (the page reader: a push of a `kb/college_reads/*.json` request to a `claude/**` branch reads
  pages from a runner), `docs/reference/blocked_sources.md`, `docs/reference/collection_rules.md`, and the notes on these colleges in
  `docs/reference/lanes/program-requirements-harvest.md`. Each of the four has its own catalog: find
  each address in the repository's own files first (`kb/reference/college_collection_paths.json`, the colleges' existing records).

## What is ruled (do not reopen)
- *Load, don't hold*: a record loads with a bare flag and a 0 to 100 confidence. Records under 80 show with a low bar and a flag
  (Sam, December 28: *"Show the 220 programs"*). A program not in the catalog stays Active with a low bar and its flag.
- Current catalog year only (2026-27). Name a missing year; never read an older edition.
- A refusal, a robots.txt rule, a bot check or a sign-in is never routed around, and an archive's copy is the same thing. Write it
  down as found (a tracked row, below) and go on. Never two reads on one
  host at once, and keep the reader's own pace.
- A course code is copied as printed. A record's title and award stay the state's; a different printed title makes it a close match
  (`close_match_verify`), as Skyline's four. General education certificates retired for Cal-GETC are never renamed.
- No paid model read. Pages come through the reader and are parsed by deterministic code or by your own reading; every course code,
  title and outcome in a record must stand in the text the reader printed, and a test proves it (as #5651's does).
- An outline or page that names staff is filed as parsed fields only. Never print an email address. No person's name in any file.
- Units never split an identity. TOP codes never decide a match.

## What to build
1. The list is `/tmp/claude-0/s/191517059510/scratchpad/missing5/live_list.tsv`: the 125 active programs of the four colleges with no row in
   `program_requirement_records`, read from the database on December 29, 2026 at 06:43 UTC. Their titles and awards stand in
   `kb/reference/coci_program_course_file.csv.gz` and the colleges' own files. If you need another live read, hand me one SELECT that returns one
   JSON value and go on with the rest meanwhile; do not call the database yourself.
2. Each program's verdict in `kb/reference/programs/catalog_check_round_s880f_<date>.json`, same shape and words as the first round's
   file, with the page address and the evidence. The readers glob the rounds already; check that yours is read, and that the
   test counts it.
3. A record for each printed program, filed through `kb/_program_requirements_hand_filed.py` as a new batch whose name ends `_missing_6`, with the load lines and
   the one-line undo in its manifest. Outcomes and careers come along where the page prints them.
4. Whatever cannot be read: a tracked row by `python3 kb/hunt_rows.py add <path to the row's JSON file> --by S880` (needs id, area,
   reason, owner, recheck_on, found_on, leaves_when; `reason` a full sentence).
5. While you are in the catalogs: do they print outcomes for programs whose record holds none? Only say what you saw, with two
   examples a college. Do not build it.

## Another helper works beside you
It does Santa Barbara, Orange Coast, Saddleback and College of the Desert on `claude/missing-records-5-s880` (round `s880e`, batch `_missing_5`),
and it touches the same shared files: the batch list in `kb/_program_requirements_hand_filed.py`, `kb/_program_confidence_bar.py`,
`kb/_program_outcomes_add.py`, `kb/program_outcomes_leads.json` and the pinned counts in the tests. Keep your lines there as few as you can and put
them after the last entry; a count that a test pins is computed from the files wherever you can write it so. Do not read or merge its branch: when one
of the two merges first, I settle the other. San Jose City prints its own CPL standing beside each course: say in your report whether the catalog
pages you read show it, with two examples; build nothing for it. Pasadena's outline host did not answer in December (its catalog is another host).

## Tests that guard it
The words test above; the round's test (every program of the four colleges has exactly one verdict, no program twice, the totals add
up); the pinned counts in other tests follow the new records. Run every test file that reads these colleges or the round files
(`grep -rl` for the slugs and the file names in `tests/`). Before a push run `CPL_VAULT_ROOT=/home/user/CPLBrain nice -n 10 bash
scripts/check_generated.sh` once (it takes some minutes; run it in the background with a log).

## Limits
- The computer is shared: run at most one heavy command at a time, with `nice -n 10`, and no browser.
- Push only your branch. **Open the pull request as a draft** when the first college is pushed (title: *Programs with no catalog record: Pasadena, San Jose City, College of the Canyons and Shasta (S880)*), with the attribution footer below. No dispatch, no load, no merge, no comment, no label. No status file
  that main builds (`commons_data.json`, `priority_items.json`, `collect_hunts.json`), no dependency map, no `unified_courses_*.js`.
- Never force-push. Never delete what you did not create. If a permission check refuses an action, stop that action and tell me.
- American spelling, plain active words, no person's name beyond Sam's, no model name in any file, commit or pull request, a record's own `model` field
  included (write *none (deterministic parse of ...)*, as #5722 does).
- Commit trailer:
  `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01Rvwe2UaMAdgvtiW7Xsxb43`
  Pull request footer: `🤖 Generated with [Claude Code](https://claude.com/claude-code)` and that session link.

## The report (at most 250 words)
The pull request and its head; for each college how many programs of the list are printed, printed under another number, not in the
catalog, not readable; the records built with their confidence; anything refused; what you saw on question 5; what you did not check.
