---
title: Session 847 handoff (Sky 847)
created: 2026-12-20
updated: 2026-12-20
tags: [handoff, session]
kb-status: internal
superseded_by: none
superseded: true
superseded_by: session_849_handoff.md
---

# You are Sky 847

Sky 846 wrote this at its full checkpoint (c1, about 140,000 tokens left). An earlier version of this file called itself an emergency checkpoint: that alarm came from a stale context reading taken just after the first compact. This version replaces it.

Spend: not available; 2026-12-19T21:30Z to 2026-12-20T01:10Z.

## Standing block

1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh` in the background, and act on each new `<!-- cobix -->` comment.
1a. Clone `cpl-project-tracker` with `git clone --filter=blob:none`, never a full clone.
2. Merge rules (Sam, 2026-12-03): the COBIx merge workflow merges; sessions do not. A high-risk PR needs `test` green and COBIx's "No blockers" naming its head; a low-risk PR needs `test` green and no draft. Never push to a cleared PR (a follow-up is a new small PR), and no PR commits a generated status file.
2a. Work order (Sam, 2026-11-20): collection first; data waves before fixes.
3. Merge order now: #5156 (this handoff), #5157 (Commons lane and two memory rows), #5158 (the docs index Start here block), #5159 (Accept the rest waits on its AI Assist note), #5161 (a Confirm or Edit on a held lists row clears its hold). All low-risk. #5159 and #5161 touch different parts of `commons_canonical_lists.js`; if the second goes dirty, merge `main` in once.

## What shipped (S846)

- #5147: `#commons/lists` saves Subjects and CRs through `commons_save.js` (P0.3).
- #5150: fixed a red `main` (the publish line for `commons_save.js`; floors for 300 more test files in `tests/check_floor.json`).
- #5151: Commons lane catch-up and two memory rows. #5153: salvaged the S842 and S843 checkpoint docs (#5133 and #5135 closed).
- #5152: `commons_assist.js`, the AI Assist grouping rules (P0.4a), and `kb/title_abbreviations.json`, shared with the CR build.
- #5154: the AI Assist lightning round in the lists sidebar (P0.4b), COBIx No blockers on `7eda5770`.
- The #5145 live policy check is posted on #5145. #5148 (the S845 handoff) merged.

## Read first

1. `docs/reference/lanes/commons.md` (the retirement plan P0 lines) and `docs/reference/commons_views_retirement_plan.md`.
2. `docs/reference/lanes/common-subjects-reference.md`, *The misfiled-subject re-mint*.

## Open work, from the lanes' NEXT lines

1. **Commons (P0.4c):** Copy prompt and grouping on the lists tabs that have no save adapter yet. Then the remaining retirement PRs in the plan's order.
2. **Common subjects, the misfiled-subject re-mint:** step 1 is done (the re-key and migration ran at 19:53Z on Dec 19; S844 recorded the live SELECT in `kb/misfile_remint_out/2026-12-19/apply/live_select.json`). Next: (2) the pile-mint guard in `kb/_pile_mint_dryrun.py`; (3) `course_discipline` in `kb/_content_remint_apply.py` files a split member by its local code alone (S846 read it: `res.of(college, subject)` with no title check; the SLPA M1042/M1043 Cerritos case); (4) the split list for Sam. These are re-mint tools: the playbook in `docs/coursecontrolnumber_remint.md` is mandatory.
3. **Memory Phase 1:** the INDEX Start here block is #5158. The `docs/memory/cpl_memory.md` digest is not built. S846 found why it is more than a script: the tracker repo is public, the table holds 4,617 rows (1,499 verified), all marked internal, so a full export is a disclosure decision; the docs lints (`american_spelling`, `house_voice`) would read every row's wording; and a fresh export needs a database-secret workflow, which is high-risk. Pick a scope (for example verified decisions and pitfalls, titles and slugs, with an email and phone scrub) and record it as a decision before building. Rulings parity (299 of 372 rulings lack a row) is not started.
4. **Program requirements harvest:** Monday Dec 21's rotation, as the lane's NEXT names it.
5. **Library:** the hero still sizes from the window when the Ask Sierra sidebar is open.

## Lessons from this run

- Record test floors under Node 20 (the CI version) with `CPLBrain` and `cpl-knowledge-base` moved out of the way; otherwise floors read high and CI fails the ledger (`p-ledger-floors-node20-no-siblings-s846`).
- The context meter can read the pre-compact transcript right after a compact. Measure again with `kb/_context_budget.py` before acting on an emergency.
- A handoff PR needs `python3 kb/_build_docs_index.py` like any doc.

## Checkpoint steps skipped

The Pipeline tab (no re-mint or auditor count moved this run), `kb/README.md` and `README.md` (no structure or surface change), a new kb-note (the lessons went to `docs/commons_lessons.md`), and the `kb/status/*.json` run logs (the harvest and the references' status files were not touched this run; the Commons tab reads an old one as stale, which is true).

## Relay to Sam

- Revoke the GitHub token that sits in a remote URL on his machine (still open from S845).

## Let go

S846 drops its PR subscriptions and its check-in at sign-off, naming them here: #5156 to #5161 and the 01:30Z check-in `trig_017HcDPzo2x7oRmpfv14aAKg`.

## Night run (S847n), 2026-12-20

The 14:12Z firing's section is in [`session_847n_2026-12-20.md`](session_847n_2026-12-20.md) (the end of this file was open in #5186 when it wrote).

**The 06:12Z firing** (the night's first; lock `S847n 2026-12-20T06:12Z`, taken fresh and released at the end). No session was live at 06:13Z: the newest open PR (#5165) last moved at 04:15Z and no run was in flight. Sky 847 had merged #5160, #5163 and #5166 since this handoff, so the firing ran as S847n. Dashboard: `daily-dashboard.yml` dispatched at 06:13Z (run 50589949187), since Dec 20 UTC had no run. That run failed at its push to `main` (a second rebase conflict: this firing's merges landed on `main` while it rebuilt; nothing was pushed). A fresh run was dispatched at 06:52Z (run 50593312536); the next firing reads its result and dispatches once more if Dec 20 UTC still has no good run.

Mode: one session, tail mode. Programs ready to read 3 (floor 25; 30 more wait on a reader change), so no capture and no paid read; no outline host with 400 pages due; Saturday in Pacific, so no rotation. 167 of 229 hunt rows were past their recheck date.

Open PRs, each disposed:
- #5165 (COBIx's 15 rulings of Dec 19; its `fast` job failed on a stale docs index): ported as **#5168** with the index rebuilt, merged; #5165 closed with a pointer.
- #5131 (S842's Canonical Lists look, Sam's approved mock; `test` failed a day on two missing publish lines): ported as **#5169** onto `main` with the publish lines and one test stand-in fixed, merged; #5131 closed with a pointer.
- #4726 (S803n's sibling-page split, a draft since Dec 13): closed with a pointer to `hunt-programs-job4-item4-shared-pages`; the code stays on its branch.

Work, in order:
- **Outlines (step 11).** City College of San Francisco's new-only reread, as the helper printed it: read 50590147000 (8 asked, 8 answered 200, 7 print SLOs, ENGL 1B prints an empty section), load 50590691793 inserted 7 and kept 1,419. Live at 06:28Z: 1,428 SLO rows for the college (1,421 before); 140,750 in the table. **#5167**, merged. Undo: the receipt's delete of ids 154845 to 154851. Then Glendale's full eLumen guest read, which S841n's hunt row named as today's first outline run: run 50590492013 on `claude/s847n-glendale-guest-read`, in flight at 06:50Z; the next firing loads it. Two reads on two hosts in one UTC day: the first asked for 8 pages.
- **Contacts (step 8).** Today is a UTC Sunday and the weekly read had not run since Nov 15. Read 50590981964 (15 colleges), records written from the page windows, apply 50592210285: 4 new (Feather River), 36 seen again, 0 gone. Live at 06:41Z: 305 people at 77 colleges. Antelope Valley and Foothill were held out so nobody was marked gone on an unread page. **#5171**, merged.
- **Credentials (step 10).** Microsoft, Cisco, NVIDIA, Databricks, CompTIA, ISC2 and ISACA read. Five Cisco certifications added (three AppDynamics, Customer Success Manager, Renewals Manager); the other six unchanged; catalog 7,506 to 7,511. No material event. **#5170**, merged.
- **Steps 6, 7 and 9, read live at 06:27Z.** Library: six requested rows, none newer than Dec 16; S841n read each as waiting on its requester's press, and that was not read again. Exhibits rules: the one request is built (#4293). Re-analysis: both requests are done.

Hunt rows:

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-contacts-weekly-read-missed-five-sundays-s847n` (new) | The weekly contacts read missed five Sundays, cause not traced; seven colleges owed a reread | The CPL queue | Dec 27 |
| `hunt-hunt-rows-167-past-their-recheck-date-s847n` (new) | 167 of 229 hunt rows are past their recheck date | Sky (Programs) | Dec 21 |
| `hunt-courses-ccsf-248-no-slo-split` | Tonight's reread result; in #5167 | Sky (Courses) | Dec 27 |
| `hunt-courses-elumen-guest-glendale` | Read 50590492013 in flight; load owed | Sky, as Sam's eLumen delegate | Dec 20, next firing |
| `hunt-programs-job4-item4-shared-pages` | #4726 closed with a pointer; the shared-list record not sized | Sky (Programs) | Dec 27 |
| `hunt-programs-job4-item2-filed-not-live` | Read, not worked: robots hold and COBIx's hold unchanged | The CPL queue | Dec 27 |

For the next firing: load Glendale (pull the branch, standing test, dry run, PR, `.load`); read the dashboard run; merge or fix #5172 (this section) if `test` has not cleared it; work the Dec 20 hunt rows owned by Sky (Programs), oldest first. Monday's rotation is the first firing of Dec 21 Pacific, as the harvest lane's NEXT names it.

Checkpoint, light: no vault note (a night firing writes none; the vault's rule of Dec 19), and `kb/README.md`, the Pipeline tab and the roadmap rows were not touched. Let go: this firing held no PR subscription, no check-in and no artifact watch.

Mode: single (3 programs ready, floor 25; 0 outline hosts at 400 pages; 167 hunt rows past date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 06:12-07:05 UTC. Collected: 0/0 program rows; outline rows 7; contacts 4 new. Substantive PRs merged: 5 (#5168, #5169, #5167, #5170, #5171); this section's #5172 was in CI at the end. Waiting on COBIx: none. Hunt rows added: 2.

**The 07:12Z firing** (lock `S847n 2026-12-20T07:12Z`, taken fresh and released at the end). No session was live at 07:13Z: no PR was open and the runs in flight were `main`'s own. Dashboard: run 50593312536 succeeded and pushed *Daily dashboard update, 2026-12-20* to `main` at 07:24Z, so Dec 20 UTC has its good run and nothing more was dispatched.

Mode: one session, tail mode. Programs ready to read 3 (floor 25; 30 wait on a reader change); no outline run was left to send (the UTC day's read and Glendale's were both used); Saturday in Pacific, so no rotation.

Work, in order:
- **Glendale's outlines are live (step 11).** On `claude/s847n-glendale-guest-read`: read 50590492013 finished at 07:04Z (1,474 listed, 1,473 read, 1 unread; 1,469 rows, 1,462 with SLOs, 1,464 with objectives). Standing test 30 of 30 and the dry run (2,926 rows, 7 courses skipped with reasons, 0 held back), then `.load`. Load 50595551873 inserted 2,926 and kept 0. Live at 07:20Z: 1,459 SLO rows and 1,461 objective rows under Glendale Community College; six rows flagged `tenant_college_differs` under Diablo Valley, East Los Angeles and Pasadena City, kept; 143,676 in the table (140,750 before). **#5174** (add-only load, low-risk): ready, `test` running at the end; the merge workflow takes it on green. It was held as a draft for four minutes so its merge could not collide with the dashboard run's push, as the first dashboard run did. Undo: the receipt's `rollback` line (`kb/receipts/course_outcomes_elumen_glendale_50595551873.json`).
- **The Programs hunt rows due Dec 20, each read.** The anon timeouts row: edge logs from 12:35Z Dec 19 (after #5121's indexes) to 07:20Z show no HTTP 500 on `program_requirement_records` or `coci_college_programs`; the slowest anon read ran 2,517 ms of the 3,000 ms limit; the nightly click-through, which made the failures before the indexes, has not opened the Programs List since, so the row waits one more night. San Jose City 18738: the filed capture names one page for the title (the Level 1 page), so the pin reads right and rule A refuses it on the department that opens the page title; the matcher change is not built. The other five need a change to the reread's keep step or the PDF window, and none was made since Dec 13; no reread and no paid read was sent.
- **Not taken:** the UI pass (`scripts/ui_pass.py --next` names Sierra, last pass Nov 12); the Library, Exhibits rules and re-analysis requests were read at 06:27Z by the firing before and not read again.

Hunt rows:

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-elumen-guest-glendale` (closed) | Loaded, on the live SELECT | Sky, as Sam's eLumen delegate | closed |
| `hunt-courses-glendale-guest-read-leftovers-s847n` (new) | 1 course unread, 5 outlines with no SLO parsed, 428 courses with no state code match | Sky (Courses) | Dec 27 |
| `hunt-programs-anon-reads-of-program-records-time-out-s836n` | No 500 since the indexes; waits on the nightly click-through | Sky (Programs) | Dec 21 |
| `hunt-programs-sjcc-18738-only-refused-s796n` | The matcher change for a title that opens with its department | Sky (Programs) | Dec 27 |
| `hunt-programs-hancock-12129-30363-rereads-held-s803n`, `hunt-programs-berkeley-city-37797-reread-held-s803n` | Keep-better still carries no filed gap or confidence | Sky (Programs) | Dec 27 |
| `hunt-programs-compton-three-lookup-reads-empty-s803n`, `hunt-programs-cerro-coso-30793-42678-read-empty-s803n` | The PDF window still opens off the program's section | Sky (Programs) | Dec 27 |
| `hunt-programs-berkeley-city-19976-holds-cal-getc-page-s803n` | No page read names 19976 | Sky (Programs) | Dec 27 |

For the next firing: confirm #5174 merged (fix its `test` if red); Coalinga's full guest read is the first outline run of Dec 21 UTC; the 156 of 231 hunt rows at or past their recheck date, Sky (Programs) first.

Checkpoint, light: the lint ran (its two findings, a word in `pipeline_reference.md` and the lane `map-users-student-contact` this handoff does not name, predate this firing); the harvest lane and the hunt rows are in #5174; two `cpl_memory` rows (`m-glendale-guest-outlines-loaded-s847n`, `f-programs-list-anon-500s-zero-after-indexes-s847n`); no vault note. Let go: this firing held no PR subscription, no check-in and no artifact watch.

Mode: single (3 programs ready, floor 25; 0 outline hosts at 400 pages; 156 hunt rows past date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 07:12-07:35 UTC. Collected: 0/0 program rows; outline rows 2,926. Substantive PRs merged: 0 (#5174 ready, in CI). Waiting on COBIx: none. Hunt rows added: 1.

**The 08:12Z firing** (lock `S847n 2026-12-20T08:12Z`, taken fresh and released at the end). No session was live at 08:13Z: no PR was open (#5174 and #5175 had merged) and the runs in flight were `main`'s own. Dec 20 UTC already had its good dashboard run, so nothing was dispatched.

Mode: one session, tail mode. Programs ready to read 3 (census of 07:24Z; floor 25; 30 wait on a reader change), so no capture and no paid read; the UTC day's outline runs were both used; Saturday in Pacific, so no rotation. 156 of 231 hunt rows were at or past their recheck date.

Work, in order:
- **The seven oldest Programs hunt rows, each rechecked on one live read** (`program_requirement_records` at 08:15Z against the pins `kb/_item1_round.py` `a_pins` lists on `main`). College of Marin 22 of 29 pinned programs hold a record (the row said none was tried; it now stands for seven); Pasadena City 19 of 24; Allan Hancock 14 of 20; Bakersfield 9 of 9; Cabrillo 6 of 6; Victor Valley 14 of 17; Napa Valley 2 of 7; San Jose City 0 of 13 and Butte 0 of 10, both unchanged since Dec 3. Nine of those records are flagged `places_none_of_list`. No row closed; each carries its count and the control numbers with no record.
- **The UI pass (Sierra, last pass Nov 12).** `npm run a11y` passes on all six Sierra targets (arriving, who, asking; light and dark; nine widths each), no finding. First Light: every hex value in `sierra.css` is a token definition; `sierra.js` draws the Whitney mark's ridge and summit in a raw `#fff` on the navy roundel, left as the mark's own ink. Recorded in `kb/ui_pass_ledger.json`; nothing fixed.
- **Not taken:** the Library, Exhibits rules and re-analysis requests (read at 06:27Z and not read again); the Dec 8 to Dec 16 Programs hunt rows.

Hunt rows:

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-i1read-marin-pins-untried` | 22 of 29 live; seven hold no record (03367, 03399, 03404, 03415, 03416, 07633, 07660) | Sky (Programs) | Dec 27 |
| `hunt-programs-i1read-sanjosecity-no-text` | 0 of 13 live, unchanged | Sky (Programs) | Dec 27 |
| `hunt-programs-i1read-pins-no-text` | 14 pinned programs at four colleges hold no record | Sky (Programs) | Dec 27 |
| `hunt-programs-i1read-cabrillo-06362` | Unchanged; the state lists 46464 as Approved | Sky (Programs) | Dec 27 |
| `hunt-programs-i1read-empty-block-records` | Three records still hold no course block | Sky (Programs) | Dec 27 |
| `hunt-programs-i1read-own-page-places-none` | Four records still flagged | Sky (Programs) | Dec 27 |
| `hunt-programs-i1read-pasadena-butte-nothing-to-send` | Pasadena City 19 of 24 live; Butte 0 of 10 | Sky (Programs) | Dec 27 |

For the next firing: Coalinga's full guest read is the first outline run of Dec 21 UTC; the 149 of 231 hunt rows at or past their recheck date, the Dec 8 Programs rows first; in a local run of the a11y check, `axe-core` installs beside the repo and `NODE_PATH` names it with the preinstalled Playwright (the repo has no lock file, so `npm ci` refuses).

Checkpoint, light: the lint ran; one `cpl_memory` row (`f-item1-pins-live-count-nine-colleges-s847n`); no lane's state moved; no vault note. Let go: this firing held no PR subscription, no check-in and no artifact watch.

Mode: single (3 programs ready, floor 25; 0 outline hosts at 400 pages; 156 hunt rows past date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 08:12-08:40 UTC. Collected: 0/0 program rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0.

**The 09:12Z firing** (lock `S847n 2026-12-20T09:12Z`, taken fresh and released at the end). No session was live at 09:14Z: #5178 was the one open PR, last updated at 08:19Z, and no run was in flight. Dec 20 UTC already had its good dashboard run, so nothing was dispatched.

Mode: one session, tail mode. Programs ready to read 3 (census of 07:24Z; floor 25; 30 wait on a reader change), so no capture and no paid read; the UTC day's outline runs were both used; Sunday in Pacific, so no rotation. 156 of 231 hunt rows were at or past their recheck date at the start, 138 at the end.

Work, in order:
- **`main` was red from 07:37Z, and #5178 was held behind it.** `test` failed on #5174's merge commit (run 50597370720, `lints (4)`): `tests/cor_export_requests_dec9_test.py`, *Pasadena City College: that hunt row exists today*. Glendale's load kept one course each under Diablo Valley, East Los Angeles and Pasadena City, flagged `tenant_college_differs`; `loaded()` in `scripts/next_slo_colleges.py` read the receipt's keys alone, so Pasadena City, which has no outline source, read as loaded with 0 of 1,318 courses and its hunt row moved from `outline_source` to `outline_reread`. Sam's Dec 9 export ruling for Pasadena waits on the `outline_source` key. **#5179** (low-risk, `fixes-main`) leaves out a receipt key its read flags as misfiled, with a guard in `tests/next_slo_colleges_test.py`; on `main`'s receipts one college leaves the loaded set (Pasadena City) and none joins. It merged at 09:43Z, `main`'s `test` passed on it (run 50609129478), and the merge workflow then merged #5178 at 10:07Z.
- **Eleven more Programs hunt rows rechecked** on two live reads of `program_requirement_records` (09:28Z and 09:44Z). One count moved: West Valley 35588 holds a record since Dec 16, so the error-records row stands for three (Los Angeles Pierce 45035, Santa Rosa Junior 37016, Merced 40858). The rest are as they were: five of City College of San Francisco's six held programs hold no record; ten of the 15 programs with a `held_for_person` file hold no record; 0 of the 45 places-none records are live; Lemoore 43533, Golden West 19380 and Antelope Valley 16468 each hold the October row. No row closed.
- **Read and unchanged since 06:27Z:** the Library's requests (each draft waits on its requester's press; IACA carries no note and no draft), the one Exhibits rule request (built, #4293) and the to-dos marked done (none since Dec 19).
- **Not taken:** the Mission and Madera 2026-27 catalog links (this session's network settings refuse both hosts; the note is on `hunt-programs-c`), and the Dec 2 Programs rows that need a build (a, a2, b, d, g, h and the item 1 round's five).

Hunt rows:

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-f` | Five of six City College of San Francisco programs hold no record | Sky (Programs) | Dec 27 |
| `hunt-programs-e` | Ten of 15 held-for-person programs hold no record | Sky (Programs) | Dec 27 |
| `hunt-programs-c` | Mission and Madera captures unchanged; the hosts are not reachable from a session | Sky (Programs) | Dec 27 |
| `hunt-programs-i1read-hancock-viticulture`, `hunt-programs-i1read-price-refusals-s773n` | Four programs hold no record | Sky (Programs) | Dec 27 |
| `hunt-programs-i1read-orangecoast-older-records` | Six records as loaded Dec 4 | Sky (Programs) | Dec 27 |
| `hunt-programs-filed-not-live-places-none` | 0 of 45 live | Sky (Programs) | Dec 27 |
| `hunt-programs-filed-not-live-error-records` | Three of four left; West Valley 35588 is live | Sky (Programs) | Dec 27 |
| `hunt-programs-lemoore-43533-reads-networking-page-s808n`, `hunt-programs-goldenwest-19380-live-run-differs`, `hunt-programs-av-16468-filed-from-certificate-page` | Each live row is the October one | Sky (Programs) | Dec 27 |

For the next firing: a load that prints `tenant_college_differs` rows under a college with no rows of its own is worth one look at `python3 scripts/next_slo_colleges.py --all` before its PR merges; Coalinga's full guest read is the first outline run of Dec 21 UTC; the 138 of 231 hunt rows at or past their recheck date, the Dec 2 Programs rows that need a build first.

Checkpoint, light: the lint ran (its one `house_voice` finding, a word in `pipeline_reference.md`, predates this firing); one `cpl_memory` row (`p-receipt-misfiled-rows-name-a-college-as-loaded-s847n`); no lane's state moved; no vault note. Let go: this firing held no PR subscription, no check-in and no artifact watch.

Mode: single (3 programs ready, floor 25; 0 outline hosts at 400 pages; 156 hunt rows past date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 09:12-10:15 UTC. Collected: 0/0 program rows; outline rows 0. Substantive PRs merged: 1 (#5179). Waiting on COBIx: none. Hunt rows added: 0.

**The 11:12Z firing** (lock `S847n 2026-12-20T11:12Z`, taken fresh and released at the end). No session was live at 11:13Z: no PR was open and the one run in flight was `main`'s own (Dependency map). Dec 20 UTC already had its good dashboard run, so nothing was dispatched. This handoff carries no section for a 10:12Z firing, and `main` holds no commit from one.

Mode: one session, tail mode. Programs ready to read 3 (census of 07:24Z; floor 25; 30 wait on a reader change), so no capture and no paid read; the UTC day's outline runs were both used; Sunday in Pacific, so no rotation. 138 of 231 hunt rows were at or past their recheck date at the start, 115 of 225 at the end.

Work, in order:
- **The 22 Exhibits no-signal hunt rows, rechecked on one live read** (`kb_curation` at 11:15Z, each row's credential titles against the saved `subj_override`, matched on the title with its spaces collapsed). 103 of the 123 titles hold a saved subject. The Dec 9 recheck kept every row because it read the titles as spelled, and titles such as *Apprenticeship  Chassis Lab* carry two spaces. The subjects came from the Exhibits production cohorts of Dec 5 to 7 (`exhibit-common-subjects-s776@bot` and two more); no person has validated one, and each close says so. **Five rows closed** (38 titles): the Las Positas apprenticeship group (27), Autodesk (3), Colton-Redlands-Yucaipa ROP (3), Lake Elsinore Unified (3) and Moreno Valley (2). **Seventeen stay**, standing for 20 titles, each named on its row: among them *Fire Hydraulics* (Merced), *Engineering Graphics* (Los Angeles Mission) and three Santa Ana drafting titles.
- **The Sequoias flag row closed.** `hunt-courses-load-drops-read-load-flag` waited on a live SELECT since Dec 10: at 11:14Z all 25 College of the Sequoias objective rows the migration names carry `objectives_only_slo_link` (the table holds 25 rows with the flag, the same 25; 143,676 rows in all), and the loader fix is #4490.
- **A Library fix, #5181** (high-risk by path, ready): the contents list's `slug()` could start a heading's id with a digit (*1. Welcome* gave `1-welcome`), and the publisher refuses a link to such an id, so a long new piece with a numbered heading would be refused at approval. The id now opens with a letter (`h-1-welcome`), with a test that numbers every main heading. No piece has met the case, so no published page changes. After its merge, one dispatch of `cpl-chat-deploy.yml` with function `library-revise-draft` deploys it, and `hunt-library-contents-id-starting-with-digit-refused-s841n` closes on that run.
- **Not taken:** the curriQunet wrapped-outcome-lines reader change (`hunt-courses-curriqunet-wrapped-outcome-lines`: the join rule needs the filed pages of San Jose City BUS 138 and Santa Barbara City FIN 101 in hand, and none was pulled); the Dec 2 Programs rows that need a build; the Library, Exhibits rules and re-analysis requests (read at 09:12Z and not read again).

Hunt rows:

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-exhibits-nosig-issuer-missing-las-positas`, `-issuer-autodesk`, `-issuer-colton-redlands-yucaipa-rop`, `-issuer-lake-elsinore-unified-school-district`, `-ccc-moreno-valley-college` (closed) | Every title holds a saved subject | Exhibits | closed |
| The other 17 `hunt-exhibits-nosig-*` rows | 20 titles hold no saved subject, named on each row | Exhibits | Dec 27 |
| `hunt-courses-load-drops-read-load-flag` (closed) | The loader fix and the 25 flagged rows are live | Sky | closed |
| `hunt-library-contents-id-starting-with-digit-refused-s841n` | The fix is #5181, waiting on COBIx; then one deploy | Sky (Library) | Dec 22 |

For the next firing: merge follows COBIx's read of #5181, then dispatch the `library-revise-draft` deploy and close the row; Coalinga's full guest read is the first outline run of Dec 21 UTC; Monday's rotation is the first firing of Dec 21 Pacific; the 115 of 225 hunt rows at or past their recheck date, the Courses rows owned by Sky next (the wrapped-lines reader change first).

Checkpoint, light: the lint ran; one `cpl_memory` row (`p-credential-title-read-needs-spaces-collapsed-s847n`); no lane's state moved; no vault note. Let go: this firing held no PR subscription, no check-in and no artifact watch.

Mode: single (3 programs ready, floor 25; 0 outline hosts at 400 pages; 138 hunt rows past date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 11:12-11:35 UTC. Collected: 0/0 program rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #5181 @ d1f6c3b6. Hunt rows added: 0.

**The 12:12Z firing** (lock `S847n 2026-12-20T12:12Z`, taken fresh and released at the end). No session was live at 12:13Z: no PR was open (#5181 and #5182 had merged at 11:39Z) and the runs in flight were `main`'s own. Dec 20 UTC already had its good dashboard run, so nothing was dispatched. `main`'s `test` was green on `c7105665`.

Mode: one session, tail mode. Programs ready to read 3 (census of 07:24Z; floor 25; 30 wait on a reader change), so no capture and no paid read; the UTC day's outline runs were both used; Sunday in Pacific, so no rotation. 115 of 225 hunt rows were at or past their recheck date at the start, 114 at the end.

Work, in order:
- **The wrapped-lines reader change, #5184** (high-risk by path, ready; the row the 11:12Z firing named first). San Jose City's report 352 and Santa Barbara City's report 316 print an outcome as the college typed it, line breaks included, and the text parse filed each line as an outcome. `host_wrapped_lines` in `kb/_course_outcomes_read.py` joins a lowercase line to the line before it on those two hosts when that line ends with no closing mark and ends on a comma or a joining word or runs 60 characters or more. On the two filed reads it joins 54 lines on 31 San Jose City courses and 45 on 28 Santa Barbara City courses, each join read by eye: BUS 138 goes from 20 lines to 12 outcomes, FIN 101 from 9 to 6, CHST 101 from 5 to 3. The filed reads' lines were enough to build it; no page was pulled (this session's network settings refuse `sjcc.curriqunet.com`, and the page read prints the same lines the read filed).
- **Why two hosts and outcomes only.** Measured on every filed read first: the plain lowercase test would join 138 Chabot lists and 68 Reedley lists, which those colleges write in lowercase, so the step is keyed to the two hosts. On objectives the same test joins lowercase sub-items to the item above them (POLS C1000, THEAT 003), so objectives stay as printed. MACH 160's and PHOT 109's sub-lists stay as printed, as Victor Valley's one-line lists do; a short break with no joining word (MAT 145) is a miss that stays as it is today.
- **The 59 live rows, read and not changed.** At 12:27Z `course_outcomes` holds the 31 San Jose City SLO rows (read 48526216401, ids 128144 to 128537) and the 28 Santa Barbara City SLO rows (read 48525689418, ids 128780 to 131301), none flagged, each holding its filed lines. The guarded update that replaces them follows #5184's merge, since a change COBIx asks of the rule changes the after-values.
- **The Library deploy is COBIx's or Sam's.** #5181 merged; `cpl-chat-deploy.yml` asks its caller to type DEPLOY and the Sierra lane leaves that dispatch to Sam or COBIx, as the 11:12Z firing's 11:39Z comment on #3358 corrected. At 12:15Z the workflow's newest run is 50319356294 of Dec 18. This firing sent no deploy; the row's note now says who sends it.
- **The collection-path registry is behind 30 records, where its hunt row named four.** A live read at 12:28Z against `kb/reference/college_collection_paths.json`: the registry gives no method (none, unknown or sign-in) on the course SLOs record of 16 colleges that hold live SLO rows (San Jose City's 603, Glendale's 1,459 and Victor Valley's 806 among them) and on the course objectives record of 14 that hold live objective rows. The file is a hand draft of Dec 9 and each load since leaves it behind. The row now carries the list and the proposed fix at the source, a build step that reads each outline record from its newest load receipt; nothing was rewritten by hand.
- **Not taken:** the Dec 2 Programs rows that need a build; the Library, Exhibits rules and re-analysis requests (read at 09:12Z and not read again).

Hunt rows:

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-collection-paths-butte-sequoias-rows` | 30 registry records behind a live load, each college named on the row; a build step from the receipts is proposed | Sky (Courses) | Dec 27 |
| `hunt-courses-curriqunet-wrapped-outcome-lines` | The reader half is #5184, waiting on COBIx; then one guarded update of 59 live rows | Sky (Courses) | Dec 22 |
| `hunt-library-contents-id-starting-with-digit-refused-s841n` | #5181 merged; the `library-revise-draft` deploy is COBIx's or Sam's to dispatch | Sky (Library) | Dec 22 |

For the next firing: merge follows COBIx's read of #5184; then build the guarded update for the 59 rows (a migration with each row's filed fingerprint as its guard and the before-values on its receipt), on its own branch. In a local run, `tests/commons_data_status_build_test.py` fails its check 14 on an untouched `main` too (the committed `commons_data.json` reads stale against the tree); CI is green on it, so it is not a finding. `python3 kb/_collect_hunts.py` rewrites `kb/status/collect_hunts.json`: restore it before a commit. Coalinga's full guest read is the first outline run of Dec 21 UTC; Monday's rotation is the first firing of Dec 21 Pacific.

Checkpoint, light: the lint ran; two `cpl_memory` rows (`f-wrapped-outcome-lines-join-two-hosts-s847n`, `f-collection-paths-registry-30-records-behind-s847n`); no lane's state moved; no vault note. Let go: this firing held no PR subscription, no check-in and no artifact watch.

Mode: single (3 programs ready, floor 25; 0 outline hosts at 400 pages; 115 hunt rows past date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 12:12-12:50 UTC. Collected: 0/0 program rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #5184 @ 50053b75. Hunt rows added: 0.

**The 13:12Z firing** (lock `S847n 2026-12-20T13:12Z`, taken fresh and released at the end). No session was live at 13:13Z: no PR was open (#5184 merged at 12:45Z on its green `test`, low-risk by path, and #5185 at 13:01Z) and the runs in flight were `main`'s own. Dec 20 UTC already had its good dashboard run, so nothing was dispatched.

Mode: one session, tail mode. Programs ready to read 3 (census of 07:24Z; floor 25; 30 wait on a reader change), so no capture and no paid read; the UTC day's outline runs were both used; Sunday in Pacific, so no rotation.

Work, in order:
- **The guarded update of the 59 live rows, in this firing's PR** (high-risk: a migration and `.apply`). `kb/migrations/2026-12-20_s847n_wrapped_outcome_lines_join.sql` sets `outcomes` and `fingerprint` on 31 San Jose City SLO rows (54 lines joined) and 28 Santa Barbara City SLO rows (45), 385 filed lines to 286 outcomes, each value the one `host_wrapped_lines` files from the two filed reads. Every word stays. The guard finds each row by read, college, course code and kind and takes it only while it holds its filed fingerprint (the stored one and md5 of the stored outcomes), no flag and no map; 59 of 59 or nothing is written. The before values are in `kb/course_outcomes/wrapped_lines_join_plan_s847n.json` and the rollback file beside the migration; the runner's backup table holds the rows whole.
- **Checked two ways before the PR.** A live read at 13:16Z: the 59 rows hold the plan's before fingerprints in order (one digest of the 59, the same on both sides), 385 lines, none flagged. A local Postgres fixture: the file updated 59, a second run was refused, the rollback restored every row to the byte, and one changed row refused the whole file. `tests/curriqunet_wrapped_outcome_lines_test.py` now pins the plan to the reader's join of the filed reads and both SQL files to the plan.
- **`.apply` rides in the same PR**, as #5152's did, so COBIx reads the file and its apply once and `supabase-migrate.yml` applies it from `main` after the merge. The apply run's id and the live SELECT go on the hunt row; until then the row stays open.
- **#5184 was low-risk by path.** The 12:12Z firing called it high-risk and posted a Ready line; `kb/_course_outcomes_read.py` and tests are on no high-risk path, and the merge workflow merged it on green `test` 19 seconds later. COBIx reads the rule after the merge, and reads it again here, since this PR writes the rule's output to live rows.
- **Not taken:** the Dec 2 Programs rows that need a build; the collection-path registry's build step; the Library, Exhibits rules and re-analysis requests (read at 09:12Z and not read again).

Hunt rows:

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-curriqunet-wrapped-outcome-lines` | The reader change merged (#5184); the guarded update of 59 live rows is this firing's PR, waiting on COBIx; then the apply run and one live SELECT close it | Sky (Courses) | Dec 22 |
| `hunt-library-contents-id-starting-with-digit-refused-s841n` | Unchanged: the `library-revise-draft` deploy is COBIx's or Sam's to dispatch | Sky (Library) | Dec 22 |

For the next firing: when this firing's PR has merged, read the newest `supabase-migrate.yml` run (expect `updated: 59`), run the read-back in the migration's last lines with the backup table the receipt names, put the run id and the count on `hunt-courses-curriqunet-wrapped-outcome-lines` and close it. If the guard refused, a row changed since 13:16Z: read which, and leave it as it is. Coalinga's full guest read is the first outline run of Dec 21 UTC; Monday's rotation is the first firing of Dec 21 Pacific.

Checkpoint, light: the lint ran (its one `house_voice` finding predates this firing); one `cpl_memory` row (`m-wrapped-outcome-lines-guarded-update-built-s847n`); no lane's state moved; no vault note. Let go: this firing held no PR subscription, no check-in and no artifact watch.

Mode: single (3 programs ready, floor 25; 0 outline hosts at 400 pages; 114 hunt rows past date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 13:12-13:45 UTC. Collected: 0/0 program rows; outline rows 0 (59 live rows wait on the apply). Substantive PRs merged: 0. Waiting on COBIx: this firing's PR, named on issue #3358. Hunt rows added: 0.
