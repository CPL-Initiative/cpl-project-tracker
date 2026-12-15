# Why "Not complete yet" is not "we lack the catalog" (Programs bot, Dec 14, 2026)

Data: main at 95f14d4c8 (Dec 14, 2026, 1:44 PM PT), commons_data.json live read of Dec 14, 2026 (8:11 AM PT) and the gap census committed on main. Sam's screenshot (8:37 AM PT) matches these figures.

## 1. Answer for Sam (plain words)
The table's "Not complete yet" is every Active program that does not have a strict passing record in the database. It is not a count of missing catalogs. Statewide it is 4,487 programs, and only 2,090 of those are still to pass. The other 2,397 are already counted as collected: 2,234 were read from the catalog with a gap noted (for example the units do not add up to the printed total, or the state's course file lists no courses), and 163 are set aside as active on the Chancellor's Office curriculum inventory but not in the current college catalog.
For the five colleges on his screen, 173 programs are "not complete": 64 are still to pass, 96 are collected with a gap noted, and 13 are set aside. Of the 77 that are still to pass or set aside, I recovered 55 from the live catalogs and staged them for Sky (49 earlier, plus 6 American River apprenticeship level certificates found on Dec 14 afternoon; see section 9); the rest are COCI cleanup (13), a pin that needs a person's confirm (8), or one empty catalog page (Hancock Barbering).

## 2. What the code means by "complete" and "not complete yet" (file:line, main 95f14d4c8)
- Table: commons_front.js:4535-4540 builds "Programs by college" with the columns College, BAR_PROG_COL ("Active programs complete, live read", commons_front.js:4545) and "Not complete yet". The cells come from progBase (commons_front.js:391-405): programs = lp.active (live COCI Active count), passing = lr.active_passing, and not complete = programs minus passing (same function, the "gap" field). The word "gap" in that column is just that subtraction.
- "Complete" (passing) = a row in program_requirement_records for an Active program with checks.coverage true, checks.invented true and checks.arithmetic "equal" or "unstated": kb/_program_requirements_score.py:1284-1297 (TAB_PASSING, counts_passing_on_tab); the live count builds that filter at kb/_commons_data_live.py:279 (PASSING_QS) and documents it at :36-40. Outcomes are not part of "complete": a record with no outcomes still counts (the PLO count is a separate figure, _commons_data_live.py:280).
- So "not complete yet" includes all of these, none of them split out in the table:
  1. no record at all (the census calls these "still to pass", causes no_closed_list, page_not_found, places_none, found_not_extracted, coverage_fails, extraction_error): kb/_harvest_gap_census.py:116 (CAUSES), shown as the tile "Programs still to pass" (commons_data.js:341-352; 2,090);
  2. a record that is loaded but fails a check, collected with the gap noted per Sam's Nov 28 "no hard gates" ruling (kb/_harvest_gap_census.py:217, :561; census collected_with_gaps = 2,234);
  3. Active in COCI but not in the current catalog, set aside (Sam, Dec 9; letters A and D only; census set_aside block, kb/_harvest_gap_census.py:726, = 163). commons_program_records.js:34-60 and :100-103 read this count as the target's "set aside". The typed 713 constant you asked about is gone: commit ad1e73435 (#4478/#4545) replaced it with the census count.
  4. records read but not loaded, or on an unmerged branch: the census cause not_loaded is 0 statewide, and none of the 173 lacks a record for that reason. Old harvest branches (for example origin/claude/harvest-american-river-s639) are superseded by main; I did not diff every branch.
- Exact reconciliation for the five colleges (live not complete = still to pass + collected with gap + set aside): Hancock 83 = 49+29+5; American River 37 = 6+28+3; Antelope Valley 10 = 2+8+0; Bakersfield 35 = 3+30+2; Barstow 8 = 4+1+3. Totals 173 = 64+96+13.
- Because the table is "complete, strict", no data-load bug is behind these numbers. The 2,090 headline and the table do not measure the same thing; Sky's cheapest fix is to split the column (ask 6).

## 3. The five colleges: every not-complete program by reason
Buckets as you defined them; the primary reason is shown. Full list with control numbers, titles, flags, staged confidence and URLs: /workspace/programs/incomplete_why_20261214.csv (173 rows).

| College | Active | Complete (live) | Not complete | (a) COCI-only, not in catalog | (b) in catalog, reader missed | (c) record read, one field/check fails | (d) noncredit read missed | (e) read, not loaded / branch | (f) other |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Allan Hancock | 223 | 140 | 83 | 8 | 30 | 29 | 15 | 0 | 1 |
| American River | 363 | 326 | 37 | 1 | 8 | 27 | 0 | 0 | 1 |
| Antelope Valley | 83 | 73 | 10 | 1 | 0 | 8 | 1 | 0 | 0 |
| Bakersfield | 244 | 209 | 35 | 2 | 3 | 26 | 0 | 0 | 4 |
| Barstow | 66 | 58 | 8 | 1 | 6 | 1 | 0 | 0 | 0 |
| Five colleges | 979 | 806 | 173 | 13 | 47 | 91 | 16 | 0 | 6 |

(c) is already counted as collected (gap noted), so for Sam's goal it is not work left. (f) = an empty catalog page (Hancock Barbering) plus 5 GE-pattern certificates collected with the gap noted. The 6 ARC apprenticeship level certificates first put in (f) as names-only were found with full requirements on Dec 14 afternoon and moved to (b); see section 9.

### Main reasons, with live spot-checks (plain GETs, robots.txt read first; no logins, no bot-check bypass)
1. **No state course list, so the reader never looked (b/d, 32 of Hancock's 49 still-to-pass).** Capture method no_closed_list (text_chars 0) in kb/program_requirements_college/allan_hancock/sources.json. Examples, all live in the 2026-27 catalog: 05849 Computer Science A.A. (https://hancockcollege.curriqunet.com/catalog/iq/28545/28876/31076), 05863 Art A.A. (…/31135), 05892 Fire Technology A.S. (…/31020).
2. **A reader bug hid Hancock's noncredit certificates (d).** The curriQunet walk keeps an entry only if its title has an award word (kb/_program_requirements_college.py:2840 CQ_AWARD, :3047 cq_is_program). Hancock titles end "- Cert of Completion" or "- Cert of Competency", so 20 of the 36 noncredit entries were never indexed (index 16 of 36; I ran the repo's own cq_index and cq_is_program on the live catalog). Examples: 45966 Microsoft Office Basics (…/28880/31533), 45964 Annual Firefighter In-Service Training (…/31513), 43741 Certified Registered Central Service Technician (…/31726). The census had called most of them "not found", and Sam's ruling letter B/C/D flagged them as not in the catalog. They are in the catalog.
3. **PDF title matching (b, Barstow).** Catalog prints "Certificate of Achievement, Warehousing and Logistics, Level 1"; COCI says "Warehousing & Logistics Level I" (40066). "Associate of Arts Degree for Transfer, Social Justice" (40024), "Child Development Level I – Associate Teacher Permit" (35770). Three Barstow programs set aside as COCI-only (35100, 40067, 39718) are printed in the PDF: https://www.barstow.edu/sites/default/files/media/pdf_document/2026/2627-Catalog-20260722.pdf (page numbers in the CSV).
4. **Catalog's own totals disagree (c, Bakersfield).** Live page for 32783 Political Science AA-T prints block totals 9+6+4+3 = 22 against a program total of 18. Nothing to recover; the college's catalog is inconsistent. This is the biggest (c) reason (861 statewide).
5. **COCI award differs from what the catalog prints (a/b).** Antelope Valley 33786 is a credit Yoga certificate (8 to under 16 units) in COCI; the catalog prints only a noncredit 216-hour Yoga certificate, and 0 of the state's 4 listed courses match. I treated it as COCI-only. Bakersfield 30711 Communication certificate: catalog page is a 12-unit certificate with 8 course options and the state lists 14 courses (5 match), so the page is probably a different award tier; staged at confidence 36 with that flag.

## 4. Statewide (census on main at 95f14d4c8; counts exact where the census gives them)
Not complete = 4,487 = 20,282 Active minus 15,795 complete.

| Group | Programs | What it is | Who fixes |
|---|---:|---|---|
| Still to pass | 2,090 | see below | |
| Collected, gap noted | 2,234 | counted as collected by Sam's rule | nothing, optional polish |
| Set aside (A 27, D 136) | 163 | COCI-only, college to confirm | COCI cleanup, but see below |

Still to pass (2,090):
- no closed list in the state's course file: 1,189 (238 of them have a candidate page pin from Sam's item-1 sort, 112 are noncredit). Code can fix: read the program's own catalog page by title and file it as "no_state_course_list" collected-with-gap. 377 programs already take this path. I proved it on Hancock: 24 of its 32 no-closed-list programs recovered and staged (5 more have a pin, 3 are COCI-only).
- page not found: 865 (sub-causes: not_found 573, page_claimed 261, catalog_lookup 30, refused 1; 76 have an item-1 pin; 197 are noncredit; Sam's not-in-catalog letter C 292 and B 44 sit in this group). Mix of reader misses (Hancock noncredit, Barstow title forms) and true COCI-only; at Hancock, 15 of 17 page_not_found programs were in the catalog and are staged (1 is COCI-only, 1 is an empty page).
- extracted but places none 30, found-not-extracted 3, coverage fails 2, extraction error 1.
- Noncredit programs: 320 of the 2,090 (15%), 249 of the 2,234, and 32 of the 163 set aside. This is the doc-hunt-heavy slice.
Set-aside check: in my sample of 13 D-letter programs at these colleges, 6 are printed in the current catalog (Hancock 43817, Bakersfield 09247, Barstow 35100, 40067, 39718, and ARC 40545, which has its own requirements on PDF p.179), 1 is a probable renamed title (ARC 16714), 6 are not printed (4 Hancock apprenticeships confirmed absent in 2026-27 and 2025-26, ARC POST modular, Bakersfield Commercial Music). So roughly half of the 136 D programs may be false COCI-only calls. This is a sample of 13, not a measurement of 136.

Collected with a gap noted (2,234): units do not add up to the printed total 861; state course file lists no course 377; other named gaps 476; GE units not read 137; GE-pattern certificate 135; course list differs from the state list 104; page text cut off 91; college-named 31; state lists it twice 22. (Exclusive buckets, first match wins; derived from census members' gaps and flags.)

Who can fix what (statewide):
- Sky (code): the 1,189 no-closed-list programs (read by title), the curriQunet "Cert of" title bug, PDF title forms, the 238+76 pinned pages, the table split, and re-checking D letters. In my sample of 64 still-to-pass programs, 45 (70%) were recoverable by plain reads, 6 more have a pin; if that held statewide it would be roughly 1,400 to 1,700 of the 2,090. That is an extrapolation from five colleges (Hancock alone is 39 of 49), not a measurement.
- Doc hunt / Sam only: none of the ARC level certificates (they were found, section 9), empty catalog pages (Hancock Barbering), noncredit programs in a separate catalog if one exists (Bakersfield 46263).
- COCI cleanup only: confirmed in the sample: 13 programs (listed in the CSV with three angles each).

## 5. Unblocked and staged for Sky (not loaded, nothing pushed)
Location: /workspace/programs/incomplete_why_20261214/staged/<slug>/records/<control>.json (same shape as kb/program_requirements_college/<slug>/records/<control>.json, plus a "staging" block with confidence 0-100, source URL, match reason, flags). Method: plain GETs of the live catalog page (curriQunet JSON, eLumen content API, Barstow PDF text), parsed by deterministic code (no model call; cq_extract.py, el_extract.py, stage_barstow.py in the same folder), scored with the repo's own kb/_program_requirements_score.py and kb/_program_confidence_bar.py. Nothing invented: a page I could not parse is not staged. I did not run them through kb/_program_requirements_load.py.

| College | Staged | Confidence 80+ | 50-79 | Under 50 | Pin only | COCI cleanup | Blocked |
|---|---:|---:|---:|---:|---:|---:|---:|
| Allan Hancock | 40 | 35 | 3 | 2 | 5 | 8 | 1 |
| American River | 6 | 6 | 0 | 0 | 2 | 1 | 0 |
| Antelope Valley | 1 | 1 | 0 | 0 | 0 | 1 | 0 |
| Bakersfield | 2 | 1 | 0 | 1 | 1 | 2 | 0 |
| Barstow | 6 | 5 | 0 | 1 | 0 | 1 | 0 |
| Total | 55 | 48 | 3 | 4 | 8 | 13 | 1 |

(Counts are of the 77 still-to-pass or set-aside programs; bands are read from each file's staging block.) Hancock includes 15 noncredit certificates, one of them set aside as COCI-only (43817 Pathways to U.S. Citizenship) that the catalog does print. Low-confidence ones (units mismatch, a close-but-not-exact title) say so in staging.flags.

## 6. Truly blocked after 3 angles (1) and the one action only Sam can take
- Hancock 45970 Barbering: the catalog page exists (…/28880/31598) but all three tabs are empty. Angles: index scan, tab fetch, 2025-26 archive. Action: ask the college to fill the page, or accept as named gap "noncredit_names_only".
- The 6 ARC apprenticeship level certificates listed here before are no longer blocked: all six have their own requirements in the current catalog (section 9).
Plus 8 pins that need a person's confirm because the title differs: Hancock 07181, 09515, 18575, 18576, 45033; ARC 04543 and 16714 (two-column PDF); Bakersfield 09247.

## 7. Ranked asks for Sky (framed for COBIx; nothing sent)
1. Read programs that have no state course list. kb/_program_requirements_college.py:2435-2470, :2626-2668, :6181 (method no_closed_list, "the lookup only records"); kb/_program_named_gaps.py:3028-3119 (no_state_course_list). Let the capture file the page it finds by title and flag it, for every college (S748's opt-in is off for all). 1,189 programs; Hancock proves it. Staged examples in my folder.
2. Fix cq_is_program for award words like "Cert of Completion" / "Cert of Competency": kb/_program_requirements_college.py:2840 (CQ_AWARD) and :3047-3066. Hancock goes from 16 to 36 noncredit entries; re-run the entry count for the other curriQunet colleges (I did not).
3. Load the 55 staged records (49 earlier plus 6 ARC level certificates) as hand-filed reads, one dataset per PR, confidence from each file's staging block. Start with the 48 at 80 or more.
4. Pin lookup: make the lookup take Sam's item-1 pins (314 still-to-pass programs have one) so a pinned page is read.
5. PDF title match: roman numerals to digits, "&" to "and", award-first headings ("Associate of Arts Degree for Transfer, X") and subtitles after a dash (Barstow 35770, 40024, 40066).
6. Split the Collect table's "Not complete yet" into still to pass / collected with a gap / set aside, from the census: commons_front.js:391-405 and :4535-4540 (data is already in census_programs, census_gap and the census files). Rename the headline "Programs still to pass" tile accordingly.
7. Re-run the not-in-catalog letter D check with the improved title matching; 6 of my 13 sampled D programs are printed in the catalog. Keep Sam's rule: COCI status is never changed.

## 8. What I could not verify
- I did not run the staged files through the loader or the page; one JSON-shape check is the same keys as the existing record files.
- ARC's PDF is two-column; the apprenticeship level sections were read from the web catalog page text, which is one column, and checked against the PDF text. ARC and AV/Bakersfield (cw group, 91 programs) were not individually re-read except for spot-checks of 1 live page (Bakersfield 32783).
- The statewide recovery rate is extrapolated from 5 colleges. The statewide noncredit count uses the COCI export's award text (June 17), not the live table.
- Bakersfield 46263 and Barstow 39151: "not found" rests on the catalog's own menu or PDF only; a separate noncredit catalog was not found.
- The live DB read (Dec 14, 8:11 AM PT) is not reproducible by me; I used the committed census and commons_data.json for it. The numbers reconcile exactly for all 5 colleges.

## 9. Follow-up (Dec 14, 2026, afternoon PT): the 6 American River apprenticeship level certificates
Correction: these are not names-only. Each level has its own "Certificate Requirements" section in the current 2026-27 catalog. The earlier reading stopped at the list of certificate names on PDF pages 153-154 and did not find the sections further on, because the PDF is two-column and several headings wrap onto two lines. The repo capture filed all six as not_found (kb/program_requirements_college/american_river/sources.json).

Where they are published (plain GET, robots.txt read first: only /*?term=* is disallowed, so the site search was not used):
- Web catalog program page, 2026-27: https://arc.losrios.edu/2026-2027-official-catalog/programs-of-study/list-of-programs/apprenticeship (one long page with every apprenticeship program and level; each section is headed "<title> Certificate" and carries "Catalog Date: January 1, 2027").
- Compiled 2026-27 PDF: https://arc.losrios.edu/catalog/compiled-catalog/arc-catalog-26-27.pdf (re-downloaded Dec 14, same file as before). Pages: 201 (Plumbers I), 202 (Plumbers II), 204 (Plumbers III), 218 (Sheet Metal Service Technician III), 219 (Sheet Metal Service Technician IV), 179 (Electrical III).
- Apprenticeship department page https://arc.losrios.edu/academics/programs-majors/apprenticeship repeats the same catalog content, including all six levels.
- 2025-26 archive: https://arc.losrios.edu/arc/main/doc/ARC03-Academics/ARC-Programs-and-Majors/catalog-archive/2025-26-catalog-20260101.pdf (from https://arc.losrios.edu/academics/programs-majors/catalog-archives). All six levels are printed there too. Electrical III and both Sheet Metal Service Technician levels have the same requirements and totals as 2026-27. The three Plumbers/Pipefitters levels were restructured for 2026-27: in 2025-26 they were stacked (Level I = PLUMB 100, PLUMB 110 and 4 units of PLUMB 298, total 12.5; Level II = Level I plus PLUMB 120 and 121, total 22.5; Level III = Level II plus PLUMB 130 and 140, total 35). The staged records use the current 2026-27 text.
- Program roadmaps https://arc.losrios.edu/academics/arc-program-roadmaps: no apprenticeship roadmaps (only electrical engineering maps mention "electrical").
- Site map https://arc.losrios.edu/sitemap: lists the apprenticeship, catalog archive and roadmap pages used above; no separate flyer or PDF for these levels.
- Side by side: the sibling levels were read from the same PDF and are on main (Electrical Level I 40536, II 40544, IV 40579; Sheet Metal Service Technician Level I 42157, II 42152; Plumbers/Pipefitters Level IV 39669). Only these six levels were missed.

| Control | Level | Found | PDF page | Printed requirements (2026-27) | Printed total | COCI cert units | Units match | Confidence |
|---|---|---|---:|---|---:|---:|---|---:|
| 39663 | Plumbers/Pipefitters Level I | yes | 201 | 8 units from a pool of 32 courses (HVACR 101; PLUMB 100, 110, 111, 120, 121, 122, 130, 131, 140, 141, 150, 160, 163, 164, 166, 168, 169, 170, 171, 200, 201, 202, 210, 211, 212, 240, 241; STMFT 104, 109, 113, 114) plus 4 units from HVACR 298, PLUMB 298, STMFT 298 | 12 | 12 | yes (award range 8 to under 16) | 90 |
| 39666 | Plumbers/Pipefitters Level II | yes | 202 | same pool, 16 units, plus 8 units from the three 298 work-experience courses | 24 | 24 | yes (16 to under 30) | 90 |
| 39668 | Plumbers/Pipefitters Level III | yes | 204 | same pool, 24 units, plus 12 units from the three 298 courses | 36 | 36 | yes (30 to under 60) | 90 |
| 42153 | Sheet Metal Service Technician Level III | yes | 218 | SMTEC 120 (2.5), SMTEC 121 (2.5); 18 units from the Level II certificate; 4 units from SHME 298 | 27 | 27 | yes (16 to under 30) | 90 |
| 42154 | Sheet Metal Service Technician Level IV | yes | 219 | SMTEC 130 (2.5), SMTEC 131 (2.5); 27 units from the Level III certificate; 4 units from SHME 298 | 36 | 36 | yes (30 to under 60) | 90 |
| 40545 | Electrical Level III | yes | 179 | ELECT 130 (3), ELECT 131 (3); 22 units from Electrical Apprenticeship Level II; 4 units from ELECT 298 | 32 | 32 | yes (30 to under 60) | 90 |

Staged: /workspace/programs/incomplete_why_20261214/staged/american_river/records/{39663,39666,39668,42153,42154,40545}.json, same shape as before, built by stage_arc.py from the web catalog page text, scored with the repo scorer (all six pass coverage, invented and arithmetic "equal"). The nested levels follow the shape of the sibling records on main (40544, 42152): the block that names the prior level certificate has no courses, and the state-listed courses it stands for are in missing_explained. Confidence 90 is my judgment (exact heading match, web page and PDF agree, printed total equals the COCI units); the machine bar is lower (60, 60, 60, 43, 33, 43) because the state course list is the union of the apprenticeship's courses. Nothing loaded, nothing pushed.

Effect on the counts: staged total goes from 49 to 55; truly blocked after 3 angles goes from 7 to 1 (Hancock 45970 Barbering). 40545 stays set aside as letter D in the census, but the catalog prints it, so it is a wrong set-aside, not COCI-only.
Not verified: I did not find out why the capture missed exactly these six levels and not their siblings; I did not run the site search (robots.txt disallows it); and I did not load the staged records.
