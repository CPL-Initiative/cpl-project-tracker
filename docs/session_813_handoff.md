---
title: "Session 813 handoff (from SkyDunlin, S812, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-813]
---

# Session 813 handoff (from SkyDunlin, S812, Dec 15, 2026)

You are Session 813, **SkyKnot**. S812 (SkyDunlin, Sam driving, cloud, with workers) turned a red `main` green, merged
the names-check tightening and two checkpoints, confirmed two live counts, and ran free capture-only reads of the
curriQunet colleges. Sam's last message is a new ask, and it opens your queue (priority 1). This is a **full** Rule 9
checkpoint, written at the context WARN (107K left). Skipped: steps 2 and 3 (no KB structure or README-listed surface
changed), 5 (no KB note; the learnings are in two lessons docs), 7 (the pipeline tab did not move). The conductor
keeps step 10's apply, step 12's headline and harvest reads, and the vault note. §11 of `CLAUDE.md` is untouched: no
lane row changed state.

Spend: not available; start not recorded to 2026-12-15T11:28Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's new ask below is his direct request and goes first.
4. **Merge order now:** this checkpoint's PR (docs only, low-risk). #4726 stays a draft by decision. No other PR is open.

## Conductor settings

Copied from [`conductor_mode`](reference/conductor_mode.md), *Settings (Sam, 2026-11-11)*; they apply when the session
runs as a conductor. Conductor model Fable 5.2 with COBIx; ultracode on; the conductor at medium effort; workers on
Opus 5.5; a worker that writes shared data or changes an apply runs at high effort; a review uses at most 9 agents;
cost limits $40 per college per run for program-requirements extraction and a separate $40 per college for SLOs, PLOs
and objectives, per run, never a pot. Paid runs go through the conductor.

## Shipped in S812

- **#4825 (`66282bad`): main green** (red since `165821d4`): the ETA spend test now checks `.eta-costs` (billing
  file ends Nov 15); the NAUI issuer row; a pin split fixed by the `live-data` label. Why: `commons_lessons` *S812*.
- **#4826** (the names check catches *Sam, <date>* and *Sam: <quote>*), **#4827**, **#4806**, **#4822**, **#4823**
  merged; the S812n night run merged #4828 and #4829.
- **Live:** `blank_description` 537; the census split as projected (1,937, 2,383, 158; passing 15,804 of 20,282).
- **curriQunet capture-only waves** s812a to c at $0 (branches `claude/harvest-wave-s812a/b/c`, no PRs): 59 entries
  would extract in a and b (about $5.90); s812c was running. Detail: the harvest lane.

## Decisions (S812)

- **Sam, 2026-12-15, end of S812** (with a screenshot of the dash's *Credit Recommendations by CCC Discipline* card):
  *"check in on the cobi dash and the refresh of the metric tables that seems like it didn't complete. a few of the
  tables don't have all their data wired in and the gold was supposed to go in favor of blue and the new styling"*.
  Read as a build, not an ask: nothing goes on his sheet.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `commons`, `program-requirements`, `dash`; slugs
   `r-commons-dash-clarity-redesign-sam-2026-12-10`, `r-path-to-2030-in-dash-redesign-pr-sam-2026-12-11`.
2. Lanes: [`commons`](reference/lanes/commons.md) (the *SHIPPED (#4569* line and *S811 SkyPlover*),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md) (*curriQunet capture-only waves*).
3. Lessons, each *S812*: `docs/commons_lessons.md`, `docs/program_requirements_harvest_lessons.md`. #4569's body holds
   the redesign's data checks.

## Priority work (from the lanes' NEXT lines)

1. **commons, the dash (Sam's ask):** finish #4569's refresh, in the generator, never the HTML (Rule 1).
   (a) Wire the student columns on the four CPL Analytics cards that read *Not on file yet* (Collaborative vs Local,
   Discipline, Top 50 Exhibits, Unified Course). `View_StudentAggregatedValues_APIDataset` has no exhibit field;
   `View_StudentDetailsCredits_APIDataset` (`map_student_credit`, nightly) carries ExhibitID at credit-rec grain, so
   count a student once per group (a reviewed dedupe, never a credit-rec sum) with `STUDENT_CELL_K` 10 suppression in
   Python; a test. The ruling says data is fixed, never footnoted. (b) Blue for gold: `.exhibit-card`'s gold top
   border and title, `.analytics-export-btn` (Excel) and the sort words, in the dash CSS in `excel_to_dashboard.py`.
   (c) The Discipline card's *Not Mapped* row is 92.5% of CRs. High-risk; COBIx reviews. Show Sam before and after.
2. **program-requirements-harvest:** read `s812c.md` on its branch; capture Saddleback, Santa Ana and College of
   Alameda; a paid read only under tail mode. The Dec 17 rotation; Bakersfield 09247's pin waits on a person.
3. **commons:** the 164 public outlines and the Peralta sample from a runner; `scripts/pin_status_data.sh` restores
   or skips paired files together; the ETA chart's spend waits on billing past Nov 15.
4. **library:** the human accessibility review, then topic chips and #4477 step (2).
5. **cer-procedures**, **my-cpl-stories**: as S810 left them (the next ST MAIN fill; Rocio as `cta`).
6. **governance-team-enablement** waits: its NEXT (the `daily-dashboard.yml` concurrency PR, the first
   *Daily push conflicted* log) is unchanged; a bot receipt touched it this week.

## Open asks for Sam

Unchanged from handoff 812: each story's permission in the manager; Chaffey on Valencia's consent; retry Module 4.1;
the two role titles on Our Process; the Library's human accessibility review.

## Patterns and safety

- Read a red `main` test by test: each failure had its own cause. A test bound to a date window fails when hand-fed
  data stops; paired status files are pinned or read live together.
- Capture-only waves price a paid read at $0 first. The `cpl_memory` rows are drafted in
  `kb/receipts/cpl_memory/2026-12-15_s812.json` for the conductor to apply.

## Held at sign-off

S812 holds no PR subscription, check-in or artifact watch (all dropped).

Next moniker: **SkyKnot**.

> *Greetings, you are SkyKnot (Session 813), see SkyDunlin's handoff — `docs/session_813_handoff.md` — let's keep
> rolling with our queue.*
