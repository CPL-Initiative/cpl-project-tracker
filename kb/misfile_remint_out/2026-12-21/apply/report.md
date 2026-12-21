# The misfile split: the plan and its apply (2026-12-21, re-mint step 5)

Sam, 2026-12-19 (r-remint-moves-only-agreeing-groups-sam-2026-12-19, 'Build with the check'): a mixed group is held for a split; the split list kb/remint_dryrun/s849_split_list.json (S849, #5202) places each member course. Written by `kb/_misfile_split_apply.py` from `kb/remint_dryrun/s849_split_list.json`.

## Gates

- **V0_groups_stand**: pass
- **P0_not_applied**: pass
- **V1_list_matches_the_card**: pass
- **V1b_cards_merged_in_do_not_straddle**: pass
- **V2_new_ids_unique_and_free**: pass
- **V3_code_follows_the_part**: pass
- **V4_no_discipline_row_on_a_moving_hub**: pass
- **V5_no_persons_pointer**: pass
- **V6_each_part_lands_whole**: pass
- **V7_no_persons_title**: pass
- **P1_matches_receipt**: pass
- **P3_fresh_read**: pass
- **A1_member_rows_conserved**: pass
- **A2_records_added**: pass
- **A3_nothing_left_on_an_old_id**: pass
- **A4_discipline_follows_the_code**: pass

## Re-keys (46)

| Old id | New id | How | Title | Subject before | Subject | Why |
|---|---|---|---|---|---|---|
| ARTH M1035 | DANC M1516 | gap-filled | Dances of the African Diaspora 1 | Art History | Dance | the part holding the course that carries the card's own title keeps the id |
| ARTH M1620 | MUSI M1652 | gap-filled | Introduction to Chicanx/Latinx Music in the U.S. | Art History | Music | the part holding the course that carries the card's own title keeps the id |
| ARTS M1520 | THTR M1520 | kept number | History of Theatre: 18TH Century to Present | Art | Drama/Theater Arts | the part holding the course that carries the card's own title keeps the id |
| ARTS M1604 | DANC M1604 | kept number | Dance History-Twentieth Century | Art | Dance | the part holding the course that carries the card's own title keeps the id |
| CHEM M1088 | MATH M1363 | gap-filled | Essential Math Skills for Engineers and Scientists | Chemistry | Mathematics | the part holding the course that carries the card's own title keeps the id |
| EDUC M1053 | PEDS M1053 | kept number | Adapted Weight Training and Recreational Activities | Education | Physical Education Disabled Students | the part holding the course that carries the card's own title keeps the id |
| EDUC M1056 | KINE M2026 | gap-filled | Advanced Theory of Soccer | Education | Kinesiology | every course is Kinesiology: soccer theory; ATHL instead if it serves the intercollegiate team |
| EDUC M1058 | KINE M2027 | gap-filled | Alpine Skiing: Intermediate | Education | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| EDUC M1062 | KINE M2028 | gap-filled | Intermediate Backcountry Ski and Snowboard | Education | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| EDUC M10AI | KINE M14QS | gap-filled | Recreational Activities Skills | Education | Kinesiology | the home of the Kinesiology part of EDUC M1053; no card of the part carries KINE |
| ELEC M1097 | PLMB M1097 | kept number | Apprentice Plumbers, HVAC/Refrigeration, Fourth Semester | Electricity | Plumbing | the part holding the course that carries the card's own title keeps the id |
| ELEC M1098 | PLMB M1098 | kept number | Apprentice Plumbers, HVAC/Refrigeration, Seventh Semester | Electricity | Plumbing | the part holding the course that carries the card's own title keeps the id |
| ELEC M1099 | PLMB M1099 | kept number | Apprentice Plumbers, HVAC/Refrigeration, Third Semester | Electricity | Plumbing | the part holding the course that carries the card's own title keeps the id |
| ELEC M9003 | SPAN M9011 | gap-filled | High School Spanish 1 | Electricity | Foreign Languages | every course is Foreign Languages: high school Spanish |
| ELEC M9007 | SPAN M9012 | gap-filled | High School Spanish 2 | Electricity | Foreign Languages | every course is Foreign Languages: high school Spanish |
| ELEC M9008 | KINE M9029 | gap-filled | Fitness for Older Adults | Electricity | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| ELEC M9054 | ESLN M9054 | kept number | English as a Second Language, Level 2A | Electricity | English as a Second Language (ESL): Noncredit | the part holding the course that carries the card's own title keeps the id |
| ELEC M9058 | ENGL M9058 | kept number | CAHSEE English Preparation | Electricity | English | the part holding the course that carries the card's own title keeps the id |
| ELEC M90AF | ENGL M90FU | gap-filled | High School English 2A | Electricity | English | the home of the English part of ELEC M9054; no card of the part carries ENGL |
| ELEC M90BH | MATH M90LO | gap-filled | CAHSEE Math B Preparation | Electricity | Mathematics | the home of the Mathematics part of ELEC M9058; no card of the part carries MATH |
| ETHS M1100 | MUSI M1653 | gap-filled | Race and Ethnicity in American Music | Ethnic Studies | Music | the home of the Music part of ARTS M1075; no card of the part carries MUSI |
| ETHS M1249 | KINE M2029 | gap-filled | Advanced Springboard Diving | Ethnic Studies | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| ETHS M1250 | KINE M2030 | gap-filled | Trail Hiking - Advanced | Ethnic Studies | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| ETHS M1251 | ATHL M1458 | gap-filled | Advanced Techniques and Strategies of Intercollegiate Lacrosse | Ethnic Studies | Kinesiology | every course is Kinesiology: intercollegiate lacrosse, an athletics course |
| ETHS M1272 | KINE M2031 | gap-filled | Beginning Trail Hiking | Ethnic Studies | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| ETHS M1284 | KINE M2032 | gap-filled | Trail Hiking - Intermediate | Ethnic Studies | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| FASH M1136 | FDNT M1136 | kept number | The Food System and Career Opportunities | Fashion and Related Technologies | Nutritional Science/Dietetics | the part holding the course that carries the card's own title keeps the id |
| FCSH M1018 | KINE M2033 | gap-filled | Golf Player Development | Family and Consumer Studies/ Home Economics | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| FCSH M1033 | KINE M2034 | gap-filled | Methods of Teaching Golf | Family and Consumer Studies/ Home Economics | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| FDNT M1013 | AGPS M1033 | gap-filled | Plant Nutrition and Fertilizer | Nutritional Science/Dietetics | Agricultural Production | every course is Agricultural Production: plant nutrition, a plant science course |
| FDNT M1014 | AGPS M1034 | gap-filled | Fertilizers and Plant Nutrition | Nutritional Science/Dietetics | Agricultural Production | every course is Agricultural Production: plant nutrition, a plant science course |
| FIRE M11DV | FTVE M11DV | kept number | Gaming and Visual Culture | None | Film and Media Studies | the home of the Film and Media Studies part of MATH M1350; no card of the part carries FTVE |
| HVAC M1002 | AUTB M1072 | gap-filled | Advanced Custom Auto Interiors | Air Conditioning, Refrigeration, Heating | Auto Body Technology | the part holding the course that carries the card's own title keeps the id |
| MATH M1350 | MULT M1350 | kept number | Visual Effects for Film, Television and Gaming | Mathematics | Multimedia | the part holding the course that carries the card's own title keeps the id |
| MUSI M1586 | DANC M1586 | kept number | Spring Applied Dance Choreography Masterclass | Music | Dance | the part holding the course that carries the card's own title keeps the id |
| POLS M1090 | AGPS M1090 | kept number | Field and Vegetable Crops | Political Science | Agricultural Production | every course is Agricultural Production: field and vegetable crops, a plant science course |
| WELD M1124 | KINE M2035 | gap-filled | PSIA or AASI Level 1 Exam Prep | Welding | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| WELD M1132 | KINE M2036 | gap-filled | Backcountry Skiing and Snowboarding: Advanced | Welding | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| WELD M1136 | KINE M2037 | gap-filled | Avalanche: AIARE Companion Rescue | Welding | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| WELD M1139 | KINE M2038 | gap-filled | AMGA Single Pitch Instructor Assessment | Welding | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| WELD M1153 | KINE M2039 | gap-filled | Partner Rescue: Base Site (Bay Area) | Welding | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| WELD M1154 | KINE M2040 | gap-filled | Rock Climbing: Multi-Pitch Systems (Bay Area) | Welding | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| WELD M1157 | KINE M2041 | gap-filled | Backcountry Skiing and Snowboarding: Beginning | Welding | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| WELD M1160 | KINE M2042 | gap-filled | Sea Kayaking: Beginning | Welding | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| WELD M1175 | KINE M2043 | gap-filled | Intermediate Whitewater Raft Guide | Welding | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |
| WELD M1176 | KINE M2044 | gap-filled | Ski or Snowboard Instructor Intermediate | Welding | Kinesiology | every course is Kinesiology: a physical activity or outdoor skills course |

## Splits

### ARTH M1035 (split into 2)

- **Dance** -> `DANC M1516` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: DANC M10IH: DANC 47 (Santa Rosa Junior College).
- **Art History** -> `ARTH M10AT` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: ARTH M10AT: ARTH 110 F (Fullerton College).

### ARTH M1620 (split into 2)

- **Music** -> `MUSI M1652` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: MUSI M11EM: Music (MUSIC) 32 (San Jose City College ).
- **Art History** -> `ARTH M10CC` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: ARHI M10AA: ARHI 142 (Sierra College); ARTH M10CC: ARTH 16 (Riverside City College); ARTS M10RR: ART 151 (Cuyamaca College).

### ARTS M1011 (split into 5)

- **Art** -> `ARTS M1011` (the part holding the course that carries the card's own title keeps the id). Own rows: Allan Hancock College ART 106; Mission College ART 001D. Cards merged in: ARTH M10AJ: ARTH 29 (Irvine Valley College); ARTH M10AN: ARTH 410 (Sacramento City College).
- **Dance** -> `DANC M1012` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: DANC M1012: DANC 103 (Compton College), DANC 103 (El Camino College); DANC M10DJ: DANCE 6 (Santa Monica College).
- **Music** -> `MUSI M10DV` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: MUSI M10DV: MUSIC 69D (Santa Monica College); MUSI M10DX: MUS 28 (City College of San Francisco); MUSI M10DY: MUS 101 (Palomar College).
- **Photography** -> `PHOT M10BC` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: PHOT M10BC: PHOT 119 F (Fullerton College).
- **Drama/Theater Arts** -> `THTR M10DC` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: THTR M10DC: THTR 144 (Grossmont College).

### ARTS M1075 (split into 3)

- **Art** -> `ARTS M1075` (the part holding the course that carries the card's own title keeps the id). Own rows: Golden West College ART G123; Golden West College ETHS G123. Cards merged in: none.
- **Music** -> `MUSI M1653` (the largest card merged in becomes the home and re-keys onto MUSI). Own rows: none. Cards merged in: ETHS M1100: ETHN 150 (Feather River College), MUS 150 (Feather River College).
- **Drama/Theater Arts** -> `THTR M11JR` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: THTR M11JR: TA 454 (Sacramento City College).

### ARTS M1520 (split into 2)

- **Drama/Theater Arts** -> `THTR M1520` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: THTR M10BT: DRAMA 16B (San Joaquin Delta College).
- **Art** -> `ARTS M10BM` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: ARTS M10BM: ART 123U (City College of San Francisco).

### ARTS M1604 (split into 2)

- **Dance** -> `DANC M1604` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: DANC M10UO: DNCE 77 (Irvine Valley College).
- **Art** -> `ARTS M10RJ` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: ARTS M10RJ: ART 102B (Santa Barbara City College).

### CHEM M1088 (split into 2)

- **Mathematics** -> `MATH M1363` (the part holding the course that carries the card's own title keeps the id). Own rows: Southwestern College CHEM 104; Southwestern College ENGR 104; Southwestern College PHYS 104. Cards merged in: none.
- **Physics/Astronomy** -> `PHYS M10EQ` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: PHSC M10EL: PHYC 4B (City College of San Francisco); PHYS M10EQ: PHYS 11 (Cabrillo College); PHYS M10ER: PHYS 129 (Diablo Valley College); PHYS M10ES: PHYS 108 (Pasadena City College).

### EDUC M1053 (split into 2)

- **Physical Education Disabled Students** -> `PEDS M1053` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: PEDS M10AC: KINES 9 (Yuba College).
- **Kinesiology** -> `KINE M14QS` (the largest card merged in becomes the home and re-keys onto KINE). Own rows: none. Cards merged in: EDUC M10AI: RECR 121 (Grossmont College).

### ELEC M1097 (split into 2)

- **Plumbing** -> `PLMB M1097` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: HVAC M10IT: APED 363 (Santa Rosa Junior College); PLMB M10AT: APED 348 (Santa Rosa Junior College).
- **Electricity** -> `ELEC M10DU` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: ELEC M10DU: APED 222.4 (Santa Rosa Junior College).

### ELEC M1098 (split into 2)

- **Plumbing** -> `PLMB M1098` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: HVAC M10IV: APED 361 (Santa Rosa Junior College); HVAC M10IW: APED 366 (Santa Rosa Junior College); HVAC M10IY: APED 369 (Santa Rosa Junior College); PLMB M10AV: APED 346 (Santa Rosa Junior College); PLMB M10AW: APED 356 (Santa Rosa Junior College); PLMB M10AY: APED 359 (Santa Rosa Junior College).
- **Electricity** -> `ELEC M10DX` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: ELEC M10DX: APED 222.2 (Santa Rosa Junior College); ELEC M10DY: APED 222.7 (Santa Rosa Junior College); ELEC M10EA: APED 223.1 (Santa Rosa Junior College).

### ELEC M1099 (split into 2)

- **Plumbing** -> `PLMB M1099` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: HVAC M10IZ: APED 362 (Santa Rosa Junior College); PLMB M10AZ: APED 347 (Santa Rosa Junior College).
- **Electricity** -> `ELEC M10EB` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: ELEC M10EB: APED 222.3 (Santa Rosa Junior College).

### ELEC M9054 (split into 3)

- **English as a Second Language (ESL): Noncredit** -> `ESLN M9054` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: ESLN M90AS: ESL NC 102CE (Los Angeles Southwest College); ESOL M90GB: ESLN 1062A (Pasadena City College).
- **English** -> `ENGL M90FU` (the largest card merged in becomes the home and re-keys onto ENGL). Own rows: none. Cards merged in: ELEC M90AF: AED CR9A (Cerritos College); IDST M90EO: NBAS 52 (Rio Hondo College).
- **Foreign Languages** -> `SPAN M90AG` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: ELEC M90AG: AED CR5A (Cerritos College); SPAN M90AG: HSOTH 505 (Santiago Canyon College).

### ELEC M9058 (split into 2)

- **English** -> `ENGL M9058` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: ELEC M90CC: AED 49.06 (Cerritos College).
- **Mathematics** -> `MATH M90LO` (the largest card merged in becomes the home and re-keys onto MATH). Own rows: none. Cards merged in: ELEC M90BH: AED 49.05 (Cerritos College); ELEC M90CD: AED 49.04 (Cerritos College).

### FASH M1136 (split into 2)

- **Nutritional Science/Dietetics** -> `FDNT M1136` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: FDNT M10EL: NUTR 101 (Santa Ana College).
- **Fashion and Related Technologies** -> `FASH M10HE` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: FASH M10HE: FASH 1 (El Camino College).

### HIST M1128 (split into 2)

- **History** -> `HIST M1128` (the part holding the course that carries the card's own title keeps the id). Own rows: Mission College HIS 20; West Valley College HIST 20. Cards merged in: none.
- **Geography** -> `GEOG M10CK` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: GEOG M10CK: GEOG 15 (Sierra College).

### HVAC M1002 (split into 2)

- **Auto Body Technology** -> `AUTB M1072` (the part holding the course that carries the card's own title keeps the id). Own rows: San Bernardino Valley College ACR 41; San Bernardino Valley College ACR 641. Cards merged in: none.
- **Auto Body Technology (custom painting)** -> `AUTB M10DO` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: AUTB M10DO: AB 167 (Cerritos College); AUTO M10RP: ACRT 202A (College of Marin); AUTO M10RQ: ACRT 202C (College of Marin); AUTO M10RR: ACRT 202B (College of Marin); AUTO M11EQ: AUTO 207 (City College of San Francisco); INDT M10HW: MOTO 63 (City College of San Francisco); INDT M10HX: AUTOCOR 248 (Los Angeles Trade Technical College).

### MANU M1016 (split into 3)

- **Manufacturing Technology** -> `MANU M1016` (the part in the group's current code keeps the id). Own rows: San Joaquin Delta College A IND 77M. Cards merged in: none.
- **Automotive Technology** -> `AUTO M1322` (a new id for its own member rows (gap-filled)). Own rows: Los Angeles Pierce College A S T 7. Cards merged in: none.
- **Air Conditioning, Refrigeration, Heating** -> `HVAC M1126` (a new id for its own member rows (gap-filled)). Own rows: Sacramento City College MET 381. Cards merged in: none.

### MATH M1350 (split into 2)

- **Multimedia** -> `MULT M1350` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: MATH M11AL: MAT 137 (Santa Barbara City College).
- **Film and Media Studies** -> `FTVE M11DV` (the largest card merged in becomes the home and re-keys onto FTVE). Own rows: none. Cards merged in: FIRE M11DV: FS 122 (Santa Barbara City College).

### MUSI M1586 (split into 2)

- **Dance** -> `DANC M1586` (the part holding the course that carries the card's own title keeps the id). Own rows: none. Cards merged in: DANC M10KB: DANCE 81 (Fresno City College); DANC M10KC: DANCE 91 (Fresno City College).
- **Music** -> `MUSI M10NI` (the card merged in that carries the part's code becomes the home). Own rows: none. Cards merged in: MUSI M10NI: MUS 80C (Fresno City College); MUSI M10NN: MUS 80D (Fresno City College); MUSI M10OR: MUS 80A (Fresno City College).

## Unchanged

- ELEC M9019 (person): a person's own curation names this id: map@rccd.edu curated ELEC M9019; map@rccd.edu points ELEC M90BZ at it (merge_into)
- ELEC M9020 (person): a person's own curation names this id: map@rccd.edu curated ELEC M9020; map@rccd.edu points ELEC M90CH at it (merge_into)
- SLPA M1042 (wrong_target): the member check read it as rightly filed: SLP 241 Clinical Experience I is a speech-language pathology assistant course (TOP 1220), not dental
- SLPA M1043 (wrong_target): the member check read it as rightly filed: SLP 246 Clinical Experience II is a speech-language pathology assistant course (TOP 1220), not dental

## Pointers (44 to write)

- ARTH M10AT: delete ARTH M1035 -> its own card (Art History)
- ARHI M10AA: update ARTH M1620 -> ARTH M10CC (Art History)
- ARTH M10CC: delete ARTH M1620 -> its own card (Art History)
- ARTS M10RR: update ARTH M1620 -> ARTH M10CC (Art History)
- DANC M1012: delete ARTS M1011 -> its own card (Dance)
- DANC M10DJ: update ARTS M1011 -> DANC M1012 (Dance)
- MUSI M10DV: delete ARTS M1011 -> its own card (Music)
- MUSI M10DX: update ARTS M1011 -> MUSI M10DV (Music)
- MUSI M10DY: update ARTS M1011 -> MUSI M10DV (Music)
- PHOT M10BC: delete ARTS M1011 -> its own card (Photography)
- THTR M10DC: delete ARTS M1011 -> its own card (Drama/Theater Arts)
- ETHS M1100: delete ARTS M1075 -> its own card (Music)
- THTR M11JR: delete ARTS M1075 -> its own card (Drama/Theater Arts)
- ARTS M10BM: delete ARTS M1520 -> its own card (Art)
- ARTS M10RJ: delete ARTS M1604 -> its own card (Art)
- PHSC M10EL: update CHEM M1088 -> PHYS M10EQ (Physics/Astronomy)
- PHYS M10EQ: delete CHEM M1088 -> its own card (Physics/Astronomy)
- PHYS M10ER: update CHEM M1088 -> PHYS M10EQ (Physics/Astronomy)
- PHYS M10ES: update CHEM M1088 -> PHYS M10EQ (Physics/Astronomy)
- EDUC M10AI: delete EDUC M1053 -> its own card (Kinesiology)
- ELEC M10DU: delete ELEC M1097 -> its own card (Electricity)
- ELEC M10DX: delete ELEC M1098 -> its own card (Electricity)
- ELEC M10DY: update ELEC M1098 -> ELEC M10DX (Electricity)
- ELEC M10EA: update ELEC M1098 -> ELEC M10DX (Electricity)
- ELEC M10EB: delete ELEC M1099 -> its own card (Electricity)
- ELEC M90AF: delete ELEC M9054 -> its own card (English)
- IDST M90EO: update ELEC M9054 -> ELEC M90AF (English)
- ELEC M90AG: update ELEC M9054 -> SPAN M90AG (Foreign Languages)
- SPAN M90AG: delete ELEC M9054 -> its own card (Foreign Languages)
- ELEC M90BH: delete ELEC M9058 -> its own card (Mathematics)
- ELEC M90CD: update ELEC M9058 -> ELEC M90BH (Mathematics)
- FASH M10HE: delete FASH M1136 -> its own card (Fashion and Related Technologies)
- GEOG M10CK: delete HIST M1128 -> its own card (Geography)
- AUTB M10DO: delete HVAC M1002 -> its own card (Auto Body Technology)
- AUTO M10RP: update HVAC M1002 -> AUTB M10DO (Auto Body Technology)
- AUTO M10RQ: update HVAC M1002 -> AUTB M10DO (Auto Body Technology)
- AUTO M10RR: update HVAC M1002 -> AUTB M10DO (Auto Body Technology)
- AUTO M11EQ: update HVAC M1002 -> AUTB M10DO (Auto Body Technology)
- INDT M10HW: update HVAC M1002 -> AUTB M10DO (Auto Body Technology)
- INDT M10HX: update HVAC M1002 -> AUTB M10DO (Auto Body Technology)
- FIRE M11DV: delete MATH M1350 -> its own card (Film and Media Studies)
- MUSI M10NI: delete MUSI M1586 -> its own card (Music)
- MUSI M10NN: update MUSI M1586 -> MUSI M10NI (Music)
- MUSI M10OR: update MUSI M1586 -> MUSI M10NI (Music)

## Display titles removed (5)

- ARTS M1011: the bot's title 'Interpretation of 20TH Century Piano Music' named a course that leaves; the card shows 'Art of the 20TH Century'
- ARTS M1075: the bot's title 'Race and Ethnicity in American Music' named a course that leaves; the card shows 'Race and Ethnicity in American Art'
- CHEM M1088: the bot's title 'Introduction to Physics for Scientists and Engineers' named a course that leaves; the card shows 'Essential Math Skills for Engineers and Scientists'
- HIST M1128: the bot's title 'Field Geography - Northern California' named a course that leaves; the card shows 'History and Geography of California'
- HVAC M1002: the bot's title 'Automotive Paint Three Stage and Custom Painting Troubleshooting' named a course that leaves; the card shows 'Advanced Custom Auto Interiors'

A hub that keeps the id with no own rows keeps its record's counts; the nightly build reads the List.

## The apply, in one cron window (after COBIx's No blockers and the merge)

1. In this PR: the five identity files re-keyed and split, the receipt registered in `kb/alias_chain.py` ALIAS_MAPS, `kb/_post_apply_chain.py` run, SkyView re-keyed and the era-keyed flag files rebuilt.
2. After the merge: the migration first (`kb/migrations/.apply` names it, so supabase-migrate.yml applies it on main), then dispatch `supabase-rekey.yml` with `alias_map_path=kb/misfile_remint_out/2026-12-21/apply/alias_map.json`, once it reads applied (its guards name the pre-re-key ids): `kb/migrations/2026-12-21_s850_misfile_split_pointers.sql`.
3. Dispatch the daily build; one live SELECT on the receipt shows the rows (Done means live).
4. Undo, in this order: (a) dispatch `supabase-rekey.yml` with `alias_map_path=kb/misfile_remint_out/2026-12-21/apply/undo_rekey_map.json` (every re-key read right to left, new id back to old, keys and merge_into values alike), so the live rows stand on the ids the rollback's guards name; (b) apply `kb/migrations/2026-12-21_s850_misfile_split_pointers_rollback.sql`, which puts every pointer back on its hub and the bot titles back; (c) `python3 kb/_misfile_split_apply.py --rollback` restores the five files from `apply/rollback.json`; (d) drop the map from ALIAS_MAPS.
