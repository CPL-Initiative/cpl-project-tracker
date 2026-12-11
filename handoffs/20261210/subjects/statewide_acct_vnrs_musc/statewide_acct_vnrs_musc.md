# Statewide moves to MUSC, VNRS and ACCT: code list

Built Dec 10, 2026 (PT), read-only, from tracker main ab6f23a1: kb/status/local_subject_titles.json, kb/status/held_subject_codes.json, kb/status/subject_courses/, kb/coci_minted_memberships.json and kb/coci_minted_singletons.json. Nothing was written to the repo or Supabase. Local codes never change; only the common code and discipline of a row would.

Classes: CLEAR = heading is solely that subject, move. MIXED = combined heading, a heading that does not name the subject, or a common code Sam set himself; held for Sam. EXCLUDED = false match. ALREADY = already on the target.

## Totals

| Target | Class | Codes | Colleges | State courses | Held courses | CLEAR courses in merged folds of another discipline |
|---|---|---:|---:|---:|---:|---:|
| MUSC | CLEAR | 8 | 8 | 82 | 0 | 30 |
| MUSC | MIXED | 9 | 9 | 155 | 2 |  |
| MUSC | EXCLUDED | 12 | 11 | 458 | 1 |  |
| MUSC | ALREADY | 11 | 10 | 193 | 0 | 45 |
| VNRS | CLEAR | 24 | 22 | 244 | 5 | 74 |
| VNRS | MIXED | 4 | 4 | 24 | 0 |  |
| VNRS | EXCLUDED | 1 | 1 | 11 | 0 |  |
| VNRS | ALREADY | 2 | 2 | 23 | 0 | 10 |
| ACCT | CLEAR | 79 | 77 | 999 | 19 | 581 |
| ACCT | MIXED | 9 | 9 | 75 | 3 |  |
| ACCT | EXCLUDED | 2 | 2 | 12 | 0 |  |
| ACCT | ALREADY | 1 | 1 | 19 | 2 | 16 |

Held courses come from held_subject_codes.json, matched by code and college. Fold counts use the minted M-ID files: a merged fold is an M-ID in coci_minted_memberships with two or more member courses. Courses are matched by control number through kb/status/subject_courses/<college>.json.

## Commercial Music (MUSC)

### Mixed, for Sam (9)

- Rio Hondo College MUST "Music and Integrated Technology", now MUSI (statewide_filing), 43 state courses. "Music and Integrated Technology": most courses already sit on MUSC M-IDs, but the heading does not say commercial.
- American River College MUSM "Music – Specializations in Music", now MUSI (cobi), 24 state courses. Same "Specializations in Music" heading as Sacramento City MUSM, already on MUSC, but the heading does not say commercial.
- Diablo Valley College MUSX "Music Industry Studies", now MUSI (cobi), 24 state courses. "Music Industry Studies" is commercial in substance; COBI set MUSI; heading does not say commercial.
- Norco College MIS "Music Industry Studies", now MUSI (statewide_filing), 14 state courses. "Music Industry Studies"; Moreno Valley MIS with the same heading is printed "Commercial Music (Music Industry Studies)".
- Chabot College MURT "Music Recording Technology", now MUSI (cobi), 12 state courses. "Music Recording Technology", like Los Medanos RA and Citrus REC already on MUSC; heading does not say commercial.
- Mt. San Antonio College MUSA "Music Audio", now MUSI (statewide_filing), 12 state courses. "Music Audio" is audio production, like Miramar AUDI and Mt. San Jacinto AUD already on MUSC; heading does not say commercial.
- Cosumnes River College MUSM "Music - Specializations in Music", now MUSI (cobi), 10 state courses. Same "Specializations in Music" heading as Sacramento City MUSM, already on MUSC, but the heading does not say commercial.
- Folsom Lake College MUSM "Music - Specializations in Music", now MUSI (cobi), 10 state courses. Same "Specializations in Music" heading as Sacramento City MUSM, already on MUSC, but the heading does not say commercial.
- College of the Siskiyous MUSI "Music Industry", now MUSI (statewide_filing), 6 state courses. "Music Industry" is commercial in substance, but the heading does not say commercial.

### Clear, move (8)

| College | Local code | Printed name | Now | State courses | Catalog courses | Side | Held | In merged fold, other discipline |
|---|---|---|---|---:|---:|---|---:|---:|
| Antelope Valley College | MUSC | Commercial Music | MUSI | 23 | 0 | both |  | 9 |
| San Diego City College | MUSC | Music Commercial | MUSI | 17 | 0 | both |  | 3 |
| Long Beach City College | CMUSIC | Music, Commercial | MUSI | 16 | 16 | both |  | 4 |
| Citrus College | MUS | Music-Commercial | MUSI | 12 | 0 | state |  | 12 |
| Laney College | MUSIC-CM | Commercial Music | none | 10 | 0 | both |  | 2 |
| Monterey Peninsula College | MUSC | Commercial Music | MUSI | 3 | 3 | both |  | 0 |
| Lake Tahoe Community College | CMU | Commercial Music | MUSI | 1 | 0 | state |  | 0 |
| Moreno Valley College | MIS | Commercial Music (Music Industry Studies) | MUSI | 0 | 0 | catalog |  | 0 |

### Already on target (11)

- Citrus College MUSC "Music-Commercial", MUSC, 53 state courses. Already on MUSC.
- Foothill College MTEC "Music Technology", MUSC, 34 state courses. Already on MUSC.
- Sacramento City College MUSM "Specializations in Music", MUSC, 24 state courses. Already on MUSC.
- MiraCosta College MTEC "Music Technology", MUSC, 17 state courses. Already on MUSC.
- Citrus College REC "Recording Technology", MUSC, 16 state courses. Already on MUSC.
- Southwestern College RA&T "Recording Arts & Technology", MUSC, 14 state courses. Already on MUSC.
- Los Medanos College RA "Recording Arts", MUSC, 13 state courses. Already on MUSC.
- Mt. San Jacinto College AUD "Audio Production", MUSC, 9 state courses. Already on MUSC.
- Clovis Community College MUSCO "Commercial Music", MUSC, 7 state courses. Already on MUSC.
- Porterville College CMUS "Commercial Music", MUSC, 4 state courses. Already on MUSC.
- San Diego Miramar College AUDI "Audio Production & Engineering", MUSC, 2 state courses. Already on MUSC.

### Excluded false matches (12)

- Pasadena City College MUSC "Music", MUSI, 121 state courses. Local code MUSC but the heading is plain Music.
- West Valley College MUSC "Music", MUSI, 72 state courses. Local code MUSC but the heading is plain Music.
- Bakersfield College MUSC "Music", MUSI, 63 state courses. Local code MUSC but the heading is plain Music.
- Solano Community College MUSC "Music", MUSI, 60 state courses. Local code MUSC but the heading is plain Music.
- Victor Valley College MUSC "Music", MUSI, 42 state courses. Local code MUSC but the heading is plain Music.
- Santa Rosa Junior College MUSC "Music", MUSI, 36 state courses. Local code MUSC but the heading is plain Music.
- Porterville College MUSC "Music", MUSI, 22 state courses. Local code MUSC but the heading is plain Music.
- North Orange Continuing Education MUSC "Music - Noce", OLAD, 21 state courses. Local code MUSC; heading "Music - Noce", noncredit older-adult music on OLAD.
- Cerro Coso Community College MUSC "Music", MUSI, 11 state courses. Local code MUSC but the heading is plain Music.
- Modesto Junior College MUSC "Music", MUSI, 5 state courses. Local code MUSC but the heading is plain Music.
- Pasadena City College MUSP "Popular Music", MUSI, 4 state courses. "Popular Music" is not Commercial Music by its heading.
- Taft College MUSC "Music", MUSI, 1 state courses. Local code MUSC but the heading is plain Music.

## Licensed Vocational Nursing (VNRS)

### Mixed, for Sam (4)

- Modesto Junior College VOCNR "Nursing", now NRSR (statewide_filing), 19 state courses. Heading is plain "Nursing", but the code is VOCNR and all 19 courses are vocational nursing.
- College of Marin VOCN "Nursing Education Vocational", now VOCE (person), 4 state courses. Sam set VOCE on Dec 1 (noncredit short-term vocational); heading "Nursing Education Vocational"; courses are RN preceptor, TEAS prep, activity leader.
- Coalinga College VNPT "Vocational Nursing and Psych T", now NURP (cobi), 1 state courses. Combined heading "Vocational Nursing and Psych T"; on NURP; its one course is Math for the Medical Professions.
- Porterville College PTVN "Psychiatric Technology/Voc Nursing", now no common (none), 0 state courses. Combined heading "Psychiatric Technology/Voc Nursing"; catalog-only, no courses, no common code.

### Clear, move (24)

| College | Local code | Printed name | Now | State courses | Catalog courses | Side | Held | In merged fold, other discipline |
|---|---|---|---|---:|---:|---|---:|---:|
| City College of San Francisco | VOCN | Vocational Nursing - Licensed | NRSR | 28 | 0 | both | 1 | 12 |
| Southwestern College | VN | Vocational Nursing | NRSR | 23 | 12 | both |  | 4 |
| Chaffey College | NURVN | Nursing: Vocational | NRSR | 22 | 0 | both |  | 5 |
| Long Beach City College | VN | Nursing, Vocational Nursing | NRSR | 19 | 19 | both | 1 | 5 |
| Los Medanos College | VONUR | Nursing - Vocational | NRSR | 19 | 0 | both |  | 3 |
| Cuesta College | LVN | Licensed Vocational Nursing | NRSR | 15 | 0 | both |  | 0 |
| Santa Barbara City College | VN | Vocational Nursing | NRSR | 14 | 0 | both | 3 | 6 |
| Bakersfield College | VNRS | Vocational Nursing | NRSR | 13 | 0 | both |  | 6 |
| Riverside City College | NVN | Nursing LVN | NRSR | 12 | 0 | both |  | 6 |
| Lassen College | VN | Licensed Vocational Nursing | NRSR | 11 | 0 | both |  | 5 |
| Madera College | LVN | Licensed Vocational Nursing | NRSR | 11 | 0 | both |  | 9 |
| Imperial Valley College | VN | Nursing: Vocational | NRSR | 10 | 0 | both |  | 2 |
| Merced College | VOCN | Vocational Nursing | NRSR | 9 | 0 | both |  | 7 |
| Rio Hondo College | VN | Nursing-Vocational | NRSR | 8 | 0 | both |  | 2 |
| College of the Desert | VN | Vocational Nursing | NRSR | 6 | 0 | state |  | 0 |
| Sacramento City College | VN | Vocational Nursing | NRSR | 5 | 0 | both |  | 1 |
| Antelope Valley College | VN | Vocational Nursing | NRSR | 4 | 0 | both |  | 0 |
| Porterville College | VNRS | Vocational Nursing | NRSR | 4 | 0 | both |  | 0 |
| College of the Desert | NVN | Nursing, Vocational | NRSR | 3 | 0 | both |  | 0 |
| Mendocino College | LVN | Licensed Vocational Nursing | NRSR | 3 | 0 | both |  | 0 |
| Shasta College | VOCN | Vocational Nursing | NRSR | 3 | 0 | both |  | 1 |
| Copper Mountain College | VN | Vocational Nursing | NRSR | 2 | 0 | both |  | 0 |
| Crafton Hills College | VNUR | Vocational Nursing | none | 0 | 0 | catalog |  | 0 |
| Crafton Hills College | VNUR/N | Vocational Nursing (Noncredit) | none | 0 | 0 | catalog |  | 0 |

### Already on target (2)

- Citrus College VNRS "Vocational Nursing", VNRS, 20 state courses. Already on VNRS.
- College of the Redwoods VNC "Licensed Vocational Nursing", VNRS, 3 state courses. Already on VNRS.

### Excluded false matches (1)

- Merritt College V/NUR "Nursing", NRSR, 11 state courses. Heading "Nursing"; all 11 courses are Fundamentals of Nursing on NRSR M-IDs.

## Accounting (ACCT)

### Mixed, for Sam (9)

- Mt. San Antonio College BUSA "Business: Accounting", now BUSI (statewide_filing), 20 state courses. Combined heading "Business: Accounting".
- Diablo Valley College BUSAC "Business Accounting", now BUSI (statewide_filing), 15 state courses. Combined heading "Business Accounting".
- College of the Desert BUAC "Business/Accounting", now BUSI (statewide_filing), 13 state courses. Combined heading "Business/Accounting".
- Mt. San Jacinto College ACCT "Accounting/Bookkeeping", now BUSI (statewide_filing), 9 state courses. Heading "Accounting/Bookkeeping" joins two names; courses are accounting and bookkeeping.
- Saddleback College EACT "Emeritus Accounting (Noncredit)", now OLAD (person), 5 state courses. Sam set OLAD on Nov 30 (noncredit older adults); "Emeritus Accounting".
- Chaffey College ACCTGFS "Accounting and Financial Planning", now BUSI (statewide_filing), 4 state courses. Combined heading "Accounting and Financial Planning"; 3 of its 4 courses are finance or tax.
- San Diego College of Continuing Education ACCT "Accounting", now VOCE (person), 4 state courses. Sam set VOCE on Nov 30 (noncredit short-term vocational), moving it off BUSI.
- North Orange Continuing Education BUSA "Business Accounting", now VOCE (family_rule), 3 state courses. Combined heading "Business Accounting". Noncredit, on VOCE by family rule.
- Copper Mountain College BUAC "Business – Accounting", now BUSI (statewide_filing), 2 state courses. Combined heading "Business – Accounting".

### Clear, move (79)

| College | Local code | Printed name | Now | State courses | Catalog courses | Side | Held | In merged fold, other discipline |
|---|---|---|---|---:|---:|---|---:|---:|
| College of San Mateo | ACTG | Accounting | BUSI | 51 | 0 | both |  | 13 |
| Foothill College | ACTG | Accounting | BUSI | 32 | 0 | both |  | 15 |
| Irvine Valley College | ACCT | Accounting | BUSI | 32 | 0 | both |  | 19 |
| Santa Monica College | ACCTG | Accounting | BUSI | 29 | 0 | both | 1 | 10 |
| De Anza College | ACCT | Accounting | BUSI | 28 | 0 | both |  | 17 |
| Glendale Community College | ACCTG | Accounting | BUSI | 28 | 0 | both | 1 | 14 |
| Orange Coast College | ACCT | Accounting | BUSI | 27 | 0 | both | 1 | 12 |
| Santa Ana College | ACCT | Accounting | BUSI | 27 | 22 | both | 1 | 16 |
| Fullerton College | ACCT | Accounting | BUSI | 25 | 0 | both |  | 15 |
| Cabrillo College | ACCT | Accounting | BUSI | 23 | 0 | both |  | 13 |
| Cerritos College | ACCT | Accounting | BUSI | 23 | 24 | both |  | 11 |
| Allan Hancock College | ACCT | Accounting | BUSI | 22 | 0 | both |  | 2 |
| Coastline Community College | ACCT | Accounting | BUSI | 22 | 0 | both | 2 | 12 |
| American River College | ACCT | Accounting | BUSI | 20 | 0 | both |  | 16 |
| Cosumnes River College | ACCT | Accounting | BUSI | 20 | 0 | both | 3 | 13 |
| Golden West College | ACCT | Accounting | BUSI | 20 | 0 | both |  | 13 |
| Mission College | ACC | Accounting | BUSI | 20 | 0 | both |  | 14 |
| Sacramento City College | ACCT | Accounting | BUSI | 20 | 0 | both |  | 16 |
| Rio Hondo College | ACCT | Accounting | BUSI | 18 | 0 | both | 2 | 9 |
| Riverside City College | ACC | Accounting | BUSI | 18 | 0 | both | 1 | 12 |
| Norco College | ACC | Accounting | BUSI | 16 | 0 | both | 1 | 12 |
| Saddleback College | ACCT | Accounting | BUSI | 16 | 0 | both |  | 12 |
| San Diego City College | ACCT | Accounting | BUSI | 16 | 0 | both |  | 13 |
| Skyline College | ACTG | Accounting | BUSI | 16 | 0 | both |  | 11 |
| Folsom Lake College | ACCT | Accounting | BUSI | 15 | 0 | both |  | 10 |
| Evergreen Valley College | ACCTG | Accounting | BUSI | 14 | 0 | both |  | 7 |
| MiraCosta College | ACCT | Accounting | BUSI | 14 | 0 | both | 1 | 8 |
| City College of San Francisco | ACCT | Accounting | BUSI | 13 | 0 | state |  | 11 |
| East Los Angeles College | ACCTG | Accounting | BUSI | 13 | 13 | both |  | 11 |
| San Diego Miramar College | ACCT | Accounting | BUSI | 13 | 0 | both |  | 10 |
| Fresno City College | ACCTG | Accounting | BUSI | 12 | 0 | both |  | 9 |
| Los Angeles City College | ACCTG | Accounting | BUSI | 12 | 12 | both |  | 7 |
| Moorpark College | ACCT | Accounting | BUSI | 12 | 0 | both | 2 | 6 |
| Moreno Valley College | ACC | Accounting | BUSI | 12 | 0 | both |  | 9 |
| Butte College | ACCT | Accounting | BUSI | 11 | 0 | both |  | 6 |
| Clovis Community College | ACCTG | Accounting | BUSI | 11 | 11 | both |  | 8 |
| Los Angeles Valley College | ACCTG | Accounting | BUSI | 11 | 7 | both |  | 9 |
| Pasadena City College | ACCT | Accounting | BUSI | 11 | 0 | both | 2 | 5 |
| Oxnard College | ACCT | Accounting | BUSI | 10 | 0 | both |  | 5 |
| San Diego Mesa College | ACCT | Accounting | BUSI | 10 | 0 | both |  | 10 |
| Crafton Hills College | ACCT | Accounting | BUSI | 9 | 0 | both |  | 1 |
| San Jose City College | ACCOUNTING (ACCTG) | Accounting | BUSI | 9 | 0 | state |  | 7 |
| Santa Barbara City College | ACCT | Accounting | BUSI | 9 | 0 | both |  | 5 |
| Santiago Canyon College | ACCT | Accounting | BUSI | 9 | 0 | both |  | 9 |
| Southwestern College | ACCT | Accounting | BUSI | 9 | 8 | both |  | 3 |
| Antelope Valley College | ACCT | Accounting | BUSI | 8 | 0 | both |  | 4 |
| Los Angeles Trade-Technical College | ACCTG | Accounting | BUSI | 8 | 8 | both |  | 6 |
| Palomar College | ACCT | Accounting | BUSI | 8 | 0 | both |  | 6 |
| Reedley College | ACCTG | Accounting | BUSI | 8 | 0 | both |  | 6 |
| Ventura College | ACCT | Accounting | BUSI | 8 | 0 | both |  | 5 |
| Chaffey College | ACCTG | Accounting | BUSI | 7 | 0 | both |  | 3 |
| Cuesta College | ACCT | Accounting | BUSI | 7 | 0 | both |  | 2 |
| Cypress College | ACCT | Accounting | BUSI | 7 | 0 | both |  | 5 |
| Long Beach City College | ACCTG | Accounting | BUSI | 7 | 7 | both |  | 4 |
| Los Angeles Harbor College | ACCTG | Accounting | BUSI | 7 | 6 | both |  | 6 |
| Madera College | ACCTG | Accounting | BUSI | 7 | 0 | both |  | 5 |
| San Bernardino Valley College | ACCT | Accounting | BUSI | 7 | 0 | both | 1 | 5 |
| Santa Barbara City College | ACTV | Accounting Vocational | none | 7 | 0 | both |  | 3 |
| Shasta College | ACCT | Accounting | BUSI | 7 | 0 | both |  | 3 |
| Solano Community College | ACCT | Accounting | BUSI | 7 | 0 | both |  | 4 |
| Yuba College | ACCT | Accounting | BUSI | 7 | 0 | state |  | 6 |
| Gavilan College | ACCT | Accounting | BUSI | 6 | 0 | both |  | 3 |
| Merced College | ACTG | Accounting | BUSI | 6 | 0 | both |  | 2 |
| West Valley College | ACCT | Accounting | BUSI | 6 | 0 | both |  | 3 |
| Woodland Community College | ACCT | Accounting | BUSI | 6 | 0 | both |  | 3 |
| Cañada College | ACTG | Accounting | BUSI | 5 | 0 | both |  | 3 |
| Copper Mountain College | ACCT | Accounting | BUSI | 5 | 0 | both |  | 1 |
| Los Angeles Southwest College | ACCTG | Accounting | BUSI | 5 | 5 | both |  | 5 |
| Napa Valley College | ACCT | Accounting | BUSI | 5 | 0 | both |  | 2 |
| Barstow Community College | ACCT | Accounting | BUSI | 4 | 0 | both |  | 3 |
| College of the Sequoias | ACCT | Accounting | BUSI | 4 | 0 | both |  | 4 |
| Imperial Valley College | ACCT | Accounting | BUSI | 4 | 0 | both |  | 2 |
| Los Angeles Pierce College | ACCTG | Accounting | BUSI | 4 | 0 | state |  | 4 |
| Porterville College | ACCT | Accounting | BUSI | 4 | 0 | both |  | 2 |
| West Los Angeles College | ACCTG | Accounting | BUSI | 4 | 5 | both |  | 3 |
| Los Angeles Mission College | ACCTG | Accounting | BUSI | 3 | 3 | both |  | 1 |
| Palo Verde College | ACC | Accounting | BUSI | 3 | 0 | both |  | 1 |
| San Joaquin Delta College | ACCT | Accounting | BUSI | 0 | 0 | catalog |  | 0 |
| San Jose City College | ACCTG | Accounting | BUSI | 0 | 0 | catalog |  | 0 |

### Already on target (1)

- Citrus College ACCT "Accounting", ACCT, 19 state courses. Already on ACCT.

### Excluded false matches (2)

- Santa Rosa Junior College BBK "Business Bookkeeping", BUSI, 8 state courses. "Business Bookkeeping" is not headed Accounting.
- Copper Mountain College ACC "Access", BUSI, 4 state courses. Local code ACC but heading is Access.

## Notes

- The Nov 24 statewide filing (_SUBJ_DISC, "a reviewer") files by local code, so every local code MUSC went to Music and every local code VN went to Nursing, whatever the heading. Before it, three CLEAR commercial headings were on MUSC: Antelope Valley MUSC, San Diego City MUSC and Monterey Peninsula MUSC. Ten CLEAR vocational nursing rows were on VNRS: Southwestern VN, Long Beach City VN, Santa Barbara City VN, Lassen VN, Imperial Valley VN, Rio Hondo VN, College of the Desert VN, Sacramento City VN, Antelope Valley VN and Copper Mountain VN. The same filing also moved ten plain-Music MUSC rows off MUSC; those are EXCLUDED here.
- Rows Sam set himself are all noncredit: San Diego Continuing Ed ACCT (VOCE), Saddleback EACT (OLAD), College of Marin VOCN (VOCE). They are MIXED.
- Fold counts for CLEAR rows, by the fold M-ID prefix: MUSC 30 (MUSI 27, WEXP 3); VNRS 74 (NRSR 60, DENT 4, HLTH 4, HTEC 2, BUSI 1, VOCE 1, RADT 1, HEIT 1); ACCT 581 (BUSI 547, WEXP 31, SOCS 3).
- Catalog course counts are 0 for most colleges because catalog_courses is only filled for some colleges; state_courses is the course count used in totals.
