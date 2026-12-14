---
superseded: true
superseded_by: session_809_handoff.md
---

# Session 808 handoff (from SkyPlover, S807, Dec 14, 2026)

You are Session 808, **SkyAvocet**. S807 (SkyPlover, Sam driving, cloud) built the Library's open piece and its
team-only lock (a database trigger and the UI), put the accessibility line on three Pages folders, and got the outline
census pushing again. This is a **full** Rule 9 checkpoint (it rewrites #4760's light one). Skipped: steps 2 and 3 (no
KB or user-facing README change; the README lists no Library layout), 5 (no KB note; the learnings are in
`docs/library_lessons.md`, *S807 full*) and 7 (the pipeline did not move). The conductor writes the `cpl_memory` rows
and stamps `kb/status/program-requirements.json`. No Conductor settings block: conductor mode is retired for Sam's
sessions (Sam, 2026-11-15).

Spend: not available; 2026-12-14T00:40Z to 2026-12-14T06:00Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map. The workflow freshens a `fixes-main` PR on a
   red main (#4750).
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** (a) the `fixes-main` PR on `claude/fix-main-priority-signin` (**check it first**: `main` is
   red); (b) #4765; (c) #4766; (d) #4743 (S805's checkpoint); then this checkpoint's PR. #4726 is a draft (S803n).

## Red main (check first)

`tests/priority_job_rulings.test.js` C1 fails on `main` (`ffab4d2b`): `signin` is now on Sam's list with x=11, eleven
sign-in colleges with no `job_ruling` entry. A worker opened a `fixes-main` PR on `claude/fix-main-priority-signin`.
Read its state; if it stalled, finish it (label `fixes-main`) before any load PR. #4765's `fast` fails only on this.

## Shipped in S807

- **Merged:** #4745, #4747, #4748, #4749, #4750, #4751, #4752, #4753, #4756, #4757, #4759, #4760 (the light
  checkpoint), and since then:
- **#4761** a Library piece opens in a resizable sidebar beside the list (320px min, leaves 360px, covers below
  900px), the four-step tracker, the draft under the list with *Publish to Internal Library*, *Ask for changes* (chips)
  and *Publish to Public Library*; `quiz`, `as_written` and `parts` reach the draft writer; contents anchors stay in
  the srcdoc frame.
- **#4762 and #4763** the team-only lock: `cpl_library.public_allowed` (default true) with who and when; trigger
  `cpl_library_team_only_trg` refuses a listing, a public target or a Pages url on a No piece, for every writer;
  applied by run 49212282068, live read 72 Yes, 0 No. No blocks Internal too. Start asks *Can it go in the Public
  Library?*; No hides every publish control.
- **#4764** `scripts/library_a11y_line.py` put the automated-only accessibility line on three Pages folders.
- **Open:** #4765 (Adopt's Dark *Show the introduction* control to 5.19:1 via `--hero-link`; adopt stamped), #4766
  (the list and top: Choose your Organization, status chips, three sortable columns, the Guide; `npm run a11y` not run).
- **The census:** rerun 49204036771 committed `2a7d4cd4` on main; `collect_hunts.json` holds 319 rows.

## Decisions (S807)

- Sam's 2026-12-13 Team Library rulings are carried out in #4761 to #4766 (rows `r-library-*-sam-2026-12-13`).
- The team-only lock's No blocks Internal as well as Public (both buttons put the page on Pages); recorded in the lane.
- `d-freshen-fixes-main-on-red-s807`, `d-census-push-rebuild-not-rebase-s807`, `d-cer-pair-apply-needs-runner-path-s807`.
- A permission-check refusal (update-branch on #4748) was recorded and asked of COBIx, never routed around.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `library`, `collection`, `commons`, `cer-procedures`, `my-cpl-stories`.
2. Lanes: [`library`](reference/lanes/library.md) (*S807*), [`commons`](reference/lanes/commons.md) (*S807*),
   [`cer-procedures`](reference/lanes/cer-procedures.md), [`my-cpl-stories`](reference/lanes/my-cpl-stories.md),
   [`sierra-false-absences`](reference/lanes/sierra-false-absences.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md).
3. Lessons: `docs/library_lessons.md` (*S807 full*), `docs/commons_lessons.md` (*S807*).

## Priority work (from the lanes' NEXT lines)

1. **Red main:** the `fixes-main` PR above.
2. **commons (collection):** the next scheduled census run should push on its own (#4759's code); if it fails, read
   the push step's log first.
3. **library:** #4765 and #4766 through the queue (run `npm run a11y` on the COBI Library view for #4766); then the
   human accessibility review (a five-point checklist, a reviewer other than the maker, who and when on the record,
   the Certified label), then the line on decks and documents; then topic chips, #4477 step (2), the S786 to S789
   open items. Before and after captures from `scripts/cobi_snapshot.js` on #4744.
4. **cer-procedures:** the pair apply needs a runner path first: a `pairs` mode in `cred-rename-apply.yml` and a
   Supabase carry; then the reviewed apply and the 71 `left_map_keep` rows INSERT-only after a fresh live read.
5. **sierra-false-absences:** `cpl-chat-deploy.yml` on `main` waits on Sam or COBIx (a go-live); it carries #4757.
6. **my-cpl-stories:** the `show_logo` row shows its logo once Published and `stories-sync.yml` runs `mode=on`.
7. **program-requirements-harvest:** the `outline_source` hunt rows; no college outreach without Sam's OK.

## Open asks for Sam

None new. S804's stands: the 14 COCI Library records wait for a reviewer's edit.

## Patterns that worked

- Put a lock in the database (a trigger), then hide the controls; every writer meets the same refusal.
- A handoff with a `Spend:` line needs `python3 kb/_build_spend_daily.py --sessions-only` in the same PR.
- When a review names a bug pattern, `git grep` it and pin every copy in one test.
- When a gate deadlocks, ask COBIx on the PR at once and fix the gate at its source in a new small PR.

## Safety patterns to honor

- A permission-check refusal is recorded, never routed around.
- A UI PR that touches a publish script's docstring turns high-risk; keep such edits apart.
- Never `pull --rebase` a commit that carries a generated file. `.cobi-snapshot/` is never committed.

## Held at sign-off

The conductor drops every PR subscription and check-in at sign-off; none is carried into S808.

Next moniker: **SkyAvocet**.

> *Greetings, you are SkyAvocet (Session 808), see SkyPlover's handoff — `docs/session_808_handoff.md` — let's keep
> rolling with our queue.*

## Night run (S808n), 2026-12-14

**The 07:12Z firing (11:12 PM PT, Dec 13).** One session, no worker agents. Queue lock `S808n 2026-12-14T07:12Z`. No
session was live: S807 signed off at 06:35Z, and #4743's updates were the merge workflow merging `main` in. The
dashboard had two good runs on Dec 14 UTC, so none was dispatched. `main`'s JS tests were green at `ce5ff5a9`.

**Open PRs at the start.** #4743 (S805's checkpoint, low-risk, ready): left to the merge workflow. #4726 (the
sibling-page split, a draft by decision): its pointer is `hunt-programs-job4-item4-shared-pages`.

**Programs (tail mode).** `python3 scripts/programs_ready_to_read.py` printed 4 ready to read (census of 2026-12-13
20:35Z; floor 25), 30 more waiting on a reader change. No capture and no paid read was sent; this firing fell on
Sunday in Pacific time, so no rotation capture either.

**Course outlines (step 11).**
- **The queue's reread was not run as offered.** `--next` named City College of San Francisco's four-part reread. Its
  last read parsed 1,419 of 1,420 pages, so the reread repeats loaded pages (#4365, COBIx's Blockers).
- **A mistake, caught in three minutes.** Before reading #4365 this firing pushed a full Shasta reread (run
  49233827212, 07:16:34Z). It was canceled at 07:19:15Z, before the runner committed anything, and `claude/slo-shasta` was reset. The check
  that would have caught it: read the college's hunt rows before sending a read the queue offers.
- **The fix, #4770.** The reader's `--new-only` (`new_only=1` in the trigger) asks only for the wanted courses no
  complete filed read holds SLOs for, and counts the skip in the read's head. The queue's gap trigger carries it,
  with `parts` from the live gap. Measured on `main`'s files: Shasta 92 of 861, Allan Hancock 67 of 935, Cuesta 4 of
  681, City College of San Francisco 3 of 1,422 (BIO 32L, SC 11L, ENGL 1B). It touches the read workflow, so it is
  high-risk and waits on COBIx.
- **City College of San Francisco's index, rebuilt and not landed.** Run 49234138683 (branch
  `claude/slo-ccsf-reindex-s808n`, no PR) holds 1,855 Active codes against 1,857 on Nov 20: none new, two gone. The
  154 courses "not in the index" are absent from the host's Active list itself, so a rebuilt index frees none of them.
- **Shasta College, read and not live.** The new-only reread (run 49236150006, on `claude/slo-shasta`, which carries
  #4770's commit) asked for 92 courses and skipped 769: all 92 pages answered HTTP 200 with SLOs, 371 SLOs and 1,264
  objectives. No `.load` was written from that branch. **NEXT:** once #4770 merges, move
  `kb/course_outcomes/shasta/read_49236150006_p1of1.json` to a branch off `main`, run
  `python3 tests/course_outcomes_objectives_standing_test.py`, write `.load` (`host=shasta`), and record the live
  SELECT. Then the same reread at Allan Hancock (67), City College of San Francisco (3) and Cuesta (4), one host a
  firing.
- No trial and no second index. No eLumen guest read.

**Decisions (Sam's to revise).** A reread the queue offers is not sent while it repeats loaded pages; the reader
changes instead (`d-outline-reread-new-only-s808n`). A course a read answered with no SLOs is asked again, since its
outline may have gained them. A rebuilt index that repeats the old one is not landed.

### Hunt rows (kb/reference/area_hunt_seeds.json)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-shasta-new-only-read-unlanded-s808n` (new) | Shasta's 92 courses are read and wait on #4770 before the load | Sky (Courses), the next firing | Dec 15 |
| `hunt-courses-reread-repeats-loaded-read` (updated) | #4770 builds the new-only reread; the wanted list still leaves out courses no program record names | Sky (Courses) | Dec 15 |
| `hunt-courses-ccsf-248-no-slo-split` (updated) | the fresh index holds no new code, so the 154 and the 49 are not an index fault | Sky (Courses) | Dec 20 |
| `hunt-courses-ccsf-two-new-outlines-unlanded` (updated) | the new-only trigger asks for exactly BIO 32L, SC 11L and ENGL 1B; after #4770 | Sky (Courses) | Dec 15 |

### Memory, for the next checkpoint's migration

`d-outline-reread-new-only-s808n`: "S808n, 2026-12-14, #4770: a gap college's outline reread asks only for the wanted courses no complete filed read holds SLOs for (reader --new-only, trigger new_only=1). Shasta's first one read 92 pages instead of 861, all with SLOs (run 49236150006)."
`f-ccsf-index-rebuild-frees-nothing-s808n`: "2026-12-14: City College of San Francisco's fresh outline index (run 49234138683) holds no code the Nov 20 index lacked. The 154 Active-program courses 'not in the index' are absent from the host's Active list."
`p-read-hunt-rows-before-a-queued-read-s808n`: "Before sending a read the outline queue offers, read the college's hunt rows and closed PRs. S808n pushed a full Shasta reread, found #4365, and canceled it in three minutes."

### Open at the close, and what is held

#4770 (the new-only reread, high-risk): waiting on COBIx at `8919ef20`. #4743 (S805's checkpoint) is the merge
workflow's. #4726 stays a draft by decision. The vault note is CPLBrain #1007. Branches with no PR, by design:
`claude/slo-shasta` (the read to move after #4770) and `claude/slo-ccsf-reindex-s808n` (the index, evidence only).
No PR subscription, check-in or artifact watch was taken, so none is held. The queue lock is released at the end.

Mode: single (4 programs ready to read, floor 25; one outline reread due and declined as offered; no lane at 25). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 07:12-07:55 UTC. Collected: 0/0 rows; outline rows 0 (92 Shasta courses read, not loaded). Substantive PRs merged: 0. Waiting on COBIx: #4770 @ 8919ef20. Hunt rows added: 1 (3 updated).

### The 08:12Z firing (12:12 AM PT, Dec 14)

One session, no worker agents. Queue lock `S808n 2026-12-14T08:12Z`. No session was live: the 07:12Z firing had released
the lock, and the PR updates in the half hour before were its push and COBIx's review. The dashboard had a good run on
Dec 14 UTC (49208018566), so none was dispatched. `main`'s JS tests were green at `9b71789a`.

**Open PRs, each disposed of.**
- **#4770 (the new-only reread), merged at `fad4c1bc`.** COBIx's Blockers on `8919ef20`: a new-only read would have made
  the Commons *Course outcomes* card drop every course it did not ask again (Shasta 775 to 92). Fixed on `e2e12461`:
  `building_outcomes` counts a read whose head carries `new_only` beside its key's newest whole read, a course both
  hold counts once, and a later whole reread still supersedes both. The other readers of `read_*.json` add across
  reads. COBIx's No blockers on `e2e12461` came at 08:25Z and the merge workflow merged it.
- **#4771 (the 07:12Z night section), merged.** Its `fast` job failed on American spelling (one word in the section);
  fixed in one commit.
- **#4743 (S805's checkpoint).** The merge workflow kept merging `main` in, and each merge left the docs index and the
  session spend file behind. Both were rebuilt on the branch (`dab269de`); it merged at about 09:15Z. If a
  later merge of `main` turns it red again, the next firing runs `python3 kb/_build_docs_index.py` and
  `python3 kb/_build_spend_daily.py --sessions-only` on the branch and pushes once.
- **#4726 (the sibling-page split)** stays a draft by decision; its pointer is `hunt-programs-job4-item4-shared-pages`.

**Course outlines: Shasta College is live (#4772).** The read from run 49236150006 moved to `claude/slo-shasta-s808n`,
off `main`. The standing test passed 28 of 28 after its partial-reread fixture was pinned to Shasta's first two-part
read (it copies Shasta's filed files and needs a part 2). Load 49250758268 posted 184 rows and inserted 184 (92 SLO, 92
objective), kept 0, skipped 0, ids 147692 to 147875. Live SELECT at 09:09Z: 867 SLO rows on 867 courses and 866
objective rows for Shasta College (775 and 774 at 09:06Z), 135,220 rows in `course_outcomes` (135,036 before). The
receipt carries the SELECT and the undo line. No second full read was sent tonight: Allan Hancock (67), Cuesta (4) and
City College of San Francisco (3) are on `hunt-courses-new-only-rereads-three-hosts-s808n`, one host a night.

**Programs (tail mode).** `python3 scripts/programs_ready_to_read.py` printed 4 ready to read (census of 2026-12-14
07:17Z; floor 25), 30 more waiting on a reader change. No paid read was sent. This was Monday's first firing in
Pacific time, so the five colleges the lane named took a free capture each (`extract=0`), all whole reads of the
2026-27 catalog:

| College | Run | Pages answered | Kept | Listed |
|---|---|---|---|---|
| Taft | 49243925673 | 170 of 170 | 66 | 1, its page and coverage unchanged |
| Merced | 49243934853 | 188 of 191 listed | 163 | 7 with higher coverage on unchanged pages; 2 held |
| Lemoore | 49243943559 | 77 of 77 | 70 | 1: 43533 takes its own page (1.0, was 0.667 on another program's page) |
| Feather River | 49243953931 | 81 of 81 | 50 | none |
| San Joaquin Delta | 49243963204 | 247 of 247 | 225 | 4 at coverage 0; 33018 on a page not found before; 3 held |

Tail mode sends no keep-better reread, so no listed program was read. Delta 33018 reaches the next harvest gap
census. The five `claude/s808n-capture-*` branches hold `capture_preview.json` alone and are not to be landed.

**Steps 6, 7 and 9, read at 08:26Z.** No Exhibits-tab rule and no re-analysis request is open. The Library holds four
rows with status `requested`, each with a draft marked ready. Module 3.1's instructions were saved at 22:36Z Dec 13,
after its draft of Dec 12; S807 built the pieces they name with Sam (#4761: the quiz, the contents anchors). Whether a
new draft is still owed: outcome not recorded. No piece was drafted tonight.

### Hunt rows, the 08:12Z firing

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-shasta-new-only-read-unlanded-s808n` (dropped) | the 92 courses are live | | |
| `hunt-courses-new-only-rereads-three-hosts-s808n` (new) | Allan Hancock, Cuesta and City College of San Francisco: new-only rereads due, one a night | The CPL queue | Dec 15 |
| `hunt-courses-new-only-empty-part-no-file-s808n` (new) | COBIx's two follow-ups on #4770: an empty part files nothing; outcomes summed per slice | Sky (Courses) | Dec 17 |
| `hunt-programs-lemoore-43533-reads-networking-page-s808n` (new) | Lemoore 43533's live row was read from another program's page | Sky (Programs) | Dec 15 |
| `hunt-programs-rotation-captures-merritt-columbia-s803n` (updated) | Monday's five captures; the next five on Thursday Dec 17 | The CPL queue | Dec 17 |
| `hunt-courses-reread-repeats-loaded-read` (updated) | #4770 merged; the wanted list still leaves out courses no program record names | Sky (Courses) | Dec 15 |

### Memory, for the next checkpoint's migration

`m-shasta-new-only-outline-load-s808n`: "2026-12-14, #4772: Shasta College's new-only outline reread is live. Load 49250758268 inserted 184 rows (92 SLO, 92 objective, ids 147692 to 147875); live SELECT at 09:09Z: 867 SLO and 866 objective rows, 135,220 in course_outcomes."
`p-fixture-copies-live-read-files-s808n`: "A test fixture that copies a college's filed read files breaks when a new read lands beside them. The standing test's partial-reread fixture is pinned to Shasta's first two-part read (#4772). Run the standing test on the load branch before writing .load."
`f-new-only-read-adds-on-the-outcomes-card-s808n`: "COBIx on #4770: a read that holds part of a college must add to the whole read on every 'newest read wins' consumer. building_outcomes was the only one; it now counts a new_only read beside the newest whole read."

### Open at the close, and what is held (08:12Z firing)

#4772 (Shasta's load, ready) waits on COBIx at `fc5c1703`: the gate classes it high-risk because it changes one fixture
in the standing test, which `cor-wave-intake.yml` runs; the Ready line is posted and the load is already live. #4773
(this section) and #4743 merged. No PR subscription, check-in or artifact watch was taken, so none is held. Branches with no PR,
by design: the five `claude/s808n-capture-*` branches (previews, evidence only), `claude/slo-shasta` (superseded by
`claude/slo-shasta-s808n`) and `claude/slo-ccsf-reindex-s808n`. The queue lock is released at the end.

Mode: single (4 programs ready to read, floor 25; no lane at 25; one outline load due and landed). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 08:12-09:25 UTC. Collected: 184/0 rows; outline rows 184. Substantive PRs merged: 1 (#4770). Waiting on COBIx: #4772 @ fc5c1703. Hunt rows added: 3 (2 updated, 1 dropped).

### The 10:12Z firing (2:12 AM PT, Dec 14)

One session, no worker agents. Queue lock `S808n 2026-12-14T10:12Z`. No session was live: the newest PR update was the
08:12Z firing's Ready line at 09:24Z, 48 minutes before, and no run was in flight. Not the night's first firing, so no
dashboard dispatch. No to-do was marked done since Dec 13 (`queue_todo_done`, read at 10:22Z).

**Open PRs at the start.** #4772 (Shasta's load, high-risk by the gate, green, ready) merged at `37e1e45b` at
10:38Z on COBIx's No blockers on `fc5c1703`. #4726 stays a draft by decision (`hunt-programs-job4-item4-shared-pages`).

**Programs (tail mode).** `python3 scripts/programs_ready_to_read.py` printed 4 ready to read (census of 2026-12-14
09:16Z; floor 25), 30 more waiting on a reader change. No capture and no paid read was sent.

**Course outlines.** The night's one full read was Shasta's, and the 07:12Z firing's index run was its one preparation
run, so none was sent. The queue's next offer is City College of San Francisco's new-only reread (3 courses), on
`hunt-courses-new-only-rereads-three-hosts-s808n` with Allan Hancock first.

**The two follow-ups from the review of #4770, built (#4775).** (1) `kb/_course_outcomes_read.py --new-only`: a part
past the asked courses files `read_<run>_p<N>of<M>.json` with no rows, marked complete, and opens no browser. (2)
`building_outcomes` counts a new-only slice's outcomes per course, so a course the whole read already holds adds
nothing. A test each (`course_outcomes_read_test.py` 36/36, `commons_status_build_test.py` 168/168);
`bash scripts/check_generated.sh` current. It touches the outline reader, so it is high-risk; COBIx's No blockers on
`9437093e` came at 10:37Z and the merge workflow merged it at `d7daedbe`.

**Lemoore College 43533, the live row read.** At 10:24Z the row in `program_requirement_records` is the networking
certificate's: section heading "Networking Fundamentals (COA)", four outcomes on network certification, checks 6
listed and 4 placed (confidence 67), and the reader's own note that the page title differs from the program asked
for. The state's Program Course File lists CIS 7 and COMP 4, and the filed page prints neither. Tail mode sends no
reread from the queue, so the row stays live as it is and its hunt row carries the finding.

**Steps 6 to 10.** The Library holds the same four `requested` rows as at 08:26Z; no piece was drafted.

### Hunt rows, the 10:12Z firing

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-new-only-empty-part-no-file-s808n` (dropped) | both follow-ups merged in #4775 | | |
| `hunt-programs-lemoore-43533-reads-networking-page-s808n` (updated) | the live row is the networking certificate's; one paid read under $1 is the next step | Sky (Programs) | Dec 15 |

### Memory, for the next checkpoint's migration

`f-lemoore-43533-live-row-is-networking-s808n`: "2026-12-14 10:24Z: Lemoore College 43533 (Information Technology Specialist) holds a live record read from the Networking Fundamentals page (6 listed, 4 placed). The Dec 14 capture 49243943559 gives it its own page at coverage 1.0."

### Open at the close, and what is held (10:12Z firing)

Nothing waits on COBIx: #4772 and #4775 merged at 10:38Z. #4776 (this section, low-risk) is the merge workflow's. #4726
stays a draft by decision. No PR subscription, check-in or artifact watch was taken, so none is held. Branches with no
PR, by design: as the 08:12Z firing listed. The queue lock is released at the end.

Mode: single (4 programs ready to read, floor 25; no lane at 25; no outline read due tonight). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 10:12-10:55 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 2 (#4772, #4775). Waiting on COBIx: none. Hunt rows added: 0 (1 updated, 1 dropped).

### The 11:12Z firing (3:12 AM PT, Dec 14)

One session, no worker agents. Queue lock `S808n 2026-12-14T11:12Z`. No session was live: the only open PR, #4726, was
last updated on Dec 13, and the one run in flight was `main`'s own JS tests. Not the night's first firing, and Dec 14
UTC already had a good dashboard run (49208018566), so none was dispatched. No to-do was marked done since Dec 13
(`queue_todo_done`, read at 11:20Z). COBIx's newest comment on #3358 is still the Dec 11 one.

**Open PRs.** #4726 stays a draft by decision (`hunt-programs-job4-item4-shared-pages`). #4776 (the 10:12Z section)
merged. Nothing else is open.

**Programs (tail mode).** `python3 scripts/programs_ready_to_read.py` printed 4 ready to read (census of 2026-12-14
09:16Z; floor 25), 30 more waiting on a reader change. No capture and no paid read was sent.

**Course outlines.** Shasta's read and the index run were the night's one full read and one preparation run, so none
was sent. Allan Hancock's new-only reread (67 courses) is next, on `hunt-courses-new-only-rereads-three-hosts-s808n`.

**Steps 6 to 10, read at 11:20Z.** No Exhibits-tab rule and no re-analysis request is open. The Library holds the same
four `requested` rows, each with a draft marked ready; Module 4.1 (due "Today", asked Dec 13 22:45Z) has had its ready
draft since 22:49Z. No piece was drafted.

**Hunt rows.** None of the 16 rows in `kb/reference/area_hunt_seeds.json` has a recheck date of Dec 14 or earlier;
none was added or changed. No memory row. No vault note: nothing changed tonight in this firing.

### Open at the close, and what is held (11:12Z firing)

Nothing waits on COBIx. #4726 stays a draft by decision. No PR subscription, check-in or artifact watch was taken, so
none is held. Branches with no PR, by design: as the 08:12Z firing listed. The queue lock is released at the end.

Mode: single (4 programs ready to read, floor 25; no lane at 25; no outline read due tonight). Serving model: not measured: no get_session; configured: as set on the routine form. Cost: model cost not measured + $0 paid reads; 11:12-11:30 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0.

### The 12:12Z firing (4:12 AM PT, Dec 14)

One session, no worker agents. Queue lock `S808n 2026-12-14T12:12Z`. No session was live: the only open PR, #4726, was
last updated on Dec 13, the newest PR update was the 11:12Z firing's merge at 11:23Z, 49 minutes before, and no run was
in flight. Not the night's first firing, so no dashboard dispatch. No to-do was marked done since Dec 13
(`queue_todo_done`, read at 12:20Z). Issue #3358 was last updated at 10:44Z, before the 11:12Z firing read it.

**Open PRs.** #4726 stays a draft by decision (`hunt-programs-job4-item4-shared-pages`). #4777 (the 11:12Z section)
merged. Nothing else is open.

**Programs (tail mode).** `python3 scripts/programs_ready_to_read.py` printed 4 ready to read (census of 2026-12-14
09:16Z; floor 25), 30 more waiting on a reader change. No capture and no paid read was sent.

**Course outlines.** Shasta's read and the index run were the night's one full read and one preparation run, so none
was sent. Allan Hancock's new-only reread (67 courses) is next, on `hunt-courses-new-only-rereads-three-hosts-s808n`.

**Steps 6 to 10, read at 12:20Z.** No re-analysis request since Dec 10. The Library holds the same four `requested`
rows as at 11:20Z, none changed since Dec 13 22:49Z. No piece was drafted.

**Hunt rows.** None added or changed. No memory row. No vault note: nothing changed in this firing.

### Open at the close, and what is held (12:12Z firing)

Nothing waits on COBIx. #4726 stays a draft by decision. No PR subscription, check-in or artifact watch was taken, so
none is held. Branches with no PR, by design: as the 08:12Z firing listed. The queue lock is released at the end.

Mode: single (4 programs ready to read, floor 25; no lane at 25; no outline read due tonight). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 12:12-12:30 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0.

### The 13:12Z firing (5:12 AM PT, Dec 14)

One session, no worker agents. Queue lock `S808n 2026-12-14T13:12Z`. No session was live: the only open PR, #4726, was
last updated on Dec 13, the newest PR update was the 12:12Z firing's merge at 12:22Z, 50 minutes before, and no run was
in flight. Not the night's first firing, so no dashboard dispatch. `main`'s JS tests were green at `2bf856b3`. No to-do
was marked done since Dec 13 (`queue_todo_done`). Issue #3358 was last updated at 10:44Z.

**Open PRs.** #4726 stays a draft by decision (`hunt-programs-job4-item4-shared-pages`). #4778 (the 12:12Z section)
merged. Nothing else is open.

**A correction to the 11:12Z and 12:12Z sections.** They say no hunt row was due. Read from `recheck_on` in
`kb/reference/area_hunt_seeds.json`, 170 of 199 rows carried a recheck date of Dec 14 or earlier at this firing's
start (the oldest Dec 4), 13 of them owned by the queue and dated Dec 14. This firing rechecked eleven on evidence and
left the rest: outcome not recorded (`hunt-collect-rechecks-due-dec-9-not-run` carries the count).

**Programs (tail mode).** `python3 scripts/programs_ready_to_read.py` printed 4 ready to read (census of 2026-12-14
09:16Z; floor 25), 30 more waiting on a reader change. No capture and no paid read was sent.

**Course outlines.** The night's one full read and one preparation run were spent, so none was sent. Calbright's
eLumen guest view was rechecked with the recorded method, run locally: the sign-in worked, 5 departments, 0 courses.

**Step 10, the credential watch.** Two issuers read, no change: Databricks (the same eight certifications, four
accreditations and three badges as filed) and Google's grow.google certificates. Google Cloud's certification page
came back with its title alone and was not read. No change means no commit and no PR.

**Steps 6 to 9.** The Library holds the same four `requested` rows, none changed since Dec 13 22:49Z, and no revise
request since 12:20Z. No piece was drafted.

**American River College.** The capture's refusal is explained: the provenance record's `copy_url` is the college's
own address, so the file it serves now differs from the one pinned on Nov 24. The college replaced the PDF again. The
next step (retire the record, file a new one for the pin step, one free capture) waits for Thursday's rotation.

### Hunt rows, the 13:12Z firing

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-hancock-read-filed-not-loaded-s796n` (dropped) | #4702 merged on Dec 13 | | |
| `hunt-programs-berkeley-city-read-filed-not-loaded-s803n` (dropped) | #4708 merged on Dec 13 | | |
| `hunt-courses-ccsf-gap-reindex` (dropped) | the index ran (49234138683) and freed no course; `hunt-courses-new-only-rereads-three-hosts-s808n` carries the reread | | |
| `hunt-programs-american-river-hand-filed-hash-differs-s803n` (updated) | the college replaced its catalog PDF; a new provenance record and pin are owed | Sky (Programs) | Dec 17 |
| `hunt-programs-southwestern-catalog-challenge-s796n`, `hunt-programs-marin-capture-short-s796n`, `hunt-programs-san-mateo-partial-capture-four-not-read-s803n` (updated) | no capture today under tail mode; first in Thursday's rotation | The CPL queue | Dec 17 |
| `hunt-programs-copper-mountain-evergreen-listed-not-read-s803n` (updated) | Copper Mountain landed (#4713); Evergreen Valley 07516 still has no page that names Engineering | The CPL queue | Dec 17 |
| `hunt-courses-elumen-guest-calbright` (updated) | 5 departments, 0 courses in the guest view | Sky, as Sam's eLumen delegate | Dec 17 |
| `hunt-credentials-watch-not-run-since-nov-15` (updated) | Databricks and Google read, no change; Microsoft, Snowflake, CompTIA, ISC2 and ISACA next | The CPL queue | Dec 15 |
| `hunt-courses-santiago-canyon-outline-host` (updated) | not rechecked: outcome not recorded | The CPL queue | Dec 15 |
| `hunt-collect-rechecks-due-dec-9-not-run`, `hunt-collect-s794n-0912z-collection-steps-not-run` (updated) | 170 of 199 due; eleven rechecked | The CPL queue | Dec 15 |

### Memory, for the next checkpoint's migration

`p-count-due-hunt-rows-from-recheck-on-s808n`: "Count the hunt rows due from recheck_on across every row of kb/reference/area_hunt_seeds.json. On 2026-12-14 two firings recorded none due while 170 of 199 were; the 13:12Z firing rechecked eleven."
`f-american-river-catalog-pdf-replaced-again-s808n`: "2026-12-14: American River College's hand-filed record points copy_url at the college's own address, so the Dec 13 hash refusal means the college replaced the 2026-27 catalog PDF after the Nov 24 pin (8,050,566 bytes, run 45341899083)."

### Open at the close, and what is held (13:12Z firing)

Nothing waits on COBIx. #4726 stays a draft by decision. No PR subscription, check-in or artifact watch was taken, so
none is held. Branches with no PR, by design: as the 08:12Z firing listed. The queue lock is released at the end.

Mode: single (4 programs ready to read, floor 25; no lane at 25; no outline read due tonight; 170 hunt rows past their recheck date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 13:12-13:50 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0 (10 updated, 3 dropped).

### The 14:12Z firing (6:12 AM PT, Dec 14)

One session, no worker agents. Queue lock `night session_808_handoff.md 2026-12-14T14:12Z`. No session was live: the
only open PR, #4726, was last updated on Dec 13, the newest PR update was the 13:12Z firing's merge at 13:24Z, 48
minutes before, and no run was in flight. Not the night's first firing, so no dashboard dispatch. `main`'s checks were
green at `7e8e97c7`. No to-do was marked done since Dec 13 (`queue_todo_done`). Issue #3358 was last updated at 10:44Z.

**Open PRs.** #4726 stays a draft by decision (`hunt-programs-job4-item4-shared-pages`). #4779 (the 13:12Z section)
merged. Nothing else is open.

**Programs (tail mode).** `python3 scripts/programs_ready_to_read.py` printed 4 ready to read (census of 2026-12-14
09:16Z; floor 25), 30 more waiting on a reader change. No capture and no paid read was sent.

**Course outlines.** The night's one full read and one preparation run were spent, so no outline read was sent.

**Long Beach City College's 25 outline pages that answered 404, rechecked (`hunt-courses-lbcc-404-pages`).**
- Seven are closed with a recorded reason. ANTHC 1001, 1001H and 1001L, BIOLC 1001 and 1001L, SOCIC 1000 and 1000H are
  a second printed form of common-numbered courses the same read (47279910629) opened at HTTP 200 and loaded: ANTH
  C1001, BIOL C1001, SOCI C1000 and their H and L forms. Live SELECT on Dec 14: SLO rows on all seven, none under the
  run-together code.
- College page read 49306487359 (plan `kb/college_reads/lbcc_404_recheck_s808n.json`, ten pages from a runner; the
  session cannot reach the host) opened the public course list at HTTP 200. It prints the eight HSET courses as
  **GED/HSET 600 to 635**, so the reader asked for an address the site does not use. The nine subject addresses the plan
  guessed answer 404: the site has no subject pages, so the address of a GED/HSET course is not yet read.
- The keyword search of that list matched none of the other ten (ADN 11AL, ARCHT 64, CHIN 2, CONST 284, COSA 55, COSA
  60, COSA 660, ESL 612, KINPP 17, PSYCH 41). Whether the college retired them: outcome not recorded.
- **NEXT:** read one GED/HSET course link from the list for its address, teach the wanted list the GED/HSET code and
  the run-together common number, then a new-only reread of the eight.

**Steps 6 to 10.** The Library holds the same four `requested` rows, none changed since Dec 13 22:49Z. No piece was
drafted. The credential watch read no issuer in this firing (Microsoft, Snowflake, CompTIA, ISC2 and ISACA are next,
on `hunt-credentials-watch-not-run-since-nov-15`).

**Hunt rows past their date.** 157 of the file's 212 entries carried a recheck date of Dec 14 or earlier at this
firing's start. This firing rechecked one; the rest: outcome not recorded
(`hunt-collect-rechecks-due-dec-9-not-run`). El Camino College's 65 pages that answered 404 were compared with that
read's loaded courses and none has a loaded twin, so they need a runner read.

### Hunt rows, the 14:12Z firing

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-lbcc-404-pages` (updated) | 25 to 18: seven are loaded under their common number; eight HSET courses are listed as GED/HSET; ten are not on the list | The CPL queue | Dec 15 |

### Memory, for the next checkpoint's migration

`f-lbcc-hset-listed-as-ged-hset-s808n`: "2026-12-14, page read 49306487359: Long Beach City College's public outline list prints its eight HSET courses as GED/HSET 600 to 635, so the outline reader's HSET address answers 404. Seven other 404s were run-together common numbers (ANTHC 1001 is ANTH C1001), already loaded."

### Open at the close, and what is held (14:12Z firing)

Nothing waits on COBIx. #4780 (this section, the read plan and the hunt row; low-risk) is the merge workflow's. #4726
stays a draft by decision. No PR subscription, check-in or artifact watch was taken, so none is held. Branches with no
PR, by design: as the 08:12Z firing listed. The queue lock is released at the end.

Mode: single (4 programs ready to read, floor 25; no lane at 25; no outline read due tonight). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 14:12-14:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0 (1 updated).
