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
  49233827212, 07:16:34Z). It was cancelled at 07:19:15Z, before the runner committed anything, and `claude/slo-shasta` was reset. The check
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
`p-read-hunt-rows-before-a-queued-read-s808n`: "Before sending a read the outline queue offers, read the college's hunt rows and closed PRs. S808n pushed a full Shasta reread, found #4365, and cancelled it in three minutes."

### Open at the close, and what is held

#4770 (the new-only reread, high-risk): waiting on COBIx at `8919ef20`. #4743 (S805's checkpoint) is the merge
workflow's. #4726 stays a draft by decision. The vault note is CPLBrain #1007. Branches with no PR, by design:
`claude/slo-shasta` (the read to move after #4770) and `claude/slo-ccsf-reindex-s808n` (the index, evidence only).
No PR subscription, check-in or artifact watch was taken, so none is held. The queue lock is released at the end.

Mode: single (4 programs ready to read, floor 25; one outline reread due and declined as offered; no lane at 25). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 07:12-07:55 UTC. Collected: 0/0 rows; outline rows 0 (92 Shasta courses read, not loaded). Substantive PRs merged: 0. Waiting on COBIx: #4770 @ 8919ef20. Hunt rows added: 1 (3 updated).
