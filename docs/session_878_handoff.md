---
title: "Session 878 handoff (short notes by Sky 877, still working)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 878 handoff (short notes from Sky 877, 2026-12-25 UTC)

Sky 877 is still working. These are the short notes Rule 9a asks for; the closing checkpoint replaces them.

## Sam's words this session
- *"let's keep rolling with our queue"*, with COBIx's request to add the friction step to `/checkpoint`. He approved the weekly friction loop on
  December 24. He has not yet answered on courses 115 to 119.

## Done
- **#5427:** `/checkpoint` ends with the friction step (up to 2 issues, or none), and Rule 9 points to it. Merged 01:50Z.
- **#5426:** the nightly student counts are on. Read back live: AP Psychology 3,173 students (was 356), 11 colleges; no count under 10 shows.
- **#5425** (staff emails stay), **#5420** (lists page) and **#5410** (project cards' old notes) merged.

## Open
- **#5424, the three general exhibit names: merged 02:09Z and live.** All six rows read back (San Diego City, San Diego Mesa, Saddleback, each
  *Generic Credit by Exam: <College>*). After the nightly fold: the names in `kb/unified_titles.json`, then the hold list for the student counts.
- **#5421, Sky 876's handoff: merged 02:15Z.** Its lanes are on `main`, so Rule 9's count restarts from `docs/session_877_handoff.md`.
- **#5431, the ten course claims: merged 02:28Z Dec 25.** Read the eleven courses back after the daily build (item 4 below).
- **#5432, one note each for the side menu and the partner exchange: merged 02:33Z.**
- **#5435, the second batch of course claims (draft):** 34 courses to the C-ID the ASCCC approves, 23 read and left with the reason, and six groups in
  `kb/promotions.json` whose evidence rested on a wrong claim or a misspelled C-ID. Low-risk. Before it is marked ready: `bash
  scripts/check_generated.sh` and every test that names `promotions.json`, `cid_claim_holds`, `coci_articulations` or `cid_articulation_joins`.
  Undo: revert, or the rollback on `kb/cid_claim_holds_out/applied_2026-12-25T02-32-20Z.json`.
- **#5433, the My CPL Stories tab shows only to the MAP team (draft; COBIx: No blockers on `3cdd547b`):** once `test` is green, mark
  it ready and post *Ready for COBIx review on <head SHA>*. Its merge applies one new `cobi_nav` row. Read the row back
  (`kind='tab' and key='cpl-stories'`, audience `signed_in`), then change Next 1 of `docs/reference/lanes/admin-tab-side-menu.md`.
- **This file is #5430 (draft).** Merge `main` in, then `python3 kb/_build_docs_index.py`, before it is marked ready.
- **To read back:** #5423 (CCC000520534 and CCC000585241 with no C-ID after the nightly load), #5422 (one real save in
  `nc_cip_category_decisions`), #5410 (cards 4.1 to 4.5 after the daily build), #5420 (the PLO shares once `priority_items.json` rebuilds).

## Misfiled courses 115 to 130: proposed homes, each read against the colleges' own descriptions
Asked of Sam: 115 to 119. The rest wait their turn, five at a time. Answers go in `kb/reference/misfile_rulings.json` with a `cpl_memory` row.

| Item | Course | Home | Also listed under | Why, and COBIx's read where it differs |
|---|---|---|---|---|
| 115 | ITIS M1272 Introduction to Programmable Logic Controllers | Electronics | Electromechanical Technology | Industrial controls at four colleges. Fullerton TECH 135 F is for stage and theme park equipment; look before the re-mint. |
| 116 | MUSC M1360 History of Hip Hop | stays Commercial Music | Music | Both descriptions cover the music industry. COBIx: Music. |
| 117 | ANTH M1002 African American Culture and Experience | stays Anthropology | African American Studies, Ethnic Studies | One Oxnard course under two codes, taught from "an anthropological perspective"; Sam set item 39 this way. COBIx: African American Studies. |
| 118 | BIOL M1234 Medical Terminology 2 | Health Care Ancillaries | Health Information Technology | Sam put items 27 and 30, both medical terminology, there. |
| 119 | CNSM M1027 Industrial Electronics I for Apprentices | Industrial Maintenance | Electromechanical Technology | One LA Trade-Tech course for operating engineers, listed twice with one description. Item 43 went there. COBIx: Electronics. |
| 120 | INTD M1034 Introduction to Textiles | stays Interior Design | Fashion and Related Technologies | Two of three are interior design courses; all three cover clothing and home. |
| 121 | PUBS M1027 Spanish Translation of Specialty Areas | Court Interpreting | Foreign Languages | As item 111. TIS 105 and 106 are two courses. COBIx: Foreign Languages. |
| 122 | PUBS M1037 Spanish Reading and Writing for Interpreters | Court Interpreting | Foreign Languages | LCI 214C is Spanish and 214D English: two courses. COBIx: Foreign Languages. |
| 123 | SLNA M1087 Academic Reading 1 (Ohlone) | split: Reading (DEAF 189A, keeps the number) and English (DEAF 188A, writing) | Deaf and Hearing Impaired: DSPS, both | A reading course and a writing course in one card. COBIx: Reading. |
| 124 | SLNA M1092 Academic Reading 2 (Ohlone) | split the same way: DEAF 189B and 188B | the same | As 123. |
| 125 | COUN M9001 Addiction and Substance Abuse 1 | Health and Safety: Noncredit | Counseling, Addiction Paraprofessional Training | Noncredit life skills; students "evaluate one's personal situation". COBIx: Addiction Paraprofessional Training. |
| 126 | COUN M9002 Addiction and Substance Abuse 2 | split: Health and Safety: Noncredit (Canyons, Compton) and Older Adults: Noncredit (Saddleback EHSR 500) | Counseling | Saddleback's is "designed for the older adult". |
| 127 | ETHS M1238 Introduction to Sustainability | Ecology | Environmental Technologies, Geography | De Anza writes Environmental Studies as E S. The handbook (20th edition) sets Ecology at a master's "in ecology or environmental studies". COBIx: a split. |
| 128 | PUBS M1034 Interpreting for Pediatric Genetic Disorders | Court Interpreting | Health Care Ancillaries | LCI 212A is prenatal and 212B pediatric: two courses. COBIx: Health Care Ancillaries. |
| 129 | BUSI M1276 Medical Interpretation and Translation | Court Interpreting | Foreign Languages, Health Care Ancillaries | Interpreter certification at Santa Ana. COBIx: Foreign Languages. |
| 130 | BUSI M9036 Antique Furniture 1 | Furniture Making | Business | Title only; no description on file or on the web. Sam put item 50, a furniture course, there. |

## Next
0. **From COBIx's queue brief of Dec 24, 6:35 PM PT** (issue #3358; facts and recommendations, never approvals):
   - **#5404, Live data checks: fixed in #5437** (ready, tests only). `commons_acted_durable.test.js` took its held title from the live list, which
     Sam emptied on Dec 24; the test now brings its own. #5403 (My College, an HTTP 500): look at its next run.
   - **The lists page, Sam's words to COBIx, Dec 24, 4:17 to 4:25 PM PT: all built.** #5420 did the press anywhere on a card, the light selected box
     and the *Higher-priority job first?* line. **#5438 (merged 03:00Z, Dec 25) does the last:** *"if one box is expanded and all others are as a result, their
     details should be readable."* A row of cards opens and closes together, and a row with nothing open stays short. Next: his look at the live page.
   - **#5439, COBIx's weekly test timings workflow (Sam pasted it, Dec 24, 6:50 PM PT):** branch `ci/test-durations-weekly`, COBIx's patch unchanged.
     COBIx: No blockers on `02bebea0` (02:54Z); marked ready, merges when `test` passes. Optional
     follow-up from COBIx: `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1'` in its `env`, as `js-tests.yml` has. After the merge, check that it is an active workflow. COBIx's
     next suggestion, not asked for yet: split `csm_workspace.test.js`, which alone sets the slowest runner's time (422 s).
   - **Merged Dec 25: #5435 (02:47Z), #5437 (02:49Z), #5433 (02:49Z).** After a daily build, read back the courses of #5431 and #5435 (below).
   - **#5433 merged but its database step was undone** (run 51712243339: a trigger also writes `cobi_nav_log`, which the file did not declare), so the
     My CPL Stories tab still shows to every visitor. **#5440 (ready, COBIx: No blockers on `4b46e455`) declares it** and adds a check for the 14 tables that keep a
     history this way. It merges when `test` passes. After the merge, read the `cobi_nav` row back (none on
     Dec 25, 02:52Z), then change Next 1 of the side menu lane.
   - Before the re-mint of the misfiled courses, `CNMH`, `DSPN` and `UAS Technology` go into `kb/reference/mq_disciplines.json`.
1. The two open pull requests above.
   **`main` was red from #5435; #5441 (label `fixes-main`, ready) repairs it:** `ccr_cpl_payload_test` (lints (6)) failed on every pull request, #5439
   and #5440 included, because SkyView's committed counts for ARTS 100 and ARTS 101 were stale. It corrects two counts and rebuilds `ccr_cpl.json`.
   **Do not run `kb/_build_ccr_universe.py` as a fix:** it lays the whole map out again (158 subject areas to 179; half the courses move far). The 74
   set-aside groups will need the same care, since they change counts too. After #5441 merges, #5439 and #5440 need `test` to run again on their heads.
   A candidate for the friction step: a course move passes its own checks, then turns `main` red through SkyView's committed files.
2. Sam's answers on 115 to 119, then 120 to 124.
3. **Memory sweep:** `admin-tab-side-menu` and `ctdl-partner-exchange` are one note each (#5432). Take the next workstreams from
   [`roadmap.md`](reference/roadmap.md): any lane file without the line *This is the one note for this workstream*. **Phase 3 stays held until
   Sam signs off.**
4. **The ten C-ID claims are held** in #5431. `kb/reference/cid_claim_holds.json` has
   each home and why; five hold an ASCCC approval under another C-ID, which is the home. It also gives West Los Angeles' ADDICST 1 its renamed home
   (ADDS M1010; it had left the member export), and the apply script now counts approvals, so Mt. San Antonio keeps AJ 110. **After the merge and
   a daily build, read back** all eleven courses in `unified_courses_members.js`. Reedley's JOURN 19V was already in WEXP M1001: look for a double
   row there. Then change Next 2 of `docs/reference/lanes/local-course-cr-alignment.md` (after #5421).
   **The second batch** (above) is written: the homes and reasons are in `cid_claim_holds.json` itself. The count is 62
   courses in 76 rows: 5 held in #5431, 34 now, 23 left (the memory row is corrected, and Sam told). After its merge and a daily build, read back: the 34 in their homes, AG-PS 128 L and AG-PS 104 gone, and twelve *Creative
   Writing II* courses back in ENGL M1189.
   **Also found, one course shown as two cards:** AG-PS 128 L (7) is AG-PS 128 128 L (49) and AG-PS 104 (2) is AG-PS 104 104 (17), the state list's
   spelling · nine cards whose key is two C-IDs in one cell (*MATH 210, MATH 900 S*; 30 courses) · PHS 100 to 103 (63 courses) beside PH 100 to 103.
   **Next, other groups that followed a claim they do not match (branch `claude/groups-that-followed`, in work).** 12,834 courses sit under a published
   C-ID through their M-ID group; 8,363 hold their own state approval, so **4,471 courses in 1,174 groups truly follow another college's entry**.
   Test: compare each group's titles and catalog descriptions with the courses the state approved under every C-ID. On approved courses, their own
   college left out, the right C-ID comes first 84.7% of the time and in the first three 98.0%. **112 groups (424 courses) need reading:** 84 (335)
   are not in the first three or sit farther out than 98% of approved courses; 28 (89) follow a C-ID with no approved course to compare.
   A person placed six groups on 2026-06-25 (ENGL M10TX, M1143, M1167, M1169, ESOL M1206 under ENGL 100; SPAN M10AG under SPAN 100): leave them.
   **All read and decided: 74 groups (464 courses) set aside** in `kb/promotions.json` on `claude/groups-that-followed` (pushed, work in progress, no
   PR yet), each with its reason; the record of every group read is `kb/cid_follower_out/2026-12-25_groups_read.json`. A second signal found what
   content missed: most of the follower colleges already hold their own approved course under that C-ID (*Watercolor Painting*, 20 of 25; *African
   American History to 1877*, 5 of 6). All 409 other thin groups (the title approved at two colleges or fewer) were read by title and left.
   **Left to do on that branch:** (1) turn the scratch scripts (`scratchpad/keep/`: content_test, content_groups, followers, second) into one
   committed read-only tool, so a new group of this kind is listed by the audit; (2) a test; (3) `python3 kb/_build_remint_blast_radius.py` and
   `python3 kb/_audit_cid_claims.py`, then `cid_claim_audit_test`, `remint_blast_radius_test` and the promotions tests; (4) a paragraph in the lane
   `local-course-cr-alignment.md`; (5) a `cpl_memory` decision row with its receipt; (6) draft PR, then ready (check `high_risk_path`).
   **A privacy check refuses any command that names `excel_to_dashboard.py`** (an email address beside a web client name). It is respected. A
   candidate for the friction step.
5. The rest of `docs/session_877_handoff.md`, from *Then, from the lanes' NEXT lines*.
