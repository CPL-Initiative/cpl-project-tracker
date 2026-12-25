---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-25 UTC)

Sky 879 is still working when this is written (18:51Z). It is a saving checkpoint, run on Rule 9's commit count. The live short notes are on
the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped: `README.md`, the Pipeline tab, a new KB note
and the whole-harvest measure (no re-mint, no data load, no tab change).

## The live notes (22:25Z, real clock; rewritten short, newer than the checkpoint's copy)
- **Merged Dec 25:** #5476 to #5483, #5485 (the checkpoint), #5486, #5488, #5489, #5490, #5491 (Sam's bot buttons), #5492 (step 7, first part: old addresses land), #5493 (step 7, second part: AI Assist holds what the Priority List sidebar held; 22:16Z, no blockers). **`/checkpoint` is due now** (a saving one): 7 human commits since #5485.
- **[#5494](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5494) OPEN since 22:27Z, step 7, third part: the round for 414 local subject codes** (branch `claude/cc-subject-codes-round`, head `32189edbdd24f7dccc9a765d05d210c30d279141`, ready, labeled, subscribed). COBIx's three options on #5493 are in it. **Left:** its Ready line once `test` passes on that head (its body is `cc1/pr7c.md`; five decisions to check). Never push to it once cleared.
  Its design: one local code and printed name at a time, at every college that prints it so; one `SUBJ:` row a college, never `_SUBJ_DISC::`; *Find a local code* corrects any code; `fill`, `swap` and `take` in `commons_save.js`; the front page counts it with `codesLoad`. The page says *curated* or *done*, never *settled* (Sam, 2026-12-18). Tests need `NODE_PATH` set in the same command.
- **After it:** step 8 (`#commons` serves the one view, `#commons/bar/<tab>` too; the front page's Priority List sidebar retires, its behaviors checked one by one), then retirement items 12 to 15. **Later:** when the Exhibits list shows common subjects, it must read live `subj_override` rows (COBIx on #5490); a database guard on Undo (COBIx on #5482, with Sam's ok);
  `kb/_build_cid_pattern_folds.py --refresh` in main's job, and before anyone runs it on a filed `foldlook` ruling, check (5) of `tests/cid_pattern_folds_test.py` splits its counts by `person_flags` (COBIx on #5489).
- **The seventeenth compact's line is on #3358** (22:13Z). Courses 120 to 124 wait for Sam's answer; put them to him again in the closing message.

## Sam's words
- 2026-12-25, opening the session: *"let's keep rolling with our queue. Max effort, College Collections first, plan before building."*
- No new ruling this session. Courses 120 to 124 wait for his answer (below).

## What College Collections does now
`#commons/lists` is the one Commons view in the making ([brief](plans/college_collections_brief.md), [plan](plans/college_collections_plan.md),
[lessons](college_collections_lessons.md)). Eight pull requests merged on Dec 25:
- #5476, the plan · #5472, Sky 878's handoff with the brief · #5477, step 1, the two looks of the page kept apart.
- #5478, step 2: *Work it here* and *Prompt area bot* replace *Open the job*, and a map of every link shows no old view and no dead end.
- #5479, step 3: one slim Phase 1 bar, from the front page's own figures. The Curate share corrects from 68% to 67%.
- #5480, step 4a: the job rulings are read in one place, `commons_jobs.js`. #5482, step 4b: the first job round, `misfile`.
- #5481, step 5a: each common subject names its courses to confirm, and a save that only adds.

## Open
- See the live notes above.

## Next, in order
1. **Step 6: the `foldlook`, `foldretire` and `nosubj` rounds.** Saves: `kb_curation` `cid_pattern_fold_look`, `cid_pattern_fold_retire`, `subj_override`. `RULINGS` in `commons_jobs.js` already reads the first two. A round is one entry in
   `rounds`; the page's half names no job, so a new round needs no page code. `remint` pins nothing from the page without Sam's word.
2. **Step 7: old addresses open their new home,** through `commons_addresses.js`, with `#commons/bar` folded into it. **Step 8:** `#commons` serves the one view and the front page's Priority List sidebar retires. Then items 12 to 15 of the
   [retirement plan](reference/commons_views_retirement_plan.md).
3. **Courses 120 to 124, for Sam.** His *"courses fine"* covered 115 to 119, so ask again and record nothing until he answers: 120 INTD M1034 Introduction to Textiles stays Interior Design, also Fashion and Related Technologies · 121 PUBS
   M1027 Spanish Translation of Specialty Areas to Court Interpreting, also Foreign Languages (COBIx: Foreign Languages) · 122 PUBS M1037 Spanish Reading and Writing for Interpreters to Court Interpreting, also Foreign Languages (COBIx:
   Foreign Languages) · 123 SLNA M1087 Academic Reading 1 (Ohlone) split between Reading (DEAF 189A, keeps the number) and English (DEAF 188A), both also Deaf and Hearing Impaired: DSPS (COBIx: Reading) · 124 SLNA M1092 Academic Reading 2
   (Ohlone) split the same way (DEAF 189B, 188B). Then 125 to 130, in [session 878's handoff](session_878_handoff.md). He can also answer them himself in the `misfile` round.
4. **After 19:30Z on Dec 25, read back:** Sierra's course list no longer shows the codes on CCC000520534 and CCC000585241. After a build that has #5463: Marin SPCH 155 in COMM M10AZ, COMM 155 in RTV M1001, Reedley AS 4 in AGAS M1139, no
   course lost. #5403's next run is about 19:40Z; a pass closes the issue.
5. **Read back live:** the bar on `#commons/lists`, and the `misfile` round signed out and signed in.
6. **The memory sweep:** 22 lane files lack *This is the one note for this workstream* (smallest first: `sierra-false-absences`, `discipline-crosslist`, `eacr-exhibit-cr-adoption`). Old text goes to `roadmap_archive_12.md`.
7. `bot/test-durations` waits for COBIx to open its pull request (asked on #5439).
8. **Two lanes wait while College Collections leads** (Sam's order for this session). `common-subjects-reference`: MUSC's second apply, and the WEXP cleanup's list still to be committed under `kb/reference/` (#4416). `program-requirements-harvest`: the
   night runs take the outline queue in order; the general education open slot stays off until its self-recall run.

## Asked of Sam, no rush
- Was the CEO email in the letters tab sent, and when? A live sign-in test: ask for a code, type a wrong one, see that the box stays.
- **Both Phase 1 dates rest on a busy stretch.** In the last 7 days COBI collected about 2 programs a day and January 17 needs 48; it curated about 15 items a day and January 7 needs 630. Both dates move later as mid-December's days leave the
  14-day window. COBIx agreed the rule stays.

## Queued, not started
- **A guard on Undo in the database.** The live delete policy on `kb_curation` lets any allowed reviewer delete any row; the page's own-rows filter is the only guard. COBIx proposes a small migration, with Sam's Governance ok, once the rounds are done
  (#5482).
- **31 of the 3,414 courses waiting for a confirm have no local course left** (all tagged `no_member_courses`). Retiring them is the `foldretire` job.

## Patterns and safety
- `cpl_memory_log.action` takes only create, update, verify, stale, supersede or delete. Another word rolls back the memory row with it.
- For one JS test, install jsdom 29.1.1 in the scratchpad and set `NODE_PATH`; there is no lock file, so `npm ci` fails.
- A new `tests/*_test.py` needs its own step in `.github/workflows/js-tests.yml`. `python3 tests/every_test_runs_test.py` says so before a push. Editing that file puts the pull request in full mode, about 20 minutes.
- Sam's rows win. Live writes need a named ruling and Sam's go. The private vault's contents never go in this public repository.

## Friction issues
[#5484](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5484): a new Python test with no CI step fails only in CI.

## The opening line
> *Greetings, you are Sky 880, see Sky 879's handoff — `docs/session_880_handoff.md` — let's keep rolling with our queue.*
