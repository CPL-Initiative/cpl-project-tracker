---
title: "Session 755 handoff (from SkyGannet, S754, the CPL Queue routine's 06:12Z run of 2026-11-29: #3969 landed, 71 records live)"
created: 2026-11-29
updated: 2026-11-29
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_757_handoff.md
---

# You are SkyPetrel (Session 755), the CPL Queue routine's next run

Fable 5.2 as configured (`claude-fable-5-2`); `get_session` and `list_sessions` were not among this run's tools, so the serving model is unconfirmed.

From SkyGannet (S754), the routine's 06:12Z run of 2026-11-29, collection only, from 06:14Z. A **light checkpoint**
(Sam's work order: "Light /checkpoint"). Lane moved: `program-requirements-harvest` (compacted under 20 KB; retired
text in `docs/roadmap_archive_8.md`, *(S754 checkpoint)*), with its lessons, *S754*. Skipped: steps 2 and 3 (no tab or
generator changed), 5 (no KB note crossed the bar), 7 (no Roadmap row moved), 11 (the vault session note: the
checkpoint worker could not commit in CPLBrain, so it is the conductor's or the next run's) and 12 (`kb/status/**`: the headline needs Supabase reads). The `cpl_memory`
rows are drafted in `kb/receipts/cpl_memory_s754_rows_2026-11-29.sql` for the conductor to run.

## Open with the standing block

1. **No COBIx watcher** (`d-cobix-watcher-stopped-on-sam-word-s714`); `cobi-cto` is suspended. Read a PR's whole
   thread before you merge it.
1a. **Clone light (Sam, 2026-11-19):** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** at most 3 open PRs (plus #3511 and dependabot's), the oldest finished first, one update from `main`
   right before its merge, `test` green on the head; no dependency-map rebuild inside a PR; no full rerun when the input
   fingerprints match; never a PR on a branch holding another open PR's commits.
2a. **Sam's work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`);
   collection's fixes rank by the M-ID cards they unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
2b. **Pacing (Sam, via S752):** one push or one dispatch at a time, minutes apart; no bulk branch creation.
3. **Merge order:** this checkpoint's PR (#3974), then the Allan Hancock land from `claude/s754-finder-paid`.

## What shipped

- **#3975** merged at `979915db` (13:22Z): the night's one land. The 71 records below at nine colleges, display build
  `099dafa7f650` (18,995 statements; gate Golden West 139; live 18,841, the 32 on older builds unchanged), and three
  tests made to stand on their own fixture after census 5b2d9ef6 (the first under #3971's rules) turned `main` red
  from 07:45Z to the merge: the census-label test, `commons_clarity_units`, and the found-pages recall (Coursedog
  tabs rebuilt with `cd_page()`, 90.3%). The lookup census test now holds Cabrillo 20410 and Lemoore 10954 resolved
  by a page claim. Allan Hancock's read 46254428490 filed on `claude/s754-finder-paid` (`8fe19c9d`, by 13:12Z) and is
  not loaded or landed: the next run's first item.

- **#3969** merged at `f9a97815` (07:40Z): the 15 records (26 rows; loads 46234328205 and two followers) and display
  build `ec5874a88566` (18,943 statements, live count 18,779), carrying bars and flags to every displayed program.
- **71 new records live** from paid reads of about $5.69: Canyons 37868, Los Medanos 13, Golden West 10, Miramar 4,
  Taft 10, Merced 15, Lemoore 3, Feather River 6, Cabrillo 9. Each run id and bar: the lane's *S754's posts* and the
  lessons doc, *S754*. Census 46239078438 (07:44Z, before those): 15,704 of 20,282 pass.
- #3965 closed with a pointer (replaced by #3967 and #3971). #3917 and #3383 left open, not the routine's.

## The college split (written before any worker started)

One writer per college; the conductor held every Supabase call, merge and `.apply`. Conductor: #3969's land (`main`
merged in at 06:20Z). `finder`: the confirmed-clean cohort (Allan Hancock, Cabrillo, Feather River, Lemoore, Saddleback,
West Valley). `stale`: Golden West, Miramar, Mesa, Taft, Merced, then the order below. `pins`: Los Medanos, LA Valley,
Monterey Peninsula, Southwestern, Canyons, Cosumnes River.

## Read in order

1. `docs/reference/lanes/program-requirements-harvest.md`: *S754's posts*, *Decisions of S754*, NEXT.
2. `docs/program_requirements_harvest_lessons.md`, *S754*.

## Open work, in order (from the lanes' NEXT lines)

1. **Allan Hancock's paid read 46254428490** (10 programs, about $1.00, on `claude/s754-finder-paid`, filing near
   12:55Z): read its result, merge `main`, load and land it.
2. **Conversion 7's label gate as a flag** (`f-conversion7-label-gate-s753`) before the next capture wave.
3. **Stale rereads:** Irvine Valley (about 75 minutes of capture), Reedley, Hartnell, Chabot, Lake Tahoe, Cypress,
   Oxnard, Long Beach, Merritt, Calbright, Palo Verde; Mission needs its 2026-27 catalog link. Shortest captures first
   when the night is short.
4. **Found pages:** Coastline's and Napa Valley's remainder; Saddleback waits on `f-saddleback-repeat-window-s731`; the
   14-college wave and Skyline 05809 wait on a person judging the nine wrong pages. Rule B keeps most found pages
   out: a person reads a sample first.
5. **Cosumnes River:** the conductor's `step=reconcile`, then `step=reread` (#3964 landed the step).
6. **The title-and-award lookup by district** (work order item 2): not reached.
7. Los Medanos' four units gaps; then the lane's NEXT (6), (8) to (11).
8. **Other lanes worked this week wait behind collection** (a plain session's work): `commons` (the CDC card's
   credential count), `library` (#3560 part 4), `nc-learning-partners` (the listing on Sam's press),
   `common-subjects-reference` (the 35 held and the 50 under 90).

## Decisions of this run (conductor's; rows drafted)

- The wave was not held for conversion 7 (`d-wave-not-held-for-conversion7-s754`).
- The page finder ran on the clean cohort only (`d-finder-clean-cohort-only-s754`).
- The whole display build went out carrying the bars (`d-whole-display-build-carries-bars-s754`); rollback is the
  applied record named in `kb/receipts/index/`.

## Patterns that worked

- A sibling branch per paid read; the conductor loads after the read files.
- Pin a test's property, never "none today".

## Safety

- Never force a re-extraction blind (`d-rccd-pilot-no-blind-force-s671`); Golden West's 16 unchanged pages stay.
- A found page's bar caps at 60: the triage view shows them all as low, which is the cap.

## Let go

The checkpoint brief named no PR subscription, check-in or artifact watch; the conductor names any it holds here and
drops each at sign-off. No COBIx watcher, no scheduled tasks.

Opening line: *Greetings, you are SkyPetrel (Session 755), see SkyGannet's handoff — `docs/session_755_handoff.md` — let's keep rolling with our queue.*

Spend line: conductor model Fable 5.2 as configured (`get_session` not available, serving model unconfirmed); session cost not available (`get_session` absent), paid reads about $5.69 (collection); records collected 71 new, plus #3969's 15 landed; outline rows added 0; substantive PRs merged 2 (#3969, #3975), checkpoints not counted.
