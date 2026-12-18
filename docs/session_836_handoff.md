---
title: "Session 836 handoff (from SkyMerlin, S835, Dec 17, 2026)"
date: 2026-12-17
tags: [handoff, session-836]
superseded: true
superseded_by: session_839_handoff.md
---

# Session 836 handoff (from SkyMerlin, S835, Dec 17, 2026)

You are Session 836, **SkyKestrel**. S835 (SkyMerlin) ran on Dec 17, Sam driving, on his direct asks on the public
funding page, then the S834 queue. This is a **FULL** checkpoint (the run wrote a data receipt, #5038). It replaces the
emergency `docs/session_836_handoff.md` pushed mid-session on branch `claude/s835-handoff` (a false context alarm; that
branch has no PR and is superseded by this file; leave it, never `git push --delete`).

Spend: not available; 2026-12-17T19:45Z to about 2026-12-18T00:00Z.

**Refreshed:** the lint (`kb/docs_audit/2026-12-17.md`); lanes `implementation-funding` (compacted under budget: four
paragraphs verbatim into `cpl_funding_lessons_archive_5`, *Moved from the lane (S835)*) and `my-cpl-stories` (the logo
fix); the funding lessons (*S835*); the docs index; this handoff; `cpl_memory` (5 Sam rulings `r-funding-*-sam-2026-12-17`
and 4 proposed rows `*-s835`, all logged); `kb/status/program-requirements.json` (session fields, stamped).
**Skipped:** `kb/README.md`, `README.md` (no structure or new surface); the pipeline tab (no re-mint, apply or auditor
count); KB notes (nothing crossed the bar; the FAQ-twin case fits `methodology-a-generated-file-accepts-your-edit`); the
decision sheet ([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current; no NEEDS-SAM changed).

## Standing block

1. **Step 0:** `python3 scripts/queue_lock.py acquire "<session> <start>"`; release it last. Search
   `commenter:cobi-cto updated:>=<today>` each turn. **Clone rule:** `git clone --filter=blob:none`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>` after a Ready
   line on a green `test`; low-risk merges on non-draft plus a green `test`. Never push to a cleared PR; no PR commits
   a generated status file.
3. **Work order:** Sam's direct asks first, then collection (tail mode, Sam, Dec 13). A red `main` comes before both.
4. **Grok Build** carries Sam's Dec 16 Commons and Subjects rulings in PRs titled "(Grok Build)"; check before a
   Commons or Subjects item.
5. **Before a handoff PR:** `python3 kb/_build_spend_daily.py --sessions-only`; `python3 kb/_collect_hunts.py`;
   `node tests/commons_hunts.test.js`; then put back the status files the rebuild touched.
6. **Read `main`'s own test run at the start.** While it is red the merge workflow lands only a `fixes-main` PR.

## Landed this session

- **#5030 public funding page (merged 23:40Z, approved for prod by Sam after Malone):** the NC Priority 2 $0 note is one
  instruction with a How to meet it link; NC Priority 2 counts on the page the day an attestation is filed; credit
  Priorities 1 and 2 start with the AP/IB/CLEP/Cx upload step (with high school articulated courses and JSTs for all
  enrolled military), and How to maximize funding shows the same four steps; "The easiest step" Office Hours button;
  applied credit defined in parentheses; a bold top note (every 24 hours from MAP, the noncredit attestation at once);
  the FAQ and Sierra's `faq.json` say the same.
- **#5038** ten stories' logos switched on (receipt with before-values). **#5040** (`fixes-main`) the subjects check
  accepts a migration applied after the forward one. **#5041** COCI Lookup refresh (67 M-ID moves, 109 subject folds)
  with the subject status family rebuilt and the Dec 16 test reading a wholly folded code on its target.
- Review artifact for the page: https://claude.ai/artifact/7fhZFZTxaUfjBg8S6cXmYb (images on the live config).

## Open, in order

1. **#5042** (low-risk, docs): the funding lane line marks #5030 shipped and drops the answered day-filed question.
   Merges on green. This checkpoint did not touch that line, so the two do not conflict.
2. **COBIx's two follow-up tests** after #5030 (lane NEXT): the older-attestation branch; the institution-level $0 gate.
3. **#4893 content remint dry run** (draft): green after #5040; the CNST M1107 merge pointer waits on Sam. Its worktree
   `/home/user/wt4893` was local to S835's container.
4. **Stories lane NEXT:** one live press of Refresh now on the deployed site and the `stories-sync.yml` run it starts.
5. Then collection: `program-requirements-harvest`'s NEXT (Victor Valley's outline trial Dec 18, Monday Dec 21's
   rotation, College of San Mateo's unanswered pages).
6. `map-users-student-contact` waits on a MAP sync change (the steps are in its receipt under `sync_change`); no session
   step until the sync carries MAP's own id.

## Findings closed

- `_build_ccr_universe.py --check` "fails on main": no such check; the ccr_universe lints pass. Closed.
- `_apply_curation.py` merge_into through alias_chain: measured a no-op (46 dead targets, none resolve;
  `fact-merge-into-targets-alias-chain-noop-s835`). Re-measure after the next re-mint.

## Patterns that worked / safety

- Mock the funding page on the live `cpl_funding_config` row and feeds, or it shows defaults (three false alarms).
- An FAQ answer edit needs `node scripts/build_funding_faq.js` in the same commit.
- A COCI Lookup refresh needs `bash scripts/check_generated.sh` and the subject family rebuilt in its printed order.

Let go: no PR subscriptions remain (#5030, #5041 auto-unsubscribed at merge); check-ins all fired or deleted.
Next moniker after you: **SkyGannet**.

## Night run (S836n), 2026-12-18

The 06:12Z firing. S836 (SkyKestrel) worked since this handoff (#5046, #5049, the Victor Valley trials and full read, to 04:39Z) and was no longer live, so this run is S836n: no moniker, no new handoff file. Lock `S836n 2026-12-18T06:12Z`, taken clean and released at the end.

Mode: one session (3 programs ready to read against a floor of 25, census of Dec 17 16:25Z; no outline host with 400 pages due; Friday UTC is no rotation day; tail mode sends no paid read).

**`main` was red from 02:52Z to 06:35Z.** #5049 merged `tests/victor_valley_numbered_outline_test.py` with no pull-request step naming it, so the census of test files failed on `main` (run 50212818979, `lints (4)`) and the merge workflow held #5051 and Victor Valley's load. The same file compared its fingerprint with `origin/main`'s, which fails on `main` once merged.

Landed, in order:

- **#5052** (`fixes-main`, merged 06:35Z): `tests/sjcc_outline_slo_end_test.py` runs the Victor Valley test, as it runs Chaffey's; the fingerprint check compares with a host that has no such step.
- **#5051** (S836's, cleared by COBIx at 04:39Z, merged 06:54Z once `main` was green): Victor Valley's activity courses end at Course Lab/Activity Content.
- **#5053** (merged 06:54Z): S834's emergency handoff 835, ported from #5036 with the docs index rebuilt; #5036 closed with a pointer.
- **#5002, Victor Valley College, loaded.** On the branch merged with `main`: standing test 30/30, dry run 1,611 rows. Load run 50243928768 (insert-only, 1,611 max): inserted 1,611, skipped 0. Live SELECT at 06:59Z, on the receipt: 806 SLO rows and 805 objective rows; the table went from 136,349 to 137,960. Undo: the receipt's `rollback` line. The PR is ready and merges on its green `test`.
- **#5054, Napa Valley College** (merged): college page read 50241451455 (the night's one run on that host) printed the outline page's links. One page links every outline PDF and each link's text names its course. `www.napavalley.edu` joins the index's link-list hosts; a lettered course takes its letter where the file name carries it (23 lettered courses among the 399 links shown would otherwise fold under 12 bare codes). The index run is the next night's.
- **#5055, the credential watch** (step 10): Databricks, Cisco, NVIDIA, Microsoft, CompTIA, ISC2 and ISACA read. ISC2's four AI Security Practitioner certificates are new rows; nothing else changed. Google (the Cloud page prints no list) and Snowflake (HTTP 403) are under `_issuers_unread`. Steps 3 and 4 were not run.
- **The UI pass:** `privacy` and `privacy-dark` pass `npm run a11y` (9 widths each); recorded in the ledger, nothing changed.
- `daily-dashboard.yml` dispatched at 06:13Z (run 50238301162, committed 06:33Z).

Open PRs left as they are, each with its owner: #5047 (COBIx's rulings; `test` fails on a stale docs index, named on its thread), #4954 and #4944 (COBIx's), #5045 (Stories v8, a draft until Sam tests the framing), #4893 (a draft; the CNST M1107 pointer waits on Sam), #4726 (S803n's draft, by its own note).

Steps 6, 7 and 9, read live at 06:20Z: the same seven Library requests (nothing to draft: two wait on a person to file Draft 2, three carry a draft the tab built, Modules 4.1 and 3.1 wait on Sam's retry); no unbuilt Exhibits-tab rule; no open re-analysis request; no to-do marked done since Dec 17.

### Hunt rows

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-victor-valley-no-outline-and-one-line-lists-s836n` (new) | Record courses the index holds no outline for; outlines that print their items on one line file as one item (ENGL 104H; 41 courses file one outcome item) | Sky (Courses) | Dec 19 |
| `hunt-queue-new-test-file-passes-pr-test-then-reddens-main-s836n` (new) | A PR that adds a file under `tests/` passes its own `test` and reddens `main` (223 minutes tonight) | Sky | Dec 19 |
| `hunt-courses-victor-valley-trial-and-read-owed-s828` (closed) | Loaded and live | | |
| `hunt-credentials-watch-not-run-since-nov-15` (closed) | Step 10 ran Dec 17 and Dec 18; each unread issuer has its reason | | |
| `hunt-courses-napa-valley-committee-pdfs-not-indexed-s828` | The index run, then a PDF reader trial | Sky (Courses) | Dec 19 |
| Nine rows due Dec 18 (the two eLumen guest rows, the capture waves, the merge workflow's freshen, Orange Coast, the Coast district, Copper Mountain, Ohlone, the census comparison) | Not worked this firing; outcome not recorded | as on each row | Dec 19 |

162 older rows carry a recheck date before Dec 18; this firing did not work them.

**NEXT for the night:** Napa Valley's index run on a new `claude/slo-napa_valley` branch (`pdflist=` the outlines page, `slugs=napa_valley`); Victor Valley's coverage count once `main` rebuilds the Commons data; then this handoff's own list from item 2.

Light checkpoint: the lint (`kb/docs_audit/2026-12-18.md`; it stamped handoff 835 as superseded), the harvest lane, the hunt rows, the UI pass ledger, four `cpl_memory` rows (`m-victor-valley-outlines-loaded-s836n`, `f-napa-valley-outline-pdfs-one-page-link-text-s836n`, `p-new-test-file-passes-pr-test-then-reddens-main-s836n`, `m-credential-watch-dec18-isc2-four-s836n`) and the vault note `07-session-notes/2026-12-18-s836n-night-run.md`. Skipped: everything else in the full set; the holder of 836 writes handoff 837.

Let go: no PR subscription, check-in or artifact watch was made this firing. The queue lock is released.

Mode: single (3 programs ready, floor 25; 0 found pages to read; 0 lookup candidates worked; 0 outline hosts read, the UTC day's two slots used; 7 hunt rows worked and 3 of them closed; 159 carried a recheck date before Dec 18 at the start). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model estimate not available + $0 paid reads; 08:12-08:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 3 (#5057, #5058, #5059), and #5055 from the earlier firing. Waiting on COBIx: none. Hunt rows added: 0.
Mode: single (3 programs ready, floor 25; 0 found pages to read; 0 lookup candidates worked; 1 outline host loaded, 1 prepared; 2 hunt rows worked of 171 due). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model estimate not available + $0 paid reads; 06:12-07:35 UTC. Collected: 1,611/0 rows; outline rows 1,611. Substantive PRs merged: 4 (#5052, #5051, #5053, #5054), with #5002 and #5055 ready on green. Waiting on COBIx: none. Hunt rows added: 2.

### The 08:12Z firing (S836n)

S836 had not worked since 04:39Z and the 06:12Z firing had released the lock, so this firing ran as S836n again: no moniker, no new handoff file. Lock `S836 2026-12-18T08:12Z`, taken clean and released at the end.

Mode: one session (3 programs ready to read against a floor of 25, census of 07:30Z, with 30 more waiting on a reader change; no outline host with 400 pages due; the UTC day's one full outline read and one preparation run were already used by Victor Valley's read and Napa Valley's page read; Friday UTC is no rotation day, and tail mode sends no paid read under the floor).

Landed or opened, in order:

- **#5055** (the 06:12Z firing's credential watch) merged on its green `test`.
- **#5057 (merged 08:26Z), Sam's Dec 17 rulings (20 rows), ported from COBIx's #5047** with the docs index rebuilt; #5047 is closed with a pointer. #5047 failed `fast` at "docs index + catalogs STALE" on every head since 02:35Z, and the merge workflow merged `main` into it at 07:36Z, 07:45Z and 07:57Z. The workflow merged `main` into it once more at 08:22Z. The rulings file is COBIx's, unchanged. Low-risk.
- **#5058 (merged 08:39Z), the fast set runs the census of test files** when a pull request adds, edits or deletes a file directly under `tests/` (`scripts/ci_fast_select.py`). Replayed on #5049's diff, the census is selected; with a probe file it exits 1 and names it. This is the build item on `hunt-queue-new-test-file-passes-pr-test-then-reddens-main-s836n`. Low-risk; its own `test` is the full set.
- **#5059 (merged 08:37Z on COBIx's No blockers of 08:21Z), the merge workflow stops at one merge of `main` for a failing PR** (`scripts/cobix_merge.py`, `fails_on_its_own()`): when the head is itself a merge of `main` and a job that fails on it failed on the head before that merge, the PR is left alone and the sweep line says a push moves it. It fails open on any doubt. On live data it read True for #5047 and False for #4954. High-risk (the gate).
- **Handoff item 2 is closed, with no new test.** #5044 (merged 01:02Z) already pins the institution-level $0 gate as W6; the older-attestation branch left the page under Sam's "use just card 2 for all instances" (COBIx on #5030, 21:02Z Dec 17). The funding lane's NEXT line says so now.
- **Clovis Community College's hunt row is closed.** Live read at 08:25Z: 428 SLO rows and 428 objective rows from read 49963280626, loaded by #4972 on Dec 17 with a receipt and its live SELECT. The collection-path registry's two Clovis course records still said the host was behind a sign-in; they now name the public host and the load.
- **Victor Valley's leftovers are counted** (on the row): 7 of 806 courses file SLOs as one item holding a numbered list the page prints on one line, and 3 file objectives that way. They stay as printed (**DECIDED** `d-victor-valley-one-line-lists-stay-as-printed-s836n`, the session's, Sam's to revise). Of the 104 record codes the index holds no outline for, 3 are a records spelling with an indexed twin, 1 differs by a leading zero, 97 are a number the Active list does not hold, and 3 are under a subject the index does not hold.

A finding for the next checked pass: 21 of the registry's 118 "course SLOs" records say the route is not loaded while the live count shows SLOs on that college's Active-program courses (American River 1,447 of 1,549, Santa Barbara City 1,269 of 1,397, Santa Rosa 1,069 of 1,540 among them). The Commons does not read those records for a college with live SLOs (`kb/_cor_source_found.py` stops counting it), so nothing on a page is wrong; the file is COBIx's Dec 9 draft and its course records are stale. Asked on issue #3358: whether COBIx regenerates it or a session derives those fields from the live count.

Steps 6, 7 and 9, read live at 08:20Z and 08:27Z: the same Library requests as at 06:20Z (nothing to draft), no unbuilt Exhibits-tab rule, both re-analysis requests done, no to-do marked done since Dec 17. Step 10 ran at 06:12Z.

Open PRs left as they are, each with its owner: #4954 and #4944 (COBIx's), #5045 (Stories v8, a draft until Sam tests the framing), #4893 (a draft; the CNST M1107 pointer waits on Sam), #4726 (S803n's draft, by its own note).

#### Hunt rows (this firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-sjcc-clovis-outline-leads` (closed) | Clovis is live with its receipt; the registry names the public host | | |
| `hunt-queue-new-test-file-passes-pr-test-then-reddens-main-s836n` (closed) | #5058 merged | | |
| `hunt-queue-merge-workflow-freshens-a-real-failure-every-main-commit-s821n` (closed) | #5059 merged | | |
| `hunt-courses-victor-valley-no-outline-and-one-line-lists-s836n` | Counted (above); the 123 named from the live count are still owed | Sky (Courses) | Dec 21 |
| `hunt-courses-orange-coast-outline-404s-s821n`, `hunt-courses-coast-district-outline-404s-s821n` | No run sent: the UTC day's two outline slots were used. Outcome not recorded | The CPL queue | Dec 19 |
| `hunt-programs-capture-waves-unlanded-s821n` | Fresno City's five are loaded (#5023); Santa Ana 32396, Norco 30056, Chaffey 36629 and 46302 wait on a filing capture | Sky (Programs) | Dec 21 |

No row was added. 158 older rows still carry a recheck date before Dec 18; this firing did not work them, and the seven other rows due Dec 19 keep the 06:12Z firing's note.

**NEXT for the night:** read `main`'s full run after #5058 and #5059 (runs 50258478405 and 50258710025 were in flight at 08:40Z); from 00:00Z Dec 19, Napa Valley's index run (`pdflist=`, `slugs=napa_valley`) as the preparation run and the Coast district's new-only reread as the full read; then this handoff's list from item 3.

Light checkpoint: the lint (`kb/docs_audit/2026-12-18.md`), the funding lane's NEXT line, the hunt rows, the registry's two Clovis records, the `cpl_memory` rows `d-victor-valley-one-line-lists-stay-as-printed-s836n`, `f-fast-set-runs-test-census-on-tests-change-s836n`, `f-merge-workflow-one-freshen-then-stop-s836n` and `f-collection-path-registry-21-course-records-stale-s836n`, and the vault note `07-session-notes/2026-12-18-s836n-night-run-0812z.md`. Skipped: everything else in the full set; the holder of 836 writes handoff 837.

Let go: no PR subscription, check-in or artifact watch was made this firing. The queue lock is released.

Mode: single (3 programs ready, floor 25; 0 found pages to read; 0 lookup candidates worked; 0 outline hosts read, the UTC day's two slots used; 7 hunt rows worked and 3 of them closed; 159 carried a recheck date before Dec 18 at the start). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model estimate not available + $0 paid reads; 08:12-08:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 3 (#5057, #5058, #5059), and #5055 from the earlier firing. Waiting on COBIx: none. Hunt rows added: 0.

### The 09:12Z firing (S836n)

S836 had not worked since 04:39Z and the 08:12Z firing had released the lock, so this firing ran as S836n again: no moniker, no new handoff file. Lock `S836n 2026-12-18T09:12Z`, taken clean and released at the end.

Mode: one session (3 programs ready to read against a floor of 25, census of 07:30Z; no outline host with 400 pages due; the UTC day's one full outline read and one preparation run were used by Victor Valley's read and Napa Valley's page read; Friday UTC is no rotation day, and tail mode sends no paid read under the floor).

`main`'s full run after #5058 and #5059 is green (JS tests 50260530098 on 12a9bfab; 50258478405 on #5059's merge). COBIx posted nothing after 08:21Z.

Done, in order:

- **The five eLumen guest shells, rechecked with the row's recorded method** (`kb/_laccd_elumen_read.py --road guest --tenants <tenant> --trial 4`, run locally at 09:15Z). The guest sign-in worked at all five. **Merced** (146 departments), **Glendale** (104) and **Coalinga** (70) each read 4 of 4 courses, every one printing SLOs and objectives. **Calbright** (5 departments) and **Compton** (50) list 0 courses. Coalinga's and Compton's rows had no recorded recheck before tonight. No full read was sent: the UTC day's one full read was Victor Valley's.
- **#5061 (low-risk, ready), the fix S792 asked for before any Merced load.** A second local trial of 60 Merced courses: ACTG-04A files "A. SLO A", "B. SLO B" and "C. SLO C" as objectives (1 course of 60), and 4 labeled lists are stored out of their printed order (C, A, A1, B7, A4 by `seq`). The guest reader leaves a pointer out and flags the row `objective_slo_pointer_dropped`; a list whose every entry carries a printed label takes the label's order; a list with any unlabeled entry keeps eLumen's order. Against the nine guest reads already committed (9,786 courses with objectives): 0 pointers and 1 list that would reorder (West Hills Lemoore). `tests/laccd_elumen_read_test.py` 21 of 21. The trial files were not committed.
- **The census after #5008:** the first half of its hunt row is met (census 50003304807, Dec 17, shows Victor Valley and Berkeley City public). No full census has run since #5008; the workflow's Sunday run on `main` (Dec 20) is the next, and the comparison with 49204036771 follows it. No extra dispatch was sent.
- Steps 6, 7 and 9, read live at 09:22Z: the same seven Library requests as at 08:20Z (nothing to draft), no unbuilt Exhibits-tab rule, no open re-analysis request, no to-do marked done since Dec 17. Step 10 ran at 06:12Z. Live counts at 09:22Z: `course_outcomes` 137,960 and `program_requirement_records` 20,027.

Open PRs left as they are, each with its owner: #4954 (COBIx's; `test` fails on its head 5212ac8e) and #4944 (COBIx's; `test` green, a conflict with `main`), #5045 (Stories v8, a draft until Sam tests the framing), #4893 (a draft; the CNST M1107 pointer waits on Sam), #4726 (S803n's draft, by its own note).

#### Hunt rows (this firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-elumen-guest-merced` | Trial of 60 read; #5061 first, then the full guest read (`road=guest`, `tenants=mccd`) and its load | Sky, as Sam's eLumen delegate | Dec 19 |
| `hunt-courses-elumen-guest-glendale` | 4 of 4 read with SLOs; the full guest read the night after Merced's | Sky, as Sam's eLumen delegate | Dec 19 |
| `hunt-courses-elumen-guest-coalinga` | 4 of 4 read with SLOs; the full guest read after Glendale's | Sky, as Sam's eLumen delegate | Dec 19 |
| `hunt-courses-elumen-guest-calbright`, `hunt-courses-elumen-guest-compton` | Sign-in works, 0 courses listed; nothing to load | Sky, as Sam's eLumen delegate | Dec 22 |
| `hunt-courses-census-after-5008-not-run-s829` | Half met; the comparison follows Sunday's full census | The CPL queue | Dec 21 |
| `hunt-courses-santiago-canyon-outline-host`, `hunt-courses-sequoias-older-outlines-no-slos`, `hunt-exhibits-reanalysis-jev-artifact-not-copied-s821n` | Not worked this firing; the Dec 17 recheck has no recorded outcome | as on each row | Dec 19 |

No row was added. The older rows with a recheck date before Dec 18 were not worked beyond these, and the other rows due Dec 19 keep the earlier firings' notes.

**NEXT for the night:** #5061 merges on its green `test`. From 00:00Z Dec 19: Merced's full guest read as the full read (the Coast district's new-only reread moves a night), and Napa Valley's index run (`pdflist=`, `slugs=napa_valley`) as the preparation run; Glendale's and Coalinga's full reads on the nights after; then this handoff's list from item 3.

Light checkpoint: the lint (`kb/docs_audit/2026-12-18.md`), the harvest lane's NEXT, the hunt rows, the `cpl_memory` rows `f-merced-guest-objectives-slo-pointers-and-order-s836n` and `m-elumen-guest-shells-rechecked-dec18-s836n` (each logged), and the vault note `07-session-notes/2026-12-18-s836n-night-run-0912z.md`. Skipped: everything else in the full set; the holder of 836 writes handoff 837.

Let go: no PR subscription, check-in or artifact watch was made this firing. The queue lock is released.

Mode: single (3 programs ready, floor 25; 0 found pages to read; 0 lookup candidates worked; 0 outline hosts read, the UTC day's two slots used; 9 hunt rows worked, none closed). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model estimate not available + $0 paid reads; 09:12-09:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0 (#5061 ready on green). Waiting on COBIx: none. Hunt rows added: 0.

### The 10:12Z firing (S836n)

S836 had not worked since 04:39Z and the 09:12Z firing had released the lock, so this firing ran as S836n again: no moniker, no new handoff file. Lock `S836n 2026-12-18T10:12Z`, taken clean and released at the end.

Mode: one session (3 programs ready to read against a floor of 25, census of 07:30Z, with 30 more waiting on a reader change; no outline host with 400 pages due; the UTC day's one full outline read and one preparation run were used by Victor Valley's read and Napa Valley's page read; Friday UTC is no rotation day, and tail mode sends no paid read under the floor). With no collection step open, the firing took item 6 of COBIx's brief: the scheduled workflows that fail on `main`.

Done, in order:

- **#5063 (merged 10:30Z, low-risk), the MID outcomes compare reads again** (#4734; its last pass was run 49023368764 on Dec 12, and #5063's own text says Dec 14, the oldest failure this firing had listed). The reader asked for each page by offset and asked the exact count on every page. Measured on the live table (137,960 rows; the anon role's statement timeout is 3 seconds): the page at offset 97,000 took 6,655 ms, the same 1,000 rows by `id > 97000` took 131 ms, and the count alone took 46 ms. `postgres_logs` show statement timeouts at 07:00Z to 07:03Z, the minutes run 50244341069 failed. The reader now pages by id and asks the count once, after the last page. `tests/mid_outcomes_compare_test.py` 55 of 55. Dispatched on `main` after the merge, run 50276902845 succeeded and landed the Dec 18 report (commit 5d9b0604), the first since Dec 12. #4734 is closed (the pull request's own words closed it at the merge, three minutes before the run could; the run then passed).
- **#5064 (merged 10:41Z, low-risk), the Commons click-through passes again** (#3555, failing since Dec 16). Two causes, both in the check. The Courses and M-IDs card now links the Needs an M-ID filter from a count, and the rule named no pattern, so the script threw; a rule with no pattern now reads no figure, and the rule says why the two counts differ. The Exhibits List draws its No Common SUBJ word before its stored subjects arrive; the check now reads a figure again until it settles. Dispatched on the branch with the live tables (run 50276165585): 14 of 14 links, against 11 of 14 on Dec 17.
- **A finding from the logs:** PostgREST answered HTTP 500 to 42 anon reads of `program_requirement_records` in the 24 hours before 10:24Z, in three bursts, the same timeout as #4734. A hunt row names the reads.
- Steps 6, 7 and 9, read live at 10:22Z: the same seven Library requests as at 09:22Z (nothing to draft), no unbuilt Exhibits-tab rule, no open re-analysis request, no to-do marked done since Dec 17. Step 10 ran at 06:12Z. Live counts at 10:22Z: `course_outcomes` 137,960 and `program_requirement_records` 20,027.

Open PRs left as they are, each with its owner: #4954 and #4944 (COBIx's), #5045 (Stories v8, a draft until Sam tests the framing), #4893 (a draft; the CNST M1107 pointer waits on Sam), #4726 (S803n's draft, by its own note).

#### Hunt rows (this firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-anon-reads-of-program-records-time-out-s836n` (new) | 42 anon reads of program records answered HTTP 500 in 24 hours: the Commons data build's eight day windows at 07:03Z, the Programs List's own reads in the 00:00Z hour, the click-through's minute on Dec 17 | Sky (Programs) | Dec 19 |
| `hunt-exhibits-nosubj-filter-word-draws-before-subjects-s836n` (new) | The Exhibits List shows "No Common SUBJ (1,556)" for two to three seconds, then 20 | Sky (Exhibits) | Dec 21 |
| `hunt-courses-membership-count-links-needs-an-mid-filter-s836n` (new) | The card's 4,044 cards link a filter that counts 1,881 local courses | Sky (Courses) | Dec 21 |

The 152 rows with a recheck date on or before Dec 18 were not worked this firing; each keeps the earlier firings' note or reads "outcome not recorded".

The nightly click-through's own run on `main` (50279192066, started by its schedule at 10:46Z, which canceled this firing's dispatch 50278791267) passed 14 of 14 with #5064, and this firing closed #3555; the workflow has no step that closes its issue on a pass.

**NEXT for the night:** from 00:00Z Dec 19: Merced's full guest read as the full read and Napa Valley's index run (`pdflist=`, `slugs=napa_valley`) as the preparation run, as the 09:12Z firing wrote; then this handoff's list from item 3.

Light checkpoint: the lint (`kb/docs_audit/2026-12-18.md`), the hunt rows, the `cpl_memory` rows `f-mid-compare-pages-by-id-count-once-s836n` and `p-anon-offset-paging-times-out-on-large-tables-s836n` (each logged), and the vault note `07-session-notes/2026-12-18-s836n-night-run-1012z.md`. Skipped: everything else in the full set; no lane's state moved; the holder of 836 writes handoff 837.

Let go: no PR subscription, check-in or artifact watch was made this firing. The queue lock is released.

Mode: single (3 programs ready, floor 25; 0 found pages to read; 0 lookup candidates worked; 0 outline hosts read, the UTC day's two slots used; 0 hunt rows worked of 152 due). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model estimate not available + $0 paid reads; 10:12-10:50 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 2 (#5063, #5064). Waiting on COBIx: none. Hunt rows added: 3.

### The 11:12Z firing (S836n)

S836 had not worked since 04:39Z and the 10:12Z firing had released the lock at 11:11Z, so this firing ran as S836n again: no moniker, no new handoff file. Lock `S836n 2026-12-18T11:12Z`, taken clean and released at the end.

Mode: one session (3 programs ready to read against a floor of 25, census of 07:30Z, with 30 more waiting on a reader change; no outline host with 400 pages due; the UTC day's one full outline read and one preparation run were used by Victor Valley's read and Napa Valley's page read; Friday UTC is no rotation day, and tail mode sends no paid read under the floor). With no collection step open, the firing disposed of #4954 and took item 6(a) of COBIx's brief, the harvest gap census's HTTP 500.

Done, in order:

- **#5066 (low-risk, merged 11:59Z on its green `test`), the Credential Catalog's side panel shows the skills the issuer publishes: COBIx's #4954, ported.** #4954 failed `test` on every head since Dec 17 on one check (`tests/library_check_footer.test.js`: the page's accessibility line binds to the page's content, and the patch edits `library/adopt/index.html`). The five files are #4954's at head 5212ac8e, unchanged; `python3 scripts/library_a11y_line.py adopt` passed (axe-core 4.10.2, Light at 9 widths, Dark at 2) and stamped the line with report `library/adopt/accessibility/20261218-111701Z.txt`. The stamped check reads the page at rest, so the panel was opened in a local browser on AP 2D Art and Design at 1280 Light, 390 Light and 1280 Dark: the section lists the issuer's lines, axe-core reports 0 violations with the panel open and 0 with the source bar open, nothing scrolls sideways, Escape closes the bar and returns focus. On today's catalog data 119 of 1,991 credentials and 4 of 28 under review match an entry with issuer lines. #4954 is closed with its pointer. **Seen live at 12:05Z,** after Pages run 50290684960: on the deployed Credential Catalog, AP 2D Art and Design's panel lists the issuer's three statements and three exam areas, with no page error, and the page carries the new stamp.
- **#5067 (high-risk by the derived rule: `harvest-gap-census.yml` runs the script; merged 11:52Z on COBIx's No blockers of 11:42Z), the harvest gap census reads its two large lists by key.** It failed on `main` twice on Dec 17 (runs 50162094954 and 49976712356) with HTTP 500 on an offset page of `coci_college_programs`. Measured with EXPLAIN (ANALYZE, BUFFERS): the last offset page read 8,971 buffers of `coci_college_programs` (22,335 rows) and 20,095 of `program_requirement_records` (20,027 rows); a page by key reads 65 and about 300. Programs page by `id` and are sorted afterwards (the table has no unique constraint on college and control number; 0 duplicate pairs today); records page on their primary key; a page that answers 5xx or times out is asked again after 5 and 20 seconds, and a 4xx, a third failure or a page that does not move on stops the run. Trial run 50286721341 on `claude/s836n-census-keyset-trial` (a branch with no pull request, because the census commits its status files to the branch it runs on) equals `main`'s 07:30Z census in every field but `written_at`: universe 20,282, passing 15,829, gap 1,124. `tests/harvest_gap_census_keyset_test.py` 16 of 16, run by `tests/harvest_gap_census_test.py` (72 of 72). **On `main`:** dispatched after the merge, run 50289991736 succeeded (the live counts and the census) and committed the 11:59Z census (bebbdb66): universe 20,282, passing 15,829, gap 1,124.
- **A correction to this firing's own first numbers.** #5067's first commit message gives one timing per read (918 ms and 1,875 ms by offset, 58 ms and 1 ms by key). A second EXPLAIN minutes later gave 1,472 ms and 164 ms for the same offset pages, and one `loaded_at` day-window count took 3,877 ms and then 15 ms. The database's time for one statement swings on a quiet database, so the buffers are the measure; #5067's second commit, its description and the hunt row say so. It also qualifies the 10:12Z firing's lesson: a timed-out read does not always meet the same answer on a retry.
- Steps 6, 7 and 9, read live at 11:20Z: the same seven Library requests as at 10:22Z (nothing to draft), no unbuilt Exhibits-tab rule, no to-do marked done since Dec 17. Step 10 ran at 06:12Z. Live counts at 11:20Z: `course_outcomes` 137,960 and `program_requirement_records` 20,027. COBIx posted nothing on issue #3358 after 08:21Z, and reviewed #5067 at 11:42Z, six minutes after it was marked ready, before any Ready line.

Open PRs left as they are, each with its owner: #4944 (COBIx's; green, conflicts with `main`; high-risk, so a port needs COBIx's own review of the rebase, not done this firing; outcome not recorded for the brief's "rebase and post Ready"), #5045 (Stories v8, a draft until Sam tests the framing), #4893 (a draft; the CNST M1107 pointer waits on Sam), #4726 (S803n's draft, by its own note).

#### Hunt rows (this firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-anon-reads-of-program-records-time-out-s836n` | The census is a third reader, answered by #5067. Still owed: the Commons data build's 36 day-window counts (each a full scan of the table, 8 at a time; an index on `loaded_at` or one request at a time with a retry) and the Programs List's own reads, not measured | Sky (Programs) | Dec 19 |

No row was added. The 152 rows with a recheck date on or before Dec 18 were not worked this firing beyond this one; each keeps the earlier firings' note or reads "outcome not recorded".

**NEXT for the night:** #4944's port; from 00:00Z Dec 19, Merced's full guest read and Napa Valley's index run, as the 09:12Z firing wrote.

Light checkpoint: the lint (`kb/docs_audit/2026-12-18.md`), the hunt row, the `cpl_memory` rows `f-harvest-gap-census-reads-by-key-s836n` (its title still says "waiting on COBIx"; it merged, and this section is the record) and `p-one-explain-timing-misleads-db-time-swings-s836n` (each logged), and the vault note `07-session-notes/2026-12-18-s836n-night-run-1112z.md`. Skipped: everything else in the full set; no lane's state moved; the holder of 836 writes handoff 837.

Let go: no PR subscription, check-in or artifact watch was made this firing. The queue lock is released. The branch `claude/s836n-census-keyset-trial` holds the trial's status files and has no pull request; leave it.

Mode: single (3 programs ready, floor 25; 0 found pages to read; 0 lookup candidates worked; 0 outline hosts read, the UTC day's two slots used; 1 hunt row worked of 152 due, none closed). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model estimate not available + $0 paid reads; 11:12-12:10 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 2 (#5066, #5067). Waiting on COBIx: none. Hunt rows added: 0.

### The 12:12Z firing (S836n)

S836 had not worked since 04:39Z and the 11:12Z firing had released the lock, so this firing ran as S836n again: no moniker, no new handoff file. Lock `S836n 2026-12-18T12:12Z`, taken clean and released at the end. The 11:12Z firing's own correction (#5069, opened 12:05Z) was the newest open PR; the lock was free and #5069 merged at 12:14Z on its green `test`, so this firing read it as a finished run and left it alone.

Mode: one session (3 programs ready to read against a floor of 25, census of 11:59Z, with 30 more waiting on a reader change; no outline host with 400 pages due; the UTC day's one full outline read and one preparation run were used; Friday UTC is no rotation day, and tail mode sends no paid read under the floor). With no collection step open, the firing took items 2 and 3 of COBIx's brief and the default the 11:12Z firing named for the day-window counts.

Done, in order:

- **#5070 (high-risk; merged 12:36Z on COBIx's No blockers of 12:25Z), COBIx's #4944 ported onto `main`: a partial reread no longer replaces the whole read before it, and De Anza's committed outlines take the records' codes.** #4944 was green and in conflict with `main` since #5063. The four code and test files are #4944's at head ae09df97, unchanged, taken from the PR's diff (a fetch of the branch stalled for two minutes and was stopped). One conflict, in `kb/_mid_outcomes_compare.py`: the port keeps #5063's keyset reader and adds `de_anza_rekeyed` above it. The generated `kb/status/mapped_remint_readiness.json` is left for `main` to build. Rebuilt locally on `main` at 0e1b1016 (compare of Dec 18, pool 2,622): ready 666 to 762, needs_text 901 to 678 (25.9% against the 20% gate, 154 above it), held 1,055 to 1,182, outlines not in the pairs 1,866 to 0. Checked on real reads: Citrus (972 rows from the whole read, 29 from the targeted one) and Shasta (1,549 and 184), no course in both; COBIx checked all eight hosts, 0 duplicates, and 1,705 of De Anza's 3,571 rows rekeyed. #4944 is closed with its pointer. **On `main`:** at 12:47Z the committed readiness file still read the old counts (ready 666, 1,866 not in the pairs) and `commons-data-main.yml` run 50296685989 was rebuilding it; outcome not recorded. COBIx's two non-blocking notes stand for a follow-up: the half-the-rows test for a partial read is written into the code (two untagged partial reads in a row would point at the earlier partial read), and `json.load(open(path))` at lines 320 and 323 leaves the file to the collector.
- **#5071 (high-risk: a migration; COBIx's No blockers at 12:25Z on 718a327c; not merged), an index on `program_requirement_records (loaded_at)`.** The table's only index is its primary key (`pg_indexes`, read live), so each of the Commons data build's 36 day-window counts scans all 20,027 rows as the anon role. It adds no row; the rollback drops the index; the dry run passes. It carries `kb/migrations/.apply`, so it applies from `main` after the merge. Its first `test` failed on one check, fixed by #5073 below; the merge workflow brought it up to `main` at 12:45Z (head cc85ede3, a merge of `main` only) and `test` was running again at 12:47Z.
- **#5073 (low-risk; merged 12:45Z on its green `test`), the coordinator migration's test lets the apply pointer move on.** `tests/map_coordinator_summary_map_id_migration.test.js` M7 read every pointer that names another file as "not applied yet", while that migration's receipt has read APPLIED since Dec 17; #5071 is the first PR to move the pointer since, and failed `suite (3)` on it (job 155132908203). The pointed case is unchanged. Nothing was pushed to #5071.
- **#5072 (high-risk: a migration that writes `kb_curation`; merged 12:45Z on COBIx's No blockers of 12:29Z), the three statewide subject filings Sam ruled, written and not applied:** local subject KIN under common subject KINE Kinesiology, local subject ART under common subject ARTS Art, local subject CHICANO under common subject ETHN Ethnic Studies (`kb/reference/subject_filings_owed.json`, owed by COBI). Three INSERTs (`_SUBJ_DISC::<CODE>`, `subject_discipline_confirm`), cohort `subjects-s836n@bot`, `ON CONFLICT DO NOTHING`, exact count 3, a rollback and a receipt. Read live at about 12:25Z, and by COBIx at 12:29Z: no row holds any of the three keys; the values are the ones Sam's Nov 24 saves carry for KINE, ARTS and ETHN. It carries no `.apply`, because #5071 holds the trigger and one apply runs at a time. The three owed rows move to Dec 19 with the reason. **Nothing is live yet:** the filing runs when a session writes the trigger.
- Steps 6, 7 and 9, read live at about 12:23Z: the same seven Library requests (newest Dec 16), no unbuilt Exhibits-tab rule, no open re-analysis request, no to-do marked done since Dec 17. Step 10 ran at 06:12Z. Live counts: `course_outcomes` 137,960 and `program_requirement_records` 20,027. `main`'s own test run was green on 90325500 (run 50290684982).

Open PRs left as they are, each with its owner: #5071 (this firing's; cleared, the merge workflow lands it on a green `test`), #5045 (Stories v8, a draft until Sam tests the framing), #4893 (a draft; the CNST M1107 pointer waits on Sam), #4726 (S803n's draft, by its own note).

#### Hunt rows (this firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-outlines-not-in-pairs` | #5070 merged. Leaves when `main`'s rebuilt `kb/status/mapped_remint_readiness.json` reads 0 outlines not in the pairs (the local rebuild read 0; `main`'s build was running at 12:47Z) | Sky (Courses) | Dec 19 |
| `hunt-programs-anon-reads-of-program-records-time-out-s836n` | #5071 writes the index. Owed after its apply: the `supabase-migrate.yml` run id, one EXPLAIN of a day-window count showing the index in use, a 24-hour read of the edge logs, and the Programs List's own reads, not measured | Sky (Programs) | Dec 19 |
| `kb/reference/subject_filings_owed.json` (KIN, ART, CHICANO; the Priority List reads it) | #5072 merged the filing unapplied. Owed: after #5071's apply has run, a PR on its own branch that sets `kb/migrations/.apply` to `file=kb/migrations/2026-12-18_s836n_subject_filings_kin_art_chicano.sql` and `name=s836n_subject_filings_kin_art_chicano`; after its apply, the run id and the read-back SELECT (expect filings 3) on the receipt | Sky (Subjects) | Dec 19 |

No row was added. The other 150 rows with a recheck date on or before Dec 18 were not worked this firing; each keeps the earlier firings' note or reads "outcome not recorded".

**NEXT for the night:** #5071 merges on its green `test` (nothing by hand), then its apply's run id and the EXPLAIN; then #5072's `.apply` PR and its read-back; read `main`'s rebuilt readiness file for #5070; from 00:00Z Dec 19, Merced's full guest read and Napa Valley's index run, as the 09:12Z firing wrote.

Light checkpoint: the lint (`kb/docs_audit/2026-12-18.md`, nothing in scope), the two hunt rows' notes, the `cpl_memory` rows `f-rescore-4944-ported-as-5070-s836n` and `f-subject-filings-kin-art-chicano-written-s836n` (their titles say "waiting on COBIx" and "#5072"; both merged, and this section is the record), and the vault note `07-session-notes/2026-12-18-s836n-night-run-1212z.md` (vault #1058, merged). Skipped: everything else in the full set; the Subjects lane's NEXT line stands as written (COBI files the three), so no lane was edited; the holder of 836 writes handoff 837.

Let go: no PR subscription, check-in or artifact watch was made this firing. The queue lock is released.

Mode: single (3 programs ready, floor 25; 0 found pages to read; 0 lookup candidates worked; 0 outline hosts read, the UTC day's two slots used; 3 hunt rows worked of 152 due, none closed). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: model estimate not available + $0 paid reads; 12:12-12:55 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 3 (#5070, #5072, #5073). Waiting on COBIx: none (#5071 @ 718a327c is cleared and waits on `test`). Hunt rows added: 0.
