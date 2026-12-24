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

- ✅ **Nine rules run every day.** The current counts are `stats.tag_counts` in
  [`kb/row_audit/latest.json`](../../../kb/row_audit/latest.json); read them there, since a count written here goes stale.
- ✅ **The mis-mint the lane was built around is nearly gone:** `subject_collision_signal` read 7,203 before the re-mint and 88 on
  2026-12-24.
- ✅ **The tenth rule, `cluster_title_drift`, is closed without being built (Sky 875, 2026-12-24).** It would tag a course whose title
  shares no word with most of its members' titles. Of 7,995 courses with three or more members, 28 fail that test. Ten are C-ID or
  CCN courses, whose titles are the state's, and six are ESL or work experience, which hold many titles on purpose. Twelve are left,
  too few for a daily rule. *Next* lists them, with nineteen near misses.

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

1. **Read 31 common courses whose members look mixed,** and split or re-home what is wrong. In each, at least a quarter of the
   members share no word with the course title. Two examples: COMP M1016 (*Advanced Data Structures &
   Algorithms in Python*) holds *Advanced Java Programming* courses, and DENT M1094 (*Contemporary Dental Materials*) holds
   *Periodontics*. The splits go through the re-mint playbook (Rule 7).
   - Most members differ (12): KINE M1048, KINE M1669, INDT M1152, REAL M1021, MUSI M1477, BSOT M1257, COMP M1016, AGAS M1012,
     CRIM M1072, CRIM M1371, DENT M1094, NRSR M1289.
   - A quarter to a half differ (19): ATHL M1263, FLTA M1003, FTVE M1054, IDST M1096, MACH M1050, CRIM M1093, INDT M1090,
     KINE M1504, COUN M1027, ENGL M1175, INDT M1126, FASH M1012, AUTO M1259, AUTO M1319, ELEC M9063, FASH M1124, INDT M1123,
     KINE M1099, FIRE M1085.
2. **How it was measured:** `unified_courses_index.js` against `unified_courses_members.js`; two titles agree when a word longer than
   two letters matches on its first four letters, after dropping words such as *introduction* and *advanced*. An abbreviated title can
   read as a mismatch, so each is a lead for a person.
