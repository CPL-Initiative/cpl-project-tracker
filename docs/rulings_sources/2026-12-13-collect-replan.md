---
title: "Ruling source: the Collect re-plan of Dec 13, 2026 (tail mode, the reader hold lifted, two bounded builds, the 88.9% target)"
created: 2026-12-13
updated: 2026-12-13
tags: [reference, rulings, program-requirements-harvest, course-outcomes, commons, scheduled-sessions]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference
---

# The Collect re-plan (Sam, 2026-12-13)

**What this is.** The committed source for Sam's Dec 13 re-plan of the Collect work, so the routine page, the lanes
and [`sam_rulings`](../reference/sam_rulings.md) can quote it. The words reached the S803n session as a message in the
session on 2026-12-13 at about 16:45Z, headed "For Sky (Sam's Dec 13 re-plan under #4453)". Issue #4453 carried no
Dec 13 comment when the session read it at 16:47Z, so the message below is the only source on file. The time Sam
ruled is not recorded.

**The message, whole:**

> For Sky (Sam's Dec 13 re-plan under #4453): (1) Switch the nightly program-collection queue to event-driven tail
> mode—fire paid/program reads only when `harvest_gap_census.json` shows 25+ programs ready to read or a hunt row
> frees a batch, cut free rotation captures to a light twice-weekly check, and stop keep-better rereads. (2) Lift
> Sam's Dec 10 reader hold for the $0 outline/SLO lane—resume with Sierra (758 outlines) and San Mateo (406), then
> the 22 `outline_source` hunt rows. (3) Outside the nightly queue, run two bounded builds: a `limit=3` sample test
> of refreshing the state Program Course File to see if it unlocks any of the 1,189 `no_closed_list` gaps, and the
> sibling-page split for the 249 `page_claimed` programs. (4) Re-base the Collect headline target to 88.9% collected
> with gaps noted and the tail set aside (wired into Refresh everything; no college outreach without Sam's explicit
> OK).

- **Who:** Sam, by the message's own heading; who typed the relay is not recorded. Recorded by the S803n session.
- **What it changes.**
  1. The nightly program queue runs in tail mode ([`scheduled_sessions`](../reference/scheduled_sessions.md),
     *Tail mode*). It replaces the rereads-by-district order of the routine prompt of 2026-12-02 and ask 1 of
     #4453 (500 new programs a week).
  2. It lifts `d-outline-readers-queued-behind-cobi-s791` (Sam, 2026-12-10: "let's hold off on reader work an put
     it in the queue if possible and focus on the cobi changes needed") for the outline lane, which costs runner
     minutes only.
  3. Two builds outside the queue, each bounded: a three-college sample of a fresh Program Course File, and the
     sibling-page split.
  4. The Collect headline's target is the share collected with gaps noted, with the tail set aside. On the census of
     2026-12-13 14:46Z that share is 18,029 of 20,282 Active programs (15,795 passing and 2,234 collected with gaps
     noted), 88.9%. It replaces Sam's Dec 9 reply on #4453 that the stop rule not be re-based ahead of time.
- **What it leaves standing.** No outreach to a college without Sam's explicit OK. The $40 limits. Every block stays
  a hunt row.
- **Two readings the session made, to revise if wrong.** "Ready to read" is the census's `paid_read` lever: programs
  whose page a capture already found and no extraction has read. "Refresh everything" is read as the Commons' own
  Refresh (`commons_refresh.js`: the live reads again, then a rebuild of the committed files) with the daily rebuild
  behind it, so the target lives in the Commons builder (`kb/_catalog_coverage.py`) and in the headline day the
  census writes (#4725); the funding tab's control of that name is another surface.
