---
title: "Roadmap lanes — how the pointer index and the lane files divide"
created: 2026-09-09
updated: 2026-09-09
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
---

# Roadmap lanes

The Roadmap ([`roadmap.md`](../roadmap.md), moved from `CLAUDE.md` §11 in S844) is a POINTER INDEX; each lane's current truth lives in a file
here. At checkpoint you update the LANE FILE, and touch the Roadmap row only when
the lane's STATE changes.

## ⚠️ A NEEDS-SAM marker here is ALSO an item on the standing sheet

Sam, 2026-09-22: *"Always give me a decision sheet for any outstanding items for
me..."* — so an ask is not delivered by sitting in a lane file. When he said it,
the open asks sat in **eleven** lane files and exactly **one** had reached §11.

The open-asks builder, in the private vault since 2026-10-06
(`CPLBrain/decision-sheets/_build_open_asks_decision_sheet.py`, Sam's call 9), gathers
them into the standing sheet (sources in `CPLBrain/decision-sheets/open-asks/`; the
current link is in `CLAUDE.md` §11) and **refuses to build** while a lane carries a NEEDS-SAM marker that no item
covers and no `NO_OPEN_ASK` reason dismisses. So:

- **Writing NEEDS SAM in a lane breaks the build** until the ask gets a card —
  which is the point. The marker is a claim on his attention; the sheet is how it
  reaches him.
- **Answering one means editing both** — the lane file states current truth, the
  sheet stops asking.
- The card needs what a scan cannot produce: the ask in plain words, the measured
  context, a proposal, and how the proposal could be wrong. Mechanics:
  `CPLBrain/decision-sheets/decision_sheets.md`.

## Why hand-grepping the roadmap for retirable lanes is banned

⚠️ **It has been wrong every single time it was tried.** Session 206 called five
rows retirable-with-no-judgment-calls; four carried an explicit open-work list in
their own text. Session 208 then mis-grepped it three more times in ONE run —
anchoring to line-start (0 hits), searching `NEXT` and missing `Next:`, and
requiring a trailing colon and missing bare `BLOCKED` — each producing a
confident, plausible, wrong list.

`lane_retirement_signal` in `kb/_docs_audit.py` runs the test over every lane
file with a vocabulary measured from the live corpus, and is fail-safe: it names
lanes whose own text claims no open work and deliberately never says "retire
this". Read the ones it names.

## Retiring a lane

Completed rows through S32 are in [`docs/roadmap_archive.md`](../../roadmap_archive.md).
A lane that has shipped and is stable — **no NEXT, no NEEDS SAM, no BLOCKED in
its own text** — moves verbatim to
[`docs/reference/finished_workstreams.md`](../finished_workstreams.md) and its
row leaves the Roadmap table (`docs/reference/roadmap.md`).


## Moved from CLAUDE.md (S760, 2026-12-01)

Verbatim, as `CLAUDE.md` carried it until S760 trimmed it under its 60,000-byte budget. `CLAUDE.md` keeps the
short rule and a link here.

### The lane-file and retirement notes as CLAUDE.md carried them

> **A lane file states current truth, not a log.** When a finding contradicts
> it, **delete the superseded text**; never prefix `*Prior:*`. The cost of
> stacking is not bloat but contradiction, and no reading order fixes one
> inside a single document. `stacked_roadmap_cell` guards both surfaces.
>
> **Retiring a lane: do not grep for it** — `lane_retirement_signal` already
> ran that test and names the candidates; hand-grepping has been wrong every
> time. [`lanes/README.md`](docs/reference/lanes/README.md).
