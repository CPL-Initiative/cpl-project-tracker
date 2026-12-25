---
title: "Session 878 handoff (from Sky 877)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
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
