# Is the Outlines tab's "Nothing loaded: 44 colleges" true? (read-only check, Dec 10, 2026)

Question from Sam: "is this true?" about the Commons Collect detail > Outlines tab, as of Dec 10, 3:58 PM PT.
Basis: `origin/main` at `ed5e3a5f8` (fetched and reset only; nothing pushed or posted). `kb/status/commons_data.json` `written_at` is `2026-12-10T23:58:46Z` = 3:58 PM PT (line 3); live read `2026-12-10T23:51:32Z` = 3:51 PM PT. The file has not changed since.
Per-college table: `/workspace/programs/outlines_44_check_20261210.csv`. Working files: `/workspace/programs/outlines44/`.
The attached screenshot could not be opened here (private file); the wording in the request was used.

## Verdict

- **The 44 is arithmetically right for what the tab measures: SLOs and objectives *loaded in the database*.** Recomputed from `live.colleges[*].outcomes`: 44 colleges have `slo_courses_on_active` = 0 and `objective_courses_on_active` = 0. The list matches the one in the request (American River, Barstow, Calbright, Cañada, Chaffey, Clovis, Coalinga, College of San Mateo, College of the Canyons ...).
- **The headline "49,355 of 88,736 courses in Active programs have student learning outcomes" is also right** for loaded data (`live.statewide.outcomes.slo_courses_on_active`, line 15944; `program_courses.active_courses` 88,736).
- **But the words "Nothing loaded" read as "nothing collected", and that is not true for 14 of the 44.** Those 14 have SLO data already collected and filed (9 on main, 2 full reads on unmerged branches, 2 trial reads on unmerged branches, 1 partial parse outside the repo). The other 30 have nothing collected.
- **The real number of colleges with nothing collected is 30**, not 44. If the 3 partial cases (Sierra and San Mateo 12-course trials, Palo Verde's outside parse) are not counted as collected, it is 33.
- Dec 6 comparison: the Dec 6 spec had SLOs at 41,868 of 88,736 and 54 colleges with neither SLOs nor objectives. Since then 10 colleges left the list (Butte, Cerritos, Citrus, Sequoias, Fresno City, Gavilan, Monterey Peninsula, San Joaquin Delta, San Jose City, Santa Barbara City) and none joined: 54 - 10 = 44. SLOs on Active-program courses rose by 7,487 (41,868 to 49,355).

## Where the tab comes from

- List logic: `commons_front.js:373-374`. A college is "nothing" when the live count holds it and neither `slo_courses_on_active` nor `objective_courses_on_active` is above zero.
- Tab text: `commons_front.js:4387-4390` ("Nothing loaded: N colleges have no SLOs and no objectives loaded on any course in its Active programs").
- Same list feeds the "Colleges with no course outlines loaded" item at `commons_front.js:1657`.
- Data: `kb/status/commons_data.json` `live.colleges` (built by `kb/_commons_data_live.py` from the `course_outcomes` table). It counts loaded rows only; filed read files are not counted.
- The committed per-college sidecar `kb/status/commons_data_programs/<slug>.outcomes.json` *does* count filed reads. For American River it says `slo_courses: 1543` from `kb/course_outcomes/grok_american_river/...`, while the live count says 0.

## Buckets for the 44

| Bucket | Colleges | Which |
|---|---|---|
| Collected but not loaded, filed on main | 9 | American River, Cosumnes River, Folsom Lake, Sacramento City, San Bernardino Valley, Southwestern (COR wave w2a, #4530, merged Dec 10 11:08 AM PT); El Camino, Grossmont, Santa Rosa (w2b, #4534, merged 12:03 PM PT). No load receipt exists for any of them on any branch. |
| Collected but not loaded, full read on an unmerged branch | 2 | Clovis (`origin/claude/slo-clovis_community`, 428 courses with SLOs); Cuyamaca (`origin/claude/s791-trial-cuyamaca`, 721 outlines, 718 with SLOs) |
| Collected but not loaded, trial sample only, unmerged branch | 2 | Sierra (12-course trial, 11 with SLOs); College of San Mateo (12-course trial, all 12 with SLOs) |
| Collected but not loaded, outside the repo, partial | 1 | Palo Verde: `/workspace/commons-bots/courses/evidence/stuck_shortcuts/pv_slo_parsed.json`, 174 courses and 501 SLOs from the college's SLO page, counts and titles only, older course codes (about 106 match current Active courses) |
| Loaded but miscounted | 0 | All 44 have `slo_courses` = 0 and `objective_courses` = 0 for every course, not only Active ones, and `live.unmatched` is empty, so no join or key mismatch hides loaded rows. |
| Not applicable | 0 | Calbright has 30 courses in Active programs (12 Active programs), so it applies. It is an eLumen trial shell with nothing read. |
| Truly nothing collected | 30 | Barstow, Calbright, Cañada, Chaffey, Coalinga, College of the Canyons, Compton, Copper Mountain, Cypress, Fullerton, Glendale, Hartnell, Imperial Valley, Madera, Mendocino, Merced, MiraCosta, Moorpark, Napa Valley, North Orange CE, Ohlone, Oxnard, Pasadena, Santa Monica, Skyline, Taft, Ventura, Victor Valley, Woodland, Yuba |

Total: 9 + 2 + 2 + 1 + 30 = 44.

Notes on "truly nothing":
- Several of the 30 have a *source found* but no read filed: Victor Valley, Imperial Valley and Madera (public reports print SLOs; the reader misses the heading), Ventura, Moorpark and Oxnard (district course search, a POST, Sky's lane), Hartnell. A found route is not collected data.
- Samples only, not counted as collected: Skyline (3 sample outlines), Ohlone (one CurricUNET outline sample, AH 110; the catalog chapter prints no SLOs), Santa Monica (one eLumen report sample), Cañada (one outline sample).
- Napa Valley: one row in the LACCD read (`kb/course_outcomes/laccd/read_46277024152_p6of9.json`) is tagged `napa_valley`, but it is a Los Angeles district newspaper course flagged `tenant_college_differs` and `no_code_match`. It is not Napa data.
- Chaffey: queue verdict "none" (public reports print objectives only).

## Examples opened

1. **American River (collected, not loaded).** `kb/course_outcomes/grok_american_river/read_20261210185101_p1of1.json`: 1,543 rows, every one with SLOs, read Dec 10 10:51 AM PT, `read_by` grok:cobix. About 1,492 of those course codes are on the college's Active-program course list (proxy: `kb/reference/coci_program_course_file.csv.gz`, Active programs). Live count: 0 SLOs and 0 objectives. The repo's own "COR still needed" view already calls this group "Los Rios: program-page SLOs read, not loaded" (`commons_data.json:23453`).
2. **Santa Rosa (collected, not loaded).** w2b read on main: 1,128 rows, 1,116 with SLOs and 1,116 with objectives; about 1,081 on Active-program courses. Live count 0.
3. **Cuyamaca (collected on a branch, not loaded).** Branch read of 721 outlines, 718 with SLOs and 716 with objectives, about 713 on Active-program courses. Live count 0.
4. **Clovis (collected on a branch).** Two parts, 428 courses with SLOs, about 399 on Active-program courses. Live count 0.
5. **Calbright (truly nothing).** 30 Active-program courses, 0 SLO and 0 objective rows anywhere; listed as an eLumen trial shell in `kb/cor_routes.json`.

Filed SLO courses on Active-program courses, proxy match, for the 9 on main: American River 1,492; Sacramento City 1,076; Santa Rosa 1,081; Cosumnes River 847; Southwestern 773; Grossmont 659; Folsom Lake 609; San Bernardino Valley 567; El Camino 544. These are approximate (code match against the Nov 10 program-course file); they show the reads cover most Active-program courses, not a few.

## Card bugs to fix

1. **The list says "Nothing loaded" but is read as "nothing collected".** It counts loaded database rows only and ignores filed reads. Fix: split the list, or add a tag per college, "read filed, not loaded yet", from the committed read files (`kb/course_outcomes/grok_*` and the sidecars `commons_data_programs/<slug>.outcomes.json`, which already count them). Show branch-only reads as "read on a branch, not merged".
2. **Stale route labels.** The "COR still needed" groups say the Los Rios reads are from Nov 28 and not loaded; the Dec 10 w2a reads replaced them and are still not loaded. Several "source found, not loaded" colleges (Santa Rosa, Southwestern, Grossmont, San Bernardino Valley, El Camino) now have filed reads.
3. **Timing.** The w2a and w2b reads were merged at 11:08 AM and 12:03 PM PT, hours before the 3:51 PM PT live read, so the reads were on main and still unloaded when the tab was drawn. Loading them is the open step; the lane note says the waves "filed their reads" (`docs/reference/lanes/program-requirements-harvest.md:84`).
4. Not a bug: the 49,355 of 88,736 figure and the 44 count are consistent with the loaded data.

## What would change the numbers

Loading the 9 filed reads on main would take those 9 off the list (44 to 35), if their SLOs land on Active-program courses; the proxy match says most would. Merging and loading Clovis and Cuyamaca would take 2 more (to 33). Nothing here was loaded, merged or posted.
