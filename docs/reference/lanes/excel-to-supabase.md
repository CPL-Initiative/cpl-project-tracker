---
title: "Excel→Supabase Phase 2-4 — lane state"
created: 2026-08-28
updated: 2026-12-24
tags: [reference, roadmap-lane, excel-to-supabase]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Excel→Supabase Phase 2-4

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** retire the master workbook, `CPL_Initiative_Project_List_v3.xlsx`; Supabase is the
record.

**Kept elsewhere:** the editor of goals and sub-activities is the [annual goals lane](workplan-annual-goals.md)'s; the budget
ledger is the [funding lane](implementation-funding.md)'s; taking spreadsheets out of the tree is the
[repo size lane](repo-size.md)'s. **History, closed:** [`excel_to_supabase_lessons`](../../excel_to_supabase_lessons.md), the
[final scope](../../kb-notes/excel-retirement-final-scope.md), and this lane as it stood before the sweep, in
[`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- ✅ **Projects, yearly goals, budget lines, personnel and the dashboard's settings come from Supabase or
  `kb/dashboard_config.json`.** Each Supabase read falls back to a daily snapshot in `kb/`, then to the workbook.
- ✅ **The workbook is frozen.** On 2026-12-24 it was byte for byte the copy archived 2026-05-28.
- 🔨 **The generator still opens it on every run** and stops if it is missing. What it still takes from it:

| Reader | What reaches a page |
|---|---|
| `read_update_log` | The older notes under *Show all* on the project cards, and in the Word reports |
| `read_budget_plan` | The averages under the budget (staff, COLA, indirect rate, platform maintenance), as planned in March 2026 |
| `read_projects` | Nothing on a normal day; the last fallback for projects and their goals |
| `archive_updates_to_log` | Nothing; the last code that can write the workbook |

- ⚠️ **Seven project cards list another project's notes** (found 2026-12-24). The July 21 reorg renumbered the projects and the
  workbook kept the old numbers, so 4.2 Apprenticeship Sprint lists the notes of Strategic Partnerships. The notes are filed under
  today's numbers in #5410; the generator does not read that file yet.
- ⚠️ **The last fallback is now a wrong answer.** If Supabase and a snapshot both failed, the page would show May's projects under
  May's numbers.

## Decided

- **P3, the update history, is a frozen file (Sky 875, 2026-12-24; Sam's to revise).** Sam set the choice aside on 2026-06-01:
  a snapshot, retiring it, or a Supabase log. The snapshot keeps the notes and needs no new table. New updates already live in
  `item_updates`.
- **The two seed jobs are retired (Sky 875, #5409).** They ran once, in May. A run today would have put May's rows back over
  `projects` and `workplan_goals`.
- **A blank goal is `NULL` and a real 0 is 0** in `workplan_goals` (#211), so a report never prints a target nobody set.

## What we learned

- **Read who uses a value before moving it.** The fifteen `D.*` rows and most of the settings had no reader, so they were deleted
  ([note](../../kb-notes/methodology-verify-consumer-before-migrating.md)).
- **Render twice from the same page, old source and new, and compare.** That is the proof for a change of source.
- **A frozen copy goes wrong when its keys move.** Renumbering touched every table and missed the workbook. A re-key lists the
  files that hold the old numbers too ([note](../../kb-notes/methodology-rekey-every-id-keyed-artifact.md)).
- **Remove a one-time loader once it has run.** It turns into a way to undo everything entered since.

## Next

1. **Make the generator read `kb/reference/project_note_history.json`** and delete `archive_updates_to_log` (#5410 holds the file
   and the two steps). Sam said yes to the generator edit, 2026-12-25. A session whose privacy check refuses commands naming the
   generator stops there and tells him.
2. **Move the budget averages** and their year labels into `kb/dashboard_config.json`, dated March 2026. Ask first whether the page
   should still show them.
3. **Drop the workbook fallback:** if Supabase and the snapshot both fail, stop the run and keep yesterday's page.
4. **Then delete the workbook,** its two archive copies, and the checks that only compare against it (`kb/_seed_projects.py`,
   `kb/_seed_workplan_goals.py`, `kb/_validate_projects.py`, `kb/_validate_workplan_goals.py`, `kb/_test_projects_parity.py`). Its Positions
   sheet lists salaries by job title in a public repository, one more reason to finish; git history keeps a copy until the history
   rewrite in the repo size lane.
