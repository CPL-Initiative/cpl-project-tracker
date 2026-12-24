---
title: "Row-auditor rules (§11 phase 1c) — lane state"
created: 2026-08-28
updated: 2026-12-24
tags: [reference, roadmap-lane, auditor]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Row-auditor rules (phase 1c)

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** the rules in `kb/_row_audit.py`, which reads every common course, tags what looks
wrong and scores how ready it is for faculty.

**Kept elsewhere:** what happens to a flagged course is the [discipline lane](discipline-crosslist.md)'s and the
[Commons lane](commons.md)'s; moving the dated reports out of the tree is the [repo size lane](repo-size.md)'s. **History,
closed:** this lane as it stood before the sweep, in [`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- ✅ **Nine of the ten planned rules run every day.** The current counts are `stats.tag_counts` in
  [`kb/row_audit/latest.json`](../../../kb/row_audit/latest.json); read them there, since a count written here goes stale.
- ✅ **The mis-mint the lane was built around is nearly gone:** `subject_collision_signal` read 7,203 before the re-mint and 88 on
  2026-12-24.
- **Not built:** `cluster_title_drift`. It was put last because it would find little until more clusters exist.

## The nine rules

| Tag | What it catches |
|---|---|
| `discipline_title_mismatch` | A title that names another discipline than the one assigned |
| `generic_title_concrete_discipline` | A title too general to support the discipline it carries |
| `top_discipline_disagreement` | A TOP code that points to another discipline; known sibling disciplines are left out |
| `description_discipline_disagreement` | A description that reads as another discipline |
| `subject_collision_signal` | A course minted under a subject that belongs to another discipline |
| `unit_anomaly` | Members whose units are far apart |
| `merge_into_orphan` | A merge that points at a course that does not exist |
| `member_top_divergence` | Members whose TOP codes span two or more broad divisions |
| `subject_discipline_outlier` | A discipline rare among courses under the same local subject code, when a second signal agrees |

## How it works, and the rules on it

- **Two signals agree before a rule suggests a fix.** `subject_discipline_outlier` carries a `suggested_fix`; the rest only tag.
- **A TOP code never decides alone** (CLAUDE.md, Rule 7). The two rules that read it are leads for a person to check.
- **Units never split an identity (Sam, 2026-09-27).** A `unit_anomaly` is a reason to look, never a reason to split.
- **A tag lowers the readiness score** through `TAG_PENALTY_ON_DISCIPLINE` and `TAG_PENALTY_ON_UNITS`. A new rule needs its
  penalty, or a stated reason for none, and a test under `tests/` (`row_audit_*_test.py`).
- **Retired, merged, inactive and one-student-at-a-time courses stay out of every count** (`kb/_flags.py`).

## Next

1. **`cluster_title_drift`:** measure what it would find on today's data before building it. If it finds little, close it here and
   say so.
