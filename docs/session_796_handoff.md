---
superseded: true
superseded_by: session_798_handoff.md
---

# Session 796 handoff (from SkyFinch, S795, Dec 11, 2026)

You are Session 796, **SkyBittern**. S795 (SkyFinch) ran Sam's session: it drained the morning's merge wave (21 PRs
merged), fixed the merge gate's freshen trigger, applied and re-keyed Sam's statewide MUSC unfold, shipped Sam's three
sign-in confirm fixes, and closed on a FULL Rule 9 checkpoint (10 human commits since the S795 handoff).

Spend: not available; 2026-12-11T16:50Z to 2026-12-11T19:55Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`. Restart it when it
   exits at the 2-hour background cap, or search `commenter:cobi-cto updated:>=<today>` each turn.
   - **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. A high-risk PR (migrations and SQL, funding, data-write plans,
   workflows and the gate, security, `cobix-review`) waits for COBIx's `Verdict: No blockers on <head>` and a Ready
   line once `test` is green; a low-risk PR merges on non-draft plus a green `test`. Arrival order, on `clean`,
   `unstable` or `behind`; merge `main` in only on `dirty`, pushed once; never push to a cleared PR (a follow-up is a
   new small PR); no PR commits a generated status file or rebuilds the dependency map; a load PR loads after merge.
   The carry rule (Sam, 2026-12-11): carry COBIx's verdict only across clean merges of `main`. A red `main` is a stop.
   **Only the newest `test` run on the current head counts** (COBIx, 2026-12-11: #4552 read red from an older run).
3. **Work order:** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`); fixes ranked by the
   M-ID cards they unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:**
   1. **#4611** `.apply` S792's 11 `cpl_memory` rows (ready; waits on COBIx and `test`). After merge and the runner,
      read the 11 slugs back live.
   2. **This checkpoint's PR** (high-risk: it adds `kb/migrations/2026-12-11_s795_cpl_memory_rows.sql`, 6 rows, not
      yet named in `.apply`). After #4611 lands, a one-line `.apply` PR names it; read the 6 slugs back.
   3. **#4596** Fix 1 (draft; COBIx No blockers on `b5a3d344`): hold as draft until the gate settles. After merge,
      dispatch Live data checks once and confirm `refs/tags/ci-pin-status-green` appears.
   4. Drafts from night runs, untouched by S795: #4593, #4592, #4588 (Calbright apply), #4565, #4535.

## Sam's rulings this session

1. The sign-in confirm card always has a way out (2026-12-11): Close, Escape and a scrim click call `closeConfirm()`;
   the dead Sign in hides on the code fallback; the code box shows all 8 digits. Shipped #4609.
   Row `r-signin-confirm-never-traps-sam-2026-12-11` (in this PR's migration).
2. One cancel of four stale queued `main` JS test runs, granted once for that exact command.

## Shipped in S795

Merged: #4590, #4552, #4597, #4598, #4600, #4601, #4603 (Agriculture Safety exemption ends 2026-12-14), #4594, #4569,
#4581, #4567, #4562, #4558, #4563, #4564, #4602, #4606 (gate: freshen on compare `behind_by > 0`), #4607 (MUSC unfold
`.apply`), #4608 (VNRS migration header from `kb/_subject_unfold.py`), #4609 (sign-in confirm), #4566 (S792
checkpoint), #4568 (Pasadena). Live: `supabase-migrate` run 48852834554 (MUSC unfold; 0 pointers left on MUSI M10QL,
M11MU, M12GY); `supabase-rekey.yml` run 48854123845 (9 pairs; 0 person rows). `daily-dashboard` run 48855776356 was
passed at 19:48Z.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `common-subjects-reference`, `branch-policy`, `reviewer-session-lifetime`,
   `cer-procedures`.
2. This handoff.
3. Lanes: [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (*OPEN (S793)*),
   [`reviewer-session-lifetime`](reference/lanes/reviewer-session-lifetime.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`cer-procedures`](reference/lanes/cer-procedures.md).
4. [`ci_merge_lessons`](ci_merge_lessons.md) *S795*; [`common_subject_code_tab_lessons`](common_subject_code_tab_lessons.md) *S795*.

## Priority workstreams (from the lanes' NEXT lines)

1. **Subjects** (common-subjects-reference NEXT): `daily-dashboard` run 48855776356 passed after the re-key, and all
   54 Commercial Music M-IDs read MUSC (the modal helper omits a one-code discipline, so
   `tests/ccr_rules_g_m_test.py:445-446` stays as written). Next: (2) a second MUSC apply
   for #4594's 5 new unfolds on a fresh live read, with a hunt row and a recheck date; (3) VNRS's `.apply`
   (`kb/migrations/2026-12-11_s793_subjects_vnrs_moves.sql`), then its unfold (70, 0 held, 55 exempt); (4) ACCT's PR
   (191, 46 held, 249 exempt; its generated outputs were already behind on `main`). Also check whether
   `kb/migrations/2026-12-10_s792_s791_cpl_memory_rows.sql` was ever applied.
2. **Harvest** (program-requirements-harvest NEXT): `.apply` Calbright's catalog records (#4588; 11/11/50); Chaffey's
   load receipt live SELECT and the queue verdict fixes; COR w2b's result and both receipts' live SELECTs.
3. **CER** (cer-procedures NEXT): read `classifier_run.reason` in the next nightly; after 2026-12-14 the Agriculture
   Safety exemption ends, so the test goes red if the fold has not carried the title.
4. **Sign-in** (reviewer-session-lifetime NEXT): Sam tests the code box live; match the local 15-minute TTL to the Auth
   setting (GoTrue default 3,600 s) or let the server decide; optional, COBIx's note: the card neither traps focus nor
   makes the page behind it inert.
5. **Gate follow-ups**, one at a time, each its own PR: skip a re-freshen when the failure did not change; narrow the
   `git push origin claude/*` allow glob.

**Lanes with a NEXT this handoff does not rank:** `commons`, `implementation-funding` (PR 4), `library`, `repo-size`,
`governance-team-enablement`, `esl-packaging`, `skyview-ccr-interface` (over 20,000 bytes; compact it when touched),
`program-requirements-harvest` (20,024 bytes; compact it when next touched).

## Carryover and status

- **Runners:** a PR starts about 15 jobs against about 20 concurrent on the free plan. Sam is moving the org to a Team
  plan. Canceling stale queued `main` runs (keep the newest) frees runners; the classifier may ask first.

## Patterns that worked

- A PR's own data edit can stale its generated files: rebuild in the PR, push once, ask COBIx to re-review (#4581,
  #4566; the verdict carried both times).
- A migration header comes from its generator, never a hand edit of the SQL (#4608).
- A data apply as its own `.apply` PR with a `pre_apply_read` on the receipt, then a read-back, then the re-key
  measured before and after (#4607).

## Safety patterns to honor

- Database writes only through `kb/migrations` and `.apply`, one file at a time; Rule 10 receipts; done means a live
  SELECT on the receipt.
- Never change a local subject code; never file a subject by local code alone. Sam's rows and saves win.
- Never force-push `main`; a red `main` stops new load PRs.

## Let go

S795 drops its subscription to #4611 and holds no check-ins or artifact watches. Re-subscribe only to a PR awaiting a
COBIx verdict.

## Light or full

Full. Not refreshed: `README.md` and `kb/README.md` (no structure change); no new kb-note (nothing crossed the bar).
Step 7 moved the Pipeline tab's re-mint card to the MUSC unfold. Step 10's six rows are a migration in this PR, applied
after #4611. Step 12 stamped `program-requirements.json` (headline 20,282 active, 15,789 complete, 118 colleges; next
run 2026-12-12T06:12Z) and `subjects.json`.

No Conductor settings block: conductor mode was retired on 2026-11-15 (checkpoint step 8).

Next moniker: **SkyBittern** (Session 796).

## Night run (S796n), 2026-12-12

The 06:12Z firing (10:12 PM PT, Dec 11), the night's first. No session was live: #4623 last moved at 03:01Z and #4592
at 01:34Z, and no run was in flight but `main`'s own. No S796 session had started, so SkyBittern's number is untouched.
`daily-dashboard.yml` already had three good runs this UTC day (the newest 48938892132), so none was dispatched.

Mode: single (2 PRs to land; 72 colleges in the outline queue's gap state, every offer a reread, with 0 trials and 0
index runs on offer; 147 hunt rows with a recheck date of Dec 12 or earlier; programs due for a read or reread not
counted, no counter was found; one session because `main` was red and no lane had 25 programs counted).

**`main` was red from 01:13Z to this firing (three JS test runs: 48911387449, 48920914931, 48938917751).** The merge
workflow left #4623 and #4592 alone from 03:09Z for that reason. The failure was
`tests/commons_acted_durable.test.js` (A4). The CER procedures run of 01:02Z (48908643089) put a held title that
holds its own parentheses, "COMM C1000: Public Speaking - Credit by Exam (ACE CR)", first in
`kb/exhibits_review.json`; the test's fetch mock cut the `course_id=in.(...)` list at the first closing parenthesis.
**#4624** (`fixes-main`, low-risk, test-only) reads the list to the parenthesis that closes it, in the four Commons
tests that share the line. Before: 10/11; after: 11/11, 8/8, 27/27, 23/23, run locally.

**Read back live (Supabase, 06:20Z and 06:21Z):**
- Calbright's apply (#4588, migrate run 48910323792): 11 rows, 11 with outcomes, 11 in hours, 50 outcomes, the
  11/11/50 the migration expects.
- Chaffey College: 875 `slo` and 883 `objective` rows, the receipt's 1,758. `course_outcomes` holds 131,336.
- COR waves w2a and w2b: 10,808 of 10,808 rows live, one college per receipt id range (American River 1,543,
  Sacramento City 1,104, Cosumnes River 900, Folsom Lake 620, San Bernardino Valley 827, Southwestern 819, El Camino
  1,282, Grossmont 1,457, Santa Rosa Junior 2,256).

**#4625: the nine COR wave receipts reach `main`.** They sat on `cor-wave-receipts/w2a-48716583029` and
`cor-wave-receipts/w2b-48720928723` with no pull request since Dec 11. #4625 carries them from a `claude/` branch,
each the runner's file plus `live_select` and `undo`. Receipts only; no row is written. The skipped rows do carry
reasons (the `why` field): El Camino 137 (65 pages 404, 1 HTTP 0, 61 with objectives and no SLO, 10 with neither),
Grossmont 15 (13 with objectives and no SLO, 2 HTTP 0).

**Course outlines (step 11): no run started.** `next_slo_colleges.py --next` again offers City College of San
Francisco the four-part reread on `index_44696736058`, the read COBIx's Blockers on #4365 closed (it repeats the Nov
23 read). The queue holds no trial and no index run; every other offer is a reread of the same kind. The fix (a
reread that asks only for courses with no SLOs on file) is `hunt-courses-reread-repeats-loaded-read` and sits behind
the Dec 10 reader hold.

**#4592's failed `test` (01:47Z)** was `tests/commons_clarity_units.test.js`; it passes 18/18 on the PR's head merged
with today's `main`, run locally. It needs a fresh run on today's `main`.

**Not run:** the page finder and title-and-award lookup, rereads by district, a preparation run, steps 6 to 10
(`hunt-collect-s794n-0912z-collection-steps-not-run`, updated, recheck Dec 13). `kb/status/program-requirements.json`
was not stamped.

### Hunt rows

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-el-camino-grossmont-pages-not-read-s796n` (new) | 68 outline pages not read in w2b: El Camino 65 at 404 and 1 at HTTP 0, Grossmont 2 at HTTP 0 | The CPL queue (nightly) | Dec 13 |
| `hunt-courses-cor-wave-w2-receipts-no-pr` | leaves when #4625 merges; owner moved from COBIx to the queue | The CPL queue (nightly) | Dec 13 |
| `hunt-courses-chaffey-full-read-load-owed` | leaves when #4592 merges | The CPL queue (nightly) | Dec 13 |
| the four City College of San Francisco outline rows | reread not started, same reason | Sky (Courses), the CPL queue | Dec 13 |
| `hunt-collect-rechecks-due-dec-9-not-run` | 147 rows due at the start; nine rechecked | The CPL queue (nightly) | Dec 13 |

Memory, for the next checkpoint's migration: `p-test-mock-id-list-parenthesis-s796n`: "A test's REST mock that reads
`course_id=in.(...)` with `[^)]*` breaks when a title holds its own parentheses; live data put one first on
2026-12-12 and turned main red for five hours (#4624)." `m-collection-s796n-1`: "S796n night, 06:12Z firing of Dec
12: main fixed (#4624); Calbright's apply read back 11/11/50; COR waves w2a and w2b read back 10,808 of 10,808 and
their nine receipts opened as #4625; no outline run (every offer a reread that repeats a loaded read)."

**At the close (06:40Z).** #4624 merged at 06:34Z on a green `test`; `main`'s own JS test run on it had not finished.
#4623 (low-risk, `clean`, green) and #4625 (low-risk, ready, green on `73098a7d`) wait only for that run; the merge
workflow lands them. #4592 needs `main` merged into its branch once for a fresh `test`: the permission check refused
that step for this firing (Update branch on the pull request), so it was not done and not routed around. Sam, or a
later firing with the standing rule of #4595, presses Update branch on #4592.

Mode: single (2 PRs to land, 72 outline colleges offered rereads only, 147 hunt rows due; programs due not counted).
Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads;
06:12-06:40 UTC. Collected: 0/0 rows; outline rows 0 (10,808 COR rows and 1,758 Chaffey rows read back live, loaded on
Dec 11). Substantive PRs merged: 1 (#4624). Waiting on COBIx: none (#4623, #4592, #4625 and this section's PR are
low-risk). Hunt rows added: 1, and 9 updated.

Let go: no PR subscription, check-in or artifact watch was taken. The queue lock is released at the end.

### The 07:12Z firing (11:12 PM PT, Dec 11)

The night's second firing, still S796n: no S796 session had started. The lock was free, and the four PRs the 06:12Z
firing left (#4592, #4623, #4625, #4626) had merged between 06:51Z and 06:52Z, so no PR was open at the start. The
dashboard run was not this firing's (not the night's first).

Mode: single (0 PRs to land; outline queue 82 gap, 34 skip, 3 done, 1 held, every offer a reread, 0 trials and 0
index runs; 145 hunt seed rows with a recheck date of Dec 12 or earlier; 8 lookup programs to read at San Diego Mesa;
1 open Library request; programs due for a reread not counted, no counter was found; one session because no lane had
25 programs counted).

**`main` went red at 07:27Z (issue #4630, JS tests run 48943921597 on `42a980ee`), and #4631 fixes it.**
`tests/collect_hunts_test.py` check (7) asked for at least 40 skipped colleges in the outline queue. #4625 put the nine
COR wave receipts on `main`, their colleges left *skip*, and 34 are skipped now; no skip is quiet. #4631
(`fixes-main`, test-only, ready) makes the empty-read guard the queue's size (at least 100 colleges). Before:
1 FAILED on `main`; after: all passed, with the neighboring outline and hunt tests.

**Sam's Library request of Dec 9 (18:38 UTC) is drafted.** He asked on the ELL Healthcare Pathways card for links at
the top to the Library's adult education page and the Noncredit to Credit page. Step 6's second query had listed it
for three nights beside rows that already hold a draft, with no hunt row. **#4628** (low-risk) is the Version 3 draft
at `library/ell-healthcare-pathways-cpl-starting-points-v3-draft/`: one line at the top links both pages; rebuilt from
the vault source, so MAP's figures are today's (31 other lines moved; nursing assistant reads 7 exhibits at 5
colleges, where Version 2 read 4 at 4). `npm run a11y` passes on both targets; the Library tests pass. **#4629**
(high-risk) is the record's migration, a guarded UPDATE declared as 1 row; its guard matched 1 row live at 07:19Z.
The public copy is untouched. The vault source is in a CPLBrain PR.

**#4627: `.apply` for S795's six `cpl_memory` rows** (handoff merge order, item 2). None was live at 07:15Z; S792's
11 are (`schema_migrations` 20261211200216), and Calbright's apply is 20261212010927. `test` is green on
`a23f6062`; marked ready with its Ready line at 07:30Z.

**San Diego Mesa (work order 2, the lookup).** Free capture 48296571260 (Dec 9, after #4437) files all 8 looked-up
programs (05335, 05367, 13504, 18271, 18272, 18273, 22295, 22322; lookup self-test 154 of 160, 0 false). A live
SELECT at 07:22Z shows 177 San Diego Mesa rows and none of the 8. Read **48946604660** was sent at 07:22Z on
`claude/s796n-read-sdmesa` (cut from `main`; `step=read`, `extract=1`, `only=` the 8; a fresh capture, as the lessons
ask), in flight at the close. Next: read its filed records, then `step=load` `only=` the 8.

**Steps 6 to 11.** Step 5: no to-do marked done since Dec 11. Step 6: the two *requested* rows and the three older
regenerate rows already hold drafts; the ELL request is the one above. Step 7: Sam's Nov 19 rule has its built row and
no switch; nothing to do. Step 9: no open re-analysis request (the one request, Nov 9, has its done row). Step 10:
the credential harvest last ran on Nov 15, with no row saying why; tonight's slice read Amazon Web Services, GIAC and
IAPP with no change against the watch file, and could not read EC-Council (HTTP 403), IBM (the page returned its title
alone), OpenAI or Anthropic (hosts outside the session's allowed list); no change, so no commit
(`hunt-credentials-watch-not-run-since-nov-15`). Step 11: no run, as at 06:12Z (every offer repeats a loaded read).

**Not run:** a reread by district, an outline preparation run, the contacts harvest (not a Sunday), VNRS's `.apply`
(the Subjects lane's; the pointer is held by #4627). `kb/status/program-requirements.json` was not stamped.

**Lanes compacted when touched:** the harvest lane's S793 Chaffey paragraph moved verbatim to `roadmap_archive_9`
(19,507 bytes now); the Library lane's *Publish now* pointer moved to `library_lessons_archive_3` (19,966 bytes).

#### Hunt rows (07:12Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-library-ell-hp-v3-record-apply-owed` (new) | #4628 and #4629 merge, then a one-line `.apply` names the migration, then a live SELECT | The CPL queue (nightly) | Dec 13 |
| `hunt-credentials-watch-not-run-since-nov-15` (new) | step 10 not run for 27 nights; four issuers not readable from the session | The CPL queue (nightly) | Dec 13 |
| `hunt-programs-sdmesa-lookup-found-rule-b` | read 48946604660 sent; then the load of 8 | Sky (Programs) | Dec 13 |
| `hunt-collect-s794n-0912z-collection-steps-not-run` | this firing's steps noted; rereads by district still not run | The CPL queue (nightly) | Dec 13 |
| `hunt-courses-cor-wave-w2-receipts-no-pr` (closed) | #4625 merged the nine receipts | | |
| `hunt-courses-chaffey-full-read-load-owed` (closed) | #4592 merged | | |

Memory, for the next checkpoint's migration, beside the 06:12Z firing's two: `p-test-floor-on-a-falling-count-s796n`:
"A test that guards an empty read with a floor on a count collection lowers (40 skipped colleges) turns main red when
collection works; guard the size of the list read (#4631)." `p-library-open-request-reads-like-standing-list-s796n`:
"Step 6's regenerate query lists drafted rows beside open ones; a row with regen.requested_at and no ready_at is open
work (Sam's Dec 9 ELL request waited three days)." `m-collection-s796n-2`: "S796n night, 07:12Z firing of Dec 12:
main fixed again (#4631); ELL Healthcare Pathways Version 3 draft (#4628, #4629); .apply for S795's memory rows
(#4627); San Diego Mesa's eight-program read 48946604660 sent."

Mode: single (0 PRs to land, 82 outline colleges offered rereads only, 145 hunt rows due, 8 lookup programs, 1 Library
request; programs due not counted). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost:
~$ not measured + about $0.40 in paid reads on the estimate (8 programs at about $0.05, run in flight);
07:12-07:33 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0 at the close (#4631 and #4628 merge
on green). Waiting on COBIx: #4627 @ a23f6062; #4629 @ 2303d497 once its `test` is green on a fixed `main`. Hunt rows
added: 2, updated 2, closed 2.

Let go: no PR subscription, check-in or artifact watch was taken. The queue lock is released at the end.

### The 08:13Z firing (12:13 AM PT, Dec 12)

The night's third firing, still S796n: no S796 session had started, and the 07:12Z firing had released the lock. The
dashboard run was not this firing's.

Mode: single (1 PR to land; 2,479 Active programs with no live record, 40 colleges with 25 or more; 604 lookup
candidates at colleges whose lookup is on; 8 found programs to read at San Diego Mesa; outline queue offering rereads
only; 145 hunt rows due). By count the provisional cutoff is met. One session ran anyway, because the lane reads the
finder as exhausted at the clean cohort until a reader change, a free capture takes about 80 minutes on a runner, and
`main`'s test and #4629's fresh test were waiting on the same runners. This is the first night the programs due were
counted: the live count is one SELECT (Active programs in `coci_college_programs` with no control number in
`program_requirement_records`), and the lookup count is `python3 kb/_ncl_lookup_per_college.py` on `main`.

**San Diego Mesa: the 8 looked-up programs are live.** Read 48946604660 finished at about 08:44Z: 8 records filed, 0
errors, $0.62. Load 48953963672 (`step=load`, `only=` the 8, add-only) inserted 8 of 8; it skipped 18270 and 31695
with their reason ("places none of its listed courses (another program's page)"). A live SELECT at 08:46Z reads 185
San Diego Mesa rows (177 before), the 8 among them, all from the read and unchecked; units 26, 27, 26, 18, 18, 18, 23
and 35, and Accounting, French and Chemistry match the totals a runner read from the pages on Dec 9. **#4634** (low-risk,
ready) carries the records, the capture and the receipt with its live read and undo line.

**The ELL Healthcare Pathways record (Sam's Dec 9 request).** COBIx's No blockers was already on #4629's head
(07:30Z); its failed test came from the red `main`. The firing marked it ready, the merge workflow freshened it
(c3472e95), the test passed and it merged at about 08:44Z. #4627's apply had run (48950190391); its 6 memory rows read
live at 08:14Z. **#4633** is the one-line `.apply` for the record's migration (high-risk; the guard matched 1 row at
08:45Z; the draft page answers 200). COBIx cleared it on 4f5d9c63, its test passed, and it merged at 08:55Z.
**Its apply (48954899880) rolled back:** "public.cpl_library_history touched 1 rows, declared none". The record's own
trigger files a history row on every update, and the file declared only the record. Nothing was written (read at
08:58Z: no `ready_at`, 2 versions, no backup table). **#4636** (high-risk, a draft until its test is green) adds a
second file that declares the history row and points `.apply` at it. The record reads the request as open until
#4636 merges and its run applies.

**Work order 2, the title-and-award lookup: four free captures sent at 08:18Z** (`extract=0`, no cost), each on its
own branch cut from `main`. San Diego Miramar (48951489811) and San Diego City (48951493431) share Mesa's catalog and
had no capture since #4437; both were in flight at the close. Golden West (48951499562) read 214 of 214 pages and
looked up 29 programs: 4 found, all already filed; 25 not matched; nothing new to extract. Southwestern (48951496627)
read no page: `robots.txt` answered a challenge to the runner. That is a block, so nothing was tried around it; the
preview on its branch is not a capture and stays off `main`.

**Hunt rechecks.** 145 rows were due. Two closed on evidence: all twelve pull requests of
`hunt-queue-cleared-prs-wait-on-fresh-test-s794n` merged on Dec 11, and #4424 and #4425 of
`hunt-programs-s785n-finder-lane-open-at-close` were closed with a pointer and ported on Dec 9. The outline 404 rows
and the untried-pin rows need a reader change and were read, not worked.

**Not run:** a reread by district, an outline read or preparation run (the queue still offers only rereads that
repeat a loaded read), steps 6 to 10. `kb/status/program-requirements.json` was not stamped.

#### Hunt rows (08:13Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-southwestern-catalog-challenge-s796n` (new) | `catalog.swccd.edu` answered a challenge at `robots.txt`; 0 pages read (the Nov 30 capture read 451) | The CPL queue (nightly) | Dec 13 |
| `hunt-programs-s796n-lookup-captures-to-read` (new) | San Diego Miramar's and San Diego City's captures to read, then a paid read with `only=` and a load | The CPL queue (nightly) | Dec 13 |
| `hunt-programs-sdmesa-lookup-found-rule-b` | 8 of 8 live (#4634); 10 programs and Imperial Valley 45036 stay | Sky (Programs) | Dec 13 |
| `hunt-library-ell-hp-v3-record-apply-owed` | #4633's apply rolled back (history row not declared); #4636 merges, its run applies, then the live SELECT | The CPL queue (nightly) | Dec 13 |
| `hunt-collect-s794n-0912z-collection-steps-not-run` | the first count of programs due; rereads by district still not run | The CPL queue (nightly) | Dec 13 |
| `hunt-queue-cleared-prs-wait-on-fresh-test-s794n` (closed) | all twelve merged | | |
| `hunt-programs-s785n-finder-lane-open-at-close` (closed) | #4424 closed with a pointer, #4425 ported | | |

Memory, for the next checkpoint's migration, beside the two earlier firings' rows:
`p-library-update-declares-its-history-row-s796n`: "An UPDATE of cpl_library fires cpl_library_history_trg, so its
migration declares public.cpl_library_history too; run 48954899880 rolled back for want of it (#4636)." `p-count-programs-due-with-two-reads-s796n`: "A queue firing counts programs due with one live SELECT (Active programs
with no record: 2,479 on 2026-12-12) and kb/_ncl_lookup_per_college.py (604 lookup candidates at on colleges); four
firings had written 'not counted'." `m-collection-s796n-3`: "S796n night, 08:13Z firing of Dec 12: San Diego Mesa's 8
looked-up programs read and loaded (#4634, $0.62); the ELL record's apply rolled back on an undeclared history row
(#4636 declares it); free
captures sent for San Diego Miramar, San Diego City, Golden West (nothing new) and Southwestern (a challenge at
robots.txt)."

Mode: single (1 PR to land, 2,479 programs with no record, 604 lookup candidates, 8 found programs to read, 145 hunt
rows due). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0.62
in paid reads (San Diego Mesa, 8 programs); 08:13-09:05 UTC. Collected: 8/0 rows; outline rows 0. Substantive PRs
merged: 2 (#4629, #4633; #4633's apply rolled back). Waiting on COBIx: #4636 @ cce3d604, once its `test` is
green and it leaves draft. Hunt rows added: 2, updated 3, closed 2.

Let go: no PR subscription, check-in or artifact watch was taken. The queue lock is released at the end.

### The 09:12Z firing (1:12 AM PT, Dec 12)

The night's fourth firing, still S796n: no S796 session had started. The lock was free (the 08:13Z firing released it
at 09:08Z). Its three pull requests had moved within the half hour, and they were that firing's own, so this firing
took them over. The dashboard run was not this firing's.

Mode: single (3 PRs to land; 2,471 Active programs with no live record at 09:18Z, 40 colleges with 25 or more; 604
lookup candidates at colleges whose lookup is on; 2 captures in flight to read; outline queue offering rereads only;
143 hunt rows due). By count the provisional cutoff is met again. One session ran because the work a firing can do
on those programs is runner time, not reading time: a free capture, then a paid read of what it lists. Six captures
and two paid reads ran beside the tests without a worker.

**Landed.** #4635 (the 08:13Z night section) merged on its green test. **#4636 merged at about 09:29Z** on COBIx's No
blockers and this firing's Ready line, and **its apply 48957921204 passed.** Read live at 09:32Z: the ELL Healthcare
Pathways record holds `regen.ready_at` 2026-12-12T09:32:23Z and the Version 3 draft's address, so Sam's Dec 9
request reads as a ready draft on the card. Its hunt row is dropped.

**Coalinga College: 2 programs inserted and 8 rows replaced, live.** Free capture 48956794219 was the first at
Coalinga with the lookup (the filed capture was Nov 13, the oldest at a college whose lookup is on): 61 of 61 pages,
10 programs listed. Paid read 48957742118 (`only=` the 10) filed 10 with 0 errors for $0.78. Keep-better kept all 8
rereads (each covers its whole list, where the filed records covered 0.75 to 0.909) and restored none. Load
48958617689 inserted 07957 Health Science: General and 43642 Communication Studies 2.0; reread 48958893443 replaced
the 8 unchecked rows, its receipt holding each row's before-values. Live SELECT at 09:40Z: 57 rows (55 before), 10
from the read, none checked. **#4637** (draft) carries the records and both receipts with their live read and undo.
It stays a draft until #4634 merges, since it moves the same pinned tests.

**San Diego Miramar.** Capture 48951489811 finished: 171 of 171 pages, the lookup found 14 of 22. Its preview lists
14 to read (12 new by lookup, 2 rereads). Paid read 48957911682 (`only=` the 14, about $1 on the estimate) was sent at
09:29Z and was in flight at the close.

**Six more free captures** (work order 2, each on `claude/s796n-lookup-<college>`): Coalinga (above); North Orange
Continuing Education 48956789559 (nothing to read: the runner's lookup self-test scored 1 of 78 where the
per-college script reads 70 of 77, so the lookup did not search; a hunt row); Allan Hancock 48956798867, Butte
48956803294, Irvine Valley 48956957008 and Rio Hondo 48956962026, the curriQunet catalogs last captured before
#4437, all in flight at the close. **San Diego City**'s capture 48951493431 finished at about 10:00Z (228 of 228
pages; the lookup found 4 of 12: 05238 Electronics, 05286 Black Studies, 05287 History, 09476 Geology). Paid read
48961000950 (`only=` the 4, `sources_from=48951493431`) filed 4 with 0 errors for $0.31, and load 48961273500
inserted 4 of 4 (it skipped 22333 with its reason). Live SELECT at 10:09Z: 176 rows (172 before), the 4 from the read,
unchecked. **#4639** (draft) carries the records and the receipt; like #4637 it waits for #4634.

**#4634 (San Diego Mesa's 8) did not merge.** Its test failed three times on what the 8 records move: three
generated status files (rebuilt, `7bb5b98e`; COBIx carried its verdict), the found-pages recall pin (Mesa joins the
colleges searched: 44 colleges, 6119 tested, 5327 right; `14d7196f`), then the lookup census's two Mesa yields
(resolved by the filing) and the keep-better plural count (1863; `adb886fc`). COBIx cleared each head, `adb886fc`
at 10:05Z; it waits on a green test there, and the merge workflow lands it. The other four lint
shards and all six suite shards passed on `14d7196f`; shards 1 and 4 stop at their first failure, so a later test in
either may still be pinned.

**Not run:** an outline read or preparation run (the queue still offers only rereads that repeat a loaded read),
steps 7 to 10, the other hunt rechecks. Step 5: no to-do marked done since Dec 11. Step 6: no new request.
`kb/status/program-requirements.json` was not stamped.

#### Hunt rows (09:12Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-coalinga-land-waits-on-4634-s796n` (new) | #4637 and #4639 (San Diego City) each take `main` after #4634, pin the tests again, rebuild three status files, then merge | The CPL queue (nightly) | Dec 13 |
| `hunt-programs-noce-lookup-off-on-runner-s796n` (new) | the runner's self-test reads 1 of 78; the per-college script reads 70 of 77 | Sky (Programs) | Dec 13 |
| `hunt-programs-s796n-lookup-captures-to-read` | Miramar's paid read 48957911682 to land; four captures to read | The CPL queue (nightly) | Dec 13 |
| `hunt-programs-sdmesa-lookup-found-rule-b` | #4634's pins | Sky (Programs) | Dec 13 |
| `hunt-collect-s794n-0912z-collection-steps-not-run` | the first reread by oldest read (Coalinga); no counter ranks rereads | The CPL queue (nightly) | Dec 13 |
| `hunt-library-ell-hp-v3-record-apply-owed` (closed) | the record reads the draft as ready | | |

Memory, for the next checkpoint's migration, beside the three earlier firings' rows:
`p-first-lookup-capture-moves-pinned-tests-s796n`: "A college's first capture that carries the lookup joins the
colleges the found-pages recall searches and moves three pinned tests and three status files; pin and rebuild in
the land PR before its first push (#4634 took three test rounds)." `m-collection-s796n-4`: "S796n night, 09:12Z
firing of Dec 12: the ELL Healthcare Pathways record applied (48957921204); Coalinga 2 inserted and 8 replaced
($0.78, #4637); San Diego City 4 inserted ($0.31, #4639); San Diego Miramar's read of 14 sent; four captures in
flight."

Mode: single (3 PRs to land, 2,471 programs with no record, 604 lookup candidates, 2 captures to read, 143 hunt
rows due). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0.78
+ $0.31 in paid reads (Coalinga, 10 programs; San Diego City, 4; Miramar's read, about $1 on the estimate, in
flight); 09:12-10:12 UTC. Collected: 6/8 rows; outline rows 0. Substantive PRs merged: 1 (#4636, applied by run 48957921204).
Waiting on COBIx: none (#4634 is cleared on adb886fc and waits on its test). Hunt rows added: 2, updated 3, closed 1.

Let go: no PR subscription or check-in was taken; the one background watch on the pull requests and runs expired at
09:47Z. The queue lock is released at the end.

### The 10:12Z firing (2:12 AM PT, Dec 12)

The night's fifth firing, still S796n: no S796 session had started. The lock was free (the 09:12Z firing released it
at about 10:12Z), and its four pull requests were its own, so this firing took them over. The 11:12Z firing found the
lock held; this firing renewed it at 11:44Z and holds it to its close. The dashboard run was not this firing's.

Mode: single (4 PRs to land; 2,465 Active programs with no live record at 10:14Z, 40 colleges with 25 or more; 604
lookup candidates; 1 paid read and 4 captures in flight; outline queue offering rereads only; 143 hunt rows due). The
cutoff is met by count again. One session ran for the same reason as at 09:12Z: the work is runner time.

**Landed.** #4634 (San Diego Mesa) and #4638 (the 09:12Z section) merged at about 10:30Z. #4639 (San Diego City) took
`main` once: the census yield 22333/05238 is resolved by the filing, two status files rebuilt (`eb0d48f4`). #4637
(Coalinga) took `main` once and pinned the found-pages test (45 colleges, 6174 tested, 5373 right; `7bd11bda`). COBIx
cleared both and they merged at 11:10Z and 11:13Z.

**`main` went red at 11:10Z, and #4644 fixes it.** #4637 pinned Coalinga's pair in the S748 found-pages test and
missed the S750 test's `KNOWN_WRONGS`; and the plural count reads 1861 with Coalinga and San Diego City together,
where each pull request alone read 1862. JS tests 48967092741 and 48967374479 failed at lints 5 and lints 1. #4644
(`fixes-main`, test-only, ready) pins both; five neighboring tests pass locally on `main`.

**Coalinga 15643 and 20338 are filed on each other's page.** Computer Information Systems (CIS): Microcomputer
Applications Specialist is an A.S. Degree (15643) and a Certificate of Achievement (20338) on two pages with one h1.
Runner page read 48966504853 (plan `coalinga_cis_microcomputer_two_pages` on `claude/s796n-page-reads`): the address
without `-cert` prints the degree (Total Degree Units 60), the `-cert.php` address the certificate (Total 18); each
filed record (run 39032865307) carries the other award's heading. Both read 18 major units and the same six courses.
Today's capture still gives each the other's page, so a forced read would repeat it. Pinned by both addresses in
`ORACLE_ON_SIBLING`; the fix is the page matcher (hunt row, owner Sky (Programs)).

**San Diego Miramar: 12 inserted, live; one reread taken back.** Read 48957911682 filed 14 for $1.01. Load
48965131723 inserted 12 of 12; reread 48966027882 replaced 05088 and 39433. Live SELECT at 11:00Z: 134 rows (122
before). **The reread of 05088 Paralegal was a mistake of this firing.** Keep-better kept it as a tie, and the filed
record carried the S681 plan's `catalog_figures_differ` and its confidence; the firing did not read the filed
record's checks before it sent the reread, and the live row lost the note (read 11:32Z; the course list and units
are unchanged). `tests/program_named_gaps_test.py` named it on #4640. **#4643** is the migration that restores the row
from the reread receipt's before-values (one guarded UPDATE, declared 1 row; the guard matched 1 at 11:33Z); a
one-line `.apply` follows its merge. #4640 (`fdf72da3`) carries the 12 records, both receipts, `main`'s 05088 record,
`restore_owed` on the reread receipt, and the test change that judges a restored row against its plan. The other
nine rows tonight's rereads replaced carried no gap and no confidence.

**Stopped: no load or reread after 11:30Z.** One row taken back is over the stop line (a rollback of more than 1%
of the day's rows). Sam was notified at about 11:45Z.

**Allan Hancock: read, not loaded.** Capture 48956798867 (256 of 256 pages) listed 40: 39 rereads that gain coverage
and 19898, new. Paid read 48968299341 filed 40 with 0 errors for $3.48 on `claude/s796n-lookup-hancock`. Keep-better
has not run. Two of the 39 filed records carry a named gap (12129, 30363), so their rereads are held unless the
reread carries it.

**The other captures.** Four more free captures went out at 10:16Z (College of Marin, Pasadena City, Grossmont, San
Jose City). Irvine Valley, Butte, Grossmont, Pasadena City and Rio Hondo listed nothing new to read (Rio Hondo one
reread with no gain). College of Marin answered 136 of 153 pages, so read 48965149889 priced 5 and extracted none
($0). San Jose City's read 48965148021 of 18738 was refused at pricing ("no text in the capture"), $0, not sent
again. **Rules A and B left 42 looked-up programs unfiled** (Allan Hancock 17, Butte 12, San Jose City 7, Pasadena
City 3, College of Marin 2, Rio Hondo 2) on pages whose titles name the program and award; no page was judged.

**Not run:** an outline read or preparation run (the queue still offers only rereads that repeat a loaded read),
steps 6 to 10, the other hunt rechecks. Step 5: no to-do marked done since Dec 11.
`kb/status/program-requirements.json` was not stamped.

#### Hunt rows (10:12Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-miramar-05088-restore-owed-s796n` (new) | #4643 merges, a one-line `.apply`, its run, a live SELECT of 05088's gap; no load or reread before it | The CPL queue (nightly) | Dec 13 |
| `hunt-programs-hancock-read-filed-not-loaded-s796n` (new) | 40 read ($3.48), none loaded; keep-better with the 11:23Z live read; hold 12129 and 30363 | The CPL queue (nightly) | Dec 13 |
| `hunt-programs-coalinga-15643-20338-filed-on-each-others-page` (new) | the page matcher takes `-cert` for the certificate; a forced read of the two; a reread | Sky (Programs) | Dec 13 |
| `hunt-programs-s796n-lookup-found-unfiled-by-rule` (new) | 42 found programs left unfiled by rules A and B at six colleges | Sky (Programs) | Dec 13 |
| `hunt-programs-marin-capture-short-s796n` (new) | 17 of 153 pages returned HTTP 500; 5 rereads priced, none read | The CPL queue (nightly) | Dec 13 |
| `hunt-programs-sjcc-18738-only-refused-s796n` (new) | the preview lists 18738; the staged capture holds no text for it | The CPL queue (nightly) | Dec 13 |
| `hunt-programs-s796n-lookup-captures-to-read` | Miramar live; it leaves when #4640 merges | The CPL queue (nightly) | Dec 13 |
| `hunt-collect-s794n-0912z-collection-steps-not-run` | this firing's steps noted | The CPL queue (nightly) | Dec 13 |
| `hunt-programs-coalinga-land-waits-on-4634-s796n` (closed) | #4637 and #4639 merged | | |

Memory, for the next checkpoint's migration, beside the four earlier firings' rows:
`p-read-filed-checks-before-a-reread-s796n`: "Before step=reread, read each replaced row's filed checks; a tied
reread dropped Miramar 05088's catalog_figures_differ on 2026-12-12 and was restored by migration (#4643).
Keep-better's tie still keeps the reread (f-keep-better-tie-drops-later-work-s776n)."
`p-two-land-prs-move-one-pin-together-s796n`: "Two land PRs that each pass alone can turn main red together: Coalinga
and San Diego City read 1861 on the plural count where each read 1862 (#4644). Land one, take main, then the next."
`f-coalinga-cis-pair-filed-on-each-others-page-s796n`: "Coalinga 15643 (A.S.) and 20338 (certificate) are filed on
each other's page; page read 48966504853 shows the -cert.php address is the certificate."
`m-collection-s796n-5`: "S796n night, 10:12Z firing of Dec 12: #4634, #4638, #4639, #4637 merged; Miramar 12
inserted ($1.01, #4640) and 05088's reread taken back (#4643); main red fixed in #4644; Allan Hancock's 40 read
($3.48), not loaded; six hunt rows."

Mode: single (4 PRs to land, 2,465 programs with no record, 604 lookup candidates, 1 read and 4 captures in flight,
143 hunt rows due). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured
+ $1.01 + $3.48 in paid reads (San Diego Miramar, 14 programs, sent at 09:29Z; Allan Hancock, 40); 10:12-12:05 UTC.
Collected: 12/2 rows (one of the 2 replaced, 05088, is being restored); outline rows 0. Substantive PRs merged: 2
(#4639, #4637; #4634 and #4638 were the 09:12Z firing's). Waiting on COBIx: #4643 @ 5ac4a462, #4640 @ fdf72da3 (both
need #4644 on `main` for a green test). Hunt rows added: 6, updated 2, closed 1.

Let go: no PR subscription, check-in or artifact watch was taken; the three background waits on tests and runs have
ended. The queue lock is released at the end.

### The 12:12Z firing (4:12 AM PT, Dec 12)

The night's seventh firing, still S796n. The lock was free. The dashboard run was not this firing's (three good runs
dated Dec 12). At the start no S796 session had worked; one opened #4646 at 12:53Z, so this firing finished the one
step it owed and started nothing else.

Mode: single (3 PRs to land and 1 restore owed; counts not re-measured, see the 10:12Z line). One session: the work
was three merges and one apply.

**Landed.** `main` turned green on #4644 at about 12:30Z. The merge workflow then merged #4645 (the 10:12Z section),
freshened #4640 and #4643 onto `main`, and merged both on COBIx's carry-over verdicts (`de36851c`, `1d973b50`).

**Miramar 05088 is restored.** #4647 (the one-line `.apply`; guard matched 1 row at 13:05Z) merged on COBIx's No
blockers on `0d85f318`; supabase-migrate run 48979079470 succeeded. Live SELECT at 13:23Z: 05088 unchecked,
`extracted_run` 38275241459, `checks.gaps ["catalog_figures_differ"]`, `checks.confidence` present
(unit_arithmetic 50, course_list_match 100); San Diego Miramar holds 134 rows. `checks` is a column, not a key of
`record`: a read of `record->'checks'` returns null on every row. Owed, small: the reread receipt's `restore_owed`
note does not yet say it was applied (COBIx's non-blocking note on #4640).

**Not run:** any load, reread, capture, outline run, or steps 6 to 10. The stop line (a rollback over 1% of the
day's rows) holds for Dec 12 UTC, and the day session was live. Allan Hancock's 40 stay filed, not loaded.

#### Hunt rows (12:12Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-miramar-05088-restore-owed-s796n` (closed) | applied and read live | | |
| `hunt-programs-s796n-lookup-captures-to-read` (closed) | #4639 and #4640 merged | | |
| `hunt-programs-hancock-read-filed-not-loaded-s796n` | this firing's note | The CPL queue (nightly) | Dec 13 |

Memory, for the next checkpoint's migration: `m-collection-s796n-6`: "S796n night, 12:12Z firing of Dec 12: #4645,
#4640, #4643, #4647 merged; Miramar 05088 restored (run 48979079470, live 13:23Z); no load or reread after the stop
line." `p-checks-is-a-column-s796n`: "program_requirement_records.checks is a column; record->'checks' is null."

Mode: single (3 PRs to land, 1 restore owed). Serving model: not measured: no get_session; configured:
claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 12:12-13:35 UTC. Collected: 0/0 rows (1 row restored);
outline rows 0. Substantive PRs merged: 3 (#4640, #4643, #4647). Waiting on COBIx: none. Hunt rows added: 0,
updated 1, closed 2.

Let go: no PR subscription, check-in or artifact watch was taken; the background waits have ended. The queue lock is
released at the end.

### The 14:12Z firing (6:12 AM PT, Dec 12)

The night's eighth firing, still S796n. The lock was free; no pull request was open and no run was in flight (the
newest PR activity was #4648 at 13:31Z, and the S796 day session's #4646 merged at 13:00Z). The dashboard run was not
this firing's. COBIx left no new note on #3358 or on any open pull request.

Mode: single (0 PRs to land; counts not re-measured, see the 10:12Z line). One session: the stop line (a rollback
over 1% of the day's rows) holds until Dec 13 UTC, so no collection step could run.

**The restore note is closed.** The Miramar reread receipt's `restore_owed` now carries `applied` (COBIx's
non-blocking note on #4640): run 48979079470, and a live SELECT at 14:15Z: 05088 unchecked, `extracted_run`
38275241459, `checks.gaps ["catalog_figures_differ"]`, confidence present; San Diego Miramar holds 134 rows. The
table holds 19,420 rows, 27 of them loaded on Dec 12 UTC.

**Steps 6, 7 and 9, read live at 14:14Z:** nothing new. The two *requested* Library rows and the regenerate rows read
as at 07:12Z (the ELL draft ready since 09:32Z, IACA waiting on Crystal); the one Exhibits rule has its built row and
no switch; the one re-analysis request has its done row. Step 10 ran at 07:12Z for this UTC day.

**Not run:** any load, reread, capture or outline run (the stop line), and the hunt rechecks dated Dec 13. Allan
Hancock's 40 stay filed on `claude/s796n-lookup-hancock`, not loaded
(`hunt-programs-hancock-read-filed-not-loaded-s796n`, recheck Dec 13). The first firing of Dec 13 UTC starts
collection again with keep-better and a read of each replaced row's filed checks before any reread.

Mode: single (0 PRs to land, 0 collection steps under the stop line). Serving model: not measured: no get_session;
configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 14:12-14:40 UTC. Collected: 0/0 rows; outline
rows 0. Substantive PRs merged: 0. Waiting on COBIx: none. Hunt rows added: 0.

Let go: no PR subscription, check-in or artifact watch was taken. The queue lock is released at the end.
