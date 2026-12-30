---
title: "CPL Pathways, live: the seven views after the front page"
created: 2026-12-27
updated: 2026-12-30
tags: [plan, cpl-pathways]
kb-status: internal
related:
  - "[[docs/reference/lanes/cpl-pathways]]"
  - "[[cpl_pathways_lessons]]"
---

# CPL Pathways, live: the seven views after the front page

The mock was approved December 27, 2026. **All four pull requests are merged** ([#5650](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5650), [#5665](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5665), [#5670](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5670), [#5677](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5677), December 28), and each was looked at live that day. Each source here was run or read that day. *Record*: a row of `program_requirement_records`. *List*: `kb/status/pathways_index.json`, built at publish. *Ladders*: `kb/status/program_ladders/`.

## The pathway rule

A pathway is the associate degrees one college gives one title, joined by:

1. **Certificates.** 80% or more of the courses are in the degree, and a title word or the four-digit CIP agrees; or all are in it and make up a third of its list. The closest degree takes it; the card names the others.
2. **Noncredit, under *Before college*.** The same test, each course read as its credit version (`kb/noncredit_mirror_pairs.json`, `public`), or the same title.
3. **A bachelor's.** The leading word of one title is in the other, and the CIP agrees or is blank.
4. **By hand** (`CURATED`): Cerritos's ironworker bachelor's.

Common words (*technology*, *technician*, *management*) never count.

**It finds 3,278 pathways** at 115 colleges, gathering 8,234 of 20,041 programs. 1,144 have a course with credit, 35 reach a bachelor's, 74 start in noncredit. Three do both, all De Anza automotive, so the front page needs *reaches a bachelor's, most credit first, one per college*: Cerritos Field Ironworkers, West Los Angeles Aviation Maintenance, Santa Ana Occupational Therapy Assistant.

Ten read by hand in their filed records, all sound: Cerritos and American River ironworkers, Santa Ana and De Anza automotive, Norco Construction Management, Foothill Respiratory Therapy, Reedley Cybersecurity, West Los Angeles Aviation, Pasadena Gerontology, Sacramento City Film. The 35 bachelor's and 103 noncredit links were read by title. A looser draft sent Canyons Theatre Performance to Building Performance and Mt. San Antonio Sports Medicine to Radiologic Technology; both go in the test.

Today's *Stackable programs* makes two errors to end:

- *Every course carries in* is untrue for 345 of 4,194 pairs, where the degree's choices leave no room. Rio Hondo's certificate 38641 counts 2 of its 4 courses in Corrections (03239), 3 of 4 in Homeland Security (36957) and all 4 in the transfer degree (32591). Print *N of M courses count*.
- *Same field* leads Foothill Sports Medicine to Respiratory Care; 22 of 45 such links share no title word. A bachelor's stop says *in the same field*; *credit carries in* needs a hand entry.

The rule goes in `kb/_build_program_ladders.py`: `pathways` in each college's file, with each *N of M*, plus `search.json`. The daily build already runs it and commits the folder, so no workflow changes.

## Public and signed-in

Public: all seven views, for students and colleges, with Get credit, the list and Request Adopt. Signed in (`roepSession()`), below the public part: record checks, gaps, the collection status line, *Low confidence*, *Fails a check*, the bachelor's *curate* side, the build footnote.

## Pull request 1: pathway, and any other program

One view at any length. The 11,807 programs that stand alone show one stop.

|Shown|Source|
|---|---|
|Title, award|Record `program_title`, `award`; the mock shortened its titles by hand|
|Units|`display.figure.total`; hours where `measure` says so; 1,388 print none|
|Stops|Ladders `pathways`|
|N of M courses earn credit|`display.counts`; 827 programs have none: *not counted yet*|
|Up to 9 of 24 to 25 units|`display.figure.up_to`|
|Courses, options, electives|`record.blocks`; `display.courses[code]` for title, `here`, `adopt`|
|Credentials that count here|`here.credentials`, counted by course; a new rule drops *, Period N*|
|Classes still needed|Courses without `here`; `cvcLookup`|
|Transfer|`assistSendingUrl`|
|Counselor|`map_college_contacts_pub.cpl_counselor_email` (77 colleges), else `cpl_coordinator_email`; 11 have neither|
|Upper division|The bachelor's record. 6 of 35 have no course list: units from `cpl_baccalaureates_data.js`; Cerritos and Foothill by hand|
|Program Pathways Mapper|`display.map.url` opens a college's map front page, at 27 colleges, not Cerritos. A program's own map: 4 on file, else *no source yet*|
|Open in MAP|Each credential's exhibit, `map_links.js`. A page for a whole program: *no source yet*|
|High school, adult school|Exhibits so titled in `chatbox_exhibits`: 230 at 13 colleges, else *no source yet*; Cerritos by hand|
|Training committee|`program_certs` `trained_by`: 23 programs|
|Dual enrollment; apprenticeship length, pay, hours; classes this term; a new degree's start|*No source yet*; Cerritos by hand|
|Local general education courses|*No source yet*; the record names a pattern for 5,905 degrees|

A stop without a source is absent for a student; the College view may name the opening. Print the record's units: 60 and 120 are rules.

**Career.** Program CIP, to occupation (`kb/reference/cip_searchable_260715.xlsx`, *CIP-SOC Data*), to `median_hourly` and `annual_openings` in `kb/reference/coe_occupation_demand_2024_2029.json`, by the college's region (`swp_region_roster.json`; Los Angeles and Orange together).

- An occupation shows only if its title shares a word with a program title or `record.program.careers`: 1,739 of 3,278 pathways. The rest list the catalog's careers without pay, or have no stop.
- CIP alone calls Cerritos's ironworkers welders and American River's sheet metal workers. Theirs stay by hand.
- Jobs that usually need a bachelor's, registered nursing among them, are absent.
- The mock omits reinforcing ironworkers, $27 to $30. The stop reads **$27 to $48 an hour**, and so does Sierra's line.

**Left out by the mock.** In sight: catalog year and link, the record's confidence, "or" alternatives, *confirm your plan with a counselor*. Folded: program outcomes, industry certifications, equivalent and differing units. *By term*: only the 4 programs with a map read; the stored note on the rest never prints. Gone as repeats: the up-to meter, the along-the-map figure. Hand-built pages: Cerritos's fold in; Foothill's and the 45 bachelor's cards open from the bachelor's stop. Gone: their status selector, which relabels one browser, and PDF, now *Print or save*.

**Files.** New `cpl_pathways_way.js`; `kb/_build_program_ladders.py` and its rebuilt folder (CI fails on a stale file); `cpl_pathways.js`, `a11y.config.js`.

**Breaks, and tests.** `tests/program_ladders_test.py`: Rio Hondo's 38641 says 2 of 4 in 03239, 3 of 4 in 36957 and 4 of 4 in 32591, the false links stay out, ten pathways hold. `tests/cpl_pathways_way.test.js`: no welder pay on ironworkers, no empty stop, a long title wraps, Cerritos 24102 prints 188 hours, an uncounted program never reads zero.

## Pull request 2: course, get credit, the list to take along

|Shown|Source|
|---|---|
|Title|`display.courses[code].title`, as printed: "Post - Tension ll"|
|Learning outcomes|`course_outcomes`, `kind` slo, newest read (`outcomeIndex`): 93 colleges, 10 of 24 ironworker courses|
|Credentials that earn it|`here.credentials`|
|Another could earn it|`adopt.credentials[]`: `credential`, `colleges`|
|The same course elsewhere|`identity.id`, then `unified_courses_members.js`: 14 MB, so cut one file per subject code at publish in `kb/_build_pathways_index.py`|
|The college's credit page|`landing_page_url`, every college; `openGetCreditBar`|
|The list|Credentials the student adds, their `here` courses, units from `record.blocks`|
|Next steps|Print, the same bar, `cvcLookup`, the counselor|

*The same course* shows only when another college is on it. INDT M1152 holds four different Cerritos courses and no other college.

**Left out by the mock.** Course, in sight: catalog description, the requirement it meets, *Listed on CVC*, *Check ASSIST*. Folded: objectives. College view: exhibit links, statewide recommendations. Get credit keeps its line on codes MAP cannot open. The list is new.

**Files.** New `cpl_pathways_course.js`, `cpl_pathways_list.js`; `kb/_build_pathways_index.py`.

**Breaks, and tests.** `tests/cpl_pathways_course.test.js`: M1152 prints no line; a failed read never says *not collected*; eleven exhibits still open the page. `tests/cpl_pathways_list.test.js`: a course two trainings earn counts once; nothing is stored or sent.

## Pull request 3: search and college

|Shown|Source|
|---|---|
|Pathways found, most credit first|`search.json` (titles, careers, stops) with List counts|
|A credential typed in|`library/adopt/adopt_data.json` `credentials[].t`, to its colleges. Its programs statewide: *no source yet*|
|305 programs, 16 with credit, 216 to open; both boxes|List rows, `here`, `adopt`|
|45 credentials to adopt first|`credSet(college).recs`|

Words match by stem at the start of a title word: *ironworker* finds San Jose City's *Ironworking*, nine programs at three colleges, and *iron* never finds *Environmental*. Programs that name the work only among their careers come second, under their own heading.

**General education patterns leave the program count.** Sam, November 28, 2026 (`r-ge-patterns-off-program-count-sam-2026-11-28`): the pattern certificates (Cal-GETC, IGETC, CSU GE-Breadth, the UC seven-course pattern) *come out of the program count and show on a GE page instead*. Live since #5670: 55 pattern certificates at 44 colleges left the list, the search and both figures, and stand on the college's page under *General education patterns*, each opening its record. *UC 7 Course Pattern*, two more, followed the same day ([#5675](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5675)): 57 at 46 colleges, and 19,992 programs. The title rule lives once (`GE_PATTERN_TITLE` and `NOT_GE_PATTERN_TITLE` in `kb/_harvest_gap_census.py`): the publish step reads it and marks the row, and no page holds a copy. Test: City College of San Francisco's 45768 (Cal-GETC) is a pattern and moves no count; its 31602 (the high school diploma) is a program.

**Left out by the mock.** Search: filters, columns and the spreadsheet stay behind *See every program as a list*, today's List. College, in sight: the college menu; for colleges, *Create My College CPL Plan*, *Download CPL Extract*, *My College*. *Credentials* opens from *See all 45*. Gone as repeats: the five cards. Photos: front page only.

**Files.** New `cpl_pathways_search.js`, `cpl_pathways_college.js`.

**Breaks, and tests.** `tests/cpl_pathways_search.test.js`: every control number appears once; the ironworker counts above; typed words print as text. `tests/cpl_pathways_college.test.js`: each figure equals its rows (today's card says 308: 3 are not records).

## Pull request 4: Request Adopt and Request recorded

|Shown|Source|
|---|---|
|Exhibits and form|`adopt_panel.js` `fromRoep`; writes `cpl_adoption_interest`|
|More courses on this pathway|Courses with `adopt`, less the one sent|
|Credentials to adopt first; College CPL Plan|`credSet`; `library/cpl-opportunity/?college=`|

**Left out by the mock.** Every exhibit keeps its box, nearest college first; *For consideration* stays.

**Files.** `adopt_panel.js` gains `opts.onSent`; new `cpl_pathways_sent.js`.

**Breaks, and tests.** `tests/cpl_pathways_sent.test.js`: one press sends once, a failure keeps the form filled. Tests stub `opts.send`, so no real request goes out.

## Order and shared ground

1 first: a student decides there. 2 and 3 together: they share only `a11y.config.js`, a block each. 4 last. Until 2 and 4 land, Get credit and Request Adopt open today's bar and form.

- Each view is its own file, drawn in the front page's shared frame.
- Pull request 1 alone edits `cpl_pathways.js`: `CPL_PATHWAYS_TAB.parts` exports the functions named here, and `addressOf` and `arrive` learn `/course/<code>`, `/credit`, `/list`, `/search/<words>`, with both address tests. `/record/<control>`, `/pathway/<id>` and `/public` keep working. It also moves `a11y.config.js` from pressing list rows to addresses.
- Tests pinned to today's page move with their view: `_roep_view`, `_program_ladders`, `_compact_cards` to 1; `_side_panels`, `_get_credit`, `_cvc` to 2; `_college_selector`, `_published_list` to 3; `_adopt_word` to 4.

## One decision outside the build

Reuse terms for the wages: `docs/reference/data_dictionary.md` marks them *to confirm*. Recommended: build the career stop now; show pay beyond the ironworkers once the Centers of Excellence confirm.
