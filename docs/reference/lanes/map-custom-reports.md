---
title: "MAP Custom Reports (3 new) / ITPI automation — lane state"
created: 2026-08-28
updated: 2026-12-17
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# MAP Custom Reports (3 new) / ITPI automation

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** Wire the three new MAP Custom Reports, load them, keep them fresh.

**DECIDED (S825 SkyAvocet, 2026-12-17; session decisions, Sam's to revise; `cpl_memory` `proc-college-star-doors-s824`):**
stars four and five read each college's doors from `map_college_star_doors()` (#4965, live). Star four: four of five doors
open at the cut scores; star five: star four plus credit transcribed through two or more doors and 100+ units. The license
door is counted but not measured (no curated license flag), so a star that turns on it reads *Not measured*; a college with
no MAP student rows says so. Team only: the College Activity star column and two star tables under it (#4966). Live today:
105 colleges read, 5 at star four, 8 not measured on the license door, 0 at star five.

**DECIDED (S825, 2026-12-17, asked in session; `d-college-report-refresh-s825`):** the College Activity Custom Report picks a
Strong Workforce region or ASCCC area in one choice and carries adopt-now occupations, recommended credentials and the
Veteran Sprint stars (#4967); a Library copy hands the .docx to the Library's Start a New Document. My College carries the
Adopt chip on P1/P3 occupations (#4968).

**LIVE (S825, all merged Dec 17):** #4965 (star doors function), #4966 (stars four and five, the two star tables; a college
with no MAP id carries `star_doors.no_records`, COBIx's blocker on 8cd40c7), #4967 (the report refresh), #4968 (My College
Adopt chips), #4969 (the report names a source that did not load). **NEXT:** (1) generate one real region report and read
the new sections (not yet run through the writing step); (2) `npm run a11y` over the report window; (3) a curated license
flag so the license door can be measured; (4) the wiki touch for the star system (owed since S823).

## Status

✅ **LIVE ON THE CRON, NO HUMAN IN THE LOOP** (#1246–#1258). Daily **04:57 UTC**, 9:57 PM Pacific in daylight time (Sam, 2026-10-29: *"Maybe 10P PDT"*; until then 13:40 UTC, which GitHub started five to six hours late, so the promotion landed at midday Pacific and on 10-29 stalled every Sierra read of one turn into a 500): fetch → staging → `map_promote_custom_reports()` → live, **ONE transaction**, gates that **FAIL CLOSED** (G1–G6 truncated pull/broken surrogate · **G7/G8 refuse to PUBLISH a recoverable suppression** · **G9 refuses if a rebuilt team table lost its gate**). ⭐ **THE RLS TRAP DOES NOT EXIST AS A STEP** — contents are replaced, never the table, so the reviewer-only policy on `map_student_credit` is never dropped. Both published aggregates + the clean-up worklist + the transcribed-gap detail rebuild in the SAME transaction. ⭐ **THE VALUE WAS TWO NEW DIMENSIONS, NOT FRESHNESS** — `Status` (articulation approval STAGE) and `CPLPlanStatus` (lifecycle CHECKS) were carried by no table we held. ⚠️ **`Status` is 91.2% BLANK**, top value `Implementation` — **it cannot facet the backlog**. ⚠️ **`CPLPlanStatus` holds SIX checks / 41 combinations**, delimiting inconsistent — split-and-strip, stored verbatim. ✅ **TRANSCRIBED = UNITS, NEVER THE TICK** (Sam, 2026-08-19; no code change needed — every published figure already sums units). ✅ **THE SIX LIFECYCLE BOOLEANS ARE BACK, AND THE FETCH REQUESTS ONE (2026-09-10).** Pedro restored all six (probe run 34493245398: 100% fill, constant within a student): `CPL_Docs_Verified` · `Ed_Plan_Created` · `Analysis_Completed` · `Counselor_Verified` · `Student_Verified` · `Transcribed`, `'0'`/`'1'` strings. `fetch_custom_report.py` requests **`Counselor_Verified` alone** (Sam, 2026-09-10: *"only counselor verified that we need now, not student -- so just 1"*); the other five stay WATCHED by `kb/_probe_lifecycle_checks.py`, never requested. ⚠️ **ASKING FOR A COLUMN A VIEW DOES NOT HAVE 400s THE WHOLE VIEW** — MAP removed the six once (2026-09-08), the 400 relabeled a neighbour, and the cron died nine consecutive times; so a column nothing reads stays out of the request. **`Counselor_Verified` is the counselor stage** (Sam, 2026-09-02: *"signifies the student met with a counselor and accepted their CPL"*); on 2026-09-23 the funding feed carried it for **2,856 students, 25,037 applied units, 23 colleges**. The CR-row view is unchanged at 30 columns, so `CPLPlanStatus` stays the only lifecycle signal at CR grain. ⚠️ **`Transcribed` is a CHECK there too** — 17,342 flagged vs 14,455 with units > 0. ⚠️ **`columnName: []` now answers HTTP 500 on EVERY view, the control included; `["*"]` enumerates** — `kb/_probe_lifecycle_checks.py` tries both and is the instrument for the next unknown column. The four identity columns the fetcher holds by name are no longer on the live aggregated view (25 = our 19 + the 6). The catalog-year view gained `RecCreatedOn`, one refresh stamp repeated on every row — freshness, not a record date. ✅ **The 55% applied fork is RETIRED** (Sam, 2026-08-19) — the ruling *publish both and name the gap* stands, the figure does not: `applied_credits` is **identical to `articulated_credits` on all 462,355 Needs Action rows**, and scoped properly the measures agree to **0.1%**. ⚠️ **CATALOG YEAR ROLLS FORWARD, so the axis is MUTABLE.** ⚠️ **A LOAD MUST REPRODUCE ITS SOURCE, NOT IMPROVE IT** — the gate caught `""`→NULL on ~200k rows, then a NOT NULL mismatch; **zero-fill is PER TABLE**. ⭐ **MINIMIZATION HAPPENS TWICE** — 12 fetched columns with no consumer dropped and **listed**; `StudentMAPID` derives a surrogate and is discarded; rotation detector is a **min-hash sketch, not a student map**. ⚠️ **THE CLEAR IS NOT A GATED STEP** — it runs BEFORE the promotion, and its mass `DELETE` timed out the first time it met a FULL staging table (would have failed nightly). Now `map_clear_custom_report_staging()`, a no-argument TRUNCATE, **5.3 s**. ⚠️ **MAP BROKE THE STUDENT VIEW AND WE READ THE WRONG FIELD FOR THREE NIGHTS** (Sky197, #1358). `View_StudentDetailsCredits_APIDataset` answered **400 "is not Valid"** from 2026-08-24; runs 12/13/14 reported a *duplicate/missing viewName* instead. ⚠️ **One invalid view in a batch RELABELS A NEIGHBOUR's dataset**, so the name that vanished belonged to a HEALTHY view — never trust `viewName` when a duplicate is present. ⚠️ **`dataCount` is MAP's CLAIM, not a row count** (an empty dataset advertised "204,491 rows"). Now `summarize_response()` reads `responseCode`/`responseMessage` per dataset (**ABSENT = healthy; only a PRESENT non-2xx fails**) and counts `columnValue`. ⚠️ **PRINTING IS UNCONDITIONAL; FAILING IS OPT-IN (`--strict`) EXCEPT ON A REPEATED viewName, WHICH IS NOW FATAL EITHER WAY (2026-09-10).** The old split rested on *"daily-dashboard.yml consumes none of these views"* — a claim about WHICH view MAP mislabels, which is not ours to control. On 2026-09-08 it landed on one the dashboard reads. A 400 leaves the other views readable; a duplicate means the payload cannot be keyed by name at all, which is the only thing any consumer does with it. `read_exhibit_metrics()` drops BOTH copies as a second line of defense. Live was never touched. ✅ **Pedro has both asks (2026-08-26)**: the view fixed overnight, the **origination LocID** longer. ⭐ **The LocID ask is the IDENTITY of a route MAP already records the TYPE of** — same namespace as `CollegeID`, **NULL when unknown, NEVER defaulted to the enrolling college**, and on the catalog-year view too. ⚠️ **Open, ITPI only: can a COLLEGE have a second noncredit landing page with its own LocID**, or only standalone entities (NOCE/SDCCE)? That decides ~108 colleges vs a handful. ⚠️ **`course_type` cannot substitute — all ten values are credit types.** **NEXT:** ⓪ **SUPABASE GRANTS BEFORE 2026-10-30 — APPLIED LIVE 2026-09-23** on Sam's verdict ("apply", item 1 of [his sheet](https://claude.ai/artifact/2xc8Hik6di18kSqmP7vkCV)); receipt `kb/receipts/supabase_rebuild_grants_2026-09-23.sql` (before and after hashes, rollback). ✅ Re-checked 2026-10-02 (S317) after the 2026-10-01 promotion: all three API roles read all five tables, and each live `rebuild_*` body carries its own grant. Closed. ⚠️ **THE 2026-09-24 PROMOTION WAS REFUSED, and the grants are not why:** run 36037739222 (18:01 UTC) hit `map_student_credit_key_range_ck` — `student_key` 1..50,000, created with the table on 2026-08-10 and in no repo file — because the pull carried 50,027 students against 49,965 live (27 keys over, 338 rows); live rolled back whole. Widened live to 250,000 (migration `widen_map_student_credit_key_range_to_250k`; receipt `kb/receipts/map_student_credit_key_range_2026-09-24_s287.sql`; runbook G5 note); G5's density check is unchanged. ✅ The re-dispatched load (run 36047213316) promoted at 19:21 UTC: 224,230 cr_unit rows, 635,527 student rows / 50,027 students (max key 50,027), all five tables rebuilt (transcribed gap 279 → 280), grants intact. Notice forwarded 2026-09-23. FIVE functions DROP and CREATE their table in every nightly promotion and granted nothing: `rebuild_map_college_goal2`, `rebuild_map_college_credit_summary`, `rebuild_map_cleanup_worklist`, `rebuild_map_transcribed_gap`, `rebuild_map_cx_exhibit_guidance`. The project's default privileges cover them today; from 2026-10-30 Supabase stops granting on new `public` tables, so the first promotion after that leaves all five unreadable to COBI and to the service-key publishers (`_publish_college_briefing.py` reads goal 2 and the credit summary). ✅ The repo carries the grants (each body grants SELECT to anon, authenticated and service_role) and `tests/supabase_table_grants_test.py` guards every table the SQL creates at run time, recreates, or adds new (49 live tables baselined). The apply sent ONLY the five `create or replace function` statements, never whole files (several open by dropping a live table). ⚠️ **The repo copies differ from live in dashes only** (measured 2026-09-23, comment-stripped statement hashes): the worklist action text and the transcribed-gap ask read an em dash where live reads a hyphen; `map_promote_custom_reports` itself differs in its error and log strings and needs no re-apply. Every other table keeps its grants. ⭐ The measures on `Counselor_Verified` are `pac`/`pac_u` (applied) and `ptc`/`ptc_u` (transcribed, Sam 2026-09-23); if the column goes missing they are OMITTED, not zeroed, the designed degradation. The funding artifact masks every count under 10 (ADR `adr-funding-counts-mask-under-10-units-carry-the-money`); the fetch and the promotion are untouched by it. ① **`CollegeID2` — Pedro's spelling for the origination LocID (Sam, 2026-09-02: *"to identify where the student originated from when they came to the CR college. We'll use that one to calculate the NC FTES"*) — has NOT landed on any of the four views**; Sam, later 2026-09-02: origin is *one Yes/No field for now* (a public upload) and CollegeID2 *soon*, NC in particular — that interim Yes/No IS `Potential Student` (Sam, 2026-09-02). Re-run the probe (Actions → Discover MAP datasets, first step) the day Pedro says CollegeID2 has landed. ② Store the booleans in Supabase only when a consumer beyond the funding feed needs them (minimization happens twice). Runbook [`docs/map_custom_report_load.md`](docs/map_custom_report_load.md) · story [`docs/map_custom_reports_lessons.md`](docs/map_custom_reports_lessons.md).

- ✅ **A gateway error is followed by a read-back (S317).** A 504 on 2026-09-18 printed "rolled back" over a promotion that committed (`map_data_loads` 35), and a 520 on one staging batch on 2026-09-30 cost a night. The loader now counts the table after a failed batch (re-sends one that did not land, never one that did), checks staging holds exactly the rows sent before it promotes (the gates refuse only a short table), and after a failed promotion call polls `map_data_loads` instead of re-sending. Runbook: [`map_custom_report_load`](../../map_custom_report_load.md) "A gateway error is not an answer"; guard section 10 of `tests/map_custom_report_sync_test.py`, now in PR CI too.

⚠️ **THE CATALOG-YEAR VIEW COUNTS SOME APPLIED CREDIT TWICE (S308/S309, 2026-09-30).** At *Applied to CPL Plan*, `map_college_cr_unit` (view A) sums 171,077.6 units and `map_student_credit` (view B) 162,603.4, 26 of 63 colleges differing. 6,782.2 of the 8,474.2 gap is 253 college × exhibit × catalog year × recommendation keys at 24 colleges where A reads exactly twice B with the same students (college 79, `MAPSAS-ASL2-1-001`, 2024-2025, "3 hours in CSU GE C2": 918 students, 5,508 against 2,754); 62 keys sit only in B (−637), 342 differ otherwise (+2,329). B matches the recommendation, so the breakdowns and P1's feed read B. **The note to Pedro is Sam's to edit and send (sheet 11 card 5, 2026-09-30: "I'll edit it first");** the draft is in `docs/session_310_handoff.md`. `cpl_memory` `map-catalog-year-view-doubles-applied-2026-09-30`.

**The August 2026 drop is one college (S651, plan v2 Q3 on #3111, comment 6875161191; `august-2026-transcribed-drop-pierce-s651`).** Statewide transcribed units fell on Aug 6 and Aug 7, 2026 (102,591, 93,289, 76,262 in `live_metrics.json` at `484e3242`, `2eb8a5e2`, `9ca3d9af`). Los Angeles Pierce College alone accounts for it (about 27,700, 17,943, about 1,400 transcribed units; students 1,787 to 332; apprentice students 163 to 0; loss 26,555 against a statewide net of 26,330); Workforce and Other and Apprentice fell, Military held flat. Our code and API parameters did not change. **NEXT:** the MAP team or Pierce can say whether it was a re-upload, a deduplication or a correction.

**LIVE (#4311, `a8a9cab7`; migration applied by #4318, `395ca75f`; issue #4308): the dash student count counts every SAV
student.** **DECIDED (Sam, Dec 7, 7:07 and 7:11 AM PT):** *"headline is MAP's 61,695; students are never filtered by
applied or transcribed credit, any unit value (0 or null), or whether they have an exhibit. Those only limit unit totals
by population."* `kb/_sync_map_dash_reports.py` drops the credit condition; the statewide row sums the feed's 116
colleges and logs `other_entity_students`; `rebuild_map_college_credit_summary()` publishes students from
`map_dash_student_totals_daily`, so the published count and the credit figures describe different groups. Migration
`kb/migrations/2026-12-07_s778_dash_student_count.sql` (function body and revoke only, no rows) applied through `.apply` (#4318).
**NEXT:** (1) counts read two nights after the merge (statewide 61,695;
the first promotion still reads the old totals); (2) COBIx's two notes (S781, `claude/s781-dash-count-lines`): `report_lines` prints
"headline scoped to the feed: yes/no" and names the colleges whose dash count falls back to `map_student_credit`
(0 on 2026-12-08 by a live read);
(3) done: `map-custom-report-load.yml` run 47843732366 succeeded at 14:53Z Dec 7, and COBIx read its load in #4308
(S781 found it; no hunt row owed).

**LIVE (S821 and S822, Sam's asks of 2026-12-16): the COBI dash's College Activity table and the default by MAP's
titles.** (1) [#4933](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4933), merged (`college_activity.js`):
the gold top bar removed, one *Export Excel* word beside *Custom Report* (CSV and JSON gone), every column sorts (Enter
and Space, `aria-sort`), a sort only sorts and the *No default credit set up* chip has a visible *Clear filter*. Guard
`tests/college_activity_sort_filters.test.js`. (2) [#4934](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4934),
merged and applied (supabase-migrate run 49895689511): one nullable jsonb column `default_credit_detail` on
`map_dash_student_totals_daily`. (3) [#4943](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4943), merged:
`_default_detail` in `kb/_sync_map_dash_reports.py` fills the column with the set of default rows most of a college's
students carry (`[{name, units, kind}]`); `college_activity.js` reads *HEAL 100 3u and PE 100 2u*, collapses a repeated
title, and falls back to units by kind (*3u area, 1u course*, *6u elective*) where MAP holds no title. Guards
`tests/college_activity_default_credit.test.js`, `tests/map_dash_reports_test.py`. **DECIDED (S821):** the detail is
the modal per-student set. **State, live read 2026-12-16 21:30Z (load_date 2026-12-16, 118 rows):**
`default_credit_detail` is null on all 118; the MAP Custom Report load fills it at 04:57 UTC nightly. Default mix:
course only 15, course plus area or elective 17, area only 45, area plus elective 10, none 31 (27 flagged no default).
**NEXT:** after the 04:57 UTC load, confirm the cells read as a local course and units (COBIx's follow-up on #4943);
never dispatch that load at midday (a midday promotion stalled Sierra on 2026-10-29).

**LIVE (S822 and S823, Sam's asks of 2026-12-16): Veteran Sprint goals on College Activity.** #4946 and #4947 merged
(Goal 2 as course credit for basic training; each college's standing, the dash tables' look).
[#4952](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4952), merged `5cdd999a`: three-click sort (up, down,
none), the *no default credit* chip gone, the District column gone (the District filter and the export column stay), a
default credit dropdown whose first choice is *Course only: Goal 2 met*, an **Applied Rate** column (MAP applied units
over MAP eligible units; Sam: *"Build applied rate"*), a **Next step** dropdown (*Upload JSTs*, *Create articulations and
apply credit*, *Transcribe credit*, *On track*, each read at 75%), the title in blue.
**DECIDED (Sam, 2026-12-16):** Goal 2 is met only by course credit as the default for basic training (*"one of them needs
to be course only so we know those colleges have satisfied goal 2 entirely"*); Goal 3 is credit actually awarded for the
credit recommendations on a college's JSTs, uploading JSTs being only step 1 (his words in the S823 vault braindump).
**DECIDED (Sam, 2026-12-16): one five-star system.** The first three stars are the three Veteran Sprint goals, the current
star becomes the first, the bar rises as colleges improve, stars four and five come later (*"i want them to feel good
about where they are now and brag to other colleges about their stars"*). **DECIDED (S823, his to revise):** the Goal 3
star at 25% of eligible credit transcribed. **IN FLIGHT:**
[#4957](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4957) (branch `claude/college-activity-goal-stars-s823b`,
head `3049b98c`), a star per goal and a *Goals met* dropdown; high-risk (`daily-dashboard.yml` runs `college_activity.js`),
so it needs a Ready line once `test` passes on its head. [#4951](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4951),
the Veteran Sprint card counting course credit only for Goal 2, waits on tests.
**APPROVED, NOT BUILT (Sam: *"yes, I like 1 0f 14! and then we can feature the top 10 or so colleges in the state"*):** on
My College, a line such as *2 stars: one of 14 colleges* with the next star's target, and a top-ten feature (proposed on
the Veteran Sprint card and the public veteran map). The older *met any one criterion* star shows only when the veteran
data fails to load; retire it so one star system stands. Unruled session suggestions: star four, credit delivered to
students who are not veterans; star five, a posted CPL policy, a named contact and current articulations in MAP; show
only the earnable stars until four and five are defined.
**FINDING (S823): `map_dash_student_totals_daily` carries an ALL COLLEGES row,** so a plain sum doubles the statewide
figure; it also carries continuing-education and apprenticeship entries. True Dec 16 statewide: eligible 1,763,291 units,
applied 280,132 (16%), transcribed 118,709 (42% of applied, 7% of eligible). Eligible units cover all CPL students, not
veterans only. Credit delivered (transcribed over eligible) leaders: Chaffey 58%, West Los Angeles 51%, Palo Verde 44%,
Cabrillo 42%, Napa Valley 34%, Merced 33%; 2 colleges at 50% or more, 6 at 25% or more, 11 at 10% or more.
**NEXT:** (1) the Ready line on #4957, then the five merges (#4950, #4951, #4955, #4956, #4957); (2) build the *one of M*
line and the top ten, and retire the old star; (3) after the next dashboard run confirm on the live page: Applied Rate,
Next step, the default credit dropdown, the Goal 2 row; (4) `npm run a11y` on College Activity; (5) the unused
`CHIP_WORDS` in `kb/_sync_map_dash_reports.py` and the old chip wording in `kb/governance_surface_map.json`; (6) College
Activity's table takes the new header look once the `.exhibit-table` worker lands.
