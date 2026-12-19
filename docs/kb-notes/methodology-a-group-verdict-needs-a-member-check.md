---
title: "A group verdict needs a member check before a whole-group move"
created: 2026-12-19
updated: 2026-12-19
tags: [methodology, remint, mid, discipline, data-quality, mis-mint]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[subject_discipline_cleanup_lessons]]"
  - "[[methodology-top-is-a-last-in-line-signal]]"
artifacts:
  - kb/_misfile_remint_dryrun.py
  - kb/remint_dryrun/s843_member_check.json
---

# A group verdict needs a member check before a whole-group move

**Rule.** When a sweep flags a group (an M-ID, a cluster, a card) as misfiled from the group's own title or description, read every member before moving the group whole. Members that agree move together; a group whose members disagree is held and split.

**Why.** A group's title is one member's title. In the S843 re-mint, 19 of 144 strong moves (13%) held courses from different subjects under one number, and 2 more pointed at the wrong subject. Moving them whole would have refiled most of their courses wrongly a second time.

**How.** Give each planned move a member verdict (agree, mixed, wrong target) in a committed file the dry run reads, so held groups leave the allocation before new ids are chosen. Read members from the file that holds every cluster (for M-IDs, `unified_courses_members.js`), never from a list that covers only the first mint.
