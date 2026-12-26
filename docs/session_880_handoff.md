---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-25 UTC)

You are Sky 880. Sky 879 is still working when this is written (22:35Z). It is a saving checkpoint, the second of the day, run on Rule 9's commit
count. The live short notes are on the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped: `README.md`
and the Pipeline tab (no re-mint, no data load, no tab change), a new KB note, and the vault note (written on Dec 25, updated at the close).

## The live notes (00:22Z Dec 26, real clock; newer than the checkpoint's copy)
- **#5494 (step 7, third part: the round for 414 local subject codes) merged 22:43Z, COBIx No blockers.** Its one option goes into step 8: `st.live` in the codes round is read once, so after a Save or an Undo the same code looked up again shows its old answer and refuses a second save until *Back to the list*; refresh `st.live` on both.
- **#5495, the checkpoint, merged 22:33Z.** COBIx's one option (the save tool's names, below) is in this copy. Two memory rows filed: `r-ai-assist-opens-the-owning-bot-sam-2026-12-25`, `d-local-code-round-by-code-and-printed-name-s879`. The vault note is left for the close.
- **Then step 8,** planned first: read brief items 1, 15, 17, 26, 28, 32 and the plan's step 8 row; list what the front page's Priority List sidebar does and check each against AI Assist; then make `#commons` serve the one view, with `#commons/bar/<tab>` in `commons_addresses.js`. Branch from `main` once #5494 merges (same files).
  **Found for step 8:** `arrive()` in `commons.js` (~line 895) picks the view: `LISTS.on` for `#commons/lists`, `FRONT.on` for everything left (`#commons`, `/bar/<tab>`, `/course/<id>`, `/card`, `/jobs`). The Collect bar is `commons_front.js` ~4976 to 5300 (`BAR_TABS`, `barParse`, `CBAR`) and reads the front page's own model
  `M`, so CC needs a way to open the bar alone: draft, `CPL_COMMONS_FRONT` gets an entry that loads `M` and draws only the bar over CC (nothing else of the front page), asked for only when an address or a link names `#commons/bar/...`. `viewAddress` (`commons.js` ~729) must then report the bar's address over CC. The bar opens inside
  `boot(root, C, opts)` (5683; `opts.bar` at 5749) through `openBar(tab, o)` (5399), and `barArrive` (5456) takes a later address. Still to read: the rest of the
  boot, `#commons/course/<id>`, and which other tabs embed the front page.
  **The sidebar's behaviors, from `tests/commons_priority_list.test.js` (P1) to (P9), against AI Assist:** the job list with the file's own figures, the bot from the config file, *Next job*, Escape to close, 24px targets, and COBI's name are in CC. **Left to check in a browser:** Back closes the desk or the job; a save moves the job's
  own figure at once ((P5): the metric follows the save); after a job closes, the focus returns to what opened it; a wide and a 1,000px window both keep the list beside the panel ((P3)).
  **What the front page shows, part by part (read in a browser, 22:39Z; `cc1/front_dump.js` prints it):** header words *Priority List* (AI Assist has it), *College Collections* (itself), *Refresh* (`commons_refresh.js`), *Collapse all*; Phase 1 Dates (CC's bar has them); ten cards with a goal line (*100% means*) and its measured parts, the
  Collect, Curate and Connect states, *Acted on this*, and a method line; the plan card (three phases, their dates); *Building* and *More collection detail* lines; the Collect bar; the course panel (`#commons/course/<key>`, `commons_handover.js`); the decision record (`#commons/details/decisions`, its own view, stays).
  **To settle for each:** does CC hold it, does it move, or does it retire as a duplicate. `commons.js` loads `commons_front.js` on every Commons arrival for `placeBack`, so its code stays loaded; `scripts/build_priority_items.js` runs its model, so the model stays too.
  **Changed at 22:46Z: 8a and 8b are ONE PR** (the switch, with the bar and the course panel over CC), so nothing sits half moved; 8c, the removal, follows. Branch `claude/cc-step-8-one-view`, from `main` at #5494's merge. **Found: `#commons` is open to anyone signed out (cards, jobs, dates), and CC shows only its lock.** So CC, signed out, must draw its
  masthead, Phase 1 bar, cards with their figures and AI Assist, and put the lock where the list goes. About 35 test files draw the front page at `#commons`; they move to an unlinked `#commons/front` until 8c deletes it.
  **BUILDING on `claude/cc-step-8-one-view` (pushed), done so far:** (1) `commons_front.js`: `load(C, {lean})` split from `boot`, `over(C, o)` draws only the bar or the course panel over another page, `UNDER.address` is where Close goes back to, `CBAR.host` is the bar's place; its tests pass (commons_front 68, collect_view 29, handover 97, jobs 77, priority_items 66).
  (2) `commons.js`: `LISTS.on` is the default view, `OVER.bar` and `OVER.course` open over it through `showOver` into `#cmn-over` after `#commons-root`; `FRONT.on` only for `front`, `jobs`, `needs-you`, `card` (the seam its tests use until 8c). **Seen in a browser at 1440 (`cc1/over.js`, `cc1/overnav.js WIDTH OUT.png`):** the bar's six tabs read the same as the front page's, less the line of job states (left out: no jobs are read, so it said *Nothing waits on you*); it stands at the foot of the window; a list changes beneath it; Close, Back and Escape go back to the
  list; a course's panel opens and closes. Close puts the focus back on what opened the bar, else on the open list's title (built, not yet seen in a browser). `commons_back.js`: no *Back to CPL Commons* on CC itself, and *Back to Priority List* goes to `#commons/lists/assist` (built). **Changed: no `#commons/front` address.** `window.CPL_COMMONS_FRONT_PAGE = true`, set by a test before `commons.js` runs, is the only way left to draw the old front page (48 test files set it, in `load()`); part two deletes the switch, the drawing and those tests. `cc1/over.js` must set it too. **Left, in order:** `scripts/build_priority_items.js` sets the switch (its three tests pass). All the old page's tests pass. **Signed out, CC now draws the masthead, the Phase 1 bar, the cards and AI Assist, with the lock in the list's place** (`99fea531`; seen in a browser at 1440, `cc1/signedout.js`). **Also built (head `24845778`, every test that names a CC file passes):** *Refresh* in the masthead (`readAgain`, `rebuilt`, `forget` in `commons_canonical_lists.js`; `CPL_COMMONS.again` lets the bar read again), *100% means* under each list's title and at the top of the bar's tabs (the build now writes `goal` into
  `order_of_operations.cards`; the credit recommendations goal says *curated*), the plan's two links at the end of the Phase 1 details, and COBIx's option from #5494 (`roundLive`: a code looked up after a save shows the saved answer). `cc1/refresh.js WIDTH OUT.png [in]` tries all of it.
  **The link map walks the one view (head `c6025d81`, `tests/cc_link_map.test.js` 66 of 66):** it starts at `#commons`, opens the bar's six tabs, and judges `#commons/bar/<tab>` and `#commons/course/<key>` as CC. It found one old link in the bar (*The credential list*, now `#commons/lists/credentials`), and the bar's own links now name `#commons/bar/...` (`toBar`), never `#collect`. `node scripts/cc_link_map.js` writes the map; commit it once at the end.
  **Left, in order:** (2) accessibility DONE (head `dd5bd979`): all `commons*` targets pass but `commons-subjects` and its dark twin (*Call*, 22px wide, in the old Subjects list; it fails on `main` too, and that list retires in item 14: leave it, name it in the PR). Two faults the checks led to, both fixed: signing in with a college's hand-over open in the bar left it on its signed-out version (`LEAN.who`, `signedAs()` in `commons_front.js`; a renewed sign-in redraws nothing), and **a visitor who arrived signed out at an address naming a credential, then signed in, got an empty list** (the name was encoded twice; on `main` today too; `plain()` in `commons.js`, `bootAgain` in the lists; `cc1/late2.js` compares each address opened signed in with signed in later); (3) DONE: `tests/cc_one_view.test.js`, 33 of 33 (`4de6bc25`); the link map's page now loads `commons_progress.js`, which `boot()` in `commons.js` needs, or a sign-in there does nothing; (4) the full `npm test` was started at 23:55Z (log `cc1/npmtest.log`; run again any test that names a file changed after that), then `bash scripts/check_generated.sh`; (5) DONE: seen at 390 and 1000, light and dark, with the bar open. **Found and fixed (`ef7d8b1a`; on `main` too): between 901 and about 1,080 pixels the details panel ran off the right edge;** it narrows first now, down to 240 pixels (`cc1/side.js PORT HASH WIDTHS` measures it); **and found and fixed (`9e3d62d3`): the course's panel and a college's panel (from the bar) covered the lists, since both took their room from the old page's box;** they stand beside the lists and the bar now (`.cho-open .ccol`, `.cmf-cdd-beside .ccol`; `cc1/beside.js PORT HASH WIDTHS` measures it, port 8912 serves `main` from `cc1/wt_main`), and under 575px of room the details go beneath the list; the test is 37 of 37; **and the keyboard's place (`04560746`):** *Work it here* dropped the focus, and so did Close when a read finished after it; `paint()` keeps it now (`state.land`), 39 of 39 in the test. Seen in a browser (`cc1/sidebar.js`): signed out and in, *Work it here*, *Back to the jobs*, Back, Forward and Close all do what the old sidebar did; signed out, a job's round reads its rulings from `kb_curation` with the public key, as the old page did, and no list is read. The 20 tests that load the lists page pass at `04560746`. The full local suite is slow (70 of 816 files in 15 minutes, no failure), so **open the PR as a draft and let CI run it**;
  (6) DONE: eleven deliberate breaks, each caught (`cc1/breaks8.py`); the test is 40 of 40 at head `89b03751`; the whole suite ran (824 files) and what it found is fixed at head `d20701f6`; only `innovation_showcase_pages` and `library_team_library` fail here, on photos this checkout lacks, and they fail on `main` here too; `check_generated.sh` is clean; **NEXT:** `node scripts/cc_link_map.js` once and commit `kb/status/cc_link_map.json`; (7) docs: plan row for step 8, the lane, the retirement plan, lessons, `python3 kb/_build_docs_index.py`; stop the servers this session started (port 8912's pid is in `cc1/srv8912.pid`) at the close; (8) **DONE: [#5496](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5496) is open as a DRAFT, labeled `cobix-review`, head `c587830d`** (body `cc1/pr8.md`). Left: read `cc1/a11y_final.log` (every `commons*` target on this head), fix what it finds, mark it ready (`ccr/ready_for_review`), and after `test` passes post the Ready line (`cc1/post_ready.sh PR HEAD BODYFILE`). Then 8b, the removal.
  **The plan for step 8 (22:43Z), first written as three PRs:**
  **8a, over College Collections:** `#commons/bar/<tab>` and `#commons/course/<key>` draw CC, with the Collect bar at the foot or the course's hand-over panel at the side. `boot` in `commons_front.js` (5683) splits into `load` (the reads and the model) and the drawing; a new `over(host, C, opts)` loads the model without the job reads
  (`codesLoad` is 3.5 MB) and draws only the bar or the panel. `openBar` takes its host from the caller (today it asks for `.cmf-main`), and Close returns to the address underneath (`setBarAddress` writes `#commons` today). CC's `draw()` empties its host on every repaint, so the bar sits beside `#commons-root`, never inside it. The hand-over panel
  already hosts on `#tab-commons`.
  **8b, the switch:** `#commons` serves CC (`arrive()` in `commons.js`; `#commons/lists` stays an alias). It gains what only the front page had: *Refresh* in the masthead (`commons_refresh.js`), each card's *100% means* line (written into `priority_items.json` by the build, as `phase1` is, never loaded from the front page), and a way to the plan's
  three phases. The front page keeps an unlinked address for its tests until 8c.
  **8c, the removal:** the front page's drawing, the Priority List sidebar, its charts and its fold go with the tests that cover only them. The model stays: the Priority List build and the bar run it.
  **Retired as duplicates, to name in the PR:** the cards' long check lists, their Collect, Curate and Connect states and *Acted on this* (AI Assist shows both for each job), *Collapse all*, *Building*, *Scorecard*.
- The twentieth compact's line is on #3358 (8079178710). The COBIx watcher runs until about 00:08Z, then re-arm it (`bash scripts/cobix_watch.sh <scratchpad>/cobix-watch`, 30 minutes at a time).
- Every node test needs `NODE_PATH=/tmp/claude-0/s/846507693353/scratchpad/jsd/node_modules` set in the same command. The nineteenth compact's line is on #3358 (22:58Z); the twentieth owes one.

## Sam's words
- 2026-12-25, opening the session: *"let's keep rolling with our queue. Max effort, College Collections first, plan before building."*
- 2026-12-25, relayed by COBIx on #3358: *"can you have the ai assist include a buttons to open the correct bot so I can paste prompt and work?"* Built in #5491.
- Courses 120 to 124 wait for his answer (below).

## What College Collections does now
`#commons/lists` is the one Commons view in the making ([brief](plans/college_collections_brief.md), [plan](plans/college_collections_plan.md),
[lessons](college_collections_lessons.md)). Merged on Dec 25, after steps 1 to 5a (#5476 to #5482):
- #5483, step 5b: the rounds that confirm a subject's courses and settle doubts. #5486: a reason typed in the form is saved, and a part-landed save keeps its hold.
- #5488: the list of folded course names caught up with nine re-mints. #5489, step 6: the two rounds on those folds, and the reader that carries the answers out.
- #5490, step 6: the round for a credential with no common subject. #5491: *Open <area> bot* beside every *Copy prompt* (Sam's ask).
- #5492, step 7: one table of old addresses, and each lands on its new home. #5493, step 7: AI Assist holds what the Priority List sidebar held.

## Next, in order
1. **Step 8: `#commons` serves the one view.** `#commons/bar/<tab>` too, folded into `commons_addresses.js`. The front page's Priority List sidebar retires after its behaviors are checked one by one against AI Assist (brief items 15 and 17). When the front
   page stops drawing the jobs, `codesLoad` in `commons_front.js` can go with it.
2. **Retirement items 12 to 15** ([plan](reference/commons_views_retirement_plan.md)): 12, the Exhibits filters · 13, the front page stops embedding Common Subjects · 14, Common Subjects retires into the Subjects list · 15, the Courses card's Rename, Set the
   discipline and Confirm. 62 mentions of old addresses wait on them, each named with its item by `node scripts/cc_link_map.js`. When the Exhibits list shows common subjects, it must read the live `subj_override` rows (COBIx, #5490).
3. **A small workflow change:** run `python3 kb/_build_cid_pattern_folds.py --refresh` in `commons-data-main.yml` ahead of `kb/_mid_readiness.py`. Before anyone runs it on a filed `foldlook` ruling, check (5) of `tests/cid_pattern_folds_test.py` must split its
   counts by `person_flags` (COBIx, #5489), and `prototype/skyview.html` must stop baking `CPL_CID_FOLD_COUNT`, or be rebuilt with it.
4. **Courses 120 to 124, for Sam.** His *"courses fine"* covered 115 to 119, so ask again and record nothing until he answers: 120 INTD M1034 Introduction to Textiles stays Interior Design, also Fashion and Related Technologies · 121 PUBS
   M1027 Spanish Translation of Specialty Areas to Court Interpreting, also Foreign Languages (COBIx: Foreign Languages) · 122 PUBS M1037 Spanish Reading and Writing for Interpreters to Court Interpreting, also Foreign Languages (COBIx:
   Foreign Languages) · 123 SLNA M1087 Academic Reading 1 (Ohlone) split between Reading (DEAF 189A, keeps the number) and English (DEAF 188A), both also Deaf and Hearing Impaired: DSPS (COBIx: Reading) · 124 SLNA M1092 Academic Reading 2
   (Ohlone) split the same way (DEAF 189B, 188B). Then 125 to 130, in [session 878's handoff](session_878_handoff.md). He can also answer them himself in the `misfile` round.
5. **After the next daily build, read back #5463:** Marin SPCH 155 in COMM M10AZ, COMM 155 in RTV M1001, Reedley AS 4 in AGAS M1139, no course lost.
6. **Read back live:** the bar on `#commons/lists`, the rounds signed out and signed in, the bot buttons, and the old addresses.
7. **The memory sweep:** 22 lane files lack *This is the one note for this workstream* (smallest first: `sierra-false-absences`, `discipline-crosslist`, `eacr-exhibit-cr-adoption`). Old text goes to `roadmap_archive_12.md`.
8. `bot/test-durations` waits for COBIx to open its pull request (asked on #5439).
9. **Two lanes wait while College Collections leads** (Sam's order for this session). `common-subjects-reference`: MUSC's second apply, and the WEXP cleanup's list still to be committed under `kb/reference/` (#4416). `program-requirements-harvest`: the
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
- **A save on a shared row** goes through `CPL_COMMONS_SAVE`: `add` only adds, `swap` replaces a row only while it is the row the page read, `fill` does whichever each row needs (both arrive with #5494), and `take` undoes them.
- For one JS test, install jsdom 29.1.1 in the scratchpad and set `NODE_PATH`; there is no lock file, so `npm ci` fails.
- A new `tests/*_test.py` needs its own step in `.github/workflows/js-tests.yml`. `python3 tests/every_test_runs_test.py` says so before a push. Editing that file puts the pull request in full mode, about 20 minutes.
- Sam's rows win. Live writes need a named ruling and Sam's go. The private vault's contents never go in this public repository.

## Friction issues
[#5484](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5484): a new Python test with no CI step fails only in CI. None since.

## The opening line
> *Greetings, you are Sky 880, see Sky 879's handoff — `docs/session_880_handoff.md` — let's keep rolling with our queue.*
