# Gaps: what could not be retraced, and colleges with no path

Draft by COBIx, 2026-12-09, from origin/main c86bf22e (commons_data written 2026-12-09 09:49Z). Source of every row: kb/college_collection_paths.json (same folder). Nothing here has been pushed or posted.

## Counts

| Data type | Records | Retraced with a path | Retraced: no public path found (method none) | Unknown (cannot be retraced) |
|---|---:|---:|---:|---:|
| catalog/programs | 118 | 118 | 0 | 0 |
| program outcomes (PLOs) | 118 | 112 | 0 | 6 |
| course SLOs | 118 | 94 | 16 | 8 |
| course objectives | 118 | 80 | 29 | 9 |
| **All** | 472 | 404 | 45 | 23 |

## 1. Unknown: the path cannot be retraced (method "unknown")

| College | Data type | What is missing |
|---|---|---|
| Barstow Community College | course SLOs | whether the college has an eLumen tenant at all and its address |
| Barstow Community College | course objectives | whether the college has an eLumen tenant at all and its address |
| Calbright College | program outcomes (PLOs) | 0 of 12 Active programs carry outcomes; the committed records do not say whether the catalog prints none or the extractor did not file them. Check one record per award type at the college. |
| El Camino College | program outcomes (PLOs) | 0 of 187 Active programs carry outcomes; the committed records do not say whether the catalog prints none or the extractor did not file them. Check one record per award type at the college. |
| Glendale Community College | course SLOs | which system holds the college's course outlines of record: Sam's spec says an eLumen trial shell, the census says Coursedog (list only, no reader), and neither has been read |
| Glendale Community College | course objectives | which system holds the college's course outlines of record: Sam's spec says an eLumen trial shell, the census says Coursedog (list only, no reader), and neither has been read |
| Madera College | course SLOs | a re-test on current Active courses (Chaffey method: public entity list via /Catalog/_getNavigation and _getPage, then report 225/1225); not done for this college |
| Madera College | course objectives | a re-test on current Active courses (Chaffey method: public entity list via /Catalog/_getNavigation and _getPage, then report 225/1225); not done for this college |
| Mendocino College | course SLOs | whether the college has an eLumen tenant at all and its address |
| Mendocino College | course objectives | whether the college has an eLumen tenant at all and its address |
| Merced College | course SLOs | which system holds the college's course outlines of record: Sam's spec says an eLumen trial shell, the census says Coursedog (list only, no reader), and neither has been read |
| Merced College | course objectives | which system holds the college's course outlines of record: Sam's spec says an eLumen trial shell, the census says Coursedog (list only, no reader), and neither has been read |
| Merced College | program outcomes (PLOs) | 0 of 165 Active programs carry outcomes; the committed records do not say whether the catalog prints none or the extractor did not file them. Check one record per award type at the college. |
| North Orange Continuing Education | program outcomes (PLOs) | 0 of 107 Active programs carry outcomes; the committed records do not say whether the catalog prints none or the extractor did not file them. Check one record per award type at the college. |
| Palo Verde College | course objectives | the data call behind the public view (whether a portalapi-pvc host exists like LACCD, or the guest sign-in is needed); Courses did not probe it, and eLumen belongs to Sky as Sam's delegate |
| Rio Hondo College | program outcomes (PLOs) | 0 of 321 Active programs carry outcomes; the committed records do not say whether the catalog prints none or the extractor did not file them. Check one record per award type at the college. |
| San Diego College of Continuing Education | program outcomes (PLOs) | 0 of 138 Active programs carry outcomes; the committed records do not say whether the catalog prints none or the extractor did not file them. Check one record per award type at the college. |
| Victor Valley College | course SLOs | a re-test on current Active courses (Chaffey method: public entity list via /Catalog/_getNavigation and _getPage, then report 225/1225); not done for this college |
| Victor Valley College | course objectives | a re-test on current Active courses (Chaffey method: public entity list via /Catalog/_getNavigation and _getPage, then report 225/1225); not done for this college |
| Woodland Community College | course SLOs | the eLumen tenant address (Woodland guessed wcc.elumenapp.com; Yuba not found, may share Woodland's tenant; hunt says its eLumen catalog is not the catalog its harvest capture names) |
| Woodland Community College | course objectives | the eLumen tenant address (Woodland guessed wcc.elumenapp.com; Yuba not found, may share Woodland's tenant; hunt says its eLumen catalog is not the catalog its harvest capture names) |
| Yuba College | course SLOs | the eLumen tenant address (Woodland guessed wcc.elumenapp.com; Yuba not found, may share Woodland's tenant; hunt says its eLumen catalog is not the catalog its harvest capture names) |
| Yuba College | course objectives | the eLumen tenant address (Woodland guessed wcc.elumenapp.com; Yuba not found, may share Woodland's tenant; hunt says its eLumen catalog is not the catalog its harvest capture names) |

## 2. Colleges with no path at all for course SLOs and course objectives

"No path" = method none or unknown on both outline types, so no reader, hand-over or route can run today. Courses = Active-program courses still without SLOs (coverage basis of commons_data catalog_coverage).

| College | Why (state) | Active-program courses needing SLOs | Next move recorded |
|---|---|---:|---|
| Barstow Community College | unknown | 302 | whether the college has an eLumen tenant at all and its address |
| Cañada College | none_found | 425 | www.curricunet.com robots Disallow: / (whole host) |
| College of the Canyons | none_found | 1,188 | no public COR found |
| College of the Sequoias | none_found | 695 | folder and SharePoint list pages: HTTP 401 (on the #4446 skip list) |
| Copper Mountain College | blocked | 192 | census recorded refused at cmccd.curriqunet.com |
| Cypress College | sam_hunting | 1,070 | Sam is on these (kb/cor_routes.json group "sam") |
| Fullerton College | sam_hunting | 1,409 | Sam is on these (kb/cor_routes.json group "sam") |
| Glendale Community College | unknown | 1,004 | which system holds the college's course outlines of record: Sam's spec says an eLumen trial shell, the census says Coursedog (list only, no reader), a |
| Hartnell College | none_found | 533 | no reader for Coursedog (hunt reason: list_only) |
| Madera College | unknown | 471 | a re-test on current Active courses (Chaffey method: public entity list via /Catalog/_getNavigation and _getPage, then report 225/1225); not done for  |
| Mendocino College | unknown | 537 | whether the college has an eLumen tenant at all and its address |
| Merced College | unknown | 618 | which system holds the college's course outlines of record: Sam's spec says an eLumen trial shell, the census says Coursedog (list only, no reader), a |
| Napa Valley College | blocked | 445 | census recorded refused at nextcat.napavalley.edu |
| North Orange Continuing Education | sam_hunting | 309 | Sam is on these (kb/cor_routes.json group "sam") |
| Ohlone College | blocked | 739 | census recorded refused at www.curricunet.com |
| San Jose City College | blocked | 355 | census recorded unreached at sjcc.curricunet.com |
| Santa Monica College | none_found | 1,343 | robots.txt on santamonica.curriqunet.com is User-agent: * / Disallow: / (Dec 8) |
| Skyline College | none_found | 266 | www.curricunet.com robots.txt is Disallow: / for the whole host (affects Skyline and Cañada) |
| Taft College | none_found | 356 | Client Challenge on the COR page (not bypassed) |
| Victor Valley College | unknown | 842 | a re-test on current Active courses (Chaffey method: public entity list via /Catalog/_getNavigation and _getPage, then report 225/1225); not done for  |
| Woodland Community College | unknown | 242 | the eLumen tenant address (Woodland guessed wcc.elumenapp.com; Yuba not found, may share Woodland's tenant; hunt says its eLumen catalog is not the ca |
| Yuba College | unknown | 443 | the eLumen tenant address (Woodland guessed wcc.elumenapp.com; Yuba not found, may share Woodland's tenant; hunt says its eLumen catalog is not the ca |

Total Active-program courses without SLOs at these colleges: 13,784.

## 3. Routes found but not built, or loaded by nobody yet

| College | State | Route | Reach estimate (source) |
|---|---|---|---|
| American River College | read_not_loaded | arc.losrios.edu program pages, e.g. https://scc.losrios.edu/<slug>?tab=2 (index /academics/programs-majors) | Courses rubric: start 60, +20 title matches COCI, +15 units match, +5 close title, cap 95 (5,853 of 6,787 rows |
| Calbright College | route_known_never_run | Sam spec C 2026-11-29: eLumen trial shell; address not recorded in the registry |  |
| Chaffey College | route_found_not_built | https://chaffey.curriqunet.com/DynamicReports/AllFieldsReportByEntity/{CourseId}?entityType=Course&reportId=22 | Courses: 40 of 40 random Active courses printed SLOs (median 4) and objectives (median 8.5) |
| Coalinga College | route_known_never_run | Sam spec C 2026-11-29: eLumen trial shell; address not recorded in the registry |  |
| College of San Mateo | route_found_not_built | https://www.collegeofsanmateo.edu/articulation/outlines.asp (e.g. .../courseoutlines/psyc/PSYC100COR11-16-23.p | Courses 65; only about half the courses have a PDF; 62 of 882 listed outlines dated 2024, none 2025-2026 |
| Compton College | route_known_never_run | Sam spec C 2026-11-29: eLumen trial shell; address not recorded in the registry |  |
| Cosumnes River College | read_not_loaded | crc.losrios.edu program pages, e.g. https://scc.losrios.edu/<slug>?tab=2 (index /academics/programs-majors) | Courses rubric: start 60, +20 title matches COCI, +15 units match, +5 close title, cap 95 (5,853 of 6,787 rows |
| Cuyamaca College | route_found_not_built | https://www.cuyamaca.edu/committees/curriculum/outlines/index.php (e.g. .../outlines/files/soc/SOC114.pdf) | Courses 85; COBIx counts 648-733 of 738 proxy courses depending on suffixed file names |
| El Camino College | route_found_not_built | https://www.elcamino.edu/academic-senate/college-curriculum-committee/course-outlines-of-record/index.php | Courses call; 840 of 1,009 proxy courses (83%) matched; 4 sampled PDFs printed SLOs and objectives |
| Folsom Lake College | read_not_loaded | flc.losrios.edu program pages, e.g. https://scc.losrios.edu/<slug>?tab=2 (index /academics/programs-majors) | Courses rubric: start 60, +20 title matches COCI, +15 units match, +5 close title, cap 95 (5,853 of 6,787 rows |
| Grossmont College | route_found_not_built | https://www.grossmont.edu/faculty-staff/curriculum-committee/course-outlines/index.php | Courses call; 723 of 1,027 proxy courses (70%) matched by simple code, real overlap higher |
| Imperial Valley College | route_known_never_run | https://imperial.simplesyllabus.com (tenant probe, Courses Dec 8) ; https://imperial.curriqunet.com/ (census) | Courses 70; ENGL C1000 prints SLOs (3) and objectives |
| Monterey Peninsula College | handover_not_loaded | GitHub branch claude/mpc-cor-handover @ 727b7a0473aee2cc2b7cbd130fa581e90056744b: mpc_cor.csv (1,236 courses,  | #4452 asks default 85; rows at 90 load at 85; 9 rows at 70 keep 70; ENGL 2 (35) and POLS 90 (55) held. Courses |
| Moorpark College | route_found_not_built | https://catalog.vcccd.edu/course-search/ ; details API https://catalog.vcccd.edu/course-search/api/?page=fose  | Courses 35; one detail read (Moorpark ACCT M01: 3 SLOs, 14 objectives); Ventura and Oxnard details not yet see |
| Mt. San Antonio College | partial | https://www.mtsac.edu/slo/ (read 44710704435, Nov 20, 5 parts; 1,073 SLO rows loaded) | older gate-based read; rows carry no per-row confidence |
| Oxnard College | route_found_not_built | https://catalog.vcccd.edu/course-search/ ; details API https://catalog.vcccd.edu/course-search/api/?page=fose  | Courses 35; one detail read (Moorpark ACCT M01: 3 SLOs, 14 objectives); Ventura and Oxnard details not yet see |
| Palo Verde College | route_found_not_built | https://www.paloverde.edu/accreditation/slo.html (174 courses, 501 SLOs, older course codes); intended: https: | Courses 70 for the Acalog route; queue.json row is held (Oct 23) pending a verdict lift |
| Sacramento City College | read_not_loaded | scc.losrios.edu program pages, e.g. https://scc.losrios.edu/<slug>?tab=2 (index /academics/programs-majors) | Courses rubric: start 60, +20 title matches COCI, +15 units match, +5 close title, cap 95 (5,853 of 6,787 rows |
| San Bernardino Valley College | route_found_not_built | https://www.valleycollege.edu/accreditation/comprehensive_slo_spreadsheet.pdf (164 pages, created Oct 14, 2024 | Courses call; 568 of 654 proxy courses (87%) matched |
| San Joaquin Delta College | handover_not_loaded | GitHub branch claude/delta-slo-handover @ 863dba0abd46909666da572cdc3828fef7f3b6cf: delta_slo.csv (3,775 SLO r | every row 90 (Courses parse); 7 courses repeat an SLO as printed; 26 rows hold a literal ? from the source |
| Santa Barbara City College | route_found_not_built | https://sbcc.curriqunet.com/ ; SBCC curriculum page https://www.sbcc.edu/curriculumcommittee/curricunet/ | Courses: up to 1,397 courses if a browser reader works |
| Santa Rosa Junior College | route_found_not_built | https://portal.santarosa.edu/SRweb/SR_CourseOutlines.aspx?ck=<SUBJ><NUM>, for example ck=MATH1C (a course-key  | Courses call: 24 random proxy codes all answered 200, 18 printed outlines (SLO median 2.5, objectives median 7 |
| Sierra College | route_found_not_built | https://catalog.sierracollege.edu/course-outlines/ (1,305 outline pages, e.g. /course-outlines/biol-0001/) | Courses 70; 20 of 24 random pages filled, 4 empty (ADVM 67, BUS 145, ENGL 1A, HUM 300H) |
| Southwestern College | route_found_not_built | https://www.swccd.edu/administration/institutional-research-and-planning/student-learning-outcomes-slo/outcome | Courses call; 801 of 1,100 proxy courses (73%) matched |
| Ventura College | route_found_not_built | https://catalog.vcccd.edu/course-search/ ; details API https://catalog.vcccd.edu/course-search/api/?page=fose  | Courses 35; one detail read (Moorpark ACCT M01: 3 SLOs, 14 objectives); Ventura and Oxnard details not yet see |

## 4. Cross-check with collect_hunts.json (kind outline_source)

collect_hunts.json holds 45 outline_source rows for 45 distinct colleges (the brief said 45 rows covering 48 colleges; the rows are one per college, so 45 rows = 45 colleges). The 48 is the count of colleges whose commons_data outline_system is empty (48). Every one of the 45 hunted colleges is in that 48; the other 3 have no hunt row: Calbright College, Chaffey College, Palo Verde College. (Chaffey has since been solved by Courses; Calbright and Palo Verde have route notes but no hunt row.)

Hunt rows that still say "the census found no course outline system" although this registry records a route, hand-over or reader for the college (19): American River College, Coalinga College, College of San Mateo, Compton College, Cosumnes River College, Cuyamaca College, El Camino College, Folsom Lake College, Grossmont College, Monterey Peninsula College, Moorpark College, Oxnard College, Sacramento City College, San Bernardino Valley College, San Joaquin Delta College, Santa Rosa Junior College, Sierra College, Southwestern College, Ventura College. These rows are stale until a registry row replaces the census verdict.

## 5. Other gaps in the evidence

- **PLOs have no lane of their own.** Records are filed with the program read; for 6 colleges (Calbright, El Camino, Merced, NOCE, Rio Hondo, SDCCE) no Active program carries outcomes, and nothing committed says whether the catalog prints none or the extractor skipped them.
- **#4446 is not merged.** kb/reference/blocked_hosts.json and kb/_blocked_hosts.py are not on origin/main; the robots_status values here come from the Courses notes, #4446, #4449 and kb/reference/programs/item1_sort_20261202.md. Where the sort says only "robots: blocked" (nine LACCD colleges, Ohlone, Clovis) the status is unknown, not disallowed.
- **Inferred "allowed".** For colleges the reader has read, robots_status "allowed" is inferred from the census Reader asking robots.txt first; no per-host robots answer is committed for them. A registry column fed by the Reader's own robots answer would make it recorded.
- **Grok drops.** Cerro Coso, College of the Desert, Evergreen Valley, Lassen and Mt. San Jacinto were read by the Grok COR collection; the reader code is outside the tracker repo (private CPL-Initiative/cor-collection-drops), so reader_path points at the intake check only.
- **Los Rios Nov 28 read** is on the Courses box (evidence/cor_lightning/losrios), not committed.
- **Delta PLO book** (43 pages, handed over Dec 9, 6:46 AM PT) is on the Courses box only; Sam has not answered the offer to push it.
- **Hand-filed catalogs** (American River, Cañada, Cerro Coso, CCSF, Cosumnes River, Folsom Lake, Porterville, Sacramento City) record who fetched and when; De Anza's hand-filed copy is retired.
