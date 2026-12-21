---
title: "UI spec: team views (outline)"
created: 2026-12-19
updated: 2026-12-19
status: outline
tags: [reference, ui, commons, retirement]
---

# UI spec: team views (outline, S845)

The lean spec for views the MAP team works in. Started at P0.3 of the
[Commons views retirement plan](commons_views_retirement_plan.md#7-the-two-specs). Each retirement PR trims the
retired view's lines from [`engineering_ui_practices`](engineering_ui_practices.md) and
[`reference-ui-design-system`](../kb-notes/reference-ui-design-system.md) and moves what survives here. Until a
section is filled, those two files and CLAUDE.md's Presentation rules still govern.

## 1. The list-and-sidebar pattern (`#commons/lists`, the first worked example)

- One list per tab, a sidebar beside it for the open row (Details) or the queue (Curate). Below 900px the sidebar
  stacks under the list.
- Every press in Curate is a save through `CPL_COMMONS_SAVE` (`commons_save.js`); a tab declares an adapter
  (`confirm`, `edit`, `hold`, `read`) that returns rows and never fetches.
- Confirm keeps the item as it stands. A cleaned-up title or a code goes in only through Edit, saved on Save.
- Signed out or phrase-only: the sidebar says a save needs the magic link and shows the sign-in box; no save control.
- A refused save says nothing changed. The row stays to curate.
- Read-back is person-settled: a person's live save outranks any machine row.
- Measured by `npm run a11y commons-lists` (390 and 1440) and `tests/canonical_lists_saves.test.js`.
- Wave 2 PR 8: an ASE certification on `#commons/lists/credentials` shows each college in the sidebar as Lists credit, Likely match, or No answer yet. Old `#commons/ase` bookmarks rewrite to that list.

## 2. Sections to fill as views retire

- Bottom bars and the views they open (from the Commons rules in CLAUDE.md).
- Tables: widths, frozen top rows, sort.
- AI Assist: grouping, the lightning round, Copy prompt (P0.4).
- Controls: underlined words, the one filled next step.
