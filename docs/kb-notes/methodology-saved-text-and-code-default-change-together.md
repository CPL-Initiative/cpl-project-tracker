---
title: A page's saved text and its code default change together
created: 2026-12-12
updated: 2026-12-12
tags: [methodology, cpl-funding, config, curator-text, receipts]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[docs/cpl_funding_lessons]]"
  - "[[methodology-a-saved-setting-is-not-the-effective-value]]"
artifacts:
  - cpl_funding.js
  - kb/receipts/cpl_funding_config_square_wording_2026-12-12_s797.sql
---

# A page's saved text and its code default change together

> **One-sentence summary** — when a page shows a curator's saved text ahead of the code's default, a code change that
> alters what the page draws must also change the saved text, through a guarded receipt applied when the code lands.

## Context

The public funding page drew its minimum conditions as a three-slice pie. Sam asked for a four-part square (S797,
2026-12-12, #4659). The code's default paragraph was easy to update, but the page reads `cpl_funding_config` first, and
three saved strings there still said *numbered pie* and *three minimum conditions*. Changing only the code would have
shipped a square beside words that describe a pie. Lessons: [`cpl_funding_lessons`](../cpl_funding_lessons.md), *S797*.

## The claim

1. **The saved copy wins, so the code default is not what readers see.** Search the saved store for every phrase the
   change makes false, as well as the source.
2. **Change the saved text through a receipt, never a hand edit.** The receipt names the row, its new strings, and a
   guard on the row's `updated_at` as read at drafting time, so a curator edit made since then matches 0 rows and
   stops the write instead of being overwritten (Rule 10).
3. **Time the write with the code.** Put the receipt on the code PR's branch and apply it after the merge, then read
   the strings back. Applied early, the page describes a square while it still draws a pie.
4. **Curator text is the curator's.** Ask before changing it (Sam answered *fine*), and record the answer with the
   receipt.

## When this applies (and when it doesn't)

It applies to any view whose words come from a stored layer over code defaults: the funding page's config text,
Library records, the side menu as data. It does not apply when no saved copy exists, or when the saved text names no
detail the change alters.

## See also

- [`methodology-a-saved-setting-is-not-the-effective-value`](methodology-a-saved-setting-is-not-the-effective-value.md),
  the reverse case: a saved value that the model overrides.
- [`data_write_rollback`](../reference/data_write_rollback.md), the receipt and its undo.
