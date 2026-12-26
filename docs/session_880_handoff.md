---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-26
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-26 UTC)

You are Sky 880. Sky 879 is still working when this is written (03:25Z). It is a saving checkpoint, the third of the day, run on Rule 9's commit count, and it is light. The live short notes are on the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped: `README.md`, `kb/README.md` and the Pipeline tab (no re-mint, no data load, no tab change), a new KB note, the lane file (each pull request below already updated `lanes/commons.md`), and the vault note (written on Dec 25, updated at the close).

## The live notes (05:37Z Dec 26, real clock; newer than the checkpoint's copy)

**CHECKPOINT DONE: [#5506](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5506)** (light; MERGED 03:28Z). Three memory rows written, `proposed`, each logged: `p-page-file-must-be-published-s879`, `p-retired-page-strands-its-controls-s879`, `o-key-numbers-open-what-they-count-s879`. No friction issue this time. The older live notes, whole: `cc1/notes_before_cp3.md`, and this branch's commit `1160ed4b`.

**#5505 merged 03:44Z and #5502 are both read back live (03:58Z):** the Sources tab draws 321 rows with no internal name and no garbled time, and the site runs `main`'s `commons_front.js` and `commons_data.js`. Left from COBIx, optional: `UTC` in `kb/_collect_hunts.py` could also read `+00:00` (one example); take it with the next PR that touches that file.

**[#5507](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5507), CC step 8, the removal, MERGED 04:31Z (`1ac52ca1`),** unsubscribed. Read back live 04:36Z: 20 of 20 old addresses land in College Collections, the Sources tab draws its 321 rows, no page error. **CHECKPOINT DONE: [#5509](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5509)** (light; MERGED) and the vault note (CPLBrain #1110). READ ITS HANDOFF FIRST: `git show origin/claude/s879-checkpoint-4:docs/session_880_handoff.md` (or `main` once merged).

**[#5510](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5510), CC step 8 follow-up 2, the key numbers open what they count: OPEN,** one commit `c5fecc9f`, labeled `cobix-review`, subscribed, `post_ready.sh` running in the background (it posts `cc1/ready_5510.md` once `test` passes; if a compact lost it, check the PR's comments and run it again). Worktree `cc1/wt_keys`, server 8917. Its test 14 of 14; the full walk 62 of 64 (the two skills numbers wait on `main` rebuilding `priority_items.json`); accessibility passes. **After the merge:** unsubscribe; the live site serves `kb/status/commons_filters.json`; walk `credentials/` on `main`; task #27 done. The long story: `cc1/notes_keys_long.md`.

**#5508 is read back live (05:30Z):** a plain `#commons` asks for two Commons scripts, seven with the bar open, no page error.

**[#5511](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5511), issue #5487 (the red *Live data checks*): OPEN,** head `a8540d23`, labeled `cobix-review`, subscribed, `post_ready.sh` in the background (`cc1/ready_photo.md`). Worktree `cc1/wt_photo`. Two stories the team published on Dec 25 (Celeste, Jeremiah) have no upload in COBI, only a picture on the MAP website's staging server, which timed out on the sync's one try. The sync tries again each hour now, a failed try commits nothing, and the two tests accept *Photo coming*. The third red test went with #5507. **Tell Sam in one line:** those two stories show *Photo coming*; dropping each photo into My CPL Stories fixes it at once. **After the merge:** see the next *Stories sync* and *Live data checks* runs (cron 23 past 1,5,9,13,17,21); the next green run closes #5487 by itself.

**NOW, while both wait for review: retirement item 14 (task #31),** Commons Subjects retires into `#commons/lists/subjects`. Start by listing what `commons_subjects.js` still does that College Collections does not (its views, filters, saves `_SUBJ_DISC`, `SUBJ:`, `CRS:`, its rapid round at 1248 to 1340, its addresses), from a reachability read (`cc1/reach.js`) and a look at the page; write the parity list and the order here, then build what is missing, then remove. It takes with it: the unused `embed*` code, `liveFigures`, `tests/commons_subjects_live_figures.test.js`, `CPL_COMMONS_RULINGS`, the *Confirm … statewide* button, the stale `placeBack()` comment at `commons_front.js:6`. The rapid round is AI Assist with the nightly guesses (the plan, line 275). Sam's saves and their history keys stay readable.
  - **First inventory (`main`'s copy is `cc1/cs.js`, 3,582 lines).** Ten views, by address under `#commons/subjects`: every college with its *Needs attention* count; `/<college>`; `/<college>/<code>` (the code's courses, with Edit and Save: `SUBJ:<college>|<code>|<band>`, field `subject_decision`, and *Take it back*); `/disagree` (codes only one side prints, codes with no title); `/noncredit` (the noncredit subject titles); `/statewide` and `/statewide/code/<COMMON>` (every local code at every college with a call and a confidence; the confirm is `_SUBJ_DISC::<CODE>`, 1,311 in 30 days); `/mq` and `/mq/code/<COMMON>` (each MQ discipline with its Title 5 provisions and decisions); `/held` already lands on the codes round (#5494). Who loads it: `commons.js` 131, 143, 201 to 208 only. Files it reads: `local_subject_titles.json`, `local_subject_recommendations.json`, `subject_courses/<slug>.json`, `statewide_subject_codes.json`, `mq_view.json`, `noncredit_subject_titles.json`.
  - **The order I see, each its own CC PR, lists inside the Subjects card as `held_codes` is (`INSIDE`):** (a) *Local subject codes*, read-only first: every college's codes, filters for no title, only one side prints it and below 90, one college at an address, and a common subject's row links to the codes that carry it; (b) its details panel: the code's courses, Edit, Save and *Take it back*, the same rows as today; (c) the statewide confirm as a round or a row action; (d) the noncredit titles list and the MQ provisions in a subject's details; (e) every old address lands there, then the page goes. Check first what the codes round and `commons_save.js` 102 already do, so nothing is built twice. THE PLAN IS POSTED on #3358 (`cc1/plan14.md`), with the thirty-fourth compact's line before it; the thirty-fifth owes one. (a) reads `local_subject_titles.json` (5 MB; 10,373 rows, 116 colleges, `columns` names each cell). Start (a) from `main` once #5510 merges, since both touch `commons_canonical_lists.js`.
  Then item 15 (Courses: Rename, Set the discipline, Confirm), then 12. **#5465** after about 11:45Z. *Later:* the 1,345 held courses by kind of title (`kb/_held_subject_codes.py` 322 to 335), one short ask for Sam; on a phone a list's *Status* reads *C…*.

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
