---
title: "College Collections (CC): lessons"
date: 2026-12-25
updated: 2026-12-31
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
- **Pick the grain that has one answer.** A local code alone can mean two things: GSS is Gunsmithing at Lassen and Gender and Sexuality Studies at Saddleback. A code with the name a catalog prints for it has one. That was still too wide for the evidence: on January 1, 2027, Chabot's APTE read Multimedia, a statewide reading of titles taught at Santa Rosa, while 7 of Chabot's own 10 courses sit under Industrial Technology. An item is now one code at one college, and its pick and its reason are that college's own.
- **The letters of a card's number are not its subject.** An M-ID keeps the letters it was minted with and a C-ID keeps its own: AGAS cards sit under AGRI, ATHL under KINE and C-ID AJ 110 under CRIM. On January 1, 2027, 16,689 of the 131,076 courses on a card sat under another subject than its letters, so the job table grouped them wrong. Read `subject` in `kb/status/subject_courses/<college>.json`.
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

## The bridge, the names and the outlines (S880, 2026-12-27)
- **An example must need the thing it argues for.** The deck's new slide says why M-IDs exist. Its first example, CompTIA Network+, already has a C-ID (ITIS 150), so no M-ID was needed. Linux+ has none, and an M-ID is what joins its courses (Sam: *"Because it would need an MID."*). A test now fails if a C-ID ever names the certification (#5582).
- **"Tests pass" in a pull request comes from a run on that head.** #5589 said its link map passed; on its head it was 74 of 75 (COBIx). Paste the count from the run, with the head it ran on.
- **A check that waits for a retired view moves with the view.** The link map still looked for the separate schema drawing after it became a slide, so it read the old address as dead. An old address belongs in `commons_addresses.js` with the others, so the page and the map agree by construction.
- **A lost check stops `main` for everyone.** `tests/check_floor.json` records how many checks each file runs. #5589 turned the check that opened a slide into one that read its list, the count fell from 39 to 38, and the suite then failed on every open pull request. #5593 draws the slide again. The count is never lowered to pass.
- **One refused line must not cost the whole read.** More than 800 Moorpark pages were read and none was filed, because the last one held the words *presented by the instructor:*. A refused line is now withheld and flagged, and the rest is filed.
- **A skipped host is not a refusing host.** Two capture runs reported a challenge at Monterey Peninsula's catalog. They had never asked: the host was on our own list. A log line says *skipped, listed* or *asked, refused*, never one for the other.
- **"Prints no outcomes" can mean "prints them under a heading we do not know".** Imperial Valley and Madera print outcomes on every page. A rule read on one college's host alone frees that college and leaves every other college's hand count standing (#5591).
- **Another college's page can hold the address.** College of the Canyons waited for a reply to an email while its public eLumen page stood on CSU San Bernardino's list of outline sites.
- **A label must be true of what it labels.** 45,843 of 46,889 common courses show one college's own text under the word *synthesized*. No test read the label against its source.

### Read the title before calling a course misfiled
The writer in the test of 20 descriptions named 18 college courses as filed under the wrong shared ID, from their texts alone. Checked the same day against the titles, C-ID's own list of approved courses (`kb/cid_articulation_joins.json`) and the state's course list, **none of them is a misfile we made:** 17 carry that C-ID on C-ID's list or the state's record, and the other has the right title.
- **Two records carry another course's description.** Oxnard HED R120 is *Medical Terminology*, and its text is about health information law. Fullerton JOUR F219 is *Photojournalism*, and its text is about electronic music. Such a text stays out of a draft, and the course stays where it is.
- **C-ID approves wider courses than one text suggests.** Its *Tractor Operation* (AG-MA 108 L) holds tractor courses and farm machinery courses.
- **A text that does not fit asks two questions first:** what is the course's title, and who gave it that ID.

**Still to do on the 20 drafts** (texts, sources and second reading in `kb/synth_descriptions/` on the branch `claude/synth-descriptions-s880`, beside the script and its test). Four citations were refused: GEOG 111 source 4, ENGL 180 source 8, JOUR 160 source 6 and ECE 210 source 9. Six topics stand in a main sentence with fewer than half the sources, and the words may have been used in passing, so each is read by hand: ARTS 200 *form*, BSOT 122 X *data tables*, CDEV 110 *role of the family*, COMM 170 *selection of literature*, PHIL 110 *formal logic*, ECE 210 *professional development*.

## Official text, counts and Undo (S880, December 27, afternoon)
- **The official text was on file all along.** 457 of the 539 courses with a C-ID or a common course number showed one college's wording under the official number, because the builder filled an empty description with the most common catalog text. Every page now asks one module, `kb/official_descriptions.py`, and 31 checks hold it (#5605).
- **A figure names the list it counts, and the command that counts it.** #5583 said 28 of 235 names pass, from the page's *Not curated* rows. COBIx counted another set and got 60. `python3 kb/exhibit_name_check.py` reads 683 names, and 79 pass.
- **An Undo over a whole press takes back each title on its own.** *Undo this replace* stopped at the first title someone else had saved since. The other names stayed changed, and the page said there was nothing to take back (COBIx, #5610). The mend goes title by title and says how many went back.
- **A slide on who decides says who has already approved.** The slide on credit from another college had an evaluator decide every match, for a course whose C-ID was approved long before. Sam asked what approval it meant. A course with an approved C-ID now counts with no new review, the evidence stands only beside the course with no C-ID, and `tests/cc_slide_deck.test.js` holds both (#5611).
- **`git worktree add -b` stops when the branch exists, and the rest of the line then runs in the main checkout.** That left one stray local commit there, removed before any push. Start such a line with `set -e` and check the folder before writing.

## The name check and the cheaper draft (S880, December 27, evening)
- **When the words agree, look at what moved.** *Beginning Nursing Skills/Clinical Simulation Laboratory* had become *Nursing Skills and Clinical Simulation Laboratory Beginning*: the same words, with the level on the wrong half. Six such names now wait for a person, and the plain case still passes, *Floral Design Advanced* (#5618).
- **A dry run lists what passes, under the evidence that passed it.** COBIx asked for it on #5583. A reviewer now reads one list of 73 names and the MAP titles behind each.
- **Two costs compare only when they count the same tokens.** A cheaper way to draft course descriptions first read 3,450 tokens a course against 219,812. It was a different count. With every token of every call counted, as the first test did, it is about 9,300 (`claude/lean-descriptions-s880`). Sam's go for 2,514 drafts rests on the second figure.
- **A goal someone else decides reads *Envisioned*, never *Planned*.** The slide on the life of an M-ID ends with a model curriculum for a new C-IDx. The Academic Senate would decide that, so its label says so, and `tests/cc_slide_deck.test.js` holds the word (#5614).

## A title alone picks the wrong edition (S881, December 31, 2026)
**Where a college lists two programs under nearly one name, a title match can hand both the same page.** A check of every live program record named 125, at 61 colleges, that had been read from the page of a second program of the same college. In 77 cases the catalog prints another program in its place, most often the newer version of a transfer degree, so a student who opened the older degree saw the newer one's courses. Each program has one verdict now, with its page quoted beside it ([#5953](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5953)): 27 take the courses of their own page, and 90 show the state's list, marked *Not matched with the catalog yet*. **Mending the records is half of it.** The page reader still sets a version aside when it matches a title, and it does not look at the answers on file, so the next paid read of those colleges could hand the newer page to 40 of the older degrees again. That look at the answers comes before such a read.

## Moved from the Commons lane (S881)

Three paragraphs of [`commons`](reference/lanes/commons.md) as they stood until December 31, 2026, 3:45 PM PT, word for word, with their links pointed from here.

- **LIVE (S880, #5604, #5611, #5613): the slides make room for credit from another college,** `…/slides/review` and `…/slides/doors`: one shared course list under every credit decision, on C-ID MUS 100, Music Appreciation. A course with an approved C-ID counts with no new review (`r-a-c-id-needs-no-second-approval-sam-2026-12-27`); an evaluator weighs the evidence only where no C-ID exists, approved CPL first, at 4 of 20 colleges for ITIS M1050 (`r-mid-evidence-approved-cpl-sam-2026-12-27`). All of it reads *Planned*; the slides alone name the planned partner ([`sam_rulings`](reference/sam_rulings.md)). **LIVE (#5614): the slide Sam asked for on the life of an M-ID,** `…/slides/lifecycle`: how it takes shape, how it is used, and one day the model curriculum for a new C-IDx application, marked *Envisioned* until the Academic Senate agrees. **NEXT:** one shared example in `a11y.config.js`, and *Planned* as the only status word on the doors, partners and schema slides.

- **LIVE, filed and counted: Sam's Courses rulings** (#5598, #5606, #5607, #5612, #5625, [#5646](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5646)): since the site build of 09:37Z, Dec 28, 12,111 of 15,996 M-ID courses score 85 or better (76%), from 10,278. What is open, what is on hold and the 301 titles Sam reads 30 at a time: [common-subjects-reference](reference/lanes/common-subjects-reference.md).

- **LIVE (S880, #5583): exhibit names pass on three more kinds of evidence** (`kb/exhibit_name_check.py`): the title less its agency, short forms written out, the issuer's own name. Three narrow holds stand beside them ([#5618](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5618)): a level word a slash leaves on the wrong half, a colon that became *and*, and a bare one- or two-word program name left when a school's name comes off.

## Moved from the Commons lane (S881, seventeenth checkpoint)

As it stood on January 1, 2027, before 10:53 AM PT. Its links are written from the lane's folder, `docs/reference/lanes/`.

- **LIVE, Dec 29: words by the microcopy standard (#5800); *Try again* on a slow list (#5818).**

**Moved (S774):** S769's Collect-keeps-its-cards paragraph (#4126; `r-sbbar-views-sam-2026-12-03`, guard `tests/commons_collect_view.test.js`), "Sam acted on this" from durable records (#4123, #4124) and S771's Butte outlines and misfiled SBCC rows (#4141): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S774 checkpoint)*. **NEXT (Butte):** the report-ID probe and objectives load through `kb/course_outline_index/.run` (the sandbox cannot reach butte.curriqunet.com).

**Moved, each with its NEXT (S821 and S822 checkpoints):** the dash and the rank-and-ratchet paragraphs (#4569, #4832 to #4839), the public names (S809, S811), #4920's course-card rescore, the Path to 2030 and split catalog headline rulings, the 164 public outlines, the Mt. San Antonio SLOs and programs of study, the nightly auto combining, COR still needed (#3981), the course-key fold (S761) and the restricted tables (S660, S661), verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *S821 checkpoint* and *S822 checkpoint*, paragraphs and pointer lines.
