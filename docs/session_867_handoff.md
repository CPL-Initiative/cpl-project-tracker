---
title: "Session 867 handoff (written by Sky 866)"
tags: [handoff, session]
superseded: true
superseded_by: session_868_handoff.md
---

# Session 867 handoff (from Sky 866, 2026-12-22 to 23)

You are Sky 867. This was a PARTIAL checkpoint, run at the c1 WARN line. Written: this handoff, the `cpl_memory` rows,
the docs lint, the docs index build and the vault note. **Owed, see item 2:** the lane files, the lessons, the INDEX
history line and `kb/status/subjects.json`. Skipped as not moved: the Pipeline tab, `kb/README`, the root README, KB notes.

Spend: not available; 2026-12-23T00:08Z to 2026-12-23T02:20Z.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`; act on each new
   `<!-- cobix -->` comment. Clone with `git clone --filter=blob:none` (or `--depth=1`), never in full.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order:** #5324 (rulings on items 80 to 99, ready), then the dashboard accessibility fix (branch
   `claude/star-table-heading-s866`; its PR opens when its generated-files check passes, so confirm it exists), then
   this checkpoint (`claude/checkpoint-s866`).

## Sam's rulings, 2026-12-22 (do not re-ask)
- **Misfiled courses, items 80 to 99:** *"Y all"* to each of the four rounds, as proposed. 99 of the 130 are ruled.
- **The Apprenticeship Sprint card:** *"Should find 4 goals for the sprint"*. Built on the four goals in the vault's
  `04-projects/cpl-initiative/20260719_Apprenticeship_Sprint_Plan.md`.

## Shown to Sam, not answered
- **Items 100 to 104,** proposed as moves of the whole course. Record them when he answers:
  - 100, CompTIA Security+ Computer Hardware Systems: Computer Service Technology, secondary Computer Information
    Systems. Note for the re-mint: it bundles A+, Network+, Security+ and Server+.
  - 101, Dietary Health Services Clinical Experience: Dietetic Technician, secondary Nutritional Science/Dietetics.
  - 102, Digital Video Post-Production: Media Production, secondary Film and Media Studies.
  - 103, Statistics EDGE: Mathematics-Basic Skills: Noncredit.
  - 104, Television Drama Production: Broadcasting Technology, secondary Media Production.
- **The apprentice goal for 2026-27:** the Sprint plan says 10,000, workplan 3.1.3 says 2,500. The card uses 10,000,
  his to revise (`d-apprenticeship-card-goal-10000-and-goal2-count-s866`).

## What shipped
- **#5323, merged and live (checked 2026-12-23T02:14Z; both HTML copies match):** Applied and Transcribed Units show the
  average per student while closed, Veteran Sprint shows JSTs uploaded, each with its 30-day and quarterly change; a new
  Apprenticeship Sprint card; the printed reports stop calling the star-college count JSTs.
- **#5324, ready:** the rulings above. A move may carry `secondary`; any row may carry a `note` for the re-mint (COUN
  M1190: Moreno Valley HMS 37 may be its own course).
- **The accessibility fix:** star table headings in order, and the trends footnote readable in dark. The dashboard tab
  passes `node scripts/a11y.js cobi:dashboard` in light and dark with it. The footnote needs a dashboard refresh.

## Next, in order
1. **Misfiled courses with Sam:** record 100 to 104, then items 105 to 130 five at a time (`misfile_held.json` order),
   each with every college's course, the move, a secondary, and COBIx's read where it differs. Then the re-mint under
   Rule 7's playbook, after adding CNMH, DSPN and UAS Technology to `kb/reference/mq_disciplines.json`.
2. **The documents this checkpoint owes.** The permission check refused the edit, so nothing below was written:
   - `docs/reference/lanes/common-subjects-reference.md`: its RULED paragraph and NEXT (a) still stop at item 79. The
     file is near its 20,000-byte budget, so retire the round-by-round text into `docs/commons_lessons.md`.
   - `docs/reference/lanes/workplan-annual-goals.md`: the 10,000 and 2,500 difference.
   - The lessons for both workstreams, the INDEX update-history line, and `kb/status/subjects.json` (session, handoff,
     next step, the change).
3. **MAP team question:** apprentice applied units rose from 12,505 to 28,766 on Dec 22 with no new apprentices, nearly
   all at Santiago Canyon College (24,706 against the college's own 18,065). The card names it
   (`p-map-apprenticeship-tag-and-santiago-applied-units-s866`).
4. **Veteran Sprint's "Course credit only for basic training" row is held:** the default-credit reading is missing or
   over two days old. Look at `map_dash_student_totals_daily`.
5. **The lanes' own NEXT lines:** [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (item 1) ·
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): Thursday's rotation at 06:12Z
   Dec 25 · [`library`](reference/lanes/library.md): COBIx's scoring of the 185 unreviewed credentials ·
   [`nc-learning-partners`](reference/lanes/nc-learning-partners.md): the CAEP inventory names the partners ·
   [`repo-size`](reference/lanes/repo-size.md): the Noncredit Summit film needs a SharePoint copy from Sam ·
   [`commons`](reference/lanes/commons.md): retirement wave 3 item 10.

## What worked
- Five items a round, each saying what the session was least sure of, took one short answer each.
- The college's own outcomes settled a disagreement with COBIx's read faster than its title did.

## Safety patterns to honor
- The privacy plugin refuses a shell command that touches or names the dashboard generator, because the file holds a
  contact email. Respect a refusal; do not reword a command to get past it.
- A new file under `kb/reference/` needs a line in `.github/pages_allowlist.txt`; run `tests/pages_allowlist.test.js`.
- Check the live page for the changed element itself, not its name, which can appear elsewhere on the page.

## Watches
#5324's subscription and the COBIx watcher are dropped at sign-off. No check-ins and no artifact watch.

## Next session
Sky 867.

## Night run (S866n), 2026-12-23

**The 06:12Z firing (the night's first).** No session was live: #5326's last activity was 02:29Z and no run was in
flight. The dashboard had its run for the UTC day (51221254714), so none was dispatched. Lock
`S866n 2026-12-23T06:12Z`, released at the end. COBIx's newest comment on #3358 is still the misfiled-subjects read
of Dec 22 04:52Z. This section sits in handoff 867 because Sky 866's checkpoint (#5326) was open with a failed
`test`; this firing ported it as #5330.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 22 22:32Z, 30 more waiting on a
reader change; Tuesday in Pacific time, so no rotation capture; the outline lane had its one full read and one index).

- **#5330, the checkpoint port.** #5326's `test` failed on one line of the generated-files check: the daily spend
  file's sessions were stale. #5330 holds #5326's commits, the rebuilt `kb/reference/model_spend_daily.json`, this
  section and the hunt rows below. #5326 closes with a pointer when #5330 merges. Item 2 above (the lane files, the
  lessons, the INDEX line and `kb/status/subjects.json`) is still owed by Sky 867; this firing did not write them.
- **#5333, Orange Coast's new-only outline reread, loaded.** Read 51263988881 asked 90 courses at the college's own
  address (#5272): 54 answered, 51 print SLOs, three print objectives only, and 36 answered HTTP 404 at both
  addresses. Load 51266654355 (insert-only; the standing test passed in the job) inserted 110 rows: 51 SLO rows and
  54 objective rows from this read, and five SLO rows from the Nov 9 read. Live SELECT 06:38Z: all 110 are there.
  Undo: the receipt's `rollback` line (`kb/receipts/course_outcomes_cccd_51266654355.json`).
- **Five Orange Coast courses now hold two SLO blocks, and nothing was deleted.** A load of host `cccd` posts every
  filed Coast read again. Five blocks of the Nov 9 read were re-parsed after it loaded (a stray "." item is gone), so
  the load added the corrected block beside the old one: FILM A210, KIN A247, ENGL A152H, KIN A206, KIN A284 (old ids
  12891, 13035, 14348, 14552, 14566; new ids 167779, 167923, 169236, 169440, 169454). The guarded delete of the five
  old rows is owed through a reviewed PR. **Before Golden West's or Coastline's load, run the loader with `--dry`.**
- **#5332, Palomar's fresh outline index (run 51263994726), the preparation run.** The host lists 1,710 Active rows
  and 12,021 Historical; 1,118 of the 1,248 record codes hold an Active outline, the same 1,118 already read, so it
  offers no reread.
- **Palomar's 302 courses without SLOs, split from a live read (06:28Z).** 130 hold SLO rows under the college's own
  code: the program records add AP (92), N (30) or NAP (8) to it (AP AC 701 is live as AC 701, N ESL 901 as ESL 901,
  NAPPRE901 as PRE 901), and the course key does not join them, so the Commons counts 791 of 1,093 where 921 hold
  SLOs. The other 172 have no Active row in Palomar's outline list (59 carpentry apprenticeship, 8 more
  apprenticeship, 105 credit courses led by MUS 28 and ART 22). The same live read found City College of San
  Francisco's Fire Science and Physical Science rows live under a code that lost its first letter (F SC 106 as
  SC 106): 28 courses.
- **#5331, the credential watch for Dec 23 (step 10).** Seven issuers read: Amazon Web Services, IBM, Salesforce,
  GIAC, IAPP, Anthropic and Microsoft. One added: IBM Certified DataStax for Apache Cassandra v5.0 Developer -
  Associate, with its skills (catalog 7,512 to 7,513). Oracle gave an empty reply three times and is under
  `_issuers_unread` (tried again from Dec 30). Microsoft's page for SC-730 still says it will not be released, so the
  row's `retired` stands. No material event.
- **Steps 6 to 9** (live read 06:24Z): no to-do marked done since Dec 22; no Exhibits-tab rule and no re-analysis
  request open; the same six Library records read `requested`. Four of them, started Dec 12 to 16, have had no draft
  and no stated reason; the hunt row below asks Sam which way drafts them.
- **The vault note:** none. A night firing writes no vault note since 2026-12-19 (the vault's rule, memory Phase 1);
  this section is the record.

### Hunt rows

Added 6, closed 2, rechecked 1 (`kb/reference/area_hunt_seeds.json`, through `kb/hunt_rows.py`; 223 rows).

| Row | Owner | Recheck | What |
|---|---|---|---|
| `hunt-courses-palomar-coci-prefix-codes-counted-missing-s866n` | Sky (Courses) | Dec 24 | 130 Palomar courses hold SLOs under a code without the AP, N or NAP prefix; a course-key alias, with a second reader |
| `hunt-courses-palomar-172-codes-not-active-in-outline-list-s866n` | Sky (Courses) | Dec 30 | 172 Palomar codes have no Active outline row; the Historical rows are unread |
| `hunt-courses-ccsf-outline-codes-lost-first-letter-s866n` | Sky (Courses) | Dec 24 | 28 City College of San Francisco courses are live under a cut code (F SC 106 as SC 106) |
| `hunt-courses-orange-coast-36-codes-404-at-both-addresses-s866n` | Sky (Courses) | Dec 30 | 36 codes answer 404 at both addresses; the queue still offers the reread |
| `hunt-courses-orange-coast-five-slo-blocks-live-twice-s866n` | Sky (Courses) | Dec 24 | five courses hold two SLO blocks from one read; a guarded delete is owed |
| `hunt-library-four-december-requests-not-drafted-s866n` | Sam | Dec 24 | four Library records wait for a draft; the default is the person's *Make the draft* |

Closed: `hunt-courses-palomar-active-codes-no-outline-carries-s851` (its split is done, above) and
`hunt-courses-orange-coast-outline-404s-s821n` (the reread loaded). Rechecked:
`hunt-courses-coast-district-outline-404s-s821n` to Dec 24, with the `--dry` warning.

`cpl_memory` rows: `m-orange-coast-new-only-reread-loaded-s866n`, `f-palomar-302-split-prefix-130-not-active-172-s866n`,
`p-cccd-load-reposts-reparsed-blocks-twice-s866n`.

**For the next firing.** 1. #5330, #5331, #5332 and #5333 merge on their checks; then close #5326 with a pointer to
#5330 if this firing could not. 2. Golden West's new-only reread at `/golden-west/courses/<code>/` is the next UTC
day's full read (from 00:00Z Dec 24), with `--dry` before its load. 3. Thursday's rotation, 06:12Z Dec 25: American
River, Diablo Valley, Los Medanos, Southwestern. 4. The credential watch for Dec 24 retries EC-Council, OpenAI and
Meta.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 06:12-06:45 UTC. Collected: 110/0 rows; outline rows 110. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 6.

**The 07:12Z firing.** No session was live: no PR was open, the 06:12Z firing had released its lock, and #5326 was
closed with its pointer to #5330. Not the night's first firing. Lock `S866n 2026-12-23T07:12Z`, released at the end.
COBIx's newest comment on #3358 is still the misfiled-subjects read of Dec 22 04:52Z. #5330, #5331, #5332 and #5333
had merged.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 23 06:41Z, 30 more waiting on a
reader change; no rotation capture until 06:12Z Dec 25; the UTC day's one full outline read and one index were used
by the 06:12Z firing). With the queue quiet, the firing built the loader's side of last hour's Orange Coast row.

- **#5334, the course outcomes load holds a re-parsed block and names it on the receipt (high-risk by path: a
  data-write apply path; waiting on COBIx).** Before it posts, `kb/_course_outcomes_load.py` reads `course_outcomes`
  for the read runs it carries (Range pages of 1,000) and holds a block whose college, course, kind, page and read
  run are live under a text the load no longer files. The receipt gains `reparsed_held` and `reparsed_held_rows`,
  each with the live ids. A reread's new read run is never held; a table read that fails stops the load with nothing
  posted. It writes no data and deletes nothing.
- **Checked.** A replay on the filed Coast reads against the table as it stood before load 51266654355 holds exactly
  the five (FILM A210, KIN A247, ENGL A152H, KIN A206, KIN A284). Live SELECT 07:19Z: those five are the only keys
  in the whole table holding two rows of one read run, so the rule holds no block of any other load to date.
  `tests/course_outcomes_load_test.py` 32 of 32, the objectives standing test 30 of 30.
- **Still owed on that row:** the guarded delete of ids 12891, 13035, 14348, 14552 and 14566, with a backup of the
  rows, through its own reviewed PR.
- **Steps 6 to 10:** read at 06:24Z by the last firing and not read again.

Hunt rows: added 0, closed 0, rechecked 3 (`hunt-courses-orange-coast-five-slo-blocks-live-twice-s866n` and
`hunt-courses-coast-district-outline-404s-s821n` to Dec 24, each naming #5334;
`hunt-courses-reread-repeats-loaded-read` to Dec 30, looked at and not built). One `cpl_memory` row:
`d-outcomes-load-holds-reparsed-block-s866n`. The docs lint ran (see this PR).

**For the next firing.** 1. #5334: COBIx's verdict (about 09:00Z or 13:00Z), then the merge workflow. 2. Golden
West's new-only reread from 00:00Z Dec 24: if #5334 has merged, read the receipt's `reparsed_held`; if it has not,
`--dry` before the load. 3. Thursday's rotation, 06:12Z Dec 25. 4. The credential watch for Dec 24.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 07:12-07:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #5334 @ 3fb22855. Hunt rows added: 0.

**The 08:12Z firing.** No session was live: no PR was open, and the newest activity was the 07:12Z firing's own
merges (#5334 at 07:43Z, #5335 at 07:47Z), with its lock released. Not the night's first firing. Lock
`S867n 2026-12-23T08:12Z` (named for the handoff's number by mistake; the run is S866n), released at the end.
COBIx's newest comment on #3358 is still the misfiled-subjects read of Dec 22 04:52Z. #5334 merged on COBIx's
No blockers of 07:38Z.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 23 06:41Z, 30 more waiting on a
reader change; no rotation capture until 06:12Z Dec 25; the UTC day's one full outline read and one index were used
by the 06:12Z firing). With the queue quiet, the firing took COBIx's note on #5334 and four hunt rows due today.

- **#5336, the course outcomes load reads the page past the last live row as empty (high-risk by path: a data-write
  apply path; waiting on COBIx).** COBIx's non-blocking note on #5334: when the live rows of a batch of read runs are
  an exact multiple of 1,000, PostgREST answers HTTP 416 on the trailing page and the load refused with exit 2.
  `_get_page` now returns an empty page there, as `kb/_apply_left_map.py` does; a 416 on the first page and every
  other error still raise, so the load still posts nothing. `tests/course_outcomes_load_test.py` 33 of 33, the
  objectives standing test 30 of 30. It writes no data.
- **Long Beach City College's seven common-numbered 404s are read and live under the spaced code.** The program
  records name ANTHC 1001, BIOLC 1001, SOCIC 1000 and their H and L forms; read 47279910629 answered 200 at
  ANTH C1001, BIOL C1001 and SOCI C1000 and theirs, and a live SELECT at 08:18Z finds an SLO row and an objective row
  for each of the seven. Reread 49326428411 asked for the closed-up codes again and got 404s, so the outline queue
  counts seven courses missing that hold SLOs. This is the course-key gap of the Palomar prefix row
  (`hunt-courses-palomar-coci-prefix-codes-counted-missing-s866n`); its alias should carry these seven.
- **Three outline rows were not read again.** The sandbox cannot reach `catalog.foothill.edu` or
  `lbcc-public.courseleaf.com` (the session's network settings refuse both hosts), and the day's runner slots were
  used. Foothill's 20, Diablo Valley's 39 and Santiago Canyon's two read "outcome not recorded" and move to Dec 26;
  Diablo Valley's 39 codes are compared with Thursday's rotation capture of its 2026-27 catalog.
- **Steps 5 to 9** (live read 08:18Z): no to-do marked done since Dec 22; the same six Library records read
  `requested`, the newest of Dec 16; no Library request changed since Dec 22 15:43Z. Step 10 was done at 06:12Z.
- **Not rechecked:** 140 other hunt rows carry a recheck date of today or earlier
  (`hunt-hunt-rows-167-past-their-recheck-date-s847n` holds that count; 144 at this firing's start).

Hunt rows: added 0, closed 0, rechecked 4 (`hunt-courses-lbcc-404-pages` to Dec 30;
`hunt-courses-foothill-404-pages`, `hunt-courses-diablo-valley-39-empty-pages-s812n` and
`hunt-courses-santiago-canyon-outline-host` to Dec 26). One `cpl_memory` row:
`f-lbcc-seven-common-numbered-404s-live-under-spaced-code-s866n`. The docs lint ran (see this PR).

**For the next firing.** 1. #5336: COBIx's verdict (about 09:00Z or 13:00Z), then the merge workflow. 2. Golden
West's new-only reread from 00:00Z Dec 24; read the receipt's `reparsed_held` (#5334 is merged). 3. Thursday's
rotation, 06:12Z Dec 25. 4. The credential watch for Dec 24. 5. The course-key alias for Palomar's 130, City College
of San Francisco's 28 and Long Beach's seven, with a second reader.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 08:12-08:30 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #5336 @ fea52a7c. Hunt rows added: 0.

**The 09:12Z firing.** No session was live: #5336 was the one open PR, last touched at 08:39Z by the 08:12Z firing,
whose lock was released. Not the night's first firing. Lock `S867n 2026-12-23T09:12Z` (the same slip as the last
firing's: named for the handoff's number; the run is S866n), released at the end. COBIx's newest comment on #3358 is
still the misfiled-subjects read of Dec 22 04:52Z; it has not yet read #5336.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 23 06:41Z, 30 more waiting on a
reader change; no rotation capture until 06:12Z Dec 25; the UTC day's one full outline read and one index were used
by the 06:12Z firing). With the queue quiet, the firing built the two fixes the night's hunt rows named and read a
third to its cause. One second reader ran on the matcher change; no worker agent ran.

- **#5338, the guarded delete of Orange Coast's five old SLO blocks (a migration with its apply; waiting on
  COBIx).** Ids 12891, 13035, 14348, 14552 and 14566 are the Nov 9 blocks that end in a stray "." item. The file
  pairs each with its corrected row (167779, 167923, 169236, 169440, 169454) and deletes only when the old row is the
  new row plus that last item; otherwise it raises. A read-only run of the guard at 09:16Z counted 5 of 5, and the
  runner's `--dry` passes with `declared-rows 5`. The undo re-inserts the five rows as read at 09:16Z (under new ids:
  the id column is generated; the backup table keeps the old ones). **Done means live:** after the merge,
  `supabase-migrate.yml` applies it from `main`; the next firing records the run id and one live SELECT (0 old ids,
  5 new) and closes `hunt-courses-orange-coast-five-slo-blocks-live-twice-s866n`.
- **#5339, the course key joins Palomar's AP, N and NAP program codes to their outlines (label `cobix-review`;
  waiting on COBIx).** `kb/course_key.py` `prefix_aliases()` joins a listed college's prefixed program code to the
  outline that carries it without the prefix, only when no outline carries the full code, no Active course owns the
  rest and no second code lands there; `PREFIX_SQL` mirrors it in the harvest row. Read-only live runs, 09:21Z to
  09:27Z: Palomar's SLO courses on Active programs go from 791 to 921 of 1,093 (AP 92, N 30, NAP 8), statewide from
  63,716 to 63,846, and program courses stay 88,735. The harvest SQL took 49 seconds with the joined keys inlined
  and 21 with `crk` materialized, so it is materialized. It writes no data.
- **Long Beach's seven need no alias: a correction to the 08:12Z section.** ANTHC 1001 and ANTH C1001 share the
  course key (spaces removed), and a live read at 09:18Z finds all seven Active-program codes counted as holding
  SLOs. The reread still asks the closed-up address and gets 404s; that stays on `hunt-courses-lbcc-404-pages`.
  So item 5 of the last firing's list is Palomar's 130 only (#5339), and City College of San Francisco's 28 are the
  row below.
- **City College of San Francisco's cut codes are the index's, read to the line.** `norm_code()` in
  `kb/_course_outline_index.py` matches `CODE`, whose subject is one run of letters, so `F SC 106` keys as `SC 106`
  and `P SC 11L` as `SC 11L`, and a subject whose last part is one letter returns nothing (`O H 50`, `TH A 30`,
  `LI S 10`, `R E 181`, `R F 101`, `PE A 100`). The college's Active programs name all eight two-part subjects, so
  the affected count is wider than 28 and is measured again with the fix. The fix changes shared reader code, so
  it is its own PR with a second reader, then the guarded update of the live codes. Not built this firing.
- **Steps 5 to 9** (live read 09:30Z): no to-do marked done since Dec 22; the same six Library records read
  `requested`; no Library record changed since Dec 22 15:43Z; the one Exhibits-tab rule request has its built row.
  Step 10 was done at 06:12Z.

Hunt rows: added 0, closed 0, rechecked 4 (`hunt-courses-orange-coast-five-slo-blocks-live-twice-s866n` and
`hunt-courses-palomar-coci-prefix-codes-counted-missing-s866n` to Dec 24, naming #5338 and #5339;
`hunt-courses-ccsf-outline-codes-lost-first-letter-s866n` to Dec 24 with the cause;
`hunt-courses-lbcc-404-pages`, still Dec 30, with the correction). Three `cpl_memory` rows:
`d-palomar-prefix-alias-in-course-key-s866n`, `m-orange-coast-five-old-slo-blocks-guarded-delete-s866n`,
`f-lbcc-seven-already-join-on-course-key-s866n`. The docs lint ran: only its standing counts (122 heavy vault paths,
8 oversized documents), nothing from this firing.

**The second reader on #5339: merge, four minor findings.** It ran the harvest SQL on a scratch Postgres and
the Python rule on 1,500 random colleges with no difference, and found 134 of 139 AP and N joins in Palomar's
course file carry identical titles (the other five are noncredit retitles; the eight NAP codes are not in that
file). Fixed in the PR: the docstring now states the one gap (N MATH 15 would join a credit MATH 15 that holds an
outline and sits on no Active program; none is live). Follow-ups, one PR, kept on the Palomar hunt row:
`cpl_pathways.js` (the college status line and `outcomeIndex`) and `kb/_build_adopt_align.py` match without the
alias, so Pathways will show Palomar lower than the Commons; the SQL test restates the string; the title recall
should be a test.

**For the next firing.** 1. #5336, #5338 and #5339: COBIx's verdict (about 13:00Z), then the merge workflow. After
#5338 merges, record the migrate run id and the live SELECT, and close its hunt row. 2. Golden West's new-only
reread from 00:00Z Dec 24; read the receipt's `reparsed_held`. 3. Thursday's rotation, 06:12Z Dec 25. 4. The
credential watch for Dec 24. 5. The follow-up PR to #5339 (Pathways and the two tests). 6. The index's two-part
subject fix for City College of San Francisco, with a second reader.

**Let go:** no PR subscription, check-in or artifact watch was made. The second reader reported once and is done.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 09:12-09:50 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #5336 @ fea52a7c, #5338 @ 7137a728, #5339 @ ba6eeeb2. Hunt rows added: 0.

**The 10:12Z firing.** No session was live: no PR was open and the 09:12Z firing had released its lock. Not the
night's first firing. Lock `S866n 2026-12-23T10:12Z`, released at the end. COBIx's newest comment on #3358 is still
the misfiled-subjects read of Dec 22 04:52Z. #5336, #5338, #5339 and #5340 had merged.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 23 06:41Z, 30 more waiting on a
reader change; no rotation capture until 06:12Z Dec 25; the UTC day's one full outline read and one index were used
by the 06:12Z firing). With the queue quiet, the firing closed #5338 on live data and built the index fix the last
firing read to its cause. One second reader ran; no worker agent ran.

- **#5338 is live.** `supabase-migrate.yml` run 51300626359 applied the guarded delete from `main` (success). Live
  SELECT 10:14Z: 0 of the old ids 12891, 13035, 14348, 14552 and 14566, and 5 of the new ids 167779, 167923, 169236,
  169440 and 169454. `hunt-courses-orange-coast-five-slo-blocks-live-twice-s866n` is closed.
- **#5341, the outline index keys a two-part subject whole for City College of San Francisco (low-risk by path;
  ready, merges on its `test`).** `norm_code()` and its callers in `kb/_course_outline_index.py` take the college's
  two-part subjects, read from its own loaded records and only for a college in `TWO_PART_COLLEGES` (one today). An
  index built so carries `two_part_subjects`, and `kb/_course_outcomes_read.py` keys the records with the list its
  index carries, so every filed index and every other college key as before. Local run: the college's record codes
  go from 1,486 to 1,577; the 30 cut codes (28 F SC, 2 P SC) become full codes and 91 that had no key gain one
  (TH A 29, O H 18, R F 18, PE A 16, R E 10). A separator must stand before the number, so a common-numbered
  ARTH C1100 stays ARTH C1100. It writes no data.
- **The cut is live at two colleges, not statewide (live read 10:17Z).** Over every college's Active-program courses
  whose code holds two words before the number, outline rows are live only under the code without its first word at
  City College of San Francisco (28), Chabot (16) and Palomar (122, the prefix rule of #5339). The Los Angeles
  district, Santa Monica, Foothill and De Anza join under the full code. Chabot's is a second shape, a number that
  starts with letters (DANC BAL1 is live as BAL 1, PEAC AQA1 as AQA 1, read 44472580748); #5341 does not cover it and
  it has its own hunt row.
- **The Pathways follow-up to #5339 was looked at and not built.** `cpl_pathways.js` reads a college's outline codes
  and has no Active-course list beside them, so a prefix join there cannot keep the rule's third guard (no Active
  course owns the rest). It needs that list first; it stays on the Palomar hunt row.
- **Steps 5 to 10:** read at 09:30Z by the last firing and not read again.

**The second reader on #5341: merge after two fixes, both on the head (928f5b11).** It compared both versions over
118 colleges (212,162 codes, 257,199 synthetic rows through `row_code`) with no difference, and found the 121 changed
codes at the college correct with no collision. Fixed: `tests/ccsf_outcomes_only_test.py`'s two stubs take the new
argument (the test crashed), and `tests/course_outcomes_read_test.py` now guards the read's half and `write_index`'s
mark (it fails with the read's change removed). Its third finding sets the order of the data step: **re-key the live
rows under SC codes first**, since a new-only reread of a fresh index asks 31 courses, 30 of them already read under
SC codes, and the load would put F SC rows beside them. Minor, not fixed: `scripts/next_slo_colleges.py` line 603
counts the college's courses without the subjects (1,486, display only).

Hunt rows: added 1 (`hunt-courses-chabot-lettered-numbers-live-under-cut-code-s866n`, Sky (Courses), Dec 30), closed
1 (the Orange Coast row above), rechecked 2 (`hunt-courses-ccsf-outline-codes-lost-first-letter-s866n` to Dec 24 with
#5341 and the order; `hunt-courses-palomar-coci-prefix-codes-counted-missing-s866n` to Dec 24 with the follow-up).
Three `cpl_memory` rows: `d-outline-index-two-part-subjects-per-college-s866n`,
`f-cut-code-live-rows-ccsf-28-chabot-16-no-third-college-s866n`,
`m-orange-coast-five-old-slo-blocks-deleted-live-s866n`. The docs lint ran: only its standing counts (122 heavy
vault paths, 8 oversized documents).

**For the next firing.** 1. #5341 merges on its `test`. 2. City College of San Francisco, in order: the guarded
re-key of the live SC rows (its own reviewed PR), then a fresh index (a preparation run from 00:00Z Dec 24), then
the new-only reread with `--dry` before the load. 3. Golden West's new-only reread from 00:00Z Dec 24; read the
receipt's `reparsed_held`. 4. Thursday's rotation, 06:12Z Dec 25. 5. The credential watch for Dec 24. 6. Chabot's
lettered numbers in the index, with a second reader.

**Let go:** no PR subscription, check-in or artifact watch was made. The second reader reported once and is done.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 10:12-10:35 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 1.

**The 11:12Z firing.** No session was live: no PR was open and the 10:12Z firing had released its lock. Not the
night's first firing. Lock `S866n 2026-12-23T11:12Z`, released at the end. COBIx's newest comment on #3358 is still
the misfiled-subjects read of Dec 22 04:52Z. #5341 and #5342 had merged.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 23 06:41Z, 30 more waiting on a
reader change; no rotation capture until 06:12Z Dec 25; the UTC day's one full outline read and one index were used
by the 06:12Z firing). With the queue quiet, the firing built the first step of the last firing's order for City
College of San Francisco. One second reader ran; no worker agent ran.

- **#5343, the guarded re-key of City College of San Francisco's 30 live SLO rows (high-risk by path: a migration
  with its apply; waiting on COBIx).** `SC 106` becomes `F SC 106` on 28 Fire Science rows and `SC 11` becomes
  `P SC 11` on two Physical Science rows; `course_code` only, nothing inserted or deleted. The guard wants the 30
  listed ids, each under its cut code, read run and fingerprint, no other row of the college under an `SC ` code and
  no row already at a full code. Live guard, read-only, 11:22Z: 30 of 30, 0 taken. Undo: the `_rollback.sql` beside
  it and the runner's backup table.
- **How the 30 were mapped.** The college's loaded program records print exactly 30 codes under F SC and P SC and no
  number under both. A live read at 11:20Z finds 28 of the 30 titles under the full code in `coci_program_courses`;
  F SC 120 and F SC 125 (Incident Command System 300 and 400) are not in that table and rest on the program records.
- **The plan file keeps the move.** `kb/course_outcomes/ccsf/code_rekey_plan_s866n.json` is read by the loader (the
  De Anza road of S781n), so a later load of host `ccsf` posts the full code; `moved()` adds no confidence where the
  plan names none. `filed_with_outcomes()` in the reader holds a moved course under both codes, so a new-only reread
  of a fresh index asks for none of the 30 again and the filed index asks as before.
  `tests/ccsf_code_rekey_s866n_test.py` 19 of 19, in `js-tests.yml`.
- **Steps 5 to 10:** read at 09:30Z by the 09:12Z firing and not read again.

**The second reader on #5343: merge and apply, with two small fixes, both on the head.** It ran the migration through
the runner's wrapper on a scratch Postgres: the forward file changed exactly 30 rows and backed up 30, raised and
left the table unchanged on six broken cases (a 31st SC row, a taken full code, a missing row, a changed
fingerprint, a row turned objective, a second run), and the rollback restored the table. Over all 78 host folders
the loader differs only at `ccsf` (1,428 rows both ways, 30 changed, `course_code` only); the outline queue prints
the same on both trees; a simulated later load adds no row beside a moved one and holds none. Fixed: the rollback's
header now says the runner refuses the file when a later change leaves fewer than 30 rows to restore, and the test
asserts the guard's clauses (21 of 21). The live counts and titles are this firing's own reads.

Hunt rows: added 0, closed 0, rechecked 1 (`hunt-courses-ccsf-outline-codes-lost-first-letter-s866n` to Dec 24,
naming #5343 and the order). One `cpl_memory` row: `d-ccsf-two-part-subject-live-rekey-s866n`. The docs lint ran:
only its standing counts (122 heavy vault paths, 8 oversized documents).

**For the next firing.** 1. #5343: COBIx's verdict (about 13:00Z), then the merge workflow; after it merges, record
the migrate run id and the live SELECT (expect 30 rows under F SC or P SC and 0 under `SC `). 2. City College of
San Francisco, after that: a fresh index (a preparation run from 00:00Z Dec 24), then the new-only reread with
`--dry` before the load. 3. Golden West's new-only reread from 00:00Z Dec 24; read the receipt's `reparsed_held`.
4. Thursday's rotation, 06:12Z Dec 25. 5. The credential watch for Dec 24. 6. Chabot's lettered numbers in the
index, with a second reader.

**Let go:** no PR subscription, check-in or artifact watch was made. The second reader reported once and is done.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 11:12-11:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #5343 @ its head (this section rides in it; the sha is on #3358). Hunt rows added: 0.

**The 12:12Z firing.** No session was live: no PR was open and the 11:12Z firing had released its lock at 11:51Z.
Not the night's first firing. Lock `S866n 2026-12-23T12:12Z`, released at the end. COBIx's newest comment on #3358
is still the misfiled-subjects read of Dec 22 04:52Z. #5343 had merged at 11:51Z.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 23 06:41Z, 30 more waiting on a
reader change; no rotation capture until 06:12Z Dec 25; the UTC day's one full outline read and one index were used
by the 06:12Z firing). With the queue quiet, the firing closed #5343 on live data and built the data step of the
Chabot row. One second reader ran; no worker agent ran.

- **#5343 is live.** `supabase-migrate.yml` run 51325315057 applied the guarded update from `main` (success). Live
  SELECT 12:14Z: 0 rows of City College of San Francisco under an `SC ` code, 30 under F SC or P SC, and all 30
  planned ids at their full code. The hunt row stays open for the fresh index and the new-only reread.
- **#5344, the guarded re-key of Chabot's 68 live outline rows (high-risk by path: a migration with its apply;
  waiting on COBIx).** `AQA 1` becomes `PEAC AQA1`, `BB 13` becomes `ATHL BB13` and `BAL 1` becomes `DANC BAL1`:
  34 courses (12 ATHL, 1 DANC, 21 PEAC), an SLO row and an objective row each, all of read 44472580748;
  `course_code` only, nothing inserted or deleted. The guard wants the 68 listed ids, each under its cut code, kind
  and fingerprint, no other row of the college under a planned cut code and no row already at a full code. Live
  read 12:17Z: the 68 rows equal the plan by an md5 digest over id, code, kind, fingerprint, read run and source
  system, and 0 rows sit at a full code. Undo: the `_rollback.sql` beside it and the runner's backup table.
- **The count is 34 courses, not the 16 of the 10:17Z read.** The college's loaded program records print exactly 34
  codes whose number starts with letters, each reads as a different cut code, and `coci_program_courses` holds all
  34 under the full code with the live row's title.
- **The plan file keeps the move.** `kb/course_outcomes/chabot/code_rekey_plan_s866n.json` is read by the loader
  and the reader as City College of San Francisco's is (#5343), so a later load of host `chabot` posts the full
  code and a new-only reread asks for none of the 34 again. `tests/chabot_code_rekey_s866n_test.py` 20 of 20, in
  `js-tests.yml`. No reader code changes.
- **The index's own fix for Chabot is not built, and the hunt row says why.** No filed index or read keeps the
  host's subject and number fields for these rows, and the sandbox cannot reach `chabot.curriqunet.com` (the
  session's network settings refuse the host), so the fix waits for a row printed by a runner's preparation run.
  With the plan file in place it matters only for a lettered course the records add later.
- **Steps 5 to 10:** the Library read again at 12:20Z (the same six records read `requested`; no record changed
  since Dec 22 15:43Z); the rest as read at 09:30Z.

**The second reader on #5344: fix first, then merge and apply; the fixes are on the head.** It ran the migration
through the runner's wrapper on a scratch Postgres: the forward file changed exactly 68 rows and backed up 68,
raised and left the table unchanged on every broken case (an extra cut row, a taken full code, a missing row, a
changed fingerprint, a swapped kind, a changed read run, a second run), and the rollback restored the table. Over
all 78 host folders the loader differs only at `chabot` (68 of 2,026 rows, `course_code` only); the outline queue
prints the same on both trees; a new-only reread of the filed index asks for none of the 34. **Its one major
finding: FT 1 is two courses.** Chabot's index holds Intercollegiate Football (outline 7150, ATHL FT1) and Fire
Technology's Principles of Emergency Services (outline 8924) under FT 1, and five program records print FT 1 bare.
The two live rows are football's, so the SQL stands; the plan would have filed a later read of 8924 as ATHL FT1.
Fixed: the FT 1 entry carries `only_course_id` 7150, and `moved()` in the loader and `filed_with_outcomes()` in the
reader honor it (so both files are in this PR after all). Also fixed: the rollback's read-back comment, and the
test now pins each clause's college, the source system, the raise and the direction of each `set` (24 of 24).
Not fixed, noted: `kb/_mid_outcomes_compare.py` re-keys only De Anza when it reads committed files (the workflow
reads live); and **no load of host `chabot` between the merge and the apply** (`.load` names `cccd` today).

Hunt rows: added 0, closed 0, rechecked 2 (`hunt-courses-ccsf-outline-codes-lost-first-letter-s866n` to Dec 24 with
the live result and what is left; `hunt-courses-chabot-lettered-numbers-live-under-cut-code-s866n` to Dec 24 with
the wider count, #5344 and why the index fix waits). Two `cpl_memory` rows:
`m-ccsf-two-part-subject-rekey-live-s866n`, `d-chabot-lettered-number-live-rekey-s866n`. The docs lint ran: only
its standing counts (122 heavy vault paths, 8 oversized documents).

**For the next firing.** 1. #5344: COBIx's verdict (about 13:00Z), then the merge workflow; after it merges, record
the migrate run id and the live SELECT (expect 68 rows of Chabot under ATHL, DANC or PEAC lettered codes and 0 of
the 68 ids under a cut code). 2. City College of San Francisco: a fresh index (a preparation run from 00:00Z
Dec 24), then the new-only reread with `--dry` before the load. 3. Golden West's new-only reread from 00:00Z
Dec 24; read the receipt's `reparsed_held`. 4. Thursday's rotation, 06:12Z Dec 25. 5. The credential watch for
Dec 24. 6. Chabot's index fix, from a row a runner's preparation run prints.

**Let go:** no PR subscription, check-in or artifact watch was made. The second reader reported once and is done.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 12:12-12:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #5344 @ its head (this section rides in it; the sha is on #3358). Hunt rows added: 0.

**The 13:12Z firing.** No session was live: no PR was open and the 12:12Z firing had released its lock. Not the
night's first firing. Lock `S866n 2026-12-23T13:12Z`, released at the end. COBIx's newest comment on #3358 is still
the misfiled-subjects read of Dec 22 04:52Z. #5344 had merged at 12:50Z on COBIx's read of its head (12:33Z).

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 23 06:41Z, 30 more waiting on a
reader change; no rotation capture until 06:12Z Dec 25; the UTC day's one full outline read and one index were used
by the 06:12Z firing). The firing closed #5344 on live data and built nothing new. No worker agent and no second
reader ran.

- **#5344 is live.** `supabase-migrate.yml` run 51336476676 applied the guarded update from `main` (success; the
  receipt reads 68 updated). Live SELECT 13:13Z: all 68 planned ids sit under an ATHL, DANC or PEAC lettered code
  (34 codes), 0 sit under a cut code, and the backup table `course_outcomes_backup_m20261223125233` holds 68 rows.
  No load of host `chabot` ran between the merge and the apply.
- **Steps 5 to 10** (live read 13:13Z): no to-do marked done since Dec 22; the same six Library records read
  `requested`, the newest of Dec 16. The rest as read at 09:30Z.

Hunt rows: added 0, closed 0, rechecked 1 (`hunt-courses-chabot-lettered-numbers-live-under-cut-code-s866n` to
Dec 30 with the live result; the index's own fix is what is left on it). One `cpl_memory` row:
`m-chabot-lettered-number-rekey-live-s866n`. The docs lint ran: only its standing counts (122 heavy vault paths,
8 oversized documents).

**For the next firing.** 1. City College of San Francisco: a fresh index (a preparation run from 00:00Z Dec 24),
then the new-only reread with `--dry` before the load. 2. Golden West's new-only reread from 00:00Z Dec 24; read
the receipt's `reparsed_held`. 3. Thursday's rotation, 06:12Z Dec 25. 4. The credential watch for Dec 24.
5. Chabot's index fix, from a row a runner's preparation run prints. 6. Item 2 at the top of this handoff (the lane
files, the lessons, the INDEX line and `kb/status/subjects.json`) is still owed by Sky 867.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 13:12-13:25 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0.

**The 14:12Z firing.** No session was live: no PR was open and the 13:12Z firing had released its lock. Not the
night's first firing (today's dashboard run succeeded at 13:52Z). Lock `S867n 2026-12-23T14:12Z` (named 867 by
mistake before the handoff was read; this firing is S866n), released at the end. COBIx's newest comment on #3358 is
still the misfiled-subjects read of Dec 22 04:52Z. No tracker PR was open to dispose of; `main` is green.

Mode: one session, tail mode (3 programs ready against a floor of 25, census of Dec 23 06:41Z; no rotation capture
until 06:12Z Dec 25; the UTC day's one full outline read and one index were used by the 06:12Z firing; the queue's
next preparation run is San Jose City College, from 00:00Z Dec 24). Nothing on the last firing's list is due before
00:00Z Dec 24, so this firing built nothing. No worker agent and no second reader ran.

- **Steps 5 to 10** (live read 14:14Z): no to-do marked done since Dec 22; the same six Library records read
  `requested`; no Exhibits-tab rule and no re-analysis request open.
- **Found: the vault holds 74 open pull requests** (read about 14:16Z, each file list compared with the vault's
  main). They were opened 2026-07-07 to 2026-12-03, 50 of them in November, and 69 are drafts. 47 add exactly one
  session note that main does not hold (#901, #896, #895), 3 hold only files main already has (#700), and 24 change
  more than one file (#18 touches `CLAUDE.md`). All predate the auto-merge rule of 2026-12-03, which has worked
  since (#1088 to #1092). No rule lets a night run merge a pull request another session opened, so none was merged.

Hunt rows: added 1 (`hunt-queue-vault-74-open-prs-47-session-notes-not-on-main-s866n`, owner Sam, recheck Dec 24;
the default: the day session merges the 47 as they stand, closes the 3 with a pointer and lists the 24 for Sam).
One `cpl_memory` row: `f-vault-74-open-prs-47-session-notes-not-on-main-s866n`. The docs lint ran: only its
standing counts (122 heavy vault paths, 8 oversized documents).

**For the next firing.** The 13:12Z firing's list stands as written. This handoff is near 48,000 bytes: the next
night section goes in `docs/session_866n_2026-12-23.md` (or the next date's file) with one pointer line here.

**Let go:** no PR subscription, check-in or artifact watch was made.

Mode: single (3 programs ready, floor 25; 0 captures, 0 paid reads). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 14:12-14:30 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 1.
