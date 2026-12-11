# The statewide VNRS move and its unfold: dry run (S793)

Sam's ruling, in session S793 on 2026-12-11, confirms the moves approved 2026-12-10 and the unfold rule himself. Nothing here is applied. The code moves file as `kb/migrations/2026-12-11_s793_subjects_vnrs_moves.sql`; the unfold applies in a follow-up PR after review and a fresh read (`fresh_read.sql`). Local subject codes never change.

## Counts

- codes moved: 25
- credit courses under them: 260
- courses in folds of another discipline: 125
- merge pointers to drop: 35
- folds moved whole: 7
- folds retired: 0
- folds left smaller: 38
- fates: exempt 24, held 21, stays 135, unfold 80
- unfold operations: split 20, unmerge 22, whole fold move 13, whole move 10

## Gates

- V2_new_ids_unique_and_free: pass
- V3_prefix_is_the_new_code: pass
- V5_one_member_one_fate: pass
- V6_no_exempt_fold_touched: pass
- V7_local_codes_unchanged: pass

## Code moves (25)

| College | Local code | Printed title | Class | Was | Band |
|---|---|---|---|---|---|
| Antelope Valley College | VN | Vocational Nursing | CLEAR | NRSR | credit |
| Bakersfield College | VNRS | Vocational Nursing | CLEAR | NRSR | credit |
| Chaffey College | NURVN | Nursing: Vocational | CLEAR | NRSR | credit |
| City College of San Francisco | VOCN | Vocational Nursing - Licensed | CLEAR | NRSR | credit |
| College of the Desert | NVN | Nursing, Vocational | CLEAR | NRSR | credit |
| College of the Desert | VN | Vocational Nursing | CLEAR | NRSR | credit |
| Copper Mountain College | VN | Vocational Nursing | CLEAR | NRSR | credit |
| Crafton Hills College | VNUR/N | Vocational Nursing (Noncredit) | CLEAR | none | whole |
| Crafton Hills College | VNUR | Vocational Nursing | CLEAR | none | whole |
| Cuesta College | LVN | Licensed Vocational Nursing | CLEAR | NRSR | credit |
| Imperial Valley College | VN | Nursing: Vocational | CLEAR | NRSR | credit |
| Lassen College | VN | Licensed Vocational Nursing | CLEAR | NRSR | credit |
| Long Beach City College | VN | Nursing, Vocational Nursing | CLEAR | NRSR | credit |
| Los Medanos College | VONUR | Nursing - Vocational | CLEAR | NRSR | credit |
| Madera College | LVN | Licensed Vocational Nursing | CLEAR | NRSR | credit |
| Mendocino College | LVN | Licensed Vocational Nursing | CLEAR | NRSR | credit |
| Merced College | VOCN | Vocational Nursing | CLEAR | NRSR | credit |
| Modesto Junior College | VOCNR | Nursing | MIXED | NRSR | credit |
| Porterville College | VNRS | Vocational Nursing | CLEAR | NRSR | credit |
| Rio Hondo College | VN | Nursing-Vocational | CLEAR | NRSR | credit |
| Riverside City College | NVN | Nursing LVN | CLEAR | NRSR | credit |
| Sacramento City College | VN | Vocational Nursing | CLEAR | NRSR | credit |
| Santa Barbara City College | VN | Vocational Nursing | CLEAR | NRSR | credit |
| Shasta College | VOCN | Vocational Nursing | CLEAR | NRSR | credit |
| Southwestern College | VN | Vocational Nursing | CLEAR | NRSR | credit |

## Courses in folds of another discipline

| College | Course | Title | Own id | Fold (root) | Fold discipline | Members | Fate | Why |
|---|---|---|---|---|---|---:|---|---|
| City College of San Francisco | VOCN 41D | Pharmacology | NRSR M1298 | NRSR M1298 | Nursing | 6 | exempt | pinned ready (NRSR M1298) |
| City College of San Francisco | VOCN 43B | Maternity Nursing | NRSR M1169 | NRSR M1169 | Nursing | 12 | exempt | pinned ready (NRSR M1169) |
| City College of San Francisco | VOCN 43C | Pediatric Nursing | NRSR M1175 | NRSR M1175 | Nursing | 22 | exempt | top-500 (NRSR M1175) |
| City College of San Francisco | VOCN 51D | Pharmacology | DENT M1105 | DENT M1105 | Dental Technology | 32 | exempt | C-ID/CCN on the fold (promotions.json: DENT M1105) |
| City College of San Francisco | VOCN 53A | Maternity and Pediatrics | VNRS M10DS | NRSR M1169 | Nursing | 12 | exempt | pinned ready (NRSR M1169) |
| Imperial Valley College | VN 114 | Pharmacology I | NRSR M1128 | NRSR M1128 | Nursing | 17 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: NRSR M1128) |
| Imperial Valley College | VN 124 | Pharmacology II | NRSR M1136 | NRSR M1136 | Nursing | 19 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: NRSR M1136) |
| Lassen College | VN 50 | Pharmacology | NRSR M1298 | NRSR M1298 | Nursing | 6 | exempt | pinned ready (NRSR M1298) |
| Lassen College | VN 57 | Maternity Nursing | NRSR M1169 | NRSR M1169 | Nursing | 12 | exempt | pinned ready (NRSR M1169) |
| Lassen College | VN 58 | Pediatric Nursing | NRSR M1175 | NRSR M1175 | Nursing | 22 | exempt | top-500 (NRSR M1175) |
| Long Beach City College | VN 225 | Pharmacology | DENT M1105 | DENT M1105 | Dental Technology | 32 | exempt | C-ID/CCN on the fold (promotions.json: DENT M1105) |
| Los Medanos College | VONUR 13 | Maternity Nursing Care Management & Interventions | NRSR M10TA | NRSR M1169 | Nursing | 12 | exempt | pinned ready (NRSR M1169) |
| Madera College | LVN 113 | Pharmacology | NRSR M1298 | NRSR M1298 | Nursing | 6 | exempt | pinned ready (NRSR M1298) |
| Madera College | LVN 140 | Pharmacology | DENT M1105 | DENT M1105 | Dental Technology | 32 | exempt | C-ID/CCN on the fold (promotions.json: DENT M1105) |
| Madera College | LVN 200 | Medication Calculations | HLTH M1053 | HLTH M1053 | Health | 16 | exempt | pinned ready (HLTH M1053) |
| Modesto Junior College | VOCNR 309 | VN Maternal Newborn Nursing | NRSR M11ON | NRSR M1177 | Nursing | 13 | exempt | pinned ready (NRSR M1177) |
| Modesto Junior College | VOCNR 310 | VN Maternal Newborn Clinical | VNRS M10CK | NRSR M1177 | Nursing | 13 | exempt | pinned ready (NRSR M1177) |
| Rio Hondo College | VN 73 | Basic Pharmacology | HEIT M1014 | HEIT M1014 | Health Information Technology | 8 | exempt | pinned ready (HEIT M1014) |
| Riverside City College | NVN 43 | Intermediate Concepts of Vocational Nursing - Maternity and Pediatrics | NRSR M11AK | NRSR M1169 | Nursing | 12 | exempt | pinned ready (NRSR M1169) |
| Santa Barbara City College | VN 165 | Medical Surgical Nursing I | NRSR M1125 | NRSR M1125 | Nursing | 16 | exempt | top-500 (NRSR M1125) |
| Santa Barbara City College | VN 166 | Medical Surgical Nursing II | NRSR M1133 | NRSR M1133 | Nursing | 17 | exempt | top-500 (NRSR M1133) |
| Santa Barbara City College | VN 172 | Maternal Newborn Nursing | NRSR M1168 | NRSR M1081 | Nursing | 21 | exempt | pinned ready (NRSR M1081) |
| Shasta College | VOCN 160 | Foundations of Nursing Practice | NRSR M1100 | NRSR M1100 | Nursing | 5 | exempt | pinned ready (NRSR M1100) |
| Southwestern College | VN 30 | INTRODUCTION TO PHARMACOLOGY | NRSR M1152 | NRSR M1152 | Nursing | 8 | exempt | C-ID/CCN on the fold (promotions.json: NRSR M1152) |
| Bakersfield College | VNRS B79 | Intermediate Medical Surgical Nursing | NRSR M1147 | NRSR M1147 | Nursing | 13 | held | top-500 unknown: 13 colleges, not on the known list |
| Bakersfield College | VNRS B89 | Advanced Medical Surgical Nursing | NRSR M1023 | NRSR M1023 | Nursing | 14 | held | top-500 unknown: 13 colleges, not on the known list |
| Chaffey College | NURVN 409 | Intermediate Medical Surgical Nursing | NRSR M1147 | NRSR M1147 | Nursing | 13 | held | top-500 unknown: 13 colleges, not on the known list |
| Chaffey College | NURVN 411 | Advanced Medical Surgical Nursing | NRSR M1023 | NRSR M1023 | Nursing | 14 | held | top-500 unknown: 13 colleges, not on the known list |
| Chaffey College | NURVN 414 | Acute Care Nursing Assistant: Vocational Nursing Foundations | NRSR M10FG | NRSR M1011 | Nursing | 9 | held | top-500 unknown: 7 colleges, not on the known list |
| City College of San Francisco | VOCN 24 | Home Health Aide | NRSR M1028 | NRSR M1028 | Nursing | 27 | held | top-500 unknown: 24 colleges, not on the known list |
| City College of San Francisco | VOCN 25 | Nurse Assistant/Acute Care | HLTH M10CK | NRSR M1011 | Nursing | 9 | held | top-500 unknown: 7 colleges, not on the known list |
| City College of San Francisco | VOCN 42D | Mental Health Nursing | NRSR M1113 | NRSR M1113 | Nursing | 16 | held | top-500 unknown: 14 colleges, not on the known list |
| City College of San Francisco | VOCN 43D | Advanced Medical Surgical Nursing | NRSR M1023 | NRSR M1023 | Nursing | 14 | held | top-500 unknown: 13 colleges, not on the known list |
| College of the Desert | NVN 30 | Vocational Nursing Care of Clients in Special Populations | NRSR M10RQ | PSYC M1119 | Psychology | 13 | held | top-500 unknown: 11 colleges, not on the known list |
| Long Beach City College | VN 216 | Home Health Aide | NRSR M1028 | NRSR M1028 | Nursing | 27 | held | top-500 unknown: 24 colleges, not on the known list |
| Long Beach City College | VN 240 | Mental Health Nursing | NRSR M1113 | NRSR M1113 | Nursing | 16 | held | top-500 unknown: 14 colleges, not on the known list |
| Los Medanos College | VONUR 15 | Leadership & Ethics | VNRS M10CY | CRIM M1225 | Administration of Justice | 7 | held | top-500 unknown: 5 colleges, not on the known list |
| Los Medanos College | VONUR 18 | Pharmacology III | NRSR M1141 | NRSR M1141 | Nursing | 5 | held | top-500 unknown: 5 colleges, not on the known list |
| Madera College | LVN 100 | Foundations of Nursing | NRSR M1099 | NRSR M1098 | Nursing | 15 | held | top-500 unknown: 12 colleges, not on the known list |
| Merced College | VOCN 40 | Foundations of Nursing | NRSR M1099 | NRSR M1098 | Nursing | 15 | held | top-500 unknown: 12 colleges, not on the known list |
| Porterville College | VNRS P070 | Fundamental Concepts of Vocational Nursing Practice | NRSR M10ZE | NRSR M1289 | Nursing | 9 | held | top-500 unknown: 5 colleges, not on the known list |
| Santa Barbara City College | VN 168 | Mental Health Nursing | NRSR M1113 | NRSR M1113 | Nursing | 16 | held | top-500 unknown: 14 colleges, not on the known list |
| Santa Barbara City College | VN 170 | Medical Surgical Nursing III | NRSR M1140 | NRSR M1140 | Nursing | 16 | held | top-500 unknown: 15 colleges, not on the known list |
| Santa Barbara City College | VN 171 | Medical Surgical Nursing IV | NRSR M1155 | NRSR M1155 | Nursing | 6 | held | top-500 unknown: 6 colleges, not on the known list |
| Southwestern College | VN 251 | LEADERSHIP | BUSI M1381 | BUSI M1381 | Business | 8 | held | top-500 unknown: 8 colleges, not on the known list |
| Antelope Valley College | VN 119 | Fundamentals of Patient Care for Vocational Nurses | VNRS M10BP | NRSR M1112 | Nursing | 5 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Bakersfield College | VNRS B67 | Principles of Pharmacology | DENT M1106 | DENT M1106 | Dental Technology | 2 | unfold | fold is Dental Technology, the move makes it Licensed Vocational Nursing |
| Bakersfield College | VNRS B79L | Intermediate Medical Surgical Nursing Lab | NRSR M1144 | NRSR M1144 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Bakersfield College | VNRS B84 | Maternal Child Pharmacology | VNRS M10BX | NRSR M1253 | Nursing | 5 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Bakersfield College | VNRS B88 | Maternal Child Nursing | NRSR M1057 | NRSR M1057 | Nursing | 21 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Bakersfield College | VNRS B88L | Maternal Child Nursing Lab | NRSR M10UQ | NRSR M1258 | Nursing | 8 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Bakersfield College | VNRS B89L | Advanced Medical Surgical Nursing Lab | NRSR M1021 | NRSR M1021 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Chaffey College | NURVN 403 | Fundamentals of Nursing | NRSR M1102 | NRSR M1101 | Nursing | 42 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Chaffey College | NURVN 403L | Fundamentals of Nursing Laboratory | NRSR M11EN | NRSR M1272 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Chaffey College | NURVN 405 | Beginning Medical Surgical Nursing | NRSR M1043 | NRSR M1043 | Nursing | 4 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Chaffey College | NURVN 421 | Maternal and Child Health Nursing | NRSR M10UM | NRSR M1057 | Nursing | 21 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Chaffey College | NURVN 421L | Maternal and Child Health Nursing Lab | NRSR M10UK | NRSR M1258 | Nursing | 8 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| City College of San Francisco | VOCN 25A | Professional Practice Preparation and Certification | HTEC M1045 | HTEC M1045 | Health Care Ancillaries | 2 | unfold | fold is Health Care Ancillaries, the move makes it Licensed Vocational Nursing |
| City College of San Francisco | VOCN 41A | Fundamentals of Vocational Nursing | NRSR M1105 | NRSR M1105 | Nursing | 4 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| City College of San Francisco | VOCN 41B | Basic Medical/Surgical Nursing | NRSR M1041 | NRSR M1041 | Nursing | 4 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| City College of San Francisco | VOCN 51A | Fundamentals of Nursing | NRSR M1102 | NRSR M1101 | Nursing | 42 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| City College of San Francisco | VOCN 51B | Basic Medical/Surgical Nursing | NRSR M1041 | NRSR M1041 | Nursing | 4 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Imperial Valley College | VN 130 | Common Health Problems II | VNRS M10CO | NRSR M1227 | Nursing | 8 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Imperial Valley College | VN 240 | Intravenous Therapy Techniques | VNRS M1015 | HLTH M1157 | Health | 18 | unfold | fold is Health, the move makes it Licensed Vocational Nursing |
| Lassen College | VN 51 | Nursing Fundamentals | NRSR M1101 | NRSR M1101 | Nursing | 42 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Lassen College | VN 52 | Clinical Lab 1 | RADT M1001 | RADT M1001 | Radiological Technology | 3 | unfold | fold is Radiological Technology, the move makes it Licensed Vocational Nursing |
| Lassen College | VN 54 | Clinical Lab II | VNRS M10CE | NRSR M1003 | Nursing | 4 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Lassen College | VN 56 | Clinical Lab III | VNRS M10CG | NRSR M1007 | Nursing | 4 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Lassen College | VN 59 | IV Therapy & Blood Withdrawal | VNRS M1022 | HLTH M1157 | Health | 18 | unfold | fold is Health, the move makes it Licensed Vocational Nursing |
| Lassen College | VN 60 | Comprehensive Nursing Review | VNRS M10CQ | DENT M1119 | Dental Technology | 5 | unfold | fold is Dental Technology, the move makes it Licensed Vocational Nursing |
| Long Beach City College | VN 215 | Fundamentals of Nursing | NRSR M1102 | NRSR M1101 | Nursing | 42 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Long Beach City College | VN 222 | Intravenous Therapy & Blood Withdrawal | HLTH M1048 | HLTH M1157 | Health | 18 | unfold | fold is Health, the move makes it Licensed Vocational Nursing |
| Long Beach City College | VN 230 | Common Health Deviations 1 | VNRS M10DZ | NRSR M1290 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Long Beach City College | VN 230L | Common Health Deviations 1 Lab | VNRS M10EA | NRSR M1291 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Long Beach City College | VN 235 | Common Health Deviations 2 | VNRS M10EB | NRSR M1292 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Long Beach City College | VN 235L | Common Health Deviations 2 Lab | VNRS M10EC | NRSR M1293 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Long Beach City College | VN 245 | Maternal-Infant Nursing | VNRS M10DJ | NRSR M1253 | Nursing | 5 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Long Beach City College | VN 245L | Maternal-Infant Nursing Lab | VNRS M10DI | NRSR M1258 | Nursing | 8 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Long Beach City College | VN 255 | Common Health Deviations 3 | VNRS M10ED | NRSR M1294 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Long Beach City College | VN 255L | Common Health Deviations 3 Lab | VNRS M10EE | NRSR M1295 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Los Medanos College | VONUR 17 | Family Centered Nursing Practice | NRSR M10UE | NRSR M1240 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Los Medanos College | VONUR 19 | VN Pediatric Nursing Care Management | NRSR M10TD | NRSR M1248 | Nursing | 3 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Los Medanos College | VONUR 20 | Drug Dosage Calculations for Health Occupations | VNRS M10BN | NRSR M1296 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Los Medanos College | VONUR 30 | IV Therapy/ Blood Withdrawal | VNRS M1022 | HLTH M1157 | Health | 18 | unfold | fold is Health, the move makes it Licensed Vocational Nursing |
| Los Medanos College | VONUR 5 | Fundamentals of Vocational Nursing | NRSR M1105 | NRSR M1105 | Nursing | 4 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Los Medanos College | VONUR 6 | Fundamentals of Vocational Nursing Practice | VOCE M1001 | VOCE M1001 | Vocational | 2 | unfold | fold is Vocational, the move makes it Licensed Vocational Nursing |
| Los Medanos College | VONUR 8 | Medical Terminology for Healthcare Occupations | HTEC M10IP | HTEC M1108 | Health Care Ancillaries | 2 | unfold | fold is Health Care Ancillaries, the move makes it Licensed Vocational Nursing |
| Madera College | LVN 111 | Fundamentals of Nursing Practice | NRSR M1103 | NRSR M1103 | Nursing | 5 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Madera College | LVN 120 | Nursing Guidance I | NRSR M1107 | NRSR M1107 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Madera College | LVN 121 | Nursing Guidance II | NRSR M1108 | NRSR M1108 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Madera College | LVN 122 | Nursing Guidance III | NRSR M1109 | NRSR M1109 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Madera College | LVN 210 | Intravenous Therapy/Blood Withdrawal | HLTH M1048 | HLTH M1157 | Health | 18 | unfold | fold is Health, the move makes it Licensed Vocational Nursing |
| Merced College | VOCN 42 | Principles and Practices of Nursing Care | NRSR M1054 | NRSR M1054 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Merced College | VOCN 44 | Principles and Practices of Nursing Care | NRSR M1054 | NRSR M1054 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Merced College | VOCN 47A | Nursing Guidance I | NRSR M1107 | NRSR M1107 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Merced College | VOCN 47B | Nursing Guidance II | NRSR M1108 | NRSR M1108 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Merced College | VOCN 47C | Nursing Guidance III | NRSR M1109 | NRSR M1109 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Merced College | VOCN 48 | Intravenous Therapy/Blood Withdrawal | HLTH M1048 | HLTH M1157 | Health | 18 | unfold | fold is Health, the move makes it Licensed Vocational Nursing |
| Modesto Junior College | VOCNR 300 | Introduction to Vocational Nursing | NRSR M1151 | NRSR M1151 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Modesto Junior College | VOCNR 301 | Vocational Nursing Fundamentals | NRSR M11FA | NRSR M1105 | Nursing | 4 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Modesto Junior College | VOCNR 304 | VN Gerontological Nursing | NRSR M11FO | NRSR M1274 | Nursing | 4 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Modesto Junior College | VOCNR 305 | VN Intermediate Medical Surgical | SURG M10BB | SURG M1006 | Surgical Technology | 2 | unfold | fold is Surgical Technology, the move makes it Licensed Vocational Nursing |
| Modesto Junior College | VOCNR 306 | VN Intermediate Medical Surgical Clinical | SURG M10AW | SURG M1006 | Surgical Technology | 2 | unfold | fold is Surgical Technology, the move makes it Licensed Vocational Nursing |
| Modesto Junior College | VOCNR 308 | Nutrition for Nursing | NRSR M1173 | NRSR M1173 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Modesto Junior College | VOCNR 311 | VN Pediatric Nursing | NRSR M11QA | NRSR M1248 | Nursing | 3 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Modesto Junior College | VOCNR 312 | VN Pediatric Clinical | VNRS M10CL | NRSR M1248 | Nursing | 3 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Modesto Junior College | VOCNR 313 | VN Advanced Medical Surgical Nursing | NRSR M10KM | NRSR M1229 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Modesto Junior College | VOCNR 314 | VN Advanced Medical Surgical Clinical | SURG M10AG | NRSR M1229 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Porterville College | VNRS P073 | Concepts of Vocational Nursing Care Across the Lifespan | NRSR M10ET | NRSR M1010 | Nursing | 9 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Rio Hondo College | VN 83 | Applied Pharmacology | HTEC M1014 | HTEC M1014 | Health Care Ancillaries | 3 | unfold | fold is Health Care Ancillaries, the move makes it Licensed Vocational Nursing |
| Riverside City College | NVN 42A | Nursing Learning Laboratory | NRSR M1156 | NRSR M1156 | Nursing | 22 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Riverside City College | NVN 42B | Nursing Learning Laboratory | NRSR M1156 | NRSR M1156 | Nursing | 22 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Riverside City College | NVN 42C | Nursing Learning Laboratory | NRSR M1156 | NRSR M1156 | Nursing | 22 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Riverside City College | NVN 44A | Nursing Learning Laboratory | NRSR M1156 | NRSR M1156 | Nursing | 22 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Riverside City College | NVN 44B | Nursing Learning Laboratory | NRSR M1156 | NRSR M1156 | Nursing | 22 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Riverside City College | NVN 44C | Nursing Learning Laboratory | NRSR M1156 | NRSR M1156 | Nursing | 22 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Riverside City College | NVN 55A | Vocational Nursing Practice and Nutrition Across the Lifespan | NRSR M10EY | NRSR M1010 | Nursing | 9 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Sacramento City College | VN 150 | Intravenous Therapy and Blood Withdrawal | NRSR M1044 | HLTH M1157 | Health | 18 | unfold | fold is Health, the move makes it Licensed Vocational Nursing |
| Santa Barbara City College | VN 161 | Fundamentals for Nursing Practice | VNRS M10DD | NRSR M1103 | Nursing | 5 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Southwestern College | VN 10 | FUNDAMENTALS OF NURSING | NRSR M1102 | NRSR M1101 | Nursing | 42 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Southwestern College | VN 103L | VOCATIONAL NURSING LABORATORY I | NRSR M1124 | NRSR M1124 | Nursing | 2 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Southwestern College | VN 250 | MATERNAL-CHILD-ADULT HEALTH | VNRS M10AT | NRSR M1057 | Nursing | 21 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Southwestern College | VN 250L | MATERNAL-CHILD-ADULT HEALTH - VOCATIONAL NURSING LABORATORY III | VNRS M10AS | NRSR M1212 | Nursing | 3 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Southwestern College | VN 8 | FUNDAMENTALS OF NURSING (CNA) | VNRS M10CM | NRSR M1101 | Nursing | 42 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |
| Southwestern College | VN 9 | FUNDAMENTALS OF NURSING (HHA) | VNRS M10DA | NRSR M1101 | Nursing | 42 | unfold | fold is Nursing, the move makes it Licensed Vocational Nursing |

## Unfold operations

| Op | Id | New id | How | Courses |
|---|---|---|---|---|
| whole fold move | NRSR M1054 | VNRS M1054 | kept number | Merced College VOCN 42; Merced College VOCN 44 |
| whole fold move | NRSR M1107 | VNRS M1107 | kept number | Madera College LVN 120; Merced College VOCN 47A |
| whole fold move | NRSR M1108 | VNRS M1108 | kept number | Madera College LVN 121; Merced College VOCN 47B |
| whole fold move | NRSR M1109 | VNRS M1109 | kept number | Madera College LVN 122; Merced College VOCN 47C |
| whole fold move | NRSR M10KM | VNRS M10KM | kept number | Modesto Junior College VOCNR 313 |
| whole fold move | NRSR M1229 | VNRS M1229 | kept number |  |
| whole fold move | SURG M10AG | VNRS M10ER | gap-filled | Modesto Junior College VOCNR 314 |
| whole fold move | NRSR M10TD | VNRS M10TD | kept number | Los Medanos College VONUR 19 |
| whole fold move | NRSR M11QA | VNRS M11QA | kept number | Modesto Junior College VOCNR 311 |
| whole fold move | NRSR M1248 | VNRS M1248 | kept number |  |
| whole fold move | SURG M1006 | VNRS M1031 | gap-filled |  |
| whole fold move | SURG M10AW | VNRS M10ES | gap-filled | Modesto Junior College VOCNR 306 |
| whole fold move | SURG M10BB | VNRS M10ET | gap-filled | Modesto Junior College VOCNR 305 |
| split | DENT M1106 | VNRS M1106 | kept number | Bakersfield College VNRS B67 |
| split | HLTH M1048 | VNRS M1048 | kept number | Long Beach City College VN 222; Madera College LVN 210; Merced College VOCN 48 |
| split | HTEC M1014 | VNRS M1032 | gap-filled | Rio Hondo College VN 83 |
| split | HTEC M1045 | VNRS M1045 | kept number | City College of San Francisco VOCN 25A |
| whole move | HTEC M10IP | VNRS M10IP | kept number | Los Medanos College VONUR 8 |
| split | NRSR M1021 | VNRS M1033 | gap-filled | Bakersfield College VNRS B89L |
| split | NRSR M1041 | VNRS M1041 | kept number | City College of San Francisco VOCN 41B; City College of San Francisco VOCN 51B |
| split | NRSR M1043 | VNRS M1043 | kept number | Chaffey College NURVN 405 |
| split | NRSR M1044 | VNRS M1044 | kept number | Sacramento City College VN 150 |
| split | NRSR M1057 | VNRS M1057 | kept number | Bakersfield College VNRS B88 |
| whole move | NRSR M10ET | VNRS M10EU | gap-filled | Porterville College VNRS P073 |
| whole move | NRSR M10EY | VNRS M10EY | kept number | Riverside City College NVN 55A |
| whole move | NRSR M10UE | VNRS M10UE | kept number | Los Medanos College VONUR 17 |
| whole move | NRSR M10UK | VNRS M10UK | kept number | Chaffey College NURVN 421L |
| whole move | NRSR M10UM | VNRS M10UM | kept number | Chaffey College NURVN 421 |
| whole move | NRSR M10UQ | VNRS M10UQ | kept number | Bakersfield College VNRS B88L |
| split | NRSR M1101 | VNRS M1101 | kept number | Lassen College VN 51 |
| split | NRSR M1102 | VNRS M1102 | kept number | Chaffey College NURVN 403; City College of San Francisco VOCN 51A; Long Beach City College VN 215; Southwestern College VN 10 |
| split | NRSR M1103 | VNRS M1103 | kept number | Madera College LVN 111 |
| split | NRSR M1105 | VNRS M1105 | kept number | City College of San Francisco VOCN 41A; Los Medanos College VONUR 5 |
| split | NRSR M1124 | VNRS M1124 | kept number | Southwestern College VN 103L |
| split | NRSR M1144 | VNRS M1144 | kept number | Bakersfield College VNRS B79L |
| split | NRSR M1151 | VNRS M1151 | kept number | Modesto Junior College VOCNR 300 |
| split | NRSR M1156 | VNRS M1156 | kept number | Riverside City College NVN 42A; Riverside City College NVN 42B; Riverside City College NVN 42C; Riverside City College NVN 44A; Riverside City College NVN 44B; Riverside City College NVN 44C |
| split | NRSR M1173 | VNRS M1173 | kept number | Modesto Junior College VOCNR 308 |
| whole move | NRSR M11EN | VNRS M11EN | kept number | Chaffey College NURVN 403L |
| whole move | NRSR M11FA | VNRS M11FA | kept number | Modesto Junior College VOCNR 301 |
| whole move | NRSR M11FO | VNRS M11FO | kept number | Modesto Junior College VOCNR 304 |
| split | RADT M1001 | VNRS M1034 | gap-filled | Lassen College VN 52 |
| unmerge | VNRS M1015 |  |  | Imperial Valley College VN 240 |
| unmerge | VNRS M1022 |  |  | Lassen College VN 59; Los Medanos College VONUR 30 |
| unmerge | VNRS M10AS |  |  | Southwestern College VN 250L |
| unmerge | VNRS M10AT |  |  | Southwestern College VN 250 |
| unmerge | VNRS M10BN |  |  | Los Medanos College VONUR 20 |
| unmerge | VNRS M10BP |  |  | Antelope Valley College VN 119 |
| unmerge | VNRS M10BX |  |  | Bakersfield College VNRS B84 |
| unmerge | VNRS M10CE |  |  | Lassen College VN 54 |
| unmerge | VNRS M10CG |  |  | Lassen College VN 56 |
| unmerge | VNRS M10CM |  |  | Southwestern College VN 8 |
| unmerge | VNRS M10CO |  |  | Imperial Valley College VN 130 |
| unmerge | VNRS M10CQ |  |  | Lassen College VN 60 |
| unmerge | VNRS M10DA |  |  | Southwestern College VN 9 |
| unmerge | VNRS M10DD |  |  | Santa Barbara City College VN 161 |
| unmerge | VNRS M10DI |  |  | Long Beach City College VN 245L |
| unmerge | VNRS M10DJ |  |  | Long Beach City College VN 245 |
| unmerge | VNRS M10DZ |  |  | Long Beach City College VN 230 |
| unmerge | VNRS M10EA |  |  | Long Beach City College VN 230L |
| unmerge | VNRS M10EB |  |  | Long Beach City College VN 235 |
| unmerge | VNRS M10EC |  |  | Long Beach City College VN 235L |
| unmerge | VNRS M10ED |  |  | Long Beach City College VN 255 |
| unmerge | VNRS M10EE |  |  | Long Beach City College VN 255L |
| split | VOCE M1001 | VNRS M1035 | gap-filled | Los Medanos College VONUR 6 |

## Folds the unfold touches

| Root | Before | After | Fate | Articulations | Curation fields |
|---|---:|---:|---|---:|---|
| DENT M1106 | 2 | 1 | left smaller | 0 |  |
| DENT M1119 | 5 | 4 | left smaller | 0 | unified_title |
| HLTH M1157 | 18 | 11 | left smaller | 0 | unified_title |
| HTEC M1014 | 3 | 2 | left smaller | 0 |  |
| HTEC M1045 | 2 | 1 | left smaller | 0 |  |
| HTEC M1108 | 2 | 1 | left smaller | 0 | unified_title |
| NRSR M1003 | 4 | 3 | left smaller | 0 | unified_title |
| NRSR M1007 | 4 | 3 | left smaller | 0 | unified_title |
| NRSR M1010 | 9 | 7 | left smaller | 0 | unified_title |
| NRSR M1021 | 2 | 1 | left smaller | 0 |  |
| NRSR M1041 | 4 | 2 | left smaller | 0 |  |
| NRSR M1043 | 4 | 3 | left smaller | 3 |  |
| NRSR M1054 | 2 | 0 | moved whole | 0 |  |
| NRSR M1057 | 21 | 18 | left smaller | 0 | unified_title |
| NRSR M1101 | 42 | 35 | left smaller | 1 | unified_title |
| NRSR M1103 | 5 | 3 | left smaller | 0 | unified_title |
| NRSR M1105 | 4 | 1 | left smaller | 0 | unified_title |
| NRSR M1107 | 2 | 0 | moved whole | 0 |  |
| NRSR M1108 | 2 | 0 | moved whole | 0 |  |
| NRSR M1109 | 2 | 0 | moved whole | 0 |  |
| NRSR M1112 | 5 | 4 | left smaller | 0 | unified_title |
| NRSR M1124 | 2 | 1 | left smaller | 0 |  |
| NRSR M1144 | 2 | 1 | left smaller | 0 |  |
| NRSR M1151 | 2 | 1 | left smaller | 0 |  |
| NRSR M1156 | 22 | 16 | left smaller | 0 |  |
| NRSR M1173 | 2 | 1 | left smaller | 0 |  |
| NRSR M1212 | 3 | 2 | left smaller | 0 | unified_title |
| NRSR M1227 | 8 | 7 | left smaller | 0 | unified_title |
| NRSR M1229 | 2 | 0 | moved whole | 0 | unified_title |
| NRSR M1240 | 2 | 1 | left smaller | 0 | unified_title |
| NRSR M1248 | 3 | 0 | moved whole | 0 | unified_title |
| NRSR M1253 | 5 | 3 | left smaller | 0 | unified_title |
| NRSR M1258 | 8 | 5 | left smaller | 0 | unified_title |
| NRSR M1272 | 2 | 1 | left smaller | 0 | unified_title |
| NRSR M1274 | 4 | 3 | left smaller | 0 | unified_title |
| NRSR M1290 | 2 | 1 | left smaller | 0 | unified_title |
| NRSR M1291 | 2 | 1 | left smaller | 0 | unified_title |
| NRSR M1292 | 2 | 1 | left smaller | 0 | unified_title |
| NRSR M1293 | 2 | 1 | left smaller | 0 | unified_title |
| NRSR M1294 | 2 | 1 | left smaller | 0 | unified_title |
| NRSR M1295 | 2 | 1 | left smaller | 0 | unified_title |
| NRSR M1296 | 2 | 1 | left smaller | 0 | unified_title |
| RADT M1001 | 3 | 2 | left smaller | 0 |  |
| SURG M1006 | 2 | 0 | moved whole | 0 | unified_title |
| VOCE M1001 | 2 | 1 | left smaller | 0 |  |

## The apply (follow-up PR), in one cron window

1. Run `fresh_read.sql` and save the value; the apply refuses when a live row differs from the overlay.
2. Drop the merge pointers listed in plan.json (a migration with a backup of each row), re-key the whole moves, write the splits' new records, and stamp `awaiting_remint` on each pulled course's record.
3. Register alias_map.json in kb/alias_chain.py ALIAS_MAPS in the same commit; run kb/_post_apply_chain.py (promotions re-key) and the era-keyed flag builders; re-key kb_curation with supabase-rekey.yml.
4. Rebuild #coci-lookup and the re-mint blast radius after the merge.
