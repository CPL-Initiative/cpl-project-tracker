---
superseded: true
superseded_by: session_804_handoff.md
---

# Session 803 handoff (from SkyPhalarope, S802, Dec 13, 2026)

You are Session 803, **SkyAvocet**. S802 (SkyPhalarope, Sam driving, cloud) took Sam's answers on Open Asks Sheet
201, put the Library's long-document split and the fifteen Team Library fixes live, gave the Commons a Settled and
parked section, put 37 My CPL Stories live and built the story manager v2, and found why `main` went red. This is a
**full** Rule 9 checkpoint (lanes moved, two NEEDS SAM markers retired, a seed applied). It skipped step 7 (the
pipeline did not move) and steps 2 and 3 (no KB or user-facing README change), and step 12's Supabase reads (the
program-requirements headline and harvest row; this checkpoint's writer had no Supabase), so
`kb/status/program-requirements.json` stands as S801 left it; `kb/status/course.json` is refreshed. The conductor
writes step 10's `cpl_memory` rows. Conductor mode is retired (2026-11-15), so no `## Conductor settings` block.
This PR, #4685, is the combined S801 and S802 checkpoint.

Spend: not available; 2026-12-12T23:30Z to 2026-12-13T01:45Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** #4694 (`fixes-main`, the pin fix; awaiting the merge workflow's freshen) → #4693 (stories v2,
   COBIx No blockers on fda41e64, ready) → #4685 (this checkpoint).
5. Run `python3 kb/_build_spend_daily.py --sessions-only` before pushing a handoff with a Spend line.

## Shipped in S802

- **Sheet 201** (https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz; vault CPLBrain#991 merged), both cards answered.
- **Library:** #4686 (the Team Library fixes), #4687 (Seen by All Colleges, `template_use`; migration applied, read
  live), #4688 (the long-document split on Sierra's read; `withContents`). Both Edge Functions deployed from `main`.
- **Commons:** #4689, Settled and parked; `stuck` 34 to 5 active; `loaded_since_count` (Cuyamaca).
- **My CPL Stories:** #4691, the seed's `.apply`: 37 stories live (count read 00:39Z). #4693 built, waiting.
- **Red `main`:** #4694 opened; cause below.

## Decisions Sam made (in session)

- Sheet 201 card 1, funding rewording: *"leave"*; the text colleges read stays as is.
- Sheet 201 card 2, Library item 13: *"split"*; built in #4688.
- The Commons norm: lightning rounds show only what awaits him (his words verbatim in #4689's body).
- The story manager v2 asks, the 118-college filter (*"include the noncredit campuses noce and sdcce, so 118
  colleges"*), full width, keyword search; *"the college logos are on the map cpl landing pages"*. Verbatim in
  [`my-cpl-stories`](reference/lanes/my-cpl-stories.md).

## Memory rows (the conductor writes them)

`sam-sheet-201-funding-text-leave-2026-12-12` · `sam-sheet-201-library-split-long-verbatim-2026-12-12` ·
`r-commons-settled-parked-norm-sam-2026-12-12` · `r-story-manager-v2-asks-sam-2026-12-13` ·
`r-story-college-filter-118-sam-2026-12-13` · `pitfall-ci-pin-code-derived-dependency-map-2026-12-13` ·
`fact-story-deck-over-drive-connector-limit-2026-12-13`.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `my-cpl-stories`, `library`, `commons`, `sierra`, `program-requirements`.
2. This handoff.
3. Lanes: [`my-cpl-stories`](reference/lanes/my-cpl-stories.md), [`library`](reference/lanes/library.md),
   [`commons`](reference/lanes/commons.md), [`sierra-false-absences`](reference/lanes/sierra-false-absences.md),
   [`implementation-funding`](reference/lanes/implementation-funding.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md).
4. Lessons: `docs/library_lessons.md` and `docs/ci_merge_lessons.md`, *S802*. Note:
   `docs/kb-notes/methodology-a-data-pin-must-exclude-files-derived-from-code.md`.

## Priority work (from the lanes' NEXT lines)

1. **Red `main`:** #4694 merges (excludes `kb/dependency_map.json` from `scripts/pin_status_data.sh`). If its `test`
   is still red, read the newest run on its head; staleness is the workflow's freshen, never a re-run of failed jobs.
2. **my-cpl-stories:** #4693 merges; read `photos` and `show_logo` live on `cpl_stories` once migration
   `2026-12-13_s802_cpl_stories_photos_logo` applies; tell Sam to drop the deck into *Add photos from the deck*. Then
   the college logos from the MAP CPL landing pages (the fetch was refused in S802) and photos for the five with none.
3. **sierra-false-absences:** the cpl-chat smoke fails 7v ("COCI" in a follow-up) twice now (runs 48368410611,
   49045048248): find where record text carries "COCI" into the follow-up context.
4. **library:** topic chips (a shared table, governance entry first); #4477 step (2), the drop saves to the bucket;
   #4441, #4440; the S745 sketch records.
5. **program-requirements-harvest:** Clovis's objectives reader (BLOCKED from the sandbox,
   `b-clovis-objectives-heading-unseen-s801`); the 68 El Camino and Grossmont pages not read.
6. **commons:** the five stuck colleges' outlines; the "Not on file yet" student columns (high-risk, never ahead of
   the Commons revisions, the Library page or funding).
7. **implementation-funding:** COBIx's non-blocking follow-up to #4682 (`.catch` on `runBlocks().then(finish)`).

## Open asks for Sam

None; Sheet 201's two cards are answered and their markers retired.

## Patterns that worked

- UI and schema as separate PRs: the high-risk review never held the UI.
- A large deck read in the browser when a connector caps the size.
- Reproduce a red check both ways locally before calling the fix.

## Safety patterns to honor

- A pin or cache keyed on the committer must exclude code-derived files.
- Student PII stays held in the stories work; funding text colleges see changes only on Sam's word.
- A host on the environment's allowlist can still be refused by the session's check: record it, never route around it.

## Held at sign-off

The conductor's ledger names no PR subscription, check-in or artifact watch held into sign-off; any it holds is
dropped in the sign-off turn. None is carried into S803.

Next moniker: **SkyAvocet**.

## Night run (S803n), Dec 13, 2026

### The 06:12Z firing (10:12 PM PT, Dec 12)

The night's first firing. The queue lock was free. The dashboard run was not this firing's: `daily-dashboard.yml`
had two good runs dated Dec 13 UTC (01:10Z, 04:37Z). S803 had worked since this handoff (#4696 to #4700, the last
merged at 05:31Z) and was no longer live: one pull request open, no run in flight. So this ran as S803n.

Mode: single (1 PR to land, 1 read of 40 filed and not loaded, 167 of 185 hunt rows due, the outline queue with no
reread to offer; programs with no record not re-measured, 2,465 at 10:12Z Dec 12). One session: the collection work
due was one college's load, and no second lane had 25 programs ready to read.

**#4690, COBIx's Copper Mountain ruling, is ported and merged.** Its `test` failed on
`tests/commons_ruled_marker.test.js` (R7): the entry's `source` was prose, and every ruling's source must pass
`safeHref`. **#4701** carries the same entry with `source` set to #4690's link; it merged on a green test (low-risk).
#4690 is closed with a pointer; its branch stays.

**Allan Hancock: 1 program inserted and 37 rows replaced, live.** The Dec 12 read (capture 48956798867, paid read
48968299341, $3.48, S796n) moved to `claude/s803n-hancock-land`. A live read at 06:19Z (169 rows, none checked) showed
seven rows carrying `checks.gaps`; two of them, 12129 Mathematics: Physics and 30363 Recreation Management, were among
the 39 rereads. Each replaced row's filed record was read before anything was sent: those two alone carry a gap and
a confidence, so their filed records were restored on the branch and the rereads not sent. Keep-better then kept 37
rereads (each covers more of its list) and 19898 Environmental Health & Safety as new. Load 49078048925 (`only=19898`)
inserted 1; reread 49078180386 (`force=48968299341`) replaced 37, its receipt holding each row's before-values. Live
SELECT at 06:45Z: 170 rows, 38 on the read, none checked; 12129 and 30363 still on run 38843474519 with
`noted_figures_differ` and their confidence. The table holds 19,421 rows. **#4702** (high-risk by its record paths)
carries the records and both receipts with their live read and undo; COBIx wrote No blockers on `a449e1b8`, it is
marked ready, and it waits only on its test (one lint shard was still running at 07:11Z). The old branch
`claude/s796n-lookup-hancock` is superseded by it.

**Rechecks sent.** Southwestern: free capture 49078943146 met the same answer (`robots.txt` answered a challenge, 0
pages); nothing was tried around it. College of Marin: free capture 49078944754 answered 143 of 153 pages (136 on Dec 12) and
listed 5 programs to read; no paid read was sent, and its preview stays on `claude/s803n-capture-marin`.

**Steps 6, 7 and 9, read live at 06:43Z.** Step 6: one new *requested* row, Sam's Module 3.1 - Leads and
Coordinators (Dec 12, 22:54Z). It holds a draft made in the tab (`regen.ready_at` 23:16Z, `library-revise-draft`,
after his second set of instructions); this firing did not open the draft, so whether it carries his items 4, 7 and
8 (the quiz sidebar, the template) reads "outcome not recorded". The two Nov 12 rows and IACA read as before. Step 7:
the one rule has its built row and no switch. Step 9: the one request has its done row.

**Step 10, the credential watch: two NVIDIA changes, #4703.** A slice with no change never moves its read dates, so
last night's seven would come up again; this firing read the next in line. NVIDIA's catalog now lists AI Power and
Cooling with the code NCA-APC (announced in November) and OpenUSD Foundations and Workflows (NCA-OFW), new to the
file; exam topics with weights for both. Cisco: no change. Oracle answered HTTP 403, Salesforce's page came back cut
short and Meta's Coursera page listed two of seven; none was routed around. #4703 is a draft until its test is green;
it is low-risk and merges on that.

**Not run:** the page finder (exhausted at the clean cohort until a reader change), rereads by district, any outline
run (the queue offers no reread behind the Dec 10 reader hold), and 163 of the 167 hunt rechecks due.

#### Hunt rows (06:12Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-hancock-12129-30363-rereads-held-s803n` (new) | two rereads read and not sent: each would drop `noted_figures_differ` and its confidence | Sky (Programs) | Dec 20 |
| `hunt-programs-hancock-read-filed-not-loaded-s796n` | 38 live; it leaves when #4702 merges | The CPL queue (nightly) | Dec 14 |
| `hunt-programs-southwestern-catalog-challenge-s796n` | challenged again (run 49078943146) | The CPL queue (nightly) | Dec 14 |
| `hunt-programs-marin-capture-short-s796n` | 143 of 153 pages answered; 5 listed, none read | The CPL queue (nightly) | Dec 14 |
| `hunt-credentials-watch-not-run-since-nov-15` | NVIDIA and Cisco read; Oracle 403, Salesforce and Meta short | The CPL queue (nightly) | Dec 14 |
| `hunt-collect-rechecks-due-dec-9-not-run` | 4 of 167 due rows rechecked | The CPL queue (nightly) | Dec 14 |
| `hunt-collect-s794n-0912z-collection-steps-not-run` | the steps this firing did not run | The CPL queue (nightly) | Dec 14 |

Memory, for the next checkpoint's migration: `m-collection-s803n-1`: "S803n night, 06:12Z firing of Dec 13: Allan
Hancock load 49078048925 inserted 19898 and reread 49078180386 replaced 37 (#4702; 170 rows live at 06:45Z); 12129
and 30363 held; #4701 ported COBIx's Copper Mountain ruling; credential watch #4703 (NVIDIA NCA-APC, NCA-OFW)."
`p-read-live-checks-before-reread-s803n`: "Before a reread, read the live rows' checks column: Allan Hancock's live
read showed seven rows with gaps where the hunt row named two; restore a gapped row's filed record on the branch
before keep-better so step=reread does not send it." `p-watch-slice-no-change-repeats-s803n`: "The credential
watch's no-change night commits nothing, so `_issuers_read` never moves and the same seven issuers come up every
night; read the next in line and say which." `f-nvidia-nca-apc-nca-ofw-2026-12-13` (tag `credential-registry`):
"NVIDIA's certification catalog lists AI Power and Cooling (NCA-APC) and OpenUSD Foundations and Workflows (NCA-OFW)
as Associate certifications, read 2026-12-13."

Mode: single (1 PR to land, 1 filed read of 40, 167 hunt rows due). Serving model: not measured: no get_session;
configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads (the $3.48 read was Dec 12's); 06:12-07:20 UTC.
Collected: 1/37 rows; outline rows 0. Substantive PRs merged: 1 (#4701; #4702 is cleared and waits on its test).
Waiting on COBIx: none. Hunt rows added: 1, updated 6.

Let go: no PR subscription, check-in or artifact watch was taken; the one background wait on #4702's test has
ended. The queue lock is released at the end.

### The 08:12Z firing (12:12 AM PT, Dec 13)

The night's second firing. The queue lock was free and no pull request was open: #4702, #4703 and #4704 had merged
(07:18Z to 07:27Z). `main` held two commits since #4704, both the Commons data rebuild. No run was in flight, so this
ran as S803n again. The dashboard run was not this firing's (two good runs dated Dec 13 UTC).

Mode: single (0 PRs to land, 0 filed reads waiting, 161 of 186 hunt rows due, the outline queue behind Sam's Dec 10
reader hold; rereads by district: 2 colleges sent a free capture). One session: no lane had 25 programs ready to read.

**Rereads by district, oldest read first: Merritt and Columbia sent a free capture.** A live read at 08:14Z of
`program_requirement_records` (19,421 rows, none checked at these colleges) ranks colleges by their newest
`loaded_at`: Merritt College (81 rows) and Columbia College (82 rows) were both loaded whole on Oct 16 and not since.
Captures 49086069096 (`claude/s803n-capture-merritt`) and 49086071106 (`claude/s803n-capture-columbia`) started at
08:15Z with `extract=0`: no model call, $0. Columbia's finished at 08:23Z: 101 of 101 pages answered, 82 of 82 programs with a course list found, and its preview lists nothing to read (82 filed records kept, none moved), so no read was sent and the college ranks lower in the rotation. Merritt's capture was still on its Capture step at 09:02Z, 47 minutes in; its preview was not read: outcome not recorded.

**San Jose City 18738's refused read is explained** (`hunt-programs-sjcc-18738-only-refused-s796n`). The program
stands refused on `main`, and its page reached the Dec 12 capture by a site pin that did not bind. A staged read holds
the text of a refused program whose page is neither rule-checked nor pinned, so the price step saw no text; the fresh
capture's preview lists it because that hold applies to a staged read alone. The pin fails on the page title's
opening words: rule A's `heading_line` returns -1 for "Construction technology: Residential Carpentry Technology -
Certificate of Achievement Level 1" and 0 without "Construction technology: " (run locally, 08:19Z). No read was
sent. What is left is a matcher change with a self-recall test and a second reader, so the row moves to Sky (Programs).

**Mission College's saved catalog address is the 2026-27 catalog; its hunt row is dropped.** Runner page read
49086451315 (plan `mission_catalog_edition_2026_27` on `claude/s803n-page-reads`, three loads): the saved address,
with 24-25 in its path, answers 200 under the title "Mission College Catalog 2026-2027" and prints "for the 2026-2027
academic year"; the 26-27 and 25-26 addresses on the same host both land on it. The plan stays on its branch, since
a push that adds a plan reads the college's site again.

**Filed and not live, recounted: nothing new to load.** Committed record files against the live read at 08:18Z, then
a local `load_rows`: 78 files at 23 colleges hold no live row. A load would post 29: College of the Desert's 28
(robots hold) and Monterey Peninsula 40936 (held, COBIx's note 4 on #4252). The loader leaves out the other 49 (45
place none of their listed courses, 3 extraction errors, Merced 40858 on a refused tab). No load ran.

**Step 6, read live at 08:20Z.** Sam's Module 3.1 request still reads *requested*; he last saved the row at 00:25Z
Dec 13, after its second draft (`bb9be6ee`, ready 23:16Z Dec 12). That draft's text names a quiz, "collapse all" and
"back to top", where the first draft named none of the three; the draft was not opened or judged here, and approving
it is Sam's. His instructions' item 8 (a link placeholder to a group of learning modules) was not checked: outcome
not recorded. Steps 7, 9 and 10 were read at 06:43Z by the firing before and not read again.

**Not run:** the page finder (exhausted at the clean cohort until a reader change), any paid read, any load or
reread, any outline run (Sam's Dec 10 reader hold), and 158 of the 161 hunt rechecks due.

#### Hunt rows (08:12Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-rotation-captures-merritt-columbia-s803n` (new) | Columbia read: nothing to read; Merritt's capture still running at 09:02Z | The CPL queue (nightly) | Dec 13 |
| `hunt-programs-sjcc-18738-only-refused-s796n` | explained; a matcher change is left | Sky (Programs) | Dec 20 |
| `hunt-programs-job4-item2-filed-not-live` | recounted at 08:18Z; nothing new to load | The CPL queue (nightly) | Dec 20 |
| `hunt-programs-mission-2026-27` (dropped) | the saved address is the 2026-27 catalog (read 49086451315) | none | none |
| `hunt-collect-rechecks-due-dec-9-not-run` | 3 of 161 due rows rechecked | The CPL queue (nightly) | Dec 14 |

Memory, for the next checkpoint's migration: `m-collection-s803n-2`: "S803n night, 08:12Z firing of Dec 13: free
captures sent on the reread rotation at Merritt (49086069096) and Columbia (49086071106), both last loaded Oct 16;
Mission's saved catalog address confirmed as the 2026-27 catalog (page read 49086451315); filed-not-live recount 78
files at 23 colleges, none newly loadable; no row changed." `f-mission-catalog-24-25-path-serves-2026-27` (tag
`program-requirements-harvest`): "mission.elumenapp.com/catalog/24-25/cataloghome is titled Mission College Catalog
2026-2027; the 26-27 and 25-26 paths redirect to it (page read 49086451315, 2026-12-13)."
`p-staged-read-holds-refused-unbound-pin-s803n`: "A preview can list a program a staged read then refuses: a fresh
capture's would_extract does not apply stage_held, which holds a refused program's text unless its page is
rule-checked or its pin bound. Read the preview's site_pins entry before sending only= for a refused program (San
Jose City 18738)."

Mode: single (0 PRs to land, 161 hunt rows due, 2 rotation captures sent). Serving model: not measured: no get_session;
configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 08:12-09:08 UTC. Collected: 0/0 rows;
outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 1, updated 3, dropped 1.

Let go: no PR subscription, check-in or artifact watch was taken. The queue lock is released at the end.

### The 09:12Z firing (1:12 AM PT, Dec 13)

The night's third firing. The queue lock was free and no pull request was open: #4705 had merged at 09:11Z. The one
run in flight was the firing before's own Merritt capture, so this ran as S803n again. The dashboard run was not this
firing's (two good runs dated Dec 13 UTC).

Mode: single (0 PRs to land, 0 filed reads waiting, 159 of 186 hunt rows due, 1 rotation capture in flight; the
outline queue behind Sam's Dec 10 reader hold). One session: no lane had 25 programs ready to read.

**Rereads by district, oldest read first: five more free captures, seven colleges read tonight.** A live read at
09:13Z of each college's newest `loaded_at` named the next in line; each capture ran with `extract=0`, $0.

| College | Capture | Pages answered | Kept | Listed to read |
|---|---|---|---|---|
| Merritt | 49086069096 | 178 of 178 | 81 | 0 |
| Cañada | 49091461036 | the catalog PDF | 70 | 0 |
| Imperial Valley | 49091471712 | 133 of 133 | 124 | 0 |
| Oxnard | 49091466597 | 244 of 244 | 118 | 0 |
| College of the Siskiyous | 49092875320 | 85 of 85 | 73 | 1 |
| Berkeley City | 49092870117 | 96 of 96 | 69 | 21 |

The four that list nothing rank lower in the rotation; none leaves it. Their previews name programs no page prints
(Cañada 5, Imperial Valley 9, Oxnard 4); those stay with the matcher rows already open.

**College of the Siskiyous: 1 program inserted, live.** The capture's title-and-award lookup found 40178 Law
Enforcement Academy Training (Certificate of Achievement) on its own page; it had no live row. Paid read 49095053113
(`sources_from=49092875320`, `only=40178`, $0.05, 0 errors) filed three courses and 30.5 to 41 units, equal to the
printed total; the state lists no course for it, so the record carries `no_state_course_list`. Load 49095189643
(add-only) inserted 1. Live SELECT at 09:55Z: 74 rows at the college, 40178 unchecked on the read; the table holds
19,422 rows. **#4706** (high-risk by its record paths) carries the record, the receipt with its live read and undo,
and the rebuilt ladders file for the college.

**Berkeley City: the read of 21 is sent and not loaded.** Paid read 49096388993 (staged from the capture, `only=` the
21, each covering no less of its list than its filed record) finished at 10:09Z: 21 calls, $1.44, 0 errors. No
keep-better, load or reread ran. A live read at 10:06Z shows 20 of the 21 with a row, none checked, so they are rereads;
37808 ESOL Composition Skills is new. Live 37797 Research Skills carries `no_hours_read` and a confidence, so its
filed record is restored before keep-better and its reread is not sent. The next firing reads the summary, runs
keep-better, loads 37808, opens the land PR and sends the reread (`force=49096388993`). The records stay on
`claude/s803n-read-berkeley-city`.

**Steps 6, 7 and 9, read live at 09:16Z:** as the 06:43Z read left them. Module 3.1 still reads *requested* with its
second draft; no to-do was marked done since Dec 12.

**Not run:** the page finder (exhausted at the clean cohort until a reader change), any outline run (Sam's Dec 10
reader hold; the queue again offers City College of San Francisco's reread on the Nov 20 index), the credential watch
(run at 06:12Z) and 157 of the 159 hunt rechecks due.

#### Hunt rows (09:12Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-berkeley-city-read-filed-not-loaded-s803n` (new) | read 49096388993 of 21 sent, not loaded; 37797's reread held | The CPL queue (nightly) | Dec 14 |
| `hunt-programs-rotation-captures-merritt-columbia-s803n` | seven colleges captured; four list nothing; the next five named | The CPL queue (nightly) | Dec 14 |
| `hunt-collect-rechecks-due-dec-9-not-run` | 2 of 159 due rows rechecked | The CPL queue (nightly) | Dec 14 |

Memory, for the next checkpoint's migration: `m-collection-s803n-3`: "S803n night, 09:12Z firing of Dec 13: the
reread rotation sent free captures to Cañada, Oxnard, Imperial Valley, Siskiyous and Berkeley City and read
Merritt's; four list nothing. Siskiyous 40178 read (49095053113, $0.05) and loaded (49095189643; 74 rows, 19,422 in
the table; #4706). Berkeley City's read of 21 (49096388993, $1.44, 0 errors) filed, not loaded."
`p-rotation-capture-finds-lookup-programs-s803n`: "A free rotation capture on a college not read since October can
list a program the title-and-award lookup now finds (Siskiyous 40178, Berkeley City 37808): read `would_extract`
even where every filed record is kept."

Mode: single (0 PRs to land, 159 hunt rows due, 5 rotation captures sent). Serving model: not measured: no
get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $1.49 paid reads (Siskiyous $0.05, Berkeley
City $1.44); 09:12-10:20 UTC. Collected: 1/0 rows; outline rows 0. Substantive PRs merged: 0.
Waiting on COBIx: #4706 @ 4ca10176. Hunt rows added: 1, updated 2.

Let go: no PR subscription, check-in or artifact watch was taken. The queue lock is released at the end.

### The 11:12Z firing (3:12 AM PT, Dec 13)

The night's fourth firing to work. The queue lock was free. One pull request was open, #4706 (Siskiyous, last
updated 10:24Z, waiting on COBIx), and no run was in flight, so this ran as S803n again. The dashboard run was not
this firing's (two good runs dated Dec 13 UTC).

Mode: single (1 PR waiting on COBIx, 1 filed read of 21 to load, 157 of 187 hunt rows due, 4 rotation captures sent;
the outline queue behind Sam's Dec 10 reader hold). One session: no lane had 25 programs ready to read.

**Berkeley City: 1 program inserted and 17 rows replaced, live.** A live read at 11:14Z (89 rows, none checked)
showed two rows with a gap and a confidence, 37797 and 41869; 41869 was not among the 21. 37797's filed record was
restored before keep-better, which kept 17 rereads (seven cover more of their list, 18597 and 46221 now pass, eight
tie), restored 35267 (the re-read's heading names the Video Arts AA degree, the program is a certificate; coverage
0.824 to 0.0, where the 09:12Z section said each covered no less) and kept 37808 ESOL Composition Skills as new.
Load 49102655362 (`only=37808`) inserted 1; reread 49102761712 (`force=49096388993`) replaced 17, its receipt holding
each row's before-values. Live SELECT at 11:16Z: 90 rows, 18 on the read, none checked; 37797 and 35267 still on run
39891604919; the table holds 19,423 rows. 37808 carries `no_state_course_list`, `found_page` and a confidence bar of
20; the catalog marks both of its courses Historical. **#4708** (high-risk by its record paths) carries the records
and both receipts with their live read and undo. Its first test run failed on the lookup census pin: the fresh capture
finds 19976's filed page for 18333 Cal-GETC. The pair is judged and pinned in the test (`YIELDS_S803N`), with its hunt row.

**Rereads by district, oldest read first: four more free captures, three paid reads, nothing new.** Each capture
was a whole read of the 2026-27 catalog, $0.

| College | Capture | Kept | Listed | Paid read | Cost | Outcome |
|---|---|---|---|---|---|---|
| Los Angeles City | 49102696831 | 102 | 12 | 49103647754 | $2.63 | no reread sent |
| Compton | 49102703030 | 75 | 8 | 49103653633 | $0.70 | no reread sent; 3 new read empty |
| Woodland | 49102709114 | 35 | 15 | 49103659493 | $1.15 | no reread sent |
| Madera | 49102714645 | 99 | 0 | none | $0 | nothing to read |

Every re-read of a program with a live row names the same courses from the same catalog file as its filed record
(Woodland 35961 one fewer; 35518 the same codes written without a space); only the PDF page the window opens on
moved. At Los Angeles City keep-better kept 2 ties and restored 4 whose heading is not the program's own, and three
more (24446, 42059, 42227) carry a gap and a confidence on the live row. No reread was sent and no row changed at
the three; their read branches stay as the record and are not to be landed. Compton's three newly placed programs
(37970, 38172, 38175) read with no heading and no block, so none was loaded. The $4.48 bought no new row: on a
PDF-route college the next firing reads only a listed program whose coverage rose or whose page was not found before.

**Steps 6 and the to-dos, read live at 11:20Z:** as the 09:16Z read left them. Module 3.1 still reads *requested*
with its second draft; no to-do was marked done since Dec 12. Steps 7, 9 and 10 were not read again.

**Not run:** the page finder (exhausted at the clean cohort until a reader change), any outline run (Sam's Dec 10
reader hold, read from the lane and not checked again: outcome not recorded), the credential watch (run at 06:12Z)
and 155 of the 157 hunt rechecks due.

#### Hunt rows (11:12Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-berkeley-city-read-filed-not-loaded-s803n` | loaded and live; it leaves when #4708 merges | The CPL queue (nightly) | Dec 14 |
| `hunt-programs-berkeley-city-37797-reread-held-s803n` (new) | one reread read and not sent: it would drop `no_hours_read` and its confidence | Sky (Programs) | Dec 20 |
| `hunt-programs-compton-three-lookup-reads-empty-s803n` (new) | 37970, 38172, 38175 read empty: the window opens off the program's section | Sky (Programs) | Dec 20 |
| `hunt-programs-berkeley-city-19976-holds-cal-getc-page-s803n` (new) | 19976 holds the Cal-GETC page; no page names it | Sky (Programs) | Dec 20 |
| `hunt-programs-rotation-captures-merritt-columbia-s803n` | eleven colleges captured tonight; the next five named (Barstow, Sierra, Santa Rosa, Cerro Coso, Folsom Lake) | The CPL queue (nightly) | Dec 14 |
| `hunt-collect-rechecks-due-dec-9-not-run` | 2 of 157 due rows rechecked | The CPL queue (nightly) | Dec 14 |

Memory, for the next checkpoint's migration: `m-collection-s803n-4`: "S803n night, 11:12Z firing of Dec 13: Berkeley
City load 49102655362 inserted 37808 and reread 49102761712 replaced 17 (#4708; 90 rows live at 11:16Z, 19,423 in
the table); 37797 held, 35267 restored. Free captures at Los Angeles City, Compton, Woodland and Madera; paid reads
49103647754, 49103653633 and 49103659493 ($4.48) found nothing new and no reread was sent."
`p-pdf-rotation-moved-page-is-not-new-text-s803n`: "On a PDF-route college a rotation capture lists a program when
the page its window opens on moved; where coverage equals was_coverage and was_method is pdf_pages the paid read
returns the filed courses again (Los Angeles City 12, Compton 5, Woodland 15, $4.48). Read only a program whose
coverage rose or whose was_method was not_found." `p-rotation-rank-never-moves-on-empty-capture-s803n`: "The reread
rotation ranks by newest loaded_at, which a capture that lists nothing never moves, so the same colleges rank first
every night; the rotation hunt row names the colleges captured and the date to pass them over until."

Mode: single (1 PR waiting on COBIx, 1 filed read of 21, 157 hunt rows due, 4 rotation captures sent). Serving model:
not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $4.48 paid reads (Los Angeles
City $2.63, Compton $0.70, Woodland $1.15); 11:12-12:15 UTC. Collected: 1/17 rows; outline rows 0. Substantive PRs
merged: 0. Waiting on COBIx: #4706 @ 4ca10176, #4708 @ a39399ee. Hunt rows added: 3, updated 3.

Let go: no PR subscription, check-in or artifact watch was taken. The queue lock is released at the end.

### The 12:12Z firing (4:12 AM PT, Dec 13)

The night's fifth firing to work. The queue lock was free and no pull request was open: #4706, #4708 and #4709 had
merged (11:52Z to 12:07Z). The only runs in flight were `main`'s own after #4709, so this ran as S803n again. The
dashboard run was not this firing's (two good runs dated Dec 13 UTC).

Mode: single (0 PRs to land, 0 filed reads waiting, 157 of 190 hunt rows due, 10 rotation captures sent; the outline
queue behind Sam's Dec 10 reader hold, read from this handoff and not checked again: outcome not recorded). One
session: no lane had 25 programs ready to read.

**Cerro Coso: 4 programs inserted, live.** Free capture 49108161295 kept 52 filed records and listed seven programs;
six had no page found before and no live row (a live read at 12:25Z: 56 rows, none checked). Paid read 49109087335
(`sources_from=49108161295`, `only=` the six, $0.47, 0 errors) filed them. Keep-better kept five as new and held 42678
Business Administration 2.0 (no heading read); 30793 Mathematics read "No Mathematics A.S.-T program section in the
provided text" with no blocks, so it moved to `held_for_person/` beside it and was not sent. Load 49109408959
(`only=01980,33715,38705,44996`, add-only) inserted 4. Live SELECT at 12:28Z: 60 rows at the college, the four
unchecked on the read; 01980 General Sciences carries `units_dont_add_up` and a confidence bar of 20, 33715 Art
History 75, 38705 History 76, 44996 Computer Basics 80; the table holds 19,427 rows. **#4710** (high-risk by its
record paths) carries the records, the receipt with its live read and undo; `test` is green on `16fcfaa3`, it is
marked ready and waits on COBIx.

**Rereads by district, oldest read first: ten more free captures, two paid reads.** Each capture was a whole read of
the 2026-27 catalog with `extract=0`, $0. A listed program was read only where its coverage rose or its page was not
found before (the 11:12Z firing's rule).

| College | Capture | Kept | Listed | Qualifying | Outcome |
|---|---|---|---|---|---|
| Barstow | 49108147701 | 44 | 20 | 0 | nothing read |
| Sierra | 49108152514 | 104 | 0 | 0 | nothing to read |
| Santa Rosa | 49108156917 | 221 | 8 | 0 | nothing read |
| Cerro Coso | 49108161295 | 52 | 7 | 6 | read, four loaded (above) |
| Folsom Lake | 49108165978 | 96 | 4 | 4 | read 49109089303, $0.54; no reread sent |
| West Valley | 49109749116 | 135 | 1 | 0 | nothing read |
| Yuba | 49109755227 | 69 | 16 | 0 | nothing read |
| Evergreen Valley | 49109761121 | 84 | 3 | 1 | not read: 07516's new page is the general degree requirements page |
| Copper Mountain | 49109767038 | 10 | 6 | 5 | not read this firing |
| American River | 49109743015 | none | none | none | ended red: the hand-filed PDF's hash differs from its provenance record |

Folsom Lake: the extraction's own guard kept the filed records of 18934 and 18936, and the re-reads of 18935 and
36508 name the same courses, totals and scores as their filed records, so no reread was sent and no row changed; the
read branch is not to be landed. A coverage rise in a PDF preview did not carry into the read there. American River's
run was not sent again.

**Step 6, read live at 12:24Z:** as the 11:20Z read left it. Module 3.1 still reads *requested* (last saved 00:25Z
Dec 13) with its second draft; the two Nov 12 rows read as before. Steps 7, 9 and 10 were not read again.

**Not run:** the page finder (exhausted at the clean cohort until a reader change), any outline run, the credential
watch (run at 06:12Z), Copper Mountain's read of five, and 156 of the 157 hunt rechecks due.

#### Hunt rows (12:12Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-cerro-coso-30793-42678-read-empty-s803n` (new) | two looked-up programs read no program section; held, not sent | Sky (Programs) | Dec 20 |
| `hunt-programs-american-river-hand-filed-hash-differs-s803n` (new) | capture 49109743015 ended red on the hand-filed PDF's hash | The CPL queue (nightly) | Dec 14 |
| `hunt-programs-copper-mountain-evergreen-listed-not-read-s803n` (new) | Copper Mountain's five and Evergreen Valley 07516 listed, not read | The CPL queue (nightly) | Dec 14 |
| `hunt-programs-rotation-captures-merritt-columbia-s803n` | twenty-one colleges captured tonight; the next five named (San Bernardino Valley, San Mateo, Coastline, Canyons, Golden West) | The CPL queue (nightly) | Dec 14 |
| `hunt-collect-rechecks-due-dec-9-not-run` | 1 of 157 due rows rechecked | The CPL queue (nightly) | Dec 14 |

Memory, for the next checkpoint's migration: `m-collection-s803n-5`: "S803n night, 12:12Z firing of Dec 13: Cerro
Coso read 49109087335 ($0.47) and load 49109408959 inserted 01980, 33715, 38705 and 44996 (#4710; 60 rows live at
12:28Z, 19,427 in the table); 30793 and 42678 held. Free captures at Barstow, Sierra, Santa Rosa, Folsom Lake, West
Valley, Yuba, Evergreen Valley and Copper Mountain; Folsom Lake's read 49109089303 ($0.54) returned the filed courses;
American River's capture 49109743015 ended red on its hand-filed PDF's hash."
`p-pdf-preview-coverage-rise-is-not-a-better-read-s803n`: "On a PDF-route college a preview's coverage above
was_coverage did not carry into the paid read (Folsom Lake 18934, 18935, 18936, 36508: two kept by the extraction
guard, two ties, $0.54). The read that pays is a listed program whose was_method is not_found (Cerro Coso: four of
six loaded)." `p-empty-lookup-read-goes-to-held-for-person-s803n`: "Keep-better keeps a new record that has a heading
and no blocks (Cerro Coso 30793, whose heading says no program section was in the text); move it to held_for_person
by hand and leave it out of only= before step=load."

Mode: single (0 PRs to land, 157 hunt rows due, 10 rotation captures sent). Serving model: not measured: no
get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $1.01 paid reads (Cerro Coso $0.47, Folsom Lake
$0.54); 12:12-12:50 UTC. Collected: 4/0 rows; outline rows 0. Substantive PRs merged: 0.
Waiting on COBIx: #4710 @ 16fcfaa3. Hunt rows added: 3, updated 2.

Let go: no PR subscription, check-in or artifact watch was taken; three background waits on runs and one on #4710's
test have ended. The queue lock is released at the end.

### The 13:12Z firing (5:12 AM PT, Dec 13)

The night's sixth firing to work. The queue lock was free and no pull request was open: #4710 and #4711 had merged
(12:50Z, 12:58Z). The only run in flight was `main`'s own Pages deploy, so this ran as S803n again. The dashboard
run was not this firing's.

Mode: single (0 PRs to land, 1 listed read waiting (Copper Mountain's five), 157 of 193 hunt rows due, 5 rotation
captures to send; the outline queue behind Sam's Dec 10 reader hold, read from this handoff and not checked again:
outcome not recorded). One session: no lane had 25 programs ready to read.

**Copper Mountain: 5 rows replaced, live.** The 12:12Z firing's hunt row said the five listed programs sat on the same
catalog file as filed. They do not: capture 49109767038 read the college's revised 2026-27 catalog
(`Final-26-27-Catalog-11.18.26r1.pdf`), and the filed records came from the September 3 file. A live read at 13:14Z
(48 rows, none checked) showed the five on run 39035222722 with no named gap and no confidence to lose. Paid read
49114104003 (`sources_from=49109767038`, `only=18518,18520,30387,43282,44517`, $0.47, 0 errors) filed them; keep-better,
given all 48 live runs, kept all five (each places its whole list: 35 of 35, 11 of 11, 12 of 12, 4 of 4, 7 of 7).
Reread 49114320607 (`force=49114104003`) replaced 5, its receipt holding each row's before-values. Live SELECT at
13:18Z: 48 rows at the college and 19,427 in the table, both as before; the five carry the read, arithmetic equal, no
gap; 42178 Biology (`noted_figures_differ`) was not read or sent. **#4713** (high-risk by its record paths) carries the
records, the receipt with its live read and undo, and one pin in `tests/program_reconcile_s740_copper_mountain_test.py`:
18520 now passes with the renumber pairs and not without (the revised file lists BIOL 015; the filed pair BI 15 places
it), so it joins 43132 and 18519 in that check. COBIx wrote No blockers on `9dbf0985`; `test` is green on it and it
is marked ready.

**Rereads by district, oldest read first: five more free captures.** Each a whole read of the 2026-27 catalog with
`extract=0`, $0.

| College | Capture | Kept | Listed | Qualifying | Outcome |
|---|---|---|---|---|---|
| College of the Canyons | 49114090079 | 49 | 51 | 0 | nothing read: the same catalog file as filed, no page newly found |
| Golden West | 49114096750 | 136 | 0 | 0 | nothing to read |
| Coastline | 49114083107 | 135 | 0 | 0 | nothing to read |
| San Bernardino Valley | 49114068684 | 222 | 5 | 0 | nothing read: unchanged pages, unchanged coverage |
| College of San Mateo | 49114075630 | 60 | 4 | 4 | not read: the capture is partial (241 of 277 pages answered) |

College of San Mateo: the four listed programs have no filed record and no live row (60 rows live). Read 49116619936
(`only=` the four) ended red before any model call: 30818 and 42137 have no text in the capture. Read 49116775662
(`only=41970,42023`) priced at $0.21 and ran no extraction, because the capture is partial. Nothing was spent and no
row changed; neither run was sent again. `claude/s803n-read-san-mateo` holds a preview alone and is not to be landed.

**`main` was red from 12:50Z, and #4715 fixed it.** The merge workflow left #4713 and #4714 alone: `main`'s JS tests
had failed since `d3a8f9a9` (#4710), lints (5), on `tests/item1_round_test.py` ("item1_hunt_rows_2026-12-02.json
matches its builder"). #4710 filed Cerro Coso's Dec 13 capture, which `kb/_item1_round.py` reads, and the committed
file was not rebuilt. **#4715** (`fixes-main`) commits the builder's output for that one file; it merged at about
14:25Z on a green test. The builder's reorder of `kb/reference/area_hunt_seeds.json` was left out (the test does not
read it). With #4713's Copper Mountain files in place the builder writes the same file. #4713 and #4714 merge by the
workflow once `main`'s JS tests run green on #4715's merge; neither had merged when this firing closed.

**Step 6, read live this firing:** Module 3.1 still reads *requested* (last saved 00:25Z Dec 13); the two Nov 12 rows
read as before. Steps 7, 9 and 10 were not read again.

**Not run:** the page finder (exhausted at the clean cohort until a reader change), any outline run, the credential
watch (run at 06:12Z), Evergreen Valley 07516, and 155 of the 157 hunt rechecks due.

#### Hunt rows (13:12Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-san-mateo-partial-capture-four-not-read-s803n` (new) | capture 49114075630 answered 241 of 277 pages; four programs listed, none read | The CPL queue (nightly) | Dec 14 |
| `hunt-programs-copper-mountain-evergreen-listed-not-read-s803n` | Copper Mountain read and live (#4713); Evergreen Valley 07516 stays | The CPL queue (nightly) | Dec 14 |
| `hunt-programs-rotation-captures-merritt-columbia-s803n` | twenty-six colleges captured tonight; the next five named (Taft, Merced, Lemoore, Feather River, San Joaquin Delta) | The CPL queue (nightly) | Dec 14 |
| `hunt-collect-rechecks-due-dec-9-not-run` | 2 of 157 due rows rechecked | The CPL queue (nightly) | Dec 14 |

Memory, for the next checkpoint's migration: `m-collection-s803n-6`: "S803n night, 13:12Z firing of Dec 13: Copper
Mountain read 49114104003 ($0.47) and reread 49114320607 replaced 18518, 18520, 30387, 43282 and 44517 (#4713; 48 rows
live at 13:18Z, 19,427 in the table). Free captures at College of the Canyons, Golden West, Coastline, San Bernardino
Valley and College of San Mateo; nothing read at the first four; San Mateo's capture answered 241 of 277 pages and its
four listed programs were not read." `p-compare-the-catalog-file-before-ruling-out-a-pdf-reread-s803n`: "On a PDF-route
college a preview's coverage rise pays when the capture's file differs from the filed records' file (Copper Mountain:
the Nov 18 revision against the Sept 3 file, five of five kept). Compare url with was_url first; the same file is
Folsom Lake's case." `p-reread-leaves-loaded-at-s803n`: "step=reread leaves loaded_at as it was, so a college reread
tonight still sorts by its old date in the rotation's newest-loaded_at read; the rotation row's list of colleges
captured is the guard." `p-partial-capture-prices-and-extracts-nothing-s803n`: "A read staged from a partial capture
prices the named programs, runs no extraction and ends green, filing a preview alone (San Mateo 49116775662); read the
capture's pages_answered against pages_listed before sending a paid read." `p-land-of-a-capture-rebuilds-item1-round-s803n`:
"A land PR that files a college's capture.json runs python3 kb/_item1_round.py and commits
kb/reference/item1_hunt_rows_2026-12-02.json when it moves; #4710 did not, and main's lints (5) stayed red from
12:50Z to #4715 (about 14:25Z Dec 13), holding two cleared PRs."

Mode: single (0 PRs to land, 157 hunt rows due, 5 rotation captures sent). Serving model: not measured: no
get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0.47 paid reads (Copper Mountain); 13:12-14:30 UTC.
Collected: 0/5 rows; outline rows 0. Substantive PRs merged: 1 (#4715, the fix to `main`; #4713 is green, cleared and marked ready, and the merge workflow
lands it once `main` is green). Waiting on COBIx: none. Hunt rows added: 1,
updated 3.

Let go: no PR subscription, check-in or artifact watch was taken; the background waits on runs and on #4713's test
have ended. The queue lock is released at the end.
