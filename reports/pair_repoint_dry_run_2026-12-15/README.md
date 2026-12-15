# Pair re-point dry run, 2026-12-15

Nothing is applied. Built on `main` at commit `9af797f1d5`, with the pair list rebuilt on today's records (`python3 kb/exhibit_blocker_rules.py`), then `kb/_cred_rename_apply.py --pairs ... --dry-run`.

## Plan digest

- **`e0149e7c75046f47`**: the 144 rows below marked *apply*. The two rows whose new canonical name would credit no course are left out (Sam, 2026-12-15). `main` prints this digest once the hold in the linked pull request merges.
- `015194f7b30a4310`: all 146 rows, the two included. `main` prints this one today.

## Counts

| | With the two left out | With the two included |
|---|---|---|
| Rows that apply | 144 | 146 |
| Rows held | 9 | 7 |
| Local-title links that change | 142 | 144 |
| Canonical names created | 66 | 68 |
| Listings re-issued | 84 | 84 |

## The two rows left out: the new canonical name credits no course

Neither exhibit has a credited course in `kb/coci_articulations.json`, so the new name would have no course to read a common subject from.

| MAP exhibit id | Local title | From canonical | To canonical (not created) |
|---|---|---|---|
| `MAPICN-BE((-1-002` | Basic Electronics (DC) (3-hours) | Basic DC Electronics | Basic DC Electronics (Industry Certification) |
| `MAPOO-S(1C-1-001` | Self-Defense (KIN 121 C) | Self Defense | Self Defense (Other) |

## The 146 rows (144 apply, 2 left out)

Action *repoint* moves the pair to another canonical name; *confirm* keeps it where it sits and marks it reviewed. No local title is edited and no canonical name is renamed.

| # | MAP exhibit id | Local title | From canonical | To canonical | Action | Batch | In this plan |
|---|---|---|---|---|---|---|---|
| 1 | `MAPSAS-AP(21-1-001` | AP Exam 2-D Art and Design (Score 3-5) | AP 2D Art and Design | AP 2D Art and Design | confirm | left_keep | apply |
| 2 | `MAPSAS-A3AA-1-001` | AP Exam 3-D Art and Design (Score 3-5) | AP 3-D Art and Design | AP 3-D Art and Design | confirm | left_keep | apply |
| 3 | `MAPSAS-AAH3-1-001` | AP Exam Art History (Score 3-5) | AP Art History | AP Art History | confirm | left_keep | apply |
| 4 | `MAPSAS-AEAH1-1-001` | AP Exam Art History (Score 3-5) | AP Art History | AP Art History | confirm | left_keep | apply |
| 5 | `MAPSAH-AEB-1-001` | AP Exam Biology (Score 3-5) | AP Biology | AP Biology | confirm | left_keep | apply |
| 6 | `MAPSAS-AB6-1-001` | AP Exam Biology (Score 3-5) | AP Biology | AP Biology | confirm | left_keep | apply |
| 7 | `MAPSAS-ACB2-1-001` | AP Exam Calculus BC (Score 3-5) | AP Calculus BC | AP Calculus BC | confirm | left_keep | apply |
| 8 | `MAPSAS-AC4-1-001` | AP Exam Chemistry (Score 3-5) | AP Chemistry | AP Chemistry | confirm | left_keep | apply |
| 9 | `MAPSAS-ACGA2-1-001` | AP Exam Comparative Government and Politics (Score 3-5) | AP Comparative Government and Politics | AP Comparative Government and Politics | confirm | left_keep | apply |
| 10 | `MAPSAS-AD-1-001` | AP Exam Drawing (Score 3-5) | AP Drawing | AP Drawing | confirm | left_keep | apply |
| 11 | `MAPSAS-AP(E-1-001` | AP Exam English Language and Composition (Score 3-5) | AP English Language and Composition | AP English Language and Composition | confirm | left_keep | apply |
| 12 | `MAPSAS-AELA6-1-001` | AP Exam English Literature and Composition (Score 3-5) | AP English Literature and Composition | AP English Literature and Composition | confirm | left_keep | apply |
| 13 | `MAPSAS-AES3-1-001` | AP Exam Environmental Science (Score 3-5) | AP Environmental Science | AP Environmental Science | confirm | left_keep | apply |
| 14 | `MAPSAS-AP(E1-1-001` | AP Exam European History (Score 3-5) | AP European History | AP European History | confirm | left_keep | apply |
| 15 | `MAPSAS-AM5-1-001` | AP Exam Macroeconomics (Score 3-5) | AP Macroeconomics | AP Macroeconomics | confirm | left_keep | apply |
| 16 | `MAPSAS-AP(M-1-001` | AP Exam Microeconomics (Score 3-5) | AP Microeconomics | AP Microeconomics | confirm | left_keep | apply |
| 17 | `MAPSAS-AEP11-1-001` | AP Exam Physics 1: Algebra-Based (Score of 3) | AP Physics 1: Algebra-Based | AP Physics 1: Algebra-Based | confirm | left_keep | apply |
| 18 | `MAPSAS-AEP22-1-001` | AP Exam Physics 2: Algebra-Based Score of 4 or 5 | AP Physics 2: Algebra-Based | AP Physics 2: Algebra-Based | confirm | left_keep | apply |
| 19 | `MAPSAS-AEPC-1-001` | AP Exam Physics C: Electricity and Magnetism Score of 3 | AP Physics C: Electricity and Magnetism | AP Physics C: Electricity and Magnetism | confirm | left_keep | apply |
| 20 | `MAPSAS-AEPC2-1-001` | AP Exam Physics C: Mechanics Score of 3 | AP Physics C: Mechanics | AP Physics C: Mechanics | confirm | left_keep | apply |
| 21 | `MAPSAS-AEPC3-1-001` | AP Exam Physics C: Mechanics Score of 4 or 5 | AP Physics C: Mechanics | AP Physics C: Mechanics | confirm | left_keep | apply |
| 22 | `MAPSAS-AESL1-1-001` | AP Exam Spanish Language and Culture Score of 3 | AP Spanish Language and Culture | AP Spanish Language and Culture | confirm | left_keep | apply |
| 23 | `MAPSAS-AESL2-1-001` | AP Exam Spanish Language and Culture Score of 4 or 5 | AP Spanish Language and Culture | AP Spanish Language and Culture | confirm | left_keep | apply |
| 24 | `MAPSAS-AP(U1-1-001` | AP Exam United States Government and Politics | AP United States Government and Politics | AP United States Government and Politics | confirm | left_keep | apply |
| 25 | `MAPSAS-AP(U-1-001` | AP Exam United States History | AP United States History | AP United States History | confirm | left_keep | apply |
| 26 | `MAPSAS-AEWH3-1-001` | AP Exam World History: Modern (Fall 2025 and after) | AP World History: Modern | AP World History: Modern | confirm | left_keep | apply |
| 27 | `MAPSAS-AP(W-1-001` | AP Exam World History: Modern (prior to Fall 2025) | AP World History: Modern | AP World History: Modern | confirm | left_keep | apply |
| 28 | `MAPSAS-CEFA-1-001` | CLEP Exam Financial Accounting | CLEP Financial Accounting | CLEP Financial Accounting | confirm | left_keep | apply |
| 29 | `MAPSAS-CEIS3-1-001` | CLEP Exam Information Systems and Computer Apps (Score of 50 or higher) | CLEP Information Systems | CLEP Information Systems | confirm | left_keep | apply |
| 30 | `MAPSAS-CEIT-1-001` | CLEP Exam Introduction to Educational Psychology (Score of 50 or higher) | CLEP Introduction to Educational Psychology | CLEP Introduction to Educational Psychology | confirm | left_keep | apply |
| 31 | `MAPSAS-CEPO5-1-001` | CLEP Exam Principles of Management (Score of 50 or higher) | CLEP Principles of Management | CLEP Principles of Management | confirm | left_keep | apply |
| 32 | `MAPSAS-CEPO6-1-001` | CLEP Exam Principles of Marketing (Score of 50 or higher) | CLEP Principles of Marketing | CLEP Principles of Marketing | confirm | left_keep | apply |
| 33 | `MAPICA-ACDF-1-001` | Apprenticeship Carpentry, Drywall Finisher, AS | Carpenters Apprenticeship — Drywall Finisher | Carpenters Apprenticeship — Drywall Finisher | confirm | left_keep | apply |
| 34 | `MAPICA-ACDA-1-001` | Apprenticeship Carpentry, Drywall/Lather, AS | Carpenters Apprenticeship — Drywall and Lather | Carpenters Apprenticeship — Drywall and Lather | confirm | left_keep | apply |
| 35 | `MAPICI-ACDC-1-001` | Apprenticeship Carpentry, Drywall/Lather, CA | Carpenters Apprenticeship — Drywall and Lather | Carpenters Apprenticeship — Drywall and Lather | confirm | left_keep | apply |
| 36 | `MAPICA-ACAI-1-001` | Apprenticeship Carpentry, Acoustical Installer, AS | Carpenters Apprenticeship: Acoustical Installer | Carpenters Apprenticeship: Acoustical Installer | confirm | left_keep | apply |
| 37 | `MAPICA-ACAI1-1-001` | Apprenticeship Carpentry, Acoustical Installer, CA | Carpenters Apprenticeship: Acoustical Installer | Carpenters Apprenticeship: Acoustical Installer | confirm | left_keep | apply |
| 38 | `MAPICA-ACMA-1-001` | Apprenticeship Carpentry, Millwrighting, AS | Carpenters Apprenticeship: Millwright | Carpenters Apprenticeship: Millwright | confirm | left_keep | apply |
| 39 | `MAPICA-ACMC-1-001` | Apprenticeship Carpentry, Millwrighting, CA | Carpenters Apprenticeship: Millwright | Carpenters Apprenticeship: Millwright | confirm | left_keep | apply |
| 40 | `MAPPRA-CBPJ1-1-001` | Credit by Portfolio JAMS 23 Digital Storytelling | Digital Storytelling | Digital Storytelling | confirm | left_keep | apply |
| 41 | `MAPCXS-CBEE4-1-001` | Credit by Exam ESL 130A Beginning Grammar for Reading and Writing | ESL Grammar for Reading and Writing Beginning | ESL Grammar for Reading and Writing Beginning | confirm | left_keep | apply |
| 42 | `MAPCXS-CBEE-1-001` | Credit by Exam ESL 120A Intermediate Grammar for Reading and Writing | ESL Grammar for Reading and Writing Intermediate | ESL Grammar for Reading and Writing Intermediate | confirm | left_keep | apply |
| 43 | `MAPCXS-CBEE6-1-001` | Credit by Exam ESL 131A Beginning Reading and Writing | ESL Reading and Writing Beginning | ESL Reading and Writing Beginning | confirm | left_keep | apply |
| 44 | `MAPCXS-CBEE2-1-001` | Credit by Exam ESL 121A Intermediate Reading and Writing | ESL Reading and Writing Intermediate | ESL Reading and Writing Intermediate | confirm | left_keep | apply |
| 45 | `MAPCXH-RCHS-1-001` | RANCHO CUCUMONGA HIGH SCHOOL- Engineering Design II | Engineering Design 2 | Engineering Design 2 | confirm | left_keep | apply |
| 46 | `MAPSAS-IEC(-1-001` | IB Exam Chemistry (Score 5-7) | IB Chemistry HL | IB Chemistry HL | confirm | left_keep | apply |
| 47 | `MAPSAS-IEPH3-1-001` | IB Exam Psychology HL (Score 5-7) | IB Psychology HL | IB Psychology HL | confirm | left_keep | apply |
| 48 | `MAPCXS-G0-I1-1-001` | GEOG 037 - Introduction to Global Positioning Systems | Introduction to Global Positioning Systems (GPS) | Introduction to Global Positioning Systems (GPS) | confirm | left_keep | apply |
| 49 | `MAPCXS-G0-I3-1-001` | GIS 037 - Introduction to Global Positioning Systems | Introduction to Global Positioning Systems (GPS) | Introduction to Global Positioning Systems (GPS) | confirm | left_keep | apply |
| 50 | `MAPCXS-HSA--1-001` | HIGH SCHOOL ARTICULATION - CHAMPS HIGH SCHOOL: DANCETQ 141 Modern Dance techniques | Modern Dance Techniques | Modern Dance Techniques | confirm | left_keep | apply |
| 51 | `MAPPRA-CBPM-1-001` | Credit by Portfolio MUS 19 Music Composition | Music Composition | Music Composition | confirm | left_keep | apply |
| 52 | `MAPCXS-CBEM2-1-001` | Credit by Exam MUS 10A Music Theory and Musicianship 3 | Music Theory and Musicianship 3 | Music Theory and Musicianship 3 | confirm | left_keep | apply |
| 53 | `MAPCXH-SBHS1-1-001` | SAN BERNARDINO HIGH SCHOOL- PLTW Intro to Engineering Design  IS414H/IS415H | PLTW Introduction to Engineering Design | PLTW Introduction to Engineering Design | confirm | left_keep | apply |
| 54 | `MAPCXH-SGHS1-1-001` | SAN GORGONIO HIGH SCHOOL- PLTW Intro to Engineering Design  IS414H/IS415H | PLTW Introduction to Engineering Design | PLTW Introduction to Engineering Design | confirm | left_keep | apply |
| 55 | `MAPCXH-UUSD-1-001` | Upland Unified School District - Introduction to Engineering Design PLTW | PLTW Introduction to Engineering Design | PLTW Introduction to Engineering Design | confirm | left_keep | apply |
| 56 | `MAPCXH-SBHS-1-001` | SAN BERNARDINO HIGH SCHOOL- PLTW Principles of Engineering  IS416H/IS417H | PLTW Principles of Engineering | PLTW Principles of Engineering | confirm | left_keep | apply |
| 57 | `MAPCXH-SGHS-1-001` | SAN GORGONIO HIGH SCHOOL- PLTW Principles of Engineering  IS416H/IS417H | PLTW Principles of Engineering | PLTW Principles of Engineering | confirm | left_keep | apply |
| 58 | `MAPCXH-UUSD1-1-001` | Upland Unified School District - Principles of Engineering (PLTW) | PLTW Principles of Engineering | PLTW Principles of Engineering | confirm | left_keep | apply |
| 59 | `MAPCXS-CBEM3-1-001` | Credit by Exam MUS 21A Beginning Piano | Piano Beginning | Piano Beginning | confirm | left_keep | apply |
| 60 | `MAPCXS-CBEM5-1-001` | Credit by Exam MUS 21B Intermediate Piano | Piano Intermediate | Piano Intermediate | confirm | left_keep | apply |
| 61 | `MAPPRA-CBPM1-1-001` | Credit by Portfolio MUS 25 Teaching Beginning Piano | Teaching Beginning Piano | Teaching Beginning Piano | confirm | left_keep | apply |
| 62 | `MAPICI-A2AW-1-001` | AGM 211 Advanced Agricultural Welding - Industry Certification | Advanced Agricultural Welding | Advanced Agricultural Welding (Industry Certification) | repoint | cert_twin | apply |
| 63 | `MAPMM-A2AA-1-001` | AGM 211 Advanced Agricultural Welding - Military | Advanced Agricultural Welding | Advanced Agricultural Welding (Military) | repoint | cert_twin | apply |
| 64 | `MAPICI-A2W--1-001` | AGM 210 Agricultural Welding - Industry Certification | Agricultural Welding | Agricultural Welding (Industry Certification) | repoint | cert_twin | apply |
| 65 | `MAPICI-W2&G-1-001` | WELD 200 Arc & Gas Welding - Industry Certificate | Arc and Gas Welding | Arc and Gas Welding (Industry Certification) | repoint | cert_twin | apply |
| 66 | `MAPICI-A6C3-1-001` | Auto 603 Completion | Automotive Brake Inspection | Automotive Brake Inspection (Industry Certification) | repoint | cert_twin | apply |
| 67 | `MAPICA-BASD-1-001` | BIM and Sustainable Design Strategies I | BIM and Sustainable Design Strategies 1 | BIM and Sustainable Design Strategies 1 (Industry Certification) | repoint | cert_twin | apply |
| 68 | `MAPICI-A3AS-1-001` | AUTEC 311 Basic Automotive Systems - Industry Certification | Basic Automotive Systems | Basic Automotive Systems (Industry Certification) | repoint | cert_twin | apply |
| 69 | `MAPICN-BE((-1-002` | Basic Electronics (DC) (3-hours) | Basic DC Electronics | Basic DC Electronics (Industry Certification) | repoint | cert_twin | left out: no credited course |
| 70 | `MAPICI-F3CF-1-001` | FTECH 304 Building Construction for Fire Protection - Industry Certification | Building Construction for Fire Protection | Building Construction for Fire Protection (Industry Certification) | repoint | cert_twin | apply |
| 71 | `MAPICI-E1W--1-001` | ENSCI 110 California Water - Industry Certification | California Water | California Water (Industry Certification) | repoint | cert_twin | apply |
| 72 | `MAPICI-M1A--1-001` | MATH 111 College Algebra - Industry Certificate | College Algebra | College Algebra (Industry Certification) | repoint | cert_twin | apply |
| 73 | `MAPICI-A3IC-1-001` | ADJU 310 Communications in Criminal Justice - Industry Certificate | Communications in Criminal Justice | Communications in Criminal Justice (Industry Certification) | repoint | cert_twin | apply |
| 74 | `MAPICI-A2M--1-001` | ANSC 228 Dairy Management - Industry Certification | Dairy Management | Dairy Management (Industry Certification) | repoint | cert_twin | apply |
| 75 | `MAPICI-A2EP-1-001` | AGM 241 Diesel Engine Principles - Industry Certification | Diesel Engine Principles | Diesel Engine Principles (Industry Certification) | repoint | cert_twin | apply |
| 76 | `MAPICI-E2PA-1-001` | ELTEC 212 Digital Principles and Circuits - Industry Certification | Digital Principles and Circuits | Digital Principles and Circuits (Industry Certification) | repoint | cert_twin | apply |
| 77 | `MAPICI-E3S--1-001` | ELTEC 320 Electrical Safety - Industry Certification | Electrical Safety | Electrical Safety (Industry Certification) | repoint | cert_twin | apply |
| 78 | `MAPICI-A2SA-1-001` | AGM 214 Equipment Service and Safety - Industry Certification | Equipment Service and Safety | Equipment Service and Safety (Industry Certification) | repoint | cert_twin | apply |
| 79 | `MAPICI-HS&S-1-001` | HUMSR-147 Field Studies & Seminar I - Industry Certificate | Field Studies and Seminar 1 | Field Studies and Seminar 1 (Industry Certification) | repoint | cert_twin | apply |
| 80 | `MAPICI-F3BA-1-001` | FTECH 305 Fire Behavior and Combustion - Industry Certification | Fire Behavior and Combustion | Fire Behavior and Combustion (Industry Certification) | repoint | cert_twin | apply |
| 81 | `MAPICI-F3PS-1-001` | FTECH 303 Fire Protection Systems - Industry Certification | Fire Protection Systems | Fire Protection Systems (Industry Certification) | repoint | cert_twin | apply |
| 82 | `MAPICI-F3SC-1-001` | FTECH 308 Fire Service Career Development/Promotions - Industry Certification | Fire Science Career Development Promotions | Fire Science Career Development Promotions (Industry Certification) | repoint | cert_twin | apply |
| 83 | `MAPICI-F3ST-1-001` | FTECH 307 Fire Science Tactics & Strategy - Industry Certification | Fire Science Tactics and Strategy | Fire Science Tactics and Strategy (Industry Certification) | repoint | cert_twin | apply |
| 84 | `MAPICI-F3SI11-1-001` | FTECH 324A Fire Service In-Service Training/Administration - Industry Certification | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Industry Certification) | repoint | cert_twin | apply |
| 85 | `MAPICI-F3SI12-1-001` | FTECH 324B Fire Service In-Service Training/Administration - Industry Certification | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Industry Certification) | repoint | cert_twin | apply |
| 86 | `MAPICI-F3-F-1-001` | FTECH 324B - Fire Service In-ServiceTraining  Administration | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Industry Certification) | repoint | cert_twin | apply |
| 87 | `MAPICI-F3SI13-1-001` | FTECH 324C Fire Service In-Service Training/Administration - Industry Certification | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Industry Certification) | repoint | cert_twin | apply |
| 88 | `MAPICI-F3SI14-1-001` | FTECH 324X Fire Service In-Service Training/Administration - Industry Certification | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Industry Certification) | repoint | cert_twin | apply |
| 89 | `MAPOA-F3SI-1-001` | FTECH 324B Fire Service In-Service Training/Administration - Internship/Apprenticeship | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Other) | repoint | cert_twin | apply |
| 90 | `MAPICI-F3SI19-1-001` | FTECH 323A Fire Service In-Service Training/Command & Control - Industry Certification | Fire Service In-Service Training: Command and Control | Fire Service In-Service Training: Command and Control (Industry Certification) | repoint | cert_twin | apply |
| 91 | `MAPICI-F3SI8-1-001` | FTECH 323B Fire Service In-Service Training/Command & Control - Industry Certification | Fire Service In-Service Training: Command and Control | Fire Service In-Service Training: Command and Control (Industry Certification) | repoint | cert_twin | apply |
| 92 | `MAPICI-F3SI9-1-001` | FTECH 323C Fire Service In-Service Training/Command & Control - Industry Certification | Fire Service In-Service Training: Command and Control | Fire Service In-Service Training: Command and Control (Industry Certification) | repoint | cert_twin | apply |
| 93 | `MAPICI-F3SI10-1-001` | FTECH 323X Fire Service In-Service Training/Command & Control - Industry Certification | Fire Service In-Service Training: Command and Control | Fire Service In-Service Training: Command and Control (Industry Certification) | repoint | cert_twin | apply |
| 94 | `MAPICI-F3SI-1-001` | FTECH 321A Fire Service In-Service Training/EMS - Industry Certification | Fire Service In-Service Training: EMS | Fire Service In-Service Training: EMS (Industry Certification) | repoint | cert_twin | apply |
| 95 | `MAPICI-F3SI1-1-001` | FTECH 321B Fire Service In-Service Training/EMS - Industry Certification | Fire Service In-Service Training: EMS | Fire Service In-Service Training: EMS (Industry Certification) | repoint | cert_twin | apply |
| 96 | `MAPICI-F3SI2-1-001` | FTECH 321C Fire Service In-Service Training/EMS | Fire Service In-Service Training: EMS | Fire Service In-Service Training: EMS (Industry Certification) | repoint | cert_twin | apply |
| 97 | `MAPICI-F3SI3-1-001` | FTECH 321X Fire Service In-Service Training/EMS - Industry Certification | Fire Service In-Service Training: EMS | Fire Service In-Service Training: EMS (Industry Certification) | repoint | cert_twin | apply |
| 98 | `MAPICI-F3SI15-1-001` | FTECH 325A Fire Service In-Service Training/Operations - Industry Certification | Fire Service In-Service Training: Operations | Fire Service In-Service Training: Operations (Industry Certification) | repoint | cert_twin | apply |
| 99 | `MAPICI-F3SI16-1-001` | FTECH 325B Fire Service In-Service Training/Operations - Industry Certification | Fire Service In-Service Training: Operations | Fire Service In-Service Training: Operations (Industry Certification) | repoint | cert_twin | apply |
| 100 | `MAPICI-F3SI17-1-001` | FTECH 325C Fire Service In-Service Training/Operations - Industry Certification | Fire Service In-Service Training: Operations | Fire Service In-Service Training: Operations (Industry Certification) | repoint | cert_twin | apply |
| 101 | `MAPICI-F3SI18-1-001` | FTECH 325X Fire Service In-Service Training/Operations - Industry Certification | Fire Service In-Service Training: Operations | Fire Service In-Service Training: Operations (Industry Certification) | repoint | cert_twin | apply |
| 102 | `MAPICI-F3SI4-1-001` | FTECH 322A Fire Service In-Service Training/Special Operations - Industry Certification | Fire Service In-Service Training: Special Operations | Fire Service In-Service Training: Special Operations (Industry Certification) | repoint | cert_twin | apply |
| 103 | `MAPICI-F3SI5-1-001` | FTECH 322B Fire Service In-Service Training/Special Operations - Industry Certification | Fire Service In-Service Training: Special Operations | Fire Service In-Service Training: Special Operations (Industry Certification) | repoint | cert_twin | apply |
| 104 | `MAPICI-F3SI6-1-001` | FTECH 322C Fire Service In-Service Training/Special Operations | Fire Service In-Service Training: Special Operations | Fire Service In-Service Training: Special Operations (Industry Certification) | repoint | cert_twin | apply |
| 105 | `MAPICI-F3SI7-1-001` | FTECH 322X Fire Service In-Service Training/Special Operations - Industry Certification | Fire Service In-Service Training: Special Operations | Fire Service In-Service Training: Special Operations (Industry Certification) | repoint | cert_twin | apply |
| 106 | `MAPICI-E2FD-1-001` | EHS 281 Advanced Floral Design - Industry Certification | Floral Design Advanced | Floral Design Advanced (Industry Certification) | repoint | cert_twin | apply |
| 107 | `MAPICI-GMIP-1-001` | Garde Manger: Intermediate Professional Culinary Cookery Graduate of NVC Cooking School | Garde Manger: Intermediate Professional Culinary Cookery | Garde Manger: Intermediate Professional Culinary Cookery (Industry Certification) | repoint | cert_twin | apply |
| 108 | `MAPICI-A2-I-1-001` | AGM 262 Hydraulics/Pneumatics - Industry Certification | Hydraulics and Pneumatics | Hydraulics and Pneumatics (Industry Certification) | repoint | cert_twin | apply |
| 109 | `MAPICI-C3SF-1-001` | CMPET 311 IT Support Fundamentals 1 - Industry Certificate | IT Support Fundamentals 1 | IT Support Fundamentals 1 (Industry Certification) | repoint | cert_twin | apply |
| 110 | `MAPICI-E2DA-1-001` | ELTEC 221 Instrumentation Devices and Systems - Industry Certification | Instrumentation Devices and Systems | Instrumentation Devices and Systems (Industry Certification) | repoint | cert_twin | apply |
| 111 | `MAPICI-A1TA-1-001` | AG 120 Introduction to Agriculture Education - Industry Certification | Introduction to Agriculture Education | Introduction to Agriculture Education (Industry Certification) | repoint | cert_twin | apply |
| 112 | `MAPICI-A2TA-1-001` | ANSC 200 Introduction to Animal Science - Industry Certification | Introduction to Animal Science | Introduction to Animal Science (Industry Certification) | repoint | cert_twin | apply |
| 113 | `MAPICI-C1CC-1-001` | CHEM 143 Introductory College Chemistry - Industry Certification | Introduction to Chemistry | Introduction to Chemistry (Industry Certification) | repoint | cert_twin | apply |
| 114 | `MAPICI-L2TC-1-001` | LOGST 207 Introduction to Customer Service - Industry Certification | Introduction to Customer Service | Introduction to Customer Service (Industry Certification) | repoint | cert_twin | apply |
| 115 | `MAPICI-E1C--1-001` | ENSCI 108 Environmental Conservation - Industry Certification | Introduction to Environmental Science | Introduction to Environmental Science (Industry Certification) | repoint | cert_twin | apply |
| 116 | `MAPICI-A2TM-1-001` | AGM 200 Introduction to Mechanical Technology - Industry Certification | Introduction to Mechanical Technology | Introduction to Mechanical Technology (Industry Certification) | repoint | cert_twin | apply |
| 117 | `MAPICI-E2TP1-1-001` | ELTEC 234 Introduction to PACs:Programmable Automation Controllers - Industry Certification | Introduction to PACS: Programmable Automation Controllers | Introduction to PACS: Programmable Automation Controllers (Industry Certification) | repoint | cert_twin | apply |
| 118 | `MAPICI-E2TP-1-001` | ELTEC 232 Introduction to Programmable Logic Controllers - Industry Certification | Introduction to Programmable Logic Controllers | Introduction to Programmable Logic Controllers (Industry Certification) | repoint | cert_twin | apply |
| 119 | `MAPICI-L2TP-1-001` | LOGST 206 Introduction to Purchasing and Contracting - Industry Certification | Introduction to Purchasing and Contracting | Introduction to Purchasing and Contracting (Industry Certification) | repoint | cert_twin | apply |
| 120 | `MAPICI-L2TT-1-001` | LOGST 203 Introduction to Transportation Management - Industry Certification | Introduction to Transportation Management | Introduction to Transportation Management (Industry Certification) | repoint | cert_twin | apply |
| 121 | `MAPICI-A5TV-1-001` | ANSC 55 Introduction to Veterinary Technology - Industry Certification | Introduction to Veterinary Technology | Introduction to Veterinary Technology (Industry Certification) | repoint | cert_twin | apply |
| 122 | `MAPCXS-L2TW2-1-001` | LOGST 205 Introduction to Warehouse Management - Industry Certificate | Introduction to Warehouse Management | Introduction to Warehouse Management (Industry Certification) | repoint | cert_twin | apply |
| 123 | `MAPICI-A2WP-1-001` | AGM 237 Irrigation Wells, Pumps, and Drive Systems - Industry Certification | Irrigation Wells, Pumps, and Drive Systems | Irrigation Wells, Pumps, and Drive Systems (Industry Certification) | repoint | cert_twin | apply |
| 124 | `MAPICI-A2AD-1-001` | AGM 235 Irrigation and Drainage | Irrigation and Drainage | Irrigation and Drainage (Industry Certification) | repoint | cert_twin | apply |
| 125 | `MAPICI-A1IA-1-001` | AG 101 Leadership in Agriculture B - Industry Certification | Leadership in Agriculture B | Leadership in Agriculture B (Industry Certification) | repoint | cert_twin | apply |
| 126 | `MAPICI-R3AO-1-001` | RLES 382 Legal Aspects of Real Estate - Industry Certificate | Legal Aspects of Real Estate | Legal Aspects of Real Estate (Industry Certification) | repoint | cert_twin | apply |
| 127 | `MAPICI-I0-N-1-001` | INSPEC 026 - Non-Structural Plan Review | Non-Structural Plan Review | Non-Structural Plan Review (Industry Certification) | repoint | cert_twin | apply |
| 128 | `MAPMM-N2NP1-1-001` | NURSE 271 Nursing Process: Fundamentals | Nursing Process: Fundamentals | Nursing Process: Fundamentals (Military) | repoint | cert_twin | apply |
| 129 | `MAPMM-N2NP2-1-001` | NURSE 272 Nursing Process: Geriatrics | Nursing Process: Geriatrics | Nursing Process: Geriatrics (Military) | repoint | cert_twin | apply |
| 130 | `MAPMM-N2NP-1-001` | NURSE 270 Nursing Process: Pharmacology - Military | Nursing Process: Pharmacology | Nursing Process: Pharmacology (Military) | repoint | cert_twin | apply |
| 131 | `MAPICI-H1L--1-001` | HE 110 Healthful Living - Industry Certificate | Personal Health and Wellness | Personal Health and Wellness (Industry Certification) | repoint | cert_twin | apply |
| 132 | `MAPICI-C2P--1-001` | CMPGR 235 Beginning Photoshop - Industry Certificate | Photoshop Beginning | Photoshop Beginning (Industry Certification) | repoint | cert_twin | apply |
| 133 | `MAPICI-A2S--1-001` | ANSC 230 Poultry Science - Industry Certification | Poultry Science | Poultry Science (Industry Certification) | repoint | cert_twin | apply |
| 134 | `MAPICI-C1C--1-001` | CHEM 142 Pre-General Chemistry - Industry Certification | Pre-General Chemistry | Pre-General Chemistry (Industry Certification) | repoint | cert_twin | apply |
| 135 | `MAPICI-A5FM-1-001` | AGM 50 Preparation for Mechanical Technology - Industry Certification | Preparation for Mechanical Technology | Preparation for Mechanical Technology (Industry Certification) | repoint | cert_twin | apply |
| 136 | `MAPICI-F3OE-1-001` | FTECH 301 Principles of Emergency Services - Industry Certification | Principles of Emergency Services | Principles of Emergency Services (Industry Certification) | repoint | cert_twin | apply |
| 137 | `MAPICI-E2OF-1-001` | EHS 280 Principles of Floral Art and Design - Industry Certification | Principles of Floral Art and Design | Principles of Floral Art and Design (Industry Certification) | repoint | cert_twin | apply |
| 138 | `MAPICI-A2T--1-001` | ADJU 222 Profiling Terrorism - Industry Certificate | Profiling Terrorism | Profiling Terrorism (Industry Certification) | repoint | cert_twin | apply |
| 139 | `MAPICI-R1RE-1-001` | REALES 1, Real Estate Principles | Real Estate Principles | Real Estate Principles (Industry Certification) | repoint | cert_twin | apply |
| 140 | `MAPICI-R3EP-1-001` | RLES 380 Real Estate Principles - Industry Certification | Real Estate Principles | Real Estate Principles (Industry Certification) | repoint | cert_twin | apply |
| 141 | `MAPICI-P1D--1-001` | PEC 164 Self Defense - Industry Certificate | Self Defense | Self Defense (Industry Certification) | repoint | cert_twin | apply |
| 142 | `MAPOO-S(1C-1-001` | Self-Defense (KIN 121 C) | Self Defense | Self Defense (Other) | repoint | cert_twin | left out: no credited course |
| 143 | `MAPICI-S1FS-1-001` | SPAN 109 Spanish for Spanish Speakers 1 - Industry Certification | Spanish for Heritage Speakers 1 | Spanish for Heritage Speakers 1 (Industry Certification) | repoint | cert_twin | apply |
| 144 | `MAPICI-S1FS1-1-001` | SPAN 110 Spanish for Spanish Speakers 2 - Industry Certification | Spanish for Heritage Speakers 2 | Spanish for Heritage Speakers 2 (Industry Certification) | repoint | cert_twin | apply |
| 145 | `MAPICI-A2A--1-001` | ADJU 217 Substance Abuse - Industry Certificate | Substance Abuse | Substance Abuse (Industry Certification) | repoint | cert_twin | apply |
| 146 | `MAPICI-E2T--1-001` | ELTEC 265 Troubleshooting Techniques - Industry Certification | Troubleshooting Techniques | Troubleshooting Techniques (Industry Certification) | repoint | cert_twin | apply |

## Canonical names created (66)

| # | New canonical name | Issuer on the new record | Rows that move to it | Listings it takes |
|---|---|---|---|---|
| 1 | Advanced Agricultural Welding (Industry Certification) | California Community Colleges | 1 | 1 |
| 2 | Advanced Agricultural Welding (Military) | California Community Colleges | 1 | 1 |
| 3 | Agricultural Welding (Industry Certification) | California Community Colleges | 1 | 1 |
| 4 | Arc and Gas Welding (Industry Certification) | California Community Colleges | 1 | 1 |
| 5 | Automotive Brake Inspection (Industry Certification) | California Community Colleges | 1 | 1 |
| 6 | BIM and Sustainable Design Strategies 1 (Industry Certification) | California Community Colleges | 1 | 1 |
| 7 | Basic Automotive Systems (Industry Certification) | California Community Colleges | 1 | 1 |
| 8 | Building Construction for Fire Protection (Industry Certification) | California Community Colleges | 1 | 1 |
| 9 | California Water (Industry Certification) | California Community Colleges | 1 | 1 |
| 10 | College Algebra (Industry Certification) | California Community Colleges | 1 | 1 |
| 11 | Communications in Criminal Justice (Industry Certification) | California Community Colleges | 1 | 1 |
| 12 | Dairy Management (Industry Certification) | California Community Colleges | 1 | 1 |
| 13 | Diesel Engine Principles (Industry Certification) | California Community Colleges | 1 | 1 |
| 14 | Digital Principles and Circuits (Industry Certification) | California Community Colleges | 1 | 1 |
| 15 | Electrical Safety (Industry Certification) | California Community Colleges | 1 | 1 |
| 16 | Equipment Service and Safety (Industry Certification) | California Community Colleges | 1 | 1 |
| 17 | Field Studies and Seminar 1 (Industry Certification) | California Community Colleges | 1 | 1 |
| 18 | Fire Behavior and Combustion (Industry Certification) | California Community Colleges | 1 | 1 |
| 19 | Fire Protection Systems (Industry Certification) | California Community Colleges | 1 | 1 |
| 20 | Fire Science Career Development Promotions (Industry Certification) | California Community Colleges | 1 | 1 |
| 21 | Fire Science Tactics and Strategy (Industry Certification) | California State Fire Training (SFT) | 1 | 1 |
| 22 | Fire Service In-Service Training: Administration (Industry Certification) | California State Fire Training (SFT) | 5 | 5 |
| 23 | Fire Service In-Service Training: Administration (Other) | California State Fire Training (SFT) | 1 | 1 |
| 24 | Fire Service In-Service Training: Command and Control (Industry Certification) | California State Fire Training (SFT) | 4 | 4 |
| 25 | Fire Service In-Service Training: EMS (Industry Certification) | California State Fire Training (SFT) | 4 | 4 |
| 26 | Fire Service In-Service Training: Operations (Industry Certification) | California State Fire Training (SFT) | 4 | 4 |
| 27 | Fire Service In-Service Training: Special Operations (Industry Certification) | California State Fire Training (SFT) | 4 | 4 |
| 28 | Floral Design Advanced (Industry Certification) | California Community Colleges | 1 | 1 |
| 29 | Garde Manger: Intermediate Professional Culinary Cookery (Industry Certification) | California Community Colleges | 1 | 1 |
| 30 | Hydraulics and Pneumatics (Industry Certification) | California Community Colleges | 1 | 1 |
| 31 | IT Support Fundamentals 1 (Industry Certification) | California Community Colleges | 1 | 1 |
| 32 | Instrumentation Devices and Systems (Industry Certification) | California Community Colleges | 1 | 1 |
| 33 | Introduction to Agriculture Education (Industry Certification) | California Community Colleges | 1 | 1 |
| 34 | Introduction to Animal Science (Industry Certification) | California Community Colleges | 1 | 1 |
| 35 | Introduction to Chemistry (Industry Certification) | California Community Colleges | 1 | 1 |
| 36 | Introduction to Customer Service (Industry Certification) | California Community Colleges | 1 | 1 |
| 37 | Introduction to Environmental Science (Industry Certification) | California Community Colleges | 1 | 1 |
| 38 | Introduction to Mechanical Technology (Industry Certification) | California Community Colleges | 1 | 1 |
| 39 | Introduction to PACS: Programmable Automation Controllers (Industry Certification) | California Community Colleges | 1 | 1 |
| 40 | Introduction to Programmable Logic Controllers (Industry Certification) | California Community Colleges | 1 | 1 |
| 41 | Introduction to Purchasing and Contracting (Industry Certification) | California Community Colleges | 1 | 1 |
| 42 | Introduction to Transportation Management (Industry Certification) | California Community Colleges | 1 | 1 |
| 43 | Introduction to Veterinary Technology (Industry Certification) | California Community Colleges | 1 | 1 |
| 44 | Introduction to Warehouse Management (Industry Certification) | California Community Colleges | 1 | 1 |
| 45 | Irrigation Wells, Pumps, and Drive Systems (Industry Certification) | California Community Colleges | 1 | 1 |
| 46 | Irrigation and Drainage (Industry Certification) | California Community Colleges | 1 | 1 |
| 47 | Leadership in Agriculture B (Industry Certification) | California Community Colleges | 1 | 1 |
| 48 | Legal Aspects of Real Estate (Industry Certification) | California Community Colleges | 1 | 2 |
| 49 | Non-Structural Plan Review (Industry Certification) | California Community Colleges | 1 | 1 |
| 50 | Nursing Process: Fundamentals (Military) | California Community Colleges | 1 | 2 |
| 51 | Nursing Process: Geriatrics (Military) | California Community Colleges | 1 | 1 |
| 52 | Nursing Process: Pharmacology (Military) | California Community Colleges | 1 | 1 |
| 53 | Personal Health and Wellness (Industry Certification) | California Community Colleges | 1 | 1 |
| 54 | Photoshop Beginning (Industry Certification) | California Community Colleges | 1 | 1 |
| 55 | Poultry Science (Industry Certification) | California Community Colleges | 1 | 1 |
| 56 | Pre-General Chemistry (Industry Certification) | California Community Colleges | 1 | 1 |
| 57 | Preparation for Mechanical Technology (Industry Certification) | California Community Colleges | 1 | 1 |
| 58 | Principles of Emergency Services (Industry Certification) | California Community Colleges | 1 | 1 |
| 59 | Principles of Floral Art and Design (Industry Certification) | California Community Colleges | 1 | 1 |
| 60 | Profiling Terrorism (Industry Certification) | California Community Colleges | 1 | 1 |
| 61 | Real Estate Principles (Industry Certification) | California Community Colleges | 2 | 1 |
| 62 | Self Defense (Industry Certification) | California Community Colleges | 1 | 1 |
| 63 | Spanish for Heritage Speakers 1 (Industry Certification) | California Community Colleges | 1 | 1 |
| 64 | Spanish for Heritage Speakers 2 (Industry Certification) | California Community Colleges | 1 | 1 |
| 65 | Substance Abuse (Industry Certification) | California Community Colleges | 1 | 1 |
| 66 | Troubleshooting Techniques (Industry Certification) | California Community Colleges | 1 | 1 |

Not created (credit no course): *Basic DC Electronics (Industry Certification)*; *Self Defense (Other)*.

## Rows held (9)

| MAP exhibit id | Local title | Action | Batch | Why |
|---|---|---|---|---|
| `MAPICA-3A-1-001` | 3D Animation | repoint | cert_twin | exhibit grain: the title is shared with 1 exhibit(s) that stay, and the dashboard reads the title alone (pass --with-exhibit-grain once it reads exhibit_unified_titles) |
| `MAPICN-BE((-1-002` | Basic Electronics (DC) (3-hours) | repoint | cert_twin | no credited course: the canonical title it would create takes no articulation with it |
| `MAPICI-BCFF1-1-001` | Building Construction for Fire Protection | repoint | cert_twin | exhibit grain: the title is shared with 1 exhibit(s) that stay, and the dashboard reads the title alone (pass --with-exhibit-grain once it reads exhibit_unified_titles) |
| `MAPPRI-FBAC-1-001` | Fire Behavior and Combustion | repoint | cert_twin | exhibit grain: the title is shared with 1 exhibit(s) that stay, and the dashboard reads the title alone (pass --with-exhibit-grain once it reads exhibit_unified_titles) |
| `MAPICI-HCC1-1-001` | Hospitality Cost Controls | repoint | cert_twin | exhibit grain: the title is shared with 1 exhibit(s) that stay, and the dashboard reads the title alone (pass --with-exhibit-grain once it reads exhibit_unified_titles) |
| `MAPICI-HS&G-1-001` | Hospitality Supervision & Guest Relations | repoint | cert_twin | exhibit grain: the title is shared with 1 exhibit(s) that stay, and the dashboard reads the title alone (pass --with-exhibit-grain once it reads exhibit_unified_titles) |
| `MAPICI-ITFA-1-001` | Introduction to Food and Beverage Management | repoint | cert_twin | exhibit grain: the title is shared with 2 exhibit(s) that stay, and the dashboard reads the title alone (pass --with-exhibit-grain once it reads exhibit_unified_titles) |
| `MAPICI-ITHM-1-001` | Introduction to Hotel Management | repoint | cert_twin | exhibit grain: the title is shared with 1 exhibit(s) that stay, and the dashboard reads the title alone (pass --with-exhibit-grain once it reads exhibit_unified_titles) |
| `MAPOO-S(1C-1-001` | Self-Defense (KIN 121 C) | repoint | cert_twin | no credited course: the canonical title it would create takes no articulation with it |

## Listings re-issued (84)

Each is one credited course on one exhibit in `kb/coci_articulations.json`; only its canonical name (and the issuer that follows it) changes.

| # | College | Common course (M-ID) and local course | MAP exhibit id | Local title | Canonical before | Canonical after | Issuer before | Issuer after |
|---|---|---|---|---|---|---|---|---|
| 1 | Modesto Junior College | CRIM M1016 (local: ADJU 217 Substance Abuse) | `MAPICI-A2A--1-001` | ADJU 217 Substance Abuse - Industry Certificate | Substance Abuse | Substance Abuse (Industry Certification) |  | California Community Colleges |
| 2 | Modesto Junior College | CRIM M1307 (local: ADJU 222 Profiling Terrorism) | `MAPICI-A2T--1-001` | ADJU 222 Profiling Terrorism - Industry Certificate | Profiling Terrorism | Profiling Terrorism (Industry Certification) |  | California Community Colleges |
| 3 | Modesto Junior College | CRIM M10VU (local: ADJU 310 Communications in Criminal Justice) | `MAPICI-A3IC-1-001` | ADJU 310 Communications in Criminal Justice - Industry Certificate | Communications in Criminal Justice | Communications in Criminal Justice (Industry Certification) |  | California Community Colleges |
| 4 | Modesto Junior College | AGRI M10DQ (local: AG 101 Leadership in Agriculture B) | `MAPICI-A1IA-1-001` | AG 101 Leadership in Agriculture B - Industry Certification | Leadership in Agriculture B | Leadership in Agriculture B (Industry Certification) |  | California Community Colleges |
| 5 | Modesto Junior College | AGRI M1018 (local: AG 120 Introduction to Agriculture Education) | `MAPICI-A1TA-1-001` | AG 120 Introduction to Agriculture Education - Industry Certification | Introduction to Agriculture Education | Introduction to Agriculture Education (Industry Certification) |  | California Community Colleges |
| 6 | Modesto Junior College | AGMA M10VS (local: AGM 200 Introduction to Mechanical Technology) | `MAPICI-A2TM-1-001` | AGM 200 Introduction to Mechanical Technology - Industry Certification | Introduction to Mechanical Technology | Introduction to Mechanical Technology (Industry Certification) |  | California Community Colleges |
| 7 | Modesto Junior College | WELD M1026 (local: AGM 210 Agricultural Welding) | `MAPICI-A2W--1-001` | AGM 210 Agricultural Welding - Industry Certification | Agricultural Welding | Agricultural Welding (Industry Certification) |  | California Community Colleges |
| 8 | Modesto Junior College | WELD M10DB (local: AGM 211 Advanced Agricultural Welding) | `MAPICI-A2AW-1-001` | AGM 211 Advanced Agricultural Welding - Industry Certification | Advanced Agricultural Welding | Advanced Agricultural Welding (Industry Certification) | American Council on Education (ACE) | California Community Colleges |
| 9 | Modesto Junior College | WELD M10DB (local: AGM 211 Advanced Agricultural Welding) | `MAPMM-A2AA-1-001` | AGM 211 Advanced Agricultural Welding - Military | Advanced Agricultural Welding | Advanced Agricultural Welding (Military) | American Council on Education (ACE) | California Community Colleges |
| 10 | Modesto Junior College | AGMA M10RF (local: AGM 214 Equipment Service and Safety) | `MAPICI-A2SA-1-001` | AGM 214 Equipment Service and Safety - Industry Certification | Equipment Service and Safety | Equipment Service and Safety (Industry Certification) |  | California Community Colleges |
| 11 | Modesto Junior College | AGRI M1067 (local: AGM 235 Irrigation and Drainage) | `MAPICI-A2AD-1-001` | AGM 235 Irrigation and Drainage | Irrigation and Drainage | Irrigation and Drainage (Industry Certification) |  | California Community Colleges |
| 12 | Modesto Junior College | AGMA M10OL (local: AGM 237 Irrigation Wells, Pumps, and Drive Systems) | `MAPICI-A2WP-1-001` | AGM 237 Irrigation Wells, Pumps, and Drive Systems - Industry Certification | Irrigation Wells, Pumps, and Drive Systems | Irrigation Wells, Pumps, and Drive Systems (Industry Certification) |  | California Community Colleges |
| 13 | Modesto Junior College | DIES M1012 (local: AGM 241 Diesel Engine Principles) | `MAPICI-A2EP-1-001` | AGM 241 Diesel Engine Principles - Industry Certification | Diesel Engine Principles | Diesel Engine Principles (Industry Certification) |  | California Community Colleges |
| 14 | Modesto Junior College | AGMA M10UC (local: AGM 262 Hydraulics/Pneumatics) | `MAPICI-A2-I-1-001` | AGM 262 Hydraulics/Pneumatics - Industry Certification | Hydraulics and Pneumatics | Hydraulics and Pneumatics (Industry Certification) |  | California Community Colleges |
| 15 | Modesto Junior College | AGMA M10WW (local: AGM 50 Preparation for Mechanical Technology) | `MAPICI-A5FM-1-001` | AGM 50 Preparation for Mechanical Technology - Industry Certification | Preparation for Mechanical Technology | Preparation for Mechanical Technology (Industry Certification) |  | California Community Colleges |
| 16 | Modesto Junior College | AG-AS 104 (local: ANSC 200 Introduction to Animal Science) | `MAPICI-A2TA-1-001` | ANSC 200 Introduction to Animal Science - Industry Certification | Introduction to Animal Science | Introduction to Animal Science (Industry Certification) |  | California Community Colleges |
| 17 | Modesto Junior College | AGAS M10NN (local: ANSC 228 Dairy Management) | `MAPICI-A2M--1-001` | ANSC 228 Dairy Management - Industry Certification | Dairy Management | Dairy Management (Industry Certification) |  | California Community Colleges |
| 18 | Modesto Junior College | AGAS M10WQ (local: ANSC 230 Poultry Science) | `MAPICI-A2S--1-001` | ANSC 230 Poultry Science - Industry Certification | Poultry Science | Poultry Science (Industry Certification) |  | California Community Colleges |
| 19 | Modesto Junior College | AGAS M1118 (local: ANSC 55 Introduction to Veterinary Technology) | `MAPICI-A5TV-1-001` | ANSC 55 Introduction to Veterinary Technology - Industry Certification | Introduction to Veterinary Technology | Introduction to Veterinary Technology (Industry Certification) |  | California Community Colleges |
| 20 | Modesto Junior College | AUTO M10PJ (local: AUTEC 311 Basic Automotive Systems) | `MAPICI-A3AS-1-001` | AUTEC 311 Basic Automotive Systems - Industry Certification | Basic Automotive Systems | Basic Automotive Systems (Industry Certification) |  | California Community Colleges |
| 21 | Long Beach City College | AUTO M1072 (local: AUTO 203 Automotive Brake Inspection) | `MAPICI-A6C3-1-001` | Auto 603 Completion | Automotive Brake Inspection | Automotive Brake Inspection (Industry Certification) |  | California Community Colleges |
| 22 | Cabrillo College | INDT M10IY (local: ETECH 75 BIM and Sustainable Design Strategies I) | `MAPICA-BASD-1-001` | BIM and Sustainable Design Strategies I | BIM and Sustainable Design Strategies 1 | BIM and Sustainable Design Strategies 1 (Industry Certification) |  | California Community Colleges |
| 23 | Modesto Junior College | CHEM M10FD (local: CHEM 142 Pre-General Chemistry) | `MAPICI-C1C--1-001` | CHEM 142 Pre-General Chemistry - Industry Certification | Pre-General Chemistry | Pre-General Chemistry (Industry Certification) |  | California Community Colleges |
| 24 | Modesto Junior College | CHEM 101 (local: CHEM 143 Introductory College Chemistry) | `MAPICI-C1CC-1-001` | CHEM 143 Introductory College Chemistry - Industry Certification | Introduction to Chemistry | Introduction to Chemistry (Industry Certification) |  | California Community Colleges |
| 25 | Modesto Junior College | ITIS M10BF (local: CMPET 311 IT Support Fundamentals 1) | `MAPICI-C3SF-1-001` | CMPET 311 IT Support Fundamentals 1 - Industry Certificate | IT Support Fundamentals 1 | IT Support Fundamentals 1 (Industry Certification) |  | California Community Colleges |
| 26 | Modesto Junior College | PHOT M1036 (local: CMPGR 235 Beginning Photoshop) | `MAPICI-C2P--1-001` | CMPGR 235 Beginning Photoshop - Industry Certificate | Photoshop Beginning | Photoshop Beginning (Industry Certification) |  | California Community Colleges |
| 27 | Modesto Junior College | HORT M10CH (local: EHS 280 Principles of Floral Art and Design) | `MAPICI-E2OF-1-001` | EHS 280 Principles of Floral Art and Design - Industry Certification | Principles of Floral Art and Design | Principles of Floral Art and Design (Industry Certification) |  | California Community Colleges |
| 28 | Modesto Junior College | AGEH M1004 (local: EHS 281 Advanced Floral Design) | `MAPICI-E2FD-1-001` | EHS 281 Advanced Floral Design - Industry Certification | Floral Design Advanced | Floral Design Advanced (Industry Certification) |  | California Community Colleges |
| 29 | Modesto Junior College | ELET M10GP (local: ELTEC 212 Digital Principles and Circuits) | `MAPICI-E2PA-1-001` | ELTEC 212 Digital Principles and Circuits - Industry Certification | Digital Principles and Circuits | Digital Principles and Circuits (Industry Certification) |  | California Community Colleges |
| 30 | Modesto Junior College | ELET M10JZ (local: ELTEC 221 Instrumentation Devices and Systems) | `MAPICI-E2DA-1-001` | ELTEC 221 Instrumentation Devices and Systems - Industry Certification | Instrumentation Devices and Systems | Instrumentation Devices and Systems (Industry Certification) |  | California Community Colleges |
| 31 | Modesto Junior College | ITIS M1272 (local: ELTEC 232 Introduction to Programmable Logic Controllers) | `MAPICI-E2TP-1-001` | ELTEC 232 Introduction to Programmable Logic Controllers - Industry Certification | Introduction to Programmable Logic Controllers | Introduction to Programmable Logic Controllers (Industry Certification) |  | California Community Colleges |
| 32 | Modesto Junior College | ELET M10EH (local: ELTEC 234 Introduction to PACS: Programmable Automation Controllers) | `MAPICI-E2TP1-1-001` | ELTEC 234 Introduction to PACs:Programmable Automation Controllers - Industry Certification | Introduction to PACS: Programmable Automation Controllers | Introduction to PACS: Programmable Automation Controllers (Industry Certification) |  | California Community Colleges |
| 33 | Modesto Junior College | ELET M10OR (local: ELTEC 265 Troubleshooting Techniques) | `MAPICI-E2T--1-001` | ELTEC 265 Troubleshooting Techniques - Industry Certification | Troubleshooting Techniques | Troubleshooting Techniques (Industry Certification) |  | California Community Colleges |
| 34 | Modesto Junior College | ELEC M10GD (local: ELTEC 320 Electrical Safety) | `MAPICI-E3S--1-001` | ELTEC 320 Electrical Safety - Industry Certification | Electrical Safety | Electrical Safety (Industry Certification) |  | California Community Colleges |
| 35 | Modesto Junior College | ENVS 100 (local: ENSCI 108 Environmental Conservation) | `MAPICI-E1C--1-001` | ENSCI 108 Environmental Conservation - Industry Certification | Introduction to Environmental Science | Introduction to Environmental Science (Industry Certification) |  | California Community Colleges |
| 36 | Modesto Junior College | AGPS M1005 (local: ENSCI 110 California Water) | `MAPICI-E1W--1-001` | ENSCI 110 California Water - Industry Certification | California Water | California Water (Industry Certification) |  | California Community Colleges |
| 37 | Modesto Junior College | FIRE M1311 (local: FTECH 301 Principles of Emergency Services) | `MAPICI-F3OE-1-001` | FTECH 301 Principles of Emergency Services - Industry Certification | Principles of Emergency Services | Principles of Emergency Services (Industry Certification) |  | California Community Colleges |
| 38 | Modesto Junior College | FIRE M1350 (local: FTECH 303 Fire Protection Systems) | `MAPICI-F3PS-1-001` | FTECH 303 Fire Protection Systems - Industry Certification | Fire Protection Systems | Fire Protection Systems (Industry Certification) |  | California Community Colleges |
| 39 | Lake Tahoe Community College; Modesto Junior College | FIRE M1274 (local: FIR 104 Building Construction for Fire Protection) (local: FTECH 304 Building Construction for Fire Protection) | `MAPICI-F3CF-1-001` | FTECH 304 Building Construction for Fire Protection - Industry Certification | Building Construction for Fire Protection | Building Construction for Fire Protection (Industry Certification) | California State Fire Training (SFT) | California Community Colleges |
| 40 | Lake Tahoe Community College; Modesto Junior College | FIRE M1268 (local: FTECH 305 Fire Behavior and Combustion) (local: FIR 105 Fire Behavior and Combustion) | `MAPICI-F3BA-1-001` | FTECH 305 Fire Behavior and Combustion - Industry Certification | Fire Behavior and Combustion | Fire Behavior and Combustion (Industry Certification) |  | California Community Colleges |
| 41 | Modesto Junior College | FIRE M11KI (local: FTECH 307 Fire Science Tactics & Strategy) | `MAPICI-F3ST-1-001` | FTECH 307 Fire Science Tactics & Strategy - Industry Certification | Fire Science Tactics and Strategy | Fire Science Tactics and Strategy (Industry Certification) |  | California State Fire Training (SFT) |
| 42 | Modesto Junior College | FIRE M11AC (local: FTECH 308 Fire Science Career Devopment Promotions) | `MAPICI-F3SC-1-001` | FTECH 308 Fire Service Career Development/Promotions - Industry Certification | Fire Science Career Development Promotions | Fire Science Career Development Promotions (Industry Certification) |  | California Community Colleges |
| 43 | Modesto Junior College | FIRE M11GF (local: FTECH 321XABC Fire Service In-Service Training/EMS) | `MAPICI-F3SI-1-001` | FTECH 321A Fire Service In-Service Training/EMS - Industry Certification | Fire Service In-Service Training: EMS | Fire Service In-Service Training: EMS (Industry Certification) |  | California State Fire Training (SFT) |
| 44 | Modesto Junior College | FIRE M11GF (local: FTECH 321XABC Fire Service In-Service Training/EMS) | `MAPICI-F3SI1-1-001` | FTECH 321B Fire Service In-Service Training/EMS - Industry Certification | Fire Service In-Service Training: EMS | Fire Service In-Service Training: EMS (Industry Certification) |  | California State Fire Training (SFT) |
| 45 | Modesto Junior College | FIRE M11GF (local: FTECH 321XABC Fire Service In-Service Training/EMS) | `MAPICI-F3SI2-1-001` | FTECH 321C Fire Service In-Service Training/EMS | Fire Service In-Service Training: EMS | Fire Service In-Service Training: EMS (Industry Certification) |  | California State Fire Training (SFT) |
| 46 | Modesto Junior College | FIRE M11GF (local: FTECH 321XABC Fire Service In-Service Training/EMS) | `MAPICI-F3SI3-1-001` | FTECH 321X Fire Service In-Service Training/EMS - Industry Certification | Fire Service In-Service Training: EMS | Fire Service In-Service Training: EMS (Industry Certification) |  | California State Fire Training (SFT) |
| 47 | Modesto Junior College | FIRE M11JW (local: FTECH 322XABC Fire Service In-Service Training/Special Operations) | `MAPICI-F3SI4-1-001` | FTECH 322A Fire Service In-Service Training/Special Operations - Industry Certification | Fire Service In-Service Training: Special Operations | Fire Service In-Service Training: Special Operations (Industry Certification) |  | California State Fire Training (SFT) |
| 48 | Modesto Junior College | FIRE M11JW (local: FTECH 322XABC Fire Service In-Service Training/Special Operations) | `MAPICI-F3SI5-1-001` | FTECH 322B Fire Service In-Service Training/Special Operations - Industry Certification | Fire Service In-Service Training: Special Operations | Fire Service In-Service Training: Special Operations (Industry Certification) |  | California State Fire Training (SFT) |
| 49 | Modesto Junior College | FIRE M11JW (local: FTECH 322XABC Fire Service In-Service Training/Special Operations) | `MAPICI-F3SI6-1-001` | FTECH 322C Fire Service In-Service Training/Special Operations | Fire Service In-Service Training: Special Operations | Fire Service In-Service Training: Special Operations (Industry Certification) |  | California State Fire Training (SFT) |
| 50 | Modesto Junior College | FIRE M11JW (local: FTECH 322XABC Fire Service In-Service Training/Special Operations) | `MAPICI-F3SI7-1-001` | FTECH 322X Fire Service In-Service Training/Special Operations - Industry Certification | Fire Service In-Service Training: Special Operations | Fire Service In-Service Training: Special Operations (Industry Certification) |  | California State Fire Training (SFT) |
| 51 | Modesto Junior College | FIRE M11BR (local: FTECH 323XABC Fire Service In-Service Training/Command & Control) | `MAPICI-F3SI19-1-001` | FTECH 323A Fire Service In-Service Training/Command & Control - Industry Certification | Fire Service In-Service Training: Command and Control | Fire Service In-Service Training: Command and Control (Industry Certification) |  | California State Fire Training (SFT) |
| 52 | Modesto Junior College | FIRE M11BR (local: FTECH 323XABC Fire Service In-Service Training/Command & Control) | `MAPICI-F3SI8-1-001` | FTECH 323B Fire Service In-Service Training/Command & Control - Industry Certification | Fire Service In-Service Training: Command and Control | Fire Service In-Service Training: Command and Control (Industry Certification) |  | California State Fire Training (SFT) |
| 53 | Modesto Junior College | FIRE M11BR (local: FTECH 323XABC Fire Service In-Service Training/Command & Control) | `MAPICI-F3SI9-1-001` | FTECH 323C Fire Service In-Service Training/Command & Control - Industry Certification | Fire Service In-Service Training: Command and Control | Fire Service In-Service Training: Command and Control (Industry Certification) |  | California State Fire Training (SFT) |
| 54 | Modesto Junior College | FIRE M11BR (local: FTECH 323XABC Fire Service In-Service Training/Command & Control) | `MAPICI-F3SI10-1-001` | FTECH 323X Fire Service In-Service Training/Command & Control - Industry Certification | Fire Service In-Service Training: Command and Control | Fire Service In-Service Training: Command and Control (Industry Certification) |  | California State Fire Training (SFT) |
| 55 | Modesto Junior College | FIRE M10UE (local: FTECH 324XABC Fire Service In-Service Training/Administration) | `MAPICI-F3SI11-1-001` | FTECH 324A Fire Service In-Service Training/Administration - Industry Certification | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Industry Certification) |  | California State Fire Training (SFT) |
| 56 | Modesto Junior College | FIRE M10UE (local: FTECH 324XABC Fire Service In-Service Training/Administration) | `MAPICI-F3SI12-1-001` | FTECH 324B Fire Service In-Service Training/Administration - Industry Certification | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Industry Certification) |  | California State Fire Training (SFT) |
| 57 | Modesto Junior College | FIRE M10UE (local: FTECH 324XABC Fire Service In-Service Training/Administration) | `MAPOA-F3SI-1-001` | FTECH 324B Fire Service In-Service Training/Administration - Internship/Apprenticeship | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Other) |  | California State Fire Training (SFT) |
| 58 | Modesto Junior College | FIRE M10UE (local: FTECH 324XABC Fire Service In-Service Training/Administration) | `MAPICI-F3-F-1-001` | FTECH 324B - Fire Service In-ServiceTraining  Administration | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Industry Certification) |  | California State Fire Training (SFT) |
| 59 | Modesto Junior College | FIRE M10UE (local: FTECH 324XABC Fire Service In-Service Training/Administration) | `MAPICI-F3SI13-1-001` | FTECH 324C Fire Service In-Service Training/Administration - Industry Certification | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Industry Certification) |  | California State Fire Training (SFT) |
| 60 | Modesto Junior College | FIRE M10UE (local: FTECH 324XABC Fire Service In-Service Training/Administration) | `MAPICI-F3SI14-1-001` | FTECH 324X Fire Service In-Service Training/Administration - Industry Certification | Fire Service In-Service Training: Administration | Fire Service In-Service Training: Administration (Industry Certification) |  | California State Fire Training (SFT) |
| 61 | Modesto Junior College | FIRE M11JX (local: FTECH 325XABC Fire Service In-Service Training/Operations) | `MAPICI-F3SI15-1-001` | FTECH 325A Fire Service In-Service Training/Operations - Industry Certification | Fire Service In-Service Training: Operations | Fire Service In-Service Training: Operations (Industry Certification) |  | California State Fire Training (SFT) |
| 62 | Modesto Junior College | FIRE M11JX (local: FTECH 325XABC Fire Service In-Service Training/Operations) | `MAPICI-F3SI16-1-001` | FTECH 325B Fire Service In-Service Training/Operations - Industry Certification | Fire Service In-Service Training: Operations | Fire Service In-Service Training: Operations (Industry Certification) |  | California State Fire Training (SFT) |
| 63 | Modesto Junior College | FIRE M11JX (local: FTECH 325XABC Fire Service In-Service Training/Operations) | `MAPICI-F3SI17-1-001` | FTECH 325C Fire Service In-Service Training/Operations - Industry Certification | Fire Service In-Service Training: Operations | Fire Service In-Service Training: Operations (Industry Certification) |  | California State Fire Training (SFT) |
| 64 | Modesto Junior College | FIRE M11JX (local: FTECH 325XABC Fire Service In-Service Training/Operations) | `MAPICI-F3SI18-1-001` | FTECH 325X Fire Service In-Service Training/Operations - Industry Certification | Fire Service In-Service Training: Operations | Fire Service In-Service Training: Operations (Industry Certification) |  | California State Fire Training (SFT) |
| 65 | Napa Valley College | CULN M10OK (local: HCTM 112 Garde Manger: Intermediate Professional Culinary Cookery) | `MAPICI-GMIP-1-001` | Garde Manger: Intermediate Professional Culinary Cookery Graduate of NVC Cooking School | Garde Manger: Intermediate Professional Culinary Cookery | Garde Manger: Intermediate Professional Culinary Cookery (Industry Certification) |  | California Community Colleges |
| 66 | Modesto Junior College | PH 100 (local: HE 110 Healthful Living) | `MAPICI-H1L--1-001` | HE 110 Healthful Living - Industry Certificate | Personal Health and Wellness | Personal Health and Wellness (Industry Certification) |  | California Community Colleges |
| 67 | Modesto Junior College | COUN M1122 (local: HUMSR 147 Field Studies & Seminar I) | `MAPICI-HS&S-1-001` | HUMSR-147 Field Studies & Seminar I - Industry Certificate | Field Studies and Seminar 1 | Field Studies and Seminar 1 (Industry Certification) |  | California Community Colleges |
| 68 | San Bernardino Valley College | CBIT M1015 (local: INSPEC 26 Non-Structural Plan Review) | `MAPICI-I0-N-1-001` | INSPEC 026 - Non-Structural Plan Review | Non-Structural Plan Review | Non-Structural Plan Review (Industry Certification) |  | California Community Colleges |
| 69 | Modesto Junior College | BUSI M11OB (local: LOGST 203 Introduction to Transportation Management) | `MAPICI-L2TT-1-001` | LOGST 203 Introduction to Transportation Management - Industry Certification | Introduction to Transportation Management | Introduction to Transportation Management (Industry Certification) |  | California Community Colleges |
| 70 | Modesto Junior College | BUSI M1369 (local: LOGST 205 Introduction to Warehouse Management) | `MAPCXS-L2TW2-1-001` | LOGST 205 Introduction to Warehouse Management - Industry Certificate | Introduction to Warehouse Management | Introduction to Warehouse Management (Industry Certification) |  | California Community Colleges |
| 71 | Modesto Junior College | BUSI M11AG (local: LOGST 206 Introduction to Purchasing and Contracting) | `MAPICI-L2TP-1-001` | LOGST 206 Introduction to Purchasing and Contracting - Industry Certification | Introduction to Purchasing and Contracting | Introduction to Purchasing and Contracting (Industry Certification) |  | California Community Colleges |
| 72 | Modesto Junior College | BUSI M1259 (local: LOGST 207 Introduction to Customer Service) | `MAPICI-L2TC-1-001` | LOGST 207 Introduction to Customer Service - Industry Certification | Introduction to Customer Service | Introduction to Customer Service (Industry Certification) |  | California Community Colleges |
| 73 | Modesto Junior College | MATH M1036 (local: MATH 111 College Algebra) | `MAPICI-M1A--1-001` | MATH 111 College Algebra - Industry Certificate | College Algebra | College Algebra (Industry Certification) |  | California Community Colleges |
| 74 | Modesto Junior College | NRSR M11QF (local: NURSE 270 Nursing Process: Pharmacology) | `MAPMM-N2NP-1-001` | NURSE 270 Nursing Process: Pharmacology - Military | Nursing Process: Pharmacology | Nursing Process: Pharmacology (Military) |  | California Community Colleges |
| 75 | Modesto Junior College | NRSR M11EV (local: NURSE 271 Nursing Process: Fundamentals) | `MAPMM-N2NP1-1-001` | NURSE 271 Nursing Process: Fundamentals | Nursing Process: Fundamentals | Nursing Process: Fundamentals (Military) |  | California Community Colleges |
| 76 | Modesto Junior College | NRSR M11GL (local: NURSE 274 Nursing Process: Mental Health) | `MAPMM-N2NP1-1-001` | NURSE 271 Nursing Process: Fundamentals | Nursing Process: Fundamentals | Nursing Process: Fundamentals (Military) |  | California Community Colleges |
| 77 | Modesto Junior College | NRSR M11FI (local: NURSE 272 Nursing Process: Geriatrics) | `MAPMM-N2NP2-1-001` | NURSE 272 Nursing Process: Geriatrics | Nursing Process: Geriatrics | Nursing Process: Geriatrics (Military) |  | California Community Colleges |
| 78 | Modesto Junior College | KINE M1501 (local: PEC 164 Self Defense) | `MAPICI-P1D--1-001` | PEC 164 Self Defense - Industry Certificate | Self Defense | Self Defense (Industry Certification) |  | California Community Colleges |
| 79 | Modesto Junior College | REAL M1040 (local: RLES 380 Real Estate Principles) | `MAPICI-R3EP-1-001` | RLES 380 Real Estate Principles - Industry Certification | Real Estate Principles | Real Estate Principles (Industry Certification) |  | California Community Colleges |
| 80 | West Los Angeles College | REAL M1014 (local: REAL ES 5 LEGAL ASPECTS OF REAL ESTATE I) | `MAPICI-R3AO-1-001` | RLES 382 Legal Aspects of Real Estate - Industry Certificate | Legal Aspects of Real Estate | Legal Aspects of Real Estate (Industry Certification) |  | California Community Colleges |
| 81 | West Los Angeles College | REAL M1014 (local: REAL ES 5 LEGAL ASPECTS OF REAL ESTATE I) | `MAPICI-R3AO-1-001` | RLES 382 Legal Aspects of Real Estate - Industry Certificate | Legal Aspects of Real Estate | Legal Aspects of Real Estate (Industry Certification) |  | California Community Colleges |
| 82 | Modesto Junior College | SPAN 220 (local: SPAN 109 Spanish for Spanish Speakers 1) | `MAPICI-S1FS-1-001` | SPAN 109 Spanish for Spanish Speakers 1 - Industry Certification | Spanish for Heritage Speakers 1 | Spanish for Heritage Speakers 1 (Industry Certification) |  | California Community Colleges |
| 83 | Modesto Junior College | SPAN 230 (local: SPAN 110 Spanish for Spanish Speakers 2) | `MAPICI-S1FS1-1-001` | SPAN 110 Spanish for Spanish Speakers 2 - Industry Certification | Spanish for Heritage Speakers 2 | Spanish for Heritage Speakers 2 (Industry Certification) |  | California Community Colleges |
| 84 | Modesto Junior College | WELD M1051 (local: WELD 200 Arc & Gas Welding) | `MAPICI-W2&G-1-001` | WELD 200 Arc & Gas Welding - Industry Certificate | Arc and Gas Welding | Arc and Gas Welding (Industry Certification) |  | California Community Colleges |

## To apply

Dispatch `cred-pairs-apply.yml` with mode `apply` and the digest above. The apply refuses before any write when the rows on that day hash to anything else. Undo: mode `undo` with the receipt folder the apply commits.
