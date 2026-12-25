---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-25 UTC)

Sky 879 is still working when this is written (18:51Z). It is a saving checkpoint, run on Rule 9's commit count. The live short notes are on
the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped: `README.md`, the Pipeline tab, a new KB note
and the whole-harvest measure (no re-mint, no data load, no tab change).

## The live notes (21:29Z, real clock; earlier stamps here ran up to 40 minutes fast; newer than the checkpoint's copy)
- **Merged:** #5485 (the checkpoint) and #5483 (step 5b, the *confirm* and *doubt* rounds; COBIx *No blockers*). The eleventh compact's line is on #3358.
- **#5486 merged (19:32Z; COBIx *No blockers*):** the round's form saves the reason a person typed.
- **[#5488](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5488) OPEN,** ready and subscribed since 19:39Z, head `5ca26889`, `claude/cid-folds-follow-remints`: `python3 kb/_build_cid_pattern_folds.py --refresh` brings the C-ID fold file up to today (Priority List job `foldstale`, 66 to none: 25 renumbered,
  38 landed, 3 left out). Every test that reads the file passes. `check_generated.sh` is clean. `test` passed; **Ready line posted 19:57Z.** Do not push to it. **Then an option for COBIx:** let main's job run `--refresh` after the members file changes, so nobody has to remember it.
- **#5488 MERGED (20:02Z). [#5489](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5489) OPEN,** ready, head `2ea7bf22`, `claude/cc-step-6-fold-rounds` on `main`: the two fold rounds and what carries their rulings out. **Left:** its Ready line once `test` passes on that head. Then the
  no-subject round: `git rebase --onto origin/main 46dd1bf2 claude/cc-step-6-nosubj-round`.
- **Step 7's plan (20:18Z), in two pull requests, after the no-subject round.** *7a, the router reads the one table* (`commons_addresses.js`, loaded before `tabs.js` in both HTML files; the five redirect functions in `tabs.js` fold into it). A row that lands today is marked; the other old addresses wait for their own
  retirement item, and the link map still counts them as old. Landing in 7a: `#coci-lookup/list/seedless` and `/doubt`, `#coci-lookup/courses`, `#unified-courses`, `#exhibits/list/nosubj`, `#commons/subjects/held` and `/statewide`, `#commons/card/<key>`. *7b, the desk carries what the sidebar has* (brief item 15), then
  `#commons/jobs[/<key>]` and `#commons/needs-you` land on it: acted-on lines (`sam_acted`: *Acted on this Dec 25, 2026: …*, then *Earlier actions*), *Settled and parked* (`parked`: k, status, reason, n, names, to), COBI's jobs as their own section; all in `kb/status/priority_items.json`. A parked line's `to` may be
  `#collect/…`, which CC must show as `#commons/bar/…` (`collectToBar` in `commons.js` moves into the table). `tabs.js` runs before `commons_jobs.js`, so the table holds plain addresses: `#commons/jobs/<key>` lands on `#commons/lists/job/<key>` and the page finds the list. **No trend resets:** the status builder and the
  front page key day-over-day history by the old addresses, so those strings stay as keys and only the landing changes; a test pins them. Branch: `claude/cc-step-7a-…`, off the no-subject round.
- **The subject-code round: measured twice, and the design changed (21:35Z).** (1) The 415 held codes are no job: all 1,345 held courses wait on a shell title, a subject decision frees none, and 303 codes are filed statewide already. (2) The statewide list has 1,023 credit codes under 90 with no filing, but its calls are the wrong ones to put to Sam:
  it never reads the printed subject name, and many codes mean two things (*GSS* reads Air Conditioning at 12, and Lassen prints Gunsmithing; *DMT* is Design and Manufacturing Technologies at De Anza and Diesel Mechanics Technology at Palomar; *READ* reads Mathematics). (3) The college-by-college list (`kb/status/local_subject_titles.json`, columns
  `common`, `common_source`, `common_confidence`; picks in `local_subject_recommendations.json` `common`) has the right grain and better calls. **Still to settle there: 604 college-and-code pairs, 6,288 credit courses, 109 colleges, 465 distinct code and title groups:** 213 with no common subject (many recommended at 93 to 95: *FS* Fire Technology at
  Lassen to FIRE), 325 COBI picks under 90, 66 read from the subject map alone. Script: `cc1/pairs.py`.
  **STARTED: branch `claude/cc-subject-codes-round`, head `e0ad91c3`, on 7b's `f7c581b1`.** In `commons_jobs.js`: `codesItems`, `codesCheck` and the rest, `ROUNDS.codes`, `JOBS.codes`. On the real files it gives **414 items, 556 pairs, 5,798 credit courses** (72 codes marked as no subject stay out, so these replace 604 and 465): 46 items at 90 or better (1,935 courses; the first is
  *AT, Automotive Technology* at 8 colleges), 306 at 75 to 89, 16 at 50 to 74, 43 under 50, 3 with no pick. Try it: `node cc1/trycodes.js`. **Left:** the round in a browser; *Find a local code* (its items come from `codesItems(F, true)`; a correction needs `codesCheck` to replace a standing answer, with `before`); the job in `commons_front.js` `jobsOf` and
  `scripts/build_priority_items.js` (Curate, unit `code`, courses 5,798), its bot (Subjects), words in `STATUS_WORDS` if any; the table rows for `/held` and `/statewide`; `commons_job_round` and `priority_items` tests; the link map; lane, plan, docs index, `check_generated.sh`.
  **Wiring the job into the Priority List:** jobs are made in `commons_front.js` (`jobsOf`, near line 1812; names near 1560, owners 1670, card 4201), and `scripts/build_priority_items.js` runs that same code on the committed files. The front page reads `local_subject_titles.json` and the statewide calls already (through
  `commons_subjects.js`), so the job can take its count from `CPL_COMMONS_JOBS.rounds.codes.items(...)` there once `local_subject_recommendations.json` (0.46 MB) is read too; if that costs the front page too much, let only the build compute it and pass it as `M.codes`. The bot is the Subjects bot (card `subjects`).
  **DONE since (head `ac4fb28a`):** the job is in the Priority List (`codes`, job 6 of 12, 414 codes, 5,798 courses; counted by the build alone through `figures`, so the old front page does not show it), its bot is Subjects, and the round opens in a browser at 1440 (`cc1/round.js 1440 OUT.png in job=codes`, which now serves `cc1/prio_new.json`).
  **Left on it:** a save, a title-only row and Undo tried in the page and in `tests/commons_job_round.test.js`; *Find a local code* with a correction; 390 wide and accessibility; the two address rows in `commons_addresses.js`, `old_addresses_land` and the link map; the Priority List tests (`priority_items`, `commons_priority_list`, `commons_jobs`, `commons_card_goals`); lane, plan, docs index, `check_generated.sh`.
  Posted to COBIx on #3358 (comment 8076751963, corrected to 414 and 556). A background wait tells when #5492's `test` ends; then post its Ready line on `e2b57fff2b8eb9e42ce748262149509c6ce55256`.
  **Design, job `codes`, on the Subjects list, branch `claude/cc-subject-codes-round` off `main` after 7b:** one local code and printed name at a time, for every college that prints it so; default COBI's pick with its 0 to 100 confidence and reason, most confident first, then most courses; evidence: the printed name, the colleges with their course counts, what the code is filed under
  elsewhere. A save is one row a college, the row the college's own code panel writes (`SUBJ:<college slug>|<code>|credit`, `subject_decision`, JSON `{common_code}`; see `writeSave`, `acceptValue`, `saveKey` in `commons_subjects.js`), add only, a standing save wins. *Find a local code* (a text box in the round) brings up any code, filed or not, so a person can correct one: a changed row keeps its
  before-value. Not the statewide row (`_SUBJ_DISC::`): it files a code at every college, and these codes mean different things. One reader in `commons_jobs.js` for the page and `scripts/build_priority_items.js`; template: the `nosubj` round (lines 429 to 502, `JOBS` line 537). Then `#commons/subjects/held` and `/statewide` land on it. No new status file.
- **#5491 MERGED (21:14Z; Sam's bot buttons; COBIx *No blockers*, all five list owners right).** Its option, for the next touch of `kb/reference/cobi_area_bots.json`: `_about` should name `tests/canonical_lists_desk.test.js` as the guard for `lists` (take it in 7b).
- **[#5492](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5492) OPEN: step 7, first part,** ready, `cobix-review`, head `e2b57fff` (tests and `check_generated.sh` clean). `test` passed; **Ready line posted 21:38Z; never push to it.** After it merges: `git rebase --onto origin/main ba1c80cb claude/cc-step-7b-desk-holds-the-jobs` (keep both sides in
  `scripts/cc_link_map.js`; take either side of `kb/status/cc_link_map.json`, then rerun the map), tests, push with a lease on `f7c581b1`, open it.
- **#5490 MERGED (20:52Z; COBIx *No blockers*).** Its two options are for whoever next touches the code: `nosubjCheck` (`commons_jobs.js:460`) should treat an empty saved value like no value (take it in 7b, which touches that file); and when the Exhibits list shows common subjects, it must read live `subj_override` rows.
- **Next, in order:** (1) #5491's Ready line once `test` passes on its head. (2) After #5491 merges, step 7's first part: `git fetch -q origin main && git rebase --onto origin/main c915fa3f claude/cc-step-7a-old-addresses-land` (head now `cd90fc3b`; expect small conflicts in `scripts/cc_link_map.js`, `tests/cc_link_map.test.js` and the
  generated `kb/status/cc_link_map.json`: keep both, then rerun `node scripts/cc_link_map.js`), tests, push with a lease, open it with `cobix-review`. Its body lists what waits: **81 to 84 mentions of old addresses, class `parity_pending`,** by item: 14 Subjects (54, of which `#commons/subjects/held` 13 and `/statewide` 4), 12 the exhibit
  filters (24), 15 the local courses' filters (9) and `#coci-lookup/courses/common` (3), step 7's second part (6). (3) Step 7's second part, rebased on `ba1c80cb` already (head `2d34eeee`): `git rebase --onto <7a's new head> ba1c80cb claude/cc-step-7b-desk-holds-the-jobs`.
- **7b is FINISHED** (head `f7c581b1`, on 7a's `ba1c80cb`): plan and lane lines in, `check_generated.sh` clean, a blank saved subject counts as saved, no internal hunt names on the page (once main rebuilds `priority_items.json`), no accessibility findings on the open desk. It opens after 7a merges. **7a's head is `200d3893`, rebased on `main` 21:10Z and pushed; its body is `pr7a.md` in the scratchpad; open it once #5491 merges (rebase from the `main` it sits on).** #5491's Ready line is posted (21:08Z). It holds (the link map's `parity_pending` class, and the four small buttons on the front page at 24px: `commons-fold` and `commons-front-open` pass). 7b still sits on `ba1c80cb`, so its next move is `git rebase --onto <7a's new head> ba1c80cb claude/cc-step-7b-desk-holds-the-jobs`.
- **[#5491](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5491) OPEN** (Sam's ask: *Open <area> bot* beside every *Copy prompt*), ready, `cobix-review`, subscribed, head `2225a75c`. **Left:** its Ready line once `test` passes on that head. The registry gained `lists` for the five lists with no card; the link map now opens a list's
  round and names any *Copy prompt* with no bot. **[#5490](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5490):** `test` passed, Ready line posted 20:47Z; never push to it. The fourteenth compact's line is on #3358.
- **Done (kept for the words), Sam's ask, relayed by COBIx on #3358 (comment 8075833372; Dec 25, 12:34 PM PT, from the Programs list):** *"can you have the ai assist include a buttons to open the correct bot so I can paste prompt and work?"* Its own small pull request off `main`, branch `claude/cc-open-bot-beside-copy-prompt`. The list's round panel
  (*Curate · Programs (80 left)*, then AI Assist) shows *Copy prompt* and no way to open the bot; the desk's job view has `#ccol-ai-bot`. COBIx's outline: wherever AI Assist shows *Copy prompt* (the desk, the list's round panel, the job round's hand-off, any *work it with the area bot* line), put **Open <area> bot** beside it;
  one press copies the prompt and opens the bot, and the line reads *Copied. Paste it in the Programs bot.*; *Copy prompt* stays; the owner comes from `kb/reference/cobi_area_bots.json` through the link builder in `commons_jobs.js` (`BOT_SCHEME`, the id check), never a second builder; a list with no owner shows no button. The link
  map counts the bot links and its test fails when a panel has *Copy prompt* and no bot button, or a button's id is not in the registry. Check at 1502 and 390 wide.
- **COBIx on step 7 (comment 8075759244), all adopted:** (1) agreed, the three addresses wait. (2) **Build a round for the 415 held local subject codes** on the Subjects list, after step 6 and before step 8: it saves the keys the held view writes (`_SUBJ_DISC::<code>` `subject_discipline_confirm`, `SUBJ:` `subject_decision`) with a fresh read,
  Sam's rows win, a receipt and Undo; when it can file and correct a code, both Subjects addresses redirect in the same pull request. (3) The link map gets a class `parity_pending` for the three (each with its retirement item and the round that replaces it), the test fails if CC links to one, and 7a's pull request lists them with
  their count. (4) The two-part split is right.
- **7b so far:** the map reads nothing old and nothing dead in CC; every Priority List test passes. **Left on 7b:** `a11y.config.js` `seedPriorityList` (line 1070) must open the old Detailed View by its button (`#cmf-jobs-list .cmf-job-dv`), since its address now opens CC; `commons-lists-assist` (line 4164) opens both new sections; a look at
  1440 and 390; the plan and lane lines; `check_generated.sh`.
- **#5489 MERGED (20:27Z; COBIx *No blockers*). [#5490](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5490) OPEN,** ready, `cobix-review`, subscribed, head `3e80dc72`: the no-subject round, on `main`. **Left:** its Ready line once `test` passes on that head. Then 7a: `git fetch -q origin main && git rebase --onto origin/main
  c915fa3f claude/cc-step-7a-old-addresses-land`, tests, push with a lease, open it (`cobix-review`, *CC step 7 of the PR order, first part*). Then 7b the same way, from 7a's old head `983b2293`.
- **COBIx's options on #5489, both adopted:** (2) the form's guard is in #5490. (1) goes into the workflow follow-up, **before anyone runs `--refresh` on a filed `foldlook` ruling:** check (5) of `tests/cid_pattern_folds_test.py` (lines 185 to 197) must split the counts by `person_flags`, count `from_list` *kept* with *flagged_for_review*,
  and test only that `folded_on` and `ruled_by` are filled.
- **#5489: `test` passed, Ready line posted (20:22Z).** Never push to it. The thirteenth compact's line is on #3358, and my question there is corrected (1,320 `subject_discipline_confirm` saves, the last Nov 24; 60 `subject_decision`, the last Nov 27).
- **7a is finished** at `983b2293` (plan and lane lines in, `check_generated.sh` clean, eight addresses clicked through in a browser). Left: COBIx's answer on #3358, then rebase and open it after the no-subject round merges.
- **7b is built and pushed** on `claude/cc-step-7b-desk-holds-the-jobs` (`f021a425`, off 7a). Done: the table's two rows, `parked()` in `commons_jobs.js` (the front page reads it too), a hunt's internal name reads as *COBI's hunt* (`plainWork` in `commons_front.js`), the desk's acted-on lines and its
  two closed sections, the landings `#commons/lists/assist` and `#commons/lists/job/<id or n>`, and a fix for a fault live since step 4b: a renewed sign-in dropped the job in hand (`bootAgain`). `canonical_lists_desk` 104 of 104, `old_addresses_land` 101 of 101. **Left:** rerun `node scripts/cc_link_map.js` (its `list()` now knows
  the two new addresses; before that it read 3 dead) and `tests/cc_link_map.test.js`; the `a11y.config.js` entries on `commons/jobs/1/view//panel` (about lines 4296 and 4304) and a target for the open desk with both sections open; `every_view_has_an_address`, `commons_front`, `commons_needs_you`, `commons_jobs`, `commons_job_round`; the
  Priority List build's tests (its parked words changed at the source); a look at 1440 and 390; the plan and lane lines; `check_generated.sh`.
- **7b's design (build it on `claude/cc-step-7b-desk-holds-the-jobs`, off 7a).** *Addresses:* the table sends `#commons/jobs/<key or n>` to `#commons/lists/job/<key or n>` and `#commons/jobs`, `#commons/needs-you` to `#commons/lists/assist`; `jobAt` and its need for `commons_jobs.js` go. `boot()` in
  `commons_canonical_lists.js` finds the job's list (`jobTable().entry(id).list`), reads an older number against `list_n` once the Priority List is in, and opens the desk for a job it does not know. `address()` returns `commons/lists/assist` only when the desk is open on all lists, on the first list, with no filter. *The desk:*
  `assistItems` keeps every job in order (the prompt and the link map use it) and adds `acts` and `cobi`; `assistDesk` shows what needs a person in the numbered list, then two closed sections, *COBI is working on: N jobs* and *Settled and parked: N groups on N jobs* (words from `commons_front.js` `STATUS_WORDS`, `PARK_UNIT`,
  `parkCount`, moved into `commons_jobs.js` so both pages say the same); `jobDesk` shows the job's acted-on line and its parked groups. *Earlier actions* is capped (392 on `nosubj`). A parked `to` of `#collect/…` goes through `CPL_COMMONS.collectToBar`. The parked reasons carry internal names (*waiting on hunt-programs-i1read…*):
  say it plainly at the source, `waitsOnOf` in `commons_front.js`. *Then:* `a11y.config.js` entries on `commons/jobs/1/view//panel`, `old_addresses_land`, `cc_link_map` (C), `canonical_lists_desk`.
- **7a is built on `claude/cc-step-7a-old-addresses-land`** (`e9b370a1`, pushed 20:40Z, on top of the no-subject round): `commons_addresses.js` is the one table (`home` for the map, `lands` for the router; a row that waits says why), `tabs.js` reads it in one function, both HTML files load it first, and the seven
  tests that load the router load the table. The link map: 123 old addresses in the rest of COBI fall to 84. The four hosts CC links to now hold no old address. New test `tests/old_addresses_land.test.js` (94 of 94: both
  pages load the table first, every landing, every row that waits, the history keys). Head `735c5c66`. The front page's fold check now clicks the card (`a11y.config.js`); it reports four small buttons in the Phase 1 rows that the front page's own check on `main` reports too, and that page retires in step 8. **Left:** the plan and
  lane lines; `check_generated.sh`; a click-through on the real page; COBIx's answer; then its pull request after the no-subject round merges.
- **Found while planning 7a (20:25Z), asked of COBIx on #3358:** `#commons/subjects/held` and `/statewide` open the only page where a person files a college's subject code under a common subject (`_SUBJ_DISC::` `subject_discipline_confirm`, 1,320 saves by people, none since Nov 24; `SUBJ:` `subject_decision`, 60). The
  Subjects list in CC saves only `_CANON_SUBJ4::`. My pick: both addresses wait until the list can file a code (retirement item 14 or 15), and 7a leaves all of `#commons/subjects` alone. Also: `#coci-lookup/courses/common` waits (Rename, Set the discipline and Confirm live there until item 15), while the
  bare `#coci-lookup/courses` lands on CC and the local-course lookup stays at `#coci-lookup`. **For 7a:** `coci_lookup.js` `viewAddress` must return the bare `coci-lookup` for its Courses view, or a sign-in link lands elsewhere; `a11y.config.js` fold entries (`commons/card/courses`, lines 4322 and 4346) open
  `#commons` and press the card's `a[data-fold]` instead; the four `*_retired_redirect` tests, `exhibits_review_moved_redirect`, `every_view_has_an_address`, `commons_front` and `commons_jobs_filtered` load the table before `tabs.js`; `cc_link_map.test.js` (C) then reads the landed ones as *redirect*.
- **COBIx on #5488: No blockers.** Two options, both adopted: (1) the follow-up workflow PR runs `--refresh` in `commons-data-main.yml` ahead of `kb/_mid_readiness.py`, and SkyView stops carrying the fold count in its page (`CPL_CID_FOLD_COUNT`) or is rebuilt
  with it; (2) done on the fold rounds branch (`e391adf0`): each `landed` and `left_out` row gets `from_list` (*folded* or *flagged_for_review*), so test (5) keeps 808 and 238 apart. Say so in one line on that pull request.
- **Step 6, first part, is finished** on `claude/cc-step-6-fold-rounds` (pushed, no pull request yet): the `foldlook` (88 common courses for 237 local ones) and `foldretire` (85) rounds, the reader `kb/fold_rulings.py`, and a refresh that carries the rulings out (a course ruled *fold*
  joins the folds, one ruled *keep* moves to `kept`, an M-ID ruled *retire* or *keep* moves to `ruled_mids`; *With Support* never folds). The page needed no change for it. The re-mint playbook now files the live rulings first. Eight deliberate breaks of the carry, all caught. **The branch
  sits on a local stand-in for #5488 (`7f43b753`), so it opens only after #5488 merges:** `git rebase --onto origin/main 7f43b753 claude/cc-step-6-fold-rounds`, then `--refresh` once more, `check_generated.sh`, a look at 1440 and 390, and the pull request (`cobix-review`, *CC step 6 of the PR order*).
- **#5403 is closed:** the My College public layer passed again at 19:28Z. Still to read back: Sierra's two codes and the #5463 landings.
- 82 of the 85 M-IDs still show their courses on the page: the fold is a label in its own file, which the members file does not read. None of the 82 holds a course that did not fold.
- **`nosubj`, the second part of step 6, is built** on `claude/cc-step-6-nosubj-round` (pushed 19:52Z, `b57fb5f6`; it sits on the fold rounds' branch, so it opens after that one merges: rebase it onto `main` from `46dd1bf2`). 22 credentials, one at a time. An item has no default and no
  confidence, so its form shows at once (`start` on the item); 3 start from a guess out of the title's words, which says so (*NAUI Scuba Diver* guesses *Work Experience Instructors*, so a guess is never a decision). A save adds two `kb_curation` rows on `_CREDENTIAL_REVIEW::<title>`:
  `subj_override` (the code) and `subj_source` (*a reviewer's pick*, with the reason). A credential that holds a subject keeps it. The job now filters the Exhibits list by title. Quotes in a title are escaped in `standing()` and in `take()`. Done by 19:57Z (`d10c08db`): 86 of 86 round tests, `commons_jobs` 81 of 81, no accessibility findings on `commons-lists-nosubj` at 390 and 1440, a look at 1440. Both fields are under DR-07, eight deliberate breaks are caught, and the lane line is in (`c915fa3f`). **Left:** a look at 390, then rebase and open it after the fold rounds merge.
- Fetch branches by name only: a bare `git fetch origin` pulls the whole history. The vault's note (CPLBrain #1109) is updated once, at the closing checkpoint.

## Sam's words
- 2026-12-25, opening the session: *"let's keep rolling with our queue. Max effort, College Collections first, plan before building."*
- No new ruling this session. Courses 120 to 124 wait for his answer (below).

## What College Collections does now
`#commons/lists` is the one Commons view in the making ([brief](plans/college_collections_brief.md), [plan](plans/college_collections_plan.md),
[lessons](college_collections_lessons.md)). Eight pull requests merged on Dec 25:
- #5476, the plan · #5472, Sky 878's handoff with the brief · #5477, step 1, the two looks of the page kept apart.
- #5478, step 2: *Work it here* and *Prompt area bot* replace *Open the job*, and a map of every link shows no old view and no dead end.
- #5479, step 3: one slim Phase 1 bar, from the front page's own figures. The Curate share corrects from 68% to 67%.
- #5480, step 4a: the job rulings are read in one place, `commons_jobs.js`. #5482, step 4b: the first job round, `misfile`.
- #5481, step 5a: each common subject names its courses to confirm, and a save that only adds.

## Open
- See the live notes above.

## Next, in order
1. **Step 6: the `foldlook`, `foldretire` and `nosubj` rounds.** Saves: `kb_curation` `cid_pattern_fold_look`, `cid_pattern_fold_retire`, `subj_override`. `RULINGS` in `commons_jobs.js` already reads the first two. A round is one entry in
   `rounds`; the page's half names no job, so a new round needs no page code. `remint` pins nothing from the page without Sam's word.
2. **Step 7: old addresses open their new home,** through `commons_addresses.js`, with `#commons/bar` folded into it. **Step 8:** `#commons` serves the one view and the front page's Priority List sidebar retires. Then items 12 to 15 of the
   [retirement plan](reference/commons_views_retirement_plan.md).
3. **Courses 120 to 124, for Sam.** His *"courses fine"* covered 115 to 119, so ask again and record nothing until he answers: 120 INTD M1034 Introduction to Textiles stays Interior Design, also Fashion and Related Technologies · 121 PUBS
   M1027 Spanish Translation of Specialty Areas to Court Interpreting, also Foreign Languages (COBIx: Foreign Languages) · 122 PUBS M1037 Spanish Reading and Writing for Interpreters to Court Interpreting, also Foreign Languages (COBIx:
   Foreign Languages) · 123 SLNA M1087 Academic Reading 1 (Ohlone) split between Reading (DEAF 189A, keeps the number) and English (DEAF 188A), both also Deaf and Hearing Impaired: DSPS (COBIx: Reading) · 124 SLNA M1092 Academic Reading 2
   (Ohlone) split the same way (DEAF 189B, 188B). Then 125 to 130, in [session 878's handoff](session_878_handoff.md). He can also answer them himself in the `misfile` round.
4. **After 19:30Z on Dec 25, read back:** Sierra's course list no longer shows the codes on CCC000520534 and CCC000585241. After a build that has #5463: Marin SPCH 155 in COMM M10AZ, COMM 155 in RTV M1001, Reedley AS 4 in AGAS M1139, no
   course lost. #5403's next run is about 19:40Z; a pass closes the issue.
5. **Read back live:** the bar on `#commons/lists`, and the `misfile` round signed out and signed in.
6. **The memory sweep:** 22 lane files lack *This is the one note for this workstream* (smallest first: `sierra-false-absences`, `discipline-crosslist`, `eacr-exhibit-cr-adoption`). Old text goes to `roadmap_archive_12.md`.
7. `bot/test-durations` waits for COBIx to open its pull request (asked on #5439).
8. **Two lanes wait while College Collections leads** (Sam's order for this session). `common-subjects-reference`: MUSC's second apply, and the WEXP cleanup's list still to be committed under `kb/reference/` (#4416). `program-requirements-harvest`: the
   night runs take the outline queue in order; the general education open slot stays off until its self-recall run.

## Asked of Sam, no rush
- Was the CEO email in the letters tab sent, and when? A live sign-in test: ask for a code, type a wrong one, see that the box stays.
- **Both Phase 1 dates rest on a busy stretch.** In the last 7 days COBI collected about 2 programs a day and January 17 needs 48; it curated about 15 items a day and January 7 needs 630. Both dates move later as mid-December's days leave the
  14-day window. COBIx agreed the rule stays.

## Queued, not started
- **A guard on Undo in the database.** The live delete policy on `kb_curation` lets any allowed reviewer delete any row; the page's own-rows filter is the only guard. COBIx proposes a small migration, with Sam's Governance ok, once the rounds are done
  (#5482).
- **31 of the 3,414 courses waiting for a confirm have no local course left** (all tagged `no_member_courses`). Retiring them is the `foldretire` job.

## Patterns and safety
- `cpl_memory_log.action` takes only create, update, verify, stale, supersede or delete. Another word rolls back the memory row with it.
- For one JS test, install jsdom 29.1.1 in the scratchpad and set `NODE_PATH`; there is no lock file, so `npm ci` fails.
- A new `tests/*_test.py` needs its own step in `.github/workflows/js-tests.yml`. `python3 tests/every_test_runs_test.py` says so before a push. Editing that file puts the pull request in full mode, about 20 minutes.
- Sam's rows win. Live writes need a named ruling and Sam's go. The private vault's contents never go in this public repository.

## Friction issues
[#5484](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5484): a new Python test with no CI step fails only in CI.

## The opening line
> *Greetings, you are Sky 880, see Sky 879's handoff — `docs/session_880_handoff.md` — let's keep rolling with our queue.*
