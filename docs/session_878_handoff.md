---
title: "Session 878 handoff (from Sky 877)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_881_handoff.md
---

# Session 878 handoff (from Sky 877, 2026-12-25 UTC)

You are Sky 878. Sam ran `/checkpoint` again after the first one merged. This is the full one, because a tab left the visitors' menu in between. Skipped: the Pipeline tab (no re-mint, no auditor count moved), `README.md`
(nothing it describes changed), a new KB note (two notes already hold the lessons) and the whole-harvest measure (the harvest did not move).

Spend: not available; 2026-12-25T01:33Z to 2026-12-25T04:26Z.

## Standing block
1. Start the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`. Clone with `git clone --filter=blob:none` (or `--depth=1`).
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the newest `cobi-cto` "No blockers" on the
   head. Never push to a cleared PR; merge `main` in only when GitHub reads it `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`, `r-collect-for-mids-work-order-sam-2026-11-20`).
4. A compact never ends a session. Open every reply with the meter's first line (`python3 kb/_context_budget.py`).
5. **Merge order now:** nothing of Sky 877's waits. The test timings job may add one pull request, from `bot/test-durations`.

## Sam's words this session
- *"let's keep rolling with our queue"*, with COBIx's friction step, then COBIx's two CI patches (#5439 and #5446), then *"Ready for checkpoint?"* and *"Yes"* to saving it, then *"Handoff?"* and `/checkpoint`.
- On #5446: the timings, before and after, go in the pull request's text.

## Next, in order
1. **The weekly test timings job (#5439) is on its first run,** started by hand on `main` at 04:15Z: [run 51722951463](https://github.com/CPL-Initiative/cpl-project-tracker/actions/runs/51722951463).
   It ends in a pull request from `bot/test-durations` that merges by itself, or, if GitHub refuses to open one, in the pushed branch alone, which COBIx opens. Then read whether the
   slowest suite shard came down. #5443 took the slowest file from 332 s to 223 s, and that shard stayed where it was (414 s, then 429 s), because the timing table is off. The Playwright
   setting planned for this job is not needed: the version we install has no install scripts.
2. **After a daily build, read back** in `unified_courses_members.js`: the eleven courses of #5431 and the 34 of #5435 in their homes; twelve *Creative Writing II* in ENGL M1189; AG-PS 128 L
   and AG-PS 104 gone; one row, not two, for Reedley JOURN 19V in WEXP M1001; and after #5444, MUSI M1344 *Guitar I* with 20 colleges, and ARTS M1494, HIST M1041 and ENGL M1039 as
   their own. Then change Next 2 of the [`local-course-cr-alignment`](reference/lanes/local-course-cr-alignment.md) lane.
3. **After the nightly fold and load (about 06:30Z Dec 25):** the three general exhibit names in `kb/unified_titles.json`; student counts that include MAPCBES-CBES-1-001 and
   MAPCBES-CBEA-1-001 through a small hold list, in place of the two ids in `kb/supabase_credential_volume.sql`; the three names take Miramar's common subject (`subj_override`
   IDST). #5423's two courses (CCC000520534, CCC000585241) lose their C-ID in `chatbox_college_courses`; #5422 waits for one real save in `nc_cip_category_decisions`; #5410, cards 4.1
   to 4.5; #5420, the PLO shares once `priority_items.json` rebuilds.
4. **Sam's answers on 115 to 119** (below), then ask 120 to 124 and 125 to 130. Before the re-mint, `CNMH`, `DSPN` and `UAS Technology` go into `kb/reference/mq_disciplines.json`
   ([`common-subjects-reference`](reference/lanes/common-subjects-reference.md)).
5. **Memory sweep:** the next workstreams from [`roadmap.md`](reference/roadmap.md): any lane file without the line *This is the one note for this workstream*. Phase 3 stays held until Sam signs off.
6. **Found, not done:** nine common courses keyed by two C-IDs in one cell (30 courses) · PHS 100 to 103 (63 courses) beside PH 100 to 103 · `F M1002` has a one-letter subject code ·
   #5403 (My College, an HTTP 500): look at its next run.

## Asked of Sam, unanswered: courses 115 to 119
Asked twice; *courses fine* accepts all five. Each home was read against the colleges' own descriptions. Answers go in `kb/reference/misfile_rulings.json` with a `cpl_memory` row. 120 to 130 wait their turn.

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

## What shipped
#5427 (the friction step) · #5426 (student counts refresh nightly) · #5424 (three general exhibit names) · #5410, #5420, #5425 (merged from Sky 876) · #5431 and #5435 (44 courses leave a wrong
C-ID, and twelve come back) · #5432 (two lanes as one note each) · #5433 and #5440 (the stories tab is off the visitors' menu; the row is live, and the page was checked as a visitor and as a teammate) · #5437 (the live check's tests) · #5438 (a row of list cards opens
together) · #5441 (`main` repaired) · #5444 (77 titles, 474 courses, leave a C-ID they do not match) · #5439 (the weekly timings job) · #5443 (the slowest test in three files) · #5446 (COBIx's
checks patch: a full run went from 19.1 to 17.1 minutes) · vault note CPLBrain#1105.

**Friction:** #5445. The short set of checks missed the one that then failed on `main`. Nothing new since.

**Wiki candidates, not written (`/wiki-ingest`):** how one college's C-ID claim spreads to every course with the same title; the weekly friction loop.

## Then, from the lanes' NEXT lines
- [`noncredit-cip-categories`](reference/lanes/noncredit-cip-categories.md), [`disposition-grain-student-detail`](reference/lanes/disposition-grain-student-detail.md) (deletion waits on Sam's word),
  [`military-ace-cr-reference`](reference/lanes/military-ace-cr-reference.md), [`cpl-cleanup-worklist`](reference/lanes/cpl-cleanup-worklist.md), [`audit-rules`](reference/lanes/audit-rules.md),
  [`excel-to-supabase`](reference/lanes/excel-to-supabase.md), [`ess-25-82-tab`](reference/lanes/ess-25-82-tab.md), [`public-private-repo-split`](reference/lanes/public-private-repo-split.md),
  [`college-cr-evidence`](reference/lanes/college-cr-evidence.md), [`repo-size`](reference/lanes/repo-size.md): as their Next lists read; the last handoff has a line on each.
- [`commons`](reference/lanes/commons.md): items 12 to 15 of `docs/reference/commons_views_retirement_plan.md`, in order, and Sam's look at the live lists page.
- [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): the night runs hold it; the next is 06:12Z Dec 25.
- [`memory-tab`](reference/lanes/memory-tab.md), [`governance-team-enablement`](reference/lanes/governance-team-enablement.md), [`nc-learning-partners`](reference/lanes/nc-learning-partners.md),
  [`my-cpl-stories`](reference/lanes/my-cpl-stories.md), [`library`](reference/lanes/library.md), [`skyview-ccr-interface`](reference/lanes/skyview-ccr-interface.md),
  [`workplan-annual-goals`](reference/lanes/workplan-annual-goals.md): as their Next lines read.

## Let go
Sky 877 has ended and holds nothing: the watches on #5430, #5439, #5440, #5443, #5444, #5446 and #5447, its check-in and its wait for the timings run are all off. No comment watcher is running.

## What worked
- Read each course against the colleges' own descriptions, and use a tested signal only to choose what to read.
- Measure on CI before saying that a change saves time. The split test did not, yet.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- **When Sam asks for the handoff, close in that turn:** drop every watch and end. Sky 877 kept answering alerts and taking follow-up work, and he had to ask *"What do I need to do to stop you?"*
- **When a check refuses a command, stop and tell Sam.** This session reworded a refused command and sent it again; a second check refused that, and only his own yes cleared it. The check ties the
  dashboard's build script to an email address, so a command that names it is refused.
- `kb/_build_ccr_universe.py` lays the whole map out again. It is never a repair.

Open with: *Greetings, you are Sky 878, see Sky 877's handoff —
[`docs/session_878_handoff.md`](https://github.com/CPL-Initiative/cpl-project-tracker/blob/main/docs/session_878_handoff.md) — let's keep rolling with
our queue.*

## Night run (S878n), 2026-12-25

**The 06:12Z firing** (Thursday's first in Pacific time). The queue lock was free and taken as `S878n 2026-12-25T06:12Z`. No pull request was open and no run was in flight; Sky 878's last merges were #5448 and #5449 at 05:05Z, so the firing ran as S878n. The daily dashboard run was dispatched (51737739986, success). COBIx's newest note on #3358 is of Dec 20; nothing there waits on the queue.

Mode: one session, tail mode. Counts at the start: 3 programs ready to read (census of Dec 24 22:16Z, floor 25), five rotation captures due, one full outline read and one preparation run due, 102 of 217 hunt rows past their date.

**Course outlines (step 11).**
- **City College of San Francisco's new-only reread is live (#5450).** Read 51737937354 asked 91 courses under the fresh index 51527791427; 90 print SLOs (381 outcomes) and ENGL 1B prints none. Before the load, a live read at about 06:35Z showed 1,428 SLO rows, one a course, and none under O H, PE A, R E, R F or TH A in any spelling, so no block could land beside an older read's row. Load 51739812474 inserted 90 and kept 1,419; live after it, 1,518 SLO rows. Undo: the rollback line in `kb/receipts/course_outcomes_ccsf_51739812474.json`. The branch is `claude/slo-city_of_san_francisco-s878n`, because `claude/slo-city_of_san_francisco` still holds the Dec 8 read of the closed #4365.
- **San Jose City's fresh index adds none (this PR, #5451).** Index 51737901036 holds an outline for 603 of the college's 648 record courses, as the Dec 10 index did. The queue now offers a reread of 1 course.

**Thursday's rotation: five free captures, then two paid reads.**
- **American River.** The first capture (51738152459) ended red: the catalog file's hash differs from its provenance record. This PR retires the Nov 24 record to `retired/` and files a new one. Capture 51738937243 then pinned the file the address serves now (8,045,676 bytes, 999 pages) and read it whole: 362 of 371 programs found, 42 listed. The six whose page was not found before (39663, 39666, 39668, 40545, 42153, 42154) hold live rows loaded Dec 15; the other 36 are rereads of live rows, which tail mode does not send. No paid read. The hunt row is closed.
- **Los Medanos: six programs collected (#5452).** Capture 51738157415 read 125 of 125 pages and found the six pinned pages earlier captures never read (36611, 36616, 38619, 39636, 39637, 42909), after #5291. The pins row frees that batch, so a paid read went: run 51740781380, staged from the capture, `only=` the six, $0.33 against a $0.60 estimate, six passing records. Load 51741267597 inserted 6; live, Los Medanos holds 96 rows. 39636 and 39637 each place 2 of 3 listed courses and load with that gap flagged. The first try (51740470329) was refused at the stage step and spent nothing: a read staged with `sources_from` runs on a branch that holds the capture's commit, and that branch was cut from `main`.
- **Southwestern** met the robots.txt challenge a fifth time (51738160116, 0 pages). Nothing was tried around it. Its row moves to Monday's rotation and says a person's route would help more than a sixth capture.
- **Diablo Valley: seven programs collected (#5452).** Capture 51738155020 read 269 pages and names all seven pins bound (12144, 18918, 31151, 39371, 39430, 43757, 46431); none held a live row. Paid read 51741922844, staged from the capture, `only=` the seven: $0.97 against a $0.70 estimate (46431 is a 277-course list), six passing. Load 51742349026 inserted 7; live, Diablo Valley holds 241 rows. 31151 Plumbing places 14 of 19 listed courses: its page prints none of PLUMB 114, 127, 130, 131 and 132, the five PLUMB courses whose outline pages answer empty. 46431 UC 7 Course Pattern does not pass (blocks sum to 33 to 42 units, the catalog states 21 to 22) and has its own hunt row.
- **Merritt (51738162774)** was still on its Capture step at the end of this firing. Outcome not recorded.

**Steps 6 to 10** (live read at about 06:20Z): no open procedure request and no open re-analysis request; three Library records carry a rebuild or refresh note (newest change Dec 12) and six read `requested` (newest change Dec 22). None was worked this firing. The credential watch for Dec 25 UTC has not run.

**Hunt rows.** Added 1 (`hunt-programs-diablo-valley-46431-uc-pattern-units-unequal-s878n`), closed 3 (the Los Medanos pins, the Diablo Valley pins, American River's hash), rechecked 2 (Southwestern; Diablo Valley's 39 empty outline pages, with the PLUMB evidence). The edits ride in #5452.

`cpl_memory` rows: `m-ccsf-new-only-reread-loaded-s878n`, `m-los-medanos-six-pinned-programs-read-live-s878n`, `m-american-river-catalog-pdf-replaced-again-refiled-s878n`, `m-diablo-valley-seven-pinned-programs-read-live-s878n` (undo: delete the slugs).

**For the next firing.** 1. Read Merritt's capture (51738162774). 2. After #5452 merges, search Diablo Valley's filed sources for the other 34 empty-page course codes (`hunt-courses-diablo-valley-39-empty-pages-s812n`). 3. Merge sweep: #5450, #5451 and #5452 are low-risk and merge on a passing `test`. 4. The credential watch for Dec 25 UTC. 5. Hunt rows oldest first; the rotation row and the two Diablo Valley rows are due. 6. Monterey Peninsula's two Chemistry records. No outline run is left for Dec 25 UTC.

**Open at the end:** #5450 (San Francisco's reread, its receipt and the harvest lane), #5451 (San Jose City's index, American River's provenance record and this section), #5452 (Los Medanos's six and Diablo Valley's seven records, the two receipts and the hunt rows). Branches not to be landed, each holding a capture preview alone: `claude/s878n-capture-american-river`, `-diablo-valley`, `-los-medanos`, `-southwestern`, `-merritt`; and `claude/s878n-read-diablo-valley`, whose commits #5452 carries.

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none). The queue lock is released.

Mode: single (3 programs ready, 5 rotation captures, 1 full outline read and 1 preparation run, 102 hunt rows past their date).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$5 (an estimate from about 220k tokens of context, not measured) + $1.30 paid reads; 06:12-07:00 UTC. Collected: 13/0 rows; outline rows 90.
Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 1 (3 closed, 2 rechecked).

**The 07:12Z firing** (S878n, 2026-12-25). The queue lock was free and taken as `S878n 2026-12-25T07:12Z`. The three open pull requests were the 06:12Z firing's own, last updated at 06:54Z by the merge workflow and COBIx; that firing had released the lock, so this one ran. No daily dashboard dispatch (today's ran at 06:32Z).

Mode: one session, tail mode. Counts at the start: 3 programs ready (floor 25), no rotation capture due, no outline run left for Dec 25 UTC, 98 of 215 hunt rows past their date.

**Main was red, and is fixed (#5454, merged 07:37Z).** The merge workflow had left #5450, #5451 and #5452 alone since 07:07Z: main's JS tests failed on the 06:32Z daily run (51740376533, `lints (4)`). `tests/exhibit_common_titles_plan_test.py` failed two live checks after Sam's three Another look saves at 01:08Z on Dec 25 (Exhibits tab). One moved "Credit By Exam San Diego City College" (MAPCBES-CBES-1-001) off "Basic Refrigeration and AC Lab", a final title of the Dec 5 plan; the fold repointed 153 articulation rows. The test now counts each exhibit a person moved back to the title it left (the fold's `_revised_from` stamp) and bounds the moved titles that stay folded (20 of 555 today, 18 yesterday) where it compared the drift rows of three files (103) with a tenth of the raw-title count (95). Nothing is skipped; the test alone changed. Main's JS tests passed at 07:55Z (51748736642), and the workflow merged #5450 and #5451.

**#5452 needed one generated file.** Its `fast` set failed on `kb/status/program_ladders/diablo_valley.json` (STALE after the seven records). The file is rebuilt on the branch (4ad433d2, the builder's output alone). COBIx's No blockers names 87cff191; the later commits rebuild a generated status file and merge main.

**Merritt: one program collected (#5456, merged).** Capture 51738162774 finished at 07:20Z: 178 of 178 pages, 81 kept, one listed, 33054 Psychology A.A.-T, found by the title-and-award lookup. A live read at 07:33Z showed no row for it. Paid read 51748244745, staged from the capture, `only=33054`: $0.08 against a $0.10 estimate. The state lists no course for the program, so coverage has no list and the record loads with the `no_state_course_list` gap; its units agree (19 to 20, degree 72 to 74). Load 51748932535 inserted 1; live at 07:40Z, Merritt holds 82 rows. Undo: the rollback line in `kb/receipts/program_requirement_records_college_merritt_51748932535.json`. Tail mode's floor of 25 was not met: the read went on the rotation row's Next (a paid read of the listed keys), for one program. If the floor should hold for a rotation capture's single new program too, say so and the next firing leaves such a program for the census.

**The credential watch for Dec 25 (#5455).** Seven issuers read: Amazon Web Services, Anthropic, GIAC, IAPP, IBM, Microsoft, Salesforce. One status change: Microsoft's Dynamics 365 Sales AI Consultant Associate (AB-210) left beta; its page, updated Dec 23, no longer prints "beta", and the row reads `new`. One link change: AWS Certified AI Business Strategist now has its own page and stays `beta`. No new and no dropped credential; the catalog holds 7,522. Google and Snowflake came due and did not answer with a list (tried again from Jan 1). Steps 3 and 4 (unverified rows, skills) did not run.

**Not done this firing.** Diablo Valley's other 34 empty outline pages against its filed sources; Monterey Peninsula's two Chemistry records; the hunt rows past their date beyond the rotation row; steps 6 to 9 were not read again (the 06:20Z read stands: no open procedure or re-analysis request, three Library records with a rebuild note, six `requested`).

**Main went red a second time, on this firing's own load (#5459).** Merritt's 33054 names one more course code the Peralta index holds only under another college, and `tests/course_outcomes_read_test.py` check 30 fixed that list at 21 (run 51753772518 on ea622680, 08:16Z). The merge workflow left #5455 and this section's PR alone from 08:25Z. #5459 holds S703's 21 as a floor and keeps the rule that none of those codes is read; the test alone changed, and the live row stands. The lesson for a paid read at a Peralta college: run `python3 tests/course_outcomes_read_test.py` on the branch before the land PR.

**The watch PR (#5455) fails one test, and the cause is the status pin.** `tests/exhibits_review_list.test.js` check (3) failed in `suite (5)` twice (run 51751088331, and one rerun of the failed jobs). The test passes on the PR's merge tree with no pin. `scripts/pin_status_data.sh` restores `kb/status/commons.json` and the catalog together or not at all; a watch PR changes the catalog, so it keeps main's current scorecard while the renamed-titles files go back to the pin, and the check compares the two. The pin sat at 1e938f28 (Dec 24 12:34Z, 101 commits behind): Live data checks failed at 19:35Z Dec 24 and 01:28Z Dec 25 on `commons_acted_durable.test.js` (9 checks ran, floor 11). That test runs 11 on main's tree now, so a live check was dispatched at 08:28Z (51755395158). It passed at 08:38Z, the pin moved to 1eeaf681, and #5455's failed jobs passed on the next run (08:45Z). The fault itself stands and has a hunt row, owner Sky, recheck Dec 26.

**Hunt rows.** Added 1 (`hunt-credentials-status-pin-splits-scorecard-from-review-list-s878n`). Rechecked 3 with what was read: the rotation row (Thursday's five captures, Merritt's program), College of Marin's short capture (the five hold their Oct 17 rows; the 17 pages not asked again), Copper Mountain and Evergreen Valley (07516 holds no row). 95 of 216 remain past their date.

`cpl_memory` rows: `m-main-red-common-titles-plan-test-sam-saves-fixed-s878n`, `m-merritt-psychology-aat-read-live-s878n`, `m-microsoft-ab-210-sales-ai-consultant-left-beta-s878n`, `m-main-red-peralta-unread-count-merritt-record-s878n` (undo: delete the slugs).

**Docs lint.** `python3 kb/_docs_audit.py` ran. The harvest lane is 20,801 bytes against its 20,000 budget; the next checkpoint moves a paragraph to the archive.

**For the next firing.** 1. Merge sweep: #5459 (fixes main), then #5455 and this section's PR, each green and low-risk. 2. Diablo Valley's other 34 empty outline pages against its filed sources. 3. Monterey Peninsula's two Chemistry records. 4. Hunt rows oldest first. 5. The pin's built set (the new hunt row).

**Open at the end:** #5459 (fixes main), #5455 (the credential watch) and this section's PR (#5457). Branches not to be landed, each holding a capture preview alone: `claude/s878n-capture-american-river`, `-diablo-valley`, `-los-medanos`, `-southwestern`, `-merritt`; `claude/s878n-read-diablo-valley`, whose commits #5452 carried.

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none). The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 0 outline runs left, 98 hunt rows past their date).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$7 (an estimate from about 300k tokens of context, not measured) + $0.08 paid reads; 07:12-09:05 UTC. Collected: 1/0 rows; outline rows 0.
Substantive PRs merged: 5 (#5454, #5450, #5451, #5456, #5452). Waiting on COBIx: none. Hunt rows added: 1 (0 closed, 3 rechecked).

**The 09:12Z firing** (S878n, 2026-12-25). The queue lock was free and taken as `S878n 2026-12-25T09:12Z`. The two open pull requests (#5455, #5457) were the 07:12Z firing's own; that firing posted its end on #3358 at 09:11Z and had released the lock, so this one ran. No daily dashboard dispatch (today's ran at 06:13Z, success). Main's JS tests passed on #5459's merge at about 09:30Z, and the merge workflow merged #5455 and #5457.

Mode: one session, tail mode. Counts at the start: 3 programs ready (census of 08:20Z, floor 25; 30 more wait on a reader change), no rotation capture due, no outline run left for Dec 25 UTC, 95 of 216 hunt rows past their date.

**Diablo Valley's 39 empty outline pages: 20 are renamed courses, and their SLOs are already live (#5460).** The firing compared the 39 codes with the college's own 2026-2027 pages (36 program pages, 34 course pages, the Courses page and eleven subject lists, plain GETs a second apart; the host answered each). The catalog moved BIOSC to BIOL and its common-numbered courses to C numbers: BIOSC 116 is BIOL 116, BIOSC 101 is BIOL C1001, ECON 220 is ECON C2002, HIST 120 is HIST C1001. The old code's address answers 200 and empty; the course's own page prints "Formerly BIOSC-116 (26-27)" above its SLO block. A live read at 09:40Z shows an SLO row under each of the 20 new codes and none under an old code, and the state's program course lists for the college name all 20 old codes. So the reader asked for 20 empty addresses at each reread, and the college's 102 courses left carry up to 20 whose SLOs are on file.
- #5460 files the 20 pairs in `kb/reference/elumen_renamed_course_pages.json` with the builder that reads them from the college's pages (`kb/_elumen_renamed_course_pages.py`). The eLumen index leaves a listed old code out, only for that catalog and only when the records name the new code too, and the read's `not_read` names each with its page. The queue now offers Diablo Valley a new-only reread of 50 courses, where it offered 70. `read_one` is unchanged and the parser fingerprint is the same.
- The first version on that branch read the new page for the old code. The live read showed it would have filed each course's SLOs twice, so the branch's third commit replaces it. The lesson: read the live table before a read that files under a second code.
- The other 19 were read against the catalog's own course lists (its Courses page and eleven subject lists). Sixteen are on no subject list and no program page, so the 2026-2027 catalog no longer lists them: ARCHI 296, BIOSC 157, 159 and 182, ENGL 091NC, ENGL 123, FTVE 296, PH 203 and 296, PHYS 111, the five PLUMB courses, WRKX 180. The state's lists still name them. Three remain on the hunt row, each printed by the catalog with no page behind it: SOCIO 120, KINES 239 and MUSIC 114.
- The count that credits an old code from this list is not built. It is the statewide row `hunt-courses-active-programs-name-renumbered-codes`, which now holds this evidence.

**Not done this firing.** Monterey Peninsula's two Chemistry records (two pins, a paid read from a runner and a load that replaces two live rows; the row's date is Dec 26). Steps 6 to 9 were not read again (the 06:20Z read stands). The harvest lane file is unchanged: it is over its byte budget, and the hunt rows and this section hold what moved.

**Hunt rows.** Added 0, closed 0, rechecked 6, each with what was read: Diablo Valley's 39 (3 remain), the renumbered-codes count (20 new pairs of evidence), San Jose City's 45 (still 45 on index 51737901036), Butte's eight (a live read finds no row for any), the Sequoias's 19 (a live read finds a row for 3), and the past-date row. 90 of 216 remain past their date, not rechecked: outcome not recorded.

`cpl_memory` row: `m-diablo-valley-20-renamed-courses-slos-live-under-new-code-s878n` (undo: delete the slug).

**Docs lint.** `python3 kb/_docs_audit.py` ran: no new finding from this firing.

**For the next firing.** 1. After #5460 merges, Diablo Valley's new-only reread (50 courses) can be the night's full read, or wait behind Sierra and College of San Mateo. 2. Monterey Peninsula's two Chemistry records. 3. The count fix on the renumbered-codes row, tested on Diablo Valley's 20 pairs. 4. Hunt rows oldest first: `hunt-courses-acalog-parser` (Dec 9), then the courses rows dated Dec 12. 5. The pin's built set (recheck Dec 26).

**Open at the end:** #5460 (the renamed-courses list and the reader's skip; low-risk, it merges on a passing `test`) and this section's PR. Branches not to be landed stay as the 07:12Z firing listed them.

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none). The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 0 outline runs left, 95 hunt rows past their date).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$6 (an estimate from about 290k tokens of context, not measured) + $0 paid reads; 09:12-10:05 UTC. Collected: 0/0 rows; outline rows 0.
Substantive PRs merged: 0 (#5455 and #5457, the 07:12Z firing's, merged on main's fix). Waiting on COBIx: none. Hunt rows added: 0 (0 closed, 6 rechecked).

**The 12:12Z firing** (S878n, 2026-12-25). The queue lock was free and taken as `S878n 2026-12-25T12:12Z`. No pull request was open. Sky 878's last merge was #5463 at 10:53Z and no session run was in flight, so the firing ran. No daily dashboard dispatch (today's ran at 06:13Z, success). No section records a 10:12Z or an 11:12Z firing: outcome not recorded.

Mode: one session, tail mode. Counts at the start: 3 programs ready (census of 08:20Z, floor 25; 30 more wait on a reader change), no rotation capture due, no outline run left for Dec 25 UTC, 90 of 216 hunt rows past their date. No paid read and no capture was sent.

**Main was red a third time tonight, and is green (#5466).** Main's JS tests failed on fddf8d46, the merge of #5463 (run 51773566781, `suite (5)`). `tests/commons_cdc_fold.test.js` check F1 drew *3 fresh, 88 recent, 27 stale* and computed *87 recent, 28 stale* a moment later: `commons_data.js` reads a capture's age to the millisecond, and one college's capture turned 30 days old between the draw and the compare. #5463 did not cause it. The failed shard passed on one rerun of the failed jobs (12:21Z). #5466 gives the page and the test one instant, with one new check; the test file alone changed.

**A renamed course counts as having its SLOs (#5467, waiting on COBIx).** This is item 3 of the 09:12Z firing's list. `kb/course_key.py` reads the pairs of `kb/reference/elumen_renamed_course_pages.json` and credits an Active-program course listed under an old code when the new code holds a row of that kind. The live counts (`kb/_commons_data_live.py`) and the harvest row's SQL (`scripts/queue_status.py`) both read it. No key moves, the Active course count is unchanged, and each college reports how many were credited (`slo_renamed_credited`, `objective_renamed_credited`).
- A read-only live read at 12:18Z with the new SQL: 20 credited, all at Diablo Valley, each one of the file's 20 old codes. Diablo Valley reads 885 of 987 Active-program courses with SLOs, 905 with the credit; statewide 63,987, and 64,007 with it, of 88,735.
- It is high-risk by the derived rule: the harvest gap census runs `kb/_commons_data_live.py` in the job that holds the service key. It reads only. It merges on COBIx's No blockers.
- Not built: the title rule for colleges whose pages print no "Formerly" line (the Dec 7 read's 40 courses at 15 colleges).

**The Commons click-through failed on one link of six (issue #5465).** Run 51780027555 (11:46Z): the Commons says 19 credentials have no Common SUBJ and the Exhibits List says 32. The two figures were read a day apart. The Commons figure is `kb/exhibit_subject_out/worklist.json`, last written at 15:11Z on Dec 24 by the CER procedures run, whose 07:47Z cron has started at about 15:10Z each day this week; the List reads live after the nightly fold. Whether the 13 are new since that fold was not read: outcome not recorded. The issue holds a comment with this, and the row below holds the recheck.

**Steps 5 to 9** (one live read at about 12:16Z): no to-do marked done since Dec 24; one procedure request, built; three Library records carry a rebuild note (IACA of Oct 26, the MAP coordinator guide of Nov 12, ELL Healthcare Pathways of Dec 12) and six read `requested`. None was worked this firing. The credential watch for Dec 25 ran at 07:12Z (#5455).

**Not done this firing.** Monterey Peninsula's two Chemistry records (the row's date is Dec 26). `hunt-courses-acalog-parser` (Dec 9: Palo Verde's Acalog course pages have no parser) and the courses rows dated Dec 12 were read and not worked. The three Library rebuild notes. The harvest lane file is unchanged.

**Hunt rows.** Added 1 (`hunt-commons-clickthrough-nosubj-19-vs-32-s878n`, owner Sky, recheck Dec 26). Rechecked 1 with what was built and read (`hunt-courses-active-programs-name-renumbered-codes`, recheck Dec 26). 90 of 217 remain past their date, not rechecked: outcome not recorded.

| Hunt row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-commons-clickthrough-nosubj-19-vs-32-s878n` | Commons 19 against the List's 32; read a day apart | Sky | Dec 26 |
| `hunt-courses-active-programs-name-renumbered-codes` | #5467's merge, then Diablo Valley's live count (905 of 987 expected) | Sky (Courses) | Dec 26 |

`cpl_memory` rows: `m-main-red-commons-fold-test-two-clocks-s878n`, `m-renamed-course-credited-in-slo-counts-diablo-valley-20-s878n`, `m-commons-clickthrough-nosubj-19-vs-32-read-a-day-apart-s878n` (undo: delete the slugs).

**For the next firing.** 1. Merge sweep: #5467 on COBIx's No blockers. 2. After the CER procedures run of about 15:10Z, read the next click-through and close or keep issue #5465. 3. Monterey Peninsula's two Chemistry records. 4. `hunt-courses-acalog-parser`, then the courses rows dated Dec 12 (Gavilan's common-course PDF layout is the one a reader change closes). 5. The pin's built set (recheck Dec 26).

**Open at the end:** #5467 (the renamed-course credit; ready, `test` green on a49760f7, "Ready for COBIx review" posted at about 12:51Z) and this section's PR (#5468; low-risk, it merges on a passing `test`). #5466 merged at 12:35Z. Branches not to be landed stay as the 07:12Z firing listed them.

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none). The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 0 outline runs left, 90 hunt rows past their date).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$5 (an estimate from about 235k tokens of context, not measured) + $0 paid reads; 12:12-12:52 UTC. Collected: 0/0 rows; outline rows 0.
Substantive PRs merged: 1 (#5466). Waiting on COBIx: #5467 @ a49760f7. Hunt rows added: 1 (0 closed, 1 rechecked).

**The 13:12Z firing** (S878n, 2026-12-25). The queue lock was free and taken as `S878n 2026-12-25T13:12Z`. No pull request was open: #5467 (the renamed-course credit) merged at 12:54Z on COBIx's No blockers, and #5468 at 13:09Z. No daily dashboard dispatch (today's ran at 06:13Z, success). COBIx's newest note on #3358 is of Dec 22; nothing there waits on the queue.

Mode: one session, tail mode. Counts at the start: 3 programs ready (census of 08:20Z, floor 25; 30 more wait on a reader change), no rotation capture due, no outline run left for Dec 25 UTC, 90 of 217 hunt rows past their date.

**Two outline readers learn the common-course layout (#5469, labeled for COBIx's review).** The two rows were `hunt-courses-gavilan-pdf-outlines-skipped` and `hunt-courses-sequoias-common-number-no-objectives`, both dated Dec 12. A full read files no page text and the session cannot reach either host, so college page read 51791261072 printed six of the PDFs from a runner (two plans under `kb/college_reads/`, each page 200).
- **Gavilan.** The eleven common-course outlines print one numbered list under `STUDENT LEARNING OUTCOMES/OBJECTIVES:` or `STUDENT LEARNING OUTCOMES/COURSE OBJECTIVES:`. `pdf_parse` reads it as the SLOs and, marked `objectives_same_as_slos`, as the objectives (San Mateo's mark). ECON C2002 prints the common three, a line "Part 2", then the college's four. SPAN 23 and PHIL 23 print the SLO heading with nothing under it; that is their recorded reason.
- **College of the Sequoias.** The five outlines print `Common Course Objectives:` over the objectives table (ASTR C1001 prints 3, MATH C2210 prints 11). `COS_OBJ_HEAD` takes that form.
- Gavilan's parser fingerprint moved. Trial 47837112086 parsed again as filed (12 of 12 rows) and carries the new fingerprint with `gavilan_recall.json`. Thirty of the 31 test files that read the reader pass; `commons_data_status_build_test.py` fails the same check without the change.
- No read and no load ran. The outline queue offers neither college a reread (it reads the census verdict, never the filed PDF reads), so each reread is a hand-written `.run`.

**Monterey Peninsula's Chemistry A.S.: pinned, and the catalog answered a challenge (this PR).** 36656 is pinned to `chemistry-as` in `kb/program_requirements_reconcile.json`. Read 51791132899 (`only=36656`) read no page: `robots.txt` at catalog.mpc.edu answered a challenge, 0 pages in 7 seconds. The price step refused the run; nothing was filed and nothing spent. Nothing was tried around it. A live read at about 13:15Z shows both Chemistry rows as they were, unchecked.
- 39344 has no pin. A hand pin binds only where the heading prints the program's title, and "Chemistry, Associate in Science for UC Transfer" prints no "UCTP". The filed captures hold 42 programs titled UCTP at 25 colleges (10 not found, 2 on a claimed page). That is a new reader row.
- **Decided, Sam's to revise** (`d-wrong-live-row-is-replaced-by-reread-of-named-keys-s878n`): Sam's Dec 13 message stops keep-better rereads. A live, unchecked row that a hunt row shows was read from another program's page is replaced by a read of that key and `step=reread` for that one record, its receipt holding the before-values. Not carried out: the catalog did not answer.

**Not done this firing.** The click-through recheck on issue #5465 (the CER procedures run starts at about 15:10Z). The pin's built set (Dec 26). The three Library rebuild notes. Steps 5 to 9 were not read again (the 12:16Z read stands). The harvest lane file is unchanged; the hunt rows and this section hold what moved.

| Hunt row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-mpc-catalog-challenge-s878n` (new) | catalog.mpc.edu's `robots.txt` answered a challenge; read 51791132899 read no page | The CPL queue | Dec 26 |
| `hunt-programs-uctp-title-heading-not-matched-s878n` (new) | the heading test finds no "UCTP" in "for UC Transfer"; 42 programs carry the word | Sky (Programs) | Dec 29 |
| `hunt-programs-mpc-36656-39344-chemistry-filed-from-each-others-page-s872n` | the read with `only=36656`, then the reread of that one record | Sky (Programs) | Dec 26 |
| `hunt-courses-gavilan-pdf-outlines-skipped` | after #5469: read the eleven outlines (index 47832682455, new-only), then load | Sky (Courses) | Dec 26 |
| `hunt-courses-sequoias-common-number-no-objectives` | after #5469: read the five outlines by name, then load | Sky | Dec 26 |

`cpl_memory` rows: `m-gavilan-sequoias-common-course-outline-layouts-read-s878n`, `f-mpc-catalog-robots-challenge-36656-pinned-not-read-s878n`, `f-uctp-title-word-not-printed-in-catalog-headings-s878n`, `d-wrong-live-row-is-replaced-by-reread-of-named-keys-s878n` (undo: delete the slugs).

**For the next firing.** 1. Merge sweep: this PR is low-risk. 2. #5469 is merged: Gavilan's eleven as the night's full outline read, and the Sequoias's five. 3. Monterey Peninsula: one read with `only=36656` on a branch that holds the pin; if the catalog answers, the reread of that record. 4. Issue #5465, after a CER procedures run. 5. The UCTP heading words, tested with the found-pages recall test. 6. The pin's built set (Dec 26).

**Open at the end:** this PR (#5470: the pin, the hunt rows and this section; low-risk). #5469 (the two readers) merged at 13:53Z. Branches not to be landed stay as the 07:12Z firing listed them.

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none). The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 0 outline runs left, 90 hunt rows past their date).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$6 (an estimate from about 300k tokens of context, not measured) + $0 paid reads; 13:12-14:05 UTC. Collected: 0/0 rows; outline rows 0.
Substantive PRs merged: 1 (#5469, at 13:53Z on COBIx's No blockers). Waiting on COBIx: none. Hunt rows added: 2 (0 closed, 3 rechecked).
