---
title: "College Collections (CC): lessons"
date: 2026-12-25
updated: 2026-12-26
tags: [lessons, commons, college-collections]
artifacts:
  - commons_canonical_lists.js
  - commons_jobs.js
  - commons_save.js
  - commons_addresses.js
  - scripts/cc_link_map.js
  - tests/commons_job_round.test.js
related:
  - docs/plans/college_collections_plan.md
  - docs/plans/college_collections_brief.md
  - docs/reference/lanes/commons.md
---

# College Collections (CC): lessons

One view for the Commons, built in small steps from Sam's approved mock (2026-12-25). What each step does is in the [plan](plans/college_collections_plan.md); this file keeps what the building taught.

## Steps 1 to 5 (S879, 2026-12-25)
- **Read the code that saves today before trusting a brief's save place.** The brief sent a *confirm* to `_SUBJ_DISC::`. That row files a local subject code at every college. The Courses list's own confirm writes one row a course, which is what the
  round needed, and COBIx agreed on #5481. A wrong row there would have changed a statewide map.
- **Put a job's rules in data on the second job, at the latest.** The first round had `misfile` written into the page. The second and third moved each rule (items, answers, facts, words, fresh read, rows) into the job's own entry in `commons_jobs.js`.
  The page's half now names no job, and the same move let the front page drop its own readers.
- **An insert-only save guards one key, not one fact.** A course can hold a confirm under either of two fields, so `ignore-duplicates` on one still needs a fresh read of both.
- **Undo is a snapshot plus a save time.** Each step keeps the queue as it was, so nothing is patched back by hand. A row is taken back only while it still carries the time of that save, so a later save on the same course stays.
- **Rows that must land together need the same columns.** `commons_save.js` sends rows with a save time and rows without in two requests. A ruling and its subject went out apart until a test read the request itself.
- **Two readers of one ruling must agree on the empty case.** An *also list* with no subject left rules nothing. The Python reader knew; the page's did not (COBIx, #5482).
- **Say what the list beside a round can show.** A subject counted 42 courses while the list held 37, because five had no local course left. The line now counts both.
- **Break each guard once.** Removing a guard on purpose showed which tests watch it. Every guard in step 5b fails at least one check when it is gone.

## Steps 5b to 7 (S879, 2026-12-25)
- **Open the items before building the round for them.** The plan asked for a round on 415 held subject codes. Every one waited on a shell title, so it would have asked a person nothing. The codes that did need an answer were elsewhere: 414 with no
  curated common subject. Two or three real records, opened first, would have shown it on day one.
- **Pick the grain that has one answer.** A local code alone can mean two things: GSS is Gunsmithing at Lassen and Gender and Sexuality Studies at Saddleback. A code with the name a catalog prints for it has one.
- **A save that replaces a row carries the time of the row it read.** `swap` changes a row only while that time still matches, so an answer someone gave meanwhile stands. Undo puts the earlier answer back the same way, and only once every added row
  came back.
- **Test what a save holds, not only that it saved.** A reason typed in the form was dropped until #5486. Nobody had typed one by then.
- **A file that people rule on can fall behind the ids.** The fold list still named courses that nine re-mints had moved (#5488). The builder now refreshes it, and a Priority List job shows when it is behind.
- **An old address must need nothing that loads later.** `#commons/jobs/<id>` first asked the jobs table which list held the job, and a cold visit had no table yet. The address now names the job alone, and the page finds the list.
- **Two pages that number the same jobs need one counter.** The front page and the built list counted different jobs until both asked the round's own reader.
- **A finished job still needs a door.** A round opened only while its job was on the Priority List, so a wrong answer could not be corrected once the list was empty.
- **Reread each page's words against Sam's rulings before it opens.** The new job's name said *settled*, a word he replaced with *curated* on Dec 18.

## Step 8 (S879, 2026-12-25 to 26)
- **A file a page loads must be published.** `index.html` loaded `commons_addresses.js` while `.github/pages_allowlist.txt` withheld it, so 14 of 20 old addresses missed their new home on the live site and every local test passed (#5498). `tests/pages_allowlist.test.js` part E now fails when a published page loads a file the list withholds. After a deploy, open the thing itself on the live site.
- **Before a page goes, list what only it drew.** The box that takes a term report stood on one card of the old page, so it vanished at the switch (#5501). Seven collection figures went with the same cards.
- **Walk every link, not the first card's.** The nightly walk pressed 4 of AI Assist's 37 links. Pressing all of them found one that left the focus behind the bar it opened (#5500).
- **A press must show where it went.** A key number opened the right list far below the first screen, so the press looked dead.
- **Break what stays, too.** After a removal shortened 21 tests, 14 single breaks in the code that stays turned 11 tests red and showed 3 missing checks.
- **A clock time carries a day.** 07:03Z on December 18 is 11:03 PM on December 17 in Pacific time, so the day moves with the time (#5505).
- **Switch first, remove second.** The address moved to the one view in one pull request (#5496) and the old page's code went in the next. Each could be checked, and undone, on its own.
- **Prove a removal by what it leaves.** Three comparisons held it: the Priority List file built before and after, the Collect bar pixel by pixel in six tabs, three widths and two themes, and which functions the tests
  reached before and after. The second caught a real loss, the *Catalogs* tab's headline, which read a card that had gone.
- **A signed-out visitor is a second page.** `#commons` was open to anyone; the lists were not. The switch first showed a stranger only a lock.
- **Model code that waits on a drawing cannot be built without one.** The Priority List build had to draw a page to read its numbers. `load()` now finishes the model alone, and tests use it too.
- **A test that searches for what must not be there passes when nothing is there.** Many of the old page's checks still passed on an empty page. Each was pointed at what draws the thing now, or dropped.
- **Name each view in a comparison, and check that it opened.** The first picture comparison asked for a tab by a name the bar does not have, got the first tab, and said nothing.
- **Page code has readers outside the page tests.** The removal passed every JavaScript test it touched and failed the first CI round on `tests/commons_data_main_built_test.py`, a Python test that reads the page's source. Before a push that
  removes page code, run every `tests/*_test.py` that names a touched file.
- **A check that opens a queue must bring its own rows.** The accessibility check on the misfile round went red on `main` the day Sam ruled the last of the 130 courses, because the round had nothing left to draw. It now opens over a stand-in rulings file.
- **A file kept for one small job travels with every visit.** After the removal, `#commons` still loaded 231 KB of `commons_front.js` only to place a way back that another file already places (#5508). When code leaves a file, ask who still loads the file.
- **Shorten the lane when its work lands.** The step-by-step log helped while the round ran. Once it was live, one paragraph of what stands, with the log in the archive, took `lanes/commons.md` from 34 KB to under 18 KB.

## Items 14 and 15 (S879, 2026-12-26)
- **An old file keeps old numbers.** The colleges' course files carry the common course numbers of July 9, before the renumberings. Only 43,924 of 130,595 of their links had a row in the Courses list, so the page shows the C-ID and the common course number and leaves the rest out.
- **Decode an address once.** The list read its own encoded address back after a sign-in, so *A S L* became *A%20S%20L* and showed no row. The loader decodes each part once; nothing reads the printed form back.
- **One answer for a code covers every college that prints it.** A statewide answer for *PS* put eight colleges' Political Science under Ethnic Studies at confidence 100. A code's own printed name is a second signal, and it now lowers the confidence and opens a round.
- **A break that no test notices is a question, not a gap.** Thirteen of fourteen breaks in the course editor turned its test red. The fourteenth changed nothing, because the page dropped the spaces first and could match words only in the order typed.
- **A data pin must leave out a file that code builds.** See [the note](kb-notes/methodology-a-data-pin-must-exclude-files-derived-from-code.md) (#5518).
- **Wait for the page, never for a clock.** A half-second pause failed on a busy runner with nothing wrong (#5514).
- **Count the list, not the number beside it.** The course file's own count of local courses dated from before merges were folded in, and it differed from the list for 7,339 of 16,474 common courses (*ANTH M1101* said 10, and its list holds 62). Two pages printed the count (#5525, #5526).
- **Write an address from what the page shows.** Gather wrote its address before it drew, so a word it did not know stayed in the address (#5527).
- **Before a page goes, ask who still saves with it, field by field.** On the old reference tab people saved nine kinds of answer and never once used seven others, so its replacement starts from the nine.

## The deck, the drawings and the words (S879, 2026-12-26)
- **One source of words.** The drawings (`commons_how.js`), the Vision Statement (`VISION`) and the deck (`commons_deck.js`) read the same strings, so a change to one changes all three.
- **An example slide is built, never typed.** `kb/reference/deck_pathway_example.json` holds picks; `kb/_build_deck_example.py` reads every title, chip, wage and opening from the files COBI keeps, and stops on an unknown course.
- **Paper is drawn in one go.** Data asked for on a press is missing on paper unless it was asked for when the deck opened.
- **A slide's address is a word.** One slide added in the middle moved every later number; numbers still land and turn into the word.
- **A label a college sees changes in the data dictionary too** (`kb/cdc_data_dictionary.json`), then in its two built files. A shorter label can repeat one the panel already has, so the test looks for repeats.
- **A card's share comes only from its goal lines** in the built figures file. A new line and the card that reads it land in two pull requests, or the card goes blank in between.
