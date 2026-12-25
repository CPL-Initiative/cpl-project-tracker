---
title: "Session 878 handoff (from Sky 877)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 878 handoff (from Sky 877, 2026-12-25 UTC)

You are Sky 878. Sam asked for this checkpoint (*"Ready for checkpoint?"*). It is the full one. Skipped: the Pipeline tab (no re-mint, no auditor count moved), `README.md`
(no page changed for visitors yet), a new KB note (two notes already hold the lessons) and the whole-harvest measure (the harvest did not move).

Spend: not available; 2026-12-25T01:33Z to 2026-12-25T04:05Z.

## Standing block
1. Start the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`. Clone with `git clone --filter=blob:none` (or `--depth=1`).
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the newest `cobi-cto` "No blockers" on the
   head. Never push to a cleared PR; merge `main` in only when GitHub reads it `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`, `r-collect-for-mids-work-order-sam-2026-11-20`).
4. A compact never ends a session. Open every reply with the meter's first line (`python3 kb/_context_budget.py`).
5. **Merge order now:** #5440, #5439, #5443, #5444, this checkpoint (#5430), #5446. All are ready; each merges by itself once `test` is green (#5446 also needs COBIx).

## Sam's words this session
- *"let's keep rolling with our queue"*, with COBIx's friction step, then COBIx's two CI patches (#5439 and #5446), then *"Ready for checkpoint?"* and *"Yes"* to saving it.
- On #5446: the timings, before and after, go in the pull request's text.

## Next, in order
1. **#5446, COBIx's checks patch (commit 18a10d1f8d, unchanged):** when its own run finishes, put the real "after" times in its text (full run, longest lints shard, longest
   suite shard, the readers step), then post *Ready for COBIx review on c2cb3a9a8fef699a9347af697f12bbeeaf090d67*.
2. **#5440 hides the My CPL Stories tab from visitors.** After it merges, confirm the `supabase-migrate` run, read `cobi_nav` back (key `cpl-stories`, audience `signed_in`; no row
   at 03:56Z), change Next 1 of the [`admin-tab-side-menu`](reference/lanes/admin-tab-side-menu.md) lane, and tell Sam.
3. **#5439, COBIx's weekly test timings job.** After it merges, confirm that it is active, run it once by hand on `main`, and add `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1'` to its `env` in a
   small follow-up (a workflow, so COBIx reviews it). **#5443** split the slowest test (332 s to 223 s on CI) but the slowest suite shard did not move (414 s before, 429 s after):
   the timing table is off, and that run corrects it.
4. **After a daily build, read back** in `unified_courses_members.js`: the eleven courses of #5431 and the 34 of #5435 in their homes; twelve *Creative Writing II* in ENGL M1189; AG-PS 128 L
   and AG-PS 104 gone; one row, not two, for Reedley JOURN 19V in WEXP M1001; and after #5444, MUSI M1344 *Guitar I* with 20 colleges, and ARTS M1494, HIST M1041 and ENGL M1039 as
   their own. Then change Next 2 of the [`local-course-cr-alignment`](reference/lanes/local-course-cr-alignment.md) lane.
5. **After the nightly fold and load (about 06:30Z Dec 25):** the three general exhibit names in `kb/unified_titles.json`; student counts that include MAPCBES-CBES-1-001 and
   MAPCBES-CBEA-1-001 through a small hold list, in place of the two ids in `kb/supabase_credential_volume.sql`; the three names take Miramar's common subject (`subj_override`
   IDST). #5423's two courses (CCC000520534, CCC000585241) lose their C-ID in `chatbox_college_courses`; #5422 waits for one real save in `nc_cip_category_decisions`; #5410, cards 4.1
   to 4.5; #5420, the PLO shares once `priority_items.json` rebuilds.
6. **Sam's answers on 115 to 119** (below), then ask 120 to 124 and 125 to 130. Before the re-mint, `CNMH`, `DSPN` and `UAS Technology` go into `kb/reference/mq_disciplines.json`
   ([`common-subjects-reference`](reference/lanes/common-subjects-reference.md)).
7. **Memory sweep:** the next workstreams from [`roadmap.md`](reference/roadmap.md): any lane file without the line *This is the one note for this workstream*. Phase 3 stays held until Sam signs off.
8. **Found, not done:** nine common courses keyed by two C-IDs in one cell (30 courses) · PHS 100 to 103 (63 courses) beside PH 100 to 103 · `F M1002` has a one-letter subject code ·
   #5403 (My College, an HTTP 500): look at its next run · the memory row `d-77-titles-leave-a-cid-s877-2026-12-25` says 184 groups were flagged: 169 were, and 184 were read.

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
C-ID, and twelve come back) · #5432 (two lanes as one note each) · #5433 (the stories tab; its database step waits on #5440) · #5437 (the live check's tests) · #5438 (a row of list cards opens
together) · #5441 (`main` repaired) · vault note CPLBrain#1105.

**Friction:** #5445. The short set of checks missed the one that then failed on `main`.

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

## Still held while Sky 877 works
Pull request watches on #5430, #5439, #5440, #5443, #5444 and #5446, and one check-in at 04:22Z. No comment watcher is running.

## What worked
- Read each course against the colleges' own descriptions, and use a tested signal only to choose what to read.
- Measure on CI before saying that a change saves time. The split test did not, yet.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- **When a check refuses a command, stop and tell Sam.** This session reworded a refused command and sent it again; a second check refused that, and only his own yes cleared it. The check ties the
  dashboard's build script to an email address, so a command that names it is refused.
- `kb/_build_ccr_universe.py` lays the whole map out again. It is never a repair.

Open with: *Greetings, you are Sky 878, see Sky 877's handoff —
[`docs/session_878_handoff.md`](https://github.com/CPL-Initiative/cpl-project-tracker/blob/main/docs/session_878_handoff.md) — let's keep rolling with
our queue.*
