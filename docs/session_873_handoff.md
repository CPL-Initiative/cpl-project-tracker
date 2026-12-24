---
title: "Session 873 handoff (written by Sky 872)"
tags: [handoff, session]
superseded: true
superseded_by: session_874_handoff.md
---

# Session 873 handoff (from Sky 872, 2026-12-24)

You are Sky 873. This was a FULL checkpoint, run at the c1 WARN line. Not moved, so not touched: the Pipeline tab, both
READMEs, the Roadmap rows, `kb/status/program-requirements.json` (no Program Requirements work). No KB note was added;
the lessons are in `docs/commons_lessons.md`, *Sky 872*.

Spend: not available; 2026-12-23T23:00Z to the checkpoint.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`; act on each new
   `<!-- cobix -->` comment. Clone with `git clone --filter=blob:none` (or `--depth=1`), never in full. In a shallow
   clone fetch branches by name.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order:** #5364, then this checkpoint, then the three branches below, each opened only after the one before it
   merges.
5. **Open every reply with the first line of `python3 kb/_context_budget.py`, word for word.**

## Sam's words
None new this session; COBIx's message of 4:03 PM PT on the three pull requests was already done when it arrived. **Items 110 to 114 were shown to Sam in S871 and wait on their answer:** 110 ELEC M9018 to Industrial Safety
(also Health and Safety: Noncredit) · 111 PUBS M1021 to Court Interpreting (also Foreign Languages) · 112 AUTB M1068 stays
Auto Body Technology (also Insurance) · 113 CDEV M1196 to Psychology (also Education, and Child Development/Early
Childhood Education) · 114 EMST M1078 to Fire Technology (also Environmental Technologies). The answer goes in
`kb/reference/misfile_rulings.json` in the shape of its last row, with a `cpl_memory` row. 109 of 130 are ruled.

## What shipped
- **#5355 and #5361, merged:** the Sky 868 and Sky 870 checkpoints. Both conflicted with `main`; `main` was merged in, both
  sides' content was kept, and the generated files were rebuilt.
- **#5364, open, COBIx's No blockers on `310058ea`:** item 11, second PR. Two fixes: its progress test named the old
  addresses, and two test files ran one check under their recorded count. `fast` was still running at 00:35Z.
- **Three branches, pushed, no PR yet** because each holds the commits of the one before it:

| Order | Branch | Head | What it does |
|---|---|---|---|
| 1 | `claude/exhibits-renames-to-list-s871` | `aff4e88c` | *Waiting for a rename* and *Renamed titles* on the Commons Exhibits list |
| 2 | `claude/exhibits-details-fields-s872` | `539b6be9` | A waiting title's Details shows its courses, MAP exhibits and a possible duplicate; Teach a rule is in the Rules view |
| 3 | `claude/exhibits-review-code-out-s872` | `372ec713` | The old Review code leaves `exhibits.js` (about 6,900 lines to 4,060), with the six test files that covered only it |

  Checked: the affected JS tests on branches 1 and 3 (63 and 57 files, no failure, none under its recorded count), the four
  test files branch 2 changes, and the List, Queue, Progress and Rules views in the accessibility run on branch 3.
  Branch 3 also passes on rebuilt status figures (57 files, and 200 of 200 builder checks).
  **Not checked:** the Details card in the accessibility run. A target for it did not finish: the seeded page reads its files before the seed answers them, so the waiting title never opened.
  Screenshots of Details with real data looked right.

## Next, in order
1. **Land #5364.** If `test` fails, fix it on its branch. If the workflow holds it, post "Ready for COBIx review on
   <head SHA>". Then open `#commons/lists/exhibits/titles`, `/look` and an old `#exhibits/held` link on the live site:
   `/titles` should open on the waiting titles with their count, not on every title.
2. **Open branch 1.** `git rebase --onto origin/main 310058ea claude/exhibits-renames-to-list-s871`, run
   `tests/canonical_lists_exhibits.test.js`, `tests/exhibits.test.js`, `tests/exhibit_progress.test.js` and
   `tests/commons_status_build_test.py`, push with a lease, open it. It changes `kb/_build_commons_status.py`, so it is
   high-risk: post the Ready line once `test` passes.
3. **Then branch 2** (`git rebase --onto origin/main aff4e88c`), **then branch 3** (`--onto origin/main 539b6be9`), the
   same way. Add the Details accessibility target on branch 2 if the seed can answer the files before the page loads.
4. **Items 12 to 15 of `docs/reference/commons_views_retirement_plan.md`,** in order, which leaves one course editor.
5. **Then the matching view:** a mockup for Sam with real records (a Claude artifact, First Light), before any build.
   The brief is item 4 of `docs/session_869_handoff.md`.
6. **Misfiled courses with Sam:** items 110 to 130, five at a time (`misfile_held.json` order; 115 is ITIS M1272), then the
   re-mint under Rule 7's playbook after adding CNMH, DSPN and UAS Technology to `kb/reference/mq_disciplines.json`.
7. **Thirteen old vault pull requests wait on Sam** (recheck Dec 30).
8. **Check the five exhibit titles after tonight's fold** (California Water, College Algebra, Communications in Criminal
   Justice, Dairy Management, Diesel Engine Principles), and FTECH 304 with them.
9. **The night runs, open since 00:00Z Dec 24 and not started:** City College of San Francisco's fresh index and new-only reread, then
   Golden West's reread, with the loader's `--dry` first.
10. **The lanes' own NEXT lines:** [`memory-tab`](reference/lanes/memory-tab.md): reread the open rows at a full
   checkpoint, not done in S871 or S872 · [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (item 6) ·
   [`discipline-crosslist`](reference/lanes/discipline-crosslist.md): the two moved cards ·
   [`cer-procedures`](reference/lanes/cer-procedures.md): #3524 and #3522 in a plain session ·
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): Thursday's rotation at 06:12Z
   Dec 25 · [`library`](reference/lanes/library.md): COBIx's scoring of the 185 unreviewed credentials ·
   [`nc-learning-partners`](reference/lanes/nc-learning-partners.md) ·
   [`repo-size`](reference/lanes/repo-size.md): the Noncredit Summit film needs a SharePoint copy from Sam ·
   [`skyview-ccr-interface`](reference/lanes/skyview-ccr-interface.md): a credentials view, Sam's next round ·
   [`commons`](reference/lanes/commons.md) (items 1 to 5) ·
   [`workplan-annual-goals`](reference/lanes/workplan-annual-goals.md).

11. **`kb/exhibits_review_courses.json` loses its last page reader with branch 3.** Confirm no other reader, then stop
   building it and drop its publish line.

## What worked
- Reachability by script: list what nothing calls, cut it, list again until it reads zero, then read every added line.
- Run affected test files in parallel, three to six at a time, on two branches at once. Compare each count with
  `tests/check_floor.json` in the same pass.
- Look twice at a failing test before editing it: one of eleven was a real break.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- The privacy plugin refuses a shell command that touches or names the dashboard generator, because the file holds a
  contact email. Respect a refusal; do not reword a command to get past it. Ask COBIx or Sam for the edit.
- `kb/_fold_unclassified.py` with no flag still rewrites the day's report; restore it before committing.

## Watches
Dropped at sign-off: the COBIx watcher and the subscription on #5364. No check-in or artifact watch remains.

## Next session
Sky 873.

## Night run (S872n), 2026-12-24

The 06:12Z firing, one session, no worker agents. No session was live: #5364 was the one open pull request (last
updated 00:43Z) and no run was in flight. Sky 873 had not started, so this run claimed no number. The queue lock was
taken as `S873n 2026-12-24T06:12Z` (the name is only a string; the run is S872n) and released at the end.
`daily-dashboard.yml` was dispatched on main at 06:14Z (run 51524722637); no run of Dec 24 UTC existed.

**Mode: single.** Programs ready to read: 3 (floor 25; 30 more wait on a reader change). No rotation tonight
(Thursday's is 06:12Z Dec 25). Outline work due: one full read and one preparation run. Open hunt rows past their
date: over 100 (`hunt-hunt-rows-167-past-their-recheck-date-s847n`). Under the provisional cutoff no lane holds 25
programs due, so one session.

- **#5364 merged (item 11, the ways in).** It read `dirty` and its `test` had failed: one conflict in the retirement
  plan's item 11 paragraph, and a stale docs index. Main was merged in (main's *As built (S872), five PRs* text kept),
  the docs index rebuilt, `test` passed on `32747658`, and the merge workflow merged it at about 06:42Z on COBIx's
  carried clearance. Not done: the look at `#commons/lists/exhibits/titles`, `/look` and an old `#exhibits/held`
  link on the live site (handoff Next, 1); this run has no browser on the signed-in Commons.
- **#5372 opened: branch 1 of the three** (`claude/exhibits-renames-to-list-s871`, rebased onto main, head
  `13e916e5`). One conflict, the same paragraph, main's text kept. On the rebased head: `canonical_lists_exhibits`
  41 of 41, `exhibits` 207 of 207, `exhibit_progress` 31 of 31, `commons_status_build_test.py` 200 of 200. It is
  high-risk (`kb/_build_commons_status.py`). Branches 2 and 3 wait for it, in the handoff's order.
- **#5371 merged: Golden West College's new-only outline reread, loaded.** Read 51525361657 asked 58 courses at the
  college's own address: 10 answered (8 print SLOs, 2 print objectives only) and 48 answered HTTP 404 at both
  addresses. The standing test passed 30 of 30 and the loader's `--dry` filed 1,176 rows from three reads before the
  trigger. Load 51527677957 posted 1,176, kept 1,126 and inserted 50. Live SELECT 06:50Z: all 50 ids are in
  `course_outcomes`. Undo: the `rollback` line of `kb/receipts/course_outcomes_cccd_51527677957.json`.
- **The load is not clean, and nothing was deleted.** 18 of the 50 rows are the new read's. The other 32 are SLO
  blocks of the Nov 18 read 44251936045 that the table lacked: 10 give a course its first SLO row, and 22 sit beside
  a Nov 2 read's row for the same course and page. Two of the new objective rows repeat a Nov 18 row at the page's new
  address. So 22 Golden West courses hold two SLO blocks and 2 hold two objective blocks, where none did before. The
  receipt reads `reparsed_held` 0, because #5334's hold looks inside one read only. Statewide, 148 courses hold SLO
  rows from more than one read and 123 hold objective rows from more than one (live read 06:50Z). Course counts do
  not move twice. **Owed:** a guarded delete of the 24 older rows through a reviewed migration with its backup, as
  #5338 did, and a loader hold for a block another read already loaded, with its guard test. **No load of host
  `cccd` for Coastline until then.**
- **#5370: City College of San Francisco's fresh outline index (run 51527791427), the preparation run.** It holds
  1,941 Active codes, keys seven two-part subjects whole (F SC, O H, P SC, PE A, R E, R F, TH A) and holds an outline
  for 1,519 of the 1,577 record courses (58 missing). The new-only reread now asks for 91 courses, up from 1.
  **A second run on the host, and why:** the night's first run, 51525356422, named `slugs=ccsf`; no harvest folder
  has that name (it is `city_of_san_francisco`), so it keyed no two-part subject and matched 0 record courses. Its
  file was removed and the index ran once more with the right name. Each index run is one grid load on the host.
- **Steps 5 to 10** (live read 06:20Z): no to-do marked done since Dec 23; the same six Library records read
  `requested` (newest Dec 16) and wait for the person's *Make the draft*; nothing new among the refresh, rule and
  re-analysis requests since Dec 22.

**Hunt rows.** Added 1: `hunt-courses-golden-west-second-blocks-beside-older-read-s872n` (owner Sky, recheck Dec 25;
it names the 24 pairs by id). Rechecked 3: `hunt-courses-coast-district-outline-404s-s821n` to Dec 25 with the
reread's result (#5371); in #5373, `hunt-courses-ccsf-outline-codes-lost-first-letter-s866n` to Dec 25 (the index
is filed; the reread is left) and `hunt-courses-palomar-coci-prefix-codes-counted-missing-s866n` to Dec 26 (the live
count rose to 921 of 1,093; its one follow-up pull request is still owed). The rest of the backlog the S847n row
counts was not rechecked tonight.

`cpl_memory` rows: `m-golden-west-new-only-reread-loaded-s872n`,
`p-load-adds-second-block-beside-another-reads-row-s872n`,
`f-ccsf-fresh-index-keys-two-part-subjects-reread-asks-91-s872n`. The docs lint ran.

**For the next firing.** 1. #5372 waits on COBIx (the Ready line is posted on `13e916e5`); when it merges, branches 2 and 3. 2. City College of San Francisco's new-only reread (91 courses; `python3 scripts/next_slo_colleges.py --college
city_of_san_francisco` prints the file), with `--dry` and a count of blocks other reads already hold before any
load. 3. The guarded delete of Golden West's 24 older rows and the loader hold. 4. Thursday's rotation, 06:12Z
Dec 25. 5. Merge #5370 and #5373 if the workflow has not (both low-risk, not drafts).

**Open at the end:** #5372 (waiting on COBIx: #5372 @ `13e916e50fdd9a1fda5d5ede6d8e99059c30aaba`, posted on #3358),
#5370 (this section rides in it) and #5373 (two hunt rechecks); the last two merge on a passing `test`.

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none;
this section is the record). The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 1 full read and 1 preparation run due, over 100 hunt rows past
their date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$15 (an estimate
from about 250k tokens of context, not measured) + $0; 06:12-07:10 UTC. Collected: 50/0 rows; outline rows 50.
Substantive PRs merged: 2. Waiting on COBIx: #5372 @ 13e916e5. Hunt rows added: 1.

**Later the same firing (07:02Z to 07:50Z), which corrects three lines above.** The merge workflow reads #5372 as
low-risk (`kb/_build_commons_status.py` is not on `HIGH_RISK_PATHS`) and merged it at 07:02Z on its passing `test`,
so it never waited on COBIx; the note on #3358 and the closing line above say otherwise. The lock was taken again as
`S872n 2026-12-24T07:05Z`. #5370 and #5373 merged at about 07:13Z and 07:17Z.

- **#5374 merged at 07:27Z: branch 2** (`claude/exhibits-details-fields-s872`, rebased with no conflict, head
  `4cde9dd2`): `canonical_lists_exhibits` 46 of 46, `exhibits_rules` 32 of 32, `exhibits` 207 of 207. The Details
  card's accessibility target is still not built (handoff, *Not checked*).
- **#5375 open: branch 3** (`claude/exhibits-review-code-out-s872`, rebased with no conflict, head `b0f82e61`). It
  changes `.github/workflows/js-tests.yml`, so it is high-risk and waits on COBIx. On the rebased head: 65 JS test
  files run five at a time, none failing and none under its recorded count; `title_in_use_test.py` 58 of 58;
  `commons_status_build_test.py` 200 of 200; `scripts/check_generated.sh` current. The full suite runs on it (the
  workflow file changed). Item 11 of *Next, in order* follows its merge.

Handoff Next, 1 to 3 are done up to #5375's review; Sky 873 starts at the live-site look of Next, 1 and at Next, 4.

Mode: single (3 programs ready, 0 rotation captures, 1 full read and 1 preparation run due, over 100 hunt rows past
their date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$25 (an estimate
from about 300k tokens of context, not measured) + $0; 06:12-07:55 UTC. Collected: 50/0 rows; outline rows 50.
Substantive PRs merged: 5 (#5364, #5371, #5372, #5370, #5374). Waiting on COBIx: #5375 @ b0f82e61. Hunt rows
added: 1.

**The 08:12Z firing (S872n, one session, no worker agents).** No pull request was open at the start (#5375 merged at
07:57Z on its passing `test`) and no run was in flight. The lock was taken as `S872n 2026-12-24T08:12Z`. Not the
night's first firing, so no dashboard dispatch. The night's one full read and one preparation run were already used,
so no outline run was started; City College of San Francisco's 91-course reread is the next night's full read.

- **The delete of Golden West's 24 older rows is not owed; this corrects the section above.** The table's rule is
  that the newest read per college, course and kind is current, and each reader ranks a row by its `loaded_at`
  (`kb/_outcome_read_order.py`). A live read at about 08:20Z shows the newer read's row is the current one in 24 of
  24 pairs. In the 22 SLO pairs the older row is the Nov 2 read's, which carries the heading "Course Outcomes" as its
  first outcome, so load 51527677957 put the cleaner Nov 18 block on top (CHEM G180: id 7520, 7 items, under id
  170667, 6 items). Program Requirements, CPL Pathways and the course lookup show the newest read's block only.
  Nothing was deleted. The gap was the receipt, which named none of the 24.
- **#5377 open, high-risk, waiting on COBIx: the loader names and holds.** Before it posts, the load reads the table
  by college. A newer read's block posted beside another read's row is named on the receipt
  (`beside_other_read_rows`); an older read's block is held when a newer read's row is live
  (`older_read_held_rows`), since its fresh `loaded_at` would make it the current one.
  `tests/course_outcomes_load_test.py` 38 of 38 (five new); the 20 other test files that load the module pass. A
  replay on Golden West's filed reads against the 24 older rows: 50 posted, 0 held, 24 named. Not checked: a full
  `--dry` against the live table (no service key here). **Coastline's `cccd` load runs after #5377 merges, with
  `--dry` first.** The PR asks COBIx whether the 24 older rows stay.
- **One page does list both rows:** the Commons SLO lists read every `course_outcomes` row in id order
  (`outcomeQuery` in `commons_canonical_lists.js`), so 148 courses statewide are listed twice. Its fix is the page's
  query (a newest-read view or function, a migration), never a delete.
- **Item 11 of *Next, in order* was looked at and left to Sky 873.** With #5375 merged no page reads
  `kb/exhibits_review_courses.json`, but `scripts/build_exhibits_list_preview.py` still names it, three workflows
  commit it (`daily-dashboard.yml`, `cer-procedures.yml`, `commons-data-main.yml`), and five test files pin those
  lines. Dropping it is one high-risk pull request across the workflows, in the retirement plan's order.
- **Steps 5 to 10** (live read 08:26Z): no to-do marked done since 06:00Z; the same six Library records read
  `requested` (newest Dec 16); no revise, rule or re-analysis request since Dec 22.

**Hunt rows.** Added 1: `hunt-courses-commons-slo-list-shows-superseded-reads-s872n` (owner Sky, recheck Dec 28,
three Golden West examples). Corrected 1 through `kb/hunt_rows.py`:
`hunt-courses-golden-west-second-blocks-beside-older-read-s872n` now leaves when #5377 merges (its earlier
`leaves_when` is kept in `_row_edits`). Both ride in #5377. The backlog past its date was not rechecked.

`cpl_memory` rows: `d-golden-west-24-older-rows-stay-newer-read-current-s872n`,
`f-commons-slo-lists-show-superseded-reads-s872n` (undo: delete the two slugs). The earlier
`p-load-adds-second-block-beside-another-reads-row-s872n` stands, with the decision row pointing at it.

**For the next firing.** 1. #5377: merge follows COBIx's No blockers; then Coastline's `--dry` and load. 2. City
College of San Francisco's new-only reread (91 courses) as the night's full read, with `--dry` first. 3. Thursday's
rotation, 06:12Z Dec 25.

**Open at the end:** #5377 (waiting on COBIx: #5377 @ `c5d4cb7174184691c54b8890e7999f305908b258`, posted on #3358) and the pull request that carries
this section (docs only; it merges on a passing `test`).

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none).
The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 0 outline runs left tonight, over 100 hunt rows past their
date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$8 (an estimate from about
200k tokens of context, not measured) + $0; 08:12-08:38 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs
merged: 0. Waiting on COBIx: #5377 @ c5d4cb71. Hunt rows added: 1.

**The 09:12Z firing (S872n, one session, no worker agents).** No pull request was open at the start (#5377 merged at
08:41Z on COBIx's No blockers on `c5d4cb71`; COBIx agreed Golden West's 24 older rows stay) and no run was in flight.
The lock was taken as `S873n 2026-12-24T09:12Z` (the name is only a string). Not the night's first firing, so no
dashboard dispatch. The night's one full read and one preparation run were used at 06:12Z, so no outline run was
started.

- **#5379: Coastline Community College's load, live.** Insert-only load 51554374572 of host `cccd`, slugs
  `coastline_community`, the first Coast district load after #5377. No new read was sent; the load posted the filed
  Nov 17 read 43984094171. Before the trigger the standing test passed 30 of 30, and since the workflow has no dry
  mode, the filed SLO blocks were compared with the live table by one read (about 09:19Z): 506 of 524 live already,
  2 for a course with no SLO row, 16 that differ from the live row. The load matched: 1,046 posted, 1,028 kept, 18
  inserted, 0 held. Live SELECT 09:24:53Z: all 18 ids live; CIS C157 and CYBR C291 hold their first SLO row, and 16
  sit beside the Oct 14 read's row as the current block. Coastline holds SLO rows on 524 courses (522 before). Undo:
  the `rollback` line of `kb/receipts/course_outcomes_cccd_51554374572.json`, which carries the live SELECT.
- **The receipt's named count is wrong, and #5380 fixes the loader.** The receipt reads `beside_other_read` 522. The
  other 506 carry the fingerprint and address of the Oct 14 read's live row, so the load function kept the live row;
  #5377's split compared the fingerprint within one read run only. #5380 reads the address with the live rows and
  leaves such a block out of both lists. `tests/course_outcomes_load_test.py` 39 of 39 (one new); a replay of
  Coastline's 1,046 rows names 16; 18 other test files that load the module pass. Not checked locally: the standing
  test on that branch and `scripts/check_generated.sh` (stopped after ten minutes); CI runs both. High-risk by path.
- **Steps 5 to 10** (live read about 09:20Z): no to-do marked done since 08:26Z; the same six Library records read
  `requested` (newest Dec 16).

**Hunt rows.** Added 0. Closed 1 through `kb/hunt_rows.py`:
`hunt-courses-golden-west-second-blocks-beside-older-read-s872n` (#5377 merged). Left as they are:
`hunt-courses-coast-district-outline-404s-s821n` (recheck Dec 25; Coastline's 28 pages were not asked again) and
`hunt-courses-commons-slo-list-shows-superseded-reads-s872n` (Dec 28; Coastline's 16 pairs join its count). The
backlog past its date was not rechecked.

`cpl_memory` rows: `m-coastline-nov17-read-slo-blocks-loaded-s872n`,
`p-outcomes-load-named-count-included-kept-blocks-s872n` (undo: delete the two slugs). The docs lint ran.

**For the next firing.** 1. #5380: merge follows COBIx's No blockers. 2. City College of San Francisco's new-only
reread (91 courses) as the next night's full read; compare its blocks with the live table before the load.
3. Thursday's rotation, 06:12Z Dec 25. 4. Coastline's new-only reread (35 courses) is offered; most are the Nov 17
404s, so it waits on the reader item the 404 hunt row names.

**Open at the end:** #5380 (waiting on COBIx: #5380 @ `e88a25169d0cd7ac121d513dd3af5a02fbfdbcc9`, posted on #3358) and #5379 (the load's
trigger, receipt and this section; it merges on a passing `test`).

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none).
The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 0 outline runs left tonight, over 100 hunt rows past their
date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$8 (an estimate from about
200k tokens of context, not measured) + $0; 09:12-09:37 UTC. Collected: 18/0 rows; outline rows 18.
Substantive PRs merged: 0. Waiting on COBIx: #5380 @ e88a2516. Hunt rows added: 0.

**The 10:12Z firing (S872n, one session, no worker agents).** No pull request was open at the start (#5379 and #5380
merged at about 09:45Z and 09:47Z) and no run was in flight. The lock was taken as `S872n 2026-12-24T10:12Z`. Not
the night's first firing, so no dashboard dispatch; the night's one full read and one preparation run were used at
06:12Z, so no outline run was started.

- **Step 10, the credential watch for Dec 24 UTC, had not run:** no `claude/credential-watch-2026-12-24` pull
  request existed, and the four earlier firings' sections name steps 5 to 10 without it. This firing ran it
  (`claude/credential-watch-2026-12-24`, which carries this section). Slice read: Cisco, NVIDIA, Databricks, CompTIA,
  ISC2, ISACA and Meta. **9 added, 1 changed:** Meta's Coursera partner page answered with its full list for the
  first time since Dec 17 (16 certificates and specializations; seven were rows), so three professional certificates
  and six specializations are new rows, each with its course list in the skills file (246 to 255 entries). None is a
  new launch. ISACA's two beta rows carry their new dates (AAIG: registration opens 2 February 2027; CCS: 20
  January 2027). The catalog holds 7,522 credentials (7,513 before). EC-Council (a bot challenge, HTTP 403) and
  OpenAI (outside the session's network) stay under `_issuers_unread`, tried again from Dec 31. No material event.
  Report: `kb/credential_watch_out/2026-12-24.md`. The stopping-rule count is ten nights under 25.
- **Steps 5 to 9** (live read about 10:20Z): no to-do marked done since 09:20Z; the same six Library records read
  `requested` (newest Dec 16); no open rule or re-analysis request.

**Hunt rows.** Added 0, closed 0. The backlog past its date was not rechecked.

`cpl_memory` row: `m-credential-watch-dec24-meta-nine-s872n` (undo: delete the slug). The docs lint ran.

**For the next firing.** 1. City College of San Francisco's new-only reread (91 courses) as the next night's full
read; compare its blocks with the live table before the load. 2. Thursday's rotation, 06:12Z Dec 25. 3. Step 10 for
Dec 25 UTC: the slice starts with Google and Snowflake (tried again from Dec 25), then Microsoft, Amazon Web
Services, IBM, Salesforce, GIAC.

**Open at the end:** the credential watch pull request (reference data, one doc line and this section; low-risk, it
merges on a passing `test`).

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none).
The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 0 outline runs left tonight, over 100 hunt rows past their
date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$6 (an estimate from about
150k tokens of context, not measured) + $0; 10:12-10:35 UTC. Collected: 0/0 rows; outline rows 0. Credentials: 9
added, 1 changed. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0.

**The 11:12Z firing (S872n, one session, no worker agents).** No pull request was open at the start (#5381 merged at
10:37Z) and no run was in flight. The lock was taken as `S872n 2026-12-24T11:12Z`. Not the night's first firing, so
no dashboard dispatch; the night's one full read and one preparation run were used at 06:12Z, so no outline run was
started. This firing worked the hunt rows past their date, which the five earlier firings had left.

- **Hunt rows past their date: 142 of 224 at the start, 125 of 221 at the end.** Sixteen were worked on evidence and
  one more (the backlog row) carries the count.
- **Closed 3, each on a live read.** `hunt-sierra-chat-retention-apply`: `cron.job` holds both jobs, active, and each
  succeeded on Dec 24 (03:17Z, 03:27Z); the oldest `chat_interactions` row is dated Sep 25, 90 days back.
  `hunt-sierra-chat-log-scrub-existing`: the scrub's receipt row reads 0 and 0 left, a recount at 11:16Z finds 0 of
  6,740 chat rows the redaction function would change, and no backup table is in the public schema.
  `hunt-queue-firing-0912z-lock-left-held`: the cause was never named; no handoff from 850 to 873 records a stale lock
  taken over, and the lock read released when this firing took it.
- **Rechecked 13 with a recorded outcome** (each note keeps the earlier ones). G1346's subject is still unwritten
  (no `subj_override` row for its title at 11:16Z; the one-title filing is not built), to Dec 28. From the outline
  queue of 11:13Z (live count 09:25Z): the census-verdict row (Fresno City 233 left, Chaffey 160, Evergreen Valley
  13; 406 still wait), Dec 27; Victor Valley's 41-course reread has not run (719 of 842), Dec 26, the slot after City
  College of San Francisco's; the eLumen guest count and the link-list rereads are not built, Dec 28; Santa Barbara
  City (1,269 of 1,397), Reedley (663 of 689, a fresh index first), College of the Desert (768 of 898), Evergreen
  Valley (390 of 403), Cerro Coso (252 of 340), Lassen (164 of 205) and Mt. San Jacinto (514 of 806), Dec 28. The
  capture waves row reads 3 programs ready and 30 waiting on a reader change (census 09:29Z), to Dec 25.
- **Not rechecked: outcome not recorded** for the other 125, the seventeen held-below-80 rows of Dec 23 and the
  anon-read time-outs row among them. `hunt-queue-vault-25-multi-file-prs-for-sam-s867` is current: the vault holds
  13 open pull requests (11:25Z), as the row says, and stays dated Dec 30.
- **Steps 5 to 9** (live read 11:14Z): no to-do marked done since 10:20Z; the same six Library records read
  `requested` (newest Dec 16); no refresh, rule or re-analysis request newer than Dec 22. Step 10 ran at 10:12Z.

**Hunt rows.** Added 0, closed 3, rechecked 14 (the backlog row included), all through `kb/hunt_rows.py`.

`cpl_memory` row: `m-hunt-rows-sixteen-worked-three-closed-s872n` (undo: delete the slug). The docs lint ran.

**For the next firing.** 1. City College of San Francisco's new-only reread (91 courses) as the next night's full
read; compare its blocks with the live table before the load. 2. Thursday's rotation, 06:12Z Dec 25. 3. Step 10 for
Dec 25 UTC. 4. Hunt rows oldest first: `hunt-courses-rule-w-wrong-accept` (Dec 5), then the programs rows dated
Dec 8 and 9.

**Open at the end:** the pull request that carries this section (hunt rows and this section; low-risk, it merges on
a passing `test`).

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none).
The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 0 outline runs left tonight, 142 hunt rows past their date).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$6 (an estimate from about 150k
tokens of context, not measured) + $0; 11:12-11:40 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs
merged: 0. Waiting on COBIx: none. Hunt rows added: 0 (3 closed, 14 rechecked).

**The 12:12Z firing (S872n, one session, no worker agents).** No pull request was open at the start (#5382 merged at
11:31Z) and no run of a session was in flight. The lock was taken as `S872n 2026-12-24T12:12Z`. Not the night's first
firing, so no dashboard dispatch; the night's one full read and one preparation run were used at 06:12Z. This firing
took the ten oldest hunt rows past their date, as the 11:12Z firing's item 4 names.

- **Hunt rows past their date: 125 of 221 at the start, 115 at the end.** Ten rechecked, each with what was read
  (about 12:17Z), through `kb/hunt_rows.py`; none closed.
- **`hunt-courses-rule-w-wrong-accept` (to Dec 31):** the held-out calibration now reads 300 decided cards and rule W
  makes 2 wrong auto-accepts beside 9 right (1 in 3 on 149 cards on Dec 5). W and D stay in `HELD_RULES`;
  `tests/ccr_confidence_rules_test.py` 54 of 54. The second wrong card was not named.
- **`hunt-crs-ace-military-guide` (to Dec 31): the permission is now readable, and it is a no.** ACE's robots.txt and
  Terms of Use both answer HTTP 200 with text. The terms bar "any robot, spider, scraper, or other automated means"
  without ACE's express written permission. Reading the guide needs that permission, a person's ask.
  `militaryguide.acenet.edu` is outside this session's network and was not read. Nothing was scraped.
- **`hunt-programs-i1read-pins-not-tried-s773n` (to Dec 27):** the pull request it names landed as #4817 (Dec 15,
  `ncl_take_pins`). How many of its 146 programs hold a record since: outcome not recorded.
- **`hunt-programs-unlanded-item1-paid-read` (to Dec 28):** College of the Desert is still not started; its catalog
  host is outside this session's network, so an Actions runner is the next route. Twenty `claude/s768n-item1-*`
  branches stand on the remote: outcome not recorded for each.
- **`hunt-courses-rccd-renamed-subject-codes` (to Dec 28):** 137 courses left (Norco 24, Moreno Valley 36, Riverside
  City 77; the queue's live count of 09:25Z), the figure the row was filed with.
- **`hunt-programs-a`, `-a2`, `-b`, `-d` (to Dec 31): unchanged on main.** `-g` partly moved: the collection lane
  holds four colleges, and `HELD_S681` still names 12 with no date or owner.
- **Steps 5 to 9** (live read about 12:16Z): the same six Library records read `requested` (newest Dec 16); no rule
  request since Nov 19 and no re-analysis request since Dec 15. Step 10 ran at 10:12Z.

**Hunt rows.** Added 0, closed 0, rechecked 10.

`cpl_memory` rows: `f-ace-terms-bar-automated-access-s872n`, `m-hunt-rows-ten-oldest-rechecked-s872n` (undo: delete
the two slugs). The docs lint ran.

**For the next firing.** 1. City College of San Francisco's new-only reread (91 courses) as the next night's full
read; compare its blocks with the live table before the load. 2. Thursday's rotation, 06:12Z Dec 25. 3. Step 10 for
Dec 25 UTC. 4. Hunt rows oldest first: `hunt-subjects-1` and `-2` are Sam's to rule (Dec 4), then
`hunt-signin-magic-link-template` (a person's paste), then the rows dated Dec 9 and 10 that this firing did not reach.

**Open at the end:** the pull request that carries this section (hunt rows and this section; low-risk, it merges on
a passing `test`).

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none).
The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 0 outline runs left tonight, 125 hunt rows past their date).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$5 (an estimate from about 150k
tokens of context, not measured) + $0; 12:12-12:25 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs
merged: 0. Waiting on COBIx: none. Hunt rows added: 0 (10 rechecked).

**The 13:12Z firing (S872n, one session, no worker agents).** No pull request was open at the start (#5383 merged at
12:34Z) and no run of a session was in flight. The lock was taken as `S873n 2026-12-24T13:12Z` (the name is only a
string). Not the night's first firing, so no dashboard dispatch; the night's one full read and one preparation run
were used at 06:12Z. This firing took the hunt rows dated Dec 9 and 10 that the 12:12Z firing did not reach.

- **Hunt rows past their date: 115 of 221 at the start, 102 of 217 at the end.** Thirteen worked on evidence, all
  through `kb/hunt_rows.py`.
- **Monterey Peninsula's two Chemistry A.S. records are read from each other's page, and both are live.** 36656
  Chemistry (A.S. Degree) is live from `chemistry-as-uc-t` (heading "Associate in Science for UC Transfer Degree Major
  Requirements", 48 units, degree total 69, with MATH 32, which the state's list for it does not hold). 39344 UCTP
  Chemistry (A.S.-T Degree) is live from `chemistry-as` (36 units, degree total 60, MATH 32 missing; the reading's
  own note says "Award mismatch"). Live read about 13:20Z: neither row is checked by a person. So the lookup's open
  answer for 36656 is its own page and the test's `OPEN_WRONG` holds it the wrong way round. Not read tonight: the
  two pages (catalog.mpc.edu is outside this session's network); the verdict rests on the filed records and the
  capture's page titles. The old row is replaced by
  `hunt-programs-mpc-36656-39344-chemistry-filed-from-each-others-page-s872n` (owner Sky, recheck Dec 26): pin each
  to its page, read both from a runner, replace the two rows through the load, fix `OPEN_WRONG`.
- **Closed 5.** `hunt-programs-program-course-file-refresh`: the sample ran on Dec 13 (#4727) and a fresh file gives a
  list to 1 of 150 sampled programs; what is left is on `hunt-programs-datamart-gateway-403-s803n` (Sam's). Four
  Sierra rows the lane recorded as done on Dec 10 and nobody closed: `hunt-sierra-smoke-7t-roep-display` (run
  48550768011 passed 7t on main), `hunt-sierra-smoke-7v-coci-word` (a fresh run today, 51592759650, passed 7v and
  its follow-up; one billed Sierra answer pair), `hunt-sierra-x-forwarded-for-check` (runs 48551191799 and
  48551597636; smoke 16x guards it) and `hunt-sierra-quota-salt-secret` (Sam saved the salt on Dec 9; four
  redeploys since).
- **Rechecked 7 with what was read.** De Anza's rollback file is unchanged and its backup table holds 1,705 rows
  (live read 13:16Z), to Dec 31. The Cerritos Iron and Steel page still has no public header; its Library record
  reads draft, team only, to Dec 31. Mt. San Antonio outline 42543 still has no subject, to Dec 31; its SLO page
  fetch is not started, to Dec 28. The five `claude/s763n-wave-*` and ten `claude/s786n-reread-*` branches still
  stand, and tail mode sends no reread, to Dec 31. The reconciler still cites the step's words, to Dec 31.
- **Steps 5 to 9** (live read 13:16Z): no to-do marked done since 12:16Z; the same six Library records read
  `requested` (newest Dec 16); three revise requests, the newest of Dec 12; one rule request, of Nov 19. Step 10 ran
  at 10:12Z.

**Hunt rows.** Added 1 (it replaces one), closed 5, rechecked 9 (the replaced row and the backlog row included).

`cpl_memory` rows: `f-mpc-chemistry-36656-39344-read-from-each-others-page-s872n`,
`m-hunt-rows-thirteen-worked-five-closed-s872n` (undo: delete the two slugs). The docs lint ran.

**For the next firing.** 1. City College of San Francisco's new-only reread (91 courses) as the next night's full
read; compare its blocks with the live table before the load. 2. Thursday's rotation, 06:12Z Dec 25. 3. Step 10 for
Dec 25 UTC. 4. Monterey Peninsula's two Chemistry records: the pins, the read and the replace. 5. Hunt rows oldest
first: `hunt-subjects-1` and `-2` are Sam's to rule (Dec 4), `hunt-signin-magic-link-template` is a person's paste,
then the programs finder rows and the item-1 rows of Dec 9.

**Open at the end:** the pull request that carries this section (hunt rows and this section; low-risk, it merges on
a passing `test`).

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none).
The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 0 outline runs left tonight, 115 hunt rows past their date).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$6 (an estimate from about 190k
tokens of context, not measured) + $0 paid reads (one Sierra smoke run, two billed answers); 13:12-13:45 UTC.
Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 1 (5
closed, 9 rechecked).

**The 14:12Z firing (S872n, one session, no worker agents; the night's last).** No pull request was open at the
start (#5384 merged at 13:35Z) and no run of a session was in flight. The lock was taken as
`S873n 2026-12-24T14:12Z` (the name is only a string). Not the night's first firing, so no dashboard dispatch (two
good runs today already); the night's one full read and one preparation run were used at 06:12Z. COBIx's newest
comment on #3358 is still that of Dec 22. This firing took the programs finder rows and the item-1 rows dated Dec 9.

- **Hunt rows past their date: 102 of 217 at the start, 91 of 217 at the end.** Eleven rechecked on evidence
  through `kb/hunt_rows.py`, each to Dec 31; none closed.
- **The item-1 round's unpinned programs, read live at 14:15Z** (`program_requirement_records`, by college and
  control number; no record is checked by a person):

| Hunt row | Programs | Hold a live record | Hold none |
|---|---|---|---|
| `hunt-programs-item1-page-held` | 98 | 20 | 78 |
| `hunt-programs-item1-pdf-page-candidate` | 29 | 9 | 20 |
| `hunt-programs-item1-other-college-page` | 21 | 0 | 21 |
| `hunt-programs-item1-weak-heading` | 11 | 0 | 11 |
| `hunt-programs-item1-short-listing` | 18 | 0 | 18 |

  The 29 that are live are named on their two rows. Mt. San Antonio 24088 Landscape Irrigation still holds no
  record and 08049 is live from the same certificate page, so the duplicate-control-number question is open.
- **Three finder rows name no program** (`hunt-programs-finder-not-in-catalog` 31, `-sibling-claimed` 29,
  `-near-miss` 15): their source gives only the Dec 2 counts, so each reads "outcome not recorded" with the step
  that names its programs from the census. Not done tonight: that naming.
- **Named examples that are live:** Hartnell 08871, 31592 and 31593; Allan Hancock 05849 and 05863; San Jose City
  18449 and 22225, San Diego City 22352 and Cabrillo 11293 (`hunt-programs-h`). Not tested tonight: whether rule A
  still refuses Hartnell's "Info" heading and rule B Allan Hancock's degree pages. The list of the 17 named holds is
  in a workspace file the repo does not hold; the other 14 read "outcome not recorded".
- **Steps 5 and 6** (live read 14:14Z): no to-do marked done since 13:16Z; the same six Library records read
  `requested` (newest Dec 16). Steps 7 to 9 were not read again this firing (last read 13:16Z). Step 10 ran at
  10:12Z. Programs ready to read: 3 (census of 09:29Z; floor 25), so no paid read.

**Hunt rows.** Added 0, closed 0, rechecked 11.

`cpl_memory` row: `m-hunt-rows-item1-buckets-remeasured-s872n` (undo: delete the slug). The docs lint ran.

**For the next firing.** 1. City College of San Francisco's new-only reread (91 courses) as the next night's full
read; compare its blocks with the live table before the load. 2. Thursday's rotation, 06:12Z Dec 25. 3. Step 10 for
Dec 25 UTC. 4. Monterey Peninsula's two Chemistry records: the pins, the read and the replace. 5. Name the programs
behind the three finder rows and the 17 named holds, then fold or close. 6. Hunt rows oldest first:
`hunt-subjects-1` and `-2` are Sam's to rule (Dec 4), `hunt-signin-magic-link-template` is a person's paste,
`hunt-crs-map-cr-id` is Malone's, then `hunt-courses-acalog-parser` and the three SkyView rows of Dec 9 (COBIx's).

**Open at the end:** the pull request that carries this section (hunt rows and this section; low-risk, it merges on
a passing `test`).

**Let go:** no PR subscription, check-in or artifact watch was made. No vault note (a night firing writes none).
The queue lock is released.

Mode: single (3 programs ready, 0 rotation captures, 0 outline runs left tonight, 102 hunt rows past their date).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$3 (an estimate from about 150k
tokens of context, not measured) + $0 paid reads; 14:12-14:30 UTC. Collected: 0/0 rows; outline rows 0.
Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0 (0 closed, 11 rechecked).
