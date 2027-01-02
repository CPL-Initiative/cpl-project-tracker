---
title: "Admin tab / the side menu as data — lane state"
created: 2026-08-28
updated: 2027-01-02
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Admin tab / the side menu as data

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** one place to manage the COBI side menu (order, grouping, names, which sites show an item, who sees
it), beside what actually protects each tab.

**Kept elsewhere:** which phrase opens which site, the Finance phrase included, is
[`org-phrase-scope-auth`](org-phrase-scope-auth.md)'s. The why of the design is
[`adr-the-side-menu-as-an-overlay-over-code-defaults`](../../kb-notes/adr-the-side-menu-as-an-overlay-over-code-defaults.md). The Library list and
the funding approvers sit on this tab and belong to [`library`](library.md) and the CSM Workspace
([`csm_workspace_lessons`](../../csm_workspace_lessons.md)). **History, closed:** [`admin_tab_lessons`](../../admin_tab_lessons.md), and this lane as
it stood before the sweep, in [`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- ✅ **The side menu no longer shows; its list does the same work behind COBI's new front** (#5701, live since 4:12 PM PT, December 28;
  [plan](../../plans/cobi_front_end_live_build.md)). The menu is words across the header, and each opens its views. It reads `nav.cpl-tabs`, which
  stays in the page, hidden, so the order, groups, names, hidden views and *Seen by* saved here still hold. A new view shows there by itself, and
  its one-line description goes in `LINES` in `cobi_front.js`. The side menu itself is at `?front=old` until January 4, 2027 at least; retiring it
  keeps that list in the page or moves it to data.
- ✅ **Live and in use.** The menu is built from code, then `cobi_nav` arranges it. Read live 2026-12-25: 56 rows, 7 of them categories, 9
  hidden. Sam last saved it on 2026-11-01. Anyone may read the table; only a reviewer may write it.
- ✅ **My CPL Stories is off the visitors' menu** (2026-12-25, #5440). Anyone with a team phrase or a sign-in link still sees it, checked on the page
  both ways. The CSM Workspace has no row, on purpose, because a signed-out teammate asks for access there.
- ✅ **Admin sits in the Settings category,** the first item the old lane was waiting for.
- **Front page, first on the tab since 2026-12-30,** chooses what COBI's front shows under *On view* and in what order
  ([plan](../../plans/cobi_front_end_live_build.md)). It is one row of `cobi_nav` that is no menu item: kind `tab`, key `front-page`, the views in
  `orgs`. The same people may save it, the same log keeps it, and a save of the menu and *Start over* both leave it alone. *More places* offers
  the views whose *Seen by* is Everyone, then those for people who are signed in, marked *Team*; the front skips a view for a reader who may not
  open it. A view that needs a sign-in link, or is off the menu, is not offered.
- **This week in the colleges stands in the header's right third** (Sam, January 1, 2027), one sentence at a time, seven seconds each, with the
  colleges it names lit on the range and *Next*, *Pause* and *See all* under it. At 900 pixels and below it stands under the figures. The section
  below the figures is gone; the daily file, `kb/status/front_week.json`, is the same. A new word in `cobi_front.js` takes its blue from `LINK`.
- **Under *On view*, each name stands above its picture, and CPL Pathways' card turns through six featured programs** (Sam, January 1, 2027; #6211, looked at live), eight
  seconds each, with *Next*, *Pause* and *All pathways* under it. The six are `FEATURED` in `cobi_front.js`, and `tests/front_files.test.js` holds them to
  CPL Pathways' own lists. When a page on the wall changes its look, `node prototype/cobi_front/wall_pictures.js` takes its picture again.
- **Later, in the same place: a CPL coordinator of the week,** with a picture and a short bio the coordinator sends in (Sam: *"not yet, of course"*).
- **On the tab today:** Front page, Arrange the menu, every menu item and what protects it, Blast Radius, the live-session banner, the Public Library list and
  the funding approvers.
- **Three tabs read *Not checked*,** down from five: Activities, Military Partnerships and *Exhibits, Credit Recs, Adoption*. Every public table has row
  security on.
- **Five rows name tabs that are gone** (`canonical-subj4`, `chatbot`, `cr-reference`, `knowledge-base`, `unified-courses`). They change nothing.

## Decided (Sam)

- **One place for the menu** (2026-08-14): *"I want to make the COBI side menu items rearrangeable by drag and drop from a single place where I can
  manage the org where they appear, hierarchy, naming, visibility, and access."*
- **What the front highlights is chosen here** (2026-12-30): *"can you also give me a way to adjust what I want to highlight on the view ... maybe
  on the Admin tab would be the best place to control those features?"*
- **Blast Radius is on the tab** (2026-08-30): *"yes, blast away"*.
- **One line per item, not bold** (2026-09-30): *"clean up the Cobi side menu so it doesn't wrap and isn't bold font."* The width is one token,
  `--rail-w`; widen it before letting a label wrap.
- **Off the menu:** the course list, since *"SkyView alone"* covers it (2026-10-18), and My College (2026-10-22). Catalog Commons reads **CPL
  Commons** (2026-11-02).

## What we learned

- **The saved arrangement never decides whether there is a menu.** Offline, an error, bad rows or a broken cache each leave the menu the code
  ships.
- **Hiding is not protecting.** A menu setting changes who sees an item; row security decides who can read the data. The tab shows both in one row.
- **The locks live in code, on three lists** (`nav_overlay.js`): Admin and the Dashboard are never hidden, and the Dashboard is never narrowed or
  put in a category. The test for each is what the viewer could not undo.
- **A new tab shows to everyone until a `cobi_nav` row narrows it.** The First Light tab got its row the day it shipped
  (`kb/receipts/cobi_nav_first_light_magic_link_2026-11-12_s642.sql`).
- **A manager must show everything it manages**
  ([note](../../kb-notes/methodology-a-manager-must-show-everything-it-manages.md)), and a save must carry back what it did not touch: many rows
  posted together are one insert over all their keys
  ([note](../../kb-notes/methodology-a-bulk-post-is-one-statement-over-the-union-of-its-keys.md)).
- **A migration that adds a `cobi_nav` row names `cobi_nav_log` too.** A trigger writes the menu's history there, and the safety nets undo a file
  that does not declare it: #5433 was undone, #5440 ran. `tests/migration_declared_rows_test.py` checks for it.
- **`plan()` still lists an item the viewer may not see,** under `audienceHidden`; the code that draws the menu hides it. Test the page, not the list.
- **What a tab reads comes from `kb/dependency_map.json`,** never from a second scan. Name each table in full beside its method, or the map cannot
  see the write.

## Next

1. **The sites as a table is not built.** `cobi_orgs.js` holds the list, and nothing waits on it. Build it when a site changes often enough to need
   it.
