# Chaffey College: does it publish course SLOs anywhere besides its outlines? (Dec 10, 2026)

Prepared by Courses for Sam, who asked on Dec 10, 2026 at 5:40 PM PT: "can you check to see if chaffey has slos anywhere else...on syllabi maybe?" Written about 6:00 PM PT. This was read-only work: plain GETs only, robots.txt respected, no logins, no eLumen, no curricunet.com requests, no college contact and no pushes. The evidence is in `evidence/chaffey_slo_2026-12-10/`, and every request with its status and time (PT) is in `http_status_log.txt` there.

Terms: an **SLO** (student learning outcome) is a statement of what a student should know or be able to do after a course. Chaffey calls these **CLOs** (course learning outcomes). **Objectives** are the older "upon completion the student will be able to" list on an outline. A **COR** is the course outline of record. **currIQunet** is the curriculum system that publishes Chaffey's outlines and catalog. **Active-program courses** are the courses that sit in programs the state lists as Active; for Chaffey, `commons_data.json` counts 887 of them.

## Bottom line

**The premise behind the question is out of date. Chaffey's own public outlines print SLOs.** Chaffey's currIQunet "Course Outline" report (report 225) and its "Course Outline - PDF" report (report 1225) both have a separate **Student Learning Outcomes** section. I checked again today, Dec 10, between 5:43 and 5:50 PM PT:
- A fresh random sample of 30 Active courses from 25 subjects: **30 of 30 printed SLOs** (median 3, range 3 to 8) and objectives (median 8).
- On Dec 8, a random sample of 40 Active courses printed SLOs in 40 of 40 cases. Taken together, 70 of 70 printed SLOs. By the rule of three, at least about 96% of Chaffey's Active courses print SLOs, with 95% confidence.
- The Oct 13, 2026 verdict that said "objectives only" came from one stale record, ACCTG 1A id 2368. That record is not on Chaffey's current public course list and shows 0.00 units. Courses found this on Dec 8, and COBIx confirmed it on #4411.
- Chaffey's current outcomes FAQ (`https://www.chaffey.edu/outcomes/aces-faqs.php`) says: "The CLOs and ACES outcomes are now listed in the Course Outline of Record (COR) for each course under Student Learning Outcomes section of the COR." The older FAQ that said CLOs "are found in each course's syllabus" (`/outcomes/faq.php`) now returns the site's "Page Not Found" page. A 2020 archived copy of it still has that sentence.

**So Chaffey is not an objectives-only college, and it is not like Butte.** Today's top-500 queue draft (`top500-queue-priority-2026-12-10.md`, lines 38 and 52) and my question to Sam this afternoon both called Chaffey "objectives only." That was wrong. It came from the old queue verdict, which is still in `queue.json` and is repeated by the hunt row `outline_verdict|Chaffey College`. The live `commons_data.json` is right: Chaffey sits in group M, "COR source found, not loaded," with the note "Found (html reader); not loaded yet."

**Syllabi:** Chaffey publishes no public syllabus library. Syllabi are uploaded to Canvas, which needs a sign-in. The only public syllabi I found are 2 sample syllabi in the college's accreditation evidence files, covering 2 courses. They add nothing beyond the outlines, because the Academic Senate syllabus checklist asks instructors to copy the course learning outcomes "in exact wording from dept. documents."

**Recommendation: load the outlines.** Sky should run the plain-GET report 225 reader that #4411 already asks for, and load both SLOs and objectives. There is no need to count objectives as SLOs, and no need to ask Chaffey for an export. Confidence: 90.

## What COBI already knows

| Where | What it says about Chaffey |
|---|---|
| Live `commons_data.json` (written 3:58 PM PT, Dec 10) | Group M, "COR source found, not loaded": 887 courses, 0 with SLOs, 0 with objectives. The note says "Found (html reader); not loaded yet." and gives the report 225 URL and the entity list (889 entities, 883 Active). The older `slo_queue` field still holds the Oct 13 "none" verdict. |
| `chaffey.outcomes.json` | `slo_courses` 0, `objective_courses` 0, `read_at` null. |
| `collect_hunts.json` | `outline_verdict\|Chaffey College`, with the reason "both public dashboard reports (225 and 1225) print objectives only; its outcomes FAQ keeps course outcomes on section syllabi (S380, 2026-10-13)". It shows 771 courses and a recheck date of Dec 9. This row is stale. |
| `kb/reference/cor_source_rulings.json` | 23 rows, none naming Chaffey. |
| Issue #4411 (COBIx, Dec 8, 2:51 PM PT) | Asks Sky for a plain-GET report 225 reader that loads SLOs and objectives. It shows that the current ACCTG 1A (id 8650) prints 5 SLOs, and says to remove the queue row only after a load receipt. |
| Nightly brief #3358 | Lists "Then Chaffey, Butte reports, Palo Verde (#4411)" after the Cuyamaca, Sierra and San Mateo readers. |
| PR #2073 (Oct 13, 2026) | The source of the "objectives only" verdict, based on the one stale sample and the old FAQ. |
| Sam's ruling, Dec 2, 2026, about 6:58 AM PT | "Keep: COBI reads and hunts." COBI reads Chaffey with the currIQunet reader and keeps hunting for SLOs, and objectives load now with confidence. |
| `top500-queue-priority-2026-12-10.md` | Wrongly labels Chaffey "objectives only: needs Sam to accept objectives-only." That label needs correcting before Sam acts on it. Chaffey has 188 top-500 member courses that lack SLOs. |

## Sources checked

| # | Source | URL | Kind | Distinct courses with SLOs | Term or year | Readable at scale? | Confidence it is a usable SLO source | Estimated Active-program courses covered (of 887) |
|---|---|---|---|---:|---|---|---:|---:|
| 1 | currIQunet Course Outline, report 225 | `https://chaffey.curriqunet.com/DynamicReports/AllFieldsReportByEntity/{CourseId}?entityType=Course&reportId=225`; list from `/Catalog/_getNavigation?id=718&parentId=20090` and `/Catalog/_getPage?catalogId=718&id={subjectNode}` | Course outline of record (HTML) | 30 of 30 in today's sample; 40 of 40 on Dec 8; public list has 883 Active and 6 Historical | Current outlines, 2026-27 catalog | Yes. Plain GETs, no login, and robots.txt on chaffey.curriqunet.com returns 404 (no rules). About 970 GETs. | 90 | about 850 to 883. The gap of 4 between 883 public Active entities and 887 Active-program courses is not reconciled. |
| 2 | currIQunet Course Outline - PDF, report 1225 | same path with `reportId=1225` | Course outline of record (PDF) | ACCTG 1B (8651) prints 5 SLOs today; ENGL 1B printed 3 on Dec 8 | Current | Yes, same list | 88 | same as row 1; a fallback if the HTML changes |
| 3 | Accreditation evidence syllabi | `.../accreditation/docs/accreditation_evidence/Standard_II/2a3-06_gerosyllabus.pdf` (GERO 23, Spring 2019) and `.../Standard_I/1b2-03_clossyllabusmusic.pdf` (MUS 6, Spring 2022) | Sample syllabi filed for accreditation | 2 (GERO 23 has 6 SLOs; MUS 6 has 3) | 2019 and 2022 | No. There are only these 2, and they are old. | 15 | 2 |
| 4 | Accreditation evidence outlines | `.../Standard_II/2a9-07_eng1b_cor.pdf`, `2a3-04_cj58_cor_slos.pdf`, `2a13-04_bioploscor.pdf` | Outline prints titled "Course Outline with CLOs" | 3 or more (ENGL 1B, CJ 58, biology) | Feb 2022 | No, these are samples only | 20 (duplicates rows 1 and 2, and older) | a few |
| 5 | Program and Services Review reports | `https://www.chaffey.edu/outcomes/docs/cohort-b/` and `cohort-c/` (49 PDFs) | Program review | 0 full SLO lists. A few reports paraphrase SLO text for a handful of courses (for example Business Technology), and others give only results by SLO number. | 2021 and 2022 | Yes, but the content is not there | 10 | close to 0 usable |
| 6 | Outcomes and Assessment pages | `https://www.chaffey.edu/outcomes/aces-faqs.php`, `learning-outcomes.php` | Policy and FAQ | 0 (no lists) | Current | Not applicable | 0 as a source; it confirms row 1 | 0 |
| 7 | College catalog (currIQunet catalog pages) | `https://chaffey.curriqunet.com/catalog/iq/18783`; for example `/Catalog/_getPage?catalogId=718&id=18797` (ACCTG) | Catalog | 0. Course entries show description, units, prerequisites and C-ID, with no SLOs. | 2026-27 | Yes | 0 | 0 |
| 8 | Public class schedule data | `https://www.chaffey.edu/admin_systems/public_reports/enrollment.json` (4,386 sections) | Schedule | 0. It has no syllabus or outcome fields. | Spring 2027 and others | Yes | 0 | 0 |
| 9 | Canvas public course index | `https://chaffey.instructure.com/search/all_courses`, `https://canvas.chaffey.edu/` | Learning platform | Not visible. Both redirect to the PortalGuard sign-in. I stopped there. | Current | No, behind a login | 0 (not readable) | unknown |
| 10 | Simple Syllabus | `chaffey`, `chaffeycollege` and `chaffey-college` .simplesyllabus.com | Syllabus platform | 0. All three show "Site Not Found". | Current | No | 0 | 0 |
| 11 | Library course guides (LibGuides) | `https://libguides.chaffey.edu/` (sitemap lists 248 guides) | Library guides | 0 found. Web search listed course guides such as MATH-425 Garcia and BIOL-63 Stephens, but those addresses now return 404. I did not open all 248, because robots.txt asks for a 10-second crawl delay. | Current | Partly | 5 | probably 0 |
| 12 | Department pages | `https://www.chaffey.edu/acc/bth/bth-academics/accounting.php`, `cis.php` | Department pages | 0. No syllabus or SLO links. | Current | Yes | 0 | 0 |
| 13 | Program Mapper | `https://programmap.chaffey.edu/` | Program maps | Not checked. It returned HTTP 403, so I stopped. | Current | No | 0 | 0 |
| 14 | Institutional research ACES dashboard | `https://www.chaffey.edu/ir/aces.php` (Tableau) | Assessment results | 0. It reports institutional outcomes, not course SLO text. | Current | Not applicable | 0 | 0 |
| 15 | Curriculum committee agendas and minutes | `https://www.chaffey.edu/instructional-support/curriculum/agendasminutes.php` | Committee records | Not opened. Minutes list actions, not SLO text, and the outlines already carry the SLOs. | 2016 to 2024 | Yes | 5 | 0 |
| 16 | Wayback Machine | old `/outcomes/faq.php` (2020) and the accreditation evidence index (572 URLs) | Archive | Only the 2 syllabi in row 3 have "syllab" in the file name. | 2020 to 2025 | Partly | 10 | 2 |

Angles that found nothing usable: syllabi (only 2 old samples), Canvas (login), Simple Syllabus (no site), the catalog (descriptions only), the schedule data, department pages, program review (results, not lists), the ACES dashboard, LibGuides (the searched guides are gone), and Program Mapper (403, stopped).

## Coverage notes

- 15 of the 113 SLO lines in today's sample (13%) end in "(ACES-ILO: …)". These lines align the course to one of Chaffey's institutional outcomes (ACES means Academic, Community and Employability Skills). As #4411 asks, they should be flagged or split out, not counted as discipline SLOs. The median number of discipline SLOs per course is still 3.
- The 6 Historical entities should be skipped and noted, not dropped.
- Nothing is loaded yet: live counts are still 0 SLO courses and 0 objective courses for Chaffey.

## Recommendation

Load the found source. Sky should run the report 225 reader from #4411, which loads SLOs and objectives at confidence 85 to 90 with a public flag, and flags the ACES-ILO lines. After a load receipt, the stale "objectives only" queue row should be lifted, and the hunt row will follow.

Do not count objectives as SLOs for Chaffey. That ruling was for Butte, whose outlines print objectives only and whose college defines those objectives as its SLOs. Chaffey's outlines print real SLOs.

Do not ask Chaffey for an export. The public outlines already provide the SLOs.

Correction needed: `top500-queue-priority-2026-12-10.md` should drop its "objectives only" note on Chaffey and rank Chaffey as readable now. The question put to Sam this afternoon ("Should its objectives count as SLOs the way you ruled for Butte?") rests on the same mistake and should be withdrawn.
