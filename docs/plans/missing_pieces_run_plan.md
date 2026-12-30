---
title: "Missing pieces run: catalogs, course outlines and written descriptions (plan)"
created: 2026-12-27
updated: 2026-12-29
tags: [plan, commons, college-collections, harvest]
kb-status: internal
related:
  - "[[blocked_sources]]"
  - "[[collection_rules]]"
  - "[[program-requirements-harvest]]"
  - "[[college_collections_plan]]"
---

# Missing pieces run: catalogs, course outlines and written descriptions

**Sam's words (in session, S879, 2026-12-26, about 5:20 PM PT):** *"I would like to make another run at the missing
pieces of our college collections next. Maybe there are untried options to get the remaining catalog data and cors
data needed as well as new procedures to write all the synthetic disrupters still needed."* (By voice: *synthetic
disrupters* are the synthesized descriptions.)

**State (S880, December 28, 9:20 PM PT): eleven colleges are loaded, 8,305 outlines,** College of the Canyons among them
(out of Step 2). San Diego Continuing Education's outlines print no course outcomes. Step 3 has put program outcomes on
2,437 more records in five rounds, and it has a verdict for each of the 399 programs with no record at eight colleges: San Francisco, Skyline, Ohlone,
Mt. San Antonio, Golden West, Los Angeles Southwest, Glendale and San Diego College of Continuing Education (the last two in #5722). Step 4 is live: 2,510 drafted descriptions, each labeled a draft. The *Dec 27* column of Step 1 says what
happened; the live state and each load's command are in the lanes, [`program-requirements-harvest`](../reference/lanes/program-requirements-harvest.md) for the
outlines and [`commons`](../reference/lanes/commons.md) for the descriptions.

Both columns count COCI's active programs and their courses, read live: *At the start* on 2026-12-27 between 01:23Z and
01:30Z, *Now* on 2026-12-29 at 00:21Z (`kb/status/commons_data.json`, which each harvest census writes again).

## Counts

| Piece | At the start | Now | Missing now | The largest gaps now |
|---|---|---|---|---|
| Catalog records of active programs | 18,450 of 20,282 | 18,826 (20:24Z, December 29) | 1,456 | Read already, what is left there is not in the current catalog or prints under another number: San Francisco 88, Ohlone 47, Skyline 46, Glendale 41, Mt. San Antonio 38, Golden West 36, San Diego Continuing Education 28, Santa Barbara 22, Orange Coast 30, Saddleback 35, College of the Desert 24, Pasadena 30, San Jose City 1, College of the Canyons 2, Shasta 16. Marin 23, Rio Hondo 21, Contra Costa 2. El Camino 16, Gavilan 6, Butte 5, Fresno City 24. **Being read by two helpers:** Mt. San Jacinto 25, Victor Valley, College of San Mateo, Los Angeles Mission and Sierra 23 each, Sacramento City and San Joaquin Delta 22 each. **After them:** Santa Rosa 25 (Southwestern 32 is held by its firewall; Santa Monica 25 allows no automated reads; North Orange 28 is Sam's hunt) |
| Program learning outcomes | 15,317 of 20,282 | 17,548 (87%) | 2,734 | 1,817 had no record then; 917 have a record that holds no outcomes (Mt. San Antonio 97, Rio Hondo 83, North Orange Continuing Education 79, Southwestern 48, Clovis 42) |
| Student learning outcomes of courses | 56,686 of 88,735 | 71,907 (81%) | 16,828 | 15 colleges hold none, 9,750 courses (Fullerton 1,409, Santa Monica 1,343, Pasadena 1,318, Cypress 1,070, Citrus 1,007); the other 7,078 are at colleges that hold some (El Camino 156, after its load; Mt. San Antonio 293, San Diego City about 282, Fresno City 237, Santa Ana 218, Cerritos 194) |
| Course objectives | 44,341 of 88,735 | 56,641 (64%) | 32,094 | not split by college yet |
| Descriptions of common courses | 15,363 of 15,920 joined by two or more local courses | not counted again | 557 at the start | 14,871 of them showed one college's own words at the start. Since then 539 courses show the official text and 2,510 M-IDs show a labeled draft |
| Descriptions of common subjects | 182 drafts of 247 | no change | 65 | |
| Descriptions of programs, exhibits, credentials | none found for programs; exhibits and credentials to be counted | no change | | the detail panel says *No synthesized description is on file for this record* |

## Step 1. Leads a session can work now (5,907 courses at 13 colleges)

The route for each college is on file in `kb/reference/college_collection_paths.json` (472 rows, one per college and
data type, with what blocked it). Start there, never from the hunt list alone. Ranked by courses freed:

| College | Courses with no outcomes | Lead on file | First move | Dec 27 |
|---|---|---|---|---|
| Ventura, Moorpark, Oxnard | 867, 845, 510 | The district's public *Course Outlines of Record* search, `https://catalog.vcccd.edu/course-search/`, with a details API | Work out the request from the page, one request at a time, for ACCT V01A, V01B and V02. Its robots.txt closes `/js/`, `/search/` and `/pdf/` | **All three read whole** by one reader: 870, 853 and 640 outlines, 2,349 of the 2,363 with outcomes (#5603). Their loads are next |
| Mendocino, Yuba, Barstow, Woodland | 537, 443, 302, 242 | *eLumen possible view* (Sam's list of November 29); no address confirmed | Find each address, then read it as the public or with the guest sign-in | **All four read** through eLumen's guest view (tenants `mendocino`, `yc`, `barstow`, `wcc`). **Live:** Mendocino 991, Barstow 460, Woodland 320 (#5601), Yuba 801 (#5608) |
| Imperial Valley, Madera, San Diego Continuing Education | 560, 471, 267 | Public curriQunet outlines whose one sampled page printed no outcomes. Chaffey's same verdict came from a bad sample. San Diego's rows disagree: the census says outcomes print, the path registry says none | Open three outlines at each. Imperial's Simple Syllabus library has 34 syllabi, about 19 of its courses | **Live:** Imperial Valley 537 and Madera 459 (#5602): their outlines print everything, under headings our reader did not know. **San Diego Continuing Education, answered from our own files:** its 199 outlines print no course outcome. Its program outcomes stand by department at `https://slo.sdcce.edu/` |
| Compton, Calbright | 491, 30 | eLumen trial shells, never read; the address is not in the registry | The guest sign-in, the one sign-in ruled for a session (Sam, 2026-11-29; [`blocked_sources`](../reference/blocked_sources.md)) | **Nothing to read:** the guest sign-in works and lists no course at either. Recheck Dec 29 |
| Palo Verde | 342 | `https://www.paloverde.edu/accreditation/slo.html` lists 501 outcomes for 174 courses under older codes; archived 2025-26 course pages exist | Match the older codes, and mark the rows with their year | **Live** (#5601): 414 outlines read through eLumen (tenant `pvc`), so the older codes are not needed |

## Step 2. Colleges that need a person or a partner (10,150 courses at 13 colleges)

| Colleges | Courses | On file |
|---|---|---|
| Fullerton, Cypress, North Orange Continuing Education | 1,409, 1,070, 309 | Sam is working on this district himself. Ask him where it stands |
| Santa Monica | 1,343 | No automated reads (Sam); its robots.txt closes the host |
| Pasadena, MiraCosta | 1,318, 528 | Behind a sign-in; Pasadena's access is asked for. Their older public searches did not answer on Dec 27 (30-second timeouts) |
| Canyons, Taft | 1,188, 356 | Sam emailed both about December 11; recheck December 29. **Canyons has a public eLumen page** (tenant `canyons`, found Dec 27 on CSU San Bernardino's [list of outline sites](https://www.csusb.edu/ciac/external-resources/course-outlines)); 1,960 outlines, 1,956 with outcomes, live at 19:56Z (#5608) |
| Citrus | 1,007 | Waits for a CourseLeaf API (Sam, 2026-12-08) |
| Ohlone, Copper Mountain | 739, 192 | The outline host refuses |
| Cañada, Skyline | 425, 266 | The district's outline host is closed by robots.txt; Skyline shows three outlines |

A refusal, a robots.txt rule or a sign-in is never routed around, and an archive's copy of such a page is the same thing.
Three routes stay open, and none is on file as tried:

- **A state copy, by partnership.** To confirm first: ASSIST and C-ID receive the outlines colleges submit for review,
  and COCI holds each course's record. One agreement would answer for many colleges, which is the move from manual
  collection to API integrations Sam described on December 26.
- **The curriculum system's own export.** A curriculum office can hand over all its outcomes in one file, or allow its
  vendor (curriQunet, eLumen, CourseLeaf) to share them. The note to eLumen about its API is drafted and unsent.
- **Syllabus libraries other than Simple Syllabus,** such as Concourse. The Simple Syllabus libraries were looked up on
  December 8.

Sam makes each ask; COBI drafts it and sends nothing.

Steps 1 and 2 cover the 26 colleges that held no outcomes when the run began (16,057 courses); 15 still hold none. The
courses at colleges that hold some, 8,906 now, stay in the outline queue (`python3 scripts/next_slo_colleges.py --all`),
led by Cerritos 573 and Mt. San Antonio 541.

## Step 3. Catalogs and program outcomes

1. List the 1,817 programs by the reason on file and open three real ones per reason. `collect_hunts.json` holds 25
   rows held for a person, 18 pages not found, 7 wrong sections and 6 tool gaps.
2. Start with San Francisco (92) and Skyline (50). **Done December 28:** each of the 142 has a verdict
   (`kb/reference/programs/catalog_check_round_s880_2026-12-28.json`). 129 are not in the current catalog, 3 print under
   a number that holds a record, and 10 print. Eight of the ten have a record in #5651, four at each college, and Sam
   keeps the other two out (09178, 17952). **Ohlone and Mt. San Antonio, done the same day** (#5700,
   `catalog_check_round_s880b_2026-12-28.json`): of 93 programs, 8 print and are live, 15 print under a number that holds
   a record, and 70 are not in the 2026-27 catalog. **Golden West, Los Angeles Southwest, Glendale
   and San Diego College of Continuing Education, done that night** ([#5716](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5716), [#5722](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5722);
   `catalog_check_round_s880c_2026-12-29.json`): of 164 programs, 57 print (44 are live, two of them Cal-GETC, which is outside
   the program count; 13 come with #5722), 11 print under a number that holds a record, and 96 are not in the 2026-27
   catalog. San Diego's 13 are live too. Eight more colleges followed on December 29 (#5730, #5731): 113 records. Marin, Rio Hondo and Contra Costa added 31 (#5747), and 38 records with no course or another program's were read again (#5748). #5749 added 56 at four colleges. #5768 added 41 at three. #5767 added 61 at four. **Next:** 281 programs at sixteen colleges, in four rounds, and 59 records that look like another program's page.
3. For the 3,133 records with no outcomes, open two program pages at each college. Either the catalog prints none, or
   the reader misses the heading. A reader fix frees a whole college. **Found December 27** at 22 of the 25 colleges
   that lack the most, for 2,606 of 2,826 records: 15 print them on the record's own page, 7 on another page of theirs
   (`kb/program_outcomes_leads.json`). **Live since the early morning of December 28:** 1,888 records and 6,822
   outcomes at 17 colleges, in four rounds (#5621, #5626, #5627, #5633, #5637, #5648). 133 records have none printed for
   the program itself and wait for the 2027-28 catalogs.
4. Two records are ready once a listed host is settled: Monterey Peninsula's two chemistry programs (the lane's
   *Monterey Peninsula's catalog, corrected*).

## Step 4. A procedure that writes descriptions

**Order.** The 2,769 common courses that join five or more local courses and show one college's words, then the rest of
the 14,871, the 65 subjects with no draft, programs, exhibits and credentials.

**Sources.** Every member course's own catalog description, its outcomes and its objectives. Where a C-ID or common
course number has an official descriptor, that text stands as it is. The detail panel already promises that nothing is
written from the title, and the procedure keeps that promise.

1. **Gather** the members' texts, and keep the list of courses each draft rests on.
2. **Find the shared topics:** the ones at least half of the members name.
3. **Draft** two or three plain sentences, with no college's name, brand or unit count.
4. **Check by machine:** each topic in the draft stands in at least two members' texts.
5. **Second reading** by another model, draft against sources.
6. **Load as a draft** with a bare flag, a 0 to 100 confidence and a receipt. The panel says *Synthesized draft* until a
   person reviews it, and a person's edit is never overwritten.
7. **Show Sam the first ten.**

**Test before the first batch:** 20 common courses that have an official C-ID descriptor. Draft each from its members
alone and compare it with the descriptor. Measure the cost on those 20; a cost above a standing limit is Sam's call.

**The test is run (S880, `kb/_synth_descriptions.py` on `claude/synth-descriptions-s880`).** A writer that saw 226 college
texts for 20 courses, and none of the official ones. Of its 2,061 citations, 1,926 stand by their words, and a second
reader on another model upheld 130 of the 134 it read. Seven of the 20 are weaker than the official text. Counting every
token, a course costs about 220,000, three quarters of them text read again from the cache
(`kb/synth_descriptions/cost.json`). Sam saw all 20 beside the official text and ruled (8:51 AM PT, December 27): *"on the
course descriptions, any time there is a CID or CCN, we just go with the official text. We only need to draft
descriptions for MIDs and standalones."* #5605 put the official text on all 539 of those courses.

**A cheaper way, and the go (December 27, about 3:41 PM PT).** Code counts what the college texts share, and the writer writes
only the sentences: about 9,300 tokens a course. Sam: *"Write the 2,514 drafts"*
(`r-write-drafts-for-m-ids-with-five-texts-sam-2026-12-27`), for every M-ID with catalog texts from five or more
colleges, 2,513 once counted again, at about $27. A topic stands in the main sentences when a third of the texts name it,
no longer most of them (`sam-reverses-chosen-not-written-description-ruling-2026-09-10`). Each draft is labeled *Draft
from N college catalog texts, for faculty to revise*, and a description a person saves always wins. **Live since
December 27, 5:53 PM PT** (#5632): 2,510 drafts, and the course opens on its description with no raw codes (#5635). Three
are held because the title and the texts disagree (PHIL M1056, FTVE M1060, PARA M1046). **Left to do:** an M-ID with fewer
texts waits for outcomes to complete it (`sam-cor-description-from-slos-2026-11-13`), and a course one college teaches
keeps that college's text.

**Beside it:** Sam also wants the unique outcomes consolidated to *"their most basic forms."* The live lists hold
299,454 SLO statements in 243,469 wordings and 69,310 PLO statements in 47,516 (10:07Z, December 28). That needs its own plan on
[#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358) first.

## The order, and what is next

**Done on December 27 (S880):** the Ventura district read whole; Mendocino, Barstow, Woodland, Palo Verde, Imperial
Valley, Madera, Yuba, College of the Canyons, Ventura, Moorpark and Oxnard live, with their receipts (#5616); San Diego
Continuing Education answered; program outcomes found at 22 colleges and live at four; the test of 20 descriptions, with
Sam's ruling on it; the 2,510 drafts live.

**Done on December 28:** program outcomes live at thirteen more colleges; the count again (above); a verdict for each of
the 142 programs at San Francisco and Skyline; the eight records of #5651 live, and read back at 2:27 AM PT with the last
two rounds of outcomes on their receipts (#5658). Round 5 went live the same day: 549 records at the five colleges that
print one set for a whole department, 2,666 outcomes (#5674, #5683; applied by #5686, read back 19:28Z).

**Next, in order:**

1. The missing catalog records at the next colleges, by the same check: Ohlone 48, Mt. San Antonio 45, then the four with
   41 each.
2. One card for Sam on the state copies, with the North Orange question.
