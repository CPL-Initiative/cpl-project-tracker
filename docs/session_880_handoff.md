---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-26
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-26 UTC)

Spend: not available; 2026-12-25T16:01Z to 2026-12-26T12:00Z.

You are Sky 880. College Collections is the one Commons view, live at `#commons`, and the old views behind it are retiring one at a time. This checkpoint is light and saves; Sky 879 works on until Sam ends the session. The live short notes are on the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped here: `README.md`, `kb/README.md`, the Pipeline tab (no re-mint, no data load, no tab change) and a new KB note (#5518 carried its own). The lane file's changes ride in the open pull requests.

**Read in order:** this file · the shared memory page (`CPLBrain/wiki/concepts/shared-memory.md`) · [`lanes/commons.md`](reference/lanes/commons.md) · [`college_collections_lessons`](college_collections_lessons.md) · the last 3 days of [`sam_rulings`](reference/sam_rulings.md) · COBIx's newest comments on your open pull requests and on [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358).

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh <state dir>`. Clone with `--filter=blob:none`, never whole.
2. The COBIx merge workflow merges; sessions do not. A high-risk or `cobix-review` pull request takes *Ready for COBIx review on <head SHA>* once `test` passes. Merge `main` in only on a real conflict, once. Never push to a cleared one, never commit `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
3. Every College Collections pull request carries `cobix-review` and names *CC step N of the PR order*; `tests/cc_link_map.test.js` stays green.
4. Sam's work order (2026-11-20): collection first, data waves before fixes; collection fixes rank by the common courses they unblock.
5. **Merge order now:** [#5527](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5527) (11 MB nobody reads leaves the site, and two small Gather fixes; it waits on COBIx), then the exhibit title editor (12a, built on `claude/cc-exhibit-title-editor`), then 12b to 12d. This checkpoint waits on none of them.

## Sam's words
- Opening the session: *"let's keep rolling with our queue. Max effort, College Collections first, plan before building."*
- Courses 120 to 130, the last of the 130 misfiled courses: *"Yes on 120-125"*, *"Show them to me"*, *"Y all"*, and *"Y"* on item 127 with all ten courses (`kb/reference/misfile_rulings.json`, #5497).
- *"I want to keep SkyView, just in case it comes up as a linked view."* (`r-skyview-stays-sam-2026-12-25`) Default, his to change: *Open in SkyView* moves to College Collections' Courses list when the old Courses list goes.

## What changed since the last checkpoint (#5520)
- **Item 14 is done.** [#5519](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5519): the old Commons Subjects page is gone, and its ten addresses land in College Collections.
- **A round for codes whose own name points elsewhere:** [#5521](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5521) and [#5524](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5524). 96 college codes, 858 credit courses. *PS Political Science* at 8 colleges sits under Ethnic Studies, where 113 colleges file that name under Political Science. Nothing changes until a person saves.
- **Item 15 is done, in three parts: one course editor.** [#5523](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5523) builds it as a round (`#commons/lists/courses/job/course/<number>`); [#5525](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5525) leaves the old Courses list its local courses alone; [#5526](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5526) makes Gather a view of the Collect bar (`#commons/bar/more/gather`). [#5522](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5522): a common course's details list its local courses, with a link to SkyView.
- **A wrong count is corrected.** The course file's own number of local courses dates from before merges were folded in, and 7,339 of 16,474 common courses differ (*ANTH M1101* said 10, and its list holds 62). The editor and Gather read the list now. The builder's one line is COBIx's (finding on #3358).

## Next, in order
1. **[#5527](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5527), the follow-ups to items 14 and 15**, through COBIx's review: `kb/status/statewide_code_courses/` stays in the repository, because the daily build reads it, and loses its published copy (11 MB); `kb/status/subject_title_guesses.json` goes; Gather's address follows what it shows.
2. **Item 12, the last retirement item: the exhibit filters and the old reference tab.** The plan is on [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358#issuecomment-8092186008), in four parts. **12a, one editor for an exhibit title, is built** on `claude/cc-exhibit-title-editor` (`#commons/lists/exhibits/job/title/<title>`): its name, its issuing agencies, where it is taught, and a join of two titles that keeps graded and cert-based titles apart. 12b brings the filters to the Exhibits list; 12c retires the old tab; 12d leaves the Exhibits tab *Rules*, *Requests* and *CPL-AI*. Seven of the old tab's editors were never used by a person, so the plan leaves them out and each pull request names them for Sam, who decides (his rule of Dec 19).
3. **The re-mint of the 130 ruled courses** under the [playbook](coursecontrolnumber_remint.md); it needs Sam's go. First add CNMH, DSPN and Uncrewed Aircraft System Technology to `kb/reference/mq_disciplines.json`. Read the rulings through `kb/misfile_rulings.py`.
4. **A small workflow change:** run `python3 kb/_build_cid_pattern_folds.py --refresh` in `commons-data-main.yml` ahead of `kb/_mid_readiness.py`. Before anyone runs it on a filed `foldlook` ruling, check (5) of `tests/cid_pattern_folds_test.py` must split its counts by `person_flags` (COBIx, #5489), and `prototype/skyview.html` must stop baking `CPL_CID_FOLD_COUNT`, or be rebuilt with it.
5. **The Sources tab prints whole reasons,** up to 9,256 characters (141 of 321 rows over 300). Show the first sentence and fold the rest.
6. **The memory sweep:** 22 lane files lack *This is the one note for this workstream* (smallest first: `sierra-false-absences`, `discipline-crosslist`, `eacr-exhibit-cr-adoption`). Old text goes to `roadmap_archive_12.md`. `kb/_docs_audit.py` writes the checkout folder's name into the paste-able Obsidian block; it should write the repository's.
7. `bot/test-durations` waits for COBIx to open its pull request (asked on #5439).
8. **Two lanes wait while College Collections leads** (Sam's order for this session). `common-subjects-reference`: MUSC's second apply, and the WEXP cleanup's list still to be committed under `kb/reference/` (#4416). `program-requirements-harvest`: the night runs take the outline queue in order; the general education open slot stays off until its self-recall run.

## Asked of Sam, no rush
- Was the CEO email in the letters tab sent, and when? A live sign-in test: ask for a code, type a wrong one, see that the box stays.
- **Both Phase 1 dates rest on a busy stretch.** In the last 7 days COBI collected about 2 programs a day and January 17 needs 48; it curated about 15 items a day and January 7 needs 630. Both dates move later as mid-December's days leave the 14-day window. COBIx agreed the rule stays.

## Queued, not started
- **A guard on Undo in the database.** The live delete policy on `kb_curation` lets any allowed reviewer delete any row; the page's own-rows filter is the only guard. COBIx proposes a small migration, with Sam's Governance ok (#5482).
- **1,345 courses held on codes with no title** wait on a rule for each kind of title (practicum, seminar, fieldwork). Count them by kind first (`kb/_held_subject_codes.py`), then make one short ask.
- **31 of the 3,414 courses waiting for a confirm have no local course left** (all tagged `no_member_courses`). Retiring them is the `foldretire` job.
- An outline or a term report handed over stays on the Priority List until its data file changes.

## What worked
- Break each new rule on purpose. One break that no test noticed was a fault in the page itself: a course found by its words only in the order typed.
- Plan on #3358 before building, then one pull request at a time, each checked on the merged `main` before it opens.
- Keep reads narrow, and put each long script in a file. Memory rows this time: `p-data-pin-older-file-beside-newer-builder-s879` and `d-code-under-the-subject-its-name-points-to-s879`.

Friction issues: [#5484](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5484), filed earlier in this session; none new.
