---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-27
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-26 UTC)

Spend: not available; 2026-12-25T16:01Z to 2026-12-27T01:10Z.

You are Sky 880. College Collections is the one Commons view, live at `#commons`, and the old views behind it are retiring one at a time. This checkpoint is light and saves; Sky 879 works on until Sam ends the session. The live short notes are on the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped here: `README.md`, `kb/README.md`, the Pipeline tab (no re-mint, no data load, no tab change) and a new KB note (#5518 carried its own). The lane file's changes ride in the open pull requests.

**Read in order:** this file · the shared memory page (`CPLBrain/wiki/concepts/shared-memory.md`) · [`lanes/commons.md`](reference/lanes/commons.md) · [`college_collections_lessons`](college_collections_lessons.md) · the last 3 days of [`sam_rulings`](reference/sam_rulings.md) · COBIx's newest comments on your open pull requests and on [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358).

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh <state dir>`. Clone with `--filter=blob:none`, never whole.
2. The COBIx merge workflow merges; sessions do not. A high-risk or `cobix-review` pull request takes *Ready for COBIx review on <head SHA>* once `test` passes. Merge `main` in only on a real conflict, once. Never push to a cleared one, never commit `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
3. Every College Collections pull request carries `cobix-review` and names *CC step N of the PR order*; `tests/cc_link_map.test.js` stays green.
4. Sam's work order (2026-11-20): collection first, data waves before fixes; collection fixes rank by the common courses they unblock.
5. **Merge order now:** [#5557](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5557) (the deck's counted figures), then mark [#5558](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5558) ready the same minute (the deck itself). [#5562](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5562) (a course folds into any C-ID on file) and [#5563](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5563) (every list downloads; *Combinations waiting*) merge by themselves. All four are cleared by COBIx. [#5565](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5565) (a pull request's run compares check counts) and [#5566](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5566) (the exhibit names) are drafts that wait on their own tests.

## Sam's words
- Opening the session: *"let's keep rolling with our queue. Max effort, College Collections first, plan before building."*
- **Mending comes first:** *"if the security and privacy vulnerabilities can be mended now or soon, perhaps that's the way to go."* A weakness goes to him in private, never into this repository, a pull request or shared notes (*"good call on the security vulnerabilities out of public eye!"*).
- **The student rows stay:** *"I don't want to lose any student data so advise"*, *"Keep rows, add counts"*, *"should be already keeping daily counts."* Nothing is deleted. The daily counts already exist, statewide since April 14 and by college since December 6.
- **The re-mint of the 130 waits for his go.** *"if some of these 88 moves involve that type of logic, we need to look at them before you make the change."* Then: *"No, you got it all right."*
- **His style for page text:** direct, descriptive statements that never open on How, What or Where. The limelight goes to the work of others.
- **The deck:** *"deck looks great!"*, *"you did it! the cerritos slide captures it. Amazing!!! package it and let's gooooo!!!"* Then four briefs through COBIx: a closing slide on what the Chancellor's Office can align, sponsor and unlock, colleges asked for nothing new; a wider slide on systems and partners; each total beside its consolidated count; presenter tools. He asked at 3:49 PM PT on December 26: *"is the revised deck up on college collections yet?"* **Tell him the moment it is, with the link, a PDF and the PowerPoint.**
- **The names on the Exhibits list:** *"keep looking. And hopefully that number will shrink, shrink, shrink down to very small."*
- **Credit Recs:** *"too narrowly associate with ACE. Every exhibit has one or more credit recommendations (CRs)."*
- All of today's rulings, word for word: the December 26 rows of [`sam_rulings`](reference/sam_rulings.md).

## What changed since the last checkpoint (#5552)
- **The nightly database check is live** ([#5551](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5551)): eight counts, all 0 when well, each reviewed exception with its reason. Its first run was green.
- **One SLOs card and one PLOs card, each with two tabs** ([#5554](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5554)), and the Credit Recs card reads its share, *97% curated, local and statewide* ([#5553](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5553), [#5559](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5559)).
- **The Exhibits tab gave up its Queue and Progress pages** ([#5560](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5560), CC step 12).
- **The Courses rulings of December 26 are built as one add-only file** ([#5555](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5555), 2,920 rows). **Nothing is applied.**
- **`main` was red from 4 PM to 5:04 PM PT on December 26, by a miss of mine.** #5560 took out a check and kept its recorded count. A pull request's fast run never compared the counts, so it passed there. [#5564](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5564) mended the count; [#5565](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5565) closes the gap.

## Next, in order
1. **The deck goes live.** After [#5557](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5557) merges: mark [#5558](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5558) ready; see that `collection_totals()` exists and `select public.database_check();` still gives eight zeros; start `harvest-gap-census.yml` and read its live-counts log for a time-out (COBIx: the function's own limit may not lengthen the call; if it times out, set the limit on the job's connection). Then walk the deck on the live site and tell Sam.
2. **The Courses rulings wait for Sam's typed yes** (asked four times on December 26). After it: a fresh read of the 2,920 keys, a one-line `.apply` pull request, the read-back on the receipt, then `kb/fold_rulings.py` and `kb/_build_cid_pattern_folds.py --refresh`. The 83 retires are a re-mint and stay on hold. Five folds wait for Sam in the fold round of [#5562](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5562): Palomar WTE 272 and San Bernardino Valley WST 62 into WWTR 140 X, Santa Rosa EMC 162 into EMS 101 X, Copper Mountain CS 086A into COMP 132, Reedley MUS 21 into MUS 171.
3. **Item 12, part 4:** find and replace is built on `claude/cc-find-and-replace` (22 checks; it carries COBIx's two notes on [#5563](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5563)). Rebase it with `git rebase --onto origin/main 3908266d` once #5563 merges, then open it. After it is live, the old list goes; bare `#exhibits` opens Rules and `#exhibits/list` lands on the College Collections list.
4. **The exhibit names** ([#5566](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5566)): 226 of the 461 pass on evidence, so the list falls to 235 after the next nightly. The rest, in order: ten electrical and nine carpentry modules whose real names American River College lists; the few exam titles with an official course title; the certifications against their issuers; the doubtful ones to Sam ten at a time. *(Industry Certification)* at the end of a name is his own December 15 split of exams from certifications, never a leftover.
5. **A small database change for the public forms,** `claude/form-day-limits`, opens once #5557 merges, since `kb/migrations/.apply` names one file at a time.
6. **Six exhibit titles he accepted lose *(Industry Certification)*** after his yes: INSERT only, with a receipt.
7. **The truly unique lists of SLOs and PLOs:** a plan on [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358) first. On December 26, 274,352 SLO statements held 223,665 different wordings, and 62,470 PLO statements held 43,242.
8. **The re-mint of the 130,** after Sam's go, under the [playbook](coursecontrolnumber_remint.md). First add CNMH, DSPN and Uncrewed Aircraft System Technology to `kb/reference/mq_disciplines.json`. Cerritos's ironworker courses belong in it: several share a common course only because their titles share a numeral.
9. **A small workflow change:** run `python3 kb/_build_cid_pattern_folds.py --refresh` in `commons-data-main.yml` ahead of `kb/_mid_readiness.py`; check (5) of `tests/cid_pattern_folds_test.py` comes first.
10. **Lanes that wait while College Collections leads:** `common-cr-reference` and `org-phrase-scope-auth` (each NEXT is in its lane), `common-subjects-reference` (MUSC's second apply; the WEXP list, #4416), `program-requirements-harvest` (the night runs take the outline queue in order), `cer-procedures` (its NEXT is in the lane) and `sierra-false-absences` (one deploy, asked of COBIx). **The memory sweep:** 22 lane files lack *This is the one note for this workstream*.

## Asked of Sam, no rush
- Was the CEO email in the letters tab sent, and when? A live sign-in test: ask for a code, type a wrong one, see that the box stays.
- **Both Phase 1 dates rest on a busy stretch.** In the last 7 days COBI collected about 2 programs a day and January 17 needs 48; it curated about 15 items a day and January 7 needs 630. Both dates move later as mid-December's days leave the 14-day window. COBIx agreed the rule stays.

## Queued, not started
- **A database guard on Undo** (COBIx's option on #5482), with Sam's Governance ok.
- **1,345 courses held on codes with no title** wait on a rule for each kind of title (practicum, seminar, fieldwork). Count them by kind first (`kb/_held_subject_codes.py`), then make one short ask.
- **31 of the 3,414 courses waiting for a confirm have no local course left** (all tagged `no_member_courses`). Retiring them is the `foldretire` job.
- An outline or a term report handed over stays on the Priority List until its data file changes.

## What worked
- **Look at `main`'s own run after each merge.** A pull request can be green and turn `main` red.
- **Ask where an odd name came from before calling it a leftover.** The receipt of an earlier batch said the suffix was deliberate, and saved Sam a needless question.
- **A rule tested on the cases that shaped it proves little.** 582 names read by hand gave six more guards.
- **A trial copy of the database before the pull request.** A throwaway Postgres with one planted fault for each count found that a check would have cried wolf on its first night.
- **A share read from a built file needs two steps:** first the line, then, once `main` has built it, the card that shows it.

Friction issues: [#5484](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5484), filed earlier in this session; none new.
