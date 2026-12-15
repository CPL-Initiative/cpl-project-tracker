---
title: A sandboxed frame is fitted to its page by message, exact first and growth-only after
created: 2026-12-15
updated: 2026-12-15
tags: [methodology, ui, iframe, library]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[library_lessons]]"
  - "[[methodology-check-a-page-inside-every-frame-that-embeds-it]]"
artifacts:
  - library.js
  - tests/library_one_scroll.test.js
---

# A sandboxed frame is fitted to its page by message, exact first and growth-only after

> **One-sentence summary** — to show a sandboxed page at its full length, let a small script inside it post its
> height to the parent, take the first answer exactly, and after that accept only growth, so a page whose height
> follows its window can never start a shrink-and-grow loop.

## Context

The Library shows a draft in a sandboxed `srcdoc` frame. Inside a page that already scrolls, the frame's own scroll
bar made four bars on one screen, and a teammate could not find where to scroll (S818; Sam: *"i like seeing the whole
draft"*). The parent cannot measure a sandboxed frame's document, so the frame has to say how tall it is.

## The claim

1. **The page reports; the parent sets.** A script appended before `</body>` posts `{type, h}` to `window.parent`;
   the parent checks `e.source` is that frame's `contentWindow` and sets the frame's height. Nothing else is trusted.
2. **Exact first, growth-only after.** The first report (on load, and again when the parent asks after the frame
   widens) is the page's exact height, which may be shorter than the frame. Every later report, from a
   `ResizeObserver` on the body, is sent only when the page overflows and is taller than the last report. A page that
   fills its window (`min-height:100vh`, a sticky footer) would otherwise grow with each fit and shrink with each
   measure, forever.
3. **Bound it anyway.** Clamp the height (a floor and a ceiling), cap the number of fits per page, and ignore a
   shrink of a few pixels after a repaint.
4. **Keep the fitted height for the visit.** Store it by the content's id; a repaint makes a new frame, and giving it
   the stored height at once keeps the page's scroll place.
5. **In-page links now move the parent.** With no inner scroll, a `#anchor` click inside the frame posts the target's
   offset and the parent scrolls the window, below any sticky header.

## How we got here

#4878 (S818): a mock on a real record (Module 3.3, about 30,000px) settled the design in one round; checked in a real
browser for wheel scrolling, contents links, a repaint and no page errors. Guard `tests/library_one_scroll.test.js`.

## When this applies (and when it doesn't)

Any frame whose content the parent cannot read: `sandbox` without `allow-same-origin`, or another origin. A
same-origin frame can be measured directly. A page whose content must stay contained (a chat, a map) keeps its own
scroll bar.

## See also

- [`methodology-check-a-page-inside-every-frame-that-embeds-it`](methodology-check-a-page-inside-every-frame-that-embeds-it.md)
- [`library_lessons`](../library_lessons.md), *S818*
