---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-26
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-26 UTC)

Spend: not available; 2026-12-25T16:01Z to 2026-12-26T21:35Z.

You are Sky 880. College Collections is the one Commons view, live at `#commons`, and the old views behind it are retiring one at a time. This checkpoint is light and saves; Sky 879 works on until Sam ends the session. The live short notes are on the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped here: `README.md`, `kb/README.md`, the Pipeline tab (no re-mint, no data load, no tab change) and a new KB note (#5518 carried its own). The lane file's changes ride in the open pull requests.

**Read in order:** this file · the shared memory page (`CPLBrain/wiki/concepts/shared-memory.md`) · [`lanes/commons.md`](reference/lanes/commons.md) · [`college_collections_lessons`](college_collections_lessons.md) · the last 3 days of [`sam_rulings`](reference/sam_rulings.md) · COBIx's newest comments on your open pull requests and on [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358).

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh <state dir>`. Clone with `--filter=blob:none`, never whole.
2. The COBIx merge workflow merges; sessions do not. A high-risk or `cobix-review` pull request takes *Ready for COBIx review on <head SHA>* once `test` passes. Merge `main` in only on a real conflict, once. Never push to a cleared one, never commit `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
3. Every College Collections pull request carries `cobix-review` and names *CC step N of the PR order*; `tests/cc_link_map.test.js` stays green.
4. Sam's work order (2026-11-20): collection first, data waves before fixes; collection fixes rank by the common courses they unblock.
5. **Merge order now:** [#5550](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5550) (the Credit Recs card's goal and first measure, part 1 of 2) and [#5551](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5551) (a nightly database check). Both wait on COBIx. The newer short notes are on the branch `claude/s880-notes`.

## Sam's words
- Opening the session: *"let's keep rolling with our queue. Max effort, College Collections first, plan before building."*
- **Mending comes first:** *"if the security and privacy vulnerabilities can be mended now or soon, perhaps that's the way to go."* A weakness goes to him in private, never into this repository, a pull request or shared notes (*"good call on the security vulnerabilities out of public eye!"*).
- **The student rows stay:** *"I don't want to lose any student data so advise"*, *"Keep rows, add counts"*, *"should be already keeping daily counts."* Nothing is deleted. The daily counts already exist, statewide since April 14 and by college since December 6.
- **The re-mint of the 130 waits for his go.** *"if some of these 88 moves involve that type of logic, we need to look at them before you make the change."* Then: *"No, you got it all right."*
- **His style for page text:** direct, descriptive statements that never open on How, What or Where. The limelight goes to the work of others.
- **The deck and the Cerritos pathway:** *"deck looks great! change Vision 2030 to College Collections Vision 2030"*, *"I want to add an example slide from CPL Pathways that shows visually have a student and college would see a clarified pathway"*, and on the picture: *"you did it! the cerritos slide captures it. Amazing!!! package it and let's gooooo!!!"*
- **Credit Recs:** *"too narrowly associate with ACE. Every exhibit has one or more credit recommendations (CRs)."*
- All of today's rulings, word for word: the December 26 rows of [`sam_rulings`](reference/sam_rulings.md).

## What changed since the last checkpoint (#5542)
- **The slide deck** ([#5547](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5547)): a *Slide deck* button on College Collections, from the vision to the technical. [#5549](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5549) adds the Cerritos ironworker pathway and gives every slide a word in its address (`#commons/lists/slides/pathway`). Sam holds a PDF and a PowerPoint of it.
- **The look and the words:** the seal in the upper left ([#5544](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5544)), a CPL type chip on every exhibit title ([#5546](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5546)), and 62 labels that name the thing itself ([#5548](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5548)).
- **Mending:** two permission fixes are applied and read back ([#5541](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5541), [#5543](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5543)). **Students per credential** are saved every night ([#5545](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5545), 802 credentials on the first night).

## Next, in order
1. **After [#5551](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5551) merges:** the migration applies from `main`. Read `select public.database_check();` back (eight counts, all 0), then start `database-check.yml` once by hand. The account list, an incident plan and a restore rehearsal go to Sam in private.
2. **Credit Recs, part 2,** once `main` has rebuilt `kb/status/priority_items.json` with the new line: `PROGRESS.crs` in `commons_canonical_lists.js` reads `cr_rows_settled`, *of local and statewide CRs curated*, with a check in `commons_card_goals.test.js`. COBIx's two small options on #5548 join it: *Why (optional)* becomes *Reason (optional)*, *Why it stays* becomes *Reason to keep*.
3. **The relayed Courses rulings (COBIx on #3358, 18:28Z to 19:48Z):** 232 fold rows, 84 on emptied numbers, about 2,600 subject confirmations. **Nothing is written until Sam says yes in session;** he was asked three times on December 26. Holds: `MUSI M1326`, `MANU M1064`, `COMP M9074`, and five refolds that need a field for their C-ID.
4. **One SLO card and one PLO card,** each with two tabs, on `claude/cc-outcome-cards`. Then the truly unique lists; plan on #3358 first.
5. **The fold round,** a small pull request: *Fold* as the default except for With Support and Honors, and a picker for another C-ID.
6. **Item 12, part 4:** the Exhibits tab keeps *Rules*, *Requests* and *CPL-AI*, on `claude/cc-exhibits-tab-lean`. Sam kept find and replace, *Edit* on any row, the download and *Combinations waiting*.
7. **The last 400 exhibit names nobody touched:** a recheck on evidence, the doubtful ones ten at a time.
8. **The re-mint of the 130,** after Sam's go, under the [playbook](coursecontrolnumber_remint.md). First add CNMH, DSPN and Uncrewed Aircraft System Technology to `kb/reference/mq_disciplines.json`. Cerritos's ironworker courses belong in it: several share a common course only because their titles share a numeral.
9. **A small workflow change:** run `python3 kb/_build_cid_pattern_folds.py --refresh` in `commons-data-main.yml` ahead of `kb/_mid_readiness.py`; check (5) of `tests/cid_pattern_folds_test.py` comes first.
10. **Lanes that wait while College Collections leads:** `common-subjects-reference` (MUSC's second apply; the WEXP list, #4416), `program-requirements-harvest` (the night runs take the outline queue in order), `cer-procedures` (its NEXT is in the lane) and `sierra-false-absences` (one deploy, asked of COBIx). **The memory sweep:** 22 lane files lack *This is the one note for this workstream*.

## Asked of Sam, no rush
- Was the CEO email in the letters tab sent, and when? A live sign-in test: ask for a code, type a wrong one, see that the box stays.
- **Both Phase 1 dates rest on a busy stretch.** In the last 7 days COBI collected about 2 programs a day and January 17 needs 48; it curated about 15 items a day and January 7 needs 630. Both dates move later as mid-December's days leave the 14-day window. COBIx agreed the rule stays.

## Queued, not started
- **A database guard on Undo** (COBIx's option on #5482), with Sam's Governance ok.
- **1,345 courses held on codes with no title** wait on a rule for each kind of title (practicum, seminar, fieldwork). Count them by kind first (`kb/_held_subject_codes.py`), then make one short ask.
- **31 of the 3,414 courses waiting for a confirm have no local course left** (all tagged `no_member_courses`). Retiring them is the `foldretire` job.
- An outline or a term report handed over stays on the Priority List until its data file changes.

## What worked
- **A trial copy of the database before the pull request.** A throwaway Postgres with one planted fault for each count found that a check would have cried wolf on its first night.
- **Read what a figure covers before printing it.** The 97% on Credit Recs counts local and statewide exhibits only, so the words say so.
- **A share read from a built file needs two steps:** first the line, then, once `main` has built it, the card that shows it.
- **Give a page's parts words, never numbers, in an address.** One new slide moved every later number.
- Compare the real page with the approved picture part by part; two panels were missing.

Friction issues: [#5484](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5484), filed earlier in this session; none new.
