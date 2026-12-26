---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-26
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-26 UTC)

You are Sky 880. Sky 879 is still working when this is written (03:25Z). It is a saving checkpoint, the third of the day, run on Rule 9's commit count, and it is light. The live short notes are on the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped: `README.md`, `kb/README.md` and the Pipeline tab (no re-mint, no data load, no tab change), a new KB note, the lane file (each pull request below already updated `lanes/commons.md`), and the vault note (written on Dec 25, updated at the close).

## The live notes (04:56Z Dec 26, real clock; newer than the checkpoint's copy)

**CHECKPOINT DONE: [#5506](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5506)** (light; MERGED 03:28Z). Three memory rows written, `proposed`, each logged: `p-page-file-must-be-published-s879`, `p-retired-page-strands-its-controls-s879`, `o-key-numbers-open-what-they-count-s879`. No friction issue this time. The older live notes, whole: `cc1/notes_before_cp3.md`, and this branch's commit `1160ed4b`.

**#5505 merged 03:44Z and #5502 are both read back live (03:58Z):** the Sources tab draws 321 rows with no internal name and no garbled time, and the site runs `main`'s `commons_front.js` and `commons_data.js`. Left from COBIx, optional: `UTC` in `kb/_collect_hunts.py` could also read `+00:00` (one example); take it with the next PR that touches that file.

**[#5507](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5507), CC step 8, the removal, MERGED 04:31Z (`1ac52ca1`),** unsubscribed. Read back live 04:36Z: 20 of 20 old addresses land in College Collections, the Sources tab draws its 321 rows, no page error. **CHECKPOINT DONE: [#5509](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5509)** (light; MERGED) and the vault note (CPLBrain #1110). READ ITS HANDOFF FIRST: `git show origin/claude/s879-checkpoint-4:docs/session_880_handoff.md` (or `main` once merged).

**NOW: Follow-up 2, the key numbers (task #27),** branch `claude/cc-key-numbers-open-what-they-count`, worktree `cc1/wt_keys` from `main`. Plan in the handoff's *Next, 1*. **Part 1 is written and pushed as WIP** (`cc1/keys1.py`, applied: eight numbers count through their own filter; their rules read *same*; `commons_clickthrough_rules`, `canonical_lists_desk`, `cc_link_map`, `canonical_lists`, `canonical_lists_offerings`, `commons_list_counts` pass). **The walk in a browser** (`node scripts/commons_clickthrough.js`, log `cc1/ct_keys.log`; it serves the tree itself) reads 65 of 66 and shows two things to explain: `credentials/noskills` FAILS against 7,270 (read the line), and four filters show 0 rows where the number says 37, 46, 3 and 2 (`ppm/unasked`, `agency_issuers/nocredit`, `training_agencies/nocredit` and `/unnamed`), though the walk calls them ok because the number was TBA then. EXPLAINED: (1) the filters are right (`cc1/zeros.js`, server 8917 on `cc1/wt_keys`, pid in `cc1/srv8917.pid`: 37, 46 and 2 under their pressed buttons); the walk reads a *live* number while it is TBA and its list before it has loaded, then calls it ok (`scripts/commons_clickthrough.js` lines 145 to 148). Fix the walk in this pull request: once the list is ready, read the card's number again and the rows, and compare them, so a live number is held like the others; break it once to see it fail. (2) `credentials/noskills`: the goal says 7,270, the list 7,206, because the list also adds skills from `library/adopt/credential_skills.json` (`loadCredentials`, `pair[1]`), which the goal `industry_skills` does not read. Where the goal reads: `commons_front.js` 503, `facts("skills").with_issuer_skills` from `kb/status/commons.json`, built from `kb/reference/industry_credential_skills.json`. The adopt file calls itself *Skills the issuer publishes* (built by `kb/_build_credential_skills*`), 432 entries, each with a type `t` ({B: 209, A: 141, C: 82}); read its `_about` for what B means (an exam's topics?) before calling the 64 skills. ANSWERED: `t` A = the issuer's can-do statements, B = the issuer's exam areas or topics, C = no issuer text, a framework link only. The goal counts the 252 credentials in `kb/reference/industry_credential_skills.json` (harvested from issuers' pages); the list adds A and B entries for 64 more. DEFAULT: count both in `with_issuer_skills` where `kb/_build_commons_status.py` builds it (A and B, never C), so the goal, the job *skills* and the filter all read 7,206; mark it as a counting change so the trend does not read 64 as a day's work (see how `counting_change` days are kept, `scripts/build_priority_items.js` and `commons_data.js`). BUILDER: `kb/_build_commons_status.py` 817 and 818 (and 949, 951) copy `with_issuer_skills` and `in_map_with_issuer_skills` from the catalog's stats (`kb/_build_it_ai_credential_catalog.py` 1226); count the union there, one function, one test. CHECKED: the 64 match by issuer and name; 53 are A and 11 are B, every line found word for word on the issuer's page (`v: all`), as *CLEP Financial Accounting*, *Forklift Operator*. Before: Decide at the source: if those 64 are issuer-published skills, the goal's builder (find `industry_skills` in `kb/`) counts them too; if not, the filter leaves them out. **Left:** the six other numbers. The design, from reading `commons_canonical_lists.js`:
- **One rule per filter, for the count and the rows.** Give a `QUEUES` entry's filter an optional test, `{ id, label, is: function (r) {...} }`; `inQueue(tab, r, id)` (line 71) uses `is` when it is there, else `r.queues[id]`; `queued(tab, id)` (2490) counts through `inQueue`; the filter's counts at 3597 too (they read `r.queues[f.id]` now). Then each key number is `live: function () { return queued(tab, id); }` with `href: "#commons/lists/<tab>/<id>"`, and `withStatus`/`unmatchedOffers` calls in `KEYS` (2470 to 2477, 2453) go. A row's status text is `r.statusRaw`.
- New `QUEUES` entries: `ppm` (`unasked` /not yet asked/, `refused` /refuses/), `agency_issuers` (`notinmap` /^Not in MAP/, `nocredit` /not yet articulated/), `training_agencies` (`nocredit` /no articulation/, `unnamed` /^Placeholder/). `offerings` gains `unmatched` (no `credential`, inside *all*, so never an online catalog). `credentials` gains `noskills` (rows built at 1431, status *In MAP, articulated* or *Not in MAP*, empty `narrative.skills`; its number is `industry_skills`).
- Address and tail: 2272 writes `/<filter>`, 4590 reads it (`queueIs`); 3592 draws the filter buttons. The exhibits' waiting rows (1219, 1238, 1341) carry `queues` of their own: the pattern for *Held codes* on `subjects` (`kb/status/held_subject_codes.json`, 532 KB, published).
- `credential_reference_data.js` (3.96 MB) and `kb/row_audit/latest.json` (10.3 MB) are published. Before using the second for *no description*, look for a lighter file: `kb/_build_commons_status.py` counts `blank_description`, so it could write the 537 ids beside the count.
- *Credentials in MAP with no skills* is `gate: "credentials"`: no line in `phase1.lines` names it, so find where `gate` is read (about 2510 to 2530).
- Rules: `scripts/commons_clickthrough.json` *numbers*, by the words; tests `commons_clickthrough_rules`, `canonical_lists_desk`, `cc_link_map`.

**Follow-up 1 MERGED 04:53Z, unsubscribed (left: a cold load of the live `#commons`): [#5508](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5508)** (the Commons opens without the model file; both of COBIx's options on #5507), head `86ac257c`, worktree `cc1/wt_load`, labeled, ready, subscribed. COBIx: **No blockers** on `86ac257c` (04:53Z); the merge workflow merges it. Then unsubscribe and load the live `#commons` cold. Its one option goes with retirement item 14: trim the stale `placeBack()` comment at `commons_front.js:6` once nothing outside calls `CPL_COMMONS_FRONT.placeBack`. All 74 tests that read `commons.js` pass; a cold load in a browser asks for 231 KB less.

**Follow-up 2 (task #27), from `main` after #5507 merges: the key numbers open what they count (Sam, Nov 5).** `KEYS` in `commons_canonical_lists.js` (about line 2435), filters `QUEUES` (line 62; a row carries `r.queues[id]`), rules in `scripts/commons_clickthrough.json`. Measured in a browser (`cc1/keys_probe.js`, `cc1/keys_a.log`, `cc1/keys_b.log`), each number against the rows its list really holds:

| Number | Its list | What to do |
|---|---|---|
| mappers not asked 37, refuse 24 | `ppm`, 61 rows, by status | filter, `same` |
| issuers not in MAP 1,277; no credit yet 46 | `agency_issuers`, 1,464 rows, by status | filter, `same` |
| training agencies no credit 3; name no agency 2 | `training_agencies`, 75 rows, by status | filter, `same` |
| partner programs with no credential | `offerings`, rows with no `credential` in the *all* scope | filter, `same` |
| industry credentials with no skills, 7,270 of 7,522 | `credentials`, rows *In MAP* or *Not in MAP* with an empty `narrative.skills` | filter, `same` |
| credentials in MAP with no skills | today leads to `skills`; the population is a Phase 1 line (find `credentials` in `phase1.lines`) | a filter on `credentials`, measure |
| credentials with no college giving credit, 1,569 of 3,192 | the EXHIBITS list holds those 3,192 (2,078 reviewed, 1,114 not yet) | filter there; credit per title is `n_articulation_lines` in `credential_reference_data.js`, read only when the filter is on |
| exhibit titles to completion, 1,755 local titles | `exhibits`: `loadExhibits` counts local titles per credential; add those with no `reviewed_at` | filter; the list shows the credentials that hold them, so the rule says so |
| common courses with no description, 537 | `courses`; tag `blank_description` per id in `kb/row_audit/latest.json` (10 MB, published) | filter that reads the file only when on; check that the 537 are all in the list's 15,935 |
| courses held until a code is picked, 1,345 | 415 codes in `kb/status/held_subject_codes.json`, not rows of the subjects list | a *Held codes* queue beside the list (as the exhibits' waiting rows), which is also half of retirement item 14 |
| MAP wordings that differ, 6,550 pairs | only counts exist (`cr_pair_match.json`) | plain, no link |

First look at the *Status* select: if every list draws one from its rows, an address that sets it is cleaner than a second control.

**#3358 has the thirty-second compact's line** (8084679991); the thirty-third owes one. I told COBIx there that I take #5487, then #5465, after the removal opens. COBIx's queue brief for tonight is on #3358 (its comment of Nov 15, edited 02:38Z).

- **[#5505](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5505) is open:** the Sources tab's owners and examples name no person, *Sky* or *COBIx*, and a day beside a time moves with it (COBIx's three findings on #5502). Head `f3827006`, `cobix-review`. Its Ready line follows `test`; the merge workflow merges it.
- **College Collections step 8, the removal, is built and has no pull request yet** (below, Next 1).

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
