# Sky ask: programs active in COCI but not in the current college catalog (set aside)
Written Tue Dec 15, 2026 by Programs, for COBIx to pass to Sky. Companion to sky_handoff_programs_20261214.md. Nothing is loaded, pushed or posted.

## What Sam ruled (Dec 15, 4:05 PM PT, in my words)
The Crafton rule applies statewide. A program that is active in COCI but missing from the college's current 2026-27 catalog is not a gap. It is set aside from the Offered denominator and noted as an optional COCI cleanup for the college. Nothing is marked pass or fail.

## Numbers (392 programs at 25 colleges, all checked against the 2026-27 catalog this session)
- Confirmed set aside: 303
- Found in the catalog after all (a match to stage, not set aside): 49
- Same program already loaded under another control number (listed twice): 18
- Needs a person: 22

## Ask 1 (rank 1): record the 303 as set-asides, not as program records
- Source: /workspace/programs/inventory_only_setaside_20261215/staged/<college-slug>/records/<cn>.json (one small file per program, same folder shape as the round 1 and round 2 staged records) and inventory_only_setaside_20261215.csv (college, COCI control number, title, catalog URL checked, reason, award).
- Each file has shape "inventory_only_setaside", no record body and no blocks, so do not run the program-requirements loader on it. Read the staging block: status, flag wording, catalog URL checked, reason, date, pass_fail null.
- Load as one dataset per college, marked as an optional COCI cleanup, never a gap and never pass/fail.
- CPL Pathways wording for these programs, exactly: "active on the Chancellor's Office curriculum inventory but not in the current college catalog". Do not show them as a normal program.
- Do not change any COCI status. The cleanup is the college's to choose.

## Ask 2 (rank 2): change the Offered denominator
- Offered (catalog items) for a college = programs in COCI that are active, minus the programs set aside here, plus nothing else. The 303 come out of the denominator at their colleges; they are not added to Collected and not counted as a gap.
- Those 303 are in the gap census today (harvest_gap_census.json); drop them from programs_by_college so the college's gap falls by the same count.
- Effect on the Dec 15 card numbers (colleges at 100% / programs still to pass), taking the 446 staged records as landed:
  - staged 446 only: 6 colleges / 1,491
  - plus the 303 set aside: 14 colleges / 1,188
  - plus the 18 listed twice treated as set aside: 14 / 1,170 (Sam to decide, see below)
  - plus the 49 matches staged: 20 / 1,121
  - plus the 22 "needs a person" settled: 23 / 1,099
- Newly at 100% with the 303 and the 446: Antelope Valley, Bakersfield, Barstow, CCSF, Crafton Hills, Merced, Ohlone, West Valley. The 49 matches add Cañada, Marin, San Mateo, ELAC, Foothill and Skyline.

## Ask 3: the 49 matches (my staging; the page is in the catalog and no record claims it)
- List: inventory_only_matches_to_stage_20261215.csv (the catalog URL or index checked and why each one is a match).
- Where: Sierra College 10; Cañada College 9; Foothill College 7; Pasadena City College 5; College of San Mateo 4; Skyline College 4; Southwestern College 4; El Camino College 3; College of Marin 1; East Los Angeles College 1; MiraCosta College 1.
- Most are a local A.A./A.S. degree the catalog prints beside the transfer degree, or an "AA or AS" combined heading (Sierra), or a renamed program (Skyline Interdisciplinary Studies options, Sierra Mechanical Computer Aided Design and Drafting, Marin Nursing, CSM Computer Science Applications and Development).
- They need the normal parse and load like the other staged records; I have not parsed them. Until they are parsed they stay in the still-to-pass count.

## Ask 4: listed twice (18): Sam decides
- List: inventory_only_listed_twice_20261215.csv. The catalog does print the program, but it is already loaded under another control number (for example Mt. SAC certificates, Sierra "AA or AS" pages, Southwestern 2.0 transfer degrees). These are not missing from the catalog, so I did not call them "not in the current catalog".
- Recommended: treat them as a COCI duplicate cleanup and take them out of the Offered denominator, so the page is counted once. This needs Sam's yes before Sky changes anything.

## Ask 5: needs a person (22): list kept, nothing set aside
- List: inventory_only_needs_a_person_20261215.csv. By college: Pasadena City College 8; Mt. San Antonio College 5; El Camino College 3; Sierra College 3; Grossmont College 2; MiraCosta College 1.
- Typical cause: a possible rename I could not prove from the catalog alone (Pasadena Child Care and Interpretation titles, Sierra Administrative Office Specialist "formerly Business Information Worker"), or an award printed differently (MiraCosta Personal Fitness Trainer).

## Data fixes noticed on main (not caused by this set)
- Record 08156 (Southwestern, titled Accounting) cites the Business Administration A.A. page. The page belongs to program 08159.
- Several earlier "same title and award already recorded" reasons in rounds 1 and 2 confused a local A.A./A.S. degree with the transfer degree (A.A.-T/A.S.-T). The 49 matches are the places where that changed the answer. The set-asides in this file replace those older reasons.
- Sierra catalog pages: earlier cached copies covered 38 of 64 departments, so I re-read all 64 department pages live (plain requests; the site has no robots.txt, 404). Sierra's real URL pattern is https://catalog.sierracollege.edu/departments/<department>/.

## Where the files are
/workspace/programs/inventory_only_setaside_20261215/ (staged/, the four CSVs, final2.json, scripts).

## Ask 6 (added Dec 15, about 4:45 PM PT): the 49 "found in the catalog after all" matches, staged as full program records

Folder: /workspace/programs/inventory_only_setaside_20261215/staged_matches/<college-slug>/records/<cn>.json. Same format and receipts as the round 1 and round 2 staged records (college, control_number, shape, title, award, source_url, record_shape 6, model, score, record with program and blocks, catalog_year, staging with confidence, machine_bar, match_confidence, match_why, flags, closed_list). The staging block also carries parser_notes and found_in_catalog_after_all. Summary list: staged_matches/staged_matches_20261215.csv.

- Staged: 46 of 49. At confidence 80 or better: 36 (32 at 85, 4 at 80). Below 80: 10 (2 at 60, 8 at 50).
- By college: Sierra 10, Cañada 9, Foothill 7, Pasadena 5, Skyline 4, Southwestern 4, San Mateo 3, and 1 each for Marin, ELAC, El Camino, MiraCosta.
- 16 of the 46 print program outcomes, and those are recorded. The Cañada, San Mateo, Skyline, Sierra and El Camino pages print none, as in rounds 1 and 2.
- Confidence uses the same rules as rounds 1 and 2: it starts from the match confidence, is capped at 85 when the state course list has no courses for the program, at 60 when the units do not add up, and at 50 when the state list exists and the record does not cover it or names courses outside it.

Could not stage (3), left open, needs a person:
- San Mateo 21963 Computer Aided Drafting certificate: the rename is not confirmed. The only drafting certificate printed is "CAD/Drafting Technology" Certificate of Achievement at 18 units, while COCI lists 21 units, and the catalog has no "formerly" note.
- El Camino 02529 Physics A.S. and 02540 Geography A.S.: the catalog prints the heading and a description, but no course list, units or outcomes under it, so there is no full record to stage.

Why some are below 80:
- 60: ELAC 08267 LVN to RN A.S. The page prints "TOTAL UNITS REQUIRED FOR MAJOR: 29", but the listed prerequisites and core add to more; and Pasadena 19245 Music A.A., where the units check is incomplete because repeat and elective rows print no units.
- 50: the state course list exists and the catalog names courses outside it or misses some (Cañada 05711, Foothill 19484, MiraCosta 34012, Pasadena 03123 and 43088, Southwestern 33655 and 38018). Sierra 21575 places none of the state list, because the renamed program uses new course codes (ADVM, AAD) where the state list has DES codes.

Parser notes worth knowing:
- The SMCCD parser (Cañada, San Mateo, Skyline) now keeps OR alternatives, treats starred rows as courses, drops "recommended" blocks, merges Cañada Kinesiology's movement-area tables into one "select 3 units" block, and marks the two Spanish core tables as alternatives. All 17 of those records add up.
- Foothill Art History (degree and certificate): the three support lists print no units per course, so they are one choose-units block of 12.5-14.5. The certificate uses the same course list as the degree.
- Sierra Chemistry: the second table is "Recommended Electives" and is left out.
- Pasadena pages that print the A.S. together with the certificate: the degree is the certificate requirements plus general education.
- Southwestern 19319: the emphasis list prints no units per course; the block asks for at least 18 units.
- ELAC 08267 was read by hand from the owner-uploaded PDF, pages 302-303.

Load: same as the other staged records, through kb/_program_requirements_load.py as a hand-filed read. These are ordinary program records, not set-asides. Nothing is loaded, pushed or posted.

Updated counts, with the 446 staged records and the 303 set-asides landed (colleges at 100% / programs still to pass):
- Before these matches: 14 / 1,188
- Plus the 46 staged matches: 18 / 1,142 (adds Marin, ELAC, Foothill, Skyline)
- Plus only the 36 matches at 80 or better: 16 / 1,152 (adds Marin, Skyline)
- Plus the 46 matches and the 18 listed-twice rows set aside (Sam to decide on those 18): 19 / 1,124
- The 3 matches that could not be staged stay in the still-to-pass count.
