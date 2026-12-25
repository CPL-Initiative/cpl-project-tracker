---
title: "Session 878 handoff (short notes by Sky 877, still working)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 878 handoff (short notes from Sky 877, 2026-12-25 UTC)

Sky 877 is still working. These are the short notes Rule 9a asks for; the closing checkpoint replaces them.

## Sam's words this session
- *"let's keep rolling with our queue"*, with COBIx's request to add the friction step to `/checkpoint`. He approved the weekly friction loop on
  December 24. He has not yet answered on courses 115 to 119.

## Done
- **#5427:** `/checkpoint` ends with the friction step (up to 2 issues, or none), and Rule 9 points to it. Merged 01:50Z.
- **#5426:** the nightly student counts are on. Read back live: AP Psychology 3,173 students (was 356), 11 colleges; no count under 10 shows.
- **#5425** (staff emails stay), **#5420** (lists page) and **#5410** (project cards' old notes) merged.

## Open
- **#5424, the three general exhibit names: merged 02:09Z and live.** All six rows read back (San Diego City, San Diego Mesa, Saddleback, each
  *Generic Credit by Exam: <College>*). After the nightly fold: the names in `kb/unified_titles.json`, then the hold list for the student counts.
- **#5421, Sky 876's handoff: merged 02:15Z.** Its lanes are on `main`, so Rule 9's count restarts from `docs/session_877_handoff.md`.
- **#5431, the ten course claims: merged 02:28Z Dec 25.** Read the eleven courses back after the daily build (item 4 below).
- **#5432, one note each for the side menu and the partner exchange (draft):** mark it ready once its tests finish, then it merges itself.
- **#5433, the My CPL Stories tab shows only to the MAP team (draft, a migration, so COBIx reviews it):** once `test` is green on `3cdd547b`, mark
  it ready and post *Ready for COBIx review on <head SHA>*. Its merge applies one new `cobi_nav` row. Read the row back
  (`kind='tab' and key='cpl-stories'`, audience `signed_in`), then change Next 1 of `docs/reference/lanes/admin-tab-side-menu.md`.
- **This file is #5430 (draft).** Merge `main` in, then `python3 kb/_build_docs_index.py`, before it is marked ready.
- **To read back:** #5423 (CCC000520534 and CCC000585241 with no C-ID after the nightly load), #5422 (one real save in
  `nc_cip_category_decisions`), #5410 (cards 4.1 to 4.5 after the daily build), #5420 (the PLO shares once `priority_items.json` rebuilds).

## Misfiled courses 115 to 130: proposed homes, each read against the colleges' own descriptions
Asked of Sam: 115 to 119. The rest wait their turn, five at a time. Answers go in `kb/reference/misfile_rulings.json` with a `cpl_memory` row.

| Item | Course | Home | Also listed under | Why, and COBIx's read where it differs |
|---|---|---|---|---|
| 115 | ITIS M1272 Introduction to Programmable Logic Controllers | Electronics | Electromechanical Technology | Industrial controls at four colleges. Fullerton TECH 135 F is for stage and theme park equipment; look before the re-mint. |
| 116 | MUSC M1360 History of Hip Hop | stays Commercial Music | Music | Both descriptions cover the music industry. COBIx: Music. |
| 117 | ANTH M1002 African American Culture and Experience | stays Anthropology | African American Studies, Ethnic Studies | One Oxnard course under two codes, taught from "an anthropological perspective"; Sam set item 39 this way. COBIx: African American Studies. |
| 118 | BIOL M1234 Medical Terminology 2 | Health Care Ancillaries | Health Information Technology | Sam put items 27 and 30, both medical terminology, there. |
| 119 | CNSM M1027 Industrial Electronics I for Apprentices | Industrial Maintenance | Electromechanical Technology | One LA Trade-Tech course for operating engineers, listed twice with one description. Item 43 went there. COBIx: Electronics. |
| 120 | INTD M1034 Introduction to Textiles | stays Interior Design | Fashion and Related Technologies | Two of three are interior design courses; all three cover clothing and home. |
| 121 | PUBS M1027 Spanish Translation of Specialty Areas | Court Interpreting | Foreign Languages | As item 111. TIS 105 and 106 are two courses. COBIx: Foreign Languages. |
| 122 | PUBS M1037 Spanish Reading and Writing for Interpreters | Court Interpreting | Foreign Languages | LCI 214C is Spanish and 214D English: two courses. COBIx: Foreign Languages. |
| 123 | SLNA M1087 Academic Reading 1 (Ohlone) | split: Reading (DEAF 189A, keeps the number) and English (DEAF 188A, writing) | Deaf and Hearing Impaired: DSPS, both | A reading course and a writing course in one card. COBIx: Reading. |
| 124 | SLNA M1092 Academic Reading 2 (Ohlone) | split the same way: DEAF 189B and 188B | the same | As 123. |
| 125 | COUN M9001 Addiction and Substance Abuse 1 | Health and Safety: Noncredit | Counseling, Addiction Paraprofessional Training | Noncredit life skills; students "evaluate one's personal situation". COBIx: Addiction Paraprofessional Training. |
| 126 | COUN M9002 Addiction and Substance Abuse 2 | split: Health and Safety: Noncredit (Canyons, Compton) and Older Adults: Noncredit (Saddleback EHSR 500) | Counseling | Saddleback's is "designed for the older adult". |
| 127 | ETHS M1238 Introduction to Sustainability | Ecology | Environmental Technologies, Geography | De Anza writes Environmental Studies as E S. The handbook (20th edition) sets Ecology at a master's "in ecology or environmental studies". COBIx: a split. |
| 128 | PUBS M1034 Interpreting for Pediatric Genetic Disorders | Court Interpreting | Health Care Ancillaries | LCI 212A is prenatal and 212B pediatric: two courses. COBIx: Health Care Ancillaries. |
| 129 | BUSI M1276 Medical Interpretation and Translation | Court Interpreting | Foreign Languages, Health Care Ancillaries | Interpreter certification at Santa Ana. COBIx: Foreign Languages. |
| 130 | BUSI M9036 Antique Furniture 1 | Furniture Making | Business | Title only; no description on file or on the web. Sam put item 50, a furniture course, there. |

## Next
1. The two open pull requests above.
2. Sam's answers on 115 to 119, then 120 to 124.
3. **Memory sweep:** `admin-tab-side-menu` and `ctdl-partner-exchange` are one note each (#5432). Take the next workstreams from
   [`roadmap.md`](reference/roadmap.md): any lane file without the line *This is the one note for this workstream*. **Phase 3 stays held until
   Sam signs off.**
4. **The ten C-ID claims are held** in #5431. `kb/reference/cid_claim_holds.json` has
   each home and why; five hold an ASCCC approval under another C-ID, which is the home. It also gives West Los Angeles' ADDICST 1 its renamed home
   (ADDS M1010; it had left the member export), and the apply script now counts approvals, so Mt. San Antonio keeps AJ 110. **After the merge and
   a daily build, read back** all eleven courses in `unified_courses_members.js`. Reedley's JOURN 19V was already in WEXP M1001: look for a double
   row there. Then change Next 2 of `docs/reference/lanes/local-course-cr-alignment.md` (after #5421).
   **The second batch, read and ready to write** (branch from `main`; same file, same apply script). `kb/cid_articulation_joins.json` marks 76 rows
   `coci_conflict`: 62 courses, 5 of them held in #5431. The memory row `f-72-courses-sit-under-claim-not-approval-s877-2026-12-25` says 72 courses;
   correct it. Of the other 57, **34 are in the wrong place** by title and description, and the ASCCC approval is the home:
   MiraCosta HORT 116 (AG-PS 106 106 L) · LA Pierce PLNT SC 800 (AG-EH 108 108 L; it sits in no common course today) and PLNT SC 711 (AG-PS 106 106 L) ·
   Allan Hancock AG 161 (AG-PS 104 104) and AG 125, San Francisco O H 63, LA Southwest PLNT SC 103 (AG-PS 128 128 L) · Napa Valley ANTH 120 (ANTH 110),
   MUSI 221 (MUS 140) · Santa Rosa ART 2.3 (ARTH 150) · Moreno Valley ART 24 (ARTS 101) · Fresno City CHEM 1A (CHEM 110) · Merritt CHEM 030A
   (CHEM 101), ENGL 010B (ENGL 200) · San Joaquin Delta CHEM 3A (CHEM 101), SPAN 4 (SPAN 210) · Orange Coast CMST A120 (COMM 170) · Canyons CMPSCI
   122 (COMP 142) · San Francisco ENGL C1001 (ENGL 105) · Bakersfield ENGL B5B (ENGL 165), ERSC B10L (GEOL 120 L), PBHS B20 (PH 101) · Glendale GEOG
   101 (GEOG 110) · West LA GEOLOGY 6 (GEOL 100 L) · Santa Barbara ERTH 112L (GEOL 110 L) · Porterville MATH P208 (MATH 250) · Cerritos MATH 250
   (MATH 910 S) · Taft MATH 2130 (MATH 230) · Moorpark MUS M02D (MUS 150) · Rio Hondo MUS 103 (MUS 120) · Long Beach PH 24 (PH 103) · Grossmont
   PHYC 131 (PHYS 110), POSC 150 (POLS 120) · Feather River POL 150 (POLS 150).
   **Leave 23:** 7 statistics courses (SOCI 125 and MATH 110 are near twins), Pasadena ENGL 001B and 001BH, San Francisco ENGL 1B and Sierra IT 15 (both
   C-IDs approved), 7 under PH 100 to 103 (PHS 100 to 103 are the archived numbers of the same courses), and 5 whose claim is the two-course
   sequence (Fresno BIOL 11A and 11B, Redwoods BIOL 3, Cerro Coso CHEM C221, Siskiyous PHYS 1105).
   **Also found, one course shown as two cards:** AG-PS 128 L (7) is AG-PS 128 128 L (49) and AG-PS 104 (2) is AG-PS 104 104 (17), the state list's
   spelling · nine cards whose key is two C-IDs in one cell (*MATH 210, MATH 900 S*; 30 courses) · PHS 100 to 103 (63 courses) beside PH 100 to 103.
   **And ten *Creative Writing II* courses sit under ENGL 100:** Merritt's claim is wrong, and the nine others (ENGL M1189) followed it. Find how one
   claim carries a whole M-ID group, and check for others like it.
   **A privacy check refuses any command that names `excel_to_dashboard.py`** (an email address beside a web client name). It is respected. A
   candidate for the friction step.
5. The rest of `docs/session_877_handoff.md`, from *Then, from the lanes' NEXT lines*.
