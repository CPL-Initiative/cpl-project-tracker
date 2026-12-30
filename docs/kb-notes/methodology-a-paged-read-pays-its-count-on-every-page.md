---
title: "Methodology — a paged read pays its exact count on every page"
created: 2026-12-30
updated: 2026-12-30
tags: [methodology, database, performance, supabase]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
artifacts:
  - kb/_commons_data_live.py
  - tests/commons_data_live_test.py
related:
  - methodology-a-refresh-writes-only-what-changed.md
  - methodology-index-the-text-a-search-works-out.md
---

# A paged read pays its exact count on every page

**The rule.** A read that walks a large table a thousand rows at a time and asks each page for an exact count makes the database count the whole table on every page. Ask for the count once, before and after, and read each part by a key that has an index.

**The measured case (December 30, 2026, UTC).** The recount of the Commons read the 313,710 rows of the programs' course lists in pages, each with an exact count of the whole table. Six runs made 1,896 page reads and cost the database 204.5 seconds, 34 a run, about 108 thousandths of a second a page. The read now names one college at a time, whose rows an index finds, and counts the whole table twice (#5840). The next two runs made 1,222 small reads in 14.9 seconds and four counts in 2.2: 8 to 10 seconds a run.

**What must stay true.** The old read proved that nothing was missed, because the count and the rows agreed. The new one keeps that proof: the table's count before and after agree, each college's rows equal its own count, and rows of a college outside the list are named with their number.

**The sign to look for.** In `extensions.pg_stat_statements`, one statement with many calls whose mean time hardly changes with the page's offset: the count is the cost, not the rows.

**Where it does not help:** a small table, a read of one page, and a read whose filter has no index.
