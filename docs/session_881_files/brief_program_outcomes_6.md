# Program outcomes, round 6: what the catalogs print and our records do not hold

## Goal and why
Sam, December 26, 2026: "I would like to make another run at the missing pieces of our college collections next." Read live on December 30 at 09:33 UTC, 922 active programs have a catalog record with a course list and no learning outcomes. 224 of them were looked at in rounds 1 to 5 and their colleges print none; 249 stand at colleges we may not read. **500 were never looked at.** The catalog rounds of this week opened two or three pages a college and found outcomes printed at many of them. This round fills the colleges where a page is known to print them.

## The list
- `/tmp/claude-0/s/191517059510/scratchpad/plo6/open.json`: the 500, each with college, cn, title, award, catalog_year, source_url, batch. `live_none.json` beside it holds all 922.
- **Take these colleges, in this order, as far as one pull request can carry them (about 150 programs):** Los Angeles Trade-Technical (23; pages 78 and 125 of its catalog print them), San Diego City (24; 09469 and 43523 print them, 18100 does not), Shasta (22; 18093, 18155), Los Angeles Pierce (17; 02809, 02838), College of San Mateo (15; 05789, 05748), Cosumnes River (15; 12790, 12725), Santa Rosa (9; the PDF prints them on the page after the program: 31035 p. 197, 39472 p. 138), Ohlone (7; 45895, 36031), MiraCosta (7), Sacramento City (4; 14415 p. 249, 45822 pp. 184 to 186), Allan Hancock (4), Copper Mountain (4; 14751, 43854), Imperial Valley (3; 38186, 21469), San Diego Miramar (16731, 44515), Norco (45287, 44986), Mendocino (15; 10593, 03457).
- If a college turns out to print none after five programs, record that with its reason and go on.

## The tool and its rules
`kb/_program_outcomes_add.py` is the way in; read its opening text whole, then round 5's artifacts (`kb/migrations/2026-12-27_s880_plo_round_5.sql` and its rollback, one receipt, one file under `kb/program_outcomes_printed/`). Its rules stand: add only; a record that holds an outcome takes nothing; each outcome stands on the lines its page prints; a sure match is by control number or by exact title and award; an unsure one goes in under its own flag, a lower confidence and its reason; a record with none keeps its reason in the college's receipt and in the leads' rechecks. A heading, a label (*PSLO 1:*, *Upon completion of this program the student will be able to:*) or a page word is never an outcome (`kb/_course_outcomes_headings.py` holds the cleaning rules). An outcome of another award of the same name is not this program's unless the page says the set is for both.

## Reading the catalogs
- Look first in the read files already on this computer: `scratchpad/missing*/reads` and `scratchpad/missing1[0-9]/` hold the printed pages of most of these catalogs, and `kb/college_reads/` on the branches names the addresses. Read again only what is not there, through `.github/workflows/college-page-read.yml` (a request file under `kb/college_reads/` pushed on your own `claude/**` branch). Never two reads on one host at once: rounds s880v and s880w read other catalogs beside you, so look at the runs under way first. A refusal, a robots.txt rule or a sign-in is never worked around: note it and go on.
- Page text never goes into a log or a pull request text beyond the lines you quote. Leave out any line that names a person.

## Where to work
Worktree `/tmp/claude-0/s/191517059510/scratchpad/official`, a new branch `claude/program-outcomes-6-s880` from `origin/main`. Its old branch is merged; never push to it. Other helpers work in `front`, `plan`, `ladders` and `paths`: leave those alone. If a file of theirs and yours meet (the records, the leads, the page file), join `main` again before your last push.

## Tests
`tests/program_outcomes_add_test.py`, `tests/taft_plo_handover_s819_test.py`, the tests that read records (find them by content), `bash scripts/check_generated.sh` in the background before the push. At most one test file at a time; the computer has 4 processors and three other helpers use it. Say in the pull request how many outcomes and programs each college takes, how many stay without and why, and show five programs with their outcomes beside the printed lines. A hand check of at least 20 programs drawn across the colleges, right and wrong counted.

## Limits
- One draft pull request at the end; I mark it ready and bring it to COBIx (the migration makes it high-risk). No `.apply`, no load, no merge, no comment on GitHub.
- A refusal by a guard, a hook or a permission check is reported to me and never worked around: no split names, no wrapped scripts, no other tool for the same thing.
- American spelling, plain words, no model name anywhere. Commit messages end with the two trailer lines you were given; the pull request text ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)` and the session link.

## Report (at most 200 words)
The pull request and its head; programs filled and outcomes added by college; programs left without, by reason; the hand check's counts; anything refused; what you did not check.
