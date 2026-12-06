---
title: "Session 764 handoff (from S763 SkyNoddy, 2026-12-02: PR 14 and PR 20 live, the dormancy audit, hunt rows ruled and built)"
created: 2026-12-02
updated: 2026-12-02
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_767_handoff.md
---

# You are SkyPrion (Session 764)

From S763 (SkyNoddy), Sam's plain session of 2026-12-02. **A full checkpoint:** the lint, lanes `commons`,
`common-subjects-reference` and `program-requirements-harvest`, lessons *S763* in `docs/commons_lessons.md` (and the
night's *S763 night* in `docs/program_requirements_harvest_lessons.md`), INDEX, this handoff, the memory receipt
`kb/receipts/cpl_memory_s763_rows_2026-12-02.sql` (drafted; the conductor applies it), the status files. Skipped: 2
and 3 (no KB-structure or nav change), 5 (no KB note), 7 (the Pipeline tab did not move). No `## Conductor settings`
block (checkpoint step 8; Sam, 2026-11-15). The CPL Queue routine's 06:12Z run also called itself S763; #4070 was
closed and its night content is in `docs/session_763_handoff.md`, *Night run (S763n), 2026-12-02*. You keep the moniker
it named.

Spend: not available; 2026-12-02T03:29Z to 2026-12-02T14:40Z.

## Open with the standing block

1. **No COBIx watcher.** Read a PR's whole thread (`gh api repos/O/R/issues/N/comments --paginate`) before a merge and
   at every check-in: a verdict can land with no wake.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** green `test` plus the newest `cobi-cto` `Verdict: No blockers on <head>`; a PR touching
   `kb/migrations/` or `.apply` is merged by hand; at most 3 open, the oldest first; one update from `main` right before
   a merge; no dependency-map rebuild inside a PR; a red `main` is a stop.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`;
   `r-collect-for-mids-work-order-sam-2026-11-20`). **Sam, 5:44 AM PT Dec 2:** unblock first, then workflow and rules.
3. **Merge order:** #4076, #4077, then this checkpoint (`claude/s763-checkpoint-2`), then the held-colleges land below.
3a. **Flag a waiting land PR (COBIx, 6:35 AM PT Dec 2):** a land PR waiting on COBIx's check is flagged on issue #3358
   with the PR and its head, in the night handoff and on the PR; never left unflagged until morning.
3b. **Conductor mode and the schedule (Sam, 2026-12-02, relayed by COBIx):** 6:37 AM PT, conductor mode (Fable 5.2
   directing workers) runs only when the queue is full, otherwise a single session, decided at the start from the count
   of work due; the handoff names the mode and why in one line. 6:48 AM PT, the CPL Queue returns to hourly firings
   10:12 PM to 6:12 AM PT (`CRON_TZ=America/Los_Angeles 12 22,23,0,1,2,3,4,5,6 * * *`), Fable 5.2 at medium, replacing
   the Nov 28 single run; Sam already updated the routine. 6:48-6:49 AM PT, his Nov 28 no-per-college-gate ruling clears
   the page finder's sample-read wait (`d-finder-clean-cohort-only-s754` superseded).
3c. **The queue-docs PR** (owner Sky; branch `claude/s763-queue-docs`, written by S763's worker; open it if it is not
   open, then the COBIx loop; by 2026-12-03): `scheduled_sessions.md` (conductor rule, hourly schedule, verdicts and
   holds as dated hunt rows, parks, the 1 AM and 5 AM COBIx reviews, the #3358 flag), `conductor_mode.md`,
   `sam_rulings.md` (Dec 2 at 3:31, 4:34, 4:37, 4:38, 4:46, 5:44, 6:37, 6:48 and 6:49 AM; the Palo Verde exception;
   Nov 25, Nov 28 and Dec 1 rows), `blocked_sources.md`, `cobix_pr_loop.md`, `collection_rules.md`, the
   program-requirements lane, and `ROUTINE_SETUP_GUIDE.md:54` (remove the Worker scrape secret; Sam rotates it).

## Sam's rulings (Dec 2, relayed by COBIx; rows in the receipt)

- **3:31 AM PT:** *"We don't want any rules that cause sources to go silent or dormant or on hold and then
  forgotten."* Any wait has a visible reason and a recheck date.
- **4:34 AM:** #4072 is back-of-the-line ranking with no wait; COBIx's seven dormancy-audit fixes approved.
- **4:37 AM:** anything COBI cannot reach or read by machine gets a hunt row in the Commons sidebar.
- **4:38 AM:** hunt rows are ranked Collect items in his CCC lightning round.
- **4:46 AM:** the quiet-blocker watch: area bots report to COBIx with 2 or 3 examples; a PR review flags a new wait
  with no hunt row; a weekly sweep on main.
- **5:44 AM:** unblock first, then workflow and rules (stage 2 holds); a night run never takes the next number (#4076).

## What shipped

#4069 (PR 14, `bccccc6c`) and #4073 (openpyxl, `550c9b70`): the outcomes compare runs nightly and after each load,
judged per M-ID; proof run 46894616036 (`56234ae1`) reads AED 74 ready, 53 held. #4072 (PR 20, `9d1a6ff2`): a reread
that found nothing new ranks lower, never waits. #4074 (audit fix 2(b), `15d4b044`): a recorded COR route outranks a
census skip; Foothill and Long Beach City on trial (Long Beach answers HTTP 202, an AWS WAF challenge). #4075
(`23ca699e`): a course-level save releases its course in the pile mint; held 1,343 to 1,340, released 54. #4071 (S763
night's land: Ventura, Fullerton, Riverside City, Moorpark lookups; Modesto, Cerritos; Los Medanos gaps) merged
`a278214e` on COBIx's No blockers on `867b46e2`. Vault note:
`CPLBrain` draft PR #894.

## Read in order

1. `docs/reference/lanes/commons.md`, *OPEN (S763)*, *OPEN PRs (S763)* and *NEXT (stage 2)*.
2. `docs/commons_lessons.md`, *S763* (lessons 1 to 13). 3. `docs/session_763_handoff.md`, *Night run (S763n)*.
4. **Ask Sam once:** COBIx's plan (`20261201-consolidated-agreed-changes.md`), the dormancy audit, the quiet-blocker
   report and the docs-coherence audit are in his Downloads only. Ask him to drop them into
   `CPLBrain/04-projects/cpl-initiative/resources/`; read them before building from them.

## Open work, in order (the lanes' NEXT lines)

1. **#4076 (merged 92d65439)'s blocker fix** (`claude/s763-night-handoff`, the night-run split in `docs/reference/scheduled_sessions.md`):
   pushed `11871e20`; `test` green; waits on COBIx's re-verdict, then merge.
2. **#4070 folded:** done in this checkpoint (handoff 763, *Night run (S763n)*; the night's lane, lessons and receipt
   ported). Its land PR #4071 merged (`a278214e`).
3. **The hunt rows, #4077** (`claude/s763-collect-hunts`, `7ef97535`): 218 rows, freeing 49,065 courses rebuilt on today's main (52,783 at 1e1731e0, the head COBIx cleared; #4071 and newer outcome counts moved 28 rows); now at 95b151a7, 31,055 CR rows,
   1,071 programs, 349 credentials, 71 addenda, 8 colleges; new since 206: Santa Monica (run 46824485307, catalog PDF
   ETIMEDOUT), Mission (2026-27 link, read from a runner), the unlanded branches (Imperial Valley 45036 rule B,
   Saddleback capture 46824695902, the eight capture-only census-wave colleges: land each or close with a pointer), the
   finder's 75 page-not-found programs (31 not in catalog to Collect; 29 sibling-claimed and 15 near misses to PR 6;
   Allan Hancock's 17 rule-B pages, 05849, 05863), the three held colleges (owner Sky, recheck 2026-12-03), and the
   CCCD reader faults moved to owner Sky (Build); the area bots' seeds in `kb/reference/area_hunt_seeds.json` (100 rows
   after the `_edits`); `#collect/hunts` read-only. COBIx asked to check `frees_by_unit` and `_edits`. Quick actions
   are the next PR, limited to approved Chancellor's Office reviewers.
4. **The eLumen guest read** of the 5 trial shells (Calbright 30, Coalinga 271, Compton 491, Glendale 1,004, Merced
   about 618; about 2,414 courses), as Sam's delegate under his Nov 29 ruling
   (`r-elumen-guest-access-as-delegate-sam-2026-11-29`). Nothing is sent to anyone; the eLumen API email stays unsent
   (Nov 28). The hunt rows recheck 2026-12-09.
3a. **#4077 follow-ups (COBIx, not blocking):** date `elumen_guest|Calbright College` 2026-11-28 with the note "shell not
   read yet"; set `examples_note` only when a row has fewer than 2 examples, and show a seed's `note` under its own label.
3d. **Programs lightning-round job 4, item 2 (Sam said yes, 2026-12-02 7:22 AM PT, relayed by COBIx):** (1) load the programs
   still offered: Active, Active - Teachout Only, Approved (Sam, 2026-12-06 5:14 AM PT: "Active" here means a program
   the college still offers, not the COCI status; inactive or historical programs do not load) with a committed
   `kb/program_requirements_college/<college>/records/<cn>.json` and no live
   `public.program_requirement_records` row (about 145 at 43 colleges, about 4,250 M-ID links; rebuild the list from
   main and live, never the count; COBIx checked allan_hancock 42208, crafton_hills 04825, monterey_peninsula 32361),
   at low confidence with a flag, one dataset per PR, `<N> max` with overflow to `public.load_overflow`, a receipt
   with the undo and one live SELECT, Sam's saved keys skipped and named; the 98 `places_none` records and the 6
   extraction errors also get hunt rows (owner Sky) and load anyway. (2) The Programs card's "no record yet" (2,565,
   from checkpoint files) shows the live count with no record and no named gap (2,420 today; 231 collected with a
   named gap count as collected, Sam Nov 28), its basis beside it. Also open: #4081 (scrape secret placeholder).
3e. **Programs job 4, item 3 (Sam "keep. go", 2026-12-02 7:23 AM PT; fix 4b, R2):** in `kb/reference/ncl_lookup_per_college_s757.json`
   lift the undated title-and-award lookup holds at Skyline, El Camino, Glendale, Diablo Valley, Saddleback, San Mateo,
   Gavilan, Hartnell, Citrus, Los Medanos, Alameda, San Joaquin Delta and Taft (273 Active programs, about 3,200 M-ID
   links); each gets an owner and a recheck date, one that stays off a hunt row. Paid read approved up to $19.30
   ($15.60 without El Camino) at $0.0707 per program; stop and report above it. El Camino: robots.txt answers 500, so
   no automatic fetch, the hand-filed copy only. Mission goes with fix 4d; Sierra, MiraCosta, Contra Costa and Cerritos
   stay in R6. One-dataset PR with a receipt; post `waiting on COBIx: #<PR> @ <head>` on #3358.
3f. **Programs job 4, items 4 and 5 (Sam "keep", 2026-12-02 7:23-7:24 AM PT), one reader change:** `page_winners` in
   `kb/_program_requirements_college.py` gives a shared page to one program and files the rest `page_claimed` (178
   programs, 47 colleges, about 2,840 M-ID links; Orange Coast 19, SBCC 10, Grossmont 9, Pasadena 9, Sequoias 8; Hancock
   19898, 45971, 45973). Split a shared page into one record per program, each only its own title-and-award section or
   its own control number; never a sibling's requirements (S647 review). Unsplittable: stays `page_claimed` with a hunt
   row; pages the split cannot resolve go to Sam as one pin batch, nothing else waits. Then item 5 (R6, free, 151
   programs, about 2,130 links): count a program found when its own section sits on a shared page, and re-run the
   self-test at Sierra (0/19), MiraCosta (0/14), Contra Costa (49/95) and Cerritos (153/263); never lower the 80%
   floor; a pass turns the lookup on, a miss is a hunt row with its score. Test on an Orange Coast or Hancock
   degree-and-certificate page; one-dataset PRs with receipts; post each head on #3358.
4a. **Santa Barbara City College through the currIQunet outline reader** (Sam ruled Keep, 2026-12-02 6:57 AM PT, relayed by
   COBIx): source `sbcc.sbcc.edu/curriculumcommittee/curricunet/` (public, no login, HTTP 200 at 6:57 AM); the "Santa
   Barbara City College Course Outline" report carries every course SLO; 1,397 Active-program courses, at 0 since #4060
   stopped counting a misfiled Bakersfield eLumen row. Model the read on `kb/college_reads/chaffey_curriqunet_outline`,
   `rccd_curriqunet_outline` and `sdcity_curriqunet_outline`. Its hunt row is in #4077 (owner Sky, recheck 2026-12-03).
   Nothing goes to the college; the other 21 colleges stay in the hunt (Sam, Nov 30).
4b. **The three #collect/outlines_stuck colleges** (Sam ruled Keep, 2026-12-02 6:58-6:59 AM PT, relayed by COBIx;
   nothing goes to any college; each verdict in `kb/course_outcomes/queue.json` becomes a dated hunt row):
   - **Chaffey** (887 courses; `none` since Oct 13, S380, #2073): load the objectives from public dashboard reports 225
     and 1225 with the currIQunet reader (`kb/college_reads/chaffey_curriqunet_outline*`), each row with a 0-100
     confidence and a flag that it is objectives, not SLOs; keep hunting SLOs (its outcomes FAQ puts them on section
     syllabi); replace the verdict with a hunt row (Collect, owner Sky, recheck next nightly).
   - **Long Beach City** (1,188 courses; `none` since Oct 14, S387, #2101): its CourseLeaf host answers an AWS WAF
     challenge, never routed around. #4074 put it on the 12-page trial; since #4077 a trial whose pages mostly refuse
     becomes a `hunt: true` row. Look for another public route; flag it to Sam only after every route has failed.
   - **Palo Verde** (342 courses; held since Oct 23, S451): lift the `queue.json` hold; read the public 2025-26 eLumen
     catalog under Sam's Nov 29 delegate ruling and load the SLOs with a 0-100 confidence. This is Sam's named exception
     to the current-catalog-year rule (2026-27 moved to Acalog, no course-page parser; recorded in `sam_rulings.md` by
     the queue-docs PR). An Acalog course-page parser has its hunt row in #4077 (owner Sky).
5. **Fix the rule A heading matcher, then land the three held colleges** (COBIx, 6:35 AM PT): re-joined 3234 of 3441
   (93.98%); the check refused 80 right pages and accepted 0 wrong. Citrus 30830, 30877, 30937 (read "ADT in <title>"
   as A.A-T / A.S-T); Moreno Valley 30165, 30166 ("&" is "and"; accept a spelled-out award, "Associate of Arts
   Degree - MAA494/C"); Hartnell 03539, 17977 (accept the Coursedog program code CT., AS., AA., AST., AAT. in the page
   title or URL). Add them as test cases, keep the 0.95 floor, then land `claude/s763n-stale-hartnell`,
   `claude/s763n-lookup-citrus` and `claude/s763n-lookup-morenovalley` in one follow-up PR (their 11 rows and the
   replaced Hartnell 45096 are already live).
6. **Stage 2** (named, not started; the commons lane's *NEXT (stage 2)*): `collection_rules.md` the one home of the
   rules with `rules_coherence_test`; `holds_registry.json` and its lint (Sky recommends required); the memory load
   (supersede `d-hunt-only-still-taught-colleges-2026-11-20`, update `r-area-bot-prs-one-dataset-sam-2026-12-01`, the
   Dec 2 rows); the dependency-map fix (`kb/_build_dependency_map.py` reads a commented cron as a schedule); area hunt
   readers; the quick actions; a wrong-band course-save refusal test and the receipt round-trip (COBIx on #4075);
   audit fixes 2(c) to 2(g); the quiet-blocker items (Programs a to h, Courses a to f) as seed rows on #4077.
7. **`common-subjects-reference`:** the 63 noncredit saves (`63 max`); plan PR A writes the plain string `Accounting`;
   a label for `family_rule`. **The Subjects "job 1" saves** (COBIx addendum relayed by Sam, Dec 2): all three are Sam's,
   dated 2026-12-02, carried here so nothing waits: `SUBJ:city_of_san_francisco|HLTH|nc:short-term-vocational` to HLSN
   (HLTH 5000 CPR, CCC000613705); `SUBJ:coastline|SPED|nc:persons-with-substantial-disabilities` to DSPN (SPED C022N
   Art, CCC000444207); and, approved at 6:43 AM PT, `CRS:berkeley_city|MM/DI|550` (CCC000591970, Design Studio Practice, status E), field
   `course_subject_decision`, common code VOCE, applying his Dec 1 band save
   `SUBJ:berkeley_city|MM/DI|nc:short-term-vocational`. Since #4075 the pile mint reads course-level saves, so once
   loaded the course should leave `kb/status/held_subject_codes.json`; confirm it. Still needed: the noncredit-band
   routing fix in `for_course` (`kb/subject_decisions.py`), without which the 503 noncredit-band saves (on main c1d8357d) (CCSF HLTH and
   Coastline SPED from job 1 among them) release no courses; keep the Berkeley course as its test fixture, routed by
   band. A `kb_curation` load is a Rule 10 write: add-only, a declared `max`, a cohort receipt. S763 stopped short of
   this because its context ran low (about 78,000 tokens left at 14:44Z).
8. **`program-requirements-harvest`:** the routine's side (its NEXT (2) to (5)); the ESL monthly pass is due
   (`python3 kb/_esl_monthly_pass.py --session 764`; the lint reads 34 days).

## Patterns that worked

Dispatch a new schedule once and read its commit as the proof. A reader fails loudly when its input exists but cannot be
read. Read a test's expected count from the page's data. Report counts by unit. A blocked trial becomes a hunt row.

## Safety

Never route around a permission denial. A night run never takes the next number while a session holds the current
one. A seed from another machine is filed with its `_edits`. Keep-better before every `step=reread`.

## Let go

This checkpoint's brief carried no ledger of subscriptions, check-ins or artifact watches. At sign-off S763 drops and
names its PR subscriptions (#4076, #4077) and any check-in it holds.

Opening line: *Greetings, you are SkyPrion (Session 764), see SkyNoddy's handoff — `docs/session_764_handoff.md` — let's keep rolling with our queue.*
