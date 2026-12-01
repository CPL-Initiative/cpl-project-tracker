---
title: "Hidden blockers: Sky's sweep (S761, 2026-12-01)"
created: 2026-12-01
tags: [report, hidden-blockers, sweep]
kb-status: internal
---

# Hidden blockers: Sky's sweep (S761, Dec 1, 2026)

Step 0 of COBIx's kickoff note (`20261201-sky-kickoff-sweep-first.md`): report only. Nothing in this PR changes code,
data, a queue or a migration. Main `bb7d7628` (two commits past the `bdceeaf3` the plan was checked on, #4040 among
them). Live counts are read-only SELECTs on Supabase between 22:10 and 22:40 UTC.

Method: three read-only sweeps, each given COBIx's three notes and told to report only what those notes do not already
hold: (A) course outcomes, COR routes and the SLO scheduler; (B) programs, catalogs, CER, skills, CRs, exhibits,
typed-in figures and the Pages allowlist; (C) subjects, notes and lanes, tests, and decision sheets. I then opened
examples myself for the findings marked **verified by Sky**.

Each finding: examples, cause, fix (the PR it amends, or a new number from 12 up), and CONFIRMED or SUSPECTED.

## Findings, largest first

### 1. The course-code key ignores leading zeros: about 4,700 SLO and 4,200 objective courses that are loaded count as missing. CONFIRMED, verified by Sky.
- **Cause:** `kb/_commons_data_live.py:267` `code_key` removes spaces and hyphens only. Active-program codes come from
  `coci_program_courses`; outcomes come from `course_outcomes`. They spell the same course differently.
- **Examples (live):**
  - Solano: `coci_program_courses` has ACCT 1, ACCT 2 and ACCT 50; `course_outcomes` has ACCT 001, ACCT 002 and ACCT 050.
  - West Valley: ACCT 10, 11, 55 and 60 against ACCT010, ACCT011, ACCT055 and ACCT060.
  - Sweep A's per-college counts of "missing" courses that are really loaded: Solano 381 of 413, West Valley 429 of 489,
    De Anza 218 of 570, LA Pierce 317, LA City 303, Lemoore 182.
- **Statewide:** on Active programs, 31,607 SLO courses match exactly and 4,729 more match once leading zeros fold;
  for objectives, 24,757 and 4,195.
- **Risk in the fix:** 85 Active key pairs collide when zeros fold. Fold a key only where the match is one to one.
- **Fix: amend PR 1.** One shared key, used by `code_key`, the harvest SQL and the scheduler gap. Update the pin at
  `tests/queue_status_test.py:161-170` and its decision `d-course-key-normalized-s648` on purpose.
- **Without it, PR 1 item 5 loops:** Solano, West Valley, De Anza and the LACCD colleges re-queue every night. A
  reread inserts nothing new (ON CONFLICT DO NOTHING), so the gap never closes. It also inflates C1's 14,224 and
  PR 2's expected gaps (De Anza about 352, not 570; Lemoore about 13, not 195).

### 2. 673 Active programs with no closed list never get the catalog lookup. CONFIRMED (code and counts).
- **Cause:** `capture_pdf` (`kb/_program_requirements_college.py:6060`) never calls `ncl_lookup`; the only call is in
  the HTML path near line 7086. Captures filed before the Nov 28 ruling still carry `not_searched`.
- **Counts:**
  - 46 colleges' `capture.json` have no `catalog_lookup`: 530 of the 1,330 `no_closed_list` gap programs, 488 of them
    at PDF colleges.
  - Another 143 sit at `not_searched` colleges: Sierra 65 (captured Nov 20), Contra Costa 23, Foothill 18.
- **Examples:** East LA 02433 Business Management A.A., 02435 Marketing A.A. and 02446 Automobile Technology A.S. Each
  has no record, and the census gives it the lever `program_course_file_refresh`.
- **Wrong lever:** the census diagnosis gives `cn_absent` for 1,274 of 1,604, and a Program Course File refresh can
  never move those.
- **Fix: new PR 12 (Programs).** Run `ncl_lookup` over PDF page text, re-run lookup-only captures at the 46 colleges and
  the `not_searched` ones, and let `lever_of()` name `catalog_lookup`. COBIx's C4 (32 pages) is mostly inside this.

### 3. 421 SLO blocks collected by objectives rereads were held back, though the course has no SLO row. CONFIRMED, verified by Sky.
- **Cause:** `kb/_course_outcomes_load.py:236` `only_kind` holds back every SLO row in a `--kind objective` load. It
  never checks whether the course already has an SLO row. This corrects the addendum's "I expect them to hide nothing".
- **Counts:** Las Positas 245; San Diego Mesa 96, San Diego City 34, Miramar 25; Golden West 10; Coastline 2; Norco 2;
  Moreno Valley 1; SDCCE 6 (already PR 10).
- **Examples (live):** Las Positas AJ 55, AJ 61 and AJ 66, and Norco ACC 40: each has only an `objective` row.
- **Fix: widen PR 10.** Hold an SLO block only where that college and course already have an SLO row, and load the rest
  from the receipts' read files with a flag. The tests at `tests/course_outcomes_objectives_standing_test.py:307` and
  `:410` pin "held_back equals every SLO row" and change with it.

### 4. An SLO-only gate hides objectives at 6 CurrIQunet colleges: 4,285 Active courses, 0 rows live. Code CONFIRMED; the pages print objectives: CONFIRMED at Chaffey, SUSPECTED at the other 5.
- **Cause:**
  - `scripts/next_slo_colleges.py:205-206` skips a CurrIQunet outline that "printed no SLO heading", yet
    `kb/_objectives_by_system.py:10` records that CurrIQunet prints objectives on every trial page.
  - `kb/course_outcomes/queue.json` holds Chaffey `none` because both of its public reports "print objectives only".
  - `_cor_still_needed.py:159-163` groups colleges by SLOs alone.
- **Colleges (Active courses):** Chaffey 887 (2nd in the queue by articulations), Fresno 1,122, Victor Valley 842,
  Imperial 560, Madera 471, Evergreen Valley 403.
- **Fix: new PR 13 (Courses).** `route_of` accepts a public outline that prints objectives, after a 12-page trial.
  Narrow Chaffey's note to SLOs, and let group J count objectives.

### 5. The re-mint readiness gate has been stuck since Nov 23. CONFIRMED, verified by Sky.
- **Cause:**
  - `kb/_mid_readiness.py:259` counts the outcomes comparison as current only when its row total equals the reads'
    (`cmp_rows == reads_rows`).
  - `mid-outcomes-compare.yml` runs only by hand. The newest output is `kb/status/mid_outcomes_compare_2026-11-23.json.gz`.
  - The comparison holds 49,407 rows; the current reads hold 85,542.
- **Effect:** the AED re-mint scope shows 127 M-IDs, 0 ready. 75 of them are settled and held only for "the outcomes
  comparison has not run on the current reads", for example ELEC M1018 (2 of 2 members settled).
- **Fix: new PR 14.** Run the comparison nightly, or after each outcomes load; it needs no secret. Judge "current" per
  M-ID, not by the total. Every load (PRs 4, 10) widens this gap until then.

### 6. An approved rename merged on Nov 21 and was never applied: 163 pairs ready, Sam's pile 397 instead of 216. CONFIRMED, verified by Sky.
- **Where:** `docs/reference/lanes/cer-procedures.md:45-48` says #3515 was "MERGED at Sam's go", with NEXT (1) "the pair
  apply".
- **Counts:** `kb/exhibit_blocker_rules_list.json` `counts`: `resolved_and_applies_now` 163, `to_sam_before` 397,
  `to_sam_after` 216; apply dry run `titles_changed` 161, `credentials_created` 71.
- **Applied?** All 161 titles still read their old value in `kb/unified_titles.json`, and live `kb_curation` has 0
  rows from `exhibits-rules-s683@bot` (71 planned).
- **Fix: new PR 15 (CER).** Rebuild the list, dry run `_cred_rename_apply.py --pairs`, then a reviewed apply with a
  receipt. This is a write to a shared human-write table, so Rule 10 applies: a fresh live read, INSERT-only, a cohort.

### 7. Programs: a typed-in 713 shrinks the target, and the ETA clock shows a false lever. CONFIRMED, verified by Sky (the constant).
- **The 713:** `commons_program_records.js:35,91` sets target = active − 713 (`COCI_ONLY`). The census now measures the
  not-in-catalog round: 413 programs, 393 in the gap. Sam's ruling `r-not-in-catalog-abc-sam-2026-11-28` keeps those in
  the target ("the ETA counts it"). Pinned by `tests/commons_needs_you.test.js:389` and `tests/commons_eta_clock.test.js:89`
  (4,952).
- **The stalled lever:** `commons_eta_clock.js:76-79,121,145` hard-codes 705 "stalled" programs from Nov 13 (site 250,
  robots 116, Los Rios 238, held 101), and `:158` says "The census has not been rerun". The live census of Dec 1 has
  `parked_college` 0, `college_never_read` 0 and `no_closed_list` 1,330, so "Unblock catalogs" is false.
- **Fix: new PR 16 (Programs page).** Read the not-in-catalog figure from `census_live.not_in_catalog_round`, derive the
  stalled share from `statewide_by_cause`, drop the "not rerun" sentence, and rewrite both tests in the same PR.

### 8. False asks still reach Sam. CONFIRMED.
- **A spend ask on a free fix:** `commons_front.js:1313-1316` asks "Go or no-go on the next reader fix run and its
  spend". The lever it picks, `reader_page_search`, is free and reaches 108 colleges; the whole paid `next_wave` is 54
  programs for $4.08, under the $40 per-college limit. Fix: ask only for a paid lever over the limit (new PR 16).
- **A stale sheet:** CLAUDE.md §11 says Sheet 200 has "one card" waiting, but running the vault builder shows the 5
  lanes its cards cover carry no NEEDS-SAM marker. Cards 1-3 are already settled (`d-honors-step2-applied-not-a-hold-s666`,
  `d-stack-top-retarget-s655`, `d-classifier-asks-what-fits-s655`). Fix: retire the sheet's items in the vault and say
  no card waits, in the next checkpoint.
- **Settled questions listed as open:** handoff 761 lists `q-s758-open-for-sam` and `q-s759-open-for-sam`, but Crafton
  Hills 41675 already has `d-crafton-41675-sibling-record-stays-s759`. Fix: record them as decisions at the checkpoint.

### 9. The other Nov 19 CR constants stay frozen under PR 7. CONFIRMED.
- `commons_front.js:71-76`: settled 2,235, rule 859, cannot 1,977, crm 17,466, post 19 colleges and 139 rows,
  `noDescription` 6,373.
- Live: `cr_reference_decisions` has 66 rows, the newest Nov 19. Distinct `map_college_cr_unit` pairs are 30,148, not
  29,701, so PR 7's success check expects about 31,502 rows, not 31,055.
- **Fix: amend PR 7** to compute every `ASKED.cr` field, not only `ace`. **Amend PR 11** so `noDescription` comes from the
  same descriptions join as the per-college counts, or the statewide and college cards disagree.

### 10. The scheduler never reads `kb/cor_routes.json`, and two queue notes contradict it. CONFIRMED.
- `next_slo_colleges.py` reads only the census, so the six group E routes (Foothill, Desert, Mt. San Jacinto, Cerro
  Coso, Lassen, Long Beach: 4,517 courses) and PR 8's six all print "no course outline system" and never queue.
- Palo Verde: `cor_routes.json` says it "is not on the hold list", but `queue.json` has held it since Oct 23 on an Acalog
  move (342 courses, 0 loaded). The census says its 2025-26 eLumen pages print SLOs.
- Long Beach: its Oct 14 `none` note is about catalog entries; group E records public CourseLeaf outlines at 85.
- **Fix: amend PR 8** so a recorded route feeds `route_of`; **amend PR 2** to lift or narrow the Palo Verde and Long
  Beach notes.

### 11. Skyline was not cleared by #4040. CONFIRMED.
- Skyline's `capture.json` (run 46590587809) marks 23 found pages `filed: true`, but `sources.json` still records them as
  `no_closed_list` with no source, and none has a record live (05821, 07637, 05811).
- **Fix: amend PR 6.** Re-run Skyline, and assert that the capture's `filed` matches `sources.json`.

### 12. Smaller holds. CONFIRMED unless marked.
- **Accounting is BLOCKED, but nobody asked:** `common-subjects-reference.md:147-151` holds 372 M-IDs and 907 courses.
  `_SUBJ_DISC::ACC`, `ACCT`, `ACCTG` and `ACTG` are all filed as Business (2026-11-24). There is no marker, card or
  memory row. Moving them overrides Sam's own saves, so this is the one item here that needs him: one plain ask, with
  Accounting as the default.
- **Stray-code picks never reached a sheet (count SUSPECTED):** `kb/subject_title_hunt/20261125_stray_codes_a_person_picks.md`,
  about 36 of 50 with no save. Examples: Las Positas JAMS→JOUR (89), Mt. SAC AIRT→AVIA (78). File those at 60 or above
  as COBI picks with a receipt; show the rest for review. New PR 17 (Subjects).
- **Held program reads:** 12 `held_for_person/` records, 9 with no live row (Napa 19126, 31158, 36528; San Jose City
  22225; West LA 46261). San Jose City 22225 and Santa Rosa 37014 also sit in the census `paid_read` lever, so the next
  wave would pay to re-read them. Load them flagged at low confidence, and skip `paid_read` where a held record exists
  (with PR 12).
- **Unanimous held-code votes go to Sam:** the vote floor needs 30 voters at a college. Skyline ESTI→COSM (4 of 4) and
  Palomar ARTI→ARTS (1 of 1) went to Sam and are in today's 24 saves. A unanimous vote should file as a COBI pick at
  its confidence (amend PR 9).
- **A hand-kept allowlist:** `CODE_ONLY_ALLOW` (`kb/_file_found_subject_titles.py:57`) leaves Bakersfield ART and West LA
  THEATER untitled. Accept a code-only heading at a lower confidence instead (PR 17).

## Plan risks
- **PR 1:** without finding 1 it re-queues colleges every night. Its two pins (`tests/queue_status_test.py:161`,
  `tests/next_slo_colleges_test.py:222`) change on purpose. The COCI_ONLY tests (finding 7) enforce a constant, so they
  are rewritten with that change, not after.
- **PR 2:** the expected gaps shrink once finding 1 lands. It keeps the Chaffey, Palo Verde and Long Beach notes that
  findings 4 and 10 contradict.
- **PR 4 (Los Rios):** the bundle reached me (6,787 courses, 6,025 with SLOs, matching the note). Its codes are plain
  (`ACCT 101`), so leading zeros look low-risk, but the dry run should print the key-match rate by college.
- **PR 5:** turns `tests/course_outcomes_objectives_standing_test.py:139` red, which asserts that commented-out
  objectives are not read. Columbia and Contra Costa must also leave `objectives_reread_plan.json` `not_reread`.
- **PR 6, rule B:** `wrong_document_type` is in `HARD_RULES` (`kb/_program_confidence_bar.py:66-75`), whose comment says
  changing that list is Sam's ruling. It is not in `FLAG_WORDS`, and `title_award_absent` does not exist. The PR needs
  new flags, a `LOAD_SKIPS` edit and `tests/no_hard_gates_guard_test.py`. Rule B also sits in the shared
  `RC.site_page` check, so loosening it there changes page choice statewide; scope it to the found-page filing. The
  count is now 105 (84 rule B, 21 rule A), none with a live record.
- **PR 7:** a new shared table needs a `kb/governance_surface_map.json` entry (Rule 10 a3), or it parks as #3516 did.
- **PR 8:** recording routes changes the page only, not the nightly read, until finding 10 is fixed.
- **PR 9:** `STOP_PATTERNS` and `CODE_RE` live in `kb/_seed_coci_minted_mids.py` (seed minting, Rule 7), and
  `kb/_remint_dryrun.py:41` keeps its own copy. Change the pile mint only, or every copy with a re-mint dry run. It also
  adds new courses to Sam's "pick a common subject" job (Sacramento City OTA 122, 132, 142 and 152; 321 shell courses
  under unanimous votes); decide those by vote as COBI picks.
- **PR 10:** scoped to SDCCE, it leaves 415 blocks held (finding 3).
- **The Subjects PR:** pin the 51 released keys and the drop of 51, not an absolute 1,343. PR 9 landing first, or a
  nightly rebuild, moves the total. The daily job rewrites `subject_decisions.json` from `kb_curation`, so before the
  migration applies a rebuilt held file reverts to 1,394; pin against a fixture. PR 9 keeps the drop at 51: the shell
  titles in the saved pairs are all "Practicum" (Glendale FTVM 5, Santa Barbara City RT 6).
- **Every load:** widens finding 5's comparison gap until PR 14 lands.

## Checked, nothing found
- **Loader skips:** 52 outcomes receipts (HTTP 404, no outcomes shape, placeholder lines). A `load_rows` dry run over all
  118 colleges' program records: 19,276 rows, 56 skips, all hard rules.
- **Workflow gates** (`course-outcomes-read`, `course-outcomes-load`, `cor-wave-intake`): procedural only. The two
  `never_load` runs are documented bad reads.
- **eLumen "no objectives" colleges** (Modesto, Cabrillo, Mission, Lake Tahoe): backed by trials.
- **Parking and holds:** `PARKED = {}`; the confidence display hold (`HOLD_AT = 2`) holds no college; keep-better and
  reconcile fill fields and never hold a record.
- **CER fold:** queue 0, `fold_held` 0; `exhibits_review` held 0.
- **Skills:** all 222 credentials carry skills.
- **Pages allowlist:** every data file the Commons, CER, EACR and CR pages fetch is published. `session_spend.json` is
  built at deploy.
- **Subject bars:** STANDS 80 matches Sam's S722 ruling; `CONFIRM_BAR` 90 only raises a bar. The `no_route` and
  `route_i` holds (57 courses) are what today's 24 saves address.
- **Tests:** the s739, American River 39731/39732, Long Beach 42970 and East LA 31017 pins all have live records.
- **Lanes:** no NEEDS-SAM markers; the other BLOCKED lines wait on outside parties.

## For COBIx
One item needs Sam (finding 12, Accounting). Everything else is a fix or a load. Proposed numbering: findings 2, 4, 5,
6, 7 and 8, and the stray-code picks, become new PRs 12 to 17. Findings 1, 3, 9, 10 and 11 amend PRs 1, 2, 6, 7, 8 and 10.
