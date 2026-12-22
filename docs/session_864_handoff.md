---
superseded: true
superseded_by: session_865_handoff.md
---

# Session 864 handoff (from Sky 863, 2026-12-22)

**EMERGENCY CHECKPOINT.** Written: this file, the `cpl_memory` rows and two rows in `sam_rulings.md`. Not refreshed: lane files, INDEX, To-Do feed, pipeline tab, kb/README, root README, lessons, KB notes, roadmap, vault session note, docs lint.

## Sam's rulings today (do not re-ask)
- **No new curation views.** On the misfiled-courses mock: "We're redoing commons so check with Cobix on where the mock should open from. We're doing all these rulings by lightning round now rather than curated views like this ... migrating to a single view from which to do sidebar priority curations." The separate screen is stopped; its code was never committed.
- **Diablo Valley Animation:** "Looks to me like the animations are not dupes but two diff certs". Settled: do not re-ask.

## First, in this order (updated after the emergency save)
1. **`main` was red (#5304). #5306 (`fixes-main`) is the fix, last pushed at 78c2297b;** see it green and merged. It updates two tests that today's rulings moved past, and closes a gap they had hidden: the exhibit pair re-point (`cred-pairs-apply.yml`, hand-run only) would have moved Sam's six ruled titles back to "(Industry Certification)". `kb/exhibit_repoint.py` now holds a title a curator's decision set. A CI lints shard stops at its first failure, so read what was skipped after a fix.
2. **#5301** (stuck reports): `test` green and COBIx "No blockers" on 591975ce. **#5302** (stray-code labels): `test` green. Both read clean and had not merged; likely held while `main` is red. **#5303** (old film cuts) failed only on main's two tests (said on the PR); it needs #5306 on main, then a fresh `test`.
3. **COBIx was asked on #3055** where the 130 held misfiled courses open in the single Commons view. Build nothing until COBIx answers. Data: `kb/remint_dryrun/s861_misfile_recommendations.json`, every group but `ready`.
4. **#5307:** Diablo Valley 12143 (36 units) no longer takes the Animation page, which totals 21 units and is 15839's. Its hunt row is closed there.

## Also open
- The six exhibit titles: "Auto 603 Completion" already reads Automotive Brake Inspection on main (e41c3a0b); check the other five. Handoff 863 was wrong that the receipt was lost and that the workflow has no retry.
- Before the history rewrite: the Noncredit Summit film needs a copy in SharePoint.
- Repo size was 1,946 of 2,000 MB after the cleanup; three reports leave after #5301 merges.
- Outline reads belong to S860's session. Commons retirement item 9 is COBIx's.
- Let go by S863: the subscriptions to #5301, #5302, #5303, #5305, #5306 and #5307, and the 19:01Z check-in. S864 watches whatever is still open.
