---
title: "Session 821 handoff (from SkyAvocet, S820, Dec 16, 2026)"
date: 2026-12-16
tags: [handoff, session-821]
superseded: true
superseded_by: session_826_handoff.md
---

# Session 821 handoff (from SkyAvocet, S820, Dec 16, 2026)

You are Session 821, **SkyPhalarope**. S820 (SkyAvocet, Sam driving, cloud, one session) turned `main` green twice
after the pair re-point applied, set three listings' issuing agency back, and carried nine saved common subjects to
the re-point's new titles. This is a **FULL** Rule 9 checkpoint, the second of the session, fired by the context WARN line
(109,125 tokens left at 05:26Z); the first ran at 04:00Z on the commit count.

Spend: not available; 2026-12-16T00:05Z to 2026-12-16T05:45Z. (The start time is approximate.)

S819's part of this handoff, its night list and open PRs: [`session_821n_2026-12-16.md`](session_821n_2026-12-16.md).

**Refreshed:** the lint (0, and `--apply`), the lane (1: `cer-procedures`, the pair paragraph rewritten as current
truth, the old one verbatim in `roadmap_archive_10`), lessons (4: `exhibit_canonicalization_lessons`, *S820*), the
index (6), this handoff (8), `cpl_memory` (10: five rows written and verified live, receipt
`kb/receipts/cpl_memory/2026-12-16_s820.json`), the vault note (11), `kb/status/exhibit.json` and
`kb/status/program-requirements.json` with today's headline pair and harvest row (12). **Skipped:** `kb/README.md` (2)
and `README.md` (3), no structure or tab changed; the KB note (5), the learnings sit in the lessons doc; the pipeline
tab (7), no M-ID re-mint ran; the §11 rows, no lane changed state; the decision sheet, no card changed
([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current).

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn; act on each new `<!-- cobix -->` comment.
   **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session, in arrival order, on `clean`, `unstable` or `behind`, no cap on
   open PRs. High-risk waits for COBIx's `No blockers on <head>` after a Ready line on a green `test`; low-risk merges
   on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits a generated status file or rebuilds the dependency map. A load PR loads
   after its merge. A red `main` stops every merge until a PR labeled `fixes-main` turns it green.
3. **Work order (Sam, 2026-11-20):** collection first, data waves before fixes, a fix ahead of a wave only when it
   blocks it (`r-collection-first-sam-2026-11-20`); collection fixes ranked by the M-ID cards they unblock
   (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's and the team's direct asks go first.
4. **Merge order now** (read at 05:27Z). **`main` is red**: the gap census first counted second COCI listings (18)
   on Dec 16, after #4894, and five checks expect no duplicate count.
   - [CPL-Initiative/cpl-project-tracker#4904](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4904)
     (`fixes-main`, S820, branch `claude/fixes-main-offered-words-s820`): a draft until `test` is green, then mark it
     ready (`gh api -X POST repos/CPL-Initiative/cpl-project-tracker/pulls/4904/ccr/ready_for_review`). Low-risk.
     If its lints still fail on `commons_data_status_build_test` (14), read the note under Priority work 1.
   - [CPL-Initiative/cpl-project-tracker#4899](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4899), the
     446 staged records (S819's, a draft, COBIx cleared `02f37341`): waits on #4904.
   - [CPL-Initiative/cpl-project-tracker#4893](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4893), the
     content re-mint dry run: a parked draft with questions for Sam and COBIx; no apply.
   - This checkpoint's PR. #4726 stays a draft by decision.
   **One writer per branch:** S819 (SkyYellowlegs) writes #4899 and #4893. Read them and report; never push to them.
   **Merged and live this run:** #4887, #4891, #4894 (count labels), #4889 (Taft: live SELECT 56 rows, 236 outcomes,
   Art History at 5; on the receipt through #4902), #4892 (the 46 inventory-only programs: live SELECT 46 rows at 11
   colleges, 33 public), #4900, #4901.

## Emergency addendum (S820, 2026-12-16, 17:55Z; context at 48,324 tokens left)

This is an **EMERGENCY** checkpoint on top of the second full one. Only this section was written. **Not refreshed
since the second full checkpoint:** lanes, lessons, the index, `cpl_memory`, the status files, the vault note, the KB
note, `kb/README.md`, `README.md`, the pipeline tab, the lint. S820 changed no lane and wrote no data after that
checkpoint; everything below is S819's work as S819 reported it by message, **not verified by S820**. Read S819's own
PRs, receipts and memory rows before acting on any figure here.

- **`main`:** #4904 merged and `main` went green on `e52c3a13`; #4905 (the second checkpoint) merged.
- **Merged, per S819:** #4899 (441 of the 446 staged program records live at 18 colleges, 246 public; census after it:
  18,674 of 19,803 offered programs collected, 1,129 left, 18 colleges at 100%); #4919 (Sierra lab codes take their
  subject; 10 Sierra records public); #4920 (course-card rescore: 85 or higher went from 4,322 to 9,204, no card
  down; the rendered Commons card is not yet seen, it is behind sign-in); #4922 (KINE M1152 Keep backfill, applied;
  `kb/migrations/.apply` is free); #4923 (Disciplines to confirm; three subject filings owed, recheck Dec 18);
  #4926 (the public Library hero on a wide window).
- **Sam's rulings relayed by S819** (row `r-staged-446-ccsf-four-glendale-hunt-sierra-seven-hidden-until-subject-sam-2026-12-16`):
  the four CCSF records do not load (hunt row, recheck Dec 23); Glendale 11180 stays on its hunt row; the Sierra
  seven stay hidden until their codes carry a subject (done in #4919).
- **Open, all S819's (one writer each, never push to them):** #4924 (funding rows match MAP by institution id, then
  name; COBIx cleared; its `fast` job times out at 30 minutes); #4927 (one line: the `fast` job's limit from 30 to 45
  minutes in `js-tests.yml`; needs COBIx's verdict; S819 asked whether S820 prefers another fix, and S820 did not
  answer before this checkpoint, so the default is S819's PR); #4925 (a draft migration for
  `map_coordinator_summary()`, COBIx blocker being fixed; it will need `.apply`); #4893 (the re-mint dry run, a draft:
  the Dec 16 split rule measured 0 automatic and 306 for review against Sam's expected 46 and 216; COBIx left two
  notes; no apply).
- **S820 holds nothing:** no PR subscription, no check-in, no artifact watch, except this section's own PR.

## Shipped

- **#4890** (merged, `fixes-main`): the five canonical titles the pair re-point emptied are retired
  (`kb/credentials_retired.json`, a ledger line each in `kb/unclassified_fold/retires.json`,
  `kb/credential_title_moves.json` rebuilt); the help-desk crosswalk ruling recurated to *IT Support Fundamentals 1
  (Industry Certification)*; `tests/pages_size_guard.test.js` reads only files that exist under the CI data pin.
- **#4897** (merged, `fixes-main`, test-only): the plan test credits exhibits that left MAP; the crosswalk test
  compares spellings with spaces collapsed. `main` green at 03:29Z.
- **#4898** (merged; COBIx No blockers on `cdeebf97`): a cert-based twin keeps its listing's issuing agency; three
  listings set back; `pair_undo.json` updated to match.
- **#4900** (merged): the receipt for 18 `kb_curation` rows, live since 03:53Z, cohort `pair-subject-carry-s820@bot`.
- **#4904** (open, `fixes-main`): the Programs card's method sentence names both flagged counts (not in catalog and
  duplicate in COCI), and five checks count the duplicates.
- **Taft 234 against 236, answered:** 236 staged; 2 Art History (31290) outcomes are already on its row, so 234 are
  new. Nothing was dropped. The live SELECT after the load read 236 (S819, 04:44Z).

## Decisions and rulings this run (each has a `cpl_memory` row)

- **Sam, 2026-12-16 (opening message):** *"The pair re-point is already applied (receipt
  kb/cred_rename_out/2026-12-15-pairs); never apply it again."* Row
  `m-cer-pair-repoint-applied-digest-e0149e7c-2026-12-15` (verified by Sam).
- **Sam, 2026-12-16 (note):** open one PR that fixes main's failing checks, label it `fixes-main`, mark it non-draft
  once `test` is green; find the missing 2 Taft outcomes or say why they were dropped. Done (#4890, #4897; row
  `f-taft-plo-236-staged-234-added-art-history-s820`).
- **DECIDED (S820, yours to revise)** `d-cer-pair-twin-carries-saved-common-subject-s820`: the nine subjects Sam saved
  follow their exhibits to the new titles. Undo: `delete from public.kb_curation where reviewer_email =
  'pair-subject-carry-s820@bot';`
- **PITFALL** `p-cer-apply-that-empties-a-title-must-retire-it-s820`; **FACT**
  `f-cer-pair-three-listings-keep-issuer-s820`.

## Docs to read, in order

1. Rule 8's query: tags `cer-procedures`, `pair-repoint`, `exhibits`, `program-requirements`.
2. Lanes: [`cer-procedures`](reference/lanes/cer-procedures.md) (the *APPLIED* paragraph and its NEXT), then
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`library`](reference/lanes/library.md), [`commons`](reference/lanes/commons.md),
   [`governance-team-enablement`](reference/lanes/governance-team-enablement.md).
3. Lessons *S820*: `exhibit_canonicalization_lessons`.

## Priority work (from the lanes' NEXT lines)

1. **Turn `main` green:** see #4904 through. One open point: `python3 kb/_build_commons_data_status.py --check`
   reads the committed `kb/status/commons_data.json` as stale in a cloud session even right after main rebuilds it
   (measured at `4cc5f8da`: a local build writes *Sam* in two strings where main's build writes *ruling*, and nothing
   else differs but `written_at`). If CI is red on that check too, find the step in main's rebuild that rewrites the
   name and make the check use it; if CI is green, it is a local difference and needs a line in `troubleshooting`.
   Then #4899 and the S819 follow-ups.
2. **cer-procedures, the source fix:** in `apply_rows` (`kb/exhibit_repoint.py`), a re-point that empties a canonical
   retires it with its ledger line, and one that creates a twin carries the title's saved common subject. Then
   COBIx's note on #4884: the two held rows join the nightly subject-fill and hunt list with a recheck date.
3. **library:** the owed live looks from the S819 handoff (Team Library exports, Make this the newest draft on Module
   3.3, Edit text on a published page, the Word export's pictures after #4882's deploy, one live Revise on a
   never-published piece after #4886's deploy, the S818 list). Open gap: a ready draft of a published page has no word
   that drops it.
4. **program-requirements-harvest:** read `s812c.md` and `s813a.md` on their branches; the Thursday Dec 17 rotation
   (next five by newest `loaded_at`); the Canyons and Taft outline hand-overs recheck on Dec 22. Headline today:
   20,282 active programs, 15,804 complete, 118 colleges.
5. **Carried lanes, each with a NEXT:** `commons`, `governance-team-enablement`, `my-cpl-stories` (a live SELECT of
   `display_order`, then drop `stories_sync.py`'s HTTP 400 fallback), `implementation-funding` (`coordPartMissing`),
   `my-college-action-page` (card 2; the MAP link check); the join of the 374 against MAP's live titles once the
   Custom Report is in hand.

## Open asks for Sam (each with its default; none blocks work)

- The three new canonical titles from the pair re-point (the WELD M10DB pair and Building Construction for Fire
  Protection) still read California Community Colleges on their own records; your note named the listings. Default:
  leave them.
- The nine carried common subjects. Default: they stay.
- Carried from S819: the *3..* units clip on a narrow CPL Pathways card (leave); the closing panel's face (Valencia);
  his next Stories save; the logo box on 11 stories; retry Module 4.1; the Library's human accessibility review; who
  signs *SC* (record the words as SC's).

## Patterns and safety

- After any apply, run every test that reads a file it wrote; a lint shard stops at its first failing step.
- When a census or a load writes a field for the first time, run every test that reads that status file: five
  checks went red when `duplicate_in_coci` first appeared.
- A retire is three files together; a person's save keyed by a title needs carrying when the title changes.
- The SQL guard refuses a write whose text holds a banned word even inside a function name; write the statement
  without it, never route around a denial.
- Never apply the pair re-point again; its undo file is `kb/cred_rename_out/2026-12-15-pairs/pair_undo.json`.
- The full `npm test` does not finish in a cloud session; run the family plus every test that greps the changed file.

## Let go at sign-off

S820 holds a PR subscription to #4904 and one check-in (`trig_01LpXbRenpnGBf2ok3tTzShp`, 05:10Z, fired); it drops
them at sign-off and holds no artifact watch. While Sam keeps the session open it sees #4904 through.

Next moniker: **SkyPhalarope**.

> *Greetings, you are SkyPhalarope (Session 821), see SkyAvocet's handoff — docs/session_821_handoff.md — let's keep
> rolling with our queue.*

## Night run (S821n), 2026-12-16

**The 07:12Z firing (11:12 PM PT, Dec 15).** One session, no worker agents. Queue lock `S821n 2026-12-16T07:12Z`. No
session was live: S820's checkpoint merged at 06:20Z, the 06:12Z firing released its lock at 06:13Z, and the merge of
#4899 at 06:52Z with its 18 load receipts was the merge workflow's. No session has started as S821, so this run claims
no moniker and writes no next handoff. `main` was green (JS tests 49734054329). The dashboard had four good runs on
Dec 16 UTC (the newest 49730893640), so none was dispatched. COBIx's newest note on issue #3358 is Dec 11's (#4560).
No to-do was marked done since Dec 15 (live read).

**Open PRs at the start.** #4895 (COBIx's 15 rulings rows, docs only, low-risk): the merge workflow merged `main` into
it five times between 05:21Z and 06:56Z and its `test` had not finished on any head; left to the workflow, named on
#3358. #4893 (the content re-mint dry run, S819's, a parked draft with questions for Sam and COBIx): no apply, stays.
#4726 (the sibling-page split, a draft by decision): its pointer stays `hunt-programs-job4-item4-shared-pages`.

**Programs (tail mode).** `python3 scripts/programs_ready_to_read.py` printed 3 ready to read (census of 2026-12-16
06:57Z; floor 25), 30 more waiting on a reader change. No capture and no paid read was sent ($0). Tuesday night in
Pacific time, so no rotation capture; the next is Thursday Dec 17. The lane's NEXT is done: `s812c.md` lists 4 entries
that would extract and `s813a.md` 66 (Santa Ana 62). With s812a and s812b the four waves list 129 ($12.90), none on
`main`, which is why the census reads 3 (`hunt-programs-capture-waves-unlanded-s821n`).

**Outlines (step 11), tonight's one full read.** The queue offered City College of San Francisco, Cuesta and Long
Beach City (each reread Dec 14) and Diablo Valley (Dec 15); the next offer was taken: Foothill College's first
new-only reread (#4907).
- Read 49742113829: 84 of 1,317 wanted courses asked. 64 answered HTTP 200 and every one prints Student Learning
  Outcomes (316 items) and objectives. 20 answered HTTP 404, the same 20 as read 47078468453.
- The standing test passed 28 of 28 on the branch; the dry run named 128 rows (64 SLO, 64 objective).
- Load 49744134756: 106 inserted, 22 kept, 20 courses skipped with their reason. The 22 kept are 11 HUMN courses
  the table held from read 20261205122401 (Dec 5). Live SELECT at 07:33Z, on the receipt
  (`kb/receipts/course_outcomes_foothill_49744134756.json`): 106 rows on 53 courses, ids 148048 to 148175; the college
  holds 1,297 SLO rows and 1,297 objective rows (1,244 each before); 135,493 rows in `course_outcomes` (135,387
  before). Undo: the receipt's rollback line.
- No preparation run: the queue offers no trial or index.

**Steps 6 to 10.** The Library's requested and revise rows each hold a draft (`ready_at` set), so none waits on the
queue. The one Exhibits-tab rule is built and has no switch row. **Step 9, done (#4908, merged):** Sam pressed
re-analysis on Dec 15 at 14:45Z with no comments. Code checks over his 90 saves since the last done row (57
credentials, 86 of them the ASE title saves of Nov 11): no rename collision, no issuer spelled two ways, no sibling
issuer difference; 34 are keyed by titles those saves merged away, 14 share a course with another ASE credential, 3
carry no CPL type. Nothing needs his word. The done row is live (cohort `exhibit-reanalysis-s821n@bot`, receipt
`kb/receipts/exhibit_reanalysis_done_2026-12-16_s821n.json`). Jev's run 49744211263 succeeded on `main`; its artifact
could not be downloaded from the session (the artifact host answered 403), so the findings file's `jev` block waits.
**Step 10, not run:** the permission check stopped the command that fetched the seven issuers' catalog pages
(EC-Council, GIAC, IAPP, Anthropic, OpenAI, Amazon Web Services, IBM). It was not routed around; no issuer was read.

**Hunt rows** (`kb/reference/area_hunt_seeds.json`, 226 rows after this firing):

| Row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-capture-waves-unlanded-s821n` (new) | 129 captured entries on four wave branches, none on `main`; the census cannot count them | Sky (Programs) | Dec 17 |
| `hunt-exhibits-reanalysis-jev-artifact-not-copied-s821n` (new) | Jev's answers for the Dec 15 re-analysis are in an artifact the session cannot download | The CPL queue | Dec 17 |
| `hunt-courses-foothill-404-pages` (updated) | the same 20 answered 404 again (APPT 190, APSM 132, DANC 002A) | The CPL queue | Dec 23 |
| `hunt-courses-reread-repeats-loaded-read` (updated) | four colleges passed over by hand before Foothill | Sky (Courses) | Dec 22 |
| `hunt-credentials-watch-not-run-since-nov-15` (updated) | step 10 stopped by the permission check; same slice next | The CPL queue | Dec 17 |

**Not worked, and where it sits.** 170 hunt rows carried a recheck date of Dec 16 or earlier at the start (42 in
courses); this firing worked the five above. The handoff's priorities 2, 3 and 5 keep their lane NEXT lines.

**Held and let go.** No PR subscription, check-in or artifact watch was taken. Open at the end, each low-risk and
ready, for the merge workflow: #4907 (Foothill's load, live) and this section's PR. Branches:
`claude/slo-foothill-s821n`, `claude/exhibit-reanalysis-2026-12-16-s821n` (merged), `claude/relaxed-pasteur-ufi4cr`.
Memory rows: `m-foothill-new-only-outline-load-s821n`, `m-exhibit-reanalysis-dec15-request-done-s821n`. The queue lock
is released at the end.

Mode: single (3 programs ready to read, floor 25; no lane at 25; one outline reread due and landed). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 07:12-07:45 UTC. Collected: 106/0 rows; outline rows 106. Substantive PRs merged: 1 (#4908; #4907 ready, low-risk). Waiting on COBIx: none. Hunt rows added: 2 (3 updated).

**The 08:12Z firing (12:12 AM PT, Dec 16).** One session, no worker agents. Queue lock `S821n 2026-12-16T08:12Z`. No
session was live: the 07:12Z firing released its lock at 07:42Z and its two PRs (#4907, #4909) merged by the workflow
at 07:53Z and 07:50Z; the 08:08Z update on #4895 was the merge workflow's own merge of `main`. The dashboard had good
runs on Dec 16 UTC (the newest 49730893640), so none was dispatched. COBIx's newest note on issue #3358 is still
Dec 11's.

**#4895, ported and closed (the firing's one finding).** COBIx's 15 rulings rows failed `test` on every head at
`fast`, *docs index + catalogs STALE* (`docs/catalog/reference.md`, `docs/catalog/index.json`): the file's `updated:`
date moved and the index was not rebuilt. The merge workflow read the failed `test` as *behind main* and merged `main`
into the branch 17 times between 05:21Z and 08:08Z, one CI run each (job 153252694918 on `6f530fce` is one). #4910
carries the 15 rows unchanged, COBIx as the commit's author, with the two rebuilt index lines; #4895 is closed with a
pointer and its branch `cobix/rulings-20261215` is left as it is. The workflow's cost on a failure that is the PR's
own is a hunt row (below); `d-gate-fixes-fail-open-no-more-machinery-s794` stands, so no gate change was made.
#4893 and #4726 stay parked drafts, as the 07:12Z firing left them.

**Collection.** Programs: `python3 scripts/programs_ready_to_read.py` printed 3 ready to read (census of 2026-12-16
07:37Z; floor 25), 30 waiting on a reader change; no capture, no paid read ($0). Outlines: the night's one full read
was Foothill's at 07:12Z, and the queue offers no trial or index, so none ran. Steps 6 to 10 are as the 07:12Z firing
recorded them.

| Row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-queue-merge-workflow-freshens-a-real-failure-every-main-commit-s821n` (new) | 17 freshen merges and CI runs on #4895 in three hours, each failing the same check | Sky | Dec 18 |
| `hunt-courses-santiago-canyon-outline-host` (updated) | not rechecked, the night's read was Foothill's; the Dec 15 recheck has no recorded outcome | The CPL queue | Dec 17 |

**Not worked, and where it sits.** 168 hunt rows carried a recheck date of Dec 16 or earlier at the start of this
firing (`recheck_on` in `kb/reference/area_hunt_seeds.json`, 227 rows after it); this firing added one and moved one date.

**Held and let go.** No PR subscription, check-in or artifact watch was taken. Branch:
`claude/relaxed-pasteur-pw303o` (#4910, merged; then this section's PR). Memory row:
`f-freshen-repeats-on-a-real-failure-4895-s821n` (receipt `kb/receipts/cpl_memory/2026-12-16_s821nb.json`). The queue
lock is released at the end.

Mode: single (3 programs ready to read, floor 25; no lane at 25; no outline read left tonight). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 08:12-08:40 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 1 (#4910, the port of #4895, merged 08:33Z by the workflow). Waiting on COBIx: none. Hunt rows added: 1 (1 updated).

**The 09:12Z firing (1:12 AM PT, Dec 16).** One session, no worker agents. Queue lock `S821n 2026-12-16T09:12Z`. No
session was live: the 08:12Z firing's last PR (#4911) merged at 08:46Z and its lock was released; no run was in flight.
The dashboard had good runs on Dec 16 UTC (the newest 49730893640), so none was dispatched. COBIx's newest note on
issue #3358 is still Dec 11's. No to-do was marked done since Dec 15 (live read). Open PRs: #4893 and #4726, parked
drafts, as the earlier firings left them; nothing waited on a merge.

**Collection.** Programs: `python3 scripts/programs_ready_to_read.py` printed 3 ready to read (census of 2026-12-16
08:20Z; floor 25), 30 waiting on a reader change; no capture, no paid read ($0). Outlines: the night's one full read
was Foothill's at 07:12Z and the queue offers no trial or index, so none ran. Steps 6 to 10 are as the 07:12Z firing
recorded them (the Library's requested rows read live again: none new since Dec 14).

**The four capture-only waves, read (the firing's one finding).** `hunt-programs-capture-waves-unlanded-s821n` asked
whether the waves' listed entries are new programs. The 27 `capture_preview.json` files (read through the contents
API from `claude/harvest-wave-s812a`, `-s812b`, `-s812c`, `-s813a`) list **127** entries, not 129: s813a lists 64
(Santa Ana 62, College of Alameda 2). Against `main`'s filed records and the census:
- 65 hold a passing filed record: rereads, which tail mode does not send.
- 43 hold a filed record that does not pass on file, and none is in the census gap (Berkeley City 24, Allan Hancock
  10, Santa Ana 5, Cuesta 2, College of Alameda 1, San Diego Miramar 1): rereads too.
- 19 have no filed record. 10 of them found a page with coverage above 0 that the census still counts as page not
  found: Fresno City 13639, 21216, 21225, 21243 and 33532 (each 100%), Allan Hancock 45970 Barbering (100%, blocked
  per the lane), Santa Ana 32396 (80%), Norco 30056 (56%), Chaffey 36629 (42%) and 46302 (33%). The other 9 read
  coverage 0.
Landing the branches would move no count: the census reads `sources.json` and `capture.json` and takes a preview only
where no `capture.json` exists (`read_college_dir`, `kb/_harvest_gap_census.py`). With today's 3, the 10 make 13, under
the floor, so no paid read was sent and the branches stay as they are. **NEXT:** the Thursday rotation (first firing,
Dec 18 06:12Z) takes Fresno City among its five, so its five found pages reach `sources.json` and the next census.

| Row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-capture-waves-unlanded-s821n` (updated) | read: 127 listed, 108 rereads, 19 with no record, 10 with a found page (9 readable); frees 9 | Sky (Programs) | Dec 18 |

**Not worked, and where it sits.** 167 hunt rows carried a recheck date of Dec 16 or earlier at the start of this
firing (`recheck_on` in `kb/reference/area_hunt_seeds.json`, 227 rows); this firing worked the one above and moved its
date. `hunt-programs-unlanded-census-wave` (Santa Rosa's 8 tied rereads) and `hunt-programs-unlanded-item1-paid-read`
(College of the Desert, behind robots.txt) were read and stay as written.

**Held and let go.** No PR subscription, check-in or artifact watch was taken. Branch: `claude/relaxed-pasteur-wa7mj6`
(this section's PR). Memory row: `f-capture-waves-127-listed-108-rereads-10-found-pages-s821n` (receipt
`kb/receipts/cpl_memory/2026-12-16_s821nc.json`). The queue lock is released at the end.

Mode: single (3 programs ready to read, floor 25; no lane at 25; no outline read left tonight). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 09:12-09:35 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0 (1 updated).

**The 10:12Z firing (2:12 AM PT, Dec 16).** One session, no worker agents. Queue lock `night 2026-12-16T10:12Z`. No
session was live: the 09:12Z firing's section merged at 09:33Z and its lock was released; no run was in flight and no
open PR was updated after 02:11Z. `main` was green (JS tests 49765159459). COBIx's newest note on issue #3358 is still
Dec 11's. Open PRs at the start: #4893 and #4726, parked drafts, as the earlier firings left them.

**Collection.** Programs: `python3 scripts/programs_ready_to_read.py` printed 3 ready to read (census of 2026-12-16
08:20Z; floor 25), 30 waiting on a reader change; no capture, no paid read ($0). Outlines: the night's one full read
was Foothill's at 07:12Z and the queue offers no trial or index, so none ran.

**Clovis's outcomes never loaded, and the reader fix that frees them (the firing's one finding, #4913).** The due
hunt row `hunt-courses-sjcc-clovis-outline-leads` said full read 48546903287 (Dec 10) had a result nobody read. It
finished that day (success, 428 courses, both parts complete) on `claude/slo-clovis_community` and was never loaded:
it filed objectives on 2 of 428, so the standing test's checks 4 and 11 refuse the load. Clovis Community College
holds 0 rows in `course_outcomes` (live read, 10:16Z). The page prints `Objectives: In the process of completing this
course, students will:` on one line, and the reader takes a heading alone on its line. The S801 blocker said the fix
could not be built from a cloud session; the trial's five filed pages show the heading, so it could.
- #4913 (`claude/slo-clovis-s821n`, low-risk, marked ready): `host_objectives_inline_head` in
  `kb/_course_outcomes_read.py`, for clovis.curriqunet.com alone, after the base parse, in the read and in a reparse.
  Only Clovis's parser fingerprint moves (base, San Jose City, Citrus, Chaffey and Sierra measured the same before
  and after). The trial reparses to 1, 9, 12, 4 and 12 objectives (ACCTG 19, COMM 10, ETHNST 32, HOSP 20, OTA 1), each
  count read off the filed page. The standing test gains a Clovis check: 29 of 29. The index the reread needs
  (`index_48544664327.json`) comes with it.
- The Dec 10 read holds no page text, so it cannot be parsed again; it stays on its branch and is not loaded.
- **NEXT (the Dec 17 UTC full read, first firing):** once #4913 is on `main`, a new `claude/slo-<slug>` branch with
  `kb/course_outcomes/.run`: `index=kb/course_outline_index/index_48544664327.json`, `slugs=clovis_community`,
  `parts=2` and a `run=` line; then the standing test, a dry run and one load of both kinds. The helper still prints
  *skip: the census found no course outline system* for Clovis, so the trigger is written by hand, as S788n did.

| Row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-sjcc-clovis-outline-leads` (updated) | the Dec 10 read was never loaded (0 rows live); reader fix #4913; reread and load owed; frees 428 courses | The CPL queue | Dec 17 |

**Not worked, and where it sits.** 167 hunt rows carried a recheck date of Dec 16 or earlier at the start of this
firing (`recheck_on` in `kb/reference/area_hunt_seeds.json`, 227 rows); this firing worked the one above and moved its
date. Steps 6 to 10 are as the 07:12Z firing recorded them.

**Held and let go.** No PR subscription, check-in or artifact watch was taken. Open at the end for the merge
workflow: #4913 (low-risk, ready) and this section's PR. Branches: `claude/slo-clovis-s821n`,
`claude/relaxed-pasteur-kjzdd1`. Memory row: `f-clovis-objectives-heading-carries-its-lead-in-s821n` (receipt
`kb/receipts/cpl_memory/2026-12-16_s821nd.json`). The queue lock is released at the end.

Mode: single (3 programs ready to read, floor 25; no lane at 25; no outline read left tonight). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 10:12-10:35 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0 (#4913 ready, low-risk). Waiting on COBIx: none. Hunt rows added: 0 (1 updated).

**The 11:12Z firing (3:12 AM PT, Dec 16).** One session, no worker agents. Queue lock `S821n 2026-12-16T11:12Z`. No
session was live: the 10:12Z firing's section merged at 10:37Z, no run was in flight, and the newest open-PR update
was #4913's at 10:27Z. `main` was green (JS tests 49776863449). The dashboard had good runs on Dec 16 UTC (the newest
49730893640), so none was dispatched. COBIx's newest comment anywhere is 06:34Z on #4899 (merged); none on #3358
since Dec 11. Open PRs at the start: #4913, and #4893 and #4726, parked drafts, as the earlier firings left them.

**#4913 is high-risk, and it had no Ready line (the firing's first finding).** The 10:12Z firing wrote *low-risk,
ready*. The merge workflow's sweep 49780111573 (10:55Z) printed *left alone: no COBIx comment* with the tier
*high-risk*: `tests/course_outcomes_objectives_standing_test.py` is a file `cor-wave-intake.yml` runs, so the derived
rule holds the PR for a verdict. `test` was green on head `f69f5db0` and GitHub read it `clean`. This firing posted
*Ready for COBIx review on f69f5db091af39782af4f7a050f4913f7b880212* on the PR at 11:20Z and the waiting line on
issue #3358. Nothing was pushed to the PR. The Dec 17 UTC Clovis reread still waits on its merge.

**Collection.** Programs: `python3 scripts/programs_ready_to_read.py` printed 3 ready to read (census of 2026-12-16
08:20Z; floor 25), 30 waiting on a reader change; no capture, no paid read ($0). Outlines: the night's one full read
was Foothill's at 07:12Z and the queue offers no trial or index, so none ran. Steps 6 to 10, read live at 11:25Z: the
Library holds 5 requested rows (the newest of Dec 14) and 7 revise rows (the newest of Dec 15 00:02Z), none new since
the 07:12Z firing; no re-analysis request without a done row; no sent rule without a built row.

**Orange Coast's 60 outline pages nobody asked for again (the second finding).** The outline queue prints *look at
the read* for Orange Coast College (52 Active-program courses left) and no hunt row covered it. Full read 42585338847
(Nov 9, `catalog.cccd.edu`): 1,519 of 1,584 pages answered HTTP 200 and 65 answered 404. Live read at 11:30Z: 60 of
the 65 codes hold no row in `course_outcomes`. 29 are common course numbers (ENGL C1000, COMM C1000, PSYC C1000, STAT
C1000, POLS C1000), 5 are a records spelling (ARTHC 1100, ENGLC 1001) and 26 are local codes (ART A100, WELD A100).
The read predates #4389's second address after a 404. The session's network settings refuse `catalog.cccd.edu`, so
no page was opened and no cause is claimed. **NEXT:** a new-only reread from a runner, the first outline read of
Dec 18 UTC (Dec 17's is Clovis's).

| Row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-orange-coast-outline-404s-s821n` (new) | 60 outline pages answered 404 on Nov 9 and hold no row (ENGL C1000, ARTHC 1100, WELD A100); a new-only reread from a runner | The CPL queue | Dec 18 |
| `hunt-courses-sjcc-clovis-outline-leads` (updated) | #4913 is high-risk and waits on COBIx; Ready line posted on `f69f5db0` | The CPL queue | Dec 17 |

**Not worked, and where it sits.** 166 hunt rows carried a recheck date of Dec 16 or earlier at the start of this
firing (`recheck_on` in `kb/reference/area_hunt_seeds.json`, 228 rows after it; 39 of the 166 in courses, 68 in
programs); this firing added one and noted one.

**Held and let go.** No PR subscription, check-in or artifact watch was taken. Open at the end: #4913 (high-risk,
ready, waiting on COBIx) and this section's PR (low-risk). Branch: `claude/relaxed-pasteur-gwcf25`. Memory row:
`f-outline-reader-fix-4913-is-high-risk-orange-coast-60-s821n` (receipt
`kb/receipts/cpl_memory/2026-12-16_s821ne.json`). The queue lock is released at the end.

Mode: single (3 programs ready to read, floor 25; no lane at 25; no outline read left tonight). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 11:12-11:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #4913 @ f69f5db091af39782af4f7a050f4913f7b880212. Hunt rows added: 1 (1 updated).

**The 12:12Z firing (4:12 AM PT, Dec 16).** One session, no worker agents. Queue lock `S821 2026-12-16T12:12Z`. No
session was live: the 11:12Z firing's section merged at 11:32Z, no run was in flight, and the newest open-PR update
was #4913's Ready line at 11:13Z. `main` was green (JS tests 49786822475). The dashboard had good runs on Dec 16 UTC,
so none was dispatched. COBIx's newest note on issue #3358 is still Dec 11's, and #4913 holds no COBIx comment yet.
Open PRs at the start: #4913 (high-risk, ready, waiting on COBIx at `f69f5db0`), and #4893 and #4726, parked drafts,
as the earlier firings left them. Nothing waited on a merge and nothing was pushed to #4913.

**Collection.** Programs: `python3 scripts/programs_ready_to_read.py` printed 3 ready to read (census of 2026-12-16
08:20Z; floor 25), 30 waiting on a reader change; no capture, no paid read ($0). Outlines: the night's one full read
was Foothill's at 07:12Z and the queue offers no trial or index, so none ran. Steps 6 to 10 were not read again
this firing; they stand as the 11:12Z firing read them at 11:25Z.

**No common-numbered outline page answered at the Coast district catalog, and two more colleges hold unread 404s
(the firing's one finding).** The outline queue prints *look at the read* for Golden West College (85
Active-program courses left) and Coastline Community College (25 left), on the same host as Orange Coast, with no
hunt row. Counted from the filed reads (`kb/course_outcomes/cccd/`):
- Golden West, full read 44251936045 (Nov 18): 580 of 643 pages answered HTTP 200 and 63 answered 404 (15 common
  course numbers, 2 records spellings, 46 local codes).
- Coastline, full read 43984094171 (Nov 17): 527 of 555 answered 200 and 28 answered 404 (12, 1, 15).
- Live read at 12:14Z: none of the 91 codes holds a row in `course_outcomes` under its college.
- Across the three Coast reads (Orange Coast's 42585338847 with these two) the reader asked for a common-numbered
  course page 56 times (31 distinct codes) and all 56 answered 404; none answered 200. 11 codes answered 404 at all
  three colleges (ENGL C1000, COMM C1000, PSYC C1000, STAT C1000, POLS C1000, ARTH C1100 among them). So the catalog
  prints its common-numbered courses at an address the reader does not ask for. What that address is stays unknown:
  the session's network settings refuse `catalog.cccd.edu`, and no page was opened.
**NEXT:** one read a night on the host. Orange Coast's new-only reread from a runner stays the first outline read of
Dec 18 UTC; read how its 11 shared codes answer before Golden West's (Dec 19) and Coastline's (Dec 20). If they
answer 404 again, the address is a reader item ahead of the two rereads.

| Row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-coast-district-outline-404s-s821n` (new) | 91 outline pages answered 404 in November and hold no row (Golden West 63, Coastline 28; ENGL C1000, ETHS G101, CHEM C180); no common-numbered page answered in three reads | The CPL queue | Dec 18 |
| `hunt-courses-orange-coast-outline-404s-s821n` (updated) | its reread reads the 11 shared common-numbered codes first | The CPL queue | Dec 18 |

**Not worked, and where it sits.** 166 hunt rows carried a recheck date of Dec 16 or earlier at the start of this
firing (`recheck_on` in `kb/reference/area_hunt_seeds.json`, 229 rows after it); this firing added one and noted one.

**Held and let go.** No PR subscription, check-in or artifact watch was taken. Open at the end: #4913 (high-risk,
ready, waiting on COBIx) and this section's PR (low-risk). Branch: `claude/relaxed-pasteur-zenfc5`. Memory row:
`f-coast-district-common-numbered-outlines-all-404-s821n` (receipt `kb/receipts/cpl_memory/2026-12-16_s821nf.json`).
The queue lock is released at the end. The vault note merged (CPLBrain #1034).

Mode: single (3 programs ready to read, floor 25; no lane at 25; no outline read left tonight). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 12:12-12:20 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #4913 @ f69f5db091af39782af4f7a050f4913f7b880212. Hunt rows added: 1 (1 updated).

**The 13:12Z firing (5:12 AM PT, Dec 16).** One session, no worker agents. Queue lock `S821n 2026-12-16T13:12Z`. No
session was live: the 12:12Z firing's section merged at 12:33Z, no run was in flight, and no open PR was updated after
02:11Z. `main` was green (JS tests 49797579381). The dashboard had good runs on Dec 16 UTC, so none was dispatched.
COBIx's newest note on issue #3358 is still Dec 11's. **#4913 merged at 12:21Z** on COBIx's *No blockers on*
`f69f5db0` (12:20Z), so the Clovis reread is free for the Dec 17 UTC full read, as the 10:12Z firing's NEXT wrote it.
Open PRs at the start: #4893 and #4726, parked drafts, as the earlier firings left them.

**Collection.** Programs: `python3 scripts/programs_ready_to_read.py` printed 3 ready to read (census of 2026-12-16
08:20Z; floor 25), 30 waiting on a reader change; no capture, no paid read ($0). Outlines: the night's one full read
was Foothill's at 07:12Z and the queue offers no trial or index, so none ran. Step 6, read live at 13:15Z: the Library
holds 5 requested rows (the newest of Dec 14) and 7 revise rows (the newest of Dec 15 00:02Z), none new.

**Eight Long Beach City outline pages are empty at the college, and the reader is right (the firing's one finding).**
`hunt-courses-lbcc-cor-w1-empty-pages` was due on Dec 6 with no recorded outcome. New-only reread 49326428411
(Dec 14) had opened the pages again at HTTP 200 and parsed nothing, and it keeps no page text. The session's network
settings refuse `lbcc-public.courseleaf.com`, so two college page reads ran from a runner (49805296658 and
49805693818; plans `kb/college_reads/lbcc_empty_outline_pages_s821n.json` and `lbcc_empty_outline_pages_b_s821n.json`):
- ARTH C1100, AUTO 651, AUTO 652, CMUSIC 18, CONST 283, CONST 285, COSA 631 and COSA 635 each print *Student Learning
  Outcomes & Course Objectives* followed at once by *Course Content*, with no outcome and no objective. The pages run
  916 to 2,235 characters and their later sections are empty too.
- FASH 645 prints seven Course Objectives and no SLO; its objective row is live from read 47279910629.
- Live SELECT at 13:20Z: none of the eight holds a row in `course_outcomes`; FASH 645 holds one objective row.
No reader change is owed for Long Beach City. Another route for the eight (a board agenda, the curriculum office) is
not tried. `hunt-courses-lbcc-cor-w1-remainder` (due Dec 6) named the same pages as `hunt-courses-lbcc-404-pages`;
the Dec 14 reread asked that row's ten left again and each answered 404.

| Row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-lbcc-cor-w1-empty-pages` (updated) | recorded reason: the eight pages print the outcomes heading with nothing under it (ARTH C1100, AUTO 651, CONST 283); the row stays for the next reread | The CPL queue | Jan 13 |
| `hunt-courses-lbcc-cor-w1-remainder` (removed) | folded into `hunt-courses-lbcc-404-pages`: the same pages, ten left (ADN 11AL, ARCHT 64, CHIN 2) | The CPL queue | Dec 22 |

**Not worked, and where it sits.** 166 hunt rows carried a recheck date of Dec 16 or earlier at the start of this
firing (`recheck_on` in `kb/reference/area_hunt_seeds.json`, 228 rows after it); this firing closed two of them.
Steps 9 and 10 stand as the 07:12Z and 11:12Z firings read them.

**Held and let go.** No PR subscription, check-in or artifact watch was taken. Open at the end: this section's PR
(low-risk). Branch: `claude/relaxed-pasteur-xaadqv`. Memory row: `f-lbcc-eight-outline-pages-print-no-outcomes-s821n`
(receipt `kb/receipts/cpl_memory/2026-12-16_s821ng.json`). The queue lock is released at the end.

Mode: single (3 programs ready to read, floor 25; no lane at 25; no outline read left tonight). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 13:12-13:40 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0 (1 updated, 1 folded and removed).

**The 14:12Z firing (6:12 AM PT, Dec 16), the night's last.** One session, no worker agents. Queue lock
`S821n 2026-12-16T14:12Z`. No session was live: the 13:12Z firing's section merged at 13:44Z and its lock was
released, no run was in flight, and no open PR was updated after 02:11Z. `main`'s newest commit was green. The
dashboard had good runs on Dec 16 UTC, so none was dispatched. COBIx's newest note on issue #3358 is still Dec 11's;
its newest comment anywhere is the 12:20Z *No blockers* on #4913 (merged). No to-do was marked done since Dec 15
(live read). Open PRs at the start: #4893 and #4726, parked drafts, as the earlier firings left them.

**Collection.** Programs: `python3 scripts/programs_ready_to_read.py` printed 3 ready to read (census of 2026-12-16
08:20Z; floor 25), 30 waiting on a reader change; no capture, no paid read ($0). Outlines: the night's one full read
was Foothill's at 07:12Z and the queue offers no trial or index, so none ran. Step 6, read live at 14:15Z: the Library
holds 5 requested rows (the newest of Dec 14), none new.

**Reedley's 26 courses without SLOs, split (the firing's one finding).** `hunt-courses-reedley-index-run` was due on
Dec 13 with no recorded outcome. Live read at 14:17Z (663 of 689 Active-program courses hold SLOs), each of the 26
checked by title against index 47301412578:
- 18 hold SLO and objective rows under the code the catalog prints now, while the state's program course list prints
  the old one: ANTHRO 2 is ANTH 2, MATH 5A is MATH C2210, HLTH 314 is HCI 314, ENGL 1B is ENGL C1002. Nine titles
  agree apart from letter case and nine changed with the number. Nothing is left to read for them; the count credits
  them when `hunt-courses-active-programs-name-renumbered-codes` lands its rule (its 40 was a floor, by exact title).
- 7 noncredit courses have an Active outline in the index that no read asked for: COMM 301, 303 and 305, ETHNST 302,
  INTDS 304, 305 and 306. The read asks only for the courses a loaded program record names, and no Reedley record
  names them (the kind `hunt-courses-rccd-renamed-subject-codes` counts 43 of at Riverside City).
- 1 has no outline: MATH 5B is MATH C2220, with no Active outline in the Dec 4 index.
The index's own list of 26 missing codes is another list: 19 of its codes come from the records' `missing_explained`
notes (codes a record says its catalog does not print), which `record_codes` in `kb/_course_outline_index.py` reads
as wanted courses. Bakersfield's 11 left read the same way by code (ANTH B1, MATH B6A, SOCI B1); not checked by title.
**NEXT (a build item, Sky (Courses)):** the read's wanted list takes an Active-program course the index holds and no
record names, tested on Reedley's 7 and Riverside City's 43, and `record_codes` stops reading `missing_explained`
codes as wanted; then one new-only reread of `reedley.curriqunet.com`. The Dec 17 UTC full read stays Clovis's.

| Row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-reedley-index-run` (updated) | recorded outcome: 18 loaded under the current code (ANTH 2, MATH C2210, HCI 314), 7 indexed and never asked for (COMM 301, ETHNST 302, INTDS 304), 1 with no outline (MATH C2220); frees 8 | Sky (Courses) | Dec 19 |

**Not worked, and where it sits.** 164 hunt rows carried a recheck date of Dec 16 or earlier at the start of this
firing (`recheck_on` in `kb/reference/area_hunt_seeds.json`, 228 rows); this firing worked the one above and moved its
date. Steps 9 and 10 stand as the 07:12Z and 11:12Z firings read them.

**Held and let go.** No PR subscription, check-in or artifact watch was taken. Open at the end: this section's PR
(low-risk). Branch: `claude/relaxed-pasteur-wd6w2r`. Memory row:
`f-reedley-26-without-slos-18-under-current-code-7-never-asked-s821n` (receipt
`kb/receipts/cpl_memory/2026-12-16_s821nh.json`). The queue lock is released at the end.

Mode: single (3 programs ready to read, floor 25; no lane at 25; no outline read left tonight). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model cost not measured + $0 paid reads; 14:12-14:30 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0 (1 updated).
