---
title: Clear-cut noncredit codes the nc-clear-cut-mq rule decides, for Sam to scan
date: 2026-11-30
tags: [subjects, noncredit, rule-families, common-subjects-reference]
kb-status: internal
---

# Clear-cut noncredit codes the rule decides (2026-11-30)

Sam's rule `nc-clear-cut-mq` (Sky note of 2026-11-30, Part A section 4): "Decide the clear-cut noncredit codes now,
where the COCI category maps to exactly one noncredit MQ. Hold only the borderline ones until the statewide noncredit
title list exists." He asked that the clear-cut rows not in the morning's 377 approved college saves be listed so he
can scan them.

**The 377 are on `main` since #4010** (`kb/reference/subjects_nc_saves_2026-11-30.csv`), and they are live in
`kb_curation`: S759 applied #4010's migration on 2026-12-01 (receipt PR #4030), and the daily run synced
`kb/status/subject_decisions.json` to 433 saves. The last column reads each row against that CSV by college and code:
*yes, saved X* where the 377 hold it, and *not in the 377* where they do not. Of the 470 rows below, 349 are in the 377
and 121 are not (101 fills, 18 replacements, 2 held); the 121 are the rows for Sam to scan. Four rows in the 377 carry a
different code from the rule's, marked *the save wins*: Crafton Hills `CIS/N` and `HSE/N`, Santa Ana `SAFE` and
Siskiyous `HOSP`, all saved VOCE. A college save ranks above the family rule in `kb/subject_decisions.py` resolve, so the
save stands.

The tables below are the rule's reading before the 377 were visible to the builder (`main` at `b6061f79f`). The rebuilt
`kb/status/local_subject_recommendations.json` now reads 356 of the 482 clear-cut rows as already holding their code,
101 as fills, 18 as replacements and 7 as guarded.

Measured by `kb/_build_local_subject_recommendations.py` (`rule_families` in
`kb/status/local_subject_recommendations.json`) on the titles file built from `main` at `b6061f79f` with the rule
applied. A snapshot: the rebuild moves it. Matching reads the COCI `Non_Credit_Category`; a TOP code is never read.

| | Rows |
|---|---|
| Clear-cut by the definition | 482 (485 counting Victor Valley `EMC`, Sequoias `HLTH` and Chabot `HEAG`, carved out below) |
| Already hold the MQ code | 12 |
| Held back by a guard (a save, Sam's curation, `_deliberately_unmapped`) | 12 |
| **Decided by the rule** | **458** (408 fills, 50 replacements) |

By proposed common: VOCE 143, BSKL 127, OLAD 80, ESLN 45, DSPN 23, CTZN 14, PARN 13, HLSN 9, HMEN 4.

Carved out, never whole-coded by this rule: victor_valley `EMC` (course level only, under cpr-nc-voce (Sam's 8:04 AM PT note)); college_of_the_sequoias `HLTH` (course level only, under cpr-nc-voce (Sam's 8:04 AM PT note); that curation wins over the clear-cut rule); hartnell `HSE`, glendale_community `RET`, chabot `HEAG` and cerro_coso_community `EDUC` (each keeps the key in the morning's noncredit note, and each is in the 377 CSV; Cerro Coso `EDUC` is already flagged for Courses); glendale_community `RET S` (keeps the key in the morning's noncredit note; the CSV lists Glendale's code as `RET`, and #4010's filer files that row under the key `RET S`).

## Replacements (50): the rule changes a common code the subject map gave

| College | Code | Printed title | Common before the rule | Its source | Proposed common | COCI category | NC courses | In the 377 |
|---|---|---|---|---|---|---|---|---|
| Antelope Valley College | `ESL` | English as a Second Language Non Credit | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 17 | yes, saved ESLN |
| Antelope Valley College | `READ` | Reading Non Credit | READ | subject_map | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Chaffey College | `HVACR` | Heating, Ventilation, Air Conditioning and Refrigeration | HVAC | subject_map | VOCE | Short-term Vocational | 13 | yes, saved VOCE |
| City College of San Francisco | `APPR` | Apprenticeship | AUTB | subject_map | VOCE | Short-term Vocational | 7 | not in the 377 |
| City College of San Francisco | `ESLA` | ESL Academic - Noncredit | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 5 | not in the 377 |
| City College of San Francisco | `ESLV` | (none) | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 37 | not in the 377 |
| Clovis Community College | `ESL` | English as a Second Language | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 3 | yes, saved ESLN |
| College of the Canyons | `NC.ART` | Art | ARTS | subject_map | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| College of the Desert | `ESLN` | English as a Second Language Noncredit | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 17 | not in the 377 |
| College of the Redwoods | `ESL` | English as Second Language | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 12 | not in the 377 |
| College of the Siskiyous | `ESL` | English as a Second Language: Non-Credit | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 3 | yes, saved ESLN |
| Crafton Hills College | `CIS/N` | Computer Information Systems (Noncredit) | ITIS | subject_map | ESLN | English as a Second Language (ESL) | 1 | yes, saved VOCE (the save wins) |
| Crafton Hills College | `ESL/N` | English as a Second Language (Noncredit) | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 5 | not in the 377 |
| Lassen College | `ESL` | English as a Second Language | ESOL | subject_map | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| Long Beach City College | `FT` | Food Technology | FIRE | subject_map | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Los Medanos College | `CONST` | Construction Noncredit | CNST | subject_map | VOCE | Short-term Vocational | 4 | yes, saved VOCE |
| Los Medanos College | `ESLN` | English as a Second Language Noncredit | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 17 | yes, saved ESLN |
| Merced College | `ARTS` | Arts, Noncredit | ARTS | subject_map | OLAD | Courses for Older Adults | 4 | yes, saved OLAD |
| Merced College | `BUSN` | Business, Noncredit | BUSI | subject_map | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| Merced College | `LAW` | Law, Noncredit | LEGL | subject_map | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Merritt College | `ESOL` | English for Speakers of Other Languages | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 13 | not in the 377 |
| MiraCosta College | `NCART` | (none) | ARTS | subject_map | OLAD | Courses for Older Adults | 10 | not in the 377 |
| Monterey Peninsula College | `ART` | Art - Older Adult | ARTS | subject_map | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Mt. San Antonio College | `ESL` | English as a Second Language | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 43 | not in the 377 |
| North Orange Continuing Education | `BUSN` | Business | BUSI | subject_map | VOCE | Short-term Vocational | 46 | not in the 377 |
| North Orange Continuing Education | `COMP` | Computer | COMP | subject_map | VOCE | Short-term Vocational | 41 | not in the 377 |
| North Orange Continuing Education | `ECE` | (none) | CDEV | subject_map | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| North Orange Continuing Education | `MEDA` | Medical Assisting | HTEC | subject_map | VOCE | Short-term Vocational | 15 | not in the 377 |
| North Orange Continuing Education | `MUSC` | Music - Noce | MUSC | subject_map | OLAD | Courses for Older Adults | 21 | not in the 377 |
| Pasadena City College | `DSPS` | Disabled Student Programs & Services | DSPS | subject_map | DSPN | Courses for Persons with Substantial Disabilities | 12 | yes, saved DSPN |
| Pasadena City College | `ESLV` | ESL Vocational Noncredit | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 13 | yes, saved ESLN |
| Reedley College | `WELD` | Welding Technology | WELD | subject_map | VOCE | Short-term Vocational | 6 | yes, saved VOCE |
| Saddleback College | `CIS` | Computer Information Systems (Noncredit) | ITIS | subject_map | VOCE | Short-term Vocational | 8 | not in the 377 |
| Saddleback College | `COS` | Cosmetology (Noncredit) | COSM | subject_map | VOCE | Short-term Vocational | 16 | yes, saved VOCE |
| San Diego College of Continuing Education | `ACCT` | Accounting | BUSI | subject_map | VOCE | Short-term Vocational | 4 | yes, saved VOCE |
| San Diego College of Continuing Education | `BIOL` | (none) | BIOL | subject_map | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| San Diego College of Continuing Education | `BUSN` | Business Management | BUSI | subject_map | VOCE | Short-term Vocational | 26 | yes, saved VOCE |
| San Diego College of Continuing Education | `COMM` | Communications | COMM | subject_map | VOCE | Short-term Vocational | 28 | not in the 377 |
| San Diego College of Continuing Education | `COMP` | Computer and Information Sciences | COMP | subject_map | VOCE | Short-term Vocational | 43 | not in the 377 |
| San Diego College of Continuing Education | `ENGL` | English | ENGL | subject_map | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| San Diego College of Continuing Education | `ESLA` | English as a Second Language | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 34 | yes, saved ESLN |
| San Diego College of Continuing Education | `HLTH` | Health | HLTH | subject_map | VOCE | Short-term Vocational | 16 | yes, saved VOCE |
| San Diego College of Continuing Education | `PSYC` | Psychology | PSYC | subject_map | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Santa Barbara City College | `ESLN` | (none) | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 46 | yes, saved ESLN |
| Santa Barbara City College | `ESLV` | (none) | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 6 | yes, saved ESLN |
| Santa Monica College | `CT` | (none) | CNST | subject_map | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Santa Monica College | `SPEECH` | (none) | COMM | subject_map | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Santa Rosa Junior College | `BOT` | Business Office Technology | BSOT | subject_map | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Santiago Canyon College | `ESL` | ESL Integrated | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 31 | not in the 377 |
| Ventura College | `ESL` | English as a Second Language | ESOL | subject_map | ESLN | English as a Second Language (ESL) | 13 | not in the 377 |

## Fills (408): the row had no common code

| College | Code | Printed title | Common before the rule | Its source | Proposed common | COCI category | NC courses | In the 377 |
|---|---|---|---|---|---|---|---|---|
| Allan Hancock College | `BASK` | Basic Skills (NC) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 24 | not in the 377 |
| Allan Hancock College | `EDUN` | Education (NC) | (none) |  | VOCE | Short-term Vocational | 5 | yes, saved VOCE |
| Allan Hancock College | `ELDN` | English Language Development (NC) | (none) |  | ESLN | English as a Second Language (ESL) | 25 | not in the 377 |
| Allan Hancock College | `ELDV` | English Language Development Vocational (NC) | (none) |  | ESLN | English as a Second Language (ESL) | 10 | yes, saved ESLN |
| Allan Hancock College | `FASN` | Fashion Studies (NC) | (none) |  | VOCE | Short-term Vocational | 11 | yes, saved VOCE |
| Allan Hancock College | `OLDR` | Older Adults (NC) | (none) |  | OLAD | Courses for Older Adults | 36 | not in the 377 |
| Allan Hancock College | `TRCK` | Truck Driving (NC) | (none) |  | VOCE | Short-term Vocational | 5 | yes, saved VOCE |
| Barstow Community College | `CUST` | Customer Service | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Barstow Community College | `MAIN` | Maintenance and Janitorial Services | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Barstow Community College | `MAKE` | Maker Space | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Barstow Community College | `SDEV` | Student Development | (none) |  | BSKL | Elementary and Secondary Basic Skills | 4 | not in the 377 |
| Butte College | `CPE` | Community Partners in Education | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 11 | yes, saved DSPN |
| Butte College | `HAL` | Healthy Aging and Living | (none) |  | OLAD | Courses for Older Adults | 5 | not in the 377 |
| Butte College | `PAR` | Parenting | (none) |  | PARN | Parenting | 1 | yes, saved PARN |
| Cerro Coso Community College | `CTD` | Commercial Truck Driving | (none) |  | VOCE | Short-term Vocational | 8 | yes, saved VOCE |
| Cerro Coso Community College | `ENSL` | English as a Second Language | (none) |  | ESLN | English as a Second Language (ESL) | 2 | yes, saved ESLN |
| Cerro Coso Community College | `HEAV` | Heavy Machinery | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Chaffey College | `NURAST` | Nursing Assistant | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| Chaffey College | `PHLEB` | Phlebotomy | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| Chaffey College | `SUCCESS` | Success Centers | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| City College of San Francisco | `CSST` | Culinary Service Skills Trng | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| City College of San Francisco | `ESLB` | (none) | (none) |  | ESLN | English as a Second Language (ESL) | 5 | not in the 377 |
| City College of San Francisco | `ESLC` | (none) | (none) |  | CTZN | Citizenship for Immigrants | 4 | not in the 377 |
| City College of San Francisco | `ESLF` | (none) | (none) |  | ESLN | English as a Second Language (ESL) | 24 | not in the 377 |
| City College of San Francisco | `LACR` | Labor & Community Studies | (none) |  | VOCE | Short-term Vocational | 6 | yes, saved VOCE |
| City College of San Francisco | `OLAD` | Older Adults | (none) |  | OLAD | Courses for Older Adults | 13 | not in the 377 |
| Clovis Community College | `ESC` | Educational Strategies Courses | (none) |  | BSKL | Elementary and Secondary Basic Skills | 7 | yes, saved BSKL |
| Coastline Community College | `ELL` | English Language Learning | (none) |  | ESLN | English as a Second Language (ESL) | 11 | yes, saved ESLN |
| College of Marin | `ESBS` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| College of Marin | `PEN` | (none) | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 10 | yes, saved DSPN |
| College of Marin | `VOCH` | (none) | (none) |  | VOCE | Short-term Vocational | 6 | yes, saved VOCE |
| College of the Canyons | `NC.BCSK` | Basic College Skills | (none) |  | BSKL | Elementary and Secondary Basic Skills | 10 | not in the 377 |
| College of the Canyons | `NC.CIAC` | Crime and Intelligence Analysis | (none) |  | VOCE | Short-term Vocational | 10 | yes, saved VOCE |
| College of the Canyons | `NC.CITZ` | Immigrant Education | (none) |  | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| College of the Canyons | `NC.CUL` | Culinary Arts | (none) |  | VOCE | Short-term Vocational | 3 | not in the 377 |
| College of the Canyons | `NC.ENGL` | English | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| College of the Canyons | `NC.ESL` | English as a Second Language | (none) |  | ESLN | English as a Second Language (ESL) | 23 | not in the 377 |
| College of the Canyons | `NC.GNST` | General Studies | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 4 | yes, saved DSPN |
| College of the Canyons | `NC.KPET` | Sports Medicine | (none) |  | VOCE | Short-term Vocational | 2 | not in the 377 |
| College of the Canyons | `NC.MATH` | Mathematics | (none) |  | BSKL | Elementary and Secondary Basic Skills | 19 | yes, saved BSKL |
| College of the Canyons | `NC.OAD` | Older Adult | (none) |  | OLAD | Courses for Older Adults | 16 | not in the 377 |
| College of the Canyons | `NC.PHOT` | Photography | (none) |  | VOCE | Short-term Vocational | 5 | yes, saved VOCE |
| College of the Canyons | `NC.REAL` | Real Estate | (none) |  | VOCE | Short-term Vocational | 6 | yes, saved VOCE |
| College of the Canyons | `NC.SURV` | Land Surveying | (none) |  | VOCE | Short-term Vocational | 10 | not in the 377 |
| College of the Canyons | `NC.THTR` | Theatre | (none) |  | VOCE | Short-term Vocational | 6 | yes, saved VOCE |
| College of the Canyons | `NC.TUTR` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| College of the Canyons | `NC.VESL` | Vocational English as a Second Language | (none) |  | ESLN | English as a Second Language (ESL) | 2 | yes, saved ESLN |
| College of the Canyons | `NC.WATR` | (none) | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| College of the Canyons | `NC.YOGA` | Yoga | (none) |  | VOCE | Short-term Vocational | 5 | yes, saved VOCE |
| College of the Desert | `ASC` | Academic Skills Center | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| College of the Desert | `DPSP` | Disabled Programs and Services | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 1 | yes, saved DSPN |
| College of the Redwoods | `SR` | Senior | (none) |  | OLAD | Courses for Older Adults | 2 | not in the 377 |
| College of the Sequoias | `LA` | Learning Assistance | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Compton College | `HSED` | High School Education | (none) |  | BSKL | Elementary and Secondary Basic Skills | 17 | yes, saved BSKL |
| Crafton Hills College | `CNA/N` | Certified Nursing Assistant (Noncredit) | (none) |  | VOCE | Short-term Vocational | 11 | not in the 377 |
| Crafton Hills College | `COA/N` | Course for Older Adults (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 7 | yes, saved OLAD |
| Crafton Hills College | `HSE/N` | Health and Safety Education (Noncredit) | (none) |  | HLSN | Health & Safety | 4 | yes, saved VOCE (the save wins) |
| Crafton Hills College | `IEC/N` | Immigrant Education Including Citizenship (Noncredit) | (none) |  | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| Crafton Hills College | `KIN/N` | Kinesiology and Health Education (Noncredit) | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Crafton Hills College | `MATH/N` | Mathematics (Noncredit) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 11 | yes, saved BSKL |
| Crafton Hills College | `READ/N` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Crafton Hills College | `WRIT/N` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Cuesta College | `BSHS` | Basic Skills High School | (none) |  | BSKL | Elementary and Secondary Basic Skills | 10 | yes, saved BSKL |
| Cuesta College | `BSNC` | Basic Skills Noncredit | (none) |  | BSKL | Elementary and Secondary Basic Skills | 6 | not in the 377 |
| Cuesta College | `NAWD` | Noncredit Adults with Disabilities | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 5 | yes, saved DSPN |
| Cuesta College | `NCTE` | Noncredit Career Technical Education | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Cuesta College | `VESL` | Vocational ESL | (none) |  | ESLN | English as a Second Language (ESL) | 2 | yes, saved ESLN |
| Cypress College | `LAR` | Learning Assistance Resources | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| East Los Angeles College | `ACAD PR` | Ac Ademic Preparation | (none) |  | BSKL | Elementary and Secondary Basic Skills | 14 | not in the 377 |
| East Los Angeles College | `CITIZN` | Citizenship | (none) |  | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| East Los Angeles College | `MATH NC` | Mathematics Noncredit | (none) |  | BSKL | Elementary and Secondary Basic Skills | 11 | yes, saved BSKL |
| East Los Angeles College | `TUTOR` | Supervised Learning Assistance | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| El Camino College | `AHSD` | Adult High School Diploma | (none) |  | BSKL | Elementary and Secondary Basic Skills | 33 | yes, saved BSKL |
| El Camino College | `NENG` | Noncredit English | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| El Camino College | `NESL` | Noncredit English as a Second Language | (none) |  | ESLN | English as a Second Language (ESL) | 35 | yes, saved ESLN |
| El Camino College | `PAR` | Parenting | (none) |  | PARN | Parenting | 3 | yes, saved PARN |
| Feather River College | `TUTR` | Tutoring | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Foothill College | `ALCB` | Adaptive Learning: Community Based | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 18 | not in the 377 |
| Fullerton College | `TUT` | Tutoring | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Gavilan College | `AE` | Adult Education [Vocational Preparation - Disability] | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 7 | yes, saved DSPN |
| Glendale Community College | `ESLT` | (none) | (none) |  | ESLN | English as a Second Language (ESL) | 3 | yes, saved ESLN |
| Glendale Community College | `HOM` | (none) | (none) |  | HMEN | Home Economics | 4 | yes, saved HMEN |
| Glendale Community College | `LLS` | Lifelong Learning Seminars | (none) |  | OLAD | Courses for Older Adults | 46 | not in the 377 |
| Glendale Community College | `NCCS` | (none) | (none) |  | VOCE | Short-term Vocational | 7 | yes, saved VOCE |
| Glendale Community College | `NCECT` | (none) | (none) |  | VOCE | Short-term Vocational | 8 | yes, saved VOCE |
| Glendale Community College | `NCSOT` | (none) | (none) |  | HLSN | Health & Safety | 1 | yes, saved HLSN |
| Glendale Community College | `PARED` | Parent Education - Child Observation | (none) |  | PARN | Parenting | 22 | not in the 377 |
| Glendale Community College | `SPECD` | (none) | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 1 | yes, saved DSPN |
| Golden West College | `ELL` | English Language Learning | (none) |  | ESLN | English as a Second Language (ESL) | 15 | not in the 377 |
| Golden West College | `GED` | General Education Development | (none) |  | BSKL | Elementary and Secondary Basic Skills | 4 | yes, saved BSKL |
| Golden West College | `LIFE` | Lifeguard | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Grossmont College | `IDS` | Interdisciplinary Studies | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Imperial Valley College | `CITZ` | Citizenship | (none) |  | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| Imperial Valley College | `LRNA` | Supervised Tutoring | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Irvine Valley College | `FN` | Food and Nutrition | (none) |  | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Laney College | `LIS` | Library and Information Studies | (none) |  | BSKL | Elementary and Secondary Basic Skills | 3 | yes, saved BSKL |
| Las Positas College | `NENG` | Noncredit English | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Las Positas College | `NESL` | Noncredit English as a Second Language | (none) |  | ESLN | English as a Second Language (ESL) | 21 | not in the 377 |
| Las Positas College | `NMAT` | Noncredit Mathematics | (none) |  | BSKL | Elementary and Secondary Basic Skills | 8 | yes, saved BSKL |
| Las Positas College | `NMUS` | Noncredit Music | (none) |  | OLAD | Courses for Older Adults | 6 | not in the 377 |
| Las Positas College | `NNTR` | Noncredit Nutrition | (none) |  | HMEN | Home Economics | 1 | yes, saved HMEN |
| Las Positas College | `NTUT` | Noncredit Tutoring | (none) |  | VOCE | Short-term Vocational | 4 | not in the 377 |
| Lassen College | `BS` | Basic Skills | (none) |  | BSKL | Elementary and Secondary Basic Skills | 3 | not in the 377 |
| Lassen College | `CDL` | Commercial Driver’s License | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| Long Beach City College | `CDPE` | Child Development-Parent Education | (none) |  | PARN | Parenting | 2 | yes, saved PARN |
| Long Beach City College | `ESLLC` | English as a Second Language, Learning Center | (none) |  | ESLN | English as a Second Language (ESL) | 1 | yes, saved ESLN |
| Long Beach City College | `GED/HSET` | GED/HiSET Preparation | (none) |  | BSKL | Elementary and Secondary Basic Skills | 8 | yes, saved BSKL |
| Long Beach City College | `MONEY` | Money Management | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Long Beach City College | `TEAS` | Teas Preparation | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Los Angeles City College | `ACAD PR` | Academic Preparation | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Los Angeles City College | `OLD ADL` | Older Adults | (none) |  | OLAD | Courses for Older Adults | 4 | yes, saved OLAD |
| Los Angeles City College | `PARENT` | Parenting | (none) |  | PARN | Parenting | 1 | yes, saved PARN |
| Los Angeles City College | `TUTOR` | Supervised Learning Assistance | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Los Angeles Harbor College | `ESLCVCS` | English as a Second Language - Civics | (none) |  | ESLN | English as a Second Language (ESL) | 2 | yes, saved ESLN |
| Los Angeles Harbor College | `OLD ADL` | Older Adults | (none) |  | OLAD | Courses for Older Adults | 4 | yes, saved OLAD |
| Los Angeles Harbor College | `PARENT` | Parenting | (none) |  | PARN | Parenting | 2 | yes, saved PARN |
| Los Angeles Harbor College | `TUTOR` | Tutoring | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Los Angeles Mission College | `ACAD PR` | Academic Preparation | (none) |  | BSKL | Elementary and Secondary Basic Skills | 5 | not in the 377 |
| Los Angeles Mission College | `MATH NC` | Mathematics Noncredit | (none) |  | BSKL | Elementary and Secondary Basic Skills | 5 | yes, saved BSKL |
| Los Angeles Mission College | `OLD ADL` | Older Adults | (none) |  | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Los Angeles Mission College | `PARENT` | Parenting | (none) |  | PARN | Parenting | 4 | yes, saved PARN |
| Los Angeles Pierce College | `OLD ADL` | Older Adults | (none) |  | OLAD | Courses for Older Adults | 13 | yes, saved OLAD |
| Los Angeles Pierce College | `TUTOR` | Tutor | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Los Angeles Southwest College | `BASIC SKILLS` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Los Angeles Southwest College | `BSICKL` | Basic Skills | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Los Angeles Southwest College | `ESLCVCS` | English as a Second Language Civics | (none) |  | ESLN | English as a Second Language (ESL) | 1 | yes, saved ESLN |
| Los Angeles Southwest College | `OLD ADL` | Older Adults | (none) |  | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Los Angeles Southwest College | `PARENT` | Parenting | (none) |  | PARN | Parenting | 2 | yes, saved PARN |
| Los Angeles Trade-Technical College | `ACAD PR` | Academic Preparation | (none) |  | BSKL | Elementary and Secondary Basic Skills | 5 | yes, saved BSKL |
| Los Angeles Trade-Technical College | `ESLCVCS` | ESL Civics | (none) |  | ESLN | English as a Second Language (ESL) | 2 | yes, saved ESLN |
| Los Angeles Valley College | `ACAD PR` | Academic Preparation | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Los Angeles Valley College | `ESLCVCS` | ESL Civics | (none) |  | ESLN | English as a Second Language (ESL) | 6 | yes, saved ESLN |
| Los Angeles Valley College | `MATH NC` | Mathematics Noncredit | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Los Angeles Valley College | `OLD ADL` | Older Adults | (none) |  | OLAD | Courses for Older Adults | 8 | yes, saved OLAD |
| Los Angeles Valley College | `PARENT` | Parenting | (none) |  | PARN | Parenting | 2 | yes, saved PARN |
| Los Angeles Valley College | `TUTOR` | Assistance | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Los Medanos College | `DRONE` | Uas/Drone Operations Noncredit | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| Los Medanos College | `SPTUT` | Tutoring | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Madera College | `ST` | Supervised Tutoring | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Mendocino College | `BSK` | Basic Skills | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Mendocino College | `PEA` | Physical Education - Adaptive | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 1 | yes, saved DSPN |
| Merced College | `GED` | General Education, Noncredit | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Merced College | `GUI` | Guidance, Noncredit | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Merced College | `HLT` | Health, Noncredit | (none) |  | HLSN | Health & Safety | 1 | yes, saved HLSN |
| Merced College | `HST` | History, Noncredit | (none) |  | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| Merced College | `ICT` | Computer Information Technology, Noncredit | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| Merced College | `LANG` | Language, Noncredit | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Merced College | `MED` | Medical, Noncredit | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Merced College | `SEW` | Sewing, Noncredit | (none) |  | HMEN | Home Economics | 2 | yes, saved HMEN |
| Merced College | `SKLS` | Skills for Daily Living, Noncredit | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 1 | yes, saved DSPN |
| Merced College | `TRK` | Truck Driver Training, Noncredit | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| Merced College | `TRNG` | Training, Noncredit | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Merced College | `TUT` | Tutoring, Noncredit | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| MiraCosta College | `HSAGT` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| MiraCosta College | `HSENG` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 7 | not in the 377 |
| MiraCosta College | `HSETHN` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| MiraCosta College | `HSIFA` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 4 | not in the 377 |
| MiraCosta College | `HSMTH` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 5 | not in the 377 |
| MiraCosta College | `HSSCI` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 7 | yes, saved BSKL |
| MiraCosta College | `HSUSH` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | not in the 377 |
| MiraCosta College | `NCHAS` | (none) | (none) |  | OLAD | Courses for Older Adults | 5 | not in the 377 |
| MiraCosta College | `NCMTH` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 5 | not in the 377 |
| MiraCosta College | `NCSPC` | Noncredit Special Education Courses | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 7 | not in the 377 |
| MiraCosta College | `NCVOC` | Vocational Education | (none) |  | VOCE | Short-term Vocational | 10 | yes, saved VOCE |
| Mission College | `NCB` | Noncredit Basic Skills | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Mission College | `NCO` | Noncredit Older Adults | (none) |  | OLAD | Courses for Older Adults | 11 | yes, saved OLAD |
| Mission College | `PHT` | Pharmacy Tech | (none) |  | VOCE | Short-term Vocational | 16 | yes, saved VOCE |
| Modesto Junior College | `IIS` | Individualized Instruction and Services | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 6 | yes, saved DSPN |
| Modesto Junior College | `NURSK` | Nursing | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Modesto Junior College | `PHARM` | Pharmacy Technician | (none) |  | VOCE | Short-term Vocational | 5 | yes, saved VOCE |
| Monterey Peninsula College | `INDS` | Interdisciplinary Studies | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Moreno Valley College | `CDL` | Commercial Driver's License | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| Moreno Valley College | `SCE` | School of Continuing Education | (none) |  | OLAD | Courses for Older Adults | 6 | yes, saved OLAD |
| Mt. San Antonio College | `BSHS` | High School Basic Skills | (none) |  | BSKL | Elementary and Secondary Basic Skills | 41 | not in the 377 |
| Mt. San Antonio College | `CITZ` | Citizenship | (none) |  | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| Mt. San Antonio College | `OAD` | Older Adult | (none) |  | OLAD | Courses for Older Adults | 19 | not in the 377 |
| Mt. San Jacinto College | `CTZN` | Citizenship | (none) |  | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| Mt. San Jacinto College | `GED` | General Education Development | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Mt. San Jacinto College | `LL` | Supervised Tutoring | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Mt. San Jacinto College | `LNSK` | Learning Skills | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 3 | yes, saved DSPN |
| Napa Valley College | `ABEN` | (none) | (none) |  | ESLN | English as a Second Language (ESL) | 3 | yes, saved ESLN |
| Napa Valley College | `AGN` | (none) | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Napa Valley College | `ARTSNC` | Arts for Older Adults-Noncredit | (none) |  | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Napa Valley College | `LRNSNC` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Napa Valley College | `MATHNC` | Mathematics Skills-Noncredit | (none) |  | BSKL | Elementary and Secondary Basic Skills | 3 | yes, saved BSKL |
| Napa Valley College | `MUSINC` | Music for Older Adults-Noncredit | (none) |  | OLAD | Courses for Older Adults | 5 | yes, saved OLAD |
| Napa Valley College | `THEANC` | Theater Arts-Noncredit | (none) |  | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Napa Valley College | `YNVS` | Specialized Instruction-Noncredit | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 2 | yes, saved DSPN |
| North Orange Continuing Education | `ABED` | Adult Basic Education | (none) |  | BSKL | Elementary and Secondary Basic Skills | 18 | not in the 377 |
| North Orange Continuing Education | `BMGR` | Business Management - Noce | (none) |  | VOCE | Short-term Vocational | 26 | not in the 377 |
| North Orange Continuing Education | `BUSA` | Business Accounting | (none) |  | VOCE | Short-term Vocational | 3 | not in the 377 |
| North Orange Continuing Education | `CCTR` | (none) | (none) |  | VOCE | Short-term Vocational | 2 | not in the 377 |
| North Orange Continuing Education | `CNED` | Consumer Ed | (none) |  | OLAD | Courses for Older Adults | 2 | yes, saved OLAD |
| North Orange Continuing Education | `CONS` | (none) | (none) |  | VOCE | Short-term Vocational | 25 | yes, saved VOCE |
| North Orange Continuing Education | `CRAE` | Creative Arts | (none) |  | OLAD | Courses for Older Adults | 26 | not in the 377 |
| North Orange Continuing Education | `CRPL` | (none) | (none) |  | VOCE | Short-term Vocational | 21 | not in the 377 |
| North Orange Continuing Education | `DSSS` | Disability Support Services | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 62 | not in the 377 |
| North Orange Continuing Education | `ECED` | Early Childhood Education | (none) |  | VOCE | Short-term Vocational | 10 | yes, saved VOCE |
| North Orange Continuing Education | `EDEN` | Educational Enrichment | (none) |  | OLAD | Courses for Older Adults | 4 | not in the 377 |
| North Orange Continuing Education | `ELET` | Electrical | (none) |  | VOCE | Short-term Vocational | 28 | not in the 377 |
| North Orange Continuing Education | `FINC` | Financial | (none) |  | VOCE | Short-term Vocational | 15 | not in the 377 |
| North Orange Continuing Education | `FSRV` | Funeral Service - Noce | (none) |  | VOCE | Short-term Vocational | 5 | not in the 377 |
| North Orange Continuing Education | `IHSS` | Individual High School Subjcts | (none) |  | BSKL | Elementary and Secondary Basic Skills | 65 | not in the 377 |
| North Orange Continuing Education | `MEDO` | Medical Occupations | (none) |  | VOCE | Short-term Vocational | 8 | not in the 377 |
| North Orange Continuing Education | `MEOC` | Medical Occupations-Clerical | (none) |  | VOCE | Short-term Vocational | 19 | not in the 377 |
| North Orange Continuing Education | `MS` | Microsoft | (none) |  | VOCE | Short-term Vocational | 13 | yes, saved VOCE |
| North Orange Continuing Education | `QAMD` | Quality Assurance Medical Devices | (none) |  | VOCE | Short-term Vocational | 6 | yes, saved VOCE |
| North Orange Continuing Education | `SHOP` | (none) | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Orange Coast College | `ELL` | English Language Learning | (none) |  | ESLN | English as a Second Language (ESL) | 27 | not in the 377 |
| Orange Coast College | `PHMT` | Pharmacy Technician | (none) |  | VOCE | Short-term Vocational | 7 | yes, saved VOCE |
| Palomar College | `N ABED` | Adult Basic Education | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Palomar College | `N ART` | Noncredit Art | (none) |  | OLAD | Courses for Older Adults | 9 | yes, saved OLAD |
| Palomar College | `N BASC` | Basic Education | (none) |  | BSKL | Elementary and Secondary Basic Skills | 5 | not in the 377 |
| Palomar College | `N BUS` | Noncredit Business | (none) |  | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Palomar College | `N CTED` | Career and Technical Education | (none) |  | HLSN | Health & Safety | 2 | not in the 377 |
| Palomar College | `N CTZN` | Citizenship | (none) |  | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| Palomar College | `N ESL` | English as a Second Language | (none) |  | ESLN | English as a Second Language (ESL) | 30 | not in the 377 |
| Palomar College | `N GEOG` | Noncredit Geography | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| Palomar College | `N MATH` | Noncredit Mathematics | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Palomar College | `N MUS` | Noncredit Music | (none) |  | OLAD | Courses for Older Adults | 10 | yes, saved OLAD |
| Palomar College | `N PHOT` | Noncredit Photography | (none) |  | OLAD | Courses for Older Adults | 3 | yes, saved OLAD |
| Palomar College | `N READ` | Noncredit Reading | (none) |  | BSKL | Elementary and Secondary Basic Skills | 6 | yes, saved BSKL |
| Palomar College | `N SOC` | Noncredit Sociology | (none) |  | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Palomar College | `N WELD` | Noncredit Welding | (none) |  | VOCE | Short-term Vocational | 4 | yes, saved VOCE |
| Pasadena City College | `AHSD` | Adult High School Diploma | (none) |  | BSKL | Elementary and Secondary Basic Skills | 37 | yes, saved BSKL |
| Pasadena City College | `CHDN` | Child Development Noncredit | (none) |  | VOCE | Short-term Vocational | 4 | yes, saved VOCE |
| Pasadena City College | `EVST` | Electric Vehicle Charging Station Technician | (none) |  | VOCE | Short-term Vocational | 4 | yes, saved VOCE |
| Pasadena City College | `GRFN` | Graphic Design Noncredit | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Pasadena City College | `HLTN` | Health Noncredit | (none) |  | VOCE | Short-term Vocational | 5 | yes, saved VOCE |
| Pasadena City College | `HSE` | High School Equivalency Preparation | (none) |  | BSKL | Elementary and Secondary Basic Skills | 4 | yes, saved BSKL |
| Pasadena City College | `IMME` | Immigrant Education | (none) |  | CTZN | Citizenship for Immigrants | 3 | yes, saved CTZN |
| Pasadena City College | `LAC` | Learning Assistance | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Pasadena City College | `MAN` | Medical Assisting Noncredit | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Pasadena City College | `MATN` | Mathematics - Noncredit | (none) |  | BSKL | Elementary and Secondary Basic Skills | 4 | yes, saved BSKL |
| Pasadena City College | `OLAD` | Older Adults | (none) |  | OLAD | Courses for Older Adults | 8 | not in the 377 |
| Pasadena City College | `PAR` | Parent Education | (none) |  | PARN | Parenting | 24 | yes, saved PARN |
| Pasadena City College | `PCAN` | Personal Care Attendant NC | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Pasadena City College | `TRLN` | Translation | (none) |  | VOCE | Short-term Vocational | 4 | yes, saved VOCE |
| Porterville College | `VESL` | Vocational ESL | (none) |  | ESLN | English as a Second Language (ESL) | 4 | not in the 377 |
| Reedley College | `ST` | Supervised Tutoring | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Reedley College | `VESL` | Vocational English as a Second Language | (none) |  | ESLN | English as a Second Language (ESL) | 2 | yes, saved ESLN |
| Rio Hondo College | `NAJ` | Administration of Justice | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Rio Hondo College | `NBAS` | Basic Skills | (none) |  | BSKL | Elementary and Secondary Basic Skills | 40 | not in the 377 |
| Rio Hondo College | `NCHS` | Health and Safety | (none) |  | HLSN | Health & Safety | 2 | yes, saved HLSN |
| Rio Hondo College | `NCIT` | Citizenship | (none) |  | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| Rio Hondo College | `NCOA` | Older Adults | (none) |  | OLAD | Courses for Older Adults | 5 | yes, saved OLAD |
| Rio Hondo College | `NESL` | English as a Second Language | (none) |  | ESLN | English as a Second Language (ESL) | 8 | not in the 377 |
| Rio Hondo College | `NGBD` | Green Building | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Rio Hondo College | `NHSN` | Health Science and Nursing | (none) |  | VOCE | Short-term Vocational | 15 | yes, saved VOCE |
| Rio Hondo College | `NVOC` | Vocational | (none) |  | VOCE | Short-term Vocational | 24 | not in the 377 |
| Riverside City College | `SCE` | Senior Citizen Education | (none) |  | OLAD | Courses for Older Adults | 6 | not in the 377 |
| Saddleback College | `AEBE` | Adult Education Basic Education (Noncredit) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 8 | not in the 377 |
| Saddleback College | `CNA` | Certified Nursing Assistant (Noncredit) | (none) |  | VOCE | Short-term Vocational | 6 | not in the 377 |
| Saddleback College | `EACT` | Emeritus Accounting (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 5 | yes, saved OLAD |
| Saddleback College | `EART` | Emeritus Art (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 55 | yes, saved OLAD |
| Saddleback College | `EBIO` | Emeritus Biology (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 3 | not in the 377 |
| Saddleback College | `ECIM` | Emeritus Computer Information & Management (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 4 | yes, saved OLAD |
| Saddleback College | `EENG` | Emeritus English (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 12 | yes, saved OLAD |
| Saddleback College | `EFRN` | Emeritus French (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 3 | yes, saved OLAD |
| Saddleback College | `EFSH` | Emeritus Fashion (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 11 | yes, saved OLAD |
| Saddleback College | `EGRO` | Emeritus Gerontology (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 2 | yes, saved OLAD |
| Saddleback College | `EHEA` | Emeritus Health (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 42 | yes, saved OLAD |
| Saddleback College | `EHSC` | Emeritus Health Science (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 2 | yes, saved OLAD |
| Saddleback College | `EHSR` | Emeritus Human Services (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 3 | yes, saved OLAD |
| Saddleback College | `EHST` | Emeritus History (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 8 | yes, saved OLAD |
| Saddleback College | `EHUM` | Emeritus Humanities (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 3 | yes, saved OLAD |
| Saddleback College | `EITA` | Emeritus Italian (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 3 | yes, saved OLAD |
| Saddleback College | `EMUS` | Emeritus Music (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 10 | yes, saved OLAD |
| Saddleback College | `EPHL` | Emeritus Philosophy (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 3 | yes, saved OLAD |
| Saddleback College | `EPHO` | Emeritus Photography (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 7 | yes, saved OLAD |
| Saddleback College | `EPOL` | Emeritus Political Science (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 3 | yes, saved OLAD |
| Saddleback College | `ESPA` | Emeritus Spanish (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 3 | yes, saved OLAD |
| Saddleback College | `ETHE` | Emeritus Theatre Arts (Noncredit) | (none) |  | OLAD | Courses for Older Adults | 2 | yes, saved OLAD |
| Saddleback College | `SPS` | Special Services (Noncredit) | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 7 | not in the 377 |
| Saddleback College | `TU` | Tutoring (Noncredit) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| San Diego College of Continuing Education | `ABED` | Adult Basic Education | (none) |  | BSKL | Elementary and Secondary Basic Skills | 13 | yes, saved BSKL |
| San Diego College of Continuing Education | `AGRI` | Agriculture | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| San Diego College of Continuing Education | `ARTX` | Arts Experimental | (none) |  | OLAD | Courses for Older Adults | 3 | not in the 377 |
| San Diego College of Continuing Education | `CEMR` | Consumer Education Management of Resources | (none) |  | VOCE | Short-term Vocational | 4 | not in the 377 |
| San Diego College of Continuing Education | `CLTX` | Clothing and Textiles | (none) |  | VOCE | Short-term Vocational | 33 | yes, saved VOCE |
| San Diego College of Continuing Education | `CNCT` | Construction Crafts Technology | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| San Diego College of Continuing Education | `DIES` | (none) | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| San Diego College of Continuing Education | `ELRN` | Electronics | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| San Diego College of Continuing Education | `ENGE` | (none) | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| San Diego College of Continuing Education | `FDNT` | Foods and Nutrition | (none) |  | VOCE | Short-term Vocational | 28 | not in the 377 |
| San Diego College of Continuing Education | `HEAL` | Health Education | (none) |  | HLSN | Health & Safety | 3 | not in the 377 |
| San Diego College of Continuing Education | `HMDV` | Human Development | (none) |  | VOCE | Short-term Vocational | 27 | not in the 377 |
| San Diego College of Continuing Education | `HMID` | Housing, Maintenance and Interior Design | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| San Diego College of Continuing Education | `HSDP` | High School Diploma Program | (none) |  | BSKL | Elementary and Secondary Basic Skills | 33 | not in the 377 |
| San Diego College of Continuing Education | `HSEP` | High School Equivalency Preparation | (none) |  | BSKL | Elementary and Secondary Basic Skills | 9 | yes, saved BSKL |
| San Diego College of Continuing Education | `INDT` | Industrial Technology | (none) |  | VOCE | Short-term Vocational | 14 | yes, saved VOCE |
| San Diego College of Continuing Education | `INVS` | Investments | (none) |  | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| San Diego College of Continuing Education | `MARK` | (none) | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| San Diego College of Continuing Education | `MECT` | Mechanical Technology | (none) |  | VOCE | Short-term Vocational | 8 | yes, saved VOCE |
| San Diego College of Continuing Education | `MUSN` | Music Instrumental | (none) |  | OLAD | Courses for Older Adults | 2 | yes, saved OLAD |
| San Diego College of Continuing Education | `MUSV` | Music Vocal | (none) |  | OLAD | Courses for Older Adults | 2 | not in the 377 |
| San Diego College of Continuing Education | `OFBA` | (none) | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| San Diego College of Continuing Education | `OFSY` | Office Systems | (none) |  | VOCE | Short-term Vocational | 40 | yes, saved VOCE |
| San Diego College of Continuing Education | `PHYE` | Physical Education | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| San Diego College of Continuing Education | `PHYN` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| San Diego College of Continuing Education | `PRTG` | Printing/Graphics | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| San Diego College of Continuing Education | `SPEE` | Speech | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| San Joaquin Delta College | `ALTW` | Adaptive Learning Transition to Work | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 4 | yes, saved DSPN |
| San Joaquin Delta College | `DV ED` | Developmental Education | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| San Jose City College | `EMERGING TECHNOLOGIES (ETEC)` | Emerging Technologies | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Santa Ana College | `CTZN` | Citizenship | (none) |  | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| Santa Ana College | `HSGED` | Secondary Subjects GED | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Santa Ana College | `HSMTH` | High School Subjects - Math | (none) |  | BSKL | Elementary and Secondary Basic Skills | 15 | yes, saved BSKL |
| Santa Ana College | `HSOTH` | High School Subjects - Other | (none) |  | BSKL | Elementary and Secondary Basic Skills | 5 | yes, saved BSKL |
| Santa Ana College | `HSRDG` | High School Subjects - Reading | (none) |  | BSKL | Elementary and Secondary Basic Skills | 3 | yes, saved BSKL |
| Santa Ana College | `HSS` | High School Subjects | (none) |  | BSKL | Elementary and Secondary Basic Skills | 12 | yes, saved BSKL |
| Santa Ana College | `HSSCI` | High School Subjects - Natural Sciences | (none) |  | BSKL | Elementary and Secondary Basic Skills | 11 | yes, saved BSKL |
| Santa Ana College | `HSSOC` | High School Subjects - Social Sciences | (none) |  | BSKL | Elementary and Secondary Basic Skills | 11 | yes, saved BSKL |
| Santa Ana College | `LRN` | Learning | (none) |  | BSKL | Elementary and Secondary Basic Skills | 5 | yes, saved BSKL |
| Santa Ana College | `OAP` | Older Adults | (none) |  | OLAD | Courses for Older Adults | 8 | yes, saved OLAD |
| Santa Ana College | `PRNT` | Parent Education | (none) |  | PARN | Parenting | 9 | yes, saved PARN |
| Santa Ana College | `SAFE` | Health and Safety | (none) |  | HLSN | Health & Safety | 2 | yes, saved VOCE (the save wins) |
| Santa Ana College | `SSD` | Substantial Disabilities | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 6 | yes, saved DSPN |
| Santa Ana College | `VAUTO` | Vocational - Automotive | (none) |  | VOCE | Short-term Vocational | 7 | not in the 377 |
| Santa Ana College | `VCNST` | Vocational - Construction | (none) |  | VOCE | Short-term Vocational | 4 | yes, saved VOCE |
| Santa Ana College | `VDMA` | Vocational - Digital Media Arts | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| Santa Ana College | `VFDM` | Vocational - Fashion Design & Merchandising | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Santa Ana College | `VFOOD` | Vocational - Food | (none) |  | VOCE | Short-term Vocational | 7 | yes, saved VOCE |
| Santa Ana College | `VFPA` | Vocational - Fine Performing Arts | (none) |  | VOCE | Short-term Vocational | 21 | not in the 377 |
| Santa Ana College | `VHOSP` | Vocational - Hospitality | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Santa Ana College | `VMFG` | Vocational - Manufacturing | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Santa Barbara City College | `CNAV` | Certified Nursing Assistant | (none) |  | VOCE | Short-term Vocational | 12 | yes, saved VOCE |
| Santa Barbara City College | `CRAO` | Creative Arts Older Adults | (none) |  | OLAD | Courses for Older Adults | 68 | not in the 377 |
| Santa Barbara City College | `CREO` | Creative Writing Older Adults | (none) |  | OLAD | Courses for Older Adults | 14 | yes, saved OLAD |
| Santa Barbara City College | `CRMO` | Creative Music Older Adults | (none) |  | OLAD | Courses for Older Adults | 26 | not in the 377 |
| Santa Barbara City College | `CRTO` | Creative Theater Older Adults | (none) |  | OLAD | Courses for Older Adults | 3 | yes, saved OLAD |
| Santa Barbara City College | `CTV` | Construction Technology Vocational | (none) |  | VOCE | Short-term Vocational | 20 | yes, saved VOCE |
| Santa Barbara City College | `ECEP` | Early Childhood Education Parenting | (none) |  | PARN | Parenting | 22 | not in the 377 |
| Santa Barbara City College | `EHV` | Environmental Horticulture Vocational | (none) |  | VOCE | Short-term Vocational | 10 | not in the 377 |
| Santa Barbara City College | `GED` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 5 | not in the 377 |
| Santa Barbara City College | `GEDB` | GED Bilingual | (none) |  | BSKL | Elementary and Secondary Basic Skills | 4 | not in the 377 |
| Santa Barbara City College | `HMEC` | Home Economics | (none) |  | HMEN | Home Economics | 9 | not in the 377 |
| Santa Barbara City College | `HSCA` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 6 | yes, saved BSKL |
| Santa Barbara City College | `HSEC` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Santa Barbara City College | `HSEN` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 10 | not in the 377 |
| Santa Barbara City College | `HSHE` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Santa Barbara City College | `HSHI` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 3 | yes, saved BSKL |
| Santa Barbara City College | `HSMA` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 5 | yes, saved BSKL |
| Santa Barbara City College | `HSPD` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 10 | yes, saved BSKL |
| Santa Barbara City College | `HSPS` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Santa Barbara City College | `HSSC` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 4 | not in the 377 |
| Santa Barbara City College | `HSVA` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 4 | yes, saved BSKL |
| Santa Barbara City College | `HSWH` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |
| Santa Barbara City College | `MATNC` | (none) | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Santa Barbara City College | `TUTW` | (none) | (none) |  | VOCE | Short-term Vocational | 2 | not in the 377 |
| Santa Barbara City College | `WELO` | Wellness Older Adults | (none) |  | OLAD | Courses for Older Adults | 7 | yes, saved OLAD |
| Santa Monica College | `BCYCLE` | Bicycle Maintenance – Noncredit | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Santa Monica College | `BILING` | (none) | (none) |  | OLAD | Courses for Older Adults | 3 | yes, saved OLAD |
| Santa Monica College | `HME EC` | (none) | (none) |  | OLAD | Courses for Older Adults | 4 | yes, saved OLAD |
| Santa Monica College | `HUMREL` | (none) | (none) |  | OLAD | Courses for Older Adults | 1 | yes, saved OLAD |
| Santa Monica College | `OCC` | (none) | (none) |  | OLAD | Courses for Older Adults | 8 | not in the 377 |
| Santa Monica College | `SECRTR` | (none) | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Santa Monica College | `SST` | Sustainability Systems and Technology – Noncredit | (none) |  | VOCE | Short-term Vocational | 7 | yes, saved VOCE |
| Santa Rosa Junior College | `LL` | Lifelong Learning | (none) |  | OLAD | Courses for Older Adults | 5 | yes, saved OLAD |
| Santa Rosa Junior College | `SE` | Special Education | (none) |  | OLAD | Courses for Older Adults | 2 | not in the 377 |
| Santa Rosa Junior College | `VE` | Vocational Education | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 1 | yes, saved DSPN |
| Santiago Canyon College | `CNG` | Counseling and Guidance | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Santiago Canyon College | `CTZN` | (none) | (none) |  | CTZN | Citizenship for Immigrants | 1 | yes, saved CTZN |
| Santiago Canyon College | `HSART` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 6 | not in the 377 |
| Santiago Canyon College | `HSENG` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 23 | not in the 377 |
| Santiago Canyon College | `HSMTH` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 27 | not in the 377 |
| Santiago Canyon College | `HSOTH` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 12 | yes, saved BSKL |
| Santiago Canyon College | `HSS` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 12 | yes, saved BSKL |
| Santiago Canyon College | `HSSCI` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 11 | not in the 377 |
| Santiago Canyon College | `HSSOC` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 8 | not in the 377 |
| Santiago Canyon College | `MATHCE` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 3 | not in the 377 |
| Santiago Canyon College | `MUSCE` | (none) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Santiago Canyon College | `OAP` | Older Adults Program | (none) |  | OLAD | Courses for Older Adults | 25 | not in the 377 |
| Santiago Canyon College | `PRNT` | Child Development/Early Care Education | (none) |  | PARN | Parenting | 3 | yes, saved PARN |
| Santiago Canyon College | `SSD` | Learning Skills Handicap | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 4 | yes, saved DSPN |
| Santiago Canyon College | `VBUS` | Office Technology/ Computer Applications | (none) |  | VOCE | Short-term Vocational | 37 | not in the 377 |
| Santiago Canyon College | `VCST` | Custodial Technician | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Santiago Canyon College | `VDOG` | Vocational Dog Training | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| Santiago Canyon College | `VMED` | Vocational Medical | (none) |  | VOCE | Short-term Vocational | 33 | not in the 377 |
| Santiago Canyon College | `VRE` | Vocational Real Estate | (none) |  | VOCE | Short-term Vocational | 17 | yes, saved VOCE |
| Taft College | `TUTR` | Tutoring | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| Victor Valley College | `ADPE` | Adaptive Physical Education | (none) |  | HLSN | Health & Safety | 2 | yes, saved HLSN |
| Victor Valley College | `AENG` | English as a Second Language Noncredit | (none) |  | ESLN | English as a Second Language (ESL) | 4 | yes, saved ESLN |
| Victor Valley College | `AMUS` | Music Noncredit | (none) |  | OLAD | Courses for Older Adults | 5 | yes, saved OLAD |
| Victor Valley College | `ANUR` | Allied Health Nursing | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE |
| Victor Valley College | `CDL` | Commercial Drivers License | (none) |  | VOCE | Short-term Vocational | 13 | not in the 377 |
| Victor Valley College | `CORT` | Court Reporting | (none) |  | VOCE | Short-term Vocational | 20 | not in the 377 |
| Victor Valley College | `ENVT` | Environmental Technology | (none) |  | VOCE | Short-term Vocational | 8 | yes, saved VOCE |
| Victor Valley College | `MNLO` | Manufacturing and Logistics | (none) |  | VOCE | Short-term Vocational | 5 | yes, saved VOCE |
| Victor Valley College | `NOTR` | Notary Public | (none) |  | VOCE | Short-term Vocational | 3 | not in the 377 |
| Victor Valley College | `PHLE` | Phlebotomy | (none) |  | VOCE | Short-term Vocational | 4 | yes, saved VOCE |
| Victor Valley College | `PTS` | Physical Therapy Services | (none) |  | HLSN | Health & Safety | 2 | not in the 377 |
| West Los Angeles College | `ACAD PR` | Academic Preparation | (none) |  | BSKL | Elementary and Secondary Basic Skills | 5 | yes, saved BSKL |
| West Los Angeles College | `ESLCVCS` | English as a Second Language – Civics | (none) |  | ESLN | English as a Second Language (ESL) | 6 | yes, saved ESLN |
| West Los Angeles College | `TUTOR` | Tutoring Courses | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| West Valley College | `NCAD` | Older Adult | (none) |  | OLAD | Courses for Older Adults | 5 | yes, saved OLAD |
| West Valley College | `NCCC` | Court Reporting and Captioning | (none) |  | VOCE | Short-term Vocational | 31 | yes, saved VOCE |
| West Valley College | `NCCH` | Noncredit Chemistry | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL |
| West Valley College | `NCCS` | Noncredit Computer Science | (none) |  | VOCE | Short-term Vocational | 6 | yes, saved VOCE |
| West Valley College | `NCEL` | ESL and Citizenship (Tuition-Free) | (none) |  | ESLN | English as a Second Language (ESL) | 30 | yes, saved ESLN |
| West Valley College | `NCGO` | Google | (none) |  | VOCE | Short-term Vocational | 9 | not in the 377 |
| West Valley College | `NCID` | Noncredit Industrial Design | (none) |  | VOCE | Short-term Vocational | 2 | yes, saved VOCE |
| West Valley College | `NCLS` | Disability and Educational Support Program (Tuition-Free) | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 5 | yes, saved DSPN |
| West Valley College | `NCMA` | Mathematics (Tuition-Free) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 3 | yes, saved BSKL |
| West Valley College | `NCPE` | Adapted Physical Education | (none) |  | DSPN | Courses for Persons with Substantial Disabilities | 8 | not in the 377 |
| West Valley College | `NCPM` | Park Management (Tuition-Free) | (none) |  | VOCE | Short-term Vocational | 3 | yes, saved VOCE |
| West Valley College | `NCRL` | Real Estate (Tuition-Free) | (none) |  | VOCE | Short-term Vocational | 10 | yes, saved VOCE |
| Woodland Community College | `LEARN` | Learning Assistance | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL |

## Held back by a guard (12): the rule does not apply

| College | Code | Printed title | Common before the rule | Its source | Proposed common | COCI category | NC courses | In the 377 | Guard |
|---|---|---|---|---|---|---|---|---|---|
| Barstow Community College | `HOSP` | Hospitality Services | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE | unmapped |
| Cabrillo College | `TEST` | (none) | (none) |  | VOCE | Short-term Vocational | 1 | yes, saved VOCE | noncredit_decision |
| College of the Siskiyous | `HOSP` | Hospitality: Non-Credit | (none) |  | OLAD | Courses for Older Adults | 2 | yes, saved VOCE (the save wins) | unmapped |
| Cuyamaca College | `IS` | Interdisciplinary Studies | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL | unmapped |
| East Los Angeles College | `BSICSKL` | Basic Skills | (none) |  | BSKL | Elementary and Secondary Basic Skills | 14 | not in the 377 | unmapped |
| Long Beach City College | `FS` | Foundation Skills Development | (none) |  | BSKL | Elementary and Secondary Basic Skills | 2 | yes, saved BSKL | unmapped |
| Los Angeles Harbor College | `BSICSKL` | Basic Skills (Noncredit) | (none) |  | BSKL | Elementary and Secondary Basic Skills | 22 | yes, saved BSKL | unmapped |
| Los Angeles Pierce College | `OLD` | Older Adults | (none) |  | OLAD | Courses for Older Adults | 2 | yes, saved OLAD | noncredit_decision |
| Mt. San Jacinto College | `ABE` | Adult Basic Education | (none) |  | BSKL | Elementary and Secondary Basic Skills | 1 | yes, saved BSKL | unmapped |
| Pasadena City College | `ABE` | Adult Basic Education | (none) |  | BSKL | Elementary and Secondary Basic Skills | 3 | yes, saved BSKL | unmapped |
| Santa Ana College | `ABE` | Adult Basic Education | (none) |  | BSKL | Elementary and Secondary Basic Skills | 18 | not in the 377 | unmapped |
| Santiago Canyon College | `ABE` | Adult Basic Education | (none) |  | BSKL | Elementary and Secondary Basic Skills | 7 | yes, saved BSKL | unmapped |
