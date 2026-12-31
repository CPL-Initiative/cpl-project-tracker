---
title: "Courses that programs name and our course list lacks (plan)"
created: 2026-12-30
updated: 2026-12-30
tags: [plan, courses, collection, cpl-pathways]
kb-status: internal
related:
  - "[[missing_pieces_run_plan]]"
  - "[[collection_rules]]"
  - "[[mid_lifecycle]]"
  - "[[methodology-ask-whether-the-list-can-contain-what-you-are-counting]]"
---

# Courses that programs name and our course list lacks

**The job.** A course that an active program names, and that our course list does not hold, joins the list with its source, a flag and a confidence, so its program can show the credit other colleges give for it. Nothing here is built or changed yet. COBIx reads this page first.

**What it serves.** Collection comes first (`r-collection-first-sam-2026-11-20`), and the missing pieces run asks for the course data that is left ([plan](missing_pieces_run_plan.md)). The collection rules apply: load with a flag and a 0 to 100 confidence, show real rows first, let nothing drop silently.

## Counted on December 30, 2026

Active programs name 89,528 courses at 118 colleges (`coci_program_courses`). 5,124 of them stand on none of our cards by control number:

| What they are | Courses | *Adopt* chip today |
|---|---|---|
| In our list under another control number: same college, code and title | 1,419 | Yes, found by code |
| The same code with another title | 338 | Yes, found by code |
| Another code with the same title at the same college (AHIS 10 became ARTH 10) | 223 | No |
| In our list and on no card | 1,604 | No, by rule |
| Not in our list | 1,540 | No |

A program's course finds its card by control number, else by college and code (`kb/_build_roep_display.py`). So the work is the 223 and the 1,540.

The 1,604 are off the cards on purpose. `STOP_PATTERNS` in `kb/_seed_coci_minted_mids.py` leaves out titles such as *internship*, *practicum*, *independent study* and *apprenticeship*, and names 1,530 of them. The other 74 want one look (ENGL C1000E at several colleges, eight at Oxnard, seven at Los Angeles Trade-Technical).

**Two causes.** Our list is an export from MAP of May 21, 2026, and the programs' lists are the Chancellor's Office's of July 16. That explains some. 931 of the 1,540 stood in the state's Fall 2025 course file already, so the export left them out whatever its date. The most are at Moreno Valley (103), Los Angeles Mission (77), Santiago Canyon (70), Los Angeles Southwest (65) and Cypress (51).

**What it would show.** Of the 1,540, 882 have evidence for a card we hold. With the 205 of the 223 whose card is known once, 1,087 courses could be placed. 162 of them stand on a card that already has credit at another college, and **332 active programs would gain at least one *Adopt* chip**. That is a floor: the 306 with a common course number count for none here, because their credit stands under the older C-ID of the same course and this count did not follow it. The rehearsal in step 4 counts them.

## The source

| Source | What it gives | What it lacks |
|---|---|---|
| A fresh export from MAP, in the same 12 columns (asked of Sam on December 30) | Everything the list holds today, for every reader at once | A person has to make it, and it may leave out some of the same courses |
| The state's July file, `kb/reference/coci_program_course_file.csv.gz` | Control number, title, TOP code, status and credit class for each of the 1,540 | Units, catalog text, C-ID |
| The state's Fall 2025 file, `kb/reference/cb_course_basic_fall2025.csv` | Units and credit status for 931 | The rest |

**Default:** the two state files, now. A MAP export, when one comes, replaces the added rows it holds.

## Where a course goes, and how sure

The first line that speaks decides. The TOP code is read by none of them (Rule 7), and units decide nothing.

| Evidence | Courses | Confidence |
|---|---|---|
| Another code, same title once at the same college: the card of the course we hold | 205 | 90 |
| A common course number in its code, on its card | 306 | 95 |
| The same code and title at another college, all on one card | 321 | 85 |
| The same subject code and title, all on one card | 112 | 80 |
| The same title alone, all on one card | 143 | 70 |
| The same title on several cards | 31 | stands alone, both cards named |
| No title like it | 565 | stands alone |
| A title the seeding rule leaves out | 62 | on no card, as today |

A course that stands alone is a course at one college, as our other one-college courses are. It keeps the state's title, and it waits for a catalog text before anything else is said of it.

**The rules tested on courses we hold** (each hidden from the list, then placed): code and title were right on 98.0 percent of courses with an M-ID and 92.9 percent of those with an official number; subject and title 98.0 and 92.9; title alone 98.0 and 95.9. The M-ID side agrees with itself, because those cards were joined on titles in June. The official side is the honest one, and the confidences above sit below it for the weaker lines.

## Steps

1. **One additions file, not a new spreadsheet.** `kb/reference/course_list_additions.csv`: the 12 columns, then `card`, `evidence`, `confidence`, `flag` and `source`. The spreadsheet is 25 MB and every new copy stays in `main`'s history ([#3746](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3746)).
2. **One reader.** `kb/course_list.py` returns the spreadsheet's rows and the additions, each with its source. The morning build reads the raw list once, so it converts first; the College Courses list and the pathways page follow. The other readers convert when someone touches them, and a test names the ones that still read the spreadsheet alone.
3. **The 223 first.** They need no new course: a line that says *this number is that course* gives them the card of the course we hold.
4. **Rehearse, then count.** Build the course pages and the pathways page in a scratch copy with the additions in, and compare every course's card and every program's credit before and after. No course that stands on a card today may move. No program may lose credit.
5. **Read sixty by hand,** ten from each line of the table above, the least certain first. A line that is right on fewer than nine in ten drops ten points and is read again.
6. **Ship in three pull requests:** the reader with an empty file; the 223 and the 306; the rest. Each one names its rows and is undone by reverting it. A person's Move or save still wins over an addition's card, and a test holds that.
7. **Then the displays:** one build of the page file, one display step, one live read, and a line on the receipt.

## What this does not do

- It mints no M-ID onto a card of several colleges and renumbers none.
- It adds no course that a program does not name. The list has other gaps; this closes the ones a student can meet on a program's page.
- It publishes no catalog text that we have not read from the college.

## Questions for COBIx

1. An additions file with one reader, or rows in `kb_curation` keyed by control number (`CN:<number>`), the row a person's Move writes? The file is chosen here because a course must first exist in the list, and because a revert undoes it whole.
2. May the 62 titles the seeding rule leaves out join the list without a card, so their programs' pages can name them?
3. ENGL C1000E stands on no card at several colleges. Is that the rule that keeps support courses apart, or a gap?

## The second pull request, as built (December 30, 2026)

`kb/_course_list_additions.py` makes the file from the state's own files, and `--check` fails when the two differ. It holds 507 courses:

| Kind | Courses | Confidence |
|---|---|---|
| A common course number | 312 | 95 |
| The same code without its decimal point (DANC 140.1, now DANC 1401) | 28 | 95 |
| The same title and number under a new subject (CD 108, now CDEV 108) | 129 | 90 |
| The same title under a new number, in the same subject or in a subject the college changed elsewhere too (CIS 15, now ITIS 80) | 38 | 85 |

- **A later code stands beside its course.** The new column `beside` names the course it continues, and the morning build puts it wherever that course stands, so it follows a Move or a re-mint. A person's own Move of the later code wins. The plan counted 223; the reading by hand took out what a title alone had joined.
- **Left for the third pull request, each with its reason** (`--report` prints them): 19 on the title alone under another subject and number (Taft's nursing *Pharmacology* beside its dental one), 4 apprenticeship courses beside courses taught to everyone (Sam, December 16: *"really specific to the college and trade"*), 71 titles the seeding rule leaves off the cards, 1 title that stands on more than one card.
- **COBIx's 18 of the 223.** Nine have a line: Allan Hancock CCNC 7103, College of the Canyons NCCUL 001, Fresno City CDEV 12 and CONS 130, Reedley FAME 30, San Bernardino Valley ANTH 108 and SOCI 141, Santa Rosa CS 77.01, Ventura ARTH V02F. Nine wait: six by the seeding rule (Cuesta NRAD 201C, 202C and 203C, Sacramento City CVT 112, San Bernardino Valley CDEV 215, Santa Rosa DA 66.2L), two on the title alone (Sacramento City OEHS 110, Santiago Canyon AIN 043), one on several cards (San Bernardino Valley SOCI 141H).
- **The answers to the three questions** (COBIx on #5856): the file and its one reader; the 62 titles may join with no card; ENGL C1000E was a gap, closed by #5863.

The scripts and rows behind every figure: `docs/session_881_files/missing_courses_*` on the branch `claude/s881-notes`.
