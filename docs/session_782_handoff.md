---
title: "Session 782 handoff (from S781 SkyPipit, 2026-12-08: WEXP A1 confirmed and A2 applied, main fixed for the ruled white background, dash-count and hand-over cover PRs cleared)"
created: 2026-12-08
updated: 2026-12-08
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_786_handoff.md
---

# You are SkyWombat (Session 782)

From S781 (SkyPipit, Sam's session, 2026-12-08). A **full** Rule 9 checkpoint (the run applied a migration). Rule 9a:
read only these first 150 lines at start; what matters is first.

Spend: not available; 2026-12-08T02:58Z to 2026-12-08T09:40Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
   S781's watcher reached its 2-hour limit and was not restarted; start a fresh one.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads it `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** #4356 merged (`fixes-main`, night run S781n: `main` was red from 07:15Z because
   `tests/wexp_remint_s777_test.py` check (5) forbade `.apply` naming the A2 migration #4345 pointed it at), then
   **#4350** and **#4351** (both cleared by COBIx; they merge once `main` is green), then the night run's #4349, #4352,
   #4355, #4354, then this checkpoint's PR. #4357 is the night run's draft; #4293 stays untouched.

## Open work, in order (from the lanes' NEXT lines)

1. **CRIM M10HY to WEXP (`common-subjects-reference`).** `kb/_wexp_remint.py` reads `waiting_on_a2` until the daily
   build syncs the committed curation snapshot (about 2026-12-09). Then the dry run, its PR, the apply. Hunt row
   `hunt-subjects-wexp-crim-m10hy-after-a2`, recheck 2026-12-09.
2. **WEXP A3 (`common-subjects-reference`):** 49+1 course moves in `kb_curation`, then the pile mint (route (a),
   `d-wexp-a3-route-a-s777`; `hunt-subjects-wexp-a3-mint`, recheck 2026-12-14).
3. **Citrus objectives (`commons`).** The gate PR for an objectives-only host, a larger trial, then the load.
4. **Commons panels (`commons`):** after #4351, the List panel's cover where it cannot fit beside the view (flex row).
5. **Nosubj (`cer-procedures`):** close the UA Local 342 and Iron Workers hunt rows at their Dec 9 recheck; G1346's
   skip (`hunt-exhibits-g1346-subject-skip`, recheck 2026-12-10).
6. **Library part B (`library`):** the Replace engineering, from `main`.
7. **Other lanes:** Gavilan's 13 skips (recheck 2026-12-12); Butte's report-ID probe; `repo-size` recheck 2026-12-11.

## What shipped (S781)

- **#4343** merged: hunt rows (G1346 skip added, `hunt-subjects-wexp-a1-remint-apply` retired after the A1 confirm:
  the inactive-cards file lists none of the nine under old or new ids); run 47843732366 had succeeded, no row owed.
- **#4345** merged and applied WEXP A2 (supabase-migrate 48009079867, receipt `2afcf132`). Live SELECT: 0
  `merge_into` rows left, HORT M10KU kept, Feather River's 2 held.
- **#4346** (`fixes-main`) merged: Sam's ruled white background pinned and cleared in `tests/cpl_theme.test.js`; the
  showcase page rebuilt.
- **#4348** merged: the daily build rebuilds both Innovation Showcase pages before the dashboard copy.
- **#4347** merged: the 59 Dec 7 nosubj picks in `kb/reference/nosubj_subject_rulings.json` (391 rows, awaiting 0).
- **#4350** cleared: `report_lines` prints the headline's feed scope and the colleges that fall back to
  `map_student_credit`.
- **#4351** cleared: the hand-over panel covers the view below 900px or where 360px of view cannot remain.

## Decisions and memory rows

**Sam, this run (relayed by COBIx, Dec 7, 8:34 PM PT):** keep the dash's literal white background; clear the test
without changing the look; rebuild the showcase so `main` goes green (`d-dash-white-background-kept-sam-2026-12-07`,
verified). Written: `m-wexp-a2-applied-s781` (verified by the live SELECT), and as `proposed`
`p-rerun-reuses-old-merge-base-s781` and `p-apply-pointer-test-goes-red-after-dispatch-s781`.

## Read in order

1. `docs/reference/lanes/common-subjects-reference.md`, the A1 and A2 LIVE lines.
2. The *S781* section of `docs/ci_merge_lessons.md`.
3. `docs/reference/lanes/commons.md`, the #4336 line and its NEXT.

## Known and unaddressed

- The nightly Commons click-through check has failed every night since Dec 1; a scheduled monitor, not the gate.
- For Sam's sheet: the 601 `_SUBJ_DISC` rows; the Citrus shell-title convention; the Automotive issuer question.
- Branch `claude/s777-cor-recon` (`c405a256`) has no PR: ask before touching it.

## This checkpoint

Full. Done: 0 (lint, `--apply`), 1 (lane `common-subjects-reference`; hunt row note), 4 (*S781* in
`docs/ci_merge_lessons.md`), 6, 7 (the Pipeline re-mint card names the A1 confirm and A2), 8, 10, 11, 12
(`program-requirements.json`, `subjects.json`). Skipped: 2, 3 (no structure or surface change), 5 (the lessons are
small; the memory rows carry them). Wiki candidates (0c, `/wiki-ingest`): Sam's white-background ruling; WEXP A2 live.

## Patterns that worked

Pin a ruled exception exactly once, then subtract it before the general scan. Use `update-branch` once, with a word on
the PR, when a re-run keeps a stale merge base.

## Safety

A red `main` is a stop. A person's save wins unless a plan names it. No session merges a tracker PR. Data loads take a
receipt and a live SELECT. An apply PR updates any test that pins `.apply`.

## Let go

At sign-off S781 drops the PR subscriptions on #4350 and #4351. No check-in, artifact watch or watcher is left.

Opening line: *Greetings, you are SkyWombat (Session 782), see SkyPipit's handoff — `docs/session_782_handoff.md` — let's keep rolling with our queue.*

## Night run (S782n), 2026-12-08

The 11:12Z firing (3:12 AM PT). One session, no worker agents. It claimed no moniker and no number: S781 wrote this
handoff at 10:34Z and no session has opened as S782, so SkyWombat is still the next session's name.

**The queue lock was stale.** The 09:12Z firing (S781n) held it from 09:13Z and never released it or wrote a night
section; its last push was at 09:40Z and COBIx's last word on its PRs at 10:06Z. This run took the lock over at 11:13Z.
The 09:12Z firing's work, read from its PRs: #4356 (`fixes-main`, merged 09:39Z), #4355 and #4357 (below).

**Mode:** single. Due at the start: 24 programs the free wave `s781n` listed at six colleges (Fullerton 8, Santa Rosa
8, Gavilan 5, Monterey Peninsula 1, Long Beach City 1, West Valley 1), College of the Desert's 23 behind robots.txt,
Shasta's six kept rereads owed their reread step, 7 queue-owned hunt rows at or past their recheck date, and the outline
queue led by Modesto (30 courses left). No two lanes hold 25 programs, so one session.

**`main` is red from 11:18Z: #4360, open, `fixes-main`.** The scheduled Library publish job (48048173946, commit
`0359c34b`) stamped its accessibility line before `</body>` of the two Innovation Showcase pages, and
`scripts/innovation_showcase/build.py --check` compares each page with a fresh build byte for byte, so
`tests/innovation_showcase_pages.test.js` fails on `main` (JS tests 48051348842) and on every PR that merges it. #4360
has the check read past the Library's block and a rebuild carry it over; four new checks. `test` is green at `f23b9461`
and the PR is ready. Every other PR below waits behind it.

**The 09:12Z firing's two PRs, COBIx's blockers fixed.**
- **#4355 merged (11:36Z, `0065bf83`).** COBIx's blocker was that no pull-request step ran
  `tests/elumen_campus_prefix_test.py`; it now runs in shard 3 (`5f04d9fe`). De Anza's campus letter is dropped before
  the code join.
- **#4357, cleared at `48e7b833`, `test` red from `main`.** Added: `hunt-courses-deanza-code-rekey-apply` (owner the
  CPL queue, recheck 2026-12-09), its test in shard 4, and `main` merged in. COBIx: No blockers. Its suite fails only
  check (1) of the showcase test. After #4360 merges: `update-branch` once, with a word on the PR; the merge workflow
  takes it when `test` is green. Then the apply on its own branch (`.apply` names
  `kb/migrations/2026-12-08_s781n_deanza_course_code_rekey.sql`; both gates are met: #4355 merged, #4349's apply
  finished in run 48035243110), a second reader first, then the file's read-back and
  `python3 scripts/next_slo_colleges.py --college de_anza`.

**Shasta's six rereads are live: #4359, open (the receipt).** `step=reread force=48010838482` on
`claude/s782n-rereadload-shasta` (run 48048614369): posted 6, replaced 6, held 0. Before it, a live read showed all six
unchecked and from run 39006384701. Live SELECT at 11:22Z: 6 Shasta rows carry `extracted_run` 48010838482 (13196,
31846, 33929, 35244, 38138, 41811); the table holds 19,381 rows, unchanged. `test` is green at `fe44acd7`.

**The Cerritos showcase is live** (#4349 merged 10:00Z, migrate 48035243110). Live SELECT at 11:21Z:
`cpl-pathways-cerritos-iron-and-steel` is `draft`, seen by `team`; its page answers 200.

**The free wave `s781n` is read; two paid reads, $0.56.**
- **Fullerton, eight new records: #4363, open.** Read 48048832137 (`only=` the eight, $0.49). The wave found a page
  for eight programs the filed capture read as not found, the drone and autonomous systems awards (41372, 42402, 44110,
  46098, 46115, 46119, 46122, 46124). All eight pass, none invents a course, arithmetic equal. Keep-better: 8 new.
  After its merge: `step=load only=` the eight from a branch cut from `main` (add-only, 8 max; Fullerton 321 to 329).
- **Gavilan, one reread kept: #4362, open.** Read 48048836196 (`only=12002`, $0.07). Communication Studies places 17
  of 17 against 15 of 17 filed. After its merge: `step=reread force=48048836196`, one row.
- **Not sent, no gain in the capture:** Santa Rosa's 8, Gavilan 31444 and 33047, Monterey Peninsula 39294, West Valley
  35588 (each a tie with its filed coverage); Gavilan 06111 and 36978 (coverage 0.0, as filed). Long Beach City 02686
  ties at 1.0, and its capture now gives the catalog's root as its page where the filed one gives
  `/degrees-certificates/fashion-design/`: not sent, a hunt row below.

**Not started:** the outline read (no host was read tonight), the title-and-award lookup, the 23 listed rereads on
`hunt-programs-unlanded-census-wave`, and steps 6 to 10.

**The lint** names `map-custom-reports` as a lane this handoff leaves out: it waits on its NEXT (1), the counts read two
nights after its merge; this run did not touch it.

### Hunt rows

`kb/reference/area_hunt_seeds.json` is in #4357, so a second PR on it would conflict. The firing that sees #4357
merged files these there.

| Source | What | Reason | Examples | Found | Owner | Recheck |
|---|---|---|---|---|---|---|
| #4360 | `main` is red | the fix waits on COBIx, then the merge workflow | `python3 scripts/innovation_showcase/build.py --check` on `main`; JS tests 48051348842 | 2026-12-08 | The CPL queue | next firing |
| #4357 | De Anza's code re-key is cleared and unmerged | `test` is red from `main`; after #4360, `update-branch` once | suite (1), `innovation_showcase_pages.test.js` check (1) | 2026-12-08 | The CPL queue | next firing |
| #4363 | Fullerton's eight new records are not live | waits on #4360, COBIx, then `step=load only=` the eight | 41372 Autonomous Systems Technician; 46098 Drone and Autonomous Systems B.S. | 2026-12-08 | The CPL queue | next firing |
| #4362 | Gavilan 12002's reread is not live | waits on #4360, COBIx, then `step=reread force=48048836196` | 12002 Communication Studies, 17 of 17 | 2026-12-08 | The CPL queue | next firing |
| #4359 | Shasta's reread receipt is not on `main` | waits on #4360 and COBIx; the rows are live | `kb/receipts/program_requirement_records_college_reread_shasta_48048614369.json` | 2026-12-08 | The CPL queue | next firing |
| The 09:12Z firing of 2026-12-08 | It ended with the lock held and no night section | not known: no log of the run is in the repository | lock `S781n 2026-12-08T09:12Z` held 09:13Z to 11:13Z; the 10:12Z firing left no trace | 2026-12-08 | Sky | 2026-12-10 |
| Long Beach City 02686 Fashion Design | The capture binds the catalog's root as its page | not read; the filed page is `/degrees-certificates/fashion-design/` | wave `s781n`, `would_extract`: `url` `https://lbcc-public.courseleaf.com/`, coverage 1.0 both | 2026-12-08 | Sky (Programs) | 2026-12-12 |
| `scripts/library_check.py` and page builders | The Library's stamp can break another build's byte check | #4360 covers the two showcase pages only | `library/cpl-innovation-showcase/index.html`, `library/my-cpl-story/index.html` | 2026-12-08 | Sky | 2026-12-10 |
| `library/cpl-innovation-showcase/cerritos-iron-steel/` | The page has no public header and uses its own colors | carried from the 07:12Z firing | the 2026-10-21 public-header rule | 2026-12-08 | Sky | 2026-12-10 |
| `cobix-merge.yml` | A scheduled JS tests run that turns `main` green starts no sweep | carried from the 07:12Z firing | six cleared PRs waited 05:52Z to 07:14Z | 2026-12-08 | Sky | 2026-12-10 |
| #4293 | The draft night handoff 777 PR is still open | handoffs 780 to 782 say it stays untouched | `kb/cer_procedures.json`, `kb/college_reads/desert_outline_index_not_in_read.json` | 2026-12-07 | Sam | 2026-12-09 |

**Checkpoint:** light. Done: the lint (`kb/docs_audit/2026-12-08.md`), this section, the vault note, memory rows as
`proposed` (`m-collection-s782n-1`, `p-library-stamp-breaks-byte-check-s782n`; undo: delete the two slugs). No lane
file changed: the Shasta rows are a reread of live rows, and nothing else this run built is live.

**Let go:** this run holds no PR subscription, no check-in and no artifact watch. It released the queue lock
(`S782n 2026-12-08T11:12Z`).

Mode: single (24 wave programs at six colleges, 6 rereads owed a step, 7 queue hunt rows due, Modesto's 30 outline courses). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0.56; 11:12-12:20 UTC. Collected: 0/6 rows (6 Shasta rereads replaced; 8 Fullerton records and 1 Gavilan reread wait in #4363 and #4362); outline rows 0. Substantive PRs merged: 1 (#4355, by the merge workflow). Waiting on COBIx: #4360 @ f23b9461, #4359 @ fe44acd7, #4363 and #4362 once `test` is green. Hunt rows added: 8.

### The 12:12Z firing (4:12 AM PT)

One session, no worker agents, still S782n: no session has opened as S782, so no moniker and no number. The queue
lock was free at 12:13Z (the 11:12Z firing released it at 12:06Z) and this firing took it as
`S782n 2026-12-08T12:13Z`. That firing's PRs were updated inside the last half hour; this one went ahead because the
released lock shows the run that updated them had ended.

**Mode:** single. Due at the start: 15 listed rereads at three colleges on `hunt-programs-unlanded-census-wave`
(Cuyamaca 4, Los Angeles Mission 3, Los Angeles Trade-Technical 8), no found page to read, the title-and-award lookup
not counted, and the outline queue's next read. No two lanes hold 25 programs, so one session.

**`main` is still red and nothing merged.** COBIx has not reviewed since 11:20Z; #4360 (`fixes-main`, ready, green at
`f23b9461`) and #4359 (ready, green at `fe44acd7`) wait on that review, as the 12:05Z word on issue #3358 says. #4357
is cleared at `48e7b833` and red from `main`; #4363 and #4362 are drafts and red from `main`. The dashboard ran today
(47969289165), so no dispatch. #4293 was left untouched (owner Sam, recheck 2026-12-09).

**Three rereads by the Dec 2 capture's route, $1.48, none live yet.** Each: the capture's preview copied from its
`claude/s763n-wave-<college>` branch, `step=read` with `sources_from=` the capture run and `only=` the listed keys
(every listed key's coverage is no lower than filed), a live read at 12:18Z or 12:22Z (no checked row at any of the
three; each key from the run its filed record names), then keep-better. Every tie was read by hand: no filed record
it replaces holds a pin, a named gap, a renumber or a plan's work.
- **Cuyamaca, #4366 (draft).** Read 48057993131, $0.22. Kept 1: 32363 Physics (6 of 6, none invented, against four
  invented codes filed). Restored 10418; the guard kept 05061 and 18633. After its merge: `step=reread
  force=48057993131`, one row.
- **Los Angeles Mission, #4367 (draft).** Read 48058916026, $0.40. Kept 2, both ties: 08372 Chicano Studies and 44849
  Cal-GETC (still places none). The guard kept 43091. After its merge: `step=reread force=48058916026`, two rows.
- **Los Angeles Trade-Technical, #4368 (draft).** Read 48058926652, $0.86. Kept 5: 31280 (17 of 25 against 16), and
  ties 02892, 21839, 31090, 41150. Restored 31089 and 36231; the guard kept 32948. After its merge: `step=reread
  force=48058926652`, five rows.

With these read, `hunt-programs-unlanded-census-wave` holds only Santa Rosa's 8 from the Dec 2 capture, which the
11:12Z firing read as ties in wave `s781n` and did not send.

**The outline read: City College of San Francisco, #4365 (draft).** `next_slo_colleges.py --next --skip de_anza`
names it (SLOs on 1,315 of 1,563 Active-program courses, 248 left, live count 10:00Z); De Anza is passed over until
#4357's re-key is applied. Read 48058005429, four slices, was on slice 1 at 12:30Z. Its last read (45128775065,
2026-11-23) read 1,420 pages, all HTTP 200, and loaded 3 rows. The trigger's `run=` line says 12:40Z; the push was
at 12:17Z. No preparation run was started.

**Not started:** the title-and-award lookup, and steps 6 to 10.

#### Hunt rows (this firing)

Still not in `kb/reference/area_hunt_seeds.json`, for the reason above: the file is in #4357.

| Source | What | Reason | Examples | Found | Owner | Recheck |
|---|---|---|---|---|---|---|
| #4366, #4367, #4368 | Eight kept rereads are not live | each waits on #4360, COBIx, then its `step=reread force=` | Cuyamaca 32363 Physics; Los Angeles Mission 08372; Los Angeles Trade-Technical 31280 | 2026-12-08 | The CPL queue | next firing |
| #4365 | San Francisco's outline read is in flight | run 48058005429, four slices of about 40 minutes | after every slice files complete: the standing test, then `.load` with `host=ccsf` | 2026-12-08 | The CPL queue | next firing |
| Cuyamaca 10418 Infants and Toddlers, A.S. | The capture gives it another program's page | the page is headed *Administration Certificate of Specialization*; the filed record places 0 of 16 | capture 46824500423, `.../child-development/administration-certificate-specialization/`; 05061 Preschool Children sits on `.../early-childhood-intervention-certificate-specialization/` the same way | 2026-12-08 | Sky (Programs) | 2026-12-12 |
| Los Angeles Trade-Technical 36231 IGETC | The capture gives it a general page | the page read is headed *TYPES OF GENERAL EDUCATION*; the filed record places 0 of 98 | capture 46824481940; Los Angeles Mission 44849 Cal-GETC places 0 of 146 | 2026-12-08 | Sky (Programs) | 2026-12-12 |
| `kb/_program_reread_keep_better.py` | It prints a `step=load` dispatch where the run found no new program | not known; not run | Cuyamaca run 48057993131 and Los Angeles Trade-Technical run 48058926652, each "new 0" | 2026-12-08 | Sky | 2026-12-10 |

**Checkpoint:** light. Done: the lint, this section, the vault note, one memory row as `proposed`
(`m-collection-s782n-2`; undo: delete the slug). No lane file changed: no row this firing built is live.

**Let go:** this firing holds no PR subscription, no check-in and no artifact watch. It released the queue lock
(`S782n 2026-12-08T12:13Z`).

Mode: single (15 listed rereads at three colleges; one outline read). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $1.48; 12:13-12:40 UTC. Collected: 0/0 rows (8 kept rereads wait in #4366, #4367 and #4368); outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #4360 @ f23b9461, #4359 @ fe44acd7; #4363, #4362, #4366, #4367 and #4368 once `test` is green. Hunt rows added: 5.

### The 13:12Z firing (5:12 AM PT)

One session, no worker agents, still S782n: no session has opened as S782. The queue lock was free at 13:13Z and this
firing took it as `S782n 2026-12-08T13:13Z`. It ran to 14:45Z, so the 14:12Z firing met a held lock.

**Mode:** single. Due at the start: 578 title-and-award lookup candidates at 51 colleges by `main`'s filed captures
(`python3 kb/_ncl_lookup_per_college.py`; most were already looked up on branches, and two colleges never were), the
census's next wave of 32 programs at 8 colleges (23 behind robots.txt, the rest read as ties at 11:12Z), 9 kept
records waiting on their merge, and no outline host (San Francisco's read was in flight). One lane holds 25 programs,
so one session.

**`main` went green at 12:35Z (#4360) and red again at 13:50Z: #4382, open, `fixes-main`.** #4367 and #4368 filed the
Dec 2 captures of two Los Angeles colleges, and `kb/reference/item1_hunt_rows_2026-12-02.json` prints the capture's
date in two rows, so `lints (5)` fails on `main`. The fast test set those PRs ran does not run that check. #4382 is the
builder's output (`python3 kb/_item1_round.py`, two rows). The merge workflow holds every cleared PR until it merges.

**Merged this firing, by the merge workflow:** #4357 (De Anza's re-key file), #4366, #4367, #4368, #4362.

**COBIx blocked three PRs on one fault, and each is fixed.** Keep-better kept rereads over filed records that tests pin.
- #4367: 44849 Cal-GETC keeps its filed record (`819ecc91`); one reread kept, 08372.
- #4368: 31280, 31090 and 41150 keep their filed records (`2e6450d9`); two rereads kept, 02892 and 21839.
- #4363 (Fullerton's eight): the S748c capture pin for 18749 and 36863 moves to run 48048832137, their `sources.json`
  entries unchanged, and three status files rebuilt (`f9bbaab5`). Cleared; its `lints (5)` is red from `main` and it
  takes `update-branch` once after #4382 merges.
- #4362: Gavilan's program ladder rebuilt (`38b21d3b`).
The fix owed is in keep-better itself: `hunt-programs-keep-better-replaces-pinned-record`.

**Five rereads are live, by four `step=reread` runs.** Each ran on a branch cut from `main` after its PR merged, after a
live read showed the row unchecked and from an earlier run. `program_requirement_records` holds 19,381 rows, unchanged.
| College | Rows | Reread run | Live SELECT | Receipt PR |
|---|---|---|---|---|
| Cuyamaca | 32363 | 48069812081 | 14:00Z, run 48057993131 | #4373, cleared |
| Los Angeles Mission | 08372 | 48076678109 | 14:08Z, run 48058916026 | #4374, cleared |
| Los Angeles Trade-Technical | 02892, 21839 | 48076682809 | 14:13Z, run 48058926652 | #4378, cleared |
| Gavilan | 12002 | 48077793609 | 14:13Z, run 48048836196 | #4379, cleared |

**De Anza's apply: #4372, cleared at `6603020e`, `test` green, held by the red `main`.** `kb/migrations/.apply` names
`2026-12-08_s781n_deanza_course_code_rekey.sql` and nothing else changes. Live pre-read at 13:17Z: 3,571 De Anza rows,
all from read 46312672023; 2,559 at confidence 30 with `no_code_match`; none moved. A second reader ran the wrapped SQL
on a local Postgres 16: forward 1,705 with a 1,705-row backup, a second forward refused, rollback restored all; no
collision in the 853 pairs; verdict APPLY, two minors (`hunt-courses-deanza-rekey-rollback-where`). **After it
merges:** confirm the `supabase-migrate` run, run the read-back in the file's last lines (expect 1,705 and 0), then
`python3 scripts/next_slo_colleges.py --college de_anza`, and close `hunt-courses-deanza-code-rekey-apply`.

**The title-and-award lookup, two free captures at the colleges never looked up.**
- **Mt. San Jacinto** (capture 48069076381, `claude/s782n-lookup-mtsanjacinto`): self-test 98 of 104, none false; 22
  programs searched, none matched. The capture, the first since October, lists 31 filed programs whose page now covers
  more of the state's list. Their paid read is done: 48077888187 on `claude/s782n-reread-mtsanjacinto`, $3.53. Live at
  14:08Z: all 31 unchecked, none of the college's 116 rows checked. **Next:** keep-better, the pin tests, a PR, then
  `step=reread force=48077888187`.
- **San Diego Mesa** (capture 48069080642, `claude/s782n-lookup-sdmesa`): self-test 154 of 160, none false; 18
  searched, 8 found. **Next:** read the preview's found pages, then a paid read with `only=` and a `step=load`.

**The outline read finished: San Francisco, #4365.** Run 48058005429, four parts filed on
`claude/slo-city_of_san_francisco`. **Next:** the standing test, then `.load` with `host=ccsf`. No preparation run.

**The Library's two requested rows** are Ally Barker's one piece: Draft 2 waits on her *Publish it* and the duplicate
is hers to retire (the library lane). Nothing to do.

#### Hunt rows (this firing)

All of the night's rows are now in `kb/reference/area_hunt_seeds.json` by #4377 (cleared at `3b4a3860`): twelve rows,
190 to 202. The tables above in this section stay as written; #4377 is the record. Added by this firing:
`hunt-programs-keep-better-replaces-pinned-record`, `hunt-courses-deanza-rekey-rollback-where`,
`hunt-programs-s782n-unlanded` (Mt. San Jacinto's 31, San Diego Mesa's 18, the receipts, Fullerton's eight; owner the
CPL queue, recheck 2026-12-09).

| Source | What | Reason | Examples | Found | Owner | Recheck |
|---|---|---|---|---|---|---|
| #4382 | `main` is red | the fix waits on COBIx, then the merge workflow | `python3 tests/item1_round_test.py` on `main` | 2026-12-08 | The CPL queue | next firing |
| #4372, #4373, #4374, #4377, #4378, #4379, #4363 | Seven cleared PRs are unmerged | the merge workflow holds them while `main` is red | #4372 is the De Anza apply | 2026-12-08 | The CPL queue | next firing |
| The fast test set | It lets a records PR merge that turns `main` red | #4367 and #4368 ran `fast`, which skips `lints (5)`'s item 1 check | `kb/reference/item1_hunt_rows_2026-12-02.json` | 2026-12-08 | Sky | 2026-12-10 |
| #4365 | San Francisco's outline read is filed and not loaded | this firing reached the lock's 90 minutes | run 48058005429, parts 1 to 4 | 2026-12-08 | The CPL queue | next firing |

**Checkpoint:** light. Done: the lint, this section, the vault note, one memory row as `proposed`
(`m-collection-s782n-3`; undo: delete the slug). No lane file changed.

**Let go:** this firing holds no PR subscription, no check-in and no artifact watch. It released the queue lock
(`S782n 2026-12-08T13:13Z`).

Mode: single (578 lookup candidates at 51 colleges by filed captures, 32 wave programs, 9 kept records waiting). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $3.53; 13:13-14:45 UTC. Collected: 0/5 rows (5 rereads replaced; Fullerton's 8 and Mt. San Jacinto's 31 wait); outline rows 0. Substantive PRs merged: 5 (#4357, #4362, #4366, #4367, #4368). Waiting on COBIx: #4382 @ fc55ac09. Hunt rows added: 7.
