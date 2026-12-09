# Mapped remint (S786, #4419) - dry run 2026-12-09

The work order: COBIx, issue #4419 (facts read Dec 8 2026, 5:35 to 6:00 PM PT on origin/main 210ad20f). Nothing is applied; no file outside this folder changed.

## Sam's rulings (Dec 8, 2026, Pacific time)

- 2026-12-08 16:12 PT: The mapped bar: outline text from at least 3 districts covering at least 25% of an M-ID's members, the outlines agreeing with each other (agreement runs before the bar test).
- 2026-12-08 16:39 PT: Release the art umbrella hold; the 131 art M-IDs are scored on their own evidence.
- 2026-12-08 16:41 PT: Sky runs the remint.
- 2026-12-08 17:24 PT: EMST M1058 and EMST M1022 stay separate. No merge.
- 2026-12-08 17:25 PT: DENT M1105 splits by TOP code into nursing/LVN, dental hygiene and other.
- 2026-12-08 17:25 PT: COMP M1038 splits by language into C, C++ and C#.

## Decisions beyond the rulings (Sky's default, S786, under the ask test; COBIx may bring to Sam)

- **D1** DENT M1105 keeps its id with the dental hygiene part; nursing/LVN mints under NRSR (Nursing); other mints under PHMT (Pharmacy Technology), the choice most worth a look. Signals beside TOP: the local subject codes separate the same way, and 0 of 3 nursing-to-dental-hygiene outline pairs link.
- **D2** The 25 DENT M1105 members folded into C-ID HIT 107 X stay members of DENT M1105, and so does a member whose display routes to a C-ID by its one approval (Moorpark HS M15; six COMP M1038 C++ members).
- **D3** COMP M1038 keeps its id with C++; C and C# mint under COMP. The two C-ID/CCN carriers go to C++ by title; the pipeline's carrier rule keeps a course with two approvals in its M-ID and assigns no part.
- **D4** EMST M1058 and EMST M1022 are not touched.
- **D5** The 563 existing ready M-IDs keep their ids; the pinned list kb/reference/mapped_mids.json labels them.

## Flagged for a look

1. The other part under PHMT (Pharmacy Technology) as PHMT M1105 (D1): the choice most worth a look. Its members are Glendale Community College EMS 242 (TOP 1251.00), San Bernardino Valley College HUMSV 133 (TOP 2104.00), Santa Rosa Junior College PHT 155 (TOP 1221.00); only the Santa Rosa course is coded pharmacy technology, and the other two are an EMS and a human services course. Sam's ruling makes them one part; the code is Sky's pick.
2. The nursing/LVN part under NRSR (Nursing) as NRSR M1298: 3 of its 6 members are vocational nursing by TOP (1230.20 or 1201) and local code (VOCN, VN, LVN), and Licensed Vocational Nursing has its own code, VNRS. The ruling names one nursing/LVN part, so it takes the broader Nursing code.
3. 26 DENT M1105 members stay on the kept id because they are folded into or routed to C-ID HIT 107 X (D2); 16 of them are nursing by TOP. They display under HIT 107 X, so no card shows them under DENT M1105, but the membership file keeps them on the dental hygiene id.
4. Descriptions: the COMP M1038 record's description is a C# course's, and the DENT M1105 record's is an Associate Degree Nursing course's. The rehearsal gives each new part the parent's description and marks it inherited; the apply should pick each part's description from its own members.
5. The new ids gap-fill where the parent's number is a live key under the code: DENT M1105 [nursing/LVN] -> NRSR M1298, COMP M1038 [C] -> COMP M1115, COMP M1038 [C#] -> COMP M1116; vacated slots and reservations are skipped.

## Validation

- **V0_pinned_564**: pass
- **V0b_split_ids_stand**: pass
- **P0_not_applied**: pass
- **V1_member_conservation**: pass
- **V2_new_ids_unique_and_free**: pass
- **V3_code_and_discipline**: pass
- **V4_articulations_land_once**: pass
- **V5_control_number_atomicity**: pass
- **V7_emst_untouched**: pass
- **V6_folds_still_apply**: pass
- **R1_rows_conserved**: pass
- **R2_records_added**: pass
- **R3_every_new_id_has_members**: pass
- **R4_articulations_moved**: pass

## What mapped writes

The 563 existing ready M-IDs keep their ids and every record field: the label is the pinned list `kb/reference/mapped_mids.json` (id, title, eligible courses, outlines, districts, the rulings). The 564th is the DENT nursing/LVN part; its id joins the list at the apply. Only the two splits change identity records.

## Allocated ids

| Part | Code | Wanted | New id | How |
|---|---|---|---|---|
| DENT M1105 [nursing/LVN] | NRSR | NRSR M1105 | NRSR M1298 | gap-filled (a live key) |
| DENT M1105 [other] | PHMT | PHMT M1105 | PHMT M1105 | kept number |
| COMP M1038 [C] | COMP | COMP M1038 | COMP M1115 | gap-filled (a live key) |
| COMP M1038 [C#] | COMP | COMP M1038 | COMP M1116 | gap-filled (a live key) |

## DENT M1105 "Pharmacology": TOP code's first four digits: 1230 or 1201 is nursing/LVN, 1240 is dental hygiene, anything else is other (#4419 section 3)

Kept id: the dental hygiene part. Members file: 41 rows.

| College | Code | Title | TOP | Part | Lands on | Why |
|---|---|---|---|---|---|---|
| Allan Hancock College | NURS 310 | Pharmacology | 1230.20 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Butte College | NSG 61 | Pharmacology | 1230.10 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Cerritos College | DH 127 | Pharmacology | 1240.20 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Chabot College | DHYG 54 | Pharmacology | 1240.20 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| City College of San Francisco | VOCN 41D | Pharmacology | 1230.20 | nursing/LVN | NRSR M1298 | the ruling's rule |
| City College of San Francisco | VOCN 51D | Pharmacology | 1230.00 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| College of Marin | NE 188 | Pharmacology | 1230.10 | nursing/LVN | NRSR M1298 | the ruling's rule |
| Cypress College | DH 250 C | Pharmacology | 1240.20 | dental hygiene | DENT M1105 | the ruling's rule |
| Cypress College | DH 423 C | Pharmacology | 1240.20 | dental hygiene | DENT M1105 | the ruling's rule |
| Fresno City College | AHLTH 12 | Pharmacology | 1208.00 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Fresno City College | DH 6B | Pharmacology | 1240.20 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Fresno City College | DH 716 | Pharmacology | 1240.20 | dental hygiene | DENT M1105 | the ruling's rule |
| Glendale Community College | EMS 242 | Pharmacology | 1251.00 | other | PHMT M1105 | the ruling's rule |
| Imperial Valley College | NURS 109 | Pharmacology | 1230.10 | nursing/LVN | NRSR M1298 | the ruling's rule |
| Lassen College | VN 50 | Pharmacology | 1201.00 | nursing/LVN | NRSR M1298 | the ruling's rule |
| Lassen College | NURS 1 | Pharmacology | 1230.10 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Long Beach City College | ADN 225 | Pharmacology | 1230.00 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Long Beach City College | VN 225 | Pharmacology | 1230.00 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Los Angeles Harbor College | NURSING 364 | PHARMACOLOGY | 1230.10 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Los Angeles Mission College | BIOLOGY 408 | Pharmacology | 0401.00 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Los Angeles Pierce College | NURSING 402 | Pharmacology | 1230.10 | nursing/LVN | NRSR M1298 | the ruling's rule |
| Los Angeles Southwest College | NURSING 523 | PHARMACOLOGY | 1230.10 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Los Angeles Valley College | BIOLOGY 408 | Pharmacology | 0401.00 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Madera College | LVN 140 | Pharmacology | 1230.20 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Madera College | LVN 113 | Pharmacology | 1230.20 | nursing/LVN | NRSR M1298 | the ruling's rule |
| Moorpark College | HS M15 | Pharmacology | 1201.00 | (dental hygiene) | DENT M1105 | routed to HIT 107 X by its one ASCCC approval; stays on the kept id (D2) |
| Moorpark College | NS M20 | Pharmacology | 1230.00 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Mt. San Antonio College | NURS 102 | Pharmacology | 1230.10 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Mt. San Antonio College | NURS 2 | Pharmacology | 1230.10 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Napa Valley College | HEOC 101 | Pharmacology | 1260.00 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Oxnard College | DH R322 | Pharmacology | 1240.20 | dental hygiene | DENT M1105 | the ruling's rule |
| Pasadena City College | DH 108 | Pharmacology | 1240.20 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Rio Hondo College | ADN 154 | Pharmacology | 1230.10 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Sacramento City College | DHYG 139 | Pharmacology | 1240.20 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| San Bernardino Valley College | HUMSV 133 | Pharmacology | 2104.00 | other | PHMT M1105 | the ruling's rule |
| Santa Rosa Junior College | PHT 155 | Pharmacology | 1221.00 | other | PHMT M1105 | the ruling's rule |
| Shasta College | DNTL 31 | Pharmacology | 1240.20 | dental hygiene | DENT M1105 | the ruling's rule |
| Taft College | DNTL 2131 | Pharmacology | 1240.20 | dental hygiene | DENT M1105 | the ruling's rule |
| Victor Valley College | ALDH 80 | Pharmacology | 1201.00 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| West Los Angeles College | BIOLOGY 408 | PHARMACOLOGY | 0401.00 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |
| Yuba College | NURS 26 | Pharmacology | 1230.10 | (dental hygiene) | DENT M1105 | pattern-folded into HIT 107 X; stays on the kept id (D2) |

## COMP M1038 "Programming in C++": lower-case the title and remove spaces; 'c#' is C#, else 'c++' is C++, else C (#4419 section 4)

Kept id: the C++ part. Members file: 41 rows.

| College | Code | Title | TOP | Part | Lands on | Why |
|---|---|---|---|---|---|---|
| College of Marin | COMP 235 | PROGRAMMING IN C++ | 0706.00 | C++ | COMP M1038 | the ruling's rule |
| East Los Angeles College | CS 116 | Programming in C++ | 0707.10 | (C++) | COMP M1038 | routed to COMP 122 by its one ASCCC approval; stays on the kept id (D2) |
| El Camino College | CSCI 25 | PROGRAMMING IN C | 0706.00 | C | COMP M1115 | the ruling's rule |
| Evergreen Valley College | COMSC 079C | Programming in C | 0706.00 | C | COMP M1115 | the ruling's rule |
| Foothill College | C S 020A | PROGRAMMING IN C# | 0707.00 | C# | COMP M1116 | the ruling's rule |
| Fullerton College | CIS 223 F | Programming in C++ | 0702.00 | C++ | COMP M1038 | the ruling's rule |
| Imperial Valley College | CIS 210 | Programming in C++ | 0707.10 | C++ | COMP M1038 | the ruling's rule |
| Los Angeles City College | CS 116 | Programming in C++ | 0707.10 | C++ | COMP M1038 | the ruling's rule |
| Los Angeles Mission College | CS 116 | PROGRAMMING IN C++ | 0701.00 | (C++) | COMP M1038 | routed to COMP 112 by its one ASCCC approval; stays on the kept id (D2) |
| Los Angeles Pierce College | CS 114 | Programming in C | 0701.00 | C | COMP M1115 | the ruling's rule |
| Los Angeles Pierce College | CS 116 | Programming in C++ | 0707.10 | (C++) | COMP M1038 | routed to COMP 122 by its one ASCCC approval; stays on the kept id (D2) |
| Los Angeles Southwest College | CS 114 | PROGRAMMING IN C | 0701.00 | C | COMP M1115 | the ruling's rule |
| Los Angeles Southwest College | CS 116 | Programming in C++ | 0707.10 | C++ | COMP M1038 | the ruling's rule |
| Los Angeles Trade Technical College | CS 115 | Programming in C# | 0707.10 | C# | COMP M1116 | the ruling's rule |
| Los Angeles Trade Technical College | CS 116 | Programming in C++ | 0707.10 | (C++) | COMP M1038 | routed to COMP 112 by its one ASCCC approval; stays on the kept id (D2) |
| Los Angeles Valley College | CO SCI 895 | PROGRAMMING IN C# | 0701.00 | C# | COMP M1116 | the ruling's rule |
| Los Angeles Valley College | CS 115 | PROGRAMMING IN C# | 0707.10 | C# | COMP M1116 | the ruling's rule |
| Mt. San Antonio College | CISP 41 | Programming in C# | 0707.10 | C# | COMP M1116 | the ruling's rule |
| Mt. San Antonio College | CISP 31 | Programming in C++ | 0707.10 | C++ | COMP M1038 | the ruling's rule |
| San Bernardino Valley College | CS 190 | Programming in C++ | 0707.10 | (C++) | COMP M1038 | routed to COMP 122 by its one ASCCC approval; stays on the kept id (D2) |
| West Los Angeles College | CS 116 | Programming in C++ | 0707.10 | C++ | COMP M1038 | the ruling's rule |
| Berkeley City College | CIS 23 | C# Programming | 0707.10 | C# | COMP M1116 | the ruling's rule |
| Cabrillo College | CS 19 | C++ Programming | 0706.00 | C++ | COMP M1038 | the ruling's rule |
| City College of San Francisco | CS 114B | C# Programming | 0707.10 | C# | COMP M1116 | the ruling's rule |
| College of Alameda | CIS 23 | C# PROGRAMMING | 0707.10 | C# | COMP M1116 | the ruling's rule |
| College of the Canyons | CMPSCI 235 | C Programming | 0706.00 | C | COMP M1115 | the ruling's rule |
| Irvine Valley College | CS 37 | C++ PROGRAMMING | 0706.00 | C++ | COMP M1038 | the ruling's rule |
| Irvine Valley College | CS 36 | C PROGRAMMING | 0706.00 | C | COMP M1115 | the ruling's rule |
| Mission College | CIS 40 | C++ Programming | 0707.10 | C++ | COMP M1038 | the ruling's rule |
| Pasadena City College | CIS 14 | C++ Programming | 0707.10 | C++ | COMP M1038 | the ruling's rule |
| San Joaquin Delta College | CSP 32A | C# Programming | 0707.10 | C# | COMP M1116 | the ruling's rule |
| Santa Ana College | CMPR 213 | C# Programming | 0707.10 | C# | COMP M1116 | the ruling's rule |
| Santa Barbara City College | CS 137 | C Programming | 0707.00 | C | COMP M1115 | the ruling's rule |
| Santa Monica College | CS 33 | C # Programming | 0707.10 | C# | COMP M1116 | the ruling's rule |
| Santa Monica College | CS 50 | C Programming | 0707.10 | C | COMP M1115 | the ruling's rule |
| Santa Monica College | CS 52 | C++ Programming | 0707.10 | C++ | COMP M1038 | the ruling's rule |
| Santiago Canyon College | CMPR 213 | C# Programming | 0701.00 | C# | COMP M1116 | the ruling's rule |
| Southwestern College | CIS 166 | C# PROGRAMMING | 0707.10 | C# | COMP M1116 | the ruling's rule |
| West Valley College | CIST 37 | C Programming | 0707.10 | C | COMP M1115 | the ruling's rule |
| Golden West College | CS G175 | C++ Programming 1 | 0707.10 | (C++) | COMP M1038 | routed to COMP 122 by its one ASCCC approval; stays on the kept id (D2) |
| Orange Coast College | CS A150 | C++ Programming 1 | 0707.10 | C++ | COMP M1038 | the ruling's rule |

## Articulations on the split ids

| Id | Exhibit | Earned by | Local | Part | Lands on |
|---|---|---|---|---|---|
| DENT M1105 | NURSING 402 - Pharmacology | Los Angeles Pierce College | NURSING 402 | nursing/LVN | NRSR M1298 |
| DENT M1105 | Licensed Vocational Nurse (LVN) - Active license within the last two years | Los Angeles Pierce College | NURSING 402 | nursing/LVN | NRSR M1298 |
| DENT M1105 | Registered Dental Hygiene (RDH) License | West Los Angeles College | BIOLOGY 408 | dental hygiene | DENT M1105 |

## CPL Pathways references to the split ids today

Each college's card names a split id through a peer's articulation. After the split the reference follows the part of the college's own course; a part keeps a reference only where a peer articulates that part.

| Card | Id | My courses | Peers | Part |
|---|---|---|---|---|
| CERRITOS COLLEGE / 1240 | DENT M1105 | DH 127 | Los Angeles Pierce College, West Los Angeles College | dental hygiene |
| FRESNO CITY COLLEGE / 1240 | DENT M1105 | DH 6B, DH 716 | Los Angeles Pierce College, West Los Angeles College | dental hygiene |

How each part's colleges keep a reference:

- DENT M1105 [nursing/LVN] -> NRSR M1298: carries 2 articulation(s) earned by Los Angeles Pierce College, so its 6 colleges' courses keep a credit-recommendation reference to NRSR M1298 with that peer.
- DENT M1105 [dental hygiene] -> DENT M1105: carries 1 articulation(s) earned by West Los Angeles College, so its 5 colleges' courses keep a credit-recommendation reference to DENT M1105 with that peer.
- DENT M1105 [other] -> PHMT M1105: no articulation lands here, so its 3 colleges (Glendale Community College, San Bernardino Valley College, Santa Rosa Junior College) carry no credit-recommendation reference from this course after the split; a peer's articulation of the part would add one.
- COMP M1038 [C] -> COMP M1115: COMP M1038 carries no articulation today, so none of its 9 colleges has a credit-recommendation reference from it, before or after.
- COMP M1038 [C++] -> COMP M1038: COMP M1038 carries no articulation today, so none of its 13 colleges has a credit-recommendation reference from it, before or after.
- COMP M1038 [C#] -> COMP M1116: COMP M1038 carries no articulation today, so none of its 12 colleges has a credit-recommendation reference from it, before or after.

## Dependents (#4419 section 7)

| File | Files | DENT M1105 | COMP M1038 | Fate | How |
|---|---:|---:|---:|---|---|
| `kb/coci_minted_courses.json` | 1 | 3 | 2 | moved | the apply adds the 4 part records (stamp _mapped_remint_split_from) and recounts the 2 kept records |
| `kb/coci_minted_memberships.json` | 1 | 1 | 1 | moved | the apply moves each leaving member row to its part's new key |
| `kb/coci_minted_singletons.json` | 1 | 0 | 0 | unaffected | neither split id is a stand-alone |
| `kb/coci_articulations.json` | 1 | 4 | 0 | moved | articulations follow their local course's part; the identities map is regenerated by kb/_identities_rebuild.py --apply |
| `kb/coci_curation.json` | 1 | 0 | 0 | unaffected | no overlay row on either id or pointing at one; Supabase kb_curation is confirmed by the fresh read |
| `kb/promotions.json` | 1 | 1 | 1 | unaffected | keyed by the kept ids, which do not change (the self-map is a no-op for kb/_rekey_promotions.py) |
| `kb/cid_articulation_joins.json` | 1 | 1 | 11 | regenerated | current_home names the kept ids only for members that stay (routed or C++); kb/_join_cid_articulations.py --write |
| `kb/reference/cid_pattern_folds.json` | 1 | 25 | 0 | unaffected | from_mid stays DENT M1105 for all 25 (D2); V6 shows every fold still applies |
| `kb/exhibit_side_by_side.json` | 1 | 3 | 0 | regenerated | kb/_build_side_by_side.py in the daily build |
| `kb/side_by_side.json` | 1 | 1 | 1 | regenerated | kb/_build_side_by_side.py in the daily build |
| `kb/exhibits_review_subjects.json` | 1 | 1 | 1 | regenerated | kb/_build_exhibits_review.py in the daily build |
| `unified_courses_members.js` | 1 | 1 | 1 | regenerated | excel_to_dashboard.py in the daily run |
| `unified_courses_data.js` | 1 | 1 | 1 | regenerated | excel_to_dashboard.py in the daily run |
| `coci_lookup_data.js` | 1 | 41 | 41 | regenerated | kb/_build_coci_lookup.py from the minted files |
| `cpl_pathways_ccr_data.js` | 1 | 2 | 0 | regenerated | kb/_build_cpl_pathway_ccr.py in the daily build |
| `cpl_pathways_membership_data.js` | 1 | 4 | 0 | regenerated | kb/_build_cpl_pathway_membership.py in the daily build |
| `credential_reference_data.js` | 1 | 3 | 0 | regenerated | excel_to_dashboard.py export_credential_reference() |
| `kb/status/subject_courses/*.json` | 116 | 41 (32 files) | 41 (33 files) | regenerated | kb/_build_subject_courses.py in the daily build |
| `kb/status/statewide_code_courses/*.json` | 25 | 13 (7 files) | 34 (1 files) | regenerated | kb/_statewide_subject_codes.py in the daily build |
| `kb/discipline_canonical_subj4.json` | 1 | 0 | 0 | unaffected | NRSR, PHMT and COMP are each their discipline's canonical code (V3); nothing is added |
| `kb/status/subject_decisions.json` | 1 | 0 | 0 | unaffected | names neither id |
| `kb/status/mid_readiness.json` | 1 | 0 | 0 | regenerated | the daily build |
| `kb/status/outline_hunt.json` | 1 | 0 | 0 | regenerated | the daily build |
| `kb/status/mid_outcomes_compare_*.json.gz` | 1 | 1 | 5 | regenerated | kb/_mid_outcomes_compare.py; the committed reads name the parent ids until it reruns |
| `kb/status/commons.json` | 1 | 0 | 0 | regenerated | the Commons build on main (#4414's card: 563 before, 564 after) |
| `kb/status/priority_items.json` | 1 | 0 | 0 | regenerated | main builds it |
| `kb/row_audit/latest.json` | 1 | 1 | 1 | regenerated | kb/_row_audit.py in the daily build |
| `kb/coci_retired_cards.json` | 1 | 0 | 0 | regenerated | the era-keyed flag builders, after ALIAS_MAPS registration |
| `kb/coci_inactive_cards.json` | 1 | 0 | 0 | regenerated | the era-keyed flag builders, after ALIAS_MAPS registration |
| `kb/coci_not_applicable.json` | 1 | 0 | 0 | regenerated | the era-keyed flag builders, after ALIAS_MAPS registration |

Not touched by this run: `course_outcomes`, any `.apply`, the runner, loads, EMST M1058 and EMST M1022.

## Honors

`{"split_ids_with_honors": [], "honors_of_pointing_at_split_ids": [], "pinned_with_an_honors_id": [], "note": "No honors_of re-key: the split ids keep their ids and the 563 change none."}`

## Next

1. COBIx reviews this dry run on #4419. The apply is a separate PR.
2. Run fresh_read.sql (one SELECT, one JSON value) right before the apply; save it as live.json (P3).
3. The apply PR runs the split recorded here (P1: the recomputed plan equals this receipt), adds the part's new id to kb/reference/mapped_mids.json, and registers the receipt in kb/alias_chain.py ALIAS_MAPS in the same commit, before the chain runs.
4. python3 kb/_post_apply_chain.py
5. python3 kb/_identities_rebuild.py --apply (the nursing/LVN part's two Pierce articulations need an identity entry).
6. Rerun the era-keyed flag builders (kb/_build_not_applicable.py, kb/_build_inactive_cards.py, kb/_build_retired_cards.py, kb/_build_noncredit_mirror_pairs.py, from kb/_wexp_remint.py) and commit their output with the re-keyed files.
7. After the merge, in the same cron window: dispatch supabase-rekey.yml with alias_map_path=kb/mapped_remint_out/2026-12-09/alias_map.json after a fresh live read (0 pairs move: every split id maps to itself), then dispatch daily-dashboard.yml.
8. Then run the Commons data build on main and confirm #4414's card reads 564, and the parts add to 15 and 35.
