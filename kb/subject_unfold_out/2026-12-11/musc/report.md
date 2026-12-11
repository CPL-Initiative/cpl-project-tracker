# The statewide MUSC move and its unfold: dry run (S793)

Sam's ruling, in session S793 on 2026-12-11, confirms the moves approved 2026-12-10 and the unfold rule himself. Nothing here is applied. The code moves file as `kb/migrations/2026-12-11_s793_subjects_musc_moves.sql`; the unfold applies in a follow-up PR after review and a fresh read (`fresh_read.sql`). Local subject codes never change.

## Counts

- codes moved: 16
- credit courses under them: 217
- courses in folds of another discipline: 68
- merge pointers to drop: 3
- folds moved whole: 3
- folds retired: 0
- folds left smaller: 16
- fates: exempt 31, held 13, stays 149, unfold 24
- unfold operations: split 13, whole fold move 6, whole move 3

## Gates

- V2_new_ids_unique_and_free: pass
- V3_prefix_is_the_new_code: pass
- V5_one_member_one_fate: pass
- V6_no_exempt_fold_touched: pass
- V7_local_codes_unchanged: pass

## Code moves (16)

| College | Local code | Printed title | Class | Was | Band |
|---|---|---|---|---|---|
| American River College | MUSM | Music – Specializations in Music | MIXED | MUSI | credit |
| Antelope Valley College | MUSC | Commercial Music | CLEAR | MUSI | credit |
| Chabot College | MURT | Music Recording Technology | MIXED | MUSI | credit |
| College of the Siskiyous | MUSI | Music Industry | MIXED | MUSI | credit |
| Cosumnes River College | MUSM | Music - Specializations in Music | MIXED | MUSI | credit |
| Diablo Valley College | MUSX | Music Industry Studies | MIXED | MUSI | credit |
| Folsom Lake College | MUSM | Music - Specializations in Music | MIXED | MUSI | credit |
| Lake Tahoe Community College | CMU | Commercial Music | CLEAR | MUSI | credit |
| Laney College | MUSIC-CM | Commercial Music | CLEAR | none | credit |
| Long Beach City College | CMUSIC | Music, Commercial | CLEAR | MUSI | credit |
| Monterey Peninsula College | MUSC | Commercial Music | CLEAR | MUSI | credit |
| Moreno Valley College | MIS | Commercial Music (Music Industry Studies) | CLEAR | MUSI | whole |
| Mt. San Antonio College | MUSA | Music Audio | MIXED | MUSI | credit |
| Norco College | MIS | Music Industry Studies | MIXED | MUSI | credit |
| Rio Hondo College | MUST | Music and Integrated Technology | MIXED | MUSI | credit |
| San Diego City College | MUSC | Music Commercial | CLEAR | MUSI | credit |

## Courses in folds of another discipline

| College | Course | Title | Own id | Fold (root) | Fold discipline | Members | Fate | Why |
|---|---|---|---|---|---|---:|---|---|
| American River College | MUSM 121 | Contemporary Songwriting II | MUSC M10CY | MUSI M1437 | Music | 19 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: MUSI M1437) |
| American River College | MUSM 311 | Introduction to Music Business | MUSI M1158 | MUSI M1158 | Music | 8 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1158) |
| Antelope Valley College | MUSC 100 | Introduction to Music Technology | MUSI M1485 | MUSI M1485 | Music | 29 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1485) |
| Antelope Valley College | MUSC 102 | History of Jazz | MUSI M1363 | MUSI M1363 | Music | 37 | exempt | pinned ready (MUSI M1363) |
| Antelope Valley College | MUSC 103 | History of Rock 'n Roll | MUSI M1372 | MUSI M1372 | Music | 18 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: MUSI M1372) |
| Antelope Valley College | MUSC 113 | Songwriting | MUSI M1545 | MUSI M1545 | Music | 17 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1545) |
| Antelope Valley College | MUSC 142 | Musical Theatre Workshop | MUSI M1531 | MUSI M1531 | Music | 10 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1531) |
| Chabot College | MURT 20 | Introduction to Music Technology | MUSI M1485 | MUSI M1485 | Music | 29 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1485) |
| Chabot College | MURT 22A | Electronic Music I | MUSI M1269 | MUSI M1269 | Music | 11 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1269) |
| Chabot College | MURT 22B | Electronic Music II | MUSI M1270 | MUSI M1270 | Music | 9 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: MUSI M1270) |
| Chabot College | MURT 26 | Music Business | MUSI M1160 | MUSI M1160 | Music | 24 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1160) |
| Cosumnes River College | MUSM 110 | The Business of Music | MUSI M1160 | MUSI M1160 | Music | 24 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1160) |
| Diablo Valley College | MUSX 182 | Songwriting I | MUSI M1405 | MUSI M1405 | Music | 7 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: MUSI M1405) |
| Diablo Valley College | MUSX 282 | Songwriting II | MUSI M1437 | MUSI M1437 | Music | 19 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: MUSI M1437) |
| Folsom Lake College | MUSM 110 | The Business of Music | MUSI M1160 | MUSI M1160 | Music | 24 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1160) |
| Folsom Lake College | MUSM 111 | The Business of Music | MUSI M1160 | MUSI M1160 | Music | 24 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1160) |
| Laney College | MUSIC-CM 002B | Intermediate Songwriting | MUSC M10ER | MUSI M1437 | Music | 19 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: MUSI M1437) |
| Laney College | MUSIC-CM 004A | Introduction to Music Business | MUSI M1158 | MUSI M1158 | Music | 8 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1158) |
| Long Beach City College | CMUSIC 200 | Introduction to Music Technology | MUSI M1485 | MUSI M1485 | Music | 29 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1485) |
| Long Beach City College | CMUSIC 250 | Songwriting | MUSI M1545 | MUSI M1545 | Music | 17 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1545) |
| Mt. San Antonio College | MUSA 200 | Audio Production | FMED M1167 | FMED M1167 | Media Production | 8 | exempt | C-ID/CCN on the fold (promotions.json: FMED M1167) |
| Mt. San Antonio College | MUSA 230 | Songwriting | MUSI M1545 | MUSI M1545 | Music | 17 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1545) |
| Norco College | MIS 2 | Songwriting | MUSI M1545 | MUSI M1545 | Music | 17 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1545) |
| Norco College | MIS 7 | Introduction to Music Technology | MUSI M1485 | MUSI M1485 | Music | 29 | exempt | C-ID/CCN on the fold (promotions.json: MUSI M1485) |
| Rio Hondo College | MUST 111 | Theory and Musicianship for Electronic Music | MUSI M11TH | MUSI M1564 | Music | 2 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: MUSI M1564) |
| Rio Hondo College | MUST 112 | Theory and Musicianship for Electronic Music II | MUSI M11TB | MUSI M1564 | Music | 2 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: MUSI M1564) |
| Rio Hondo College | MUST 116 | Songwriting and Arranging II | MUSC M10AY | MUSI M1437 | Music | 19 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: MUSI M1437) |
| Rio Hondo College | MUST 122 | Electronic Music II | MUSI M1270 | MUSI M1270 | Music | 9 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: MUSI M1270) |
| Rio Hondo College | MUST 146 | Live Sound Reinforcement II | MUSI M1422 | THTR M1291 | Drama/Theater Arts | 14 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: THTR M1291) |
| San Diego City College | MUSC 162 | Introduction to Recording and Sound Reinforcement | MUSI M12LQ | THTR M1291 | Drama/Theater Arts | 14 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: THTR M1291) |
| San Diego City College | MUSC 262 | Intermediate Recording and Sound Reinforcement | MUSI M12KO | THTR M1291 | Drama/Theater Arts | 14 | exempt | C-ID/CCN on the fold (cid_pattern_folds.json: THTR M1291) |
| Antelope Valley College | MUSC 199 | Work Experience Education | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Cosumnes River College | MUSM 334 | Introduction to MIDI | MUSC M10EU | MUSI M1626 | Music | 8 | held | top-500 unknown: 8 colleges, not on the known list |
| Cosumnes River College | MUSM 498 | Work Experience in Music Specializations | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Diablo Valley College | MUSX 181 | Introduction to the Music Industry | MUSI M1467 | MUSI M1467 | Music | 6 | held | top-500 unknown: 6 colleges, not on the known list |
| Diablo Valley College | MUSX 295 | Work Experience Education in MUSX | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Diablo Valley College | MUSX 296 | Internship in Work Experience Education in MUSX | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Folsom Lake College | MUSM 498 | Work Experience in Music Specializations | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Laney College | MUSIC-CM 001C | Advanced MIDI and Electronic Music | MUSC M10AS | MUSI M1626 | Music | 8 | held | top-500 unknown: 8 colleges, not on the known list |
| Laney College | MUSIC-CM 460 | Work Experience in Commercial Music | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Monterey Peninsula College | MUSC 13 | Music Technology and Sequencing | MUSI M12PK | MUSI M1626 | Music | 8 | held | top-500 unknown: 8 colleges, not on the known list |
| Mt. San Antonio College | MUSA 299 | Work Experience in Audio Arts | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Norco College | MIS 200 | MIS Music Industry Studies Work Experience | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| San Diego City College | MUSC 220A | Music Marketing and Promotion I | MUSI M12DL | PHO M1003 | None | 13 | held | top-500 unknown: 11 colleges, not on the known list |
| American River College | MUSM 312 | Advanced Music Business | MUSI M1010 | MUSI M1010 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| Antelope Valley College | MUSC 108 | History of Hip Hop | MUSI M1360 | MUSI M1360 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| Antelope Valley College | MUSC 134 | Music Production I | MUSI M1394 | MUSI M1394 | Music | 3 | unfold | fold is Music, the move makes it Commercial Music |
| Antelope Valley College | MUSC 150C | Music Notation & Composition: Sibelius Fundamentals | MUSI M11MU | MUSI M1620 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| Antelope Valley College | MUSC 233 | Music Production II | MUSI M1426 | MUSI M1426 | Music | 3 | unfold | fold is Music, the move makes it Commercial Music |
| Diablo Valley College | MUSX 110 | History of Electronic Music | MUSI M1268 | MUSI M1268 | Music | 3 | unfold | fold is Music, the move makes it Commercial Music |
| Diablo Valley College | MUSX 175 | Advanced Pro Tools | MUSI M1031 | MUSI M1031 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| Diablo Valley College | MUSX 221 | Orchestration and Arranging for Digital Instruments | MUSI M10QL | MUSI M1590 | Music | 4 | unfold | fold is Music, the move makes it Commercial Music |
| Mt. San Antonio College | MUSA 100 | Fundamentals of Audio Technology | MUSI M1090 | MUSI M1090 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| Mt. San Antonio College | MUSA 120 | Introduction to Music Production | MUSI M1483 | MUSI M1483 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| Mt. San Antonio College | MUSA 150 | Audio Recording | MUSI M1096 | MUSI M1096 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| Rio Hondo College | MUST 100 | Pro Tools Fundamentals I | MUSI M1339 | MUSI M1339 | Music | 3 | unfold | fold is Music, the move makes it Commercial Music |
| Rio Hondo College | MUST 110 | Pro Tools Fundamentals II | MUSI M1340 | MUSI M1340 | Music | 3 | unfold | fold is Music, the move makes it Commercial Music |
| Rio Hondo College | MUST 126 | Sound Design II | FMED M1111 | FMED M1111 | Media Production | 2 | unfold | fold is Media Production, the move makes it Commercial Music |
| Rio Hondo College | MUST 130 | Pro tools for Game Audio | MUSI M1091 | MUSI M1091 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| Rio Hondo College | MUST 142 | Recording Studio II | MUSI M12GY | MUSI M1435 | Music | 3 | unfold | fold is Music, the move makes it Commercial Music |
| Rio Hondo College | MUST 151 | History of Electronic Music | MUSI M1268 | MUSI M1268 | Music | 3 | unfold | fold is Music, the move makes it Commercial Music |
| Rio Hondo College | MUST 152 | History of Hip Hop | MUSI M1360 | MUSI M1360 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| San Diego City College | MUSC 118 | Music Entrepreneurship | MUSI M1330 | MUSI M1330 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| San Diego City College | MUSC 152 | Sound Design and Digital Audio Post Production | MUSI M1089 | MUSI M1089 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| San Diego City College | MUSC 160 | Introduction to Electro-Acoustic Music | MUSI M10GE | MUSI M1576 | Music | 3 | unfold | fold is Music, the move makes it Commercial Music |
| San Diego City College | MUSC 170A | Electro-Acoustic Ensemble I | MUSI M10GA | MUSI M1576 | Music | 3 | unfold | fold is Music, the move makes it Commercial Music |
| San Diego City College | MUSC 252 | Sound Design and Digital Audio Post Production | MUSI M1089 | MUSI M1089 | Music | 2 | unfold | fold is Music, the move makes it Commercial Music |
| San Diego City College | MUSC 260 | Electro-Acoustic Music Composition | MUSI M10FZ | MUSI M1576 | Music | 3 | unfold | fold is Music, the move makes it Commercial Music |

## Unfold operations

| Op | Id | New id | How | Courses |
|---|---|---|---|---|
| whole fold move | MUSI M1089 | MUSC M1089 | kept number | San Diego City College MUSC 152; San Diego City College MUSC 252 |
| whole fold move | MUSI M1360 | MUSC M1360 | kept number | Antelope Valley College MUSC 108; Rio Hondo College MUST 152 |
| whole fold move | MUSI M10FZ | MUSC M10JL | gap-filled | San Diego City College MUSC 260 |
| whole fold move | MUSI M10GA | MUSC M10JM | gap-filled | San Diego City College MUSC 170A |
| whole fold move | MUSI M10GE | MUSC M10JN | gap-filled | San Diego City College MUSC 160 |
| whole fold move | MUSI M1576 | MUSC M1576 | kept number |  |
| split | FMED M1111 | MUSC M1111 | kept number | Rio Hondo College MUST 126 |
| split | MUSI M1010 | MUSC M1040 | gap-filled | American River College MUSM 312 |
| split | MUSI M1031 | MUSC M1041 | gap-filled | Diablo Valley College MUSX 175 |
| split | MUSI M1090 | MUSC M1090 | kept number | Mt. San Antonio College MUSA 100 |
| split | MUSI M1091 | MUSC M1091 | kept number | Rio Hondo College MUST 130 |
| split | MUSI M1096 | MUSC M1096 | kept number | Mt. San Antonio College MUSA 150 |
| whole move | MUSI M10QL | MUSC M10QL | kept number | Diablo Valley College MUSX 221 |
| whole move | MUSI M11MU | MUSC M11MU | kept number | Antelope Valley College MUSC 150C |
| split | MUSI M1268 | MUSC M1268 | kept number | Diablo Valley College MUSX 110; Rio Hondo College MUST 151 |
| whole move | MUSI M12GY | MUSC M12GY | kept number | Rio Hondo College MUST 142 |
| split | MUSI M1330 | MUSC M1330 | kept number | San Diego City College MUSC 118 |
| split | MUSI M1339 | MUSC M1339 | kept number | Rio Hondo College MUST 100 |
| split | MUSI M1340 | MUSC M1340 | kept number | Rio Hondo College MUST 110 |
| split | MUSI M1394 | MUSC M1394 | kept number | Antelope Valley College MUSC 134 |
| split | MUSI M1426 | MUSC M1426 | kept number | Antelope Valley College MUSC 233 |
| split | MUSI M1483 | MUSC M1483 | kept number | Mt. San Antonio College MUSA 120 |

## Folds the unfold touches

| Root | Before | After | Fate | Articulations | Curation fields |
|---|---:|---:|---|---:|---|
| FMED M1111 | 2 | 1 | left smaller | 0 |  |
| MUSI M1010 | 2 | 1 | left smaller | 0 |  |
| MUSI M1031 | 2 | 1 | left smaller | 0 |  |
| MUSI M1089 | 2 | 0 | moved whole | 0 |  |
| MUSI M1090 | 2 | 1 | left smaller | 0 |  |
| MUSI M1091 | 2 | 1 | left smaller | 0 |  |
| MUSI M1096 | 2 | 1 | left smaller | 0 |  |
| MUSI M1268 | 3 | 1 | left smaller | 0 |  |
| MUSI M1330 | 2 | 1 | left smaller | 0 |  |
| MUSI M1339 | 3 | 2 | left smaller | 0 |  |
| MUSI M1340 | 3 | 2 | left smaller | 0 |  |
| MUSI M1360 | 2 | 0 | moved whole | 0 |  |
| MUSI M1394 | 3 | 2 | left smaller | 0 |  |
| MUSI M1426 | 3 | 2 | left smaller | 0 |  |
| MUSI M1435 | 3 | 2 | left smaller | 0 | unified_title |
| MUSI M1483 | 2 | 1 | left smaller | 0 |  |
| MUSI M1576 | 3 | 0 | moved whole | 0 | unified_title |
| MUSI M1590 | 4 | 3 | left smaller | 0 | unified_title |
| MUSI M1620 | 2 | 1 | left smaller | 0 | unified_title |

## The apply (follow-up PR), in one cron window

1. Run `fresh_read.sql` and save the value; the apply refuses when a live row differs from the overlay.
2. Drop the merge pointers listed in plan.json (a migration with a backup of each row), re-key the whole moves, write the splits' new records, and stamp `awaiting_remint` on each pulled course's record.
3. Register alias_map.json in kb/alias_chain.py ALIAS_MAPS in the same commit; run kb/_post_apply_chain.py (promotions re-key) and the era-keyed flag builders; re-key kb_curation with supabase-rekey.yml.
4. Rebuild #coci-lookup and the re-mint blast radius after the merge.
