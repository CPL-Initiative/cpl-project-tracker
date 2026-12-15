---
title: An ETA needs a burndown and a ratchet
created: 2026-12-15
updated: 2026-12-15
tags: [methodology, measurement, eta, commons, progress]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[docs/kb-notes/methodology-a-progress-pace-is-the-net-fall-of-remaining-work]]"
  - "[[docs/reference/lanes/commons]]"
  - "[[docs/commons_lessons]]"
artifacts:
  - commons_program_records.js
  - commons_front.js
  - tests/commons_eta_burndown.test.js
  - kb/status/program-requirements.json
  - kb/status/commons_history.json
---

# An ETA needs a burndown and a ratchet

> **One-sentence summary** — A finish date taken as the work left divided by a 7-day or 30-day mean of lumpy batch
> work drifts later while the work shrinks; take the work done over a fixed window as one total, show added work
> apart, and keep the date from moving later on any day when the work left fell and nothing was added.

## Context

The Commons shows two dates: Collect (program records) and Curate (the four references). Each was the work left
divided by a mean pace, a 7-day mean of collected rises for Collect and a 30-day mean of items curated a day for
Curate. COBIx's audit of 2026-12-15 replayed the code over each day's committed series and found both dates running
away from a shrinking backlog. The session's account is in [`docs/commons_lessons.md`](../commons_lessons.md), *S812
SkyDunlin, second pass*.

## The claim

### A mean of lumps moves the date later while the work left shrinks

Batch work arrives in lumps: a census day, a bulk load, a fold. A mean over a short window rises when a lump enters
and drops when it ages out, whatever happened that day. From Nov 25 to Dec 14, 2026, Collect's work left fell 56
percent (4,705 to 2,090) while its date moved 304 days later (Jan 12, 2027 to Nov 12, 2027). Curate's work left fell
3.5 percent (16,849 to 16,256) while its date moved 300 days later (Apr 26, 2027 to Feb 20, 2028). Collect's date
moved later on 14 of 19 daily steps, Curate's on 13 of 17. One day alone, Nov 9 with 1,295 items curated, moved
Curate's date 161 days later when it left the 30-day window on Dec 9.

### The fix has three parts

1. **A burndown.** The rate is the work done over the last 14 days, taken as one total. A total counts a lump once
   for as long as it sits in the window, however the days split.
2. **Added and retired apart.** Done counts gross completions. New scope shows as added, so a day that grows the
   universe moves the date only by what it added, and says so. A retirement, where the universe and the settled count
   drop together, counts as neither done nor a loss; a settled drop larger than the universe's drop is reopened work
   and counts as added, never as negative done.
3. **A ratchet.** A 14-day window still slips when a lump ages out of it. On a day when the work left fell and nothing
   was added, the date takes the earlier of today's estimate and yesterday's date. Only added work moves it later.

## How we got here

COBIx's audit (`handoffs/20261215/sidebar-eta-audit.md` on the `cobix/handoff-20261215` branch) proposed the 14-day
total and the split. S812 answered on #4834 that the window alone still slips, so the guarantee needs the ratchet, and
built one `burndown()` in `commons_program_records.js` for Collect, Curate and the SLO and objective lanes.
`tests/commons_eta_burndown.test.js` replays the committed headline and the Commons pairs day by day and asserts that
the ratchet holds, that a synthetic day adding 100 items moves the date only by that scope and shows it as added, and
that a retirement and a reopen read as above. Built in #4834 (open at this writing).

## When this applies (and when it doesn't)

Any projected finish date over batch work: harvest queues, curation queues, clean-up worklists. The universe rules of
[`methodology-a-progress-pace-is-the-net-fall-of-remaining-work`](methodology-a-progress-pace-is-the-net-fall-of-remaining-work.md)
still hold: a universe that grows with the stamps hides progress, and two readings of one universe take the larger,
never the sum. A steady flow needs none of this, since a mean and a total agree there, and a fixed list with no new
scope never trips the ratchet. A series younger than the window shows no date.

## See also

- [`docs/commons_lessons.md`](../commons_lessons.md), *S812 SkyDunlin, second pass*
- [`docs/reference/lanes/commons.md`](../reference/lanes/commons.md), the *#4834* paragraph
- PR #4834, the build, and S812's challenge to the audit in its first comment
- `cpl_memory` `p-eta-mean-of-lumps-drifts-later-s812` and `r-commons-rank-and-burndown-eta-sam-2026-12-15`

---

*Authoring check: durable (still true a year out), reusable (peer
sessions/projects benefit), distilled (one concept), self-contained
(frontmatter + opener tell a stranger the claim).*
