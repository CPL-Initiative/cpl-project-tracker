---
title: "Session 862 handoff"
created: 2026-12-22
updated: 2026-12-22
tags: [handoff]
kb-status: internal
superseded: true
superseded_by: session_865_handoff.md
---

# Session 862 handoff, from Sky 861

**An emergency checkpoint, written 2026-12-22 about 05:20Z on low context.** Not refreshed: the docs lint, the wiki
touch, the To-Do feed, the pipeline tab, kb/README, the root README, the lessons doc, KB notes and the decision sheet.

## Waiting on Sam (he was out on slow wifi and said to assume he is out of the loop until the morning of Dec 22 PT)

1. **The misfiled common subjects.** His page: https://claude.ai/artifact/2rHEefw6Hs3t2tyZ3ttv8y. Of 365: 235 ready (all three
   reads agree), 59 likely (the session and COBIx agree), 32 to split, 39 to look at. The recommendation is to approve the 235
   together, then the 59, then the splits one at a time. Nothing moves until he decides. A move is a re-mint: Rule 7's playbook.
2. **May the whole CAEP program list be a public file?** 5,332 school, program and credential names, no descriptions or
   contacts; about 1,500 are already public on the Adult Ed page. The data dictionary says terms for a wider reuse are to be
   confirmed with CAEP. The finished Commons list is held as a patch in the vault, with its steps for a yes and a no:
   `CPLBrain/04-projects/cpl-initiative/20261125_Adult_Ed_CPL_Starting_Points/commons-list-patch/`. Do not push it before he answers.
3. The misfiled-courses mock waits on his look before the port: https://claude.ai/artifact/Qsj9FXuqUdaHCJctdwc4ma

## Done in S861

- #5278 merged: the Adult Ed page data rebuilt; `main` is green and #5274 closed.
- #5279 (cleared by COBIx on 7ad775e5, waiting on its tests at the time of writing): the nightly build rebuilds that data, so it does not recur.
- #5280 merged: the session's own read of the 365 misfiled courses.
- #5281 (ready, low-risk): COBIx's read joined, `kb/_misfile_joint_read.py`.
- CPLBrain#1086 merged: the page source and the held CAEP patch.

COBIx read the sweep's stored member list; the session read `unified_courses_members.js`, the full membership. On the
splits that matters: AVIA M1045 had 5 courses in one list and 13 in the other. Its keep-whole calls there are weaker evidence.

## Next, in order

1. Confirm #5279 and #5281 merged.
2. Sam's answers above.
3. From 00:07Z Dec 23 (S860's wake `trig_01GeV5Eu44wMwj8tUpcQRAbJ`; one writer): the queue lock, Orange Coast's new-only
   reread, the Palomar index; then Victor Valley's 41, Golden West, Coastline. One full read and one index a UTC day.
4. Confirm the next CER procedures run (07:47Z daily). The harvest gap census has run clean since #5266; #5241 is closed.
5. Hartnell's second PDF: the same Drive folder, when Sam sends it.
6. #5264 is superseded by #5263. Commons retirement item 9 is COBIx's. After its PR lands, correct `lanes/commons.md` NEXT item 8.
7. The refreshes this checkpoint skipped.

## Night run (S862n), 2026-12-22

The 06:12Z firing of the CPL Queue routine. No session was live (the last PR activity was 05:37Z); the dashboard had a
successful run this UTC day (50934083873), so none was dispatched. Lock `S862n 2026-12-22T06:12Z`, released at the end.

Mode: one session, tail mode (3 programs ready to read against a floor of 25, census of Dec 21 23:53Z, 30 more waiting
on a reader change; the UTC day's one full outline read and one index were used by S860 on Orange Coast and Victor
Valley; no outline host with 400 pages due; Monday's first firing in Pacific, so the rotation's free captures were due).

**PRs.**
- #5283 (merged 06:32Z): Sam's five Dec 21 chat rulings in `sam_rulings.md`, ported from COBIx's #5275 with the docs
  index rebuilt (its `fast` job failed on the stale index alone). #5275 is closed with a pointer.
- #5284 (ready, low-risk): the credential watch for Dec 22. Seven issuers read (Cisco, CompTIA, Databricks, ISACA,
  ISC2, Microsoft, NVIDIA), no credential added, changed or retired; skills for six credentials (CompTIA AgentOps+, ISACA
  COBIT 7 Foundation, ISC2's four AI Security Practitioner certificates; 239 to 245 entries). It conflicted with main on
  `kb/status/commons.json` and main was merged in once (head `61c1ce5d`). Not merged when this was written: the next
  firing confirms it. Seen and left: the row for Microsoft SC-730 reads `retired` while Microsoft's catalog lists it
  as "(beta)"; the next Microsoft read settles it.
- #5285 (this section): the rotation's hunt rows, the harvest and Commons lanes, the Fact Sheet UI pass in the ledger.

**Monday's rotation (seven free captures, `extract=0`, $0; branches `claude/s862n-capture-<college>`).**

| College | Run | Pages answered | Kept | Listed |
|---|---|---|---|---|
| Palo Verde | 50989230672 | 96 of 96 | 67 | 0 |
| Reedley | 50989243313 | 214 of 214 | 206 | 1 (32018, at the coverage it holds) |
| Santa Barbara City | 50989255651 | 345 of 346 (one 404) | 269 | 1 (35241, a page at coverage 0.0, nothing to read) |
| Cypress | 50989268861 | 383 of 386 (three 404) | 269 | 0 |
| Chabot | 50989280709 | still running at 07:25Z: outcome not recorded | | |
| Southwestern | 50989291621 | 0: robots.txt answered a challenge, the fourth time since Dec 12 | 0 | 0; the preview is not a capture |
| College of San Mateo | 50989301687 | 241 of 277; the 36 are now named, each a 404 | 60 | 4 (30818 no text; 41970, 42023, 42137) |

No paid read was sent and no branch is landed (each holds `capture_preview.json` alone).

**Hunt rows: added 0, rechecked 6** (`kb/hunt_rows.py recheck`): Southwestern's challenge, the rotation row, Marin and
Copper Mountain and Evergreen Valley (not rechecked tonight), all to Dec 25; College of San Mateo's two rows to Dec 23.

**For the next firing.**
1. Confirm #5284 and #5285 merged.
2. College of San Mateo: a paid read on `claude/s862n-capture-san-mateo`, `sources_from=50989301687`,
   `only=41970,42023,42137`, under the $40 estimate; then keep-better and the load. A refusal as partial is a reader fault.
3. Read Chabot's preview on `claude/s862n-capture-chabot`.
4. The CER procedures workflow has not run since #5266 (its last run, 50855404600 on Dec 21 17:14Z, failed before the
   fix merged at 22:43Z; issue #5241 is closed). Read the Dec 22 run when GitHub starts it.
5. Outline work stays with S860's wake at 00:07Z Dec 23 (one writer), as the handoff above says.

**Steps 6 to 10, read this firing (live read about 06:22Z).** Library: six records read `requested`, the same set
earlier firings found waiting on a person or on Sam; nothing drafted. Exhibits-tab rules: none open. Re-analysis
requests: none open. Credential watch: #5284. Contacts harvest (step 8): not read. **UI pass:** the Fact Sheet passes
`npm run a11y` in light and dark, holds no raw hex outside its tokens and only the two ruled marks; recorded in the
ledger; the on-screen wiring read against College Briefing and CPL Pathways was not opened.

**Also done:** `lanes/commons.md` now says wave 2 items 8 (#5263) and 9 (#5270, merged 00:38Z Dec 22) are done and
wave 3 item 10 is next (the handoff's item 6). Two `cpl_memory` rows, ending `-s862n`. No vault note: a night firing's
record is this section.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 7 free captures). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 06:12-07:35 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 1. Waiting on COBIx: none. Hunt rows added: 0.

### The 08:12Z firing (S862n)

No session was live (no open PR; `main`'s last session commit was #5284 at 07:39Z) and the dashboard had its run
(50934083873). Lock `S862n 2026-12-22T08:12Z`, released at the end. #5284 and #5285 are merged; no PR was open at the start.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 21 23:53Z, 30 more waiting on a
reader change; the UTC day's outline runs were used by S860, and outline work stays with its wake at 00:07Z Dec 23).

- **College of San Mateo is done, with no paid read** (lane `program-requirements-harvest`). A live read at 08:15Z found the college holding 75 rows, 41970,
  42023 and 42137 among them, each loaded Dec 16 from the staged batch `hand_filed_20261214_rounds` (S819). The census
  sets 30818 aside as not in the catalog. The preview lists the three because it compares with the page reads in
  `sources.json`, and their records were filed by hand. Read 51008418891 (`claude/s862n-read-san-mateo`) was
  dispatched before that live read and canceled at checkout, before pricing: $0, nothing filed. Both San Mateo hunt
  rows are closed; neither San Mateo branch is to be landed. Tail mode in `scheduled_sessions.md` now says to read the
  live row of a listed program before a paid read.
- **Chabot** (50989280709, finished 07:51Z): 288 of 288 pages, 234 kept, lists none. Nothing to read.
- **The CER procedures workflow** had not started its Dec 22 run at 08:15Z (newest: 50855404600, the Dec 21 failure
  before #5266): outcome not recorded; the next firing reads it.
- **Steps 6 to 10** (live read 08:14Z): no to-do marked done since Dec 21; the same six Library records read
  `requested`; no Exhibits-tab rule and no re-analysis request open; the contacts harvest is weekly, on Sundays.

**Hunt rows: added 0, closed 3, rechecked 4.** Closed: San Mateo's two and
`hunt-library-contents-id-starting-with-digit-refused-s841n` (deploy run 50647041932 shipped `library-revise-draft`
with #5181 on Dec 20). Rechecked: the rotation row (Chabot; Dec 25), the credential links (451 unverified and 66 never
checked on Dec 21; Dec 26), American River (not in Monday's seven; Thursday's rotation, Dec 25) and the past-date row
(127 of 227 rows remain past their date).

One `cpl_memory` row: `f-capture-preview-lists-hand-filed-live-rows-s862n`.

**For the next firing.** 1. The CER procedures run for Dec 22. 2. Thursday's rotation (06:12Z Dec 25) takes American
River's provenance record first. 3. Outline work at S860's wake, 00:07Z Dec 23.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 08:12-08:30 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0.

### The 09:12Z firing (S862n)

No session was live (no open PR; `main`'s last commit was the 08:50Z Commons rebuild) and the dashboard had its run
(50934083873). Lock `S862n 2026-12-22T09:12Z`, released at the end. COBIx's newest comment on #3358 is still the
misfiled-subjects read of 04:52Z.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 21 23:53Z, 30 more waiting on a
reader change; no open PR; the UTC day's outline runs were used by S860, and outline work stays with its wake at
00:07Z Dec 23). With the queue quiet, the firing took the Sky-owned hunt rows due Dec 22.

- **The live-counts read tries again after a database fault** (#5287; high-risk by derivation, since
  `harvest-gap-census.yml` runs the file with the service key, so it waits on COBIx). `kb/_commons_data_live.py`
  now tries a read again after 60 and then 240 seconds when it fails as `upstream 5xx` or `timeout`, three tries in
  all; every other class is recorded at once, as before. The block's shape is unchanged. On Dec 20 one HTTP 500
  after Glendale's load left the Commons reading SLOs on 0 of 1,004 courses for seven hours.
  `tests/commons_data_live_test.py` (5e) pins it, nine checks; 130 of 130 pass. It closes
  `hunt-courses-census-live-read-500-after-load-s847n`.
- **eLumen guest tenants, rechecked with the recorded method.** Calbright: signed in, 5 departments, 0 courses.
  Compton: signed in, 50 departments, 0 courses. Both the same as Dec 18; nothing to load; both rows to Dec 29.
- **The CER procedures workflow** had not started its Dec 22 run at 09:14Z (newest: 50855404600, the Dec 21 failure
  before #5266; its runs on Dec 18 to 21 started between 13:36Z and 17:14Z): outcome not recorded.

**Hunt rows: added 0, closed 1, rechecked 10.** Closed: the live-read row above. Rechecked: the two eLumen rows
(Dec 29); Long Beach's 404 pages, the reread that repeats a loaded read and Diablo Valley's 39 empty pages (not
worked: one writer on outlines; Dec 23, for S860's wake); San Mateo 21963 and El Camino 02529 and 02540 (the catalog
pages not re-read, no person's answer in the repo; Dec 29); Canyons and Taft (no reply recorded; Dec 29).

No `cpl_memory` row: the hunt row's close record holds the change. Steps 6 to 10 were read at 08:14Z and not read again.

**For the next firing.** 1. #5287: COBIx's verdict, then the merge workflow. 2. The CER procedures run for Dec 22. 3. Thursday's rotation
(06:12Z Dec 25) takes American River first. 4. Outline work at S860's wake, 00:07Z Dec 23.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 09:12-09:40 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #5287 (its head is named on #3358). Hunt rows added: 0.

### The 10:12Z firing (S862n)

No session was live (no open PR; #5287, the live-counts retry, merged at 09:43Z on COBIx's No blockers) and the
dashboard had its run (50934083873). Lock `S862n 2026-12-22T10:12Z`, released at the end. COBIx's newest comment on
#3358 is still the misfiled-subjects read of 04:52Z.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 21 23:53Z, 30 more waiting on a
reader change; no open PR; the UTC day's outline runs were used by S860, and outline work stays with its wake at
00:07Z Dec 23). With the queue quiet, the firing took the two Sky-owned hunt rows due Dec 21.

- **The Exhibits List's No Common SUBJ word waits for the stored subjects** (this PR; low-risk). The word showed the
  articulations' count (1,556) for two to three seconds, then 20 once `subj_override` arrived. `uncounted` in
  `exhibits.js` now holds the count until the stored subjects are read, and shows none when their read fails, as
  Your flags does. `tests/exhibits_list_subject.test.js` check 5 pins it (16 of 16; it fails without the change).
  It closes `hunt-exhibits-nosubj-filter-word-draws-before-subjects-s836n`. The full `npm test` was not run to its
  end in the sandbox (over ten minutes); the twelve Exhibits List and list-count tests pass, and CI runs the rest.
- **The Courses card's membership figure, read and not fixed.** 4,044 of 19,607 cards are missing from the membership
  file (`kb/status/commons.json`), and its link still opens Needs an M-ID, a different count. No view lists those
  cards, and `tests/commons_card_goals.test.js` G9 requires every measured figure to be a link, so a plain figure
  fails it. The fix is a Courses List filter that lists those cards; the row is rechecked to Dec 29 with that note.
- **The CER procedures workflow** had not started its Dec 22 run at 10:14Z (newest: 50855404600, the Dec 21 failure
  before #5266): outcome not recorded.
- **Steps 6 to 10** (live read 10:20Z): the same six Library records read `requested`; nothing drafted.

**Hunt rows: added 0, closed 1, rechecked 1.** 114 rows remain past their recheck date
(`hunt-hunt-rows-167-past-their-recheck-date-s847n`).

No `cpl_memory` row: the hunt row's close record holds the change. The docs lint was not run (a light checkpoint).

**For the next firing.** 1. Confirm this PR merged. 2. The CER procedures run for Dec 22. 3. Thursday's rotation
(06:12Z Dec 25) takes American River first. 4. Outline work at S860's wake, 00:07Z Dec 23.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 10:12-10:50 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0.

### The 11:12Z firing (S862n)

No session was live (no open PR; #5288, the Exhibits List count, merged at 10:48Z) and the dashboard had its run
(50934083873). Lock `S862n 2026-12-22T11:12Z`, released at the end. COBIx's newest comment on #3358 is still the
misfiled-subjects read of 04:52Z; the newest comment of all is the 09:12Z firing's own.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 21 23:53Z, 30 more waiting on a
reader change; no open PR; the UTC day's outline runs were used by S860, and outline work stays with its wake at
00:07Z Dec 23). With the queue quiet, the firing took two Sky-owned hunt rows due Dec 10.

- **A JS tests run on main starts a merge sweep whatever started it** (this PR; high-risk, since it changes
  `cobix-merge.yml`, so it waits on COBIx). Only a push to main counted, so a scheduled run, the run after the
  dashboard or a dispatch that turned main green started no sweep: six cleared PRs waited 05:52Z to 07:14Z on Dec 8
  for the backstop. The job's condition now reads a pull request or `head_branch == 'main'`, the same events
  `main_is_red` counts. `tests/cobix_merge_test.py` item 3 pins it (185 of 185). It closes
  `hunt-queue-cobix-merge-no-sweep-on-scheduled-green`.
- **Why keep-better named a load with nothing to load: found, not changed.** The two filed accounts show the live
  read handed to it on Dec 8 held only that night's reread (4 control numbers at Cuyamaca, 8 at Los Angeles
  Trade-Technical), and the script reads a control number `live_runs` omits as having no live row. So it named
  `step=load` for the kept records of earlier, carried runs: 21 at Cuyamaca, 1 at Los Angeles Trade-Technical. A live
  read (database time 11:14Z) finds all 22 live at the run their account names. The dispatch was never run and
  would have inserted nothing. The row's reason and what it waits for now say this; rechecked to Dec 29. No code
  change: tail mode sends no reread, so no account is written this way until one runs again.
- **The CER procedures workflow** had not started its Dec 22 run at 11:15Z (newest: 50855404600, the Dec 21 failure
  before #5266; Dec 18 to 21 started between 13:36Z and 17:14Z): outcome not recorded.

**Hunt rows: added 0, closed 1, rechecked 1.** 112 rows remain past their recheck date
(`hunt-hunt-rows-167-past-their-recheck-date-s847n`).

One `cpl_memory` row: `f-keep-better-partial-live-read-names-load-s862n`. Steps 6 to 10 were read at 10:20Z and not
read again. The docs lint was not run (a light checkpoint).

**For the next firing.** 1. This PR: COBIx's verdict, then the merge workflow. 2. The CER procedures run for Dec 22.
3. Thursday's rotation (06:12Z Dec 25) takes American River first. 4. Outline work at S860's wake, 00:07Z Dec 23.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 11:12-11:40 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: this PR (its head is named on #3358). Hunt rows added: 0.

### The 12:12Z firing (S862n)

No session was live (#5289's last activity was 11:35Z; no run in flight) and the dashboard had its run (50934083873). Lock `S862n 2026-12-22T12:12Z`, released at the end. COBIx's newest comment on #3358 is still the misfiled-subjects read of 04:52Z.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 21 23:53Z, 30 more waiting on a reader change; the UTC day's outline runs were used by S860, and outline work stays with its wake at 00:07Z Dec 23). With the queue quiet, the firing took one Sky-owned hunt row due Dec 10.

- **Every page builder's `--check` reads past the Library's accessibility line** (#5290; low-risk, a test file alone). A scan of every Python file under `scripts/` and `kb/` finds one builder that compares a Library page, `scripts/innovation_showcase/build.py`, fixed in #4360; the Adult Ed and adoption builders compare JSON. `tests/library_builders_read_past_check_line.test.js` (9 of 9) fails a builder that offers `--check` on a Library page without reading past the block, and restamps the 22 stamped pages to their committed bytes. `test` is green on its head; marked ready at 12:33Z.
- **The row's close is owed**, after #5289 merges: `python3 kb/hunt_rows.py close hunt-library-stamp-breaks-byte-check --by "Sky, the S862n night run (2026-12-22)" --reason "One builder compares a Library page (scripts/innovation_showcase/build.py, fixed in #4360); tests/library_builders_read_past_check_line.test.js holds every builder and all 22 stamped pages (#5290)."`
- **The CER procedures workflow** had not started its Dec 22 run at 12:33Z (newest: 50855404600, the Dec 21 failure before #5266; Dec 18 to 21 started between 13:36Z and 17:14Z): outcome not recorded.
- **Steps 6 to 10** (live read 12:16Z): no to-do marked done since Dec 22 00:00Z; the same six Library records read `requested`; no Exhibits-tab rule and no re-analysis request open.

**Hunt rows: added 0, closed 0 (one close owed, above), rechecked 0.** 112 rows remain past their recheck date. No `cpl_memory` row. The docs lint was not run (no document changed).

**For the next firing.** 1. #5289: COBIx's verdict, then the merge workflow. 2. Confirm #5290 merged; then the close and this section. 3. The CER procedures run for Dec 22. 4. Thursday's rotation (06:12Z Dec 25) takes American River first. 5. Outline work at S860's wake, 00:07Z Dec 23.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 12:12-12:35 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #5289 @ 89d0cc93. Hunt rows added: 0.

### The 13:12Z firing (S862n)

No session was live (#5289's last activity was 11:35Z; no run in flight) and it was not the night's first firing. Lock `S862n 2026-12-22T13:12Z`, released at the end. COBIx's newest comment on #3358 is still the misfiled-subjects read of 04:52Z. #5290 (the Library builders' test) merged at 12:33Z.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 21 23:53Z, 30 more waiting on a reader change; the UTC day's outline runs were used by S860, and outline work stays with its wake at 00:07Z Dec 23). With the queue quiet, the firing took two Sky-owned hunt rows due Dec 16.

- **An eLumen capture reads the pinned pages, in either address form** (#5291; high-risk by path, since `js-tests.yml` gains the test's step; `test` green, marked ready at 13:40Z). Diablo Valley's capture 46520468806 refused all eight pins as "the pinned page was not read", for two causes. 12143's page was read as `program,<slug>` and its pin is written `program/<slug>`; `_page_key` now gives an eLumen program page one key. The other seven pinned pages are in no menu, hub or index list, so the publish road never asked for them, and Los Medanos's six are the same; `el_pages_fast` now reads each pinned page of the catalog being read that no list names. All eight Diablo Valley pages and two of Los Medanos's answered the content call between 13:14Z and 13:20Z (HTTP 200, each with its heading and course codes). `tests/program_requirements_elumen_pins_s862n_test.py`, 18 of 18. No capture and no paid read was sent.
- **For Sam, on 12143.** With one key, the round's held-page test sees that 12143's pin (Art Digital Media 3D Modeling & Animation) names the page headed "Certificate of Achievement in Animation", which is 15839 Animation's filed source (10 of 10 placed, passing). The round's rule files such a row `listed_twice`; the pin is Sam's call for the row (2026-11-28: file, low bar, flag "close match, verify"). It stays as he called it, and `tests/catalog_check_round_test.py` names it as the one exception. The default: the next capture reads 12143 from that page under his low bar. His other choice: file it `listed_twice` under 15839, one line in `HELD` in `kb/_catalog_check_round.py`.
- **The CER procedures workflow** had not started its Dec 22 run at 13:40Z (newest: 50855404600, the Dec 21 failure before #5266; Dec 18 to 21 started between 13:36Z and 17:14Z): outcome not recorded.
- **Steps 6 to 10** (live read 13:30Z): the same six Library records read `requested`; nothing drafted.

**Hunt rows: added 0, closed 0, rechecked 0; four commands owed after #5289 merges** (the 12:12Z close and these three):

    python3 kb/hunt_rows.py recheck hunt-programs-diablo-valley-12143-pin-address-form --on 2026-12-25 --note "#5291 gives the pin and the page one address form. The pin names 15839 Animation's filed page (10 of 10, passing); it is Sam's call of 2026-11-28 and stays. Owner Sam: keep the pin (the default), or file 12143 listed_twice under 15839. Thursday's capture of Diablo Valley writes the account."
    python3 kb/hunt_rows.py recheck hunt-programs-diablo-valley-pinned-pages-not-listed --on 2026-12-25 --note "The seven are 12144, 18918, 31151, 39371, 39430, 43757 and 46431; each page answered the content call on 2026-12-22. #5291 reads a pinned page no list names. It leaves when a capture after #5291 names each pin bound or refused on its heading."
    python3 kb/hunt_rows.py recheck hunt-programs-los-medanos-six-pins-not-read --on 2026-12-25 --note "The same fault as Diablo Valley's seven; 36611 and 42909 answered the content call on 2026-12-22. #5291 reads them. A capture after it merges writes the account."

Thursday's rotation (06:12Z Dec 25) takes Diablo Valley and Los Medanos beside American River, once #5291 is merged: each is a free capture, and a pin that binds adds its program to the census.

One `cpl_memory` row: `f-elumen-pins-unread-address-form-and-unlisted-s862n`. The docs lint was not run (no document changed).

**For the next firing.** 1. #5289 and #5291: COBIx's verdict, then the merge workflow. 2. After #5289: the two held night sections and the four hunt-row commands, one small PR. 3. The CER procedures run for Dec 22. 4. Thursday's rotation: American River, Diablo Valley, Los Medanos first. 5. Outline work at S860's wake, 00:07Z Dec 23.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 13:12-13:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #5289 @ 89d0cc93, #5291 @ 291975f7. Hunt rows added: 0.

### The 14:12Z firing (S862n)

No session was live (#5291's last activity was 13:40Z; the two runs in flight were main's own rebuild and tests) and it was not the night's first firing; the dashboard had its runs (50934083873 and the scheduled 51077722644). Lock `S862n 2026-12-22T14:12Z`, released at the end. COBIx's newest comment on #3358 is still the misfiled-subjects read of 04:52Z.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 21 23:53Z, 30 more waiting on a reader change; the UTC day's outline runs were used by S860, and outline work stays with its wake at 00:07Z Dec 23). No open PR could merge. With the queue quiet, the firing took one Sky-owned hunt row due Dec 10.

- **Why keep-better named a load with nothing new, found; no code changed.** The Dec 8 accounts (Cuyamaca run 48057993131, Los Angeles Trade-Technical run 48058926652, each `new 0`) name `step=load` for 21 Cuyamaca records and for 02900. Each is a kept record of an earlier, carried run (44752892297, 45966682528, 46017556328; 44475507447). The live read handed to those two runs held 4 Cuyamaca rows and 8 Trade-Technical rows, the run's own rereads; keep-better reads a control number absent from `live_runs` as "no live row" (its stated contract), so every carried record outside the partial read was listed. A live SELECT at 14:15Z: Cuyamaca holds 180 rows and Trade-Technical 199, and all 22 named records are live at exactly their carried runs. A load is insert-only and touches no row already there, so the dispatch, had it run, would have changed nothing. The fault was the input: a hand-made live read that did not cover the college. The compact form (`kb/_live_read_expand.py`) carries each college's row count and md5.
- **The build the row now names (not built: keep-better's contract is COBIx-reviewed, and tail mode runs it only to sort a read of new programs):** keep-better takes the live read's `count` for the college and stops when it is absent or differs from the rows handed in, so a partial read can no longer read as "no live row".
- **The CER procedures workflow** had not started its Dec 22 run at 14:15Z (newest: 50855404600, the Dec 21 failure before #5266; Dec 18 to 21 started between 13:36Z and 17:14Z): outcome not recorded.
- **Steps 6 to 10:** read at 13:30Z by the last firing and not read again.

**Hunt rows: added 0, closed 0, rechecked 0; five commands owed after #5289 merges** (the 12:12Z close, the 13:12Z three, and this one):

    python3 kb/hunt_rows.py recheck hunt-programs-keep-better-prints-load-dispatch --on 2026-12-29 --note "Cause found 2026-12-22 (S862n): the live read handed to both runs was partial (4 of Cuyamaca's 180 live rows, 8 of Trade-Technical's 199), and keep-better reads an absent control number as no live row, so carried runs' kept records were named on a load. All 22 are live at their carried runs (live SELECT 14:15Z). The build: keep-better requires the live read's count for the college and stops when it differs from the rows handed in. It leaves when that guard and its test merge."

One `cpl_memory` row: `f-keep-better-load-named-on-partial-live-read-s862n`. The docs lint was not run (no document changed).

**For the next firing.** 1. #5289 and #5291: COBIx's verdict, then the merge workflow. 2. After #5289: the three held night sections and the five hunt-row commands, one small PR. 3. The CER procedures run for Dec 22. 4. Thursday's rotation (06:12Z Dec 25): American River, Diablo Valley, Los Medanos first. 5. Outline work at S860's wake, 00:07Z Dec 23.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 14:12-14:20 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #5289 @ 89d0cc93, #5291 @ 291975f7. Hunt rows added: 0.

These three sections were held on issue #3358 until #5289 merged; S862 filed them and ran the five hunt-row commands.
