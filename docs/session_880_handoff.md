---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-26
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-26 UTC)

Spend: not available; 2026-12-25T16:01Z to 2026-12-26T19:15Z.

You are Sky 880. College Collections is the one Commons view, live at `#commons`, and the old views behind it are retiring one at a time. This checkpoint is light and saves; Sky 879 works on until Sam ends the session. The live short notes are on the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped here: `README.md`, `kb/README.md`, the Pipeline tab (no re-mint, no data load, no tab change) and a new KB note (#5518 carried its own). The lane file's changes ride in the open pull requests.

**Read in order:** this file · the shared memory page (`CPLBrain/wiki/concepts/shared-memory.md`) · [`lanes/commons.md`](reference/lanes/commons.md) · [`college_collections_lessons`](college_collections_lessons.md) · the last 3 days of [`sam_rulings`](reference/sam_rulings.md) · COBIx's newest comments on your open pull requests and on [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358).

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh <state dir>`. Clone with `--filter=blob:none`, never whole.
2. The COBIx merge workflow merges; sessions do not. A high-risk or `cobix-review` pull request takes *Ready for COBIx review on <head SHA>* once `test` passes. Merge `main` in only on a real conflict, once. Never push to a cleared one, never commit `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
3. Every College Collections pull request carries `cobix-review` and names *CC step N of the PR order*; `tests/cc_link_map.test.js` stays green.
4. Sam's work order (2026-11-20): collection first, data waves before fixes; collection fixes rank by the common courses they unblock.
5. **Merge order now:** [#5541](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5541) (table grants match the row-level rules; it waits on `test`, then on COBIx). Its follow-up is drafted and opens after it merges. This checkpoint waits on neither.

## Sam's words
- Opening the session: *"let's keep rolling with our queue. Max effort, College Collections first, plan before building."*
- **Mending comes first:** *"if the security and privacy vulnerabilities can be mended now or soon, perhaps that's the way to go."* A weakness goes to him in private, never into this repository, a pull request or shared notes (*"good call on the security vulnerabilities out of public eye!"*).
- **The student rows stay:** *"I don't want to lose any student data so advise"*, *"Keep rows, add counts"*, *"should be already keeping daily counts."* Nothing is deleted. The daily counts already exist, statewide since April 14 and by college since December 6.
- **The re-mint of the 130 waits for his go.** *"if some of these 88 moves involve that type of logic, we need to look at them before you make the change."* Then: *"No, you got it all right."*
- **His style for page text:** direct, descriptive statements that never open on How, What or Where. The limelight goes to the work of others.
- **The seal:** *"left corner looks even better!"*, *"no need for CO to clear."* It goes live, barely visible, in the upper left of College Collections.
- **A new nightly count:** *"yes, let's save students by credential daily."*
- All of today's rulings, word for word: the December 26 rows of [`sam_rulings`](reference/sam_rulings.md).

## What changed since the last checkpoint (#5528)
- **Item 12, parts 1 to 3:** one editor for an exhibit title ([#5529](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5529)), the old list's filters ([#5530](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5530)), credentials no college gives credit for, counted from MAP's record ([#5531](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5531)), and the old Common Exhibit Reference tab gone ([#5532](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5532)).
- **The public assistant** names the colleges MAP names ([#5533](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5533)), and only community colleges, with Cañada College spelled right ([#5534](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5534)).
- **The Exhibits list:** a save on a credential counts as curating it ([#5536](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5536)), so *Not curated* fell from 1,175 to 461. **Two subjects for Advanced AutoCAD** ([#5535](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5535)). **The confirm round** leaves out a course a person ruled into another subject ([#5538](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5538)).
- **The look and the words:** light from the title's corner ([#5537](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5537)), the Vision Statement and a line on hover for each card ([#5539](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5539)), and *Procedures*, two linked drawings of the work and the database ([#5540](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5540)).

## Next, in order
1. **Mending** ([#5541](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5541)): after it merges and applies, record one live read-back on it. Then its drafted follow-up, then a rule in *Live data checks* that keeps both true. Then #5419's line in `kb/migrations/.apply` (students per credential refresh with the nightly load; Sam's yes, December 25). One `.apply` line per merge.
2. **The relayed rulings (COBIx on #3358, 18:28Z and 18:32Z):** 232 fold rows, and *Disciplines to confirm* for 126 subjects. Show Sam the rows, get his word in chat, then write them by migration with a receipt. COBIx holds a strong objection on 2 single-card saves of batch 4. Five refolds need a field that says which C-ID they go to.
3. **The slide deck,** its own pull request: a *Slide deck* button beside *Database schema*, from the vision and basics to the technical, drawn from the words in `commons_how.js` and `VISION`.
4. **CPL type chips on every exhibit title,** built on `claude/cc-exhibit-path-chips` (one commit): rebase, two accessibility targets, then the pull request.
5. **The seal,** on `claude/cc-ghosted-seal`. **Students per credential, saved every night:** a new table in the pattern of `map_dash_student_totals_daily`, after #5419 is applied; plan on #3358 and Governance first.
6. **The Credit Recs card speaks for every exhibit,** not only ACE (plan on #3358, 18:01Z). **One SLO card and one PLO card,** each with two tabs, on `claude/cc-outcome-cards`.
7. **Item 12, part 4:** the Exhibits tab keeps *Rules*, *Requests* and *CPL-AI*; built in part on `claude/cc-exhibits-tab-lean`. Sam kept find and replace, *Edit* on any row, the download and *Combinations waiting*; the rest go with the old list.
8. **The last 400 exhibit names nobody touched:** a recheck on evidence, the doubtful ones ten at a time. **The truly unique SLO and PLO lists:** plan on #3358 first.
9. **The re-mint of the 130,** after Sam's go, under the [playbook](coursecontrolnumber_remint.md). First add CNMH, DSPN and Uncrewed Aircraft System Technology to `kb/reference/mq_disciplines.json`.
10. **A small workflow change:** run `python3 kb/_build_cid_pattern_folds.py --refresh` in `commons-data-main.yml` ahead of `kb/_mid_readiness.py`; check (5) of `tests/cid_pattern_folds_test.py` comes first.
11. **The memory sweep:** 22 lane files lack *This is the one note for this workstream*. **Two lanes wait while College Collections leads:** `common-subjects-reference` (MUSC's second apply; the WEXP list, #4416) and `program-requirements-harvest` (the night runs take the outline queue in order).

## Asked of Sam, no rush
- Was the CEO email in the letters tab sent, and when? A live sign-in test: ask for a code, type a wrong one, see that the box stays.
- **Both Phase 1 dates rest on a busy stretch.** In the last 7 days COBI collected about 2 programs a day and January 17 needs 48; it curated about 15 items a day and January 7 needs 630. Both dates move later as mid-December's days leave the 14-day window. COBIx agreed the rule stays.

## Queued, not started
- **A guard on Undo in the database.** The live delete policy on `kb_curation` lets any allowed reviewer delete any row; the page's own-rows filter is the only guard. COBIx proposes a small migration, with Sam's Governance ok (#5482).
- **1,345 courses held on codes with no title** wait on a rule for each kind of title (practicum, seminar, fieldwork). Count them by kind first (`kb/_held_subject_codes.py`), then make one short ask.
- **31 of the 3,414 courses waiting for a confirm have no local course left** (all tagged `no_member_courses`). Retiring them is the `foldretire` job.
- An outline or a term report handed over stays on the Priority List until its data file changes.

## What worked
- **Check what is already kept before proposing to build it.** Sam had to say twice that daily counts exist; one look at `kpi_history.json` and three tables settled it.
- Run every test that names a changed file before *ready*, with the link map in the background. It found an address that did nothing while the other drawing was open.
- A picture before a build: the light, the yellow card, the drawings and the seal each took one or two rounds that way.

Friction issues: [#5484](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5484), filed earlier in this session; none new.
