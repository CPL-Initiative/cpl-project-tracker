---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-26
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-26 UTC)

You are Sky 880. Sky 879 is still working when this is written (03:25Z). It is a saving checkpoint, the third of the day, run on Rule 9's commit count, and it is light. The live short notes are on the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped: `README.md`, `kb/README.md` and the Pipeline tab (no re-mint, no data load, no tab change), a new KB note, the lane file (each pull request below already updated `lanes/commons.md`), and the vault note (written on Dec 25, updated at the close).

## The live notes (05:26Z Dec 26, real clock; newer than the checkpoint's copy)

**CHECKPOINT DONE: [#5506](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5506)** (light; MERGED 03:28Z). Three memory rows written, `proposed`, each logged: `p-page-file-must-be-published-s879`, `p-retired-page-strands-its-controls-s879`, `o-key-numbers-open-what-they-count-s879`. No friction issue this time. The older live notes, whole: `cc1/notes_before_cp3.md`, and this branch's commit `1160ed4b`.

**#5505 merged 03:44Z and #5502 are both read back live (03:58Z):** the Sources tab draws 321 rows with no internal name and no garbled time, and the site runs `main`'s `commons_front.js` and `commons_data.js`. Left from COBIx, optional: `UTC` in `kb/_collect_hunts.py` could also read `+00:00` (one example); take it with the next PR that touches that file.

**[#5507](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5507), CC step 8, the removal, MERGED 04:31Z (`1ac52ca1`),** unsubscribed. Read back live 04:36Z: 20 of 20 old addresses land in College Collections, the Sources tab draws its 321 rows, no page error. **CHECKPOINT DONE: [#5509](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5509)** (light; MERGED) and the vault note (CPLBrain #1110). READ ITS HANDOFF FIRST: `git show origin/claude/s879-checkpoint-4:docs/session_880_handoff.md` (or `main` once merged).

**NOW: Follow-up 2, the key numbers (task #27),** branch `claude/cc-key-numbers-open-what-they-count`, worktree `cc1/wt_keys`, from `main` `d3f60fc3`. The long story of how it was built is `cc1/notes_keys_long.md` and this branch's commit `c2b1b3f1`. **All built and pushed.** What it holds: one rule per filter counts the number and shows its rows; the light file `kb/status/commons_filters.json` (`kb/_build_commons_filters.py`, built by `pages.yml`, git-ignored); the held-codes list `#commons/lists/held_codes`, most courses first; one plain figure; the skills goal counts both issuer files (316 of 7,522; the stage gate *credentials* 94 of 220); the walk reads a live number again once its list is open.
  - **Checked:** its test 13 of 13, nine breaks caught (`cc1/breaks_keys.py`); every test that names a changed file passes (`cc1/keys_tests.log`, 106 lines) but `check_generated_covers_status_test.py`, which reads the git-ignored file a local walk leaves on disk (CI has none): it now skips what `.gitignore` names. Accessibility passes on seven list targets, `commons-lists-held` (new) among them (`cc1/a11y6.sh`). Both skills numbers walk as the same with rebuilt counts (`cc1/wt_prove`).
  - **Fixed on the way (`cc1/keys12.py`, `keys13.py`, applied):** headings were cut off on 23 list-and-width pairs; a heading wraps now, and none is cut at 390, 1024 or 1280 (`cc1/heads.js`). The mappers list asked for 110% of its width, so its *Status* column, what its two numbers count, was drawn with no width.
  - **LEFT:** run the desk, canonical_lists and key-number tests and the accessibility targets again after the heading change; `bash scripts/check_generated.sh` (read the STALE lines), `python3 kb/_build_docs_index.py --check`; the full walk (`node scripts/commons_clickthrough.js`; only the two skills numbers may fail, until `main` rebuilds `priority_items.json`); then the draft PR titled *College Collections: every key number opens what it counts (CC step 8 of the PR order, a follow-up)*, label `cobix-review`, subscribe, ready, `post_ready.sh`.
  - *Later, not this PR:* the 1,345 held courses wait on a rule per kind of title (practicum, seminar, fieldwork): `kb/_held_subject_codes.py` 322 to 335 leaves out kinds already ruled; counted by kind it makes one short ask for Sam. On a phone a list's *Status* reads *C…*: hide *Proposed title* there when nothing is proposed.

## Sam's words
- Opening the session: *"let's keep rolling with our queue. Max effort, College Collections first, plan before building."*
- Courses 120 to 130, the last of the 130 misfiled courses: *"Yes on 120-125"*, *"Show them to me"*, *"Y all"*, and *"Y"* on item 127 with all ten courses. Recorded in `kb/reference/misfile_rulings.json` (#5497), with the rows `sam-misfile-items-120-124-ruled-2026-12-25` and `-125-130-`.
- *"I want to keep SkyView, just in case it comes up as a linked view."* (`r-skyview-stays-sam-2026-12-25`) The removal pins its link as a live view. Default, his to change: *Open in SkyView* moves to College Collections' Courses list when the old Courses list goes.
- Relayed by COBIx on #3358: *"can you have the ai assist include a buttons to open the correct bot so I can paste prompt and work?"* Built in #5491.

## What College Collections does now
`#commons` serves the one view ([brief](plans/college_collections_brief.md), [plan](plans/college_collections_plan.md), [lessons](college_collections_lessons.md)). Merged since the last checkpoint:
- #5494: a round for 414 local subject codes that have no common subject. #5496: `#commons` opens College Collections, with the Collect bar and a course's panel over it.
- #5497: the last eleven misfiled courses ruled. #5498: the table of old addresses is published, so all 20 old addresses land on the live site (read back).
- #5500: the nightly click-through presses all 29 key numbers and 37 AI Assist links, and a pressed number brings its list to the first screen. #5501: a term report can be handed over again (read back live).
- #5502: four faults on the Collect bar. The chart would have read November 29's counting change as 1,182 programs collected, on December 28. #5504: COBIx filed eleven rulings of December 24 and 25.

## Next, in order
1. **Step 8, the removal** (`claude/cc-step-8b-removal`, head `b6d67b37`, pushed). The old front page's drawing is gone: `commons_front.js` went from 6,476 lines to about 2,880 and `commons.js` from 1,520 to about 530. All 46 test files it touches pass. Left:
   - A check for two breaks no test caught, both in `tests/commons_refresh.test.js`: *Refresh* joins its stamp with `&` when an address already has a `?` (`stamped` in `commons_canonical_lists.js`), and it leaves a person's focus alone (`readAgain`).
   - The whole suite. `innovation_showcase_pages` and `library_team_library` need photos a sandbox checkout lacks.
   - The rebase on `main`: one conflict, `tests/commons_cor_source_rulings.test.js`; keep the branch's side. Then part E of `tests/pages_allowlist.test.js` also reads literal `loadScript("...")` calls (COBIx, #5498), and `canonical_lists_desk`, `cc_one_view` and `commons_clickthrough_rules` get their floors.
   - One commit, a draft pull request with `cobix-review` and *CC step 8 of the PR order*, and the Ready line. Its text says what a person will see: seven collection figures return to the bar's Colleges tab, the Outlines tab says how many catalogs were checked, the held codes list marks the codes already ruled on.
2. **Key numbers open what they count.** 14 of the 27 key numbers open a list that cannot show the rows they count, against Sam's rule *a figure card opens what it counts* (2026-11-05). Default: give each a named filter through `QUEUES` in `commons_canonical_lists.js`, as `crs/todo` has, then its rule in `scripts/commons_clickthrough.json` reads `same`. Leave a number plain where its list cannot show the rows. Its own pull request.
3. **Two open failure issues.** #5487, *Live data checks*: suites 2 and 4 failed on `5448e693` on Dec 25. #5465, *Commons click-through*: the next nightly run (about 11:45Z) is the first to walk the new view.
4. **The re-mint of the 130 ruled courses** under the [playbook](coursecontrolnumber_remint.md); it needs Sam's go. First add CNMH, DSPN and Uncrewed Aircraft System Technology to `kb/reference/mq_disciplines.json`. Read the rulings through `kb/misfile_rulings.py`.
5. **Retirement items 12, 14 and 15** ([plan](reference/commons_views_retirement_plan.md)): the Exhibits filters · Common Subjects retires into the Subjects list, with its unused `embed` code · the Courses card's Rename, Set the discipline and Confirm. When the Exhibits list shows common subjects, it must read the live `subj_override` rows (COBIx, #5490).
6. **A small workflow change:** run `python3 kb/_build_cid_pattern_folds.py --refresh` in `commons-data-main.yml` ahead of `kb/_mid_readiness.py`. Before anyone runs it on a filed `foldlook` ruling, check (5) of `tests/cid_pattern_folds_test.py` must split its counts by `person_flags` (COBIx, #5489), and `prototype/skyview.html` must stop baking `CPL_CID_FOLD_COUNT`, or be rebuilt with it.
7. **Read back** after the next daily build, #5463: Marin SPCH 155 in COMM M10AZ, COMM 155 in RTV M1001, Reedley AS 4 in AGAS M1139, no course lost. Read back live: the Collect bar's chart, the hunts table (#5502, #5505) and the rounds signed in.
8. **The Sources tab prints whole reasons,** up to 9,256 characters (141 of 321 rows over 300). Show the first sentence and fold the rest.
9. **The memory sweep:** 22 lane files lack *This is the one note for this workstream* (smallest first: `sierra-false-absences`, `discipline-crosslist`, `eacr-exhibit-cr-adoption`). `lanes/commons.md` is about 33,000 bytes against a 20,000 budget. Old text goes to `roadmap_archive_12.md`.
10. `bot/test-durations` waits for COBIx to open its pull request (asked on #5439).
11. **Two lanes wait while College Collections leads** (Sam's order for this session). `common-subjects-reference`: MUSC's second apply, and the WEXP cleanup's list still to be committed under `kb/reference/` (#4416). `program-requirements-harvest`: the night runs take the outline queue in order; the general education open slot stays off until its self-recall run.

## Asked of Sam, no rush
- Was the CEO email in the letters tab sent, and when? A live sign-in test: ask for a code, type a wrong one, see that the box stays.
- **Both Phase 1 dates rest on a busy stretch.** In the last 7 days COBI collected about 2 programs a day and January 17 needs 48; it curated about 15 items a day and January 7 needs 630. Both dates move later as mid-December's days leave the 14-day window. COBIx agreed the rule stays.

## Queued, not started
- **A guard on Undo in the database.** The live delete policy on `kb_curation` lets any allowed reviewer delete any row; the page's own-rows filter is the only guard. COBIx proposes a small migration, with Sam's Governance ok (#5482).
- **31 of the 3,414 courses waiting for a confirm have no local course left** (all tagged `no_member_courses`). Retiring them is the `foldretire` job.
- An outline or a term report handed over stays on the Priority List until its data file changes.
