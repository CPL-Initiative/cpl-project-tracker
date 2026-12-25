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

## The live notes (19:32Z; newer than the checkpoint's copy)
- **Merged:** #5485 (the checkpoint) and #5483 (step 5b, the *confirm* and *doubt* rounds; COBIx *No blockers*). The tenth compact's line is on #3358.
- **[#5486](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5486) OPEN,** head `d9ec57e3`: the round's form saves the reason a person typed, with COBIx's three options from #5483. `test` passed; **Ready line posted 19:27Z.** Do not push to it.
- **`claude/cid-folds-follow-remints` (pushed, no pull request yet), the next one to open:** `python3 kb/_build_cid_pattern_folds.py --refresh` brings `kb/reference/cid_pattern_folds.json` up to today. The file was keyed through 28 re-mints of 37. It serves the
  Priority List's own job `foldstale` (*66 folds whose course left its M-ID*): 25 only needed the new number, 38 already sit in their C-ID group (`landed`), 3 were College of the Desert courses COCI also lists at Citrus College (`left_out`, with one held course, MUS 080C).
  Now 767 folded, 237 held, the same 85 emptied M-IDs with three new numbers (ADDS M1012, ADDS M1014, ENGR M1003). A second run changes nothing. The JSON is written in that commit. **Left:** tests in `tests/cid_pattern_folds_test.py` (its pins 808, 302, 807
  and 238 change to 767, 300, 766 and 237, with `landed` 38 and `left_out` 4 adding back to 808 and 238; a fixture for each case: follows a number, landed, left out, the CSV's own era), the JS tests that pin 808 or 238 (`cid_pattern_folds`, `ccr_skyview_fold_read`,
  `ccr_skyview_universe`, `foldlook_rulings`, `foldretire_rulings`), a line in `docs/coursecontrolnumber_remint.md` (after a re-mint: `--refresh`; before one: file the live rulings with `kb/misfile_rulings.py`), `check_generated.sh`, then open it (label `cobix-review`).
- **Step 6, first part, is built** on `claude/cc-step-6-fold-rounds` (pushed, no pull request yet; on #5486's branch, so once #5486 merges run `git rebase --onto origin/main claude/cc-round-reason-saved`). `foldlook` and `foldretire` rounds, 76 of 76 tests, both fields under DR-04, the lane
  line, no accessibility findings, seven deliberate breaks all caught. **It opens after the refresh merges.** Left on it:
  1. **A reader, since nothing reads a fold or retire ruling yet:** `kb/fold_rulings.py`, modeled on `kb/misfile_rulings.py` (import `when` and `is_person` from it; never open or name the protected file it imports). Same rule as the page: the newest wins, a person outranks a bot, `--live rows.json`,
     `--write` files them. Then `refresh()` carries them out before it renumbers: *fold* moves a held row to `folded` (dated, `ruled_by` *A reviewer*), *keep* puts `ruling` on the held or emptied row, and the page and the front page skip a row that has one. *With Support* never folds.
     Tests go in `tests/cid_pattern_folds_test.py`, so no new CI step.
  2. A course held by rule (Honors, *With Support*) offers only *keep*: `answers` on the item that `one` returns (`it.answers || K.answers` in `roundForm`), and `lacks` refuses a *fold* there.
  3. Wording: *Where its courses went* needs its label on the page (one fact group hides it: add `f.named`); *As sure as the match that moved its course*; *The list still shows them under this M-ID until it retires.*
- 82 of the 85 M-IDs still show their courses on the page: the fold is a label in its own file, which the members file does not read. None of the 82 holds a course that did not fold.
- **Then `nosubj`, its own branch.** `kb/exhibit_subject_out/worklist.json`: 22 items (`title`, `why`, `issuer`, `exhibits`; 3 have `suggested`, a code from the title's words, *never a decision*). Save `kb_curation` `_CREDENTIAL_REVIEW::<title>` field `subj_override` (the
  subject's code) with `subj_source` (words, no name), both stamped; no page writes it today, the loaders do. No suggestion means no default: the form opens with Skip, Hold and Undo, and no bar where no confidence was measured. Titles with double quotes need
  escaping in `standing()` and `commons_save.js` `take()`. Check how the Exhibits list keys its rows (`loadExhibits`) and that a code names one subject in `kb/discipline_canonical_subj4.json`. The front page's `nosubjLive` (`commons_front.js` ~3790) may stay.
- Fetch branches by name only: a bare `git fetch origin` pulls the whole history. The vault's note (CPLBrain #1109) is updated once, at the closing checkpoint.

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
