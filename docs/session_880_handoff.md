---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-26
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-26 UTC)

Spend: not available; 2026-12-25T16:01Z to 2026-12-26T04:40Z.

You are Sky 880. The College Collections round is finished: steps 0 to 8 are merged and live, so this is the clean point to start from. This checkpoint is light and saves; Sky 879 works on until Sam ends the session. The live short notes are on the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped here: `README.md`, `kb/README.md`, the Pipeline tab (no re-mint, no data load, no tab change) and a new KB note.

**Read in order:** this file · the shared memory page (`CPLBrain/wiki/concepts/shared-memory.md`) · [`lanes/commons.md`](reference/lanes/commons.md) · [`college_collections_lessons`](college_collections_lessons.md) · the last 3 days of [`sam_rulings`](reference/sam_rulings.md) · COBIx's newest comments on your open pull requests and on [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358).

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh <state dir>`. Clone with `--filter=blob:none`, never whole.
2. The COBIx merge workflow merges; sessions do not. A high-risk or `cobix-review` pull request takes *Ready for COBIx review on <head SHA>* once `test` passes. Merge `main` in only on a real conflict, once. Never push to a cleared one, never commit `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
3. Every College Collections pull request carries `cobix-review` and names *CC step N of the PR order*; `tests/cc_link_map.test.js` stays green.
4. Sam's work order (2026-11-20): collection first, data waves before fixes; collection fixes rank by the common courses they unblock.
5. **Merge order now:** [#5508](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5508) (the Commons opens without 231 KB it never used; COBIx's two options on #5507), then this checkpoint. Neither waits on the other.

## Sam's words
- Opening the session: *"let's keep rolling with our queue. Max effort, College Collections first, plan before building."*
- Courses 120 to 130, the last of the 130 misfiled courses: *"Yes on 120-125"*, *"Show them to me"*, *"Y all"*, and *"Y"* on item 127 with all ten courses (`kb/reference/misfile_rulings.json`, #5497).
- *"I want to keep SkyView, just in case it comes up as a linked view."* (`r-skyview-stays-sam-2026-12-25`) Default, his to change: *Open in SkyView* moves to College Collections' Courses list when the old Courses list goes.

## What changed since the last checkpoint (#5506)
- **#5505:** the Collect bar's Sources tab names no person, and its times read right.
- **#5507, step 8, the removal:** the old front page's drawing is gone, about 8,200 lines net. Seven collection figures returned to the bar's Colleges tab, the Outlines tab says how many catalogs were checked, and the held codes list marks the codes already ruled on. Read back live: 20 of 20 old addresses land in College Collections, no page error.
- **#5508** is open (above).
- The Commons lane file is down from 34 KB to under 18 KB; its log is word for word in [`roadmap_archive_12`](roadmap_archive_12.md).

## Next, in order
1. **Key numbers open what they count** (Sam, 2026-11-05: *a figure card opens what it counts*). 14 of the 27 open a list that cannot show their rows. One College Collections pull request, from `main`. `KEYS` and `QUEUES` in `commons_canonical_lists.js` (a row carries `r.queues[id]`), then each rule in `scripts/commons_clickthrough.json` reads `same`. Measured, number by number:
   - *Mappers not asked* 37 and *refuse* 24 (`ppm`), *issuers not in MAP* 1,277 and *with no credit yet* 46 (`agency_issuers`), *training agencies with no credit* 3 and *naming no agency* 2 (`training_agencies`), *partner programs with no credential* (`offerings`), *industry credentials with no skills* 7,270 of 7,522 (`credentials`, an empty `narrative.skills`): a filter each.
   - *Credentials in MAP with no skills* leads to `skills` today: a filter on `credentials`; its line is in `phase1.lines`.
   - *Credentials with no college giving credit* 1,569 of 3,192: that population is the Exhibits list; credit per title is `n_articulation_lines` in `credential_reference_data.js`, read only when the filter is on.
   - *Exhibit titles to completion* 1,755: local titles whose credential has no `reviewed_at`, counted in `loadExhibits`.
   - *Common courses with no description* 537: the tag `blank_description` in `kb/row_audit/latest.json` (10 MB), read only when the filter is on. Check that all 537 are in the list.
   - *Courses held until a code is picked* 1,345: 415 codes in `kb/status/held_subject_codes.json`, a *Held codes* queue beside the Subjects list. It is half of retirement item 14.
   - *MAP wordings that differ* 6,550 pairs: only counts exist, so the number stays plain.
2. **Two open failure issues** (COBIx knows this session takes them). [#5487](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5487), *Live data checks*: suites 2 and 4 failed on `5448e693`, run 51835853604. [#5465](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5465), *Commons click-through*: the run of about 11:45Z Dec 26 is the first to walk the new view.
3. **The re-mint of the 130 ruled courses** under the [playbook](coursecontrolnumber_remint.md); it needs Sam's go. First add CNMH, DSPN and Uncrewed Aircraft System Technology to `kb/reference/mq_disciplines.json`. Read the rulings through `kb/misfile_rulings.py`.
4. **Retirement items 12, 14 and 15** ([plan](reference/commons_views_retirement_plan.md)): the exhibit filters and the CER tab · the old Subjects view, with its unused `embed` code · a course's Rename, Set the discipline and Confirm. When the Exhibits list shows common subjects, it must read the live `subj_override` rows (COBIx, #5490).
5. **A small workflow change:** run `python3 kb/_build_cid_pattern_folds.py --refresh` in `commons-data-main.yml` ahead of `kb/_mid_readiness.py`. First, check (5) of `tests/cid_pattern_folds_test.py` must split its counts by `person_flags` (COBIx, #5489), and `prototype/skyview.html` must stop baking `CPL_CID_FOLD_COUNT`, or be rebuilt with it.
6. **Read back** after the next daily build, #5463: Marin SPCH 155 in COMM M10AZ, COMM 155 in RTV M1001, Reedley AS 4 in AGAS M1139, no course lost.
7. **The Sources tab prints whole reasons,** up to 9,256 characters (141 of 321 rows over 300): show the first sentence and fold the rest. `UTC` in `kb/_collect_hunts.py` could also read `+00:00` (COBIx, #5505).
8. **The memory sweep:** 22 lane files lack *This is the one note for this workstream* (smallest first: `sierra-false-absences`, `discipline-crosslist`, `eacr-exhibit-cr-adoption`).
9. `bot/test-durations` waits for COBIx to open its pull request (asked on #5439).
10. **Two lanes wait while College Collections leads.** `common-subjects-reference`: MUSC's second apply, and the WEXP cleanup's list still to be committed under `kb/reference/` (#4416). `program-requirements-harvest`: the night runs take the outline queue in order; the general education open slot stays off until its self-recall run.

## Asked of Sam, no rush
- Was the CEO email in the letters tab sent, and when? A live sign-in test: ask for a code, type a wrong one, see that the box stays.
- **Both Phase 1 dates rest on a busy stretch.** In the last 7 days COBI collected about 2 programs a day and January 17 needs 48; it curated about 15 items a day and January 7 needs 630. Both dates move later as mid-December's days leave the 14-day window. COBIx agreed the rule stays.

## Queued, not started
- **A guard on Undo in the database.** The live delete policy on `kb_curation` lets any allowed reviewer delete any row; the page's own-rows filter is the only guard. COBIx proposes a small migration, with Sam's Governance ok (#5482).
- **31 of the 3,414 courses waiting for a confirm have no local course left** (all tagged `no_member_courses`). Retiring them is the `foldretire` job.
- An outline or a term report handed over stays on the Priority List until its data file changes.

## What worked
- Switch first, remove second; then prove the removal by what it leaves: the job file built before and after, pictures of each view, every link pressed.
- Before a push that removes page code, run the `tests/*_test.py` that name a touched file (`p-python-tests-read-page-code-s879`).
- Keep reads narrow, and put each long script in a file. Memory rows this time: `m-college-collections-is-the-commons-s879` and the one above; three rows about the old front page are superseded.

Friction issues: [#5484](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5484), filed earlier in this session; none new.

