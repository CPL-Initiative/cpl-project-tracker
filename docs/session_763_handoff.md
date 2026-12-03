---
title: "Session 763 handoff (from S762 SkyShearwater, 2026-12-02: PR 18 and PR S live, the ruled marker and the cards' format)"
created: 2026-12-02
updated: 2026-12-02
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_767_handoff.md
---

# You are SkyNoddy (Session 763)

From S762 (SkyShearwater), Sam's plain session of 2026-12-01 to 02. **A full checkpoint** (one data load live, one
memory-row update): two lanes (`commons`, `common-subjects-reference`), lessons 1 to 10 in `docs/commons_lessons.md`
*S762*, INDEX, the memory receipt `kb/receipts/cpl_memory_s762_rows_2026-12-02.sql`, the vault note, the status
file. Skipped: 2 and 3 (no KB-structure or user-facing nav change), 7 (the M-ID pipeline did not move), 5 (no
learning crossed the KB-note bar). No `## Conductor settings` block (conductor mode is retired).

Spend: not available; 2026-12-01T23:50Z to 2026-12-02T02:10Z.

## Open with the standing block

1. **No COBIx watcher** (`d-cobix-watcher-stopped-on-sam-word-s714`). Read a PR's whole thread before you merge it:
   the merge-read guard stamps only a literal-path `gh api repos/O/R/issues/N/comments --paginate` read, in an earlier
   Bash call within 3 minutes of the merge.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** green `test` plus the newest `cobi-cto` `<!-- cobix -->` comment's `Verdict: No blockers on <head>`
   (it carries over only a pure merge of `main`). **A PR touching `kb/migrations/` or `.apply` is merged by hand.** At
   most 3 open PRs, the oldest first; no dependency-map rebuild inside a PR; a red `main` is a stop. Only funding
   figures published to colleges wait for Sam. Mark a draft ready (`.../pulls/N/ccr/ready_for_review`) before the merge.
2a. **Sam's work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`;
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order:** no PR is open. Next is the plan's order, below.

## Sam's rulings this run (memory rows in the receipt)

- **2026-12-02, the marker wording:** "Sam ruled Dec 1" for every reader; no "You ruled" (it needs a sign-in address
  in shipped JS). Sam took COBIx's recommendation.
- **2026-12-02, the Los Rios bundle (PR 4):** never in session scratch. When PR 4 starts, commit `read_losrios.py` and
  the four college files (American River, Cosumnes River, Folsom Lake, Sacramento City) to its branch; if too big,
  name `C:\Users\samuel.lee\Downloads\20261201-losrios-slo-read-bundle.tgz` in the handoff so Sam hands it back. The
  master copy stays on COBIx's computer at `/workspace/cobix/notes/20261201-losrios-slo-read-bundle.tgz`.
  `american_river.jsonl` is 6.3 MB, over the size guard's 5 MB per file: commit each file gzipped (about 2.5 MB in all).
- **2026-12-02:** go on S762's four steps (the `load_overflow` receipt, PR C1's live proof, #4057 to `148 max`, PR C2) without waiting for Sam between them; all four are done.

## What shipped

#4061 (PR 18, `ca05178b`; `public.load_overflow` live, run 46780242983, 0 rows, anon closed), #4063 (PR C1, the ruled
marker, `98e760a6`; live proof on the PR), #4057 (PR S, `cf9c5fea`, `148 max`; run 46786135819 loaded 148, skipped
none; `SUBJ:skyline|ESTI|%` reads 1), #4064 (PR C2, the cards' format, `87517d56`), #4065 (the filer reads
`load.loaded`, `ba204447`), #4062 (the S761 checkpoint, pointers fixed, `44d3138c`). One guarded UPDATE to
`cpl_memory` (`m-s761-hidden-blockers-sweep`; receipt `kb/receipts/cpl_memory_s762_milestone_update_2026-12-02.sql`).

## Read in order

1. `CPLBrain/04-projects/cpl-initiative/resources/20261201_cobix_consolidated_agreed_changes.md` (the vault)
   (COBIx's single checklist; where a note differs, it is right). 2. `docs/reference/lanes/commons.md`, *LIVE (#4063 …
   S762)* and *OPEN (S761)*. 3. `docs/commons_lessons.md`, *S762*. 4. `docs/reference/lanes/common-subjects-reference.md`,
   *LIVE (#4057 …)*.

## Open work, in order (the plan and the lanes' NEXT lines)

1. **COBIx's plan:** PR 14 and PR 20 (not started); PR 19 (apply-on-merge; PR 18 has landed); PR 2; PR 3; PR 4 and
   PR 10 (PR 4 carries the Los Rios bundle, above); PR 5; PR 6 then 12; PR 8 then R and 13; PR 9, 17, A; PR 7, 11, 15,
   16. Each data PR names its apply step and a live SELECT proof on its receipt; titles and bodies name the plan number.
   **PR A** (Accounting) must write `subject_discipline_confirm` as the plain string `Accounting`, or the four Commons
   markers never flip.
1a. **The 63 noncredit Subjects saves** (Sam, Subjects chat, 5:41 PM PT, 2026-12-01; the Sky note
   `20261201-subjects-nc-63-sky-note.md` and its CSV `20261201-subjects-nc-63.csv`, both in Sam's Downloads; ask him to hand them over, they are not in the repo): one add-only `kb_curation` load,
   `-- declared-rows: public.kb_curation 63 max`, keys `SUBJ:<slug>|<code>|nc:<category>`, the #4057 cohort style.
   Palomar N CTED and MiraCosta NCART stay held; adult HS* codes stay BSKL (5:35 PM); NOCE BUSA is VOCE and is not part
   of PR A. Re-check that none of the 63 keys is already a Sam save; share no files with PR A if it is open.
1b. **The Exhibits subject fill, preview to write** (COBIx's consolidated list, 3:43 PM PT, 2026-12-01): a one-area PR
   switches the nightly credential subject fill to write, loading the 232 credentials whose subject comes from the
   courses colleges credit, each with a flag and a 0-100 confidence; the 196 fills under titles Sam stamped load with a
   flag and never overwrite his save.
2. **`common-subjects-reference`:** confirm the nightly Subjects sync carries #4057's 148 rows into
   `kb/status/subject_decisions.json` and the held list drops by about 51; report the real drop.
3. **`commons` NEXT:** (1) Interconnectivity's headline, pill and sign-in job read `kb/status/cdc_integrations.json`;
   (2) a "stays held" mark for the four courses the mint keeps held; (3) the Programs job metric's "of 20,282"; (4)
   whether a folded card keeps its unit words; (5) held codes Curate or Connect, Sam's one word if he wants Connect.
3a. **`program-requirements-harvest`:** its NEXT (the catalog speed-up from S749, the S756 pins, the checks before the next capture wave) waits behind COBIx's plan; the nightly routine's work order carries the collection side.
4. **The 3:30 PM ruling** (area-bot PRs) is still not in `docs/reference/collection_rules.md` or `sam_rulings.md`:
   one docs PR.
5. **PR 7 fixes (COBIx, checked live):** table `public.map_ace_catalog_cr`, column `credit_recommendation`; compute
   the success count live; load on `exhibit_id` + `credit_rec` with `map_cr_id` blank. The anon count over that table
   times out (its SELECT is gated): read it through the connector.
6. **Commons click-through:** 3 of 13 links fail on main (`#exhibits/list/left`, `#exhibits/list/nosubj`,
   `#program-requirements/list/fail`). **ESL monthly pass due:** `python3 kb/_esl_monthly_pass.py --session 763`.

## Patterns that worked

Merge the oldest first and read the verdict line against the head SHA. Run the deployed JS against live rows for a
live proof (the container cannot reach `*.supabase.co`; feed the connector's rows to the jsdom harness).

## Safety

Sweep tests by exit code, never by the last line (S762 lesson 7). A test that pins `.apply` to one migration must also
accept that migration's receipt. A `cpl_memory` UPDATE is a whole literal (the guard refuses `replace(`), short enough
for `cpl_memory_summary_check`.

## Let go

S762 drops every PR subscription (all its PRs merged), and holds no check-ins or artifact watches.

Opening line: *Greetings, you are SkyNoddy (Session 763), see SkyShearwater's handoff — `docs/session_763_handoff.md` — let's keep rolling with our queue.*

## Night run (S763n), 2026-12-02

*Folded in by S763's checkpoint (2026-12-02): the CPL Queue routine's 06:12Z run called itself S763 and wrote its own
`session_764_handoff.md` naming SkyPrion (#4070, branch `claude/relaxed-pasteur-l3f1vh`, head `ce0cf998`). Sky closed
#4070 with a pointer; its night content stands here, and S763's checkpoint wrote `docs/session_764_handoff.md` (SkyPrion
kept). From now on a night run that finds a live or recent holder of the newest number runs as `S<N>n` and appends a
section like this one (#4076).*

Conductor mode, collection only, as the routine's prompt names it (Sam, 2026-11-25); model as configured
claude-fable-5-2. A light checkpoint: the lane `program-requirements-harvest`, the lessons section *S763 night* in
`docs/program_requirements_harvest_lessons.md`, the memory receipt `kb/receipts/cpl_memory_s763n_rows_2026-12-02.sql`
(6 rows, applied 08:56Z by the conductor and read back), the vault note on `CPLBrain` draft PR #893. Spend: not
available; 2026-12-02T06:12Z to 2026-12-02T08:42Z; about $100 in model use estimated, $1.91 in paid reads.

**What it collected (live):** 34 rows inserted (26 new program reads plus 8 older no-placement records the loads posted)
and 1 replaced, for $1.91. The live table read 19,138 at 06:18Z and 19,172 at 07:40Z; `course_outcomes` 85,139,
unchanged. Lookup $1.12 (Citrus 6, Ventura 2, Fullerton 6, Riverside City 1, Moorpark 4, Moreno Valley 2; Imperial
Valley 0); stale rereads $0.45 (Hartnell 43883 new, 45096 replaced); census wave $0.34 (Modesto 08017, 18763; Cerritos
32353, 32485). The page finder read nothing: it searches no-closed-list programs only, and the clean cohort's 75
page-not-found programs all have closed lists (`f-finder-exhausted-at-clean-cohort-s763n`). Per college with run ids:
the lessons, *S763 night*.

**The land PR #4071** (`claude/s763n-land`, open) lands Ventura, Fullerton, Riverside City, Moorpark, Modesto, Cerritos
and Los Medanos' `named_gaps_s763.json`. **Held off it** (`d-three-captures-held-off-land-rule-a-floor-s763n`): with
the night's captures joined, rule A's heading test read 3234 of 3441 (94.0%), under its 0.95 floor (Hartnell 37 of 70,
Citrus 133 of 160, Moreno Valley 57 of 77). The floor stays. Their 11 rows and Hartnell's replaced 45096 are live;
their files stay on `claude/s763n-stale-hartnell` (`8ef017b0`), `claude/s763n-lookup-citrus` (`e5b17637`) and
`claude/s763n-lookup-morenovalley` (`5af88adc`) until a person reads those headings. Do not discard those branches.

**For a person:** Hartnell's capture reads short (72 pages against October's 94; 23 filed records unread); Mission's
2026-27 link (the sandbox proxy refused both hosts; the saved address may be current); San Jose City 22225 (the worker
recommends loading it); Moorpark 39413 and 39414 both point at `/transfer-information/c-id/`; Saddleback's free capture
46824695902 (`claude/s763n-finder-saddleback`) is the next run's to read. The older no-placement records stay by
default; the undo per college: `delete from public.program_requirement_records where college = '<college>' and checked
= false and control_number in (...)` for Citrus 11244, 45031; Ventura 06947; Fullerton 17369; Moorpark 12383, 45352;
Modesto 06678; Cerritos 45259.

**For Sam:** `docs/reference/scheduled_sessions.md` says "No conductor (Sam, 2026-11-15)" while the routine's prompt
names conductor mode (Sam, 2026-11-25); the run followed the prompt. **Settled since:** Sam, 2026-12-02 6:37 AM PT, conductor mode only when the queue is full,
otherwise one session (handoff 764, 3b).

**The college split** (one writer per college, written before any worker started): cheap piles (Los Medanos, Canyons
37868, Cosumnes River's guard, parked tags at Los Angeles Valley and Monterey Peninsula, Southwestern's scout); finder
(Allan Hancock, Cabrillo, Coastline, Feather River, Napa Valley, Lemoore, Saddleback, West Valley); lookup (Citrus,
Ventura, Imperial Valley, Fullerton, Riverside City, Moorpark, Moreno Valley); stale (Hartnell, San Diego Mesa, San
Diego Miramar, Merritt, Oxnard, Calbright; Mission's link only); census wave (Shasta, Golden West, Cerritos, Clovis,
Cuyamaca, Los Angeles Mission, Los Angeles Trade Technical, Modesto). Off: Skyline, San Mateo, Diablo Valley, San
Joaquin Delta, Gavilan, Glendale (the work order); College of the Desert (robots); Long Beach City (the WAF challenge).

**Patterns:** a free capture first, a paid read only on found pages; run the land PR's recall test over the joined
captures before the land; a brief names a branch, never a worktree path (`p-worker-worktree-path-is-harness-set-s763n`).
