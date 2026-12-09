# No-source colleges: Courses' 22 compared with collect_hunts.json's outline_source rows (Dec 9, 2026)

Prepared by Courses on Wednesday, Dec 9, 2026 (America/Los_Angeles), for the check-in Sam asked for with COBIx. This was read-only work. Nothing was pushed or posted, no issue was touched, and no one was contacted.

## Terms used here

- **COR** means course outline of record, the official written description of a course. It usually holds the course's **SLOs** (student learning outcomes) and its **objectives**.
- A **hunt row** is one line in kb/status/collect_hunts.json, the tracker's generated list of sources COBI cannot yet reach or read. The kind outline_source means "no course-outline source has been read for this college."
- The **Commons groups** are the groups on the "COR still needed" view (#collect/outlines-blocked), which comes from kb/status/commons_data.json, key cor_needed.groups. Group I is "No COR source found yet."
- **Hunt courses** is the row's frees.n. **Commons courses** is the college's Active-program course count in commons_data.json. The two counts differ for most colleges, so both are shown.
- **Confidence** is a 0 to 100 score for how sure I am of a row's category.

## Sources read

- collect_hunts.json on main at commit c86bf22e73 ("Commons data rebuilt on main", Dec 9, 7:37 AM PT). A copy is in evidence/no_source_diff_2026_12_09/collect_hunts_main_c86bf22e.json.
- The Dec 7 version of the same file at commit a8886c5aad (Dec 7, 12:38 PM PT), copied to evidence/no_source_diff_2026_12_09/collect_hunts_dec7_a8886c5a.json.
- kb/status/commons_data.json and kb/cor_routes.json on the same main.
- Courses' notes: cor-no-source-22-2026-12-06.md, cor-no-source-recheck-2026-12-09.md, no-source-shortcuts-2026-12-08.md, mpc-cor-handover-2026-12-09.md, delta-slo-handover-2026-12-09.md, vcccd-course-search-2026-12-09.md, cor-gaps.md and blocked-hosts-skip.md.

## Bottom line

1. **The current file has 45 outline_source rows, one college each, for 35,509 hunt courses. There are 45 colleges, not 48.** No row covers a district. The number 48 is from the Dec 7, 12:38 PM PT rebuild, which had 48 rows and 38,270 courses. Three colleges left the list after that: Citrus (moved to outline_verdict by Dec 7, 1:27 PM PT), Gavilan (moved to outline_reread by Dec 8, 7:06 PM PT) and Fresno City (gone by the Dec 9, 7:24 AM PT rebuild). COBIx's draft challenge note uses both numbers in one sentence: "48 colleges whose census found no outline system (collect_hunts outline_source rows, 45 rows, 35,509 courses)."
2. **21 of my 22 are among those 45 rows.** The one of mine with no outline_source row is **Santa Barbara City College** (1,397 Commons courses). It is filed as outline_reread (1,397 courses) because a load receipt names SBCC. That receipt is for the misfiled Bakersfield ART B38 row, so SBCC itself still has no SLOs and no source.
3. **24 of the 45 rows are colleges that are not on my 22.** They are not all "no source" in the same sense. Eight are eLumen colleges (Sky's lane), four are Los Rios colleges whose program-page SLOs were read on Nov 28 but not loaded, five have a known COR system that prints no SLOs, four are behind a sign-in, refused or unreachable, and three are North Orange district colleges that Sam is trying himself.
4. **Only 6 of the 45 rows are colleges where no source of any kind has been found and Courses is still hunting:** Sequoias, Skyline, Cañada, MiraCosta, Clovis and Taft (3,187 hunt courses; 2,707 Commons courses).

## Totals by category

| Category | Colleges | Hunt courses | Commons courses |
|---|---:|---:|---:|
| In my 22: still no source, Courses still hunting | 6 | 3,187 | 2,707 |
| In my 22: source found since Dec 6, not loaded on main (stale as "no source") | 13 | 11,866 | 11,540 |
| In my 22: College of the Canyons, eLumen (Sky's lane) | 1 | 1,256 | 1,188 |
| In my 22: Santa Monica, only Sam can unblock (robots-disallowed) | 1 | 1,352 | 1,343 |
| **Subtotal: my 22 that have an outline_source row** | **21** | **17,661** | **16,778** |
| (1) eLumen college (Sky's lane) | 8 | 4,378 | 3,908 |
| (2) Has SLOs but no objectives, or partial | 0 on its own | 0 | 0 |
| (3) Stale: Los Rios program-page SLOs read Nov 28, not loaded; no objectives | 4 | 4,381 | 4,249 |
| (3) Stale as "no source": COR system known (Commons group J), prints no SLOs | 5 | 3,166 | 3,029 |
| (4) Behind a sign-in, refused, or unreachable (Commons group H) | 4 | 3,053 | 2,604 |
| (5) Other: North Orange district, Sam is trying it himself (Commons group G) | 3 | 2,870 | 2,788 |
| **Subtotal: rows not in my 22** | **24** | **17,848** | **16,578** |
| **Total outline_source rows on main** | **45** | **35,509** | **33,356** |
| In my 22 but no outline_source row: Santa Barbara City College (outline_reread) | 1 | 1,397 | 1,397 |

Notes on the categories:

- **Category (2)** has no rows of its own. The four Los Rios rows fit it as well: their Nov 28 program-page read found SLOs for about 97 percent of Active courses and no objectives. I put them in (3) because the task lists Los Rios as a stale example. Counting them as (2) instead would move 4 colleges and 4,381 hunt courses.
- **No LACCD college is on the 45.** The nine Los Angeles district colleges already have SLOs on file (Commons group A).
- The Commons group I count is still **22 colleges and 18,175 courses**, the same as on Dec 6. That is my 21 rows plus SBCC.

## Every outline_source row

"In 22" says whether the college is on my Dec 6 list of 22.

| # | College | Hunt courses | Commons group | Commons courses | In 22 | Recheck | Category | Evidence | Conf. |
|---:|---|---:|---|---:|---|---|---|---|---:|
| 1 | American River College | 1,638 | D Los Rios | 1,549 | no | Dec 13 | (3) Stale | Los Rios program-page SLOs read Nov 28, not loaded; no objectives. | 85 |
| 2 | Fullerton College | 1,457 | G Sam is on these | 1,409 | no | Dec 13 | (5) Other | cor_routes.json: "North Orange district; Sam is trying it himself." | 85 |
| 3 | Pasadena City College | 1,444 | H Blocked | 1,318 | no | Dec 13 | (4) Sign-in | Row reason: census recorded sign_in at login.microsoftonline.com. Only Sam can unblock. | 90 |
| 4 | Santa Monica College | 1,352 | I No source | 1,343 | yes | Dec 13 | In 22: only Sam | santamonica.curriqunet.com robots.txt disallows everything; catalog has no SLOs. | 85 |
| 5 | Santa Rosa Junior College | 1,261 | I No source | 1,540 | yes | Dec 13 | In 22: source found | Dec 8: public portal GET by course key prints SLOs and objectives; about 1,150. With Sky to load. | 85 |
| 6 | College of the Canyons | 1,256 | I No source | 1,188 | yes | Dec 13 | In 22: eLumen | Nov 30 routing put Canyons with eLumen (Sky only); Courses skipped it on Dec 8. | 70 |
| 7 | Sacramento City College | 1,178 | D Los Rios | 1,143 | no | Dec 13 | (3) Stale | Los Rios program-page SLOs read Nov 28, not loaded; no objectives. | 85 |
| 8 | Cypress College | 1,142 | G Sam is on these | 1,070 | no | Dec 13 | (5) Other | cor_routes.json: Sam is trying it himself. | 85 |
| 9 | Glendale Community College | 1,101 | C eLumen trial | 1,004 | no | Dec 9 | (1) eLumen | Row carries an "also" eLumen guest-read entry. Coursedog catalog, no reader. | 85 |
| 10 | Southwestern College | 1,100 | I No source | 999 | yes | Dec 13 | In 22: source found | Dec 8: 80 public OATS spreadsheets list SLOs (no objectives); about 730. With Sky. | 75 |
| 11 | San Joaquin Delta College | 1,031 | I No source | 969 | yes | Dec 13 | In 22: source found | Dec 9: Sam's SLO book (1,469 courses) on branch claude/delta-slo-handover (863dba0a); report 248 gives objectives. No load PR yet. | 90 |
| 12 | El Camino College | 1,023 | I No source | 961 | yes | Dec 13 | In 22: source found | Public division-folder PDFs with SLOs and objectives; about 800. With Sky. | 85 |
| 13 | San Bernardino Valley College | 1,015 | I No source | 968 | yes | Dec 13 | In 22: source found | Dec 8: public SLO spreadsheet PDF, 1,164 courses (SLOs only); about 840. With Sky. | 80 |
| 14 | Grossmont College | 1,010 | I No source | 973 | yes | Dec 13 | In 22: source found | Public Word outline archive, 983 courses, with SLOs and objectives. With Sky. | 80 |
| 15 | Monterey Peninsula College | 974 | I No source | 962 | yes | Dec 13 | In 22: source found | Dec 9: Sam's Drive COR library, 1,236 courses parsed, on branch claude/mpc-cor-handover (727b7a04). No load PR yet. | 90 |
| 16 | Cosumnes River College | 934 | D Los Rios | 956 | no | Dec 13 | (3) Stale | Los Rios program-page SLOs read Nov 28, not loaded; no objectives. | 85 |
| 17 | Victor Valley College | 922 | J Source known, no SLOs | 842 | no | Dec 13 | (3) Stale as "no source" | Public currIQunet report 270 prints SLOs under a differently worded heading; cor-gaps.md calls it a parser fix. | 75 |
| 18 | Ventura College | 889 | I No source | 867 | yes | Dec 13 | In 22: source found | Dec 9: VCCCD CourseLeaf course-search prints SLOs and objectives; the details API is a POST, so Sky's lane. | 70 |
| 19 | Moorpark College | 870 | I No source | 845 | yes | Dec 13 | In 22: source found | Same VCCCD route as Ventura. | 70 |
| 20 | Merced College | 819 | C eLumen trial | 618 | no | Dec 9 | (1) eLumen | Row carries an "also" eLumen guest-read entry. | 85 |
| 21 | Sierra College | 797 | I No source | 597 | yes | Dec 13 | In 22: source found | Dec 9: public index of 1,305 outline pages; about 420. With Sky. | 70 |
| 22 | Cuyamaca College | 731 | I No source | 717 | yes | Dec 13 | In 22: source found | Dec 9: one public PDF per course, SLOs and objectives; about 640. With Sky. | 85 |
| 23 | College of the Sequoias | 725 | I No source | 695 | yes | Dec 13 | In 22: still hunting | Single PDFs public, but folder and list pages return 401. | 60 |
| 24 | MiraCosta College | 716 | I No source | 528 | yes | Dec 13 | In 22: still hunting | Catalog prints descriptions only. | 80 |
| 25 | Ohlone College | 677 | H Blocked | 739 | no | Dec 13 | (4) Refused | Row reason: census recorded refused at www.curricunet.com. | 80 |
| 26 | Oxnard College | 655 | I No source | 510 | yes | Dec 13 | In 22: source found | Same VCCCD route as Ventura. | 70 |
| 27 | San Jose City College | 648 | H Blocked | 355 | no | Dec 13 | (4) Unreachable | Row reason: census recorded unreached at sjcc.curricunet.com. | 75 |
| 28 | Folsom Lake College | 631 | D Los Rios | 601 | no | Dec 13 | (3) Stale | Los Rios program-page SLOs read Nov 28, not loaded; no objectives. | 85 |
| 29 | Butte College | 627 | J Source known, no SLOs | 623 | no | Dec 13 | (3) Stale as "no source" | Public currIQunet catalog; report 213 prints objectives, no SLOs. Sam Dec 3: keep hunting past report 213. | 80 |
| 30 | Hartnell College | 581 | J Source known, no SLOs | 533 | no | Dec 13 | (3) Stale as "no source" | Public Coursedog catalog, list only; no Coursedog reader yet. | 70 |
| 31 | Imperial Valley College | 558 | J Source known, no SLOs | 560 | no | Dec 13 | (3) Stale as "no source" | Public currIQunet report 369 prints SLOs (cor-gaps.md: parser fix). | 75 |
| 32 | Compton College | 542 | C eLumen trial | 491 | no | Dec 9 | (1) eLumen | Row carries an "also" eLumen guest-read entry. | 85 |
| 33 | Mendocino College | 540 | C eLumen possible | 537 | no | Dec 13 | (1) eLumen | Commons group C: eLumen, possible views. | 75 |
| 34 | College of San Mateo | 510 | I No source | 632 | yes | Dec 13 | In 22: source found (partial) | Dec 9: one public PDF per course, but only about half the proxy courses match. | 65 |
| 35 | Skyline College | 484 | I No source | 266 | yes | Dec 13 | In 22: still hunting | Three sample outlines only; district curricunet robots-disallowed. | 75 |
| 36 | Madera College | 478 | J Source known, no SLOs | 471 | no | Dec 13 | (3) Stale as "no source" | Public currIQunet report 504 prints CSLOs (cor-gaps.md: parser fix). | 75 |
| 37 | Yuba College | 466 | C eLumen possible | 443 | no | Dec 13 | (1) eLumen | Row reason: eLumen catalog mismatch with its harvest capture. | 80 |
| 38 | Clovis Community College | 456 | I No source | 437 | yes | Dec 13 | In 22: still hunting | Outcomes page returns 403; host on the skip list. | 80 |
| 39 | Taft College | 453 | I No source | 356 | yes | Dec 13 | In 22: still hunting | Catalog prints descriptions only; old SLO pages return 404. | 80 |
| 40 | Barstow Community College | 361 | C eLumen possible | 302 | no | Dec 13 | (1) eLumen | Commons group C: eLumen, possible views. | 75 |
| 41 | Cañada College | 353 | I No source | 425 | yes | Dec 13 | In 22: still hunting | SLO report has assessment results, not outcome wording; district curricunet robots-disallowed. | 85 |
| 42 | Coalinga College | 290 | C eLumen trial | 271 | no | Dec 9 | (1) eLumen | Row carries an "also" eLumen guest-read entry. | 85 |
| 43 | Copper Mountain College | 284 | H Blocked | 192 | no | Dec 13 | (4) Refused | Row reason: census recorded refused at cmccd.curriqunet.com. | 80 |
| 44 | North Orange Continuing Education | 271 | G Sam is on these | 309 | no | Dec 13 | (5) Other | Sam is trying it himself; census recorded refused at www.curricunet.com. | 80 |
| 45 | Woodland Community College | 259 | C eLumen possible | 242 | no | Dec 13 | (1) eLumen | Row reason: eLumen catalog mismatch with its harvest capture. | 80 |

Owner on every row: "COBI (the nightly SLO read)". Found on: Dec 6, 2026, on every row. The four rows with a Dec 9 recheck are the four eLumen trial shells (Glendale, Merced, Compton, Coalinga).

## My 22 that have no outline_source row

- **Santa Barbara City College** (1,397 Commons courses). It is in Commons group I, but its hunt row is outline_reread (1,397 courses, recheck Dec 3, already passed). The reason reads "no SLO is on an Active-program course yet (a load receipt names it), and the census found no course outline system." The load receipt names SBCC only because of the misfiled Bakersfield ART B38 row. Sam's Dec 2 ruling (keep hunting with the currIQunet reader, Sky's browser lane) still stands. Confidence 90.

## Rows that look stale and could close or be re-labelled

The file's own rule says a row leaves "when a read succeeds (its source stops naming it) or a person resolves it." These rows still say no source, but a source has since been found or handed over:

1. **Delta and MPC** (2 colleges, 2,005 hunt courses). Sam's hand-overs are on branches claude/delta-slo-handover (863dba0a) and claude/mpc-cor-handover (727b7a04). Sky has not opened a load PR for either, so they clear only after the load.
2. **Eleven other colleges in my 22 with a route found** (9,861 hunt courses): Santa Rosa, Southwestern, El Camino, San Bernardino Valley, Grossmont, Cuyamaca, Sierra, College of San Mateo, and Ventura, Moorpark and Oxnard (VCCCD, Sky's browser lane because the search is a POST). All are with Sky to load.
3. **Los Rios** (4 colleges, 4,381 hunt courses). Program-page SLOs were read on Nov 28 but not loaded. These pages print no objectives, so each still needs a COR for objectives.
4. **Victor Valley, Imperial Valley and Madera** (3 colleges, 1,958 hunt courses). Their public currIQunet reports print SLOs under a differently worded heading, which cor-gaps.md describes as a parser fix rather than a missing source.
5. **Butte and Hartnell** (2 colleges, 1,208 hunt courses). The source is known (Commons group J), but Butte's public report prints no SLOs and Hartnell has no Coursedog reader. These are weak candidates for closing.

Together, items 1 to 4 are 20 rows and 18,205 hunt courses. I made no change to any row. Closing or re-labelling rows is for COBIx and Sky, and the rows are generated, not hand-kept.

## What this means for the check-in with COBIx

- Both lists agree on the 21 shared colleges. The gap between 22 and "48" is a mix of an old count (48 on Dec 7, 45 now) and 24 rows for colleges outside Commons group I.
- Of those 24, 8 are eLumen (Sky's lane), 4 are Los Rios (read, not loaded), 5 are known-system reader gaps, 4 are sign-in, refused or unreachable, and 3 are Sam's North Orange district.
- COBIx's draft challenge names American River, Fullerton, Santa Rosa, Canyons, Sacramento City, Cypress and Southwestern as the first colleges for Sky's source probe. Five of those seven already have a source or an owner: American River and Sacramento City (Los Rios read), Fullerton and Cypress (Sam), and Santa Rosa (route found Dec 8). Canyons is eLumen (Sky only).

## Files

- This note: /workspace/commons-bots/courses/no-source-22-vs-collect-hunts-48-2026-12-09.md
- CSV, one row per outline_source row plus SBCC: /workspace/commons-bots/courses/no-source-22-vs-collect-hunts-48-2026-12-09.csv
- Evidence copies: /workspace/commons-bots/courses/evidence/no_source_diff_2026_12_09/
