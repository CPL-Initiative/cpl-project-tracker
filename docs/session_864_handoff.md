# Session 864 handoff (from Sky 863, 2026-12-22)

**EMERGENCY CHECKPOINT.** Written: this file, the `cpl_memory` rows and two rows in `sam_rulings.md`. Not refreshed: lane files, INDEX, To-Do feed, pipeline tab, kb/README, root README, lessons, KB notes, roadmap, vault session note, docs lint.

## Sam's rulings today (do not re-ask)
- **No new curation views.** On the misfiled-courses mock: "We're redoing commons so check with Cobix on where the mock should open from. We're doing all these rulings by lightning round now rather than curated views like this ... migrating to a single view from which to do sidebar priority curations." The separate screen is stopped; its code was never committed.
- **Diablo Valley Animation:** "Looks to me like the animations are not dupes but two diff certs". Settled: do not re-ask.

## First, in this order (updated after the emergency save)
1. **`main` was red (#5304);** #5306 (`fixes-main`) updates the two tests that today's rulings moved past. Confirm it merged and `main` is green.
2. **#5303** (old film cuts) fails only on main's two tests; it needs a rerun or main's fix, no change of its own. **#5301** (stuck reports; high-risk) failed on a stale docs index, rebuilt at 591975ce, and will meet main's two tests as well. Post "Ready for COBIx review on <head SHA>" once `test` passes. **#5302** (stray-code labels) was running.
3. **COBIx was asked on #3055** where the 130 held misfiled courses open in the single Commons view. Build nothing until COBIx answers. Data: `kb/remint_dryrun/s861_misfile_recommendations.json`, every group but `ready`.
4. **#5307:** Diablo Valley 12143 (36 units) no longer takes the Animation page, which totals 21 units and is 15839's. Its hunt row is closed there.

## Also open
- The six exhibit titles: "Auto 603 Completion" already reads Automotive Brake Inspection on main (e41c3a0b); check the other five. Handoff 863 was wrong that the receipt was lost and that the workflow has no retry.
- Before the history rewrite: the Noncredit Summit film needs a copy in SharePoint.
- Repo size was 1,946 of 2,000 MB after the cleanup; three reports leave after #5301 merges.
- Outline reads belong to S860's session. Commons retirement item 9 is COBIx's.
- Still live from S863: subscriptions to #5301, #5302, #5303 and #5305, check-in `trig_01TVJUdZn18og5BBtQ8AMvju` (19:01Z).
