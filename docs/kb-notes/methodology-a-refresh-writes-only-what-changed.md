---
title: A refresh writes only what changed
created: 2026-12-29
updated: 2026-12-30
tags: [methodology, supabase, postgres, performance, pipeline-safety]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[docs/program_requirements_harvest_lessons]]"
  - "[[docs/kb-notes/methodology-an-index-is-a-write-path-cost-until-measured]]"
artifacts:
  - kb/_program_requirements_display_apply.py
---

# A refresh writes only what changed

A derived column that carries a build mark makes every row look new at each build. On December 29, 2026 the refresh of `program_requirement_records.display` rewrote all 20,433 programs to show 14 new ones. Each row is about 60 KB, so the rewrite was more than a gigabyte of writes with their log, on a database of 1.6 GB with half a gigabyte of memory. Every page that reads it stood still for almost an hour. Sam's rule: *"no need to overwrite all with same data"*.

**The rule.** Before a bulk write, compare the facts of each row with what stands there, and leave out the build mark, the time and any other field that changes by itself. Write the rows that differ. Print how many were compared, written and left.

**What makes it hold**

- The comparison reads a short fingerprint of each row, never the whole value.
- One heavy job at a time: a load, a recount, a refresh and a site build take turns.
- A small question to the database before and during the run. When it slows, the run slows; when it stops, the run stops.
- A partial run can be started again, and it finds what is already done.

**Signs of the fault:** a run whose count of written rows equals the size of the table; a build mark inside the value that is compared; a refresh that takes as long for one new row as for all of them.

**Measured after the mend (December 30, 2026, UTC).** A stored fingerprint of each row's facts, set by a trigger to empty when the row changes, answers the comparison without opening a large value. The first run for every college filled 20,253 fingerprints and wrote 185 of 20,511 rows in 23 minutes; the next, for 22 new programs, wrote 22 in four minutes. The database kept one active session at each look.
