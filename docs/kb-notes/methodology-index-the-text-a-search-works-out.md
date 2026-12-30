---
title: Index the text a search works out, not the column it starts from
created: 2026-12-30
updated: 2026-12-30
tags: [methodology, supabase, postgres, performance, search]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[docs/kb-notes/methodology-an-index-is-a-write-path-cost-until-measured]]"
  - "[[docs/reference/lanes/sierra-false-absences]]"
artifacts:
  - kb/migrations/2026-12-30_s880_exhibit_search_indexes.sql
---

# Index the text a search works out, not the column it starts from

A search function that builds its text inside the query (a joined title and subject, a normalized list of courses) works it out again for every row and every word. An index on the plain column does not help, because the question is asked of the worked-out text. On December 30, 2026 the search behind Sierra's exhibit answers took 2.5 seconds for six words over 12,421 rows and was cut at its limit in 23 of 40 calls. Three indexes on the very expressions the function uses brought it to 76 ms, with the same rows in 30 of 30 questions.

**The rule.** Read the function's own text. For each expression it searches, build an index on that expression, letter for letter. Then read the plan: the index must stand in it.

**What makes it hold**

- The functions inside the expression are declared immutable, or the database refuses the index.
- A test compares the index's expression with the function's, so that a later edit of one cannot leave the other behind.
- The same questions are asked before and after on a private copy with the real rows, and compared row by row.
- The time is read again inside a real answer. Alone it was 76 ms; beside the other lookups of one answer, 653 ms.

**Where it does not help:** a word that most rows share, a comparison of every row with every word (rewrite the count first), and a fuzzy match on the whole text.
