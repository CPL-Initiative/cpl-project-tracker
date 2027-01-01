---
title: "551 courses move to another common subject at the next renumbering"
created: 2027-01-01
updated: 2027-01-01
tags: [plan, m-id, remint, subjects]
kb-status: internal
obsidian-folder: cpl-project-tracker/plans
related:
  - "[[coursecontrolnumber_remint]]"
  - "[[mid_lifecycle]]"
---

# 551 courses move at the next renumbering

Sam typed in session on January 1, 2027, 8:13 AM Pacific: *"Move all 551"*. Nothing has moved. Every new number below is a would-be number that nothing reserves: the apply plans again on its own day. `kb/_course_subject_moves.py` writes this page from the plan file `kb/reference/course_subject_moves_2027-01-01_plan.json`; the list is `kb/reference/course_subject_moves_2027-01-01.csv`.

## Where the courses go

| Route | Courses | What happens | One real course |
|---|---|---|---|
| recode | 288 | The common course takes the new subject's code: 265 common courses, 124 keep their number and the rest take the next free one. | American River College AT 343, Electric Vehicle Construction, Diagnosis and Repair: INDT M10MW to AUTO M11PW |
| join | 8 | The course joins one that already teaches it: 2 homes, no new number. | Reedley College IS 16, Word Processing: ITIS M1475 to BSOT M10QB |
| mint | 222 | The course leaves for a home of its own in the new subject: 173 homes, 66 of them an earlier card that stands again under the new code and 107 a new number. | Allan Hancock College AT 323, Power Trains: DIES M1027 to AUTO M11QB |
| stays | 33 | It carries a C-ID or a common course number, or the course pages show it on one (24); no record holds this control number (6); its control number names more than one course (2); the list names it twice, and it moves once (1). | Reedley College BA 12, Introduction to Hospitality: BUSI M1327 |

## Largest groups

| From | To | Courses | One real course |
|---|---|---|---|
| MANU | Drafting/CADD (DRAF) | 44 | De Anza College DMT 060A, SolidWorks (Introduction) |
| ELCT | Electricity (ELEC) | 43 | Merced College ELCT 55, Electrical Conduit Bending Theory and Techniques |
| AGAS | Animal Training and Management (ANTM) | 27 | Moorpark College ANCT M01A, Animal Care & Handling I |
| INDT | Construction Technology (CNST) | 20 | Cerritos College IWAP 40.15, IW - Post Tension l |
| HLTH | Health Care Ancillaries (HTEC) | 15 | San Joaquin Delta College H S 70, Nurse Assistant Training |
| HLTH | Diagnostic Medical Technology (SONO) | 15 | Orange Coast College NDT A110, Basic Electroencephalography |
| BUSI | Small Business Development (ENTR) | 14 | Reedley College BA 27, Collegiate Entrepreneurs Organization |
| ELCT | Computer Information Systems (ITIS) | 14 | Merced College ELCT 36, Networking Topologies and Cabling |
| INDT | Marine Diving Technology (MDTC) | 14 | Santa Barbara City College MDT 100, Skin and SCUBA Diving |
| NRSR | Licensed Vocational Nursing (VNRS) | 10 | Glendale Community College NS 102, VOC NURSING SEMINAR II |
| MANU | Construction Technology (CNST) | 9 | San Joaquin Delta College A-IND 78D, Surveying and Flood Control Systems |
| WWKF | Musical Instrument Repair (MIRE) | 9 | Palomar College CFT 128, STRINGED INSTRUMENTS LAB |

## What the common courses look like afterward

- **Left empty:** none. 57 keep one course, for example AGAS M1033.
- **Mostly leaving:** BUSI M1204 Operation of a Small Business, 4 of 5; ELCT M1018 A+ Operating Systems Technologies, 2 of 3; INDT M1149 IW - Structural Lead Hazard, 2 of 3; ITIS M1372 Introduction to Game Programming, 3 of 5; MANU M1036 Creo Parametric Surface Modeling, 15 of 16; MANU M1057 SolidWorks (Introduction), 10 of 11; WELD M1111 IW - Detailing/Reinforcing Iron, 2 of 3. The courses left behind were not on the list.
- **Approved in bulk on December 26 and 27:** 134 courses of the list, on 76 common courses. 9 of those common courses take a new code whole: AGAS M1018 Zoo Work Skills First Year Spring, AGAS M1021 Zoo Work Skills Second Year-Spring, HLTH M1227 Clinical Experience 4, INDT M1150 Reinforcing II/Post Tension, INDT M1152 IW - Structural Steel Ll, INDT M1153 IW - Post - Tension Lll, MANU M1014 Introduction to Computer Aided Design Using Siemens NX, WWKF M1012 Cabinetry Production/European, WWKF M1013 Cabinetry Production/Face Frame. Their bulk approval names the old subject, so the apply retires that row with its copy kept.
- **Already ruled to move whole:** ARCH M1009 Advanced AutoCAD, with 9 other courses (the ruling of 2026-12-26 moves the whole common course); EDTC M1002 Adobe Illustrator Overview, with 2 other courses (the ruling of 2026-12-22 moves the whole common course).
- **Credit on file:** 26 records travel with their common course (for example Advanced AutoCAD). 13 records name a course that leaves alone, so a person moves each one: Certified Nurse Assistant (CNA), Lemoore College HS 61; FIW Orientation, Cerritos College IWAP 40.07; Generic Credit by Exam: Saddleback College, Saddleback College HS 112; Iron Workers Apprenticeship — H45/B87, American River College IW 171; Iron Workers Apprenticeship: H01, American River College IW 110; Iron Workers Apprenticeship: H15, American River College IW 120; Iron Workers Apprenticeship: H40, American River College IW 170; Iron Workers Apprenticeship: H65/H70, American River College IW 140; Ironworker Apprenticeship: Mixed Base, Cerritos College IWAP 40.5; Nurse Assistant Training, Lemoore College HS 61; Rigging, American River College IW 120.

## How sure a join is

The matcher reads titles and catalog descriptions, never units or TOP codes. On 7224 courses already settled, with their own college taken off the card, it was right 3508 times, wrong 28 (0.79 percent of its answers) and gave no answer 3688 times. With the right card taken away altogether it still answered 155 times (2.15 percent); some of those are the same course on two cards. Most settled cards were joined by title in the first place, so the test favors titles.

16 courses go to a home of their own although a near course exists. `to_read` in the plan file holds both descriptions side by side. Example: Southwestern College AT 131, Automotive Heating, Cooling, and Air Conditioning, beside Automotive Heating and Air Conditioning (Contra Costa College).

## The dry run

The course pages were built before and after on a copy. All 518 courses are on the pages and 518 reach their planned home. 0 other courses changed common course; 11 ride along on a common course already ruled to move whole. 1 second listing of a listed course follows it: SOCI 10 to GERO M10AT. No common course is left without a course or listed twice. The copy did not rebuild SkyView, the flags or the side by side.

## Steps, each with its undo

1. **Read the live saves** (`--select`), file the standing rulings (the playbook's *File the live rulings first*), then run `--plan --live` and `--dry-run` again. Undo: none needed, nothing live changes.
2. **Plan the apply** with `kb/_course_subject_moves_apply.py --fresh-read`: it writes the map, the live SQL with its undo, and the order of the land in `kb/course_subject_moves_out/2027-01-01/report.md`. Undo: delete the branch.
3. **Re-key the five identity files in one commit** with the map registered in `kb/alias_chain.py`, then `kb/_post_apply_chain.py`, the flag builders and the SkyView rebuild (`--apply`). Undo: `--undo`, from `rollback.json` alone.
4. **Write the live rows**, then re-key them: the migration first, since it names the numbers of before the re-key, then `supabase-rekey.yml`. Undo: the undo map first, then the migration's rollback.
5. **Run the daily build, then** the C-ID pattern folds refresh, and one live SELECT on the receipt. Undo: the next daily build after steps 3 and 4 are undone.

## Travel Services (TRVL to TOUR) in the same run

It fits. A keep-number re-code is the same step, and no course on this list goes to or from Travel Services. Two things come first: the subject table's code changes from TRVL to TOUR in the same commit, and the 12 common courses take back the TOUR numbers they held until November 28, 2026, which the allocator otherwise reads as used. A 13th, TRVL M9115, came later and is outside the approved 12. Nothing was changed for it here.

## What a person settles

- The 16 near courses in `to_read`.
- The 13 credit records above.
- Topics with no single home yet, on this list: artificial intelligence (7, for example Santa Ana College BA 160, Microsoft Designer – AI Design). They move as listed.
- The courses with no record of their own, for example Allan Hancock College ET 189, ET 189.
