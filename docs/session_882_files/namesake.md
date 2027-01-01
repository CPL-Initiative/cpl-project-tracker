# Program records read from a neighbor's page: 125 records at 61 colleges

## Goal and why
A record on this list prints another program's page: Allan Hancock's *Business Administration* (31828) holds the courses of *Business
Administration 2.0* (41542). A student who opens it reads the wrong program. Sam, December 30, 2026, on the live page: a program shows
a confidence score and multiple measures, and a wrong one is put right at its source. Give each of the 125 one verdict, and put right each wrong record.

## Where to work
- A new working copy `/home/user/wt-ns`, branch `claude/namesake-pages-s881`, made from `origin/main`. Scratch in `$S/ns/`
  (`S=/tmp/claude-0/s/061272445036/scratchpad`). The limits of `m24.md` hold: *Where to work* and *What is ruled*, all of it (no dispatch, no
  load, no merge, no comment, no database call, one heavy command at a time with `nice`, never two reads on one host at once).
- **Skip a college the program-outcomes helper is reading** (`plo7.md`'s 48 colleges) until its pull request is open: do its records last.
- Read first: `docs/kb-notes/playbook-put-right-a-record-read-from-the-wrong-page.md`; the docstring of
  `kb/_program_records_read_again.py` (four batches, their verdicts and guards); #5880's or #5917's files as the worked example.

## What to build
1. **The list:** `briefs/namesake_list.tsv`. Check each against `main` first: a record that an earlier batch settled keeps that verdict and leaves the list.
2. **72 are older transfer degrees whose page prints the newer one** (*Biology* beside *Biology 2.0*, *Elementary Teacher Education* beside
   *Integrated Programs*). Read the college's own list of programs in its 2026-27 catalog, one page a college. Where it prints only the newer
   one: `not_in_catalog`, no course, first note *The 2026-27 catalog prints Biology 2.0 in its place.* Where it prints both: file the older one's own page.
3. **The other 53** each need their own page looked for: a certificate and its degree may share one page (`right`, quote the page), a specialty may
   have left the catalog, a level may have its own page.
4. File through `python3 kb/_program_records_read_again.py apply DIR --batch reread_20261231_namesake`, a new batch with its own words in `BATCHES`,
   a round file for the ones not in the catalog, and a test that compares each filed record with the page it cites, course by course.
5. **In the same tool, one new refusal:** from this batch on, `apply` refuses a `closed` verdict whose `why` quotes no answer of the
   catalog, no date and no run number (`asked 2026-12-31, run 52864650359: "403 Forbidden"`). On December 30, eight colleges were called closed and
   one page read showed Citrus's was open. A test proves the refusal and leaves the four older batches as they are.
6. `kb/status/` files a change of records moves: `kb/_build_program_ladders.py`, `kb/_build_local_subject_recommendations.py`, `kb/_build_program_certs.py`.
   Then `CPL_VAULT_ROOT=/home/user/CPLBrain bash scripts/check_generated.sh`.

## Report (under 250 words)
The draft pull request and its head; counts by verdict; the re-read line for each college from the manifest; any catalog that refused; two records you
checked by eye, with what the page prints.

Commit trailer and pull request footer: as in `m24.md`.
