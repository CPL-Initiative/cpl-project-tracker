# Calbright College: 2026-27 Academic Catalog handed over, staged for loading

Prepared by the Programs bot, Dec 10, 2026 (PT). Read-only toward the repo: /workspace/programs/tracker-main was fetched and reset to origin/main at 1e9b4d78e (Dec 10, 2026, 5:33 PM PT). Nothing was pushed, opened as a PR or posted.

Source: Calbright College Academic Catalog 2026-2027, effective July 1, 2026, 102 pages, handed over as a file and saved at /workspace/programs/calbright_catalog_20261210/calbright_catalog_2026-27.pdf (sha256 2667bbe54b42479edc282bc64af057c13f777579929a7a779f50ed2780962d5f; text catalog.txt sha256 f91aae6a58aab7f36c1d65735482ba078872ca1d63d19d8e4a6f3c0baeef859d). The same bytes are served publicly at https://www.calbright.edu/wp-content/uploads/2026/09/Final-Calbright-College-Academic-Catalog-2026-2027-September-18-2026.docx.pdf (one plain request, Dec 10; robots.txt allows it). **This is the catalog the Oct 17 capture already read** (same address, same 16,316,124 bytes, 102 pages). That capture read only the "Calbright Program Options" table on PDF pages 15-17, which lists courses but prints no hours and no outcomes. The program pages (PDF pages 20-51, printed 19-50) hold the hours, course descriptions and program outcomes.

Page numbers below are PDF pages; the printed page number is one less.

## Counts

| Measure | Count |
|---|---|
| Programs in the catalog ("Programs Offered") | 11, plus Career Readiness (continuing-education micro-credentials) |
| Catalog programs matched to an **Active** COCI program | 10 |
| Catalog programs matched to a COCI program with status **Approved** | 1 (Offensive Cybersecurity, 44851) |
| Catalog entries with no COCI program | 1 (Career Readiness) |
| Active COCI programs at Calbright (COCI export 2026-06-17; live census 2026-12-10 agrees on 12) | 12 |
| Active COCI programs not in the catalog | 2 |
| Program outcomes printed for the 11 programs | 50 |
| Course-level outcomes or objectives printed | 0 |

Check: 10 + 2 = 12 Active. Catalog side: 10 + 1 = 11 programs, plus Career Readiness.

## 1. Programs

| PDF page | Catalog program | Clock hours | COCI | Status | COCI title |
|---|---|---|---|---|---|
| 20 | Community Health Worker (CHW) Program | 600 | 44618 | Active | Community Health Worker |
| 23 | Medical Coding Program | 280 | 38571 | Active | Medical Coding |
| 26 | Information Technology Support Program | 300 | 38573 | Active | Information Technology Support |
| 28 | Network Technology Program | 280 | 41516 | Active | Network Technology |
| 31 | Defensive Cybersecurity Program | 320 | 38572 | Active | Defensive Cybersecurity |
| 34 | Offensive Cybersecurity Program | 320 | 44851 | Approved | Offensive Cybersecurity |
| 37 | CRM Platform Administration Program | 220 | 46233 | Active | CRM Platform Administration |
| 39 | Data Analysis Program | 160 | 42338 | Active | Data Analysis |
| 41 | Human Resources Learning and Development Program | 200 | 43529 | Active | Human Resources: Learning and Development |
| 44 | Human Resources Talent Acquisition Program | 180 | 43528 | Active | Human Resources: Talent Acquisition |
| 47 | Project Management Program | 260 | 43231 | Active | Project Management |
| 50 | Career Readiness | none printed | none | | |

All matches are title variants: the catalog adds "Program" (and "(CHW)"), and the two HR titles use a space where COCI uses a colon. Every catalog program is noncredit and ends in a Certificate of Competency, which maps to COCI "Noncredit program".

**Active COCI programs not in the catalog (2).** Per Sam's ruling these are not gaps. Each is flagged as a possible COCI-only program, for optional COCI cleanup by the college. Neither has a committed record. Both are already flagged not_in_current_catalog_verify in kb/status/commons_data_programs/calbright_credit.json.
- 41215 Transition to Technology: IT Help Desk Technician (Noncredit program): active on the Chancellor's Office curriculum inventory but not in the current college catalog (possible COCI-only program; not a gap). Its state course list is IT 530 and IT 531 (IT Essentials).
- 42862 Licensed Vocational Nursing (LVN) Program (Noncredit program): active on the Chancellor's Office curriculum inventory but not in the current college catalog (possible COCI-only program; not a gap). Its state course list is LVN 501-504.

The catalog text has no mention of LVN, nursing, IT Essentials, ITF 500, Medical Billing, Junior Developer, animation, nonprofit or generative AI.

**Approved COCI programs not in the catalog (7, outside the Active count):** 43232 Junior Developer, 43233 User Experience/User Interface, 44230 3D Animation and Game Design, 44719 Medical Billing, 46480 Information Technology Support Program (credit Certificate of Achievement), 46534 Nonprofit Management and Leadership, 46535 Generative AI for Career Productivity. Also not in the catalog: 46009 (Draft) and three Inactive rows.

## 2. Program requirements

For each program the catalog prints the program's clock hours, then a "Core Courses" table with each course's code, title, clock hours and description. In all 11 programs the course hours add up to the program total.

Against the committed records in kb/program_requirements_college/calbright_credit/records/:

| COCI | Program | Committed record courses | Catalog courses (clock hours) | What is new or different |
|---|---|---|---|---|
| 44618 | Community Health Worker | CHW501-506, no hours, measure "units" | CHW 501-506 (100 each), 600 total | same courses; hours new; measure should be hours |
| 38571 | Medical Coding | HC510, MC500, no hours, measure "units" | HC 510 (80), MC 500 (200), 280 total | same courses; hours new; measure should be hours |
| 38573 | Information Technology Support | IT501, IT502, no hours | IT 501 (150), IT 502 (150), 300 total | same courses; hours new. The state course list also lists ITF 500 (Technology+), which the catalog does not print anywhere |
| 41516 | Network Technology | IT532, IT533, no hours | IT 532 (140), IT 533 (140), 280 total | same courses; hours new |
| 38572 | Defensive Cybersecurity | IT510, IT511, no hours | IT 510 (160), IT 511 (160), 320 total | same courses; hours new |
| 44851 | Offensive Cybersecurity (Approved) | IT510, IT512, no hours | IT 510 (160), IT 512 (160), 320 total | same courses; hours new |
| 46233 | CRM Platform Administration | BUS530, BUS531, no hours | BUS 530 (100), BUS 531 (120), 220 total | same courses; hours new |
| 42338 | Data Analysis | **no record** (harvest: no_closed_list, reason courses_all_retired) | BUS 500 (60), BUS 501 (100), 160 total | whole record new |
| 43529 | HR Learning and Development | BUS515, BUS516, no hours | BUS 515 (100), BUS 516 (100), 200 total | same courses; hours new |
| 43528 | HR Talent Acquisition | BUS510, BUS511, no hours | BUS 510 (100), BUS 511 (80), 180 total | same courses; hours new |
| 43231 | Project Management | BUS520-522, no hours | BUS 520 (80), BUS 521 (100), BUS 522 (80), 260 total | same courses; hours new |

- Every committed course list matches the catalog. The new content is the clock hours: no committed Calbright record has any hours, and two records (44618, 38571) carry measure "units" although the programs are clock-hour noncredit.
- Network Technology, Defensive Cybersecurity and Offensive Cybersecurity print entry requirements (a prior program, a certification, or a year of related work). These are kept in the staged block as printed.
- 44719 Medical Billing (Approved) has a committed record that places no courses; the catalog has no Medical Billing program.
- 46480 (Approved credit certificate) has a record that copies the Information Technology Support courses. The catalog's IT Support program is noncredit, so it belongs to 38573.
- Live coverage: Calbright program records are 9 of 12 Active (kb/status/commons_data.json, catalog_coverage). Loading the Data Analysis record would make it 10 of 12.

## 3. Program outcomes

Every one of the 11 programs prints "Program-Level Student Learning Outcomes". Live coverage is **0 of 12** Active programs (catalog_coverage plos; live read Dec 10, 3:51 PM PT), and no committed Calbright record has outcomes.

| COCI | Program | Outcomes | PDF pages |
|---|---|---|---|
| 44618 | Community Health Worker | 5 | 21 |
| 38571 | Medical Coding | 6 | 23-24 |
| 38573 | Information Technology Support | 5 | 26-27 |
| 41516 | Network Technology | 4 | 29 |
| 38572 | Defensive Cybersecurity | 5 | 32 |
| 44851 | Offensive Cybersecurity (Approved) | 5 | 35 |
| 46233 | CRM Platform Administration | 3 | 38 |
| 42338 | Data Analysis | 4 | 39 |
| 43529 | HR Learning and Development | 5 | 41-42 |
| 43528 | HR Talent Acquisition | 4 | 45 |
| 43231 | Project Management | 4 | 47-48 |

- **10 Active programs gain outcomes: 0 → 10 of 12.** Nine go onto existing records; Data Analysis needs a new record.
- Offensive Cybersecurity (Approved) also gains 5 outcomes, outside the Active count.
- The 2 Active programs still without outcomes are the 2 not in the catalog (41215, 42862).
- Career Readiness prints 2 "Learning Outcomes" (p. 51). It is not a COCI program, so they are staged separately.

## 4. Course SLOs and objectives

**The catalog prints no course-level outcomes, objectives or competency lists.** Each course has a prose description only. The outcome headings in the catalog are the college-wide Institutional Learning Outcomes (PDF p. 12), the "Program-Level Student Learning Outcomes" of each program, and Career Readiness "Learning Outcomes". A text search for outcome, objective, competency and "students will be able" finds nothing at course level.

The 11 programs print 26 distinct courses (IT 510 appears in both cybersecurity programs). **0 of Calbright's 30 Active-program courses would gain SLOs from this catalog.** The course descriptions and clock hours are in course_rows.csv in case they help elsewhere, but they are not SLOs. Calbright's outline hunt row (hunt-courses-elumen-guest-calbright, recheck Dec 9, now past) still stands for course SLOs.

## 5. Spot checks (PDF page images read against the parsed rows)

1. **Community Health Worker, PDF p. 21 (printed 20).** All 5 outcomes match the page, including the em dashes in "competencies—including client services and health system navigation—". CHW 501, 502 and 503 each show 100 clock hours, as parsed.
2. **Medical Coding, PDF p. 24 (printed 23).** Outcomes 2-6 match the page, with the ® marks kept. HC 510 (80 clock hours) and MC 500 (200 clock hours) match; 80 + 200 = the 280 printed on p. 23.
3. **Data Analysis, PDF p. 40 (printed 39).** BUS 500 Introduction to Structured Data (60 clock hours) and BUS 501 Application of Structured Data (100 clock hours) match; 60 + 100 = the 160 printed on p. 39.

Parser checks: 12 headings found (11 programs plus Career Readiness), matching the table of contents. 50 program outcomes plus 2 Career Readiness outcomes. 27 course rows, 26 distinct codes.

## Staged files

- staged_records/<cn>.json: 10 copies of committed records in the repo format, with the catalog values filled in (program outcomes, clock hours on each course, program total, measure "hours"). Each carries a staged_catalog_handover block with the committed values, the catalog values, the comparison, the state course list and the provenance.
- staged_new_records/42338.json: Data Analysis, a new record built from the catalog in record shape 6, with outcomes and hours. Not machine-scored.
- staged_no_catalog_entry/: 44719 and 46480, committed records for programs the catalog does not list, unchanged, with a flag.
- unmatched_catalog_programs/career_readiness.json: Career Readiness and its 2 outcomes.
- staged_hand_filed_catalog_calbright_credit.json: a hand-filed catalog stamp in the kb/hand_filed_catalogs format (catalog year, sha256, bytes, pages), with no person named.
- manifest.csv (one row per catalog entry), plo_rows.csv (52 outcome rows), course_rows.csv (27 course rows), coci_not_in_catalog.json, counts.json, parsed.json, parse_catalog.py, stage.py, spotcheck/.

Provenance on every staged file: road handover, catalog year 2026-2027, file sha256, flag source_handover_calbright_catalog_2026_27, confidence 90 (the Delta hand-over bar). No person is named.

## For Sky to confirm

1. **Information Technology Support pairing:** the catalog's "Information Technology Support Program" is noncredit, so it pairs with Active noncredit 38573, not with 46480, which has the same title but is an Approved credit Certificate of Achievement.
2. **Data Analysis (42338):** the harvest marks it no_closed_list because its courses are "all retired", but the state course file lists BUS 500 and BUS 501 with status Revision, and the 2026-27 catalog prints both. Can the staged record load?
3. **ITF 500:** the state course list for 38573 (and 46480) includes ITF 500, which the catalog does not print. The records already note it as missing from the text.
4. **Load scope:** the staged copies change outcomes, hours and measure together. The existing outcomes delta sets only outcomes, so Sky decides whether hours and measure are loaded too.
5. Possible COCI-only, optional cleanup by the college: 41215 and 42862.
