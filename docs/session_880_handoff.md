---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-26
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-26 UTC)

You are Sky 880. Sky 879 is still working when this is written (03:25Z). It is a saving checkpoint, the third of the day, run on Rule 9's commit count, and it is light. The live short notes are on the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped: `README.md`, `kb/README.md` and the Pipeline tab (no re-mint, no data load, no tab change), a new KB note, the lane file (each pull request below already updated `lanes/commons.md`), and the vault note (written on Dec 25, updated at the close).

## The live notes (07:52Z Dec 26, real clock; newer than the checkpoint's copy)

**The forty-second compact's line is on #3358 (07:35Z, comment 8087747611).** Scratch files are in `/tmp/claude-0/s/846507693353/scratchpad/cc1/`; the finished work's detail is in each pull request.

**Merged since the checkpoint:** #5507 (the old front page's removal), #5508, #5509 (the checkpoint), #5510 (every key number opens what it counts), #5511 (story photos), #5513 (no internal name in a list's details), #5512 (item 14, part 1), #5514 (a test that waits for the page). Celeste's and Jeremiah's photos came in the 07:32Z stories run (`fa70cc73`).

**Retirement item 14 (task #31): the old Commons Subjects page retires into the Subjects card, four CC pull requests** (plan on #3358, 05:47Z). No person has saved on the old page since November 27.
1. *Local subject codes*: [#5512](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5512), **merged** `431c4f52`. Left: a look on the live site.
2. *Correct its name* and *It is not a subject*: [#5515](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5515), **merged** `ec452a98`, unsubscribed. COBIx left three options (its comment of 07:49Z): **adopt 1 and 2 in part 3's pull request and say so there**; 3 (the lane's stale NEXT line) is done in part 4.
   - *Option 1:* `codesCheck` in `commons_jobs.js` (about line 610) returns the ids it counted in `same`, and `codesRest` (603 to 607) keeps an open college when it was just written or was already right, so a rename at one of two colleges brings both back for their common subject.
   - *Option 2:* the *not a subject* no-op guard also asks `!v.common_code`, so an old row holding both is cleaned.
   - A check of each in (S2) of `tests/commons_job_round.test.js`, and each broken once.
3. **NEXT TO OPEN.** The handbook's lines and the 114 noncredit titles, on `main` in `cc1/wt_pr3` (detached), pushed as branch **`claude/cc-subject-handbook-main`**, head `f9b1340d` (use this branch for the pull request; `claude/cc-subject-handbook` was the draft). COBIx's options 1 and 2 are in the code (`cc1/p3opt.py`: `codesCheck` returns the ids in `same`, `codesRest` keeps them; *not a subject* also asks `!v.common_code`). **Left:** a check of each in (S2) of `tests/commons_job_round.test.js` and its floor, each broken once; run `commons_job_round`, `cc_subject_handbook`, `cc_local_subject_codes`, `cc_numbers_open_what_they_count`, `cc_link_map`; one commit; draft pull request with `cc1/pr_p3.md` (add the two options), label `cobix-review`, ready, subscribe, Ready line through `cc1/post_ready.sh`. Then `python3 cc1/p3opt.py` on part 4's tree when it is rebased.
4. The old page goes: branch `claude/cc-old-subjects-page-goes`, worktree `cc1/wt_p4`; its own change is `git diff 14a81b65 HEAD`.
   - **Done:** the script and its 14 tests are gone; every old address lands (17 shapes checked in `tests/old_addresses_land.test.js`); `tests/cc_code_courses.test.js` (16 checks); floors and timings; `CLAUDE.md`, the lane, the retirement plan and two more documents (`cc1/docs_p4.py`).
   - **Done since (head `9bcf4e3c`):** both rounds of breaks (21; every one the code still holds is noticed). The browser found two faults the test had missed, both fixed: a person who arrived signed out at a code with a space in it and then signed in got no row (`bootAgain` read the encoded address back); and each course linked a *common course* that only 43,924 of 130,595 times had a row in the Courses list, because the file's M-IDs are the state list's of July 2026, before the re-mints (`coci-lookup-identity-column-predates-remints-2026-10-20`). A line now gives the number, title, *noncredit*, and the C-ID or common course number, with no link and no M-ID. `tests/cc_code_courses.test.js` has 20 checks.
   - **Both faults in the pictures are fixed (head `70c6c28d`, 22 checks):** a code only the catalog prints (98 of them) counts its catalog's courses, never 0 (`catalog` in `localCodeRows`), and the link to a catalog page shows its site (`siteOf`), not up to 161 characters of address.
   - **Done (head `3cfe19db`):** the accessibility target `commons-lists-one-code` (it found the *Show all* button gray on gray in the dark theme; it is an underlined word now; `commons-lists` and `commons-lists-local-codes` pass too); the link map is rebuilt (0 old, 0 dead, 0 waiting anywhere in COBI).
   - **Done (head `63a6694e`):** the link map vouches for one code's address (71 of 71). The pull request text is `cc1/pr_p4.md`, the commit message `cc1/msg_p4.txt`.
   - **Running:** the sweep (`cc1/p4_sweep.log`, `cc1/p4_tests.out`): do not edit `wt_p4` until it ends.
   - **Left, in order:** read the sweep; the Python tests that name a touched file; `heads` for the codes list; `bash scripts/check_generated.sh` in the background. Its pull request opens after part 3's merges.
   - `cc1/wt_t5` (server 8921) shows part 4: `git checkout -q --detach claude/cc-old-subjects-page-goes` there after each commit.

**Then** item 15 (Courses: Rename, Set the discipline, Confirm, and the one-course move `CRS:`), then item 12. #5465 (the nightly click-through) after about 11:45Z.

**A follow-up of its own (COBIx has it on #3358; still to tell Sam): 97 local codes (859 credit courses) sit under a common subject their own printed name argues against,** because one statewide answer for a code covers every college. Example: Antelope Valley's DA *Dance* is under DENT, and 62 colleges file that name under DANC. Default: a second set in the codes round, one college's code at a time, that other subject as COBI's pick. Nothing is changed by machine.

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
2. **`credentials/` on `main`:** walk it once `kb/status/commons.json` is rebuilt (expect 7,206 and 126 the same); then task #27 is done.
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
