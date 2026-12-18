# The Batch-1 content remint: the plan and its apply (2026-12-18)

COBIx, 2026-12-18, relayed by Sam in session S839: the Batch-1 discipline gate is cleared, the remint runs with the live disciplines, the seven splits by discipline and the Electricity/Electronics cross-list rule. Written by `kb/_content_remint_apply.py`; the dry run beside it is `kb/_content_remint.py`.

## Gates

- **V0_split_cards_stand**: pass
- **P0_not_applied**: pass
- **V1_each_member_in_one_part**: pass
- **V1b_one_discipline_per_part**: pass
- **V2_new_ids_unique_and_free**: pass
- **V3_code_follows_discipline**: pass
- **V6_no_elec_family_dropped**: pass
- **P1_matches_receipt**: pass
- **P3_fresh_read**: pass
- **A1_member_rows_conserved**: pass
- **A2_records_added**: pass
- **A3_nothing_left_on_an_old_id**: pass
- **A4_discipline_follows_the_code**: pass

## Input 1: the live disciplines (20 re-keys, 5 record updates, 0 held)

| Old id | New id | How | Title | Discipline before | Discipline | Live row |
|---|---|---|---|---|---|---|
| BUSI M1019 | ACCT M1110 | gap-filled | Bookkeeping-Accounting | Business | Accounting | cobix@bot 1218T1750 |
| BUSI M1027 | ACCT M1111 | gap-filled | Computerized Accounting | Business | Accounting | cobix@bot 1218T1750 |
| BUSI M1032 | ACCT M1112 | gap-filled | Cost Accounting | Business | Accounting | cobix@bot 1218T1750 |
| BUSI M1038 | ACCT M1113 | gap-filled | Accounting Ethics | Business | Accounting | trailcrew-ccr3-s112@bot 0712T2117 |
| BUSI M1056 | ACCT M1114 | gap-filled | Governmental Accounting | Business | Accounting | trailcrew-ccr3-s112@bot 0712T2117 |
| BUSI M1069 | ACCT M1115 | gap-filled | Intermediate Accounting 2 | Business | Accounting | trailcrew-ccr3-s112@bot 0712T2117 |
| BUSI M1075 | ACCT M1116 | gap-filled | Accounting Information Systems | Business | Accounting | trailcrew-ccr3-s112@bot 0712T2117 |
| BUSI M1088 | ACCT M1117 | gap-filled | QuickBooks Accounting | Business | Accounting | cobix@bot 1218T1750 |
| BUSI M1128 | ACCT M1128 | kept number | Auditing | Business | Accounting | trailcrew-ccr3-s112@bot 0712T2117 |
| BUSI M1143 | ACCT M1143 | kept number | Bookkeeping | Business | Accounting | cobix@bot 1218T1750 |
| BUSI M1378 | BSOT M1378 | kept number | Microcomputer Keyboarding | Business | Office Technologies | sam-rulings-s822@bot 1216T2138 |
| COMP M1085 | MULT M1180 | gap-filled | History of Games | Computer Science | Multimedia | cobix@bot 1218T1753 |
| CRIM M1106 | PARA M1106 | kept number | Civil Litigation | Administration of Justice | Legal Assisting | cobix@bot 1218T1752 |
| ENGR M1070 | MANU M1078 | gap-filled | Manufacturing Processes | Engineering | Manufacturing Technology | cobix@bot 1218T1752 |
| ETHA M1005 | HEIT M1056 | gap-filled | Medical Billing | Native American/American Indian Studies | Health Information Technology | cobix@bot 1218T1753 |
| HUMA M1110 | RLST M1110 | kept number | Religions of the World | Humanities | Religious Studies | trailcrew-ccr3-s112@bot 0712T2117 |
| INDT M1129 | AVIA M1129 | kept number | Reciprocating Powerplant Systems and Components Applications | Industrial Technology | Aviation | sam-rulings-s822@bot 1216T2138 |
| ITIS M1417 | BUSI M1523 | gap-filled | Introduction to Project Management | Computer Information Systems | Business | cobix@bot 1218T1752 |
| LEGL M1034 | PARA M1084 | gap-filled | Legal Research | Law | Legal Assisting | cobix@bot 1218T1752 |
| VOCE M1002 | BSOT M1263 | gap-filled | Introduction to Spreadsheets | Vocational | Office Technologies | cobix@bot 1218T1752 |
| CNSM M1106 | CNSM M1106 | the code already matches | Construction Estimating | Architecture | Construction Management | trailcrew-ccr3-s112@bot 0712T2117 |
| DIES M1042 | DIES M1042 | the code already matches | Transit Vehicle Heating, Ventilation, Air Conditioning | Air Conditioning, Refrigeration, Heating | Diesel Mechanics | mismint-s113@bot 0713T2002 |
| GEOL M1087 | GEOL M1087 | the code already matches | Oceanography Laboratory | Physical Sciences | Earth Science | trailcrew-ccr3-s112@bot 0712T2117 |
| MUSC M1081 | MUSC M1081 | the code already matches | Recording Arts 2 | Music | Commercial Music | trailcrew-ccr3-s112@bot 0712T2117 |
| REAL M1288 | REAL M1288 | the code already matches | Escrow Procedures 1 | Business | Real Estate | trailcrew-ccr3-s112@bot 0712T2117 |

## Input 2: the splits by discipline

### ARCH M1137 (COBIx, 2026-12-18 (cleared; not routed to the split review queue))

- **Architecture** -> `ARCH M1137` (keeps the id). Members: Santa Monica College ARC 70 (TOP 0201.00, local_subjects_list). Cards merged in: none.
- **Art** -> `ARTS M1668` (gap-filled). Members: Bakersfield College ART B55 (TOP 1030.00, subject_decision); Foothill College GID 61 (TOP 1030.00, local_subjects_list). Cards merged in: GFCD M10HW: ARTG 148A (San Diego City College).
- **Graphic Arts** -> `GFCD M1137` (kept number). Members: Mt. San Antonio College ARTC 290 (TOP 1013.00, subject_decision); Santa Monica College DESIGN 87O (TOP 1002.00, subject_decision). Cards merged in: none.
- **Fashion and Related Technologies** -> `FASH M1137` (kept number). Members: West Valley College FDAT 72 (TOP 1303.10, cobi_pick). Cards merged in: none.
- **Photography** -> `PHOT M1143` (gap-filled). Members: Santa Barbara City College PHOT 260 (TOP 1012.00, local_subjects_list). Cards merged in: none.

### DENT M1004 (COBIx, 2026-12-18 (cleared; not routed to the split review queue))

- **Dental Technology** -> `DENT M1004` (keeps the id). Members: Orange Coast College DA A168 (TOP 1240.10, local_subjects_list). Cards merged in: none.
- **Diagnostic Medical Technology** -> `SONO M1003` (the largest card merged in becomes the home). Members: none. Cards merged in: SONO M1003: SONOG 255 (Cosumnes River College), SONO 45B (Merced College), RADSC 009D (Merritt College), DMS 136 (Mt. San Jacinto College).
- **Radiological Technology** -> `RADT M1086` (gap-filled). Members: El Camino College RTEC 217 (TOP 1225.00, local_subjects_list); Mt. San Antonio College RAD 4 (TOP 1225.00, local_subjects_list); Santa Rosa Junior College RADT 71D (TOP 1225.00, local_subjects_list). Cards merged in: none.
- **Health** -> `HLTH M1227` (gap-filled). Members: Orange Coast College NDT A289 (TOP 1212.00, cobi_pick). Cards merged in: none.

### DENT M1042 (COBIx, 2026-12-18 (cleared; not routed to the split review queue))

- **Dental Technology** -> `DENT M1042` (keeps the id). Members: Chaffey College DENTAL 460 (TOP 1240.10, local_subjects_list); Pasadena City College DA 125 (TOP 1240.10, local_subjects_list); Sacramento City College DAST 119 (TOP 1240.10, local_subjects_list). Cards merged in: none.
- **Radiological Technology** -> `RADT M1087` (gap-filled). Members: Merritt College RADSC 009A (TOP 1225.00, local_subjects_list). Cards merged in: DENT M1001: RTEC 106 (El Camino College), DA A160 (Orange Coast College), NDT A116 (Orange Coast College), RADT 71A (Santa Rosa Junior College).
- **Diagnostic Medical Technology** -> `SONO M1042` (kept number). Members: Cosumnes River College SONOG 215 (TOP 1227.00, cobi_pick); Merced College SONO 42B (TOP 1227.00, local_subjects_list). Cards merged in: SONO M10AH: DMS 514 (Mt. San Jacinto College).
- **Pharmacy Technology** -> `PHMT M1042` (kept number). Members: Cerritos College PHAR 90 (TOP 1221.00, subject_decision). Cards merged in: none.
- **Physical Therapy Assisting** -> `PTAS M1042` (kept number). Members: College of the Canyons PTA 250 (TOP 1222.00, local_subjects_list). Cards merged in: none.
- **Speech Language Pathology** -> `SLPA M1042` (kept number). Members: Cerritos College SLP 241 (TOP 1220.00, subject_decision). Cards merged in: none.

### DENT M1043 (COBIx, 2026-12-18 (cleared; not routed to the split review queue))

- **Dental Technology** -> `DENT M1043` (keeps the id). Members: Chaffey College DENTAL 465 (TOP 1240.10, local_subjects_list); Pasadena City College DA 127 (TOP 1240.10, local_subjects_list); Sacramento City College DAST 129 (TOP 1240.10, local_subjects_list). Cards merged in: none.
- **Radiological Technology** -> `RADT M1088` (gap-filled). Members: Merritt College RADSC 009B (TOP 1225.00, local_subjects_list). Cards merged in: DENT M1002: RTEC 107 (El Camino College), DA A163 (Orange Coast College), NDT A117 (Orange Coast College), RADT 71B (Santa Rosa Junior College).
- **Diagnostic Medical Technology** -> `SONO M1043` (kept number). Members: Cosumnes River College SONOG 225 (TOP 1227.00, cobi_pick); Merced College SONO 44B (TOP 1227.00, local_subjects_list). Cards merged in: SONO M10AK: DMS 524 (Mt. San Jacinto College).
- **Pharmacy Technology** -> `PHMT M1043` (kept number). Members: Cerritos College PHAR 95 (TOP 1221.00, subject_decision). Cards merged in: none.
- **Physical Therapy Assisting** -> `PTAS M1043` (kept number). Members: College of the Canyons PTA 252 (TOP 1222.00, local_subjects_list). Cards merged in: none.
- **Speech Language Pathology** -> `SLPA M1043` (kept number). Members: Cerritos College SLP 246 (TOP 1220.00, subject_decision). Cards merged in: none.

### DENT M1046 (COBIx, 2026-12-18 (cleared; not routed to the split review queue))

- **Dental Technology** -> `DENT M1046` (keeps the id). Members: Cypress College DA 059 C (TOP 1240.10, local_subjects_list). Cards merged in: DENT M10AS: Dental Assisting (DENT) 172 (San Jose City College).
- **Health Care Ancillaries** -> `HTEC M1027` (the largest card merged in becomes the home). Members: none. Cards merged in: HTEC M1003: HCRS C142 (Cerro Coso Community College), MEDA 701 (Taft College); HTEC M1016: MEDS B59 (Bakersfield College), HCRSC 143 (Cerro Coso Community College), MEDA 801 (Taft College); HTEC M1027: MA 101 (Cabrillo College), HS 086X (Coalinga College), HTEC 095A (De Anza College), HTEC 096A (De Anza College), MEDA 130 (Monterey Peninsula College), MDA 100 (Moreno Valley College); HTEC M10AZ: MEDA 174LC (College of Marin); HTEC M10BA: MEDA 174LA (College of Marin); HTEC M10DG: MEDA 174LB (College of Marin).
- **Pharmacy Technology** -> `PHMT M10AC` (the largest card merged in becomes the home). Members: none. Cards merged in: PHMT M10AC: PHT 154B (Santa Rosa Junior College).
- **Respiratory Technologies** -> `RSPT M1076` (gap-filled). Members: American River College RC 132 (TOP 1210.00, local_subjects_list). Cards merged in: none.

### ELEC M1047 (r-electricity-electronics-cross-list-sam-2026-12-18: an apprenticeship row leaves Electricity)

- **Electricity** -> `ELEC M1047` (keeps the id). Members: Cerritos College AED 90.21 (TOP 0952.20, subject unresolved, stays); Santa Barbara City College CT 137 (TOP 0952.20, local_subjects_list); Santa Barbara City College CTV NC137 (TOP 0952.00, subject unresolved, stays). Cards merged in: none.
- **Construction Technology** -> `CNST M1188` (gap-filled). Members: American River College CARPT 215 (TOP 0952.10, local_subjects_list). Cards merged in: none.

### EMST M1045 (COBIx, 2026-12-18 (cleared; not routed to the split review queue))

- **Emergency Medical Technologies** -> `EMST M1045` (keeps the id). Members: Antelope Valley College EMT 127 (TOP 1251.00, local_subjects_list); City College of San Francisco EMTP 127 (TOP 1251.00, local_subjects_list); Glendale Community College EMS 244 (TOP 1251.00, local_subjects_list); Moreno Valley College EMS 80 (TOP 1251.00, local_subjects_list). Cards merged in: none.
- **Dental Technology** -> `DENT M1143` (gap-filled). Members: Chabot College DHYG 75 (TOP 1240.20, local_subjects_list); West Los Angeles College DEN AST 9 (TOP 1240.10, local_subjects_list). Cards merged in: DENT M10MD: DEH 25 (Moreno Valley College); DENT M10ME: DH 6A (Fresno City College); DENT M10MH: DEN HY 410 (West Los Angeles College); DENT M10PS: DH 307 C (Cypress College).
- **Fire Technology** -> `FIRE M1479` (gap-filled). Members: El Camino College FTEC 134 (TOP 1251.00, local_subjects_list). Cards merged in: none.
- **Health Care Ancillaries** -> `HTEC M10HX` (the largest card merged in becomes the home). Members: none. Cards merged in: HTEC M10HX: Medical Assisting (MA) 5 (San Jose City College).

### PTAS M1011 (COBIx, 2026-12-18 (cleared; not routed to the split review queue))

- **Physical Therapy Assisting** -> `PTAS M1011` (keeps the id). Members: College of the Canyons PTA 254 (TOP 1222.00, local_subjects_list). Cards merged in: none.
- **Radiological Technology** -> `RADT M1089` (gap-filled). Members: Merritt College RADSC 009C (TOP 1225.00, local_subjects_list). Cards merged in: DENT M1003: RTEC 109 (El Camino College), DA A165 (Orange Coast College), NDT A286 (Orange Coast College), RADT 71C (Santa Rosa Junior College).
- **Diagnostic Medical Technology** -> `SONO M1019` (gap-filled). Members: Cosumnes River College SONOG 235 (TOP 1227.00, cobi_pick); Merced College SONO 43B (TOP 1227.00, local_subjects_list). Cards merged in: SONO M10AQ: DMS 534 (Mt. San Jacinto College).

## Pointers (22 to write, 0 held as a person's)

- GFCD M10HW: update ARCH M1137 -> ARTS M1668 (Art)
- SONO M1003: delete DENT M1004 -> its own card (Diagnostic Medical Technology)
- DENT M1001: update DENT M1042 -> RADT M1087 (Radiological Technology)
- SONO M10AH: update DENT M1042 -> SONO M1042 (Diagnostic Medical Technology)
- DENT M1002: update DENT M1043 -> RADT M1088 (Radiological Technology)
- SONO M10AK: update DENT M1043 -> SONO M1043 (Diagnostic Medical Technology)
- HTEC M1003: update DENT M1046 -> HTEC M1027 (Health Care Ancillaries)
- HTEC M1016: update DENT M1046 -> HTEC M1027 (Health Care Ancillaries)
- HTEC M1027: delete DENT M1046 -> its own card (Health Care Ancillaries)
- HTEC M10AZ: update DENT M1046 -> HTEC M1027 (Health Care Ancillaries)
- HTEC M10BA: update DENT M1046 -> HTEC M1027 (Health Care Ancillaries)
- HTEC M10DG: update DENT M1046 -> HTEC M1027 (Health Care Ancillaries)
- PHMT M10AC: delete DENT M1046 -> its own card (Pharmacy Technology)
- DENT M10MD: update EMST M1045 -> DENT M1143 (Dental Technology)
- DENT M10ME: update EMST M1045 -> DENT M1143 (Dental Technology)
- DENT M10MH: update EMST M1045 -> DENT M1143 (Dental Technology)
- DENT M10PS: update EMST M1045 -> DENT M1143 (Dental Technology)
- HTEC M10HX: delete EMST M1045 -> its own card (Health Care Ancillaries)
- DENT M1003: update PTAS M1011 -> RADT M1089 (Radiological Technology)
- SONO M10AQ: update PTAS M1011 -> SONO M1019 (Diagnostic Medical Technology)
- CNST M10IF: update ELEC M1047 -> CNST M1188 (Construction Technology)
- PLMB M10DQ: delete ELEC M1056 -> its own card (Plumbing)

## Input 3: Electricity, Electronics, Electronic Technology (r-electricity-electronics-cross-list-sam-2026-12-18)

Cross-lists: 80 to insert, 0 bot rows to extend, 0 a person's row (listed, untouched).

Apprenticeship rows leaving Electricity (the local subject and the TOP both name the trade, unless the line says otherwise):

- American River College IW 170 (TOP 0956.40, Welding) on ELEC M1045 via member
- Cerritos College AED 40.21 (TOP 0956.50, Welding) on ELEC M1045 via member; its TOP names Welding and the card holds no Electricity evidence
- San Jose City College Ironworker Apprenticeship (IRON) 170 (TOP 0956.40, Welding) on ELEC M1045 via member; its TOP names Welding and the card holds no Electricity evidence
- American River College CARPT 215 (TOP 0952.10, Construction Technology) on ELEC M1047 via member
- American River College CARPT 145 (TOP 0952.10, Construction Technology) on ELEC M1047 via CNST M10IF
- Rio Hondo College PLMB 040J (TOP 0952.30, Plumbing) on ELEC M1056 via PLMB M10DQ
- Cerritos College IWAP 40.5 (TOP 0956.50, Welding) on ELEC M9011 via member
- Cerritos College AED 40.5 (TOP 0956.50, Welding) on ELEC M9011 via member; its TOP names Welding and the card holds no Electricity evidence
- Cerritos College AED 40.56 (TOP 0956.50, Welding) on ELEC M9011 via ELEC M90EA; its TOP names Welding and the card holds no Electricity evidence
- Cerritos College AED 41.03 (TOP 0956.50, Welding) on ELEC M9011 via ELEC M90EE; its TOP names Welding and the card holds no Electricity evidence
- Cerritos College AED 40.11 (TOP 0956.50, Welding) on ELEC M9011 via ELEC M90EH; its TOP names Welding and the card holds no Electricity evidence
- Cerritos College IWAP 40.07 (TOP 0956.40, Welding) on ELEC M9046 via member
- Cerritos College AED 40.07 (TOP 0956.50, Welding) on ELEC M9046 via member; its TOP names Welding and the card holds no Electricity evidence

Whole cards moving out: ELEC M1045 -> Welding, ELEC M9011 -> Welding, ELEC M9046 -> Welding

Cards of another discipline that hold two of the three (listed for the discipline lane, not cross-listed here, since the rule is about the three disciplines' own cards):

- CNST M1029 (Construction Technology) holds Electricity, Electronics
- DIES M1029 (Diesel Mechanics) holds Electricity, Electronics
- ENGT M1015 (Engineering Technology) holds Electricity, Electronics
- ENVS M1040 (Environmental Technologies) holds Electricity, Electronics
- IMNT M1006 (Industrial Maintenance) holds Electricity, Electronics
- INDT M1060 (Industrial Technology) holds Electricity, Electronics
- MANU M1007 (Manufacturing Technology) holds Electricity, Electronics
- WEXP M1001 (Work Experience Instructors) holds Electricity, Electronics

## The retire check

- ITIS M1578: 0 minted members; 9 courses on the List after the pass. Stays: 9 courses reach it through the cards merged into it, so it stays.
- MACH M1063: 0 minted members; 10 courses on the List after the pass. Stays: 10 courses reach it through the cards merged into it, so it stays.

## The apply, in one cron window (after COBIx's No blockers and the merge)

1. In this PR: the five identity files are re-keyed and split, the receipt is registered in `kb/alias_chain.py` ALIAS_MAPS, `kb/_post_apply_chain.py` ran (promotions, CR/NC mirrors), the SkyView layout and payloads and the era-keyed flag files were rebuilt.
2. After the merge, before the next cron's curation sync (the workflow's own job, or a person): dispatch `supabase-rekey.yml` with `alias_map_path=kb/content_remint_out/2026-12-18/apply/alias_map.json`, and point `kb/migrations/.apply` at `kb/migrations/2026-12-18_s839_content_remint_b1.sql` (pointers and cross-lists).
3. Dispatch the daily build; one live SELECT on the receipt shows the rows (Done means live).
4. Undo: `python3 kb/_content_remint_apply.py --rollback` restores the five files from `apply/rollback.json`; `kb/migrations/2026-12-18_s839_content_remint_b1_rollback.sql` restores the rows; drop the map from ALIAS_MAPS.
