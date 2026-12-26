---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-26
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-26 UTC)

You are Sky 880. Sky 879 is still working when this is written (03:25Z). It is a saving checkpoint, the third of the day, run on Rule 9's commit count, and it is light. The live short notes are on the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped: `README.md`, `kb/README.md` and the Pipeline tab (no re-mint, no data load, no tab change), a new KB note, the lane file (each pull request below already updated `lanes/commons.md`), and the vault note (written on Dec 25, updated at the close).

## The live notes (08:56Z Dec 26, real clock; newer than the checkpoint's copy)

**The forty-third compact's line is on #3358 (07:52Z, comment 8088041878); the forty-fifth's is posted (08:44Z, comment 8088950184); the forty-sixth owes one (pattern: `cc1/line45.md`).** After a compact, re-ground with `cut -c1-400`: the full read cost 40,000 tokens at 08:45Z. Scratch files are in `/tmp/claude-0/s/846507693353/scratchpad/cc1/`; the finished work's detail is in each pull request.

**`main` was red (07:50Z run on `ec452a98`); [#5518](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5518) fixed it, merged 08:42Z (`0f13e5f5`).** The full suite's data pin (`scripts/pin_status_data.sh`) had set an older `kb/status/commons.json` back beside a test of #5510's new count; a built set now names its builder. `main`'s own run on the fix is 51923357187 (`cc1/wait_main.sh` waits for it in the background). When it ends green the merge workflow takes #5516; if nothing starts it, post a short Ready line on #5516. The issue #5517 closes by itself.

**Merged since the checkpoint:** #5507 (the old front page's removal), #5508, #5509 (the checkpoint), #5510 (every key number opens what it counts), #5511 (story photos), #5513 (no internal name in a list's details), #5512 (item 14, part 1), #5514 (a test that waits for the page), #5515 (item 14, part 2), #5518 (the data pin). **With #5516 that is eight human commits since the last handoff: run the light `/checkpoint` right after part 4's pull request is open.** Celeste's and Jeremiah's photos came in the 07:32Z stories run (`fa70cc73`).

**Retirement item 14 (task #31): the old Commons Subjects page retires into the Subjects card, four CC pull requests** (plan on #3358, 05:47Z). No person has saved on the old page since November 27.
1. *Local subject codes*: [#5512](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5512), **merged** `431c4f52`. Parts 1 and 2 read right on the live site (08:1xZ: the list, `/under/ARTS`, `/at/cerritos`, and the round's three answers).
2. *Correct its name* and *It is not a subject*: [#5515](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5515), **merged** `ec452a98`.
3. The handbook's lines and the 114 noncredit titles: **[#5516](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5516), CLEARED by COBIx at 08:14Z, no blockers (never push to it; the merge workflow merges it; then unsubscribe and open part 4)**, head `a1e6b82c97e1c354a6666ccea17304ee22d1a37c` (one commit on `main`), branch `claude/cc-subject-handbook-main`, worktree `cc1/wt_pr3`, label on, subscribed, ready since 08:1xZ. `test` passes and its Ready line is posted (08:1xZ); it waits for COBIx. COBIx's two options from #5515 are in it, each with a check and each broken once. **Never push to it once cleared.**
4. The old page goes: **built on top of part 3 as one commit**, branch `claude/cc-old-subjects-page-goes-main`, head `5d47d7d7`, worktree `cc1/wt_p4m` (the draft history is `claude/cc-old-subjects-page-goes`, `63a6694e`, in `cc1/wt_p4`).
   - **Everything is checked:** 230 test files name a file it changed; all pass, with `commons_credentials_card` on today's `main`. Both rounds of breaks, the browser look, accessibility, the headings, the link map (0 old, 0 dead, 0 waiting anywhere in COBI) and `check_generated.sh` (nothing stale) are done.
   - **COBIx's two options from #5516 are in part 4 (head `599f4f16` in `cc1/wt_p4m`; say so in the pull request):** a subject the handbook lists twice is on both lists (`handbook()`; *Any degree* 146), and a noncredit title's details link to its sibling titles. Each has its check (`cc_subject_handbook` 32 of 32).
   - **Left, all prepared:** when #5516 merges, run `cc1/open_p4.sh` (a fresh worktree `cc1/wt_pr4` on `main`, the diff from part 3, the commit, eight tests, the index check; it prints the head). Then `git push --force-with-lease origin HEAD:refs/heads/claude/cc-old-subjects-page-goes-main`; a draft pull request with `cc1/pr_p4.md` (both options are named in it), title *College Collections: the old Commons Subjects page goes (CC step 14, part 4 of 4)*; label `cobix-review`; ready; subscribe; the Ready file is `cc1/ready_p4.body.md` with a first line *Ready for COBIx review on <head>* and a blank line before it; `cc1/post_ready.sh PR HEAD FILE` in the background.

**Disk:** it filled up at 08:1xZ (each working copy is about 1.8 GB). Sixteen finished ones of merged branches are cleared with `git worktree remove`; 30 GB are free. Kept: `wt_notes`, `wt_p4m`, `wt_pr3`, `wt_p4`, `wt_t5` (server 8921), `wt_pr2`, `wt_p2`, `wt_codes`, `wt_ans`, and three with loose ends (`wt_hitA`, `wt_hitB`, `wt_prove`). Clear a copy once its pull request merges.

**Then, in this order** (what feeds a later item goes first):
1. **The 97 local codes (859 credit courses) that sit under a common subject their own printed name argues against** (task #34; COBIx has the finding on #3358; still to tell Sam). One statewide answer for a code covers every college. The live list shows it at confidence 100: Los Angeles Harbor's *A S American Sign Language* under AGRI, Modesto's *AP Anatomy and Physiology* under ARTS, Antelope Valley's *DA Dance* under DENT (62 colleges file that name under DANC). The rule is `cc1/mismatch2.py`: the row's `common_source` is `statewide_filing`, it has credit courses, and one other subject has the same printed name at 3 or more colleges and at least three times as many.
   - **Started:** worktree `cc1/wt_odd`, branch `claude/cc-codes-name-elsewhere`, on top of part 4 (`5d47d7d7`). `commons_jobs.js` holds the rule (`nameHomes`, `pointsElsewhere`), the items (`codenamesItems`: 58 items, 97 college codes, 859 courses, the same as `cc1/mismatch2.py`), the round `ROUNDS.codenames` (the codes round's answers and saves; two readings each: where the name points, and where it sits now, which keeps it there as a person's answer) and the job `JOBS.codenames`. Best examples for Sam: *PS Political Science* at 8 colleges, 65 courses, under Ethnic Studies (113 colleges file that name under Political Science); *Art History* under History at 7 colleges, 79 courses.
   - A person's `SUBJ:` row beats the statewide answer in `kb/_build_local_subject_titles.py` (lines 613 to 627).
   - **Done, head `221a47b8`:** (a) the Priority List job `codenames` (`commons_front.js`, counted by `codesLoad` through `J.rounds.codenames.figures`; `scripts/build_priority_items.js`). `commons_job_round` 129 of 129, `priority_owner_recheck` 15 of 15.
   - The new round has the *Find a local code* box too, so its address opens even while the job is off the list (`jobHere`); `commons_needs_you` 68 of 68.
   - (b) is done: `localCodeRows` gives `elsewhere`, the list has the filter *Name points elsewhere* (`/elsewhere`) and the details line *What its name says*; `cc_local_subject_codes` 44 of 44. *Curate it* needs no change: one reader (`codesItems(F, which)`) now serves both rounds and the Find box, so a code looked up shows the same two readings.
   - (c) is done: `tests/cc_codes_name_elsewhere.test.js` (18 checks), (S3) of `tests/commons_job_round.test.js` (134 in all), and eleven breaks (`cc1/breaks_odd.py`), all noticed.
   - **Left:** (d) the browser look is done (`cc1/look_odd.js`, `look_odd2.js`, server on 8922 from `cc1/wt_odd`): the round, the filter (97 rows), Find and the details line all read right, with no page error and nothing sideways at 1280 and 390. Such a code's confidence now reads what is left (1 of 100 for Los Angeles Harbor's *A S*), where the list said 100. Accessibility passes on both list targets; `cc_link_map` 71, `commons_needs_you` 68, `priority_owner_recheck` 15, `cc_local_subject_codes` 44; the lane line is in (19,995 of 20,000 bytes). `check_generated.sh`: nothing stale (one notice, the dependency map, which `main` rebuilds). **Left:** then, once part 4 has merged, `git diff 5d47d7d7..HEAD` onto a fresh `main`, a pull request with `cobix-review`, and a `cpl_memory` row.
2. **Item 15, one course editor in College Collections** (task #35). The plan is on #3358 (08:46Z, comment 8088972101): **15a** the confirm round takes any common course; **15b** the old card (`ccCard`, `coci_lookup.js` 1828 to 2110) loses its edits and links there; **15c** Gather moves to Collect with its saved filters. Left out with the reason: moving one college's course (`CRS:`, five saves ever).
   - **15a is written and tested, head `0aa89474` (its test 23 of 23; fourteen breaks, `cc1/breaks_ed.py`, all noticed, and one of them found a real fault: words matched only in the order typed; `cc_link_map` 71 of 71):** worktree `cc1/wt_odd`, branch `claude/cc-one-course-editor`, on top of the 97-codes branch (`221a47b8`; diff the pull request against that). It is a job of its own, `course` (not on the Priority List), at `#commons/lists/courses/job/course/<M-ID>`, and a Courses row's details link to it (*Correct it*, `#ccol-course-round`).
     - `commons_jobs.js`: `courseFile` (loads `unified_courses_data.js` only when someone looks a course up), `courseMatch` (a number, or words in a title, the shortest first), `courseItem`, `courseFound` (a promise of `{ n, items }`, at most 30, with a fresh read of the three saved fields), `courseSaid`, `courseLacks`, `courseLine`, `courseFacts`, `courseCheck` (stops if a field changed since the page showed it; each replaced row carries `was`, so Undo puts it back), `courseAfter`, `ROUNDS.course`, `JOBS.course`, export `courses`.
     - `commons_canonical_lists.js`: `roundWait` (a find that answers later), `K.ask`, `K.none`, `K.nameIs`, and the details link.
     - **Left:** `commons_job_round`, `cc_one_view`, `commons_needs_you`, `every_view_has_an_address`; the browser look at 1280 and 390 (server 8922 serves this worktree; the script `cc1/look_odd2.js` is the pattern); accessibility; the lane line (the file has 5 bytes of room, so shorten first); then its own pull request after the 97-codes one merges. Why the 10 MB file: 913 of 15,935 M-IDs have a common subject that differs from the number's letters, and 48 have none.
     - Three tests touch the old card: `coci_lookup`, `coci_list_cc_card`, `coci_list_doubt`.
3. Item 12 (exhibit filters and CER). #5465 (the nightly click-through) after about 11:45Z.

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
1. **The four pull requests of item 14**, then items 15 and 12: the live notes above.
2. **Done:** the two Credentials key numbers match their lists on `main` and live (7,206 and 126; #5510). Both story photos are served live.
3. **Two open failure issues.** #5487, *Live data checks*, closes by itself on its next green run (cron 23 past 1, 5, 9, 13, 17, 21 UTC). #5465 after the nightly click-through.
4. **The re-mint of the 130 ruled courses** under the [playbook](coursecontrolnumber_remint.md); it needs Sam's go. First add CNMH, DSPN and Uncrewed Aircraft System Technology to `kb/reference/mq_disciplines.json`. Read the rulings through `kb/misfile_rulings.py`.
5. **After item 14, a pull request of its own:** `kb/status/statewide_code_courses/` (11 MB, `kb/_statewide_subject_codes.py`, checked by `tests/statewide_subject_codes_test.py` (8)) and `kb/status/subject_title_guesses.json` (368 KB) have no page reader left. Look for Python and workflow readers first, then retire them with their builders.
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
