---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-27
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_881_handoff.md
---

# Session 880 handoff (from Sky 879, 2026-12-26 UTC)

Spend: not available; 2026-12-25T16:01Z to 2026-12-27T01:45Z.

You are Sky 880. Sky 879 closed here, at Sam's word. College Collections is the one Commons view, live at `#commons`, and the old views behind it are retiring one at a time. **Your first work is Sam's newest ask: another run at the missing pieces** ([plan](plans/missing_pieces_run_plan.md)). This checkpoint is light. Skipped: `README.md`, `kb/README.md`, the Pipeline tab (no re-mint, no tab change) and a new KB note. The running notes, the scripts worth keeping and the pull request texts are on the branch `claude/s880-notes` (folder `s879_kept/`).

**Read in order:** this file · the shared memory page (`CPLBrain/wiki/concepts/shared-memory.md`) · [`lanes/commons.md`](reference/lanes/commons.md) · [`college_collections_lessons`](college_collections_lessons.md) · the last 3 days of [`sam_rulings`](reference/sam_rulings.md) · COBIx's newest comments on your open pull requests and on [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358).

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh <state dir>`. Clone with `--filter=blob:none`, never whole.
2. The COBIx merge workflow merges; sessions do not. A high-risk or `cobix-review` pull request takes *Ready for COBIx review on <head SHA>* once `test` passes. Merge `main` in only on a real conflict, once. Never push to a cleared one, never commit `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
3. Every College Collections pull request carries `cobix-review` and names *CC step N of the PR order*; `tests/cc_link_map.test.js` stays green.
4. Sam's work order (2026-11-20): collection first, data waves before fixes; collection fixes rank by the common courses they unblock.
5. **Merge order now:** [#5565](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5565) (a pull request's run compares check counts) is cleared by COBIx and merges by itself once its tests pass. Nothing else of Sky 879's is open but this checkpoint. Merged on December 27: [#5557](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5557) and [#5558](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5558) (the deck and its counted figures), [#5562](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5562) (a course folds into any C-ID on file), [#5563](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5563) (every list downloads; *Combinations waiting*) and [#5566](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5566) (exhibit names checked on evidence).

## Sam's words
- **The newest direction (about 5:20 PM PT, December 26):** *"What else we have on our punch list for now? I would like to make another run at the missing pieces of our college collections next. Maybe there are untried options to get the remaining catalog data and cors data needed as well as new procedures to write all the synthetic disrupters still needed."* (*Synthetic disrupters* are the synthesized descriptions, by voice.)
- **The close:** *"Probs good to start a new session unless you still feel fresh:)"* Then: *"What an epic run you've had--Cobix is thoroughly impressed and I am blown away with this work:) My sincere appreciation to the Anthropic team!!!"*
- Opening the session: *"let's keep rolling with our queue. Max effort, College Collections first, plan before building."*
- **Mending comes first:** *"if the security and privacy vulnerabilities can be mended now or soon, perhaps that's the way to go."* A weakness goes to him in private, never into this repository, a pull request or shared notes (*"good call on the security vulnerabilities out of public eye!"*).
- **The student rows stay:** *"I don't want to lose any student data so advise"*, *"Keep rows, add counts"*, *"should be already keeping daily counts."* Nothing is deleted. The daily counts already exist, statewide since April 14 and by college since December 6.
- **The re-mint of the 130 waits for his go.** *"if some of these 88 moves involve that type of logic, we need to look at them before you make the change."* Then: *"No, you got it all right."*
- **His style for page text:** direct, descriptive statements that never open on How, What or Where. The limelight goes to the work of others.
- **The deck:** *"you did it! the cerritos slide captures it. Amazing!!! package it and let's gooooo!!!"* The revised deck went live at 5:26 PM PT on December 26 at [`#commons/lists/slides`](https://cpl-initiative.github.io/cpl-project-tracker/#commons/lists/slides); he has the link, the PDF and the PowerPoint.
- **The names on the Exhibits list:** *"keep looking. And hopefully that number will shrink, shrink, shrink down to very small."*
- **Credit Recs:** *"too narrowly associate with ACE. Every exhibit has one or more credit recommendations (CRs)."*
- All of today's rulings, word for word: the December 26 rows of [`sam_rulings`](reference/sam_rulings.md).

## What changed since the last checkpoint (#5552)
- **The nightly database check is live** ([#5551](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5551)): eight counts, all 0 when well, each reviewed exception with its reason. Its first run was green.
- **One SLOs card and one PLOs card, each with two tabs** ([#5554](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5554)), and the Credit Recs card reads its share, *97% curated, local and statewide* ([#5553](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5553), [#5559](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5559)).
- **The Exhibits tab gave up its Queue and Progress pages** ([#5560](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5560), CC step 12).
- **The Courses rulings of December 26 are built as one add-only file** ([#5555](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5555), 2,920 rows). **Nothing is applied.**
- **`main` was red from 4 PM to 5:04 PM PT on December 26, by a miss of mine.** #5560 took out a check and kept its recorded count. A pull request's fast run never compared the counts, so it passed there. [#5564](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5564) mended the count; [#5565](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5565) closes the gap.

## Next, in order
1. **The missing pieces run.** The [plan](plans/missing_pieces_run_plan.md) holds the live counts, the leads and the order. In short: 1,832 active programs have no catalog record, 4,965 have no program outcomes, 32,049 program courses have no student learning outcomes (26 colleges hold none), and 14,871 common courses show one college's own description. Thirteen of the 26 colleges (5,907 courses) have a lead a session can work now; the Ventura district's public outline search comes first. The other thirteen need a person or a partner. Read `kb/reference/college_collection_paths.json` before any hunt: the hunt list alone misled Sky 879.
2. **The deck, last looks.** Slide 5 shows its courses, SLO and PLO pairs after the export run 52038088861 lands and the site publishes; read that run's live-counts log for a time-out. Two figures to square: the slide says requirements are collected for 18,693 programs, while 18,450 *active* programs have a record; and American River College stands in the pilot on the closing slide and as next on the partners slide. The Library record follows once Sam has put the files in SharePoint.
3. **The Courses rulings wait for Sam's typed yes** ([#5555](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5555), 2,920 rows, nothing applied). After it: a fresh read of the keys, a one-line `.apply` pull request, the read-back on the receipt, then `kb/fold_rulings.py` and `kb/_build_cid_pattern_folds.py --refresh`. The 83 retires are a re-mint and stay on hold. Five folds are his to press in the fold round, now live: Palomar WTE 272 and San Bernardino Valley WST 62 into WWTR 140 X, Santa Rosa EMC 162 into EMS 101 X, Copper Mountain CS 086A into COMP 132, Reedley MUS 21 into MUS 171.
4. **Find and replace** is built on `claude/cc-find-and-replace`; 85 test files ran, none red. `git rebase --onto origin/main 3908266d claude/cc-find-and-replace`, squash, and open it with `s879_kept/pr_swap.md` and the `cobix-review` label. After it is live the old Exhibits list goes: bare `#exhibits` opens Rules, `#exhibits/list` lands on the College Collections list.
5. **The exhibit names.** [#5566](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5566) takes the list from 461 to 235 at the next nightly. A second check on `claude/exhibit-names-second-check` passes 29 more (206 left): `git rebase --onto origin/main ade8571b claude/exhibit-names-second-check`, then its planted mistakes and COBIx's options A to C on #5566. **One question for Sam:** 47 training modules are known only by a number, and each has a real name in the course American River College gives for it (*Elevator Constructor Apprenticeship: RC100* is *Elevator Trade Skills*; *Iron Workers Apprenticeship: H15* is *Rigging*). Rename all 47 that way? *(Industry Certification)* at the end of a name is his own December 15 split, never a leftover.
6. **A small database change for the public forms** (`claude/form-day-limits`, proof 19 of 19) can open now: point `kb/migrations/.apply` at its file; text in `s879_kept/pr_limits.md`.
7. **Six exhibit titles he accepted lose *(Industry Certification)*** after his yes: INSERT only, with a receipt.
8. **The truly unique lists of SLOs and PLOs:** a plan on [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358) first (274,352 SLO statements in 223,665 wordings; 62,470 PLO statements in 43,242).
9. **The re-mint of the 130,** after Sam's go, under the [playbook](coursecontrolnumber_remint.md). First add CNMH, DSPN and Uncrewed Aircraft System Technology to `kb/reference/mq_disciplines.json`; Cerritos's ironworker courses belong in it.
10. **A small workflow change:** run `python3 kb/_build_cid_pattern_folds.py --refresh` in `commons-data-main.yml` ahead of `kb/_mid_readiness.py`; check (5) of `tests/cid_pattern_folds_test.py` comes first.
11. **Lanes that wait while College Collections leads:** `common-cr-reference` and `org-phrase-scope-auth` (each NEXT is in its lane), `common-subjects-reference` (MUSC's second apply; the WEXP list, #4416), `program-requirements-harvest` (the night runs take the outline queue; the missing pieces run joins it), `cer-procedures` and `sierra-false-absences` (one deploy, asked of COBIx). **The memory sweep:** 22 lane files lack *This is the one note for this workstream*.

## Asked of Sam, no rush
- Two questions about accounts are in the private vault (`04-projects/cpl-initiative/20261226_Account_Questions.md`), never here.
- Where his own work on the North Orange district's outlines stands (Fullerton, Cypress, North Orange Continuing Education: 2,788 courses).
- Was the CEO email in the letters tab sent, and when? A live sign-in test: ask for a code, type a wrong one, see that the box stays.
- **Both Phase 1 dates rest on a busy stretch.** In the last 7 days COBI collected about 2 programs a day and January 17 needs 48; it curated about 15 items a day and January 7 needs 630. Both dates move later as mid-December's days leave the 14-day window. COBIx agreed the rule stays.

## Queued, not started
- **A database guard on Undo** (COBIx's option on #5482), with Sam's Governance ok.
- **1,345 courses held on codes with no title** wait on a rule for each kind of title (practicum, seminar, fieldwork). Count them by kind first (`kb/_held_subject_codes.py`), then make one short ask.
- **31 of the 3,414 courses waiting for a confirm have no local course left** (all tagged `no_member_courses`). Retiring them is the `foldretire` job.
- An outline or a term report handed over stays on the Priority List until its data file changes.

## What worked
- **Read the registry of routes before a plan.** Sky 879 wrote a first list of leads from the hunt rows; the path registry corrected half of it in one read.
- **A count from a list cut at 40 rows is not a statewide count.** It said eight colleges with no outcomes; there are 26.
- **Look at `main`'s own run after each merge.** A pull request can be green and turn `main` red.
- **Ask where an odd name came from before calling it a leftover.** The receipt of an earlier batch said the suffix was deliberate, and saved Sam a needless question.
- **A rule tested on the cases that shaped it proves little.** 582 names read by hand gave six more guards.
- **A trial copy of the database before the pull request.** A throwaway Postgres with one planted fault for each count found that a check would have cried wolf on its first night.
- **A share read from a built file needs two steps:** first the line, then, once `main` has built it, the card that shows it.

Friction issues: [#5484](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5484), filed earlier in this session; none new.

## Night run (S880n), 2026-12-27

**The 06:12Z firing.** Sky 879 closed at 01:45Z and no session was live (the newest open pull request, COBIx's [#5570](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5570), last moved at 02:35Z), so this firing ran as S880n and leaves the number 880 for the session Sam opens. Lock `S880n 2026-12-27T06:12Z`, taken and released.

- **Mode: one session, no workers.** Ready to read: 3 programs (floor 25; 30 more wait on a reader change), so no paid read; Saturday Pacific, so no rotation capture; the outline queue's largest new-only reread asks for 76 courses, far under 400 pages on one host. The missing pieces run stays Sky 880's first work; this firing kept to the outline queue and the daily steps.
- **The dashboard run** for December 27 UTC is dispatched: 52067425845.
- **`main` read red to the merge workflow from 02:18Z to about 06:17Z, and no code was wrong.** In run 52040584451 on head `48792218`, `pages_size` hung in its checkout and its 15-minute limit canceled it, so `test` failed while every suite and lint passed. The merge workflow held #5570 with *main's JS tests are red*. One rerun of the failed jobs passed (attempt 2). Memory: `f-hung-checkout-cancels-pages-size-main-reads-red-s880n`.
- **Course outlines (step 11), both runs started, neither waited on.** The full read: Crafton Hills College, a new-only reread of 76 courses from index 44477383894, draft [#5571](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5571) (`claude/slo-crafton_hills-s880n`, read run 52067593461). The preparation run: Clovis Community College, a fresh index of `clovis.curriqunet.com`, draft [#5572](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5572) (`claude/slo-clovis_community-s880n`, index run 52067596634). **Next firing:** pull each branch, run `python3 scripts/next_slo_colleges.py --all`, then the standing test and the `.load` for Crafton Hills. No other outline run today (UTC).
- **Credential watch (step 10), December 27:** no change at seven issuers (Cisco, NVIDIA, Meta, Databricks, CompTIA, ISC2, ISACA), 0 added and 0 changed; the read dates moved, in [#5573](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5573), which carries this section. Steps 3 and 4 (unverified rows, skills) were not run. December 26 has no report.
- **Steps 6, 7 and 9, read live at 06:18Z:** six Library briefs are requested and wait for each person's *Make the draft*; no rule sent from the Exhibits tab is open; no re-analysis request is open. Step 8 was not run.
- **Open pull requests:** #5570 (COBIx's 13 rulings rows, docs only, green) is the merge workflow's to merge now that `main` reads green; this firing merged nothing by hand.
- **Let go:** this firing held no pull request subscription, check-in or artifact watch.

Mode: single (3 programs ready, 76 outline pages due, 0 open requests). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: model cost not measured + $0 paid reads; 06:12-06:19 UTC. Collected: 0/0 rows; outline rows 0 (the read is in flight). Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0.

**The 08:12Z firing.** No session was live (the newest open pull request last moved at 07:06Z), so it ran as S880n. Lock `S880n 2026-12-27T08:12Z`, taken and released. The dashboard run for the day already stood (52067425845).

- **Mode: one session, no workers.** Ready to read: 3 programs (floor 25; 30 wait on a reader change), so no paid read and no capture; the outline queue had one read to load.
- **#5573 (the credential watch and this section) had failed its lint on one British spelling in the section above;** the word is mended and the pull request merged on a passing test.
- **Crafton Hills College's new-only reread is live** ([#5571](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5571), merged). Read 52067593461 asked for 76 outlines and all answered HTTP 200; 66 print SLOs (326 outcomes). The standing test passed 30 of 30 before the load. Load 52080307239 inserted 133 rows (66 SLO, 67 objective), kept 1,123 and skipped 19, each named on the receipt `kb/receipts/course_outcomes_craftonhills_52080307239.json`, whose rollback line is the undo. Live at about 08:30Z: 66 SLO and 67 objective rows under that read. Memory: `m-crafton-hills-new-only-reread-loaded-s880n`.
- **Clovis Community College's fresh index adds none:** run 52067596634 holds an outline for 428 of its record courses, as before. Its two files merged inside #5571, and #5572 is closed with a pointer, because its head was the runner's commit and no test ran on it.
- **A run started by mistake and canceled.** Carrying Clovis's trigger file onto the Crafton Hills branch started a second Clovis index run (52081234796). It was canceled while still queued, read no page and committed nothing. Next time an index's files move to another branch, leave `kb/course_outline_index/.run` behind until the merge.
- **Steps 6 to 10** were read or run by the 06:12Z firing two hours earlier and were not run again.
- **No vault note:** a night firing writes none (the vault's rule of 2026-12-19); this section is the record.
- **Let go:** this firing held no pull request subscription, check-in or artifact watch.

| Hunt row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-crafton-hills-ten-outlines-no-slo-parsed-s880n` | Ten of the 76 outlines (BIOL 130, FIRET 049, OCEAN 100 and seven more) answered 200 with objectives and no SLO parsed; the pages' text is not filed and the session cannot reach the host | The CPL queue (nightly) | 2026-12-28 |

Mode: single (3 programs ready, 76 outline pages loaded, 0 open requests). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: model cost not measured + $0 paid reads; 08:12-08:45 UTC. Collected: 133/0 rows; outline rows 133. Substantive PRs merged: 2 (#5571, #5573). Waiting on COBIx: none. Hunt rows added: 1.

**The 09:12Z firing.** No pull request was open and no run was in flight (the 08:12Z firing's last merge was at 08:51Z), so it ran as S880n. Lock `S880n 2026-12-27T09:12Z`, taken and released. The dashboard run for the day already stood (52067425845).

- **Mode: one session, no workers.** Ready to read: 3 programs (census of 08:26Z; floor 25; 30 wait on a reader change), so no paid read and no capture; the day's outline read and preparation run were both used by the earlier firings; 152 of 220 hunt rows were past their date at the start. Work order 5 took the firing: step 8 and the hunt rows.
- **The weekly contacts read (step 8) ran, on the Sunday's third firing.** Reads 52086775188 (the 15 colleges read longest ago), 52086789311 (the six owed from Nov 15 and Dec 20) and 52089303357 (Foothill again); applies 52089578725, 52089699271 and 52089817675, one at a time. 12 colleges loaded: 2 new, 46 seen again, 3 gone. Live at 09:44Z: 307 people at 77 colleges, 304 not gone. Each receipt (`kb/receipts/college_contacts_harvest_<read run>.json`) holds the before rows, and its rollback line is the undo.
  - **Two leadership changes, each on one read.** Contra Costa CCD's Chancellor's Office page names Dr. Micaela Ochoa Interim Chancellor; she is filed as district CEO under Los Medanos, and Mojdeh Mehdizadeh and Dr. Ochoa's vice chancellor row are marked gone there. Laney prints no Vice President of Instruction: Inger Stark is marked gone, and *Executive Vice President, Office of Instruction* (Lisa Cook) is outside Sam's title variants, so the position stands unfilled and the title is listed for him. Laney's Dean of Career Education, Alejandria Tomas, is filed as the CTE dean, on the session's reading of the title.
  - **Antelope Valley and Foothill, held out on Dec 20, are loaded:** all five held people found at each. Foothill needed two seeds in `kb/contacts_harvest_seeds.json` (the district chancellor's contact page, then the college's leadership page, which the first seed pushed out of the 12 pages read).
  - **Nothing to file at nine of the 21 colleges read:** De Anza (403), Butte (unreachable), Los Angeles Trade-Tech (403; one of the thirteen left to MAP's contacts), College of the Sequoias, Cuyamaca, Calbright and Lemoore (a homepage with no leadership link followed), Lassen and Cosumnes River (pages answered, no name beside a title on the list).
- **Hunt rows: 18 worked, 3 added.** The 17 no-signal exhibit rows were rechecked on one live `kb_curation` read (database time 09:15Z): each row's count of titles with a saved subject is the same as on Dec 20 (65 of 85 titles in all), so each moves to Jan 3 with that outcome. The weekly-read row of Dec 20 is closed. 134 of 222 rows remain past their date, not rechecked: outcome not recorded.
- **The repository's Supabase guard refused one read** because the statement used a text function whose name contains *replace*; the same read ran without that function. Nothing was written by either.
- **Steps 6, 7, 9 and 10** stood as the 06:12Z firing read them; the six requested Library briefs still wait for each person's *Make the draft*. Three rows answer step 6's revise query and were not worked (hunt row below).
- **No vault note:** a night firing writes none. Memory: `m-contacts-weekly-read-dec27-two-leader-changes-s880n`.
- **Let go:** this firing held no pull request subscription, check-in or artifact watch.

| Hunt row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-contacts-leader-changes-laney-4cd-s880n` | The interim chancellor at Contra Costa CCD and Laney's missing Vice President of Instruction rest on one read each; Contra Costa and Diablo Valley were not read and may still hold the earlier chancellor; Lassen's new president is not named. Read `Los Medanos;Contra Costa;Diablo Valley;Laney;Lassen` nightly until two reads agree | The CPL queue (nightly) | 2026-12-28 |
| `hunt-contacts-six-colleges-no-excerpts-s880n` | De Anza, Butte, Sequoias, Cuyamaca, Calbright and Lemoore gave the read nothing; each needs a seed (the Foothill-De Anza Executive Leadership Team page names De Anza's interim president) | The CPL queue (nightly) | 2027-01-03 |
| `hunt-library-revise-notes-not-worked-s880n` | Three Library rows carry a revise note or request (ELL Healthcare Pathways, Dec 12; the coordinator and noncredit lead page, Nov 12; IACA, Oct 26); whether each was carried out is not recorded | The CPL queue (nightly) | 2026-12-28 |

Mode: single (3 programs ready, 0 outline pages due, 152 hunt rows past date). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: model cost not measured + $0 paid reads; 09:12-09:55 UTC. Collected: 2/0 rows (contacts; 46 seen again, 3 marked gone); outline rows 0. Substantive PRs merged: 1 (this firing's own, once its test passes). Waiting on COBIx: none. Hunt rows added: 3.

**The 10:12Z firing.** No pull request was open and no collection run was in flight (the 09:12Z firing released the lock at 10:02Z), so it ran as S880n. Lock `S880n 2026-12-27T10:12Z`, taken and released. The dashboard run for the day already stood (52067425845).

- **Mode: one session, no workers.** Ready to read: 3 programs (floor 25; 30 wait on a reader change), so no paid read; the day's outline read and preparation run were used by the earlier firings; 134 of 222 hunt rows were past their date at the start. Work order 5 took the firing: the hunt rows.
- **Monterey Peninsula's catalog answered the challenge a second time.** A free capture from a runner (52093485945, 10:16Z, $0) read 0 pages in 6 seconds: `robots.txt` at `catalog.mpc.edu` answered a challenge, as it did on Dec 25 (read 51791132899). The run ended green because a capture alone files its preview; that empty preview is not landed (the branch was set back to `main`), so `main` keeps the Dec 6 capture. 36656 and 39344 Chemistry stay live from each other's page. COBIx is asked for a route on #3358 (`blocked_sources` step 6). **Read a capture's preview before landing it: a green run can be an empty read.**
- **Hunt rows: 42 worked, 1 closed, 0 added.** Two live reads of `program_requirement_records` (database time 10:14Z) and one of `cpl_library` (about 10:20Z).
  - **The 17 held-below-80 rows of the Dec 14 rounds:** each college's count of rows kept off CPL Pathways is the same as filed on Dec 16 (188 in all), none is checked by a person and none was read again. Each moves to Jan 3 with that outcome.
  - **22 program rows that name their programs** carry each live row's run and load date, or that no row is live: the held-for-person row (the same five live and ten not), Golden West 19380, Glendale 11180, City College of San Francisco's four, Shasta's three, Clovis, Long Beach City, Cuyamaca, Los Angeles Trade-Technical, Coalinga, Cabrillo, Antelope Valley, Imperial Valley, Lemoore, Allan Hancock (two rows), Berkeley City (two rows), Compton, Cerro Coso, Orange Coast and San Jose City 18738. None left. One note corrects the Dec 20 reading: since S865 keep-better counts a filed record's named gap as later work on a tie; whether that carries the gap onto a replacing row at Allan Hancock and Berkeley City was not tested.
  - **The two Monterey Peninsula rows** move to Dec 28 with the capture's result, and `hunt-programs-mpc-36656-chemistry-two-pages` is closed: the pair row replaced it on Dec 24.
  - **The Library's three revise notes are read against their pieces.** ELL Healthcare Pathways: draft 3 has been ready since Dec 12 and carries the links the note asks for; it waits for Sam's *Replace the public copy*. Adding CPL Coordinator & Noncredit Lead to MAP: Ally Barker's draft has been ready since Nov 12 and waits for her *Replace the public copy*. IACA: the request names no change and the file is a PowerPoint in SharePoint; it waits on the requester's note. No note was cleared and nothing was written to `cpl_library`.
  - 92 of 221 rows remain past their date, not rechecked: outcome not recorded.
- **Steps 6 to 10** stood as the earlier firings read them; the six requested Library briefs still wait for each person's *Make the draft*.
- **No vault note:** a night firing writes none. Memory: `f-mpc-catalog-challenge-second-read-hunt-rows-39-rechecked-s880n`.
- **Let go:** this firing held no pull request subscription, check-in or artifact watch.

| Hunt row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-mpc-catalog-challenge-s878n` (rechecked, stays) | `catalog.mpc.edu` answered the `robots.txt` challenge on Dec 25 and Dec 27; examples: read 51791132899, capture 52093485945, the pinned page `programs-study/chemistry/chemistry-as/` not read. Found Dec 25 | Sky (Programs); COBIx asked for a route | 2026-12-28 |

Mode: single (3 programs ready, 0 outline pages due, 134 hunt rows past date). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: model cost not measured + $0 paid reads; 10:12-10:50 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0 (this firing's own is low-risk and merges on its test). Waiting on COBIx: none. Hunt rows added: 0.

**The 11:12Z firing.** No pull request was open and no run was in flight (the 10:12Z firing's pull request merged at 10:35Z), so it ran as S880n. Lock `S880n 2026-12-27T11:12Z`, taken and released. The dashboard run for the day already stood (52067425845).

- **Mode: one session, no workers.** Ready to read: 3 programs (census of 08:26Z; floor 25; 30 wait on a reader change), so no paid read and no capture; the day's outline read and preparation run were used by the earlier firings; 92 of 221 hunt rows were past their date at the start. Work order 5 took the firing: the course hunt rows.
- **Hunt rows: 23 worked, 1 closed, 0 added.** One live read of `course_outcomes` (database time 11:23Z; 145,607 rows) and the outline queue's live count of 08:22Z.
  - **Closed: City College of San Francisco's codes that lost a first letter.** 0 SLO rows of the college sit under an *SC* code and 30 under *F SC* or *P SC*; the re-key (#5343), the fresh index (#5370) and the reread of 91 courses (#5450) are all live.
  - **City College of San Francisco's gap reads 130 courses, down from 248 when its row was filed** (SLOs on 1,433 of 1,563 Active-program courses). The row's four groups describe the 248 and are not split again.
  - **Three reads wait for a free full-read slot, first firing of Dec 28:** Gavilan's eleven common-numbered outlines and the Sequoias's five (#5469 merged on Dec 25; neither read has run, and none of the sixteen holds the row it lacks), and Victor Valley's new-only reread of 41 courses on its fresh index 50931905814. The queue's own next pick stands beside them.
  - **The Sequoias's loader follow-up is done:** 25 live rows carry `objectives_only_slo_link`.
  - **Unchanged, each with its live figures on the row and moved to Jan 3:** Palomar (921 of 1,093; the one follow-up PR is not started), Mt. San Jacinto (202 courses print objectives and no SLOs), Glendale, Sierra and College of San Mateo, the Riverside district, Santa Barbara's three courses, San Jose City's 77 held objectives, Citrus (two rows), Monterey Peninsula (two rows), Palo Verde (no row live; no Acalog parser), the census-verdict row (406 courses at Fresno City, Chaffey and Evergreen Valley), Foothill, the Coast district and Santiago Canyon.
  - 69 of 220 rows remain past their date, not rechecked: outcome not recorded.
- **The repository's Supabase guard refused the first form of the read** (a text function whose name contains *replace*, as at 09:12Z); the same read ran with another function. Nothing was written.
- **Steps 6 to 10** stood as the earlier firings read them.
- **No vault note:** a night firing writes none. Memory: `m-hunt-rows-23-course-rows-rechecked-ccsf-cut-code-closed-s880n`.
- **Let go:** this firing held no pull request subscription, check-in or artifact watch.

Mode: single (3 programs ready, 0 outline pages due, 92 hunt rows past date). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: model cost not measured + $0 paid reads; 11:21-11:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0 (this firing's own is low-risk and merges on its test). Waiting on COBIx: none. Hunt rows added: 0.

**The 12:12Z firing.** No pull request was open and no run was in flight (the 11:12Z firing's pull request merged at 11:38Z), so it ran as S880n. Lock `S880n 2026-12-27T12:12Z`, taken and released. The dashboard run for the day already stood (52067425845).

- **Mode: one session, no workers.** Ready to read: 3 programs (census of 08:26Z; floor 25; 30 wait on a reader change), so no paid read and no capture (Sunday Pacific); the day's outline read and preparation run were used by the earlier firings; 69 of 220 hunt rows were past their date at the start. Work order 5 took the firing: the program hunt rows.
- **Hunt rows: 15 worked, 1 closed, 0 added.** One live read of `program_requirement_records` (database time 12:14Z; 20,041 rows) for 189 control numbers, the census of 08:26Z and the captures on `main`.
  - **Eleven program rows read live are unchanged since Dec 20,** each with its figures on the row and moved to Jan 3: City College of San Francisco's held six (one live, five not), College of Marin's pins (22 of 29 live), San Jose City's (0 of 13), the no-text pins at Allan Hancock, Bakersfield, Victor Valley and Napa Valley (14 pinned programs hold no record), the three empty-block records, the four own-page records that place none, Pasadena City (19 of 24) and Butte (0 of 10), Norco 30056 and the Sequoias 20064 (no record), the 45 filed records the loader leaves out (0 live), the error records (three of four still not live) and the filed-not-live row (Monterey Peninsula 40936 holds no row; College of the Desert's 28 were not read: outcome not recorded).
  - **Shared pages:** the census counts 206 programs whose page another program holds, down from 261 on Dec 13; the heading split stays unlanded on `claude/s803n-sibling-page-split`.
  - **Mission and Madera's older editions:** the captures on `main` are unchanged and the session cannot reach either host; the row moves to Dec 29 for a rotation capture from a runner.
  - **Closed: the Commons click-through's 19 against 32.** Issue #5465 closed on Dec 26 and the click-through passed on Dec 26 and Dec 27 (runs 51939703369 and 52101311789).
  - 54 of 219 rows remain past their date, not rechecked: outcome not recorded. Oldest first next: the two Subjects rows dated Dec 4, the sign-in template row (Dec 7), then the rows dated Dec 9.
- **Steps 6 to 10** stood as the earlier firings read them.
- **No vault note:** a night firing writes none. Memory: `m-hunt-rows-15-program-rows-rechecked-clickthrough-closed-s880n`.
- **Let go:** this firing held no pull request subscription, check-in or artifact watch.

Mode: single (3 programs ready, 0 outline pages due, 69 hunt rows past date). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: model cost not measured + $0 paid reads; 12:12-12:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0 (this firing's own is low-risk and merges on its test). Waiting on COBIx: none. Hunt rows added: 0.
