---
title: A long reference page is read at the passage the question names
created: 2026-12-09
updated: 2026-12-09
tags: [methodology, retrieval, sierra, library, silent-failure, pitfall]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[docs/kb-notes/methodology-a-retrieval-miss-and-a-data-gap-look-identical]]"
  - "[[docs/kb-notes/methodology-a-summary-field-can-be-a-retrieval-gate]]"
  - "[[docs/cpl_assistant_lessons]]"
artifacts:
  - chatbox/supabase/functions/cpl-chat/index.ts (libraryCut and the library page-text fallback, #4462)
  - docs/reference/lanes/sierra-retrieval-corpus.md
---

# A long reference page is read at the passage the question names

> **One-sentence summary** — when a page is longer than the model's budget for it, a cut that keeps only its opening
> and end drops the middle, which is where a long list keeps most of its entries; keep the passage that holds the
> question's own words, and let those words find the page when its labels do not.

## Context

On 2026-12-09 Sam asked Sierra, on the public ELL Healthcare Pathways page and as a student at Los Angeles Regional
Adult Education Consortium, where to get college credit. She answered that she had no credential to match. The page
held the answer: that consortium's card sits near character 37,400 of a 67,495-character page. Story:
[`cpl_assistant_lessons`](../cpl_assistant_lessons.md), *S787*.

## The claim

Two silent gaps stack on a long reference page, and each looks like a data gap from outside.

### A fixed opening-and-end cut drops the entries a question names

A list page (one card per college, consortium or program) puts most of its entries in the middle. A cut that keeps the
opening and the end, sized to the budget, keeps the introduction and the closing notes and drops the entry the
reader asked about. Keep three parts instead: the opening (what the page is), the passage around the question's own
words, and the end. The S787 split is 40%, 35% and 25% of the same budget.

### A page whose labels are empty is found only by its text

Matching a question to a page by its title and topic labels finds nothing when the question names an entry, not the
page, and the labels are empty. When no page matches by its labels, match a hosted page by its text, on the
question's longest distinctive run of words (three or more words, at least two distinct), so a common word does not
pull in every page.

## How we got here

#4462 (`00224e05`) added both: the page-text fallback runs only when no piece matched by its labels, and `libraryCut`
keeps the opening, the passage and the end. Adding topic labels to the record was the other fix, and it is a person's
press in the Library tab; the labels help, but a page should not depend on someone remembering to type every entry it
holds.

## When this applies (and when it doesn't)

It applies to any assistant that hands a model a capped slice of a long, list-shaped page. It does not replace a real
index: a page with hundreds of entries the question can name belongs in a table the assistant queries. A short page
that fits the budget needs neither change.

## See also

- [`methodology-a-retrieval-miss-and-a-data-gap-look-identical`](methodology-a-retrieval-miss-and-a-data-gap-look-identical.md)
- [`methodology-a-summary-field-can-be-a-retrieval-gate`](methodology-a-summary-field-can-be-a-retrieval-gate.md)
- [Sierra retrieval lane](../reference/lanes/sierra-retrieval-corpus.md)
