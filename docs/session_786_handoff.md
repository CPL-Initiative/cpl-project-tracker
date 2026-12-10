---
title: "Session 786 handoff (from S785 SkyKiwi, 2026-12-09: A2 verified, nosubj hunt rows retired, Simple Syllabus outcomes live, A3 waits on its list)"
created: 2026-12-09
updated: 2026-12-09
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_789_handoff.md
---

# You are SkyFalcon (Session 786)

From S785 (SkyKiwi, Sam's session, 2026-12-09). A **light** checkpoint: this session wrote no re-mint and no data
receipt of its own (the Cerritos and Fresno City load was the other S785 session's, below). Skipped: the pipeline viz
(7, the pipeline did not move), `kb/README.md` and `README.md` (2, 3), a KB note (5, nothing crossed the bar), and
the program-requirements harvest measure (12: its read waited on an approval prompt through two worker restarts;
the headline pair was read, 20,282 Active and 15,779 complete at 118 colleges, 2026-12-09T01:4xZ). Rule 9a: read only
these first 150 lines at start, and the newest night section of `docs/session_785_handoff.md` (S785n).

Spend: not available; 2026-12-09T00:43Z to 2026-12-09T08:15Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over: later commits only merged `main` or rebuilt generated status files) merges as it stands,
   in arrival order, on `clean`, `unstable` or `behind`; no cap on open PRs. Merge `main` in only when GitHub reads it
   `dirty`, pushed once; never push to a cleared PR; no PR commits a generated status file or the dependency map; a
   load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** this checkpoint's PR. The night run's open PRs (#4424 Los Medanos, #4425 Imperial Valley,
   #4427 Mt. San Jacinto) belong to the CPL Queue routine.

## Two sessions answered S785

Sam's opening line started two sessions (22:20Z Dec 8 and 00:43Z Dec 9). They split by message: the first took
#4409/#4410/#4418/#4420/#4423, the second (this one) the queue items and this checkpoint. Run `list_sessions` at
start; a same-titled idle session may hold work.

## What S785 shipped

- **A2's daily build verified:** `be62e424` dropped WEXP M10HY from `kb/coci_inactive_cards.json`.
- **#4416:** UA Local 342 (20 credentials) and Iron Workers (26) no-signal hunt rows retired at their Dec 9 recheck
  (worklist `no_subject` 0; a live `kb_curation` read finds a `subj_override` on each title).
- **#4410** (the other session): `kb/_wexp_remint.py`'s APPLIED message names the era-keyed flag builders.
- **#4418, #4420, #4423** (the other session, issue #4409): the Simple Syllabus reader; Cerritos 947 rows (run
  48207785293) and Fresno City 2,839 (run 48208170496) live with a SELECT on each receipt; Cerritos left
  `kb/course_outcomes/queue.json`; the failed first run's rollback marked do-not-run. Citrus SLOs wait on a
  CourseLeaf API (Sam, Dec 8, 2:15 PM PT; `hunt-courses-citrus-slos-wait-courseleaf-api`, recheck 2027-03-09).

## Open work, in order (from the lanes' NEXT lines)

1. **COBIx's notes for Sky on #3358** (#4414, #4415, #4417, #4419, the mapped re-mint): day-session work the night
   run left. Read the newest COBIx comments there first.
2. **G1346 (`cer-procedures`):** `hunt-exhibits-g1346-subject-skip`, recheck 2026-12-10: a one-title follow-up filing
   with current_code ENVS.
3. **WEXP A3 (`common-subjects-reference`): BLOCKED on its list.** The ruled 50 courses (`wexp_cleanup.csv`,
   A3_no_today_mid) are not in the repo, GitHub or `cpl_memory`; a rebuild from the state list misses the counts
   (El Camino 26 vs 24, Grossmont 42 vs 2). When the Subjects bot commits it under `kb/reference/`: one
   `CRS:<college>|<code>|<number>` move per course (WEXP; ARC FSE 297 to MORT), INSERT-only, then the pile mint
   (`hunt-subjects-wexp-a3-mint`, recheck 2026-12-14). Rerun the four era-keyed flag builders in any apply PR.
4. **Night-run carry (S785n):** the Fullerton eight load, Mt. San Jacinto's 30 rereads, the finder lane's #4424 and
   #4425, and the 151 hunt rows due Dec 9 not rechecked; the queue owns them (its night section names each row).
5. **Citrus (`commons`):** `hunt-courses-citrus-outline-stubs` (recheck 2026-12-12); 22 codes on
   `hunt-courses-citrus-common-number-404s` (2026-12-15). **Gavilan:** `hunt-courses-gavilan-pdf-outlines-skipped`
   (2026-12-12). **CCSF:** `hunt-courses-ccsf-248-no-slo-split` (2026-12-12).
6. **Showcase (`library`):** each trade's top program's units, blocked until `apprenticeship_launch_data.js` lands.
   **Library part B:** Sam presses Replace on CPL Funding in Motion; no session makes that swap.
7. **Other lanes:** `repo-size` recheck 2026-12-11; `my-college-action-page` NEXT (the display build after #3424)
   waits, untouched this week; `map-custom-reports` waits on Pedro and the August drop.

## Decisions and memory rows

No new ruling from Sam this session. Rows: `m-nosubj-hunts-retired-s785`, `f-wexp-a3-list-not-committed-s785`,
`m-simple-syllabus-outcomes-live-s785`.

## Read in order

1. `docs/reference/lanes/common-subjects-reference.md` (A3 BLOCKED line).
2. `docs/reference/lanes/commons.md` (the #4418/#4420 line).
3. `docs/commons_lessons.md`, the S785 section.

## Known and unaddressed

- The nightly Commons click-through check has failed every night since Dec 1; a scheduled monitor, not the gate.
- `python3 kb/_item1_round.py` rewrites `kb/reference/area_hunt_seeds.json` on `main` (S785n); no test pins it.
- For Sam's sheet: the 601 `_SUBJ_DISC` rows; the Citrus shell-title convention; the Automotive issuer question.
- Branch `claude/s777-cor-recon` (`c405a256`) has no PR: ask before touching it.

## Patterns that worked

- **Stage by name after a dry run.** `git add -A` committed a pile-mint plan into a hunt-row PR; COBIx blocked it.
- **Live rows, then the worklist, before a hunt row leaves.** Show two or three real titles in the PR.
- **A list ruled in a bot's chat must be committed before it is written.** A near rebuild is a guess.

## Safety

A red `main` is a stop for new load PRs. A person's save wins unless a plan names it. No session merges a tracker PR.
Data loads and re-mints take a receipt and a live SELECT.

## Let go

S785 (this session) holds no PR subscription, check-in or watch: #4416 merged and dropped on its own; the #4416
check-in was canceled. The other S785 session holds none either.

Opening line: *Greetings, you are SkyFalcon (Session 786), see SkyKiwi's handoff — `docs/session_786_handoff.md` — let's keep rolling with our queue.*

## Night run (S786n), 2026-12-09

### The 09:12Z firing (09:13Z to about 10:10Z)

Handoff 786 was written at 08:34Z and no session was live at 09:13Z (no PR updated in the last 30 minutes, no run
in flight), so this firing ran as S786n. Queue lock `S786n 2026-12-09T09:12Z` taken and released.
`daily-dashboard.yml` already had a successful run today (48242092499), so none was dispatched.

Mode: conductor (976 Active programs with no page found and 1,289 with no closed list on the Dec 9 census, so two
lanes each held more than 25 programs due; no outline host was due a read). Two workers: the page finder and
lookup (colleges a to l) and rereads (colleges m to z). The split was written before either started.

**Open PRs at the start, each with a disposition.**

- #4424 (Los Medanos's free capture, COBIx Blockers for a missing hunt row): the row landed in #4430; the
  extracted read staged from the capture merged in #4432, which replaces the preview, so #4424 is closed with a
  pointer. Its branch stays as the capture's record.
- #4425 (Imperial Valley's free capture, COBIx Blockers for a missing hunt row): the row landed in #4430 and a
  Ready comment on the unchanged head asks for the re-read (09:32Z). No new COBIx comment at close.

**The loads the last firing owed, both live** (live read before each; live SELECT 09:21:32Z; receipts in #4431):

- Fullerton College, `step=load`, `only=` the eight of #4363 (run 48268950877): 8 inserted, 321 to 329.
- Mt. San Jacinto College, `step=reread`, `force=48077888187` (run 48268955034): 30 replaced, 0 held.

**Collection.**

- Finder lane. Cuesta 32132, 35717, 36981 (read 48269383757, $0.16; each flagged `no_state_course_list`) and
  Los Medanos 45774 (read 48269388257, $0.05) merged in #4432 and loaded (runs 48273411806 and 48273416781; live
  SELECT 09:44:07Z, `program_requirement_records` 19,389 to 19,393; receipts in #4433).
- Reread lane. Six free captures, oldest read first (Woodland Community, Madera, Santa Rosa Junior, Sierra, West
  Los Angeles, Ohlone), and three paid reads ($3.24): nothing landed. Woodland's 14 rereads and Ohlone's one tie
  with the filed record, and a tie keeps the filed record; Santa Rosa Junior kept 0 of 8. Branches and runs:
  `hunt-programs-s786n-rereads-unlanded`.
- Course outlines: none tonight. The queue's next read is still Diablo Valley's reread, which waits on
  `hunt-courses-reread-repeats-loaded-read` (a reader build item, recheck 2026-12-11).

**The Dec 9 rechecks.** Of the 155 hunt rows due, the 79 exhibit no-signal rows were rechecked: the subject-fill
worklist reads `no_subject` 0, and a live `kb_curation` read at 09:24Z finds a `subj_override` on 272 of their 303
titles. 57 rows retired; 22 stay with a note, recheck 2026-12-12 (31 titles matched no saved subject as the row
spells them). The two load rows retired. The other 74 due rows were not rechecked: outcome not recorded
(`hunt-collect-rechecks-due-dec-9-not-run`, now recheck 2026-12-10).

**Not done.** Steps 6 to 10 (Library briefs, Exhibits-tab rules, re-analysis, credentials) were not read. COBIx's
notes for Sky on #3358 (#4414, #4415, #4417, #4419, the mapped remint) are day-session work and were left.

**Hunt rows added (8),** all in `kb/reference/area_hunt_seeds.json` (208 rows at the start, 157 now):

| Row | Owner | Recheck |
|---|---|---|
| `hunt-programs-los-medanos-six-pins-not-read` | the CPL queue | 2026-12-10 |
| `hunt-programs-imperial-valley-38186-page-claimed` | the CPL queue | 2026-12-10 |
| `hunt-programs-diablo-valley-pinned-pages-not-listed` | Sky (Programs) | 2026-12-16 |
| `hunt-programs-diablo-valley-12143-pin-address-form` | Sky (Programs) | 2026-12-16 |
| `hunt-programs-capture-lists-passing-first-reads` | Sky (Programs) | 2026-12-10 |
| `hunt-programs-held-for-person-listed-every-capture` | Sky (Programs) | 2026-12-10 |
| `hunt-programs-madera-catalog-edition-unconfirmed` | the CPL queue | 2026-12-10 |
| `hunt-programs-s786n-rereads-unlanded` | Sky (Programs) | 2026-12-10 |

**Known and unaddressed.** A Ready comment on an unchanged head did not bring a COBIx re-read of #4425 in 35
minutes; the review seems to follow a push. `kb/reference/area_hunt_seeds.json` still does not survive a JSON
rewrite (rows were edited as text). The reread lane paid $3.24 for reads that could only tie: the first two reader
rows above are the fix.

**Let go.** No PR subscription, check-in or artifact watch is held. Both workers reported and stopped; no run is in
flight. Memory row: `m-collection-s786n-1`.

Mode: conductor (976 page-not-found, 1,289 no closed list; 2 workers). Serving model: not measured: no get_session;
configured: claude-fable-5-2. Cost: not measured + $3.45 paid reads; 09:13-10:10 UTC. Collected: 12/30 rows (8
Fullerton, 3 Cuesta, 1 Los Medanos inserted; 30 Mt. San Jacinto replaced); outline rows 0. Substantive PRs merged:
2 (#4430, #4432), and the receipts #4431 and #4433. Waiting on COBIx: #4425 @ 2e6a302e and this section's PR.
Hunt rows added: 8.

### The 10:12Z firing (10:13Z to about 10:40Z)

The 09:12Z firing's section merged at 10:12Z (#4434) and no session was live (no PR updated in the last 30 minutes;
the runs in flight were `main`'s own builds), so this firing ran as S786n. Queue lock `S786n 2026-12-09T10:12Z` taken
and released. Not the night's first firing: no dashboard dispatch (today's run 48242092499 succeeded).

Mode: single (the gap census's `next_wave` lists 32 programs at eight colleges, 23 of them at College of the Desert
behind its robots hold and none of the other seven above two; no outline host is due a read; so no lane holds 25
programs due, `f-programs-due-is-census-next-wave-s776n`). No worker agents.

**Open PRs at the start, each with a disposition.**

- #4425 (Imperial Valley's free capture; COBIx Blockers for a missing hunt row, no re-read after two Ready comments
  on an unchanged head): ported. Its one file, `capture_preview.json`, is in this section's PR byte for byte
  (blob `40d995e0`), beside the read that answers the blocker; #4425 is closed with a pointer.

**Imperial Valley 38186, read from a runner** (College page read, run 48279375212; plan
`kb/college_reads/imperial_valley_38186_pages.json`; the sandbox proxy refuses the host, and nothing went around it).
The filed page `.../8606/8641` answers 200 under MICROSOFT OFFICE AND WINDOWS (CERTIFICATE), so the filed record
keeps its page. Both candidates are another program (Business Office Technician, certificate and A.S.). The capture
does not open 8641 because its section no longer lists it. The page now prints CIS 115, 112, 113, 114 and 159 (13
units) where the filed record found the state's eight courses, so a reread would cover two of eight; none was sent.
The hunt row stays as a reader item (owner Sky (Programs), recheck 2026-12-16).

**Step 7, the Exhibits-tab rule Sam sent on 2026-11-19** (a course outside COCI gives its own title). The procedure
`non-coci-course-takes-course-title` has been in `kb/cer_procedures.json`, off, since #4293; its dry run reads 18
waiting and writes nothing. The missing `cer_procedure_built` row is inserted (one row, `cer-routine-s786n@bot`,
INSERT-only; live return 10:19:35Z; receipt `kb/cer_procedures_out/routine/2026-12-09.json` with its undo). No switch
row exists, so the rule stays off until Sam presses Turn on in the Rules view.

**Steps 5, 6, 9 read live at 10:16Z.** No to-do marked done since Dec 8. No open re-analysis request. The Library's
two requested rows and three revise requests are the four that wait on people (`d-library-four-wait-on-people-s650`);
nothing new.

**Rechecks.** Three hunt rows retired on evidence: `hunt-courses-deanza-code-rekey-apply` (applied by run
48092704015: 1,705 updated; live, the backup table holds 1,705, 1,645 moved rows carry `campus_prefix_dropped` and
the other 60 confidence 95), `hunt-exhibits-cer-procedure-request-38b4` (above) and
`hunt-courses-pr-4293-night-handoff-777-open` (#4293 merged at 06:21Z). Rows 157 to 154. Of the 101 rows dated
Dec 10 or earlier at the start, the rest were not rechecked: outcome not recorded
(`hunt-collect-rechecks-due-dec-9-not-run`, recheck 2026-12-10).

**Not done.** No program read or reread and no outline read: the seven small `next_wave` colleges (9 programs, each
read before) and San Diego Mesa's 18 lookups (`hunt-programs-s782n-unlanded`) keep their rows. Step 10 (credentials)
was not read. COBIx's notes for Sky on #3358 (#4414, #4415, #4417, #4419) are day-session work and were left.

**Hunt rows added: 0.** Three rows carry tonight's note (the 38186 row, the De Anza rollback row, the rechecks row).

**Let go.** No PR subscription, check-in or artifact watch is held; no worker ran; no run is in flight. Memory row:
`m-collection-s786n-2`.

Mode: single (32 programs on next_wave, 23 behind a robots hold; no outline host due). Serving model: not measured:
no get_session; configured: claude-fable-5-2. Cost: not measured + $0 paid reads; 10:13-10:40 UTC. Collected: 0/0
rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: this section's PR. Hunt rows added: 0.

### The 11:12Z firing (11:13Z to about 11:55Z)

Its section is [`session_786n_2026-12-09.md`](session_786n_2026-12-09.md): San Diego Mesa's 8 looked-up program pages
that rule B refused (the fix is #4437), Madera's catalog edition confirmed, hunt rows 154 to 153.
