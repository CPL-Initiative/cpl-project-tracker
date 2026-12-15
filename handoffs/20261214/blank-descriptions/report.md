# Blank catalog descriptions on the Courses page: what we already hold, and what is left

Drafted by the Courses bot on Monday, December 14, 2026, at about 3:30 PM Pacific Time (PT), for Sam's ask the same day. This is a read-only finding. Nothing was pushed, posted, emailed or loaded. No college was contacted. No student data was used.

## Words used here

- **COCI** is the state's course inventory. The tracker's copy is `kb/reference/coci_course_list.xlsx`, a "Course List from MAP" dated May 21, 2026, with a `CatalogDescription` column. The page already ships that column as `coci_lookup_desc_A.js` to `coci_lookup_desc_Z.js`.
- **Card** means one common course on the Courses page, named by its M-ID (for example SPAN M1051).
- **Local course** means one college's course under a card, keyed by its COCI control number (for example CCC000425258).
- **Course outline (COR)** is the official outline a college keeps for each course. It usually prints a catalog description.
- **currIQunet** is a curriculum system many colleges use. Its outline reports open with a plain web request and no login, at `<college>.curriqunet.com/DynamicReports/AllFieldsReportByEntity/<id>?entityType=Course&reportId=<n>`.
- **Confidence** runs from 0 to 100. It is how sure I am that the text is this course's catalog description.

## The short answer

Sam's guess is right for only 14% of the list. **12,512 of the 14,547 local courses (86%) already have a COCI catalog description in the tracker.** The page itself ships those descriptions. The cards show as blank for a different reason: the card record has no description of its own.

The cause is in `kb/coci_minted_courses.json`. All 5,303 cards in the filter have `description: null` and `description_source: null`. 3,924 of them were created by `kb/_zband_retire_apply.py` (the Sept 3 Z-band retire), 1,231 by `kb/_remint_apply.py` (the May 22 re-mint), and 148 by the original Phase B draft. The 13,833 cards that do have a description got it in the original Phase B draft, which copied a "representative/modal" local description onto the card. The later re-mints never did that. The auditor, `kb/_row_audit.py` (`_classify_mid_description`), reads only the card's own field, so it tags these cards `blank_description` even when their members carry descriptions. The page's filter (`coci_lookup.js`, `JOB_FILTERS` "nodesc" over `kb/row_audit/latest.json`) then lists every local course under those cards.

So the main fix is a code fix, not a collection. Copying a member's COCI description onto the card would clear **4,665 of the 5,303 cards** at once, with no new fetch.

## How the list was rebuilt

I copied the page's own logic in Python (`evidence/blank_descriptions_2026-12-14/build_list.py`). It reads `coci_lookup_data.js` (141,688 COCI rows), `unified_courses_members.js` (the identity file, built 2026-12-14 19:14 UTC, which is 11:14 AM PT), and `kb/row_audit/latest.json`. It skips flagged cards (`nc`), as the page does, and joins on college plus control number, then control number alone. It gives exactly **14,547 local courses under 5,303 cards**, the same as the page. Three cards have no local course in today's list: KINE M1952, KINE M1953 and GEOG M1067. The tracker copy was `main` at `95f14d4c` (December 14, 1:44 PM PT).

Two counting notes:
- The 14,547 rows hold 13,555 distinct courses. The rest are repeats under the "North Orange Continuing Education Credit" and "San Diego College of Continuing Education Credit" twin college names (669 and 302 shared control numbers). The page counts each twin row.
- I tested the "COCI is blank" belief directly against the xlsx. All 1,748 rows with no COCI text are truly blank in `CatalogDescription`, and none of the 12,512 rows with text is blank. One more row (College of the Siskiyous PEMA 1035) has only "/" as its description. I counted it as blank.

## Every local course in one bucket

| Bucket | Local courses | Cards with at least one member here (cumulative) |
|---|---|---|
| **A. Already in our collected data** | **12,798** | **4,758** |
| A1. COCI description already in the tracker (confidence 95) | 12,512 | 4,665 |
| A2. Course outline read or catalog capture we hold (confidence 55 to 90) | 286 (326 after the NOCE follow-up below) | 93 more |
| **B. Public source found, not read yet** | **319** | **4,844 with A** (86 more) |
| **C. Still stuck** | **1,430** | **459 cards have no A or B member** (456 with local courses, plus the 3 with none) |

**Where the 286 A2 rows come from:** 197 from hand-filed catalogs in `kb/hand_filed_catalogs/` (North Orange Continuing Education (NOCE) 102, San Diego College of Continuing Education (SDCCE) 55, Southwestern 22, and the handed-over file 10). 75 come from course outline reads in `kb/course_outcomes/` (the Los Angeles Community College District (LACCD) reads, Marin's eLumen read 25, Solano 3). 14 come from the Ohlone 2026-27 catalog Sam handed over (`evidence/ohlone_catalog/ohlone_ch8.json`). 81 matched on control number (confidence 90). The rest matched on college plus subject plus number, at 80 to 85 when the titles agree. 20 rows have weak title agreement and sit at 55 to 60 (for example Ohlone PSYC 139). They should load with the public flag off until someone looks.

3,218 of the A1 rows also have a second, outline or catalog description. The CSV names that second source.

**Where the 319 B rows come from:**
- **119 rows (confidence 80, or 60 when the title differs): currIQunet outline reports already listed in `kb/course_outline_index/`.** These are SDCCE 70, Feather River 18, College of Alameda 10, City College of San Francisco 6, Merritt 5, San Diego City 4, Allan Hancock 3 and Crafton Hills 3. robots.txt answered 404 on all five hosts I checked, which means nothing is disallowed. I read one report each today and all four print a description: Feather River AGEQ 280, Merritt ENGL 032A, Allan Hancock AB 354 and SDCCE BUSN 615 (`probes/`).
- **34 rows (confidence 65): SDCCE's 2011-12 catalog PDF**, `https://sdcce.edu/sites/default/files/ce-cat-1112.pdf`. robots.txt allows it. All 34 remaining SDCCE codes appear in it with a description paragraph (for example AUTO 509, Fleet Service Technician). The layout is two columns, so a reader has to split them. Newer SDCCE catalogs (2024-25 to 2026-27) sit on the same path.
- **11 rows (confidence 75): the Grossmont COR index**, `https://www.grossmont.edu/faculty-staff/curriculum-committee/course-outlines/index.php`. It lists 1,231 Word and PDF outline files, including old ones. I opened CD 136 (`136-cd-2011-05-17.doc`) and it prints "Catalog Description". More may match. AOJ 171A to D, for example, share one file named `171a-b-c-d`.
- **155 rows (confidence 40): Peralta historical outlines.** These are Merritt 143 and College of Alameda 12. `lan.curriqunet.com` lists 15,585 "Historical" outline rows next to 2,896 Active ones, but the November 22 index kept Active rows only. Reports open by id with a plain request. The one historical sample I opened (id 12653) printed objectives and no description section, so the confidence stays low until a re-index samples more.

**Card count for B:** 86 more cards, which brings A plus B to 4,844 of 5,303.

## Top 10 colleges by local-course count

| College | Local courses | A | B | C |
|---|---|---|---|---|
| North Orange Continuing Education Credit | 742 | 355 | 0 | 387 |
| North Orange Continuing Education | 707 | 373 | 0 | 334 |
| San Diego College of Continuing Education | 312 | 260 | 52 | 0 |
| San Diego College of Continuing Education Credit | 312 | 260 | 52 | 0 |
| City College of San Francisco | 291 | 272 | 6 | 13 |
| Glendale Community College | 291 | 126 | 0 | 165 |
| San Diego City College | 262 | 254 | 4 | 4 |
| Allan Hancock College | 251 | 151 | 3 | 97 |
| San Diego Mesa College | 244 | 244 | 0 | 0 |
| American River College | 239 | 239 | 0 | 0 |

## What is still stuck (C, 1,430 local courses), and the angles tried

Most stuck courses are old. Only 94 of the 1,430 were offered in Fall 2025 (`kb/reference/cb_course_basic_fall2025.csv`). Only 63 sit in an Active program in the COCI program file. 812 are noncredit. Titles such as "LOTUS 1-2-3", "PHY SC 190" and "MACROMEDIA FLASH PRO" tell the same story.

| College (C rows) | Side by side with a college that loads | Real samples | Assumption tested | Public source looked for | Blocker |
|---|---|---|---|---|---|
| NOCE, both names (721 rows; 387 distinct courses) | 728 NOCE rows on the same cards do have descriptions (COCI or the 2026-27 catalog) | BUSN 101, ACRT 180, COMP 140, BMGR 425 and FLOR 105 are all missing from the 2026-27 catalog's 1,088 courses | COCI is blank for all of them (confirmed) | The catalog archive (`catalog.nocccd.edu/noce/catalog-archives/`, 2024-25 and 2025-26 PDFs, and an archive index PDF) is visible in search results | `catalog.nocccd.edu` answered both robots.txt and the archive page with an AWS WAF challenge (HTTP 202, `x-amzn-waf-action: challenge`). Not retried. |
| Glendale (165) | 126 Glendale rows load from COCI | OSC 03401CF, ENGL 174, CS/IS 218 and OSC 05127CH | COCI is blank (confirmed) | 2023-24 catalog PDF (robots allow): only 4 of the 165 codes appear, and none as a course entry. Catalogs online go back to 2023-24 only. | The eLumen public library (`glendale.elumenapp.com/public`) is on the eLumen hold for Courses. Glendale is in Sky's eLumen trial group. |
| Allan Hancock (97) | 151 rows load, and 3 more are in the currIQunet index | PHSC 190, PD 379-D1, FT 397 and SOC SC 149 (mostly placeholder titles) | COCI is blank (confirmed) | `hancockcollege.curriqunet.com` index of 1,703 Active outlines: not there | Historical rows on that host were not tested |
| Southwestern (60) | 167 load, 22 of them from the hand-filed catalog | AERO 146, ORN 211 and ES/A 246 | COCI is blank (confirmed) | Hand-filed catalog: not there | `catalog.swccd.edu` shows a challenge page (on the skip list) |
| Grossmont (53) | 11 more found in the COR index today | BOT 280A, BOT 283A, FACS 259 and JOUR codes | COCI is blank (confirmed) | COR index of 1,231 files read | Not in the index; `catalog.gcccd.edu` was not sampled |
| Ohlone (43) | 14 matched the 2026-27 catalog | PSYC and ART samples | COCI is blank (confirmed) | 2026-27 catalog (912 courses): not there | Outlines are on `www.curricunet.com`, which we never request |
| El Camino (33) | none | AJ 60, CADD 15 to 30 and CDEV 16 | COCI is blank (confirmed) | 10 division pages of the COR index (1,455 PDFs) read today: 0 of 33 codes | Legacy codes are not in the index |
| Victor Valley (32), Marin (28), Skyline (28) | other members of the same cards load | not sampled | COCI is blank (confirmed) | Known hosts from earlier passes | Victor Valley's currIQunet has no public course list. Marin's further reads are on the eLumen hold. Skyline is on `www.curricunet.com/SMCCCD`. |
| About 36 small clusters (about 340 rows) | | | COCI is blank (confirmed) | All collected sources | Not probed further today |

Of the 459 cards with no A or B member, 340 are noncredit cards (M9xxx).

## Asks for Sky, in priority order (through COBIx)

1. **Copy a member's COCI description onto each card that has none (4,665 cards, 12,512 local courses, confidence 95).** Read `CatalogDescription` from `kb/reference/coci_course_list.xlsx` (the same text as `coci_lookup_desc_*.js`). Write it to `description` in `kb/coci_minted_courses.json`, with `description_source: "COCI member description (representative)"`. Use the most common member text. If there is a tie, use the longest text under 1,000 characters from an Active course. Then fix `kb/_zband_retire_apply.py`, `kb/_remint_apply.py` and any future mint so a new card carries a description, and make `kb/_row_audit.py` stop tagging a card whose members carry descriptions. This needs no fetch and clears 88% of the filter's cards.
2. **Load the 286 collected outline and catalog descriptions** from `evidence/blank_descriptions_2026-12-14/blank_descriptions_14547.csv` (bucket A, source not COCI) at the confidence shown: 90 for control-number matches, 80 to 85 for code matches, and 55 to 60 with the public flag off for the 20 weak-title rows. This adds 93 cards.
3. **Read 164 public outlines and catalog entries:** 119 indexed currIQunet report URLs (listed in the CSV's source column; plain GET, about 1 request per second; confidence 80, or 60 when the title differs), 11 Grossmont outline files (75), and the SDCCE 2011-12 catalog PDF for 34 rows (65, with the two columns split). Together with item 4 this adds up to 86 cards.
4. **Re-index `lan.curriqunet.com` keeping Historical rows** (`kb/_course_outline_index.py`, status_keep), for 155 Merritt and Alameda rows. Sample 5 before a full read. The confidence is 40 until they show descriptions.
5. **Lowest:** when Sky's eLumen trial reads Glendale, keep the catalog description field too. That covers up to 165 rows. This is under Sky's existing eLumen delegation, so Courses does nothing here.

## Overlap with Programs

The Programs bot owns catalogs. 197 of the A2 rows come from catalog captures in `kb/hand_filed_catalogs/`, and two of the B sources are catalogs (the SDCCE 2011-12 PDF and the NOCE archive PDFs). Courses only wants the description text attached to course identity. It does not want the catalog rows themselves. Programs is still marked "later" on the ownership map, so COBIx should confirm that no Programs work is reading the same files before Sky loads them. Course outline sources (currIQunet, Grossmont) are Courses' own.

## Only Sam can decide

1. **The NOCE catalog archive (up to 721 rows, 387 distinct courses).** The host shows our fetcher a WAF challenge, so I stopped. My recommended call is that Sam hand-files the archive PDFs (2019-20 to 2025-26), the same way the 2026-27 NOCE catalog was hand-filed. The other route is a public web-archive copy of those PDFs. I did not use it, because it reaches content that sits behind a challenge.
2. **Legacy courses with no public description (most of the 1,430).** My recommended call is to keep every record. Mark each one "No public catalog description found (legacy course)" at confidence 0, with the public flag on so they can be removed in one batch later. Count a card on the "No catalog description" to-do only when it has no member with a description. After asks 1 to 4, that would leave about 459 cards on the to-do instead of 5,303.

## Files

- `evidence/blank_descriptions_2026-12-14/blank_descriptions_14547.csv`: all 14,547 rows, with columns bucket, source, confidence and description (where we hold it), plus college, local subject, number, title, control number, M-ID, credit status, Fall 2025 offer and program status.
- `summary.json`: the counts in this note.
- `build_list.py`, `scan_sources.py`, `match.py`, `match_index.py` and `buckets.py`: the scripts that made the CSV.
- `probes/`: the 4 currIQunet sample reports, the Peralta historical sample, the Grossmont index and its CD 136 outline, the El Camino PDF link list, the SDCCE 2011-12 catalog and the Glendale 2023-24 catalog, as text.

Hosts requested today: frc., lan., hancockcollege., sdccd. and craftonhills.curriqunet.com (robots.txt plus 1 or 2 reports each); www.grossmont.edu (robots.txt, the index, 1 file); www.elcamino.edu (robots.txt, the index, 10 division pages); www.glendale.edu (robots.txt, the catalogs page, 1 PDF); campusguides.glendale.edu (robots.txt, 1 page); sdcce.edu (robots.txt, 1 PDF); catalog.nocccd.edu (2 requests, both challenged, then stopped). All were spaced at least 1.2 seconds apart. No request went to www.curricunet.com or to any eLumen host.

## Follow-up: the three NOCE catalogs Sam hand-filed (December 14, 2026, about 4:50 PM PT)

Sam hand-filed three NOCE catalogs: `noce_2025-2026.pdf` (196 pages), `noce_2024-2025_final1.pdf` (192 pages) and `NOCE_2023-2024_Catalog.pdf` (168 pages). They are in `evidence/noce_catalogs/`. I made no request to catalog.nocccd.edu.

**How they were parsed.** `pdftotext` without `-layout` reads the two-column pages in the right order. With `-layout`, the two columns sit side by side, which scrambles the reading order. The catalogs use two layouts. In 2025-26, the code and title share one line, and the hours follow. In 2023-24 and 2024-25, the code, the hours and the title each sit on their own line. The parser (`parse_noce_pdf.py`) handles both. It takes the description as printed, up to the funding tag ((Fee-Based), (Apportionment) and so on) or the next course. Each parsed catalog is saved as JSON next to its PDF. Each entry holds the subject, number, title, description, hours or credits, page, and any gaps.

| Catalog | Parsed entries | Distinct codes | Subjects |
|---|---|---|---|
| 2025-2026 | 1,311 | 948 | 47 |
| 2024-2025 | 1,207 | 826 | 47 |
| 2023-2024 | 1,247 | 899 | 47 |

The entries outnumber the codes because courses are printed again on program pages. Where a code repeats, the description is always the same. The 2025-26 PDF has 30 short or marked entries, mostly KIDS camps with the catalog's own `!NODESC` marker. None of them is a stuck NOCE course.

**Matching.** I matched on subject plus number against the 387 distinct stuck NOCE courses (721 rows). I also searched the raw text of all three PDFs, in both `pdftotext` modes, for each stuck code, allowing for spacing and a hyphen between subject and number. The search found the same 20 courses and one more code, MEOC 135. MEOC 135 appears only as "(Formerly MEOC 135)" in the entry for another course, so I did not use it. Title-only look-alikes under other codes, such as BUSN 209 "Start a Home-based Business" against BUSN 470, were not used, because the match rule is subject plus number.

**The five earlier samples** (BUSN 101 "How to Start a Business", ACRT 180 "ICAR / CR 2000", COMP 140 "Print Shop 15", BMGR 425 "How to Estab Small Bus-Part I" and FLOR 105 "Floral Projects") are absent from all three catalogs, including the raw text. None of the five is filled.

| Catalog year (newest first) | Courses filled | Rows moved C to A2 | Cards newly given a description |
|---|---|---|---|
| 2025-2026 | 0 | 0 | 0 |
| 2024-2025 | 3 (COMP 105, HLTH 164, MS 156) | 6 | 3 |
| 2023-2024 | 17 | 34 | 15 |
| **Total** | **20 of 387** | **40 of 721** | **18** |

Of the 40 moved rows, 34 have confidence 85 because the titles agree. 6 rows (BUSN 350, BUSN 360 and HLTH 170, each under both NOCE college names) have confidence 55, because the titles barely agree. BUSN 350 is "7 Principles of a Winning Pres" in COCI and "Giving an Effective Presentation" in the catalog. BUSN 360 is "Networking Person-to-Person" in COCI and "How to be an Effective Networker" in the catalog. HLTH 170 is an abbreviated title in COCI.

**Still stuck:** 367 of the 387 NOCE courses, which is 681 rows (367 under "North Orange Continuing Education Credit" and 314 under "North Orange Continuing Education").

### New totals

| Bucket | Local courses | Cards with at least one member here (running total) |
|---|---|---|
| A. Already in our collected data | 12,838 (was 12,798) | 4,776 (was 4,758) |
| B. Public source found, not read yet | 319 | 4,862 with A (was 4,844) |
| C. Still stuck | 1,390 (was 1,430) | 441 cards have no A or B member (was 459) |

**To-do cards after Sky's steps.** The "No catalog description" to-do would go from 5,303 cards to about 441, if Sky loads the COCI member descriptions and the A2 and B descriptions, and if a card counts only when no member has a description. 298 of those 441 cards hold NOCE courses.

### Would 2022-23 or earlier catalogs fill much more?

Probably somewhat more, but not most of the 367. Four signs point to older courses:
- The stuck courses are older than the NOCE courses that have descriptions. Their median COCI control number is about 402,900, against about 616,600 for NOCE rows in bucket A. Control numbers rise over time, so lower numbers are older records.
- 362 of the 367 are not in any program in the COCI program-course file. None was offered in Fall 2025.
- 18 whole subject codes are missing from all three catalogs: ACAR, ACRT, APR, CONS, CRPL, ECE, ECNO, ELEC, ENED, FLOR, GPHY, GUNS, MCSE, MOER, PSYC, RSST, SCDI and SHOP. Together they hold 133 of the 367 distinct stuck courses. Whole subjects that disappeared point to programs retired before 2023-24.
- Many titles are dated, such as "Lotus 1-2-3", "ICAR / CR 2000" and "Print Shop 15".

On the other side, the yield already drops as the catalogs get older. 2025-26 filled 0 courses, 2024-25 filled 3, and 2023-24 filled 17. The 2023-24 catalog is where most of the older-adult and short workshop courses appear. Earlier catalogs could add more of those. My rough estimate is a few dozen more of the 367 from 2022-23 and earlier, with low confidence because I have not seen those catalogs. If Sam wants to test it, one earlier catalog, such as 2019-20 or 2021-22, would show the yield before more are filed.

The NOCE archive decision in "Only Sam can decide" is therefore smaller now. It covers the 367 courses still stuck.

### Files added
- `evidence/noce_catalogs/noce_2025-2026.json`, `noce_2024-2025_final1.json` and `NOCE_2023-2024_Catalog.json`: the parsed catalogs.
- `evidence/noce_catalogs/txt/`: the `pdftotext` output, plain and with `-layout`.
- `evidence/noce_catalogs/parse_noce_pdf.py`, `raw_search.py`, `variant_check.py`, `apply_noce.py`, `recount.py` and `update_outputs.py`: the scripts.
- `evidence/blank_descriptions_2026-12-14/blank_descriptions_14547_before_noce.csv` and `summary_before_noce.json`, and `blank-descriptions-2026-12-14_before_noce.md`: copies from before this follow-up.
