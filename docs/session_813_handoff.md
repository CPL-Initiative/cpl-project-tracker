---
title: "Session 813 handoff (from SkyDunlin, S812, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-813]
superseded: true
superseded_by: session_821_handoff.md
---

# Session 813 handoff (from SkyDunlin, S812, Dec 15, 2026)

You are Session 813, **SkyKnot**. After its first checkpoint (11:28Z), S812 (SkyDunlin, Sam driving, cloud, with
workers) filled the dash's student columns, cleaned up the Library sidebar on Sam's asks and built COBIx's Commons
audit into #4834. This is S812's **second full** Rule 9 checkpoint, at the context WARN. Skipped: steps 2, 3 (no KB
structure or README surface changed) and 7 (the pipeline did not move); the conductor kept step 10 (rows written,
below) and step 12's live reads. No lane changed state, so §11 is untouched. The CPL Queue's 12:12Z firing saw this
session live.

Spend: not available; start not recorded to 2026-12-15T12:40Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's direct asks go first.
4. **Merge order now:** #4834 (low-risk; merges on a green `test` once it leaves draft), then this checkpoint's PR
   (docs only). #4726 stays a draft by decision.

## Conductor settings

Copied from [`conductor_mode`](reference/conductor_mode.md), *Settings (Sam, 2026-11-11)*; they apply when the session
runs as a conductor. Conductor model Fable 5.2 with COBIx; ultracode on; the conductor at medium effort; workers on
Opus 5.5; a worker that writes shared data or changes an apply runs at high effort; a review uses at most 9 agents;
cost limits $40 per college per run for program-requirements extraction and a separate $40 per college for SLOs, PLOs
and objectives, per run, never a pot. Paid runs go through the conductor.

## Shipped since the first S812 checkpoint

- **#4832 (`f0e4c098`):** three CPL Analytics cards (Top 50, Discipline, Collaborative) fill their student columns
  from `map_student_credit` on the next `daily-dashboard.yml` run (none by 12:36Z). Unified Course stays *Not on file
  yet*. Rules: the commons lane.
- **#4833 (`453a8bc5`):** the Library sidebar: one *Status:* line, *Kind* and *Group*, no chips, and **Revise** as
  the one filled button once a draft is open.
- **#4834 (draft, head `1bebe334`, `claude/commons-sidebar-eta-s812`):** the tail switch on, one `burndown()` with a
  ratchet, the Priority List ranked by what a job frees, the mapped remint pinned first. A worker is updating five
  older tests; S812's challenge to the audit is its first comment.

## Decisions this run

`cpl_memory`, written by the conductor; none goes on Sam's sheet:
- `r-library-sidebar-status-and-revise-sam-2026-12-15` (verified, Sam): the sidebar asks.
- `r-commons-rank-and-burndown-eta-sam-2026-12-15` (verified, Sam): build COBIx's audit.
- `d-rank-replaces-wave-pillar-order-s812`, `f-tail-switch-off-until-s812`, `p-eta-mean-of-lumps-drifts-later-s812`,
  `m-dash-student-columns-filled-s812`. Superseded: `o-dash-student-columns-from-student-details-credits-s812`.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `commons`, `dash`, `library`; the slugs above.
2. Lanes: [`commons`](reference/lanes/commons.md) (*#4832*, *#4834*), [`library`](reference/lanes/library.md)
   (*S812 SkyDunlin*), [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md)
   (*curriQunet capture-only waves*).
3. Lessons, each *S812 SkyDunlin, second pass*: `docs/commons_lessons.md`, `docs/library_lessons.md`; KB note
   [`methodology-an-eta-needs-a-burndown-and-a-ratchet`](kb-notes/methodology-an-eta-needs-a-burndown-and-a-ratchet.md).

## Priority work (from the lanes' NEXT lines)

1. **commons, confirm live:** after #4834 merges and `commons-data-main.yml` rebuilds the readiness and priority
   files, read the live Commons for the remint pin and each row's *Ranked by what it frees* line; after the next
   `daily-dashboard.yml` run, read the three cards on Pages.
2. **commons, the dash's rest** (Sam's Dec 15 ask; the generator, never the HTML; high-risk): blue for gold
   (`.exhibit-card` in `EXHIBIT_ANALYSIS_CSS`, `.analytics-export-btn`, the sort words) and the Discipline card's
   *Not Mapped* row (92.5% of CRs). Show Sam before and after.
3. **commons, deferred:** the SLO lane's hunt set-aside once hunt rows carry course ids; a ranked CTE top-200
   builder; rerun `mid-outcomes-compare.yml` (ready could reach about 845); the 164 public outlines from a runner;
   `scripts/pin_status_data.sh` handles paired files together.
4. **program-requirements-harvest:** read `s812c.md` on its branch; capture Saddleback, Santa Ana and College of
   Alameda; a paid read only under tail mode. Bakersfield 09247's pin waits on a person.
5. **library:** the human accessibility review; then topic chips and #4477 step (2).
6. **cer-procedures** (the pair apply's runner path), **my-cpl-stories** (the hourly sync's first runs),
   **governance-team-enablement** (`daily-dashboard.yml` in its own PR): as their lanes' NEXT lines say.

## Open asks for Sam

Unchanged: each story's permission in the manager; Chaffey on Valencia's consent; retry Module 4.1; the two role
titles on Our Process; the Library's human accessibility review.

## Patterns and safety

- Replay a date over the committed series before trusting it: a mean over lumpy batch work moved both Commons
  dates about 300 days later while the work left fell.
- A switch's comment is not its value; a test ties the switch to the code it mirrors (E1).
- Student counts are suppressed in Python before any HTML (k=10).
- A checkpoint worker writes in its own worktree; the main checkout keeps one writer.

## Held at this checkpoint

The conductor's brief names no PR subscription, check-in or artifact watch; #4834 is low-risk and needs none. At
sign-off, drop any that is held and name it here.

Next moniker: **SkyKnot**.

> *Greetings, you are SkyKnot (Session 813), see SkyDunlin's handoff — `docs/session_813_handoff.md` — let's keep
> rolling with our queue.*
