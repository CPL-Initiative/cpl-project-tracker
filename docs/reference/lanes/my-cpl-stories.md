---
title: "My CPL Stories / the team's story manager — lane state"
created: 2026-12-12
updated: 2026-12-24
tags: [reference, roadmap-lane, library, my-cpl-stories]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
  - "[[library]]"
---

# My CPL Stories / the team's story manager

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
lessons section elsewhere. **What the lane is:** the student stories the CPL Initiative tells on the public story page, the
page heroes and the Fact Sheet, kept in the Supabase table `cpl_stories` and managed by the team from a COBI tab. Sam owns
it; Kristen uses it most and loads new stories there before anywhere else (Sam, 2026-12-16).

**History, closed:** [`my_cpl_stories_lessons`](../../my_cpl_stories_lessons.md) (S803 to S848),
[`library_lessons`](../../library_lessons.md) *S800* to *S802*, and this lane as it stood before the sweep in
[`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

<<<<<<< HEAD
🔨 **In progress. Live read, 2026-12-24:** 42 stories, 38 Published and on the public pages, 4 Draft; 2 have their permission
recorded and 40 read *Not recorded* (the permission field, not publishing). Sam, 2026-12-24: all but a couple should be
published to every view. John R., David, John S. and Garet had gone back to Draft when they were edited, and were published
again that day (sync run 51636270237).
=======
🔨 **In progress. Live read, 2026-12-24:** 42 stories, 34 Published and 8 Draft, all placed in one order; 2 have crops; 2 have
their permission recorded and 40 read *Not recorded*. The public pages hold 38 (the last sync that wrote, run 50878031506,
2026-12-21): a public story whose row went back to Draft stays up.
>>>>>>> origin/main

## How it works

- **The path:** a save in the manager (`cpl_stories.js`) calls `stories-sync-now`, which starts `stories-sync.yml`;
  `scripts/stories_sync.py` writes `scripts/innovation_showcase/stories.json`, rebuilds the pages and leaves a receipt in
  `kb/receipts/stories_sync/`. *Refresh now* starts the same run. The hourly schedule is only a backstop; it rarely fires.
- **What reaches the public:** a new story needs Published. A story already public takes its saved words whatever its
  status, except that a blank headline or story on a row not Published keeps the page's words. Only Hidden, or consent
  Declined or Withdrawn, takes a story down.
- **One order** for every view (`display_order`, the Order view).
- **One hero** (`library/story_hero.js`) on every public view that has one, with the shared text curve; the manager's preview
  draws the funding hero at 1440px, scaled.
- **A crop per view** (`crops`): hero desktop 1.55 and phone 1.83, slide show 0.9 and 1.79, Fact Sheet 4:3, MAP website 3:1.
  The focus point starts each view's crop and stays in frame when a screen changes the shape. The Fact Sheet and MAP website
  crops are preview only, since those cards draw from MAP's own site.
- **Organization and audiences** are stored (the list grows in `cpl_story_audiences`) and are not synced, because no public
  view reads them (`d-stories-sync-skips-organization-audiences-s840`, Sam's to revise).
- **New stories on the MAP website:** `scripts/stories_from_map_website.js` compares the two and writes nothing.

## Sam's rulings in force

- **Access:** a COBI side-menu tab, behind the team phrase or a magic link only.
- **Student data is held.** Full name, email and the release form stay gray; the public permission page stays in the team
  library (*"that's a line i have to think about crossing"*). The table refuses a surname or an email. The release wording
  also needs the Chancellor's Office's review.
- **Names** follow the MAP website's spelling, then the deck. *"Keep Garet."*
- **The 1 to 5 rating is team only** (*"the stars should never be shown to the public"*).
- **Photos:** no circle or oval, no faded edge on a person; the college logo sits under the headline.
- **The preview shows what the public gets**, one type at a time: hero header, slide show, website, fact sheet.
- **Save and Publish each say when they are done**, beside the button.
<<<<<<< HEAD
- **The closing face is Valencia** (Sam, 2026-12-24).
=======
>>>>>>> origin/main

## What we learned

- **A sync changes a page only where the table has spoken.** "Published only" would have removed 13 public stories.
- **The act starts its own consequence.** A schedule is not a trigger.
- **A button that calls a deployed function is not done until one live press succeeds.** Refresh now failed for three days
  behind a passing test.
- **A test of curated content reads the content's own file.** A test that names a story, a count or a face fails `main` on a
  person's next save.
- **A rule that returns an edited story to Draft must list which fields are edits.** The logo box once sent 26 to Draft.
- **A guard on one column says nothing about prose.** Full names were found inside `full_story`; check the builder's output.
- **A new photo needs its framing measured again.** Turn it upright by its orientation tag first, and drop the old framing
  only once the new photo is written.
- **Put a control beside the thing it changes.** Below the fold it reads as broken.
- **A handoff's "Sam ruled" needs his words or a row.** The S799 hold was never his.

## Next

<<<<<<< HEAD
- **Sam:** the 50 MB deck into *Add
  photos from the deck*, if better photos are wanted (all 42 have one); a look at Santiago's hero upright.
- **The team:** the 40 permissions; the 4 Drafts, the MAP website's newer stories (Jeremiah R., Daisy M.,
=======
- **Sam:** whether Valencia or Rocio is the closing face (both are marked in the public file); the 50 MB deck into *Add
  photos from the deck*, if better photos are wanted (all 42 have one); a look at Santiago's hero upright.
- **The team:** the 40 permissions; the 8 Drafts, four of them the MAP website's newer stories (Jeremiah R., Daisy M.,
>>>>>>> origin/main
  Celeste L., Markus B.), which need a headline, a short story and a permission; crops for more stories; logos by hand for
  Cerritos and San Bernardino Valley.
- **A session, small:** remove the HTTP 400 fallback in `scripts/stories_sync.py` (`OPTIONAL_COLS`), whose migrations have
  all applied; it now hides a real error.
- **Later:** the *Shown in* toggles; audiences on a public view; My CPL Story inside the MAP platform when Sam says ready.
