---
title: "My CPL Stories / the team's story manager — lane state"
created: 2026-12-12
updated: 2026-12-13
tags: [reference, roadmap-lane, library, my-cpl-stories]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
  - "[[library]]"
---

# My CPL Stories / the team's story manager

**What this lane is:** the student stories the CPL Initiative tells (the 37 on the public My CPL Story page and the
funding page's hero), kept in one Supabase table and managed from a COBI tab by the team. Sam owns it; Kristen uses it
most. Split out of the [Library lane](library.md) at S801. Lessons: [`my_cpl_stories_lessons`](../../my_cpl_stories_lessons.md) (S803 on) and [`library_lessons`](../../library_lessons.md),
*S800* and *S801*.

## Status

🔨 **In progress (S803, 2026-12-13): 37 stories live; the manager v2 and its real-view previews live; 12 college logos
filed. A save in the manager does not yet reach the public pages.**

**DECIDED (Sam, 2026-12-12, S801, in session): the manager is a COBI tab behind the team phrase or a magic link.**
*"add it as a cobi view accessible from the side menu to team phrase on majic link only"*. **The PII fields are held:**
*"gray out the pii collecting fields so we can't store data there yet (full name, email)"*; the release form is held
with them. **"Keep Garet":** the MAP website spelling stands; the funding page's story names all match the MAP website.

- **The table (#4676, merged; `.apply` #4683, supabase-migrate run 49038800406):** `cpl_stories` and
  `cpl_stories_history`; RLS `team_pass_ok()` or `is_allowed_reviewer()`; no delete. Checks: `display_name` is a
  first name and a last initial (a suffix such as ", Jr." allowed), and no email anywhere in a row. Live read 23:15Z:
  34 columns, 0 rows. Guard `tests/cpl_stories_schema_test.py`.
- **The seed (#4677 merged; `.apply` #4691 merged, S802):** 37 stories, cohort `cpl-stories-s801@bot`; undo: delete
  where the cohort matches. Live `select count(*)` read 37 at 00:39Z 2026-12-13.
- **The tab (#4679, merged):** `cpl_stories.js`, in the side menu after Library, the held fields disabled.
- **Manager v2 (#4693, merged 02:39Z 2026-12-13; migration `2026-12-13_s802_cpl_stories_photos_logo` applied, run
  49057448817).** Sam's asks of
  2026-12-13, verbatim: *"make the columns sortable / reformat to new style white to blue background and all other
  things like the mock showed, make all fonts on the view the same sans serif style. the mock formatting was nice /
  valencia and a few other photos are not showing / add an enhance photo button to deblur with a slider as to how much
  / upload all the photos from the ppt the same as if I dropped them in as additional photos. for some that were
  zoomed in for our website, i want to use the originals that weren't so zoomed in / Add a filter to select those from
  a certain college. list all our colleges in the filter / Add a checkbox to add or not the smallish college logo to the
  story below the text of the story"*; *"add a keyword search to go right to a record"*; *"use full width of the window
  like all recent views"*; *"include the noncredit campuses noce and sdcce, so 118 colleges"*
  (`r-story-manager-v2-asks-sam-2026-12-13`, `r-story-college-filter-118-sam-2026-12-13`). Built: sortable columns,
  the mock's look in one sans-serif font, full width, a 118-college filter (NOCE and SDCCE included), Find a story,
  a Sharpen slider (`frame.sharpen`), additional photos (`photos` jsonb), deck import from a .pptx read in the browser,
  and a `show_logo` checkbox with a per-college logo upload at `stories/logos/<slug>`.
- **The deck is Sam's to drop:** the 50 MB .pptx exceeds the Drive connector's 10 MB limit
  (`fact-story-deck-over-drive-connector-limit-2026-12-13`); he drops it into *Add photos from the deck* himself.
- **Five stories have no photo at all:** valencia, johnr, matthewh, santiagojr, santiagosr.
- **College logos (S803; #4696, #4700):** Sam (2026-12-13): *"the college logos are on the map cpl landing pages"*.
  `kb/stories/logo_sources.json` lists 12 colleges read from each landing page's `/api/ui-settings/<portal>`;
  `scripts/story_logos_file.py` files add-only (`x-upsert: false`), a receipt per run (`<date>_<run id>.json`) and the
  existence check through `/object/info`. `.github/workflows/story-logos.yml` is dispatch-only, on `main`, in the
  `live-counts` environment (lints (3)'s service-key census requires it), so it has no branch dry run. Run 49069908515
  filed 11 and skipped Chaffey (filed by hand in the tab at 04:12Z); receipt `kb/receipts/story_logos/2026-12-13.json`.
  Live SELECT on `storage.objects` (bucket `cpl-library`, `stories/logos/%`) at 05:10Z: 12 objects.
- **The preview shows the real views (#4699, S803).** Sam, 2026-12-13: *"the cpl story manager site works great! please
  revise the view options to show the actual view of each ... I need to be able to preview how it will really work"* and
  *"match on the manager page the same title font format as the team library, which reflects the current format scheme
  I am using throughout cobi."* The tabs are Team Library hero, Story slide show, Fact Sheet, MAP website, Sources and
  history; each real view is the page itself in a frame at its own width (Desktop 1440, Phone 390), scaled to the panel
  and fed the record. The hero shares `library.js`'s `HERO_CSS` and `HERO_FRAME` (a test fails on drift;
  `tests/library_team_library.test.js` reads `HERO_CSS`); the story view reads `previewStory()` with `?preview=1`
  (`stories_template.html`); the Fact Sheet card runs the Fact Sheet's own renderer and stylesheet. Page and panel
  titles take the Library's Georgia title.
- **The mock** (https://claude.ai/artifact/KpVy7wMJdSxKuZJCKNN1J1) gained the *My CPL Story in MAP* flow board at
  S801; the matthewh and johnr web cards were mislinks and are now unlinked (CPLBrain#989, merged).

**My CPL Stories manager mock (S800, 2026-12-12; https://claude.ai/artifact/KpVy7wMJdSxKuZJCKNN1J1, record `my-cpl-stories-manager-mock`, draft, seen by the team; source `CPLBrain/04-projects/cpl-initiative/my-cpl-stories/`).** Full and short story, a 1 to 5 feature rating, photo framing, the signature chip, names, permission and release fields, and a second board for the public permission page. **DECIDED (Sam, 2026-12-12, in session):** Sam owns it and Kristen uses it most (*"you can list me as owner"*); names follow the MAP website spelling first, then the deck; the feature rating is a number 1 to 5, team only (*"the stars should never be shown to the public"*); the public permission page is held over student PII and stays in the team library (*"that's a line i have to think about crossing"*). The S799 handoff's Sam "hold ruling" was wrong (Sam: *"i don't recall ruling on that"*).

## Next

- **SHIPPED (S804): the sync from `cpl_stories` to the public pages** (#4721, #4728): `scripts/stories_sync.py` and the
  dispatch-only `stories-sync.yml` (`mode=preview` default, `mode=on`). Only a Published row changes a page; a story on
  the page whose row is not Published stays as it is; Hidden or consent Declined/Withdrawn removes it and its photo; a
  new Published row is appended; `photo_path` (private `cpl-library` bucket) replaces the photo as JPEG. It runs
  `build.py` and writes `kb/receipts/stories_sync/<date>_<run>.json`. DECIDED (S804): it changes pages from Published
  rows only, never "Published only", which would have removed 13 stories now on the pages. Preview run 49141331186:
  37 rows (Published 24, Needs a look 11, Draft 2), nothing to carry; `mode=on` not run (a no-op). **NEXT:** the first
  real `mode=on` once a row changes, then a daily schedule.
- **DONE (S807, #4753):** the story slide show draws the college logo. `stories_sync.py` carries a Published row's
  `show_logo` logo from `stories/logos/<slug>` to `library/my-cpl-story/logos/<slug>.png`; the template draws it after the
  college line, `alt=""`. **NEXT:** the one `show_logo` row (Needs a look, live read 02:1xZ Dec 14) shows once it is
  Published and `stories-sync.yml` runs `mode=on`. SVG logos are not fetched (none filed; COBIx's note on #4753).
- **NEXT:** logos by hand in the tab for Cerritos (no landing-page settings) and San Bernardino Valley (its slot holds
  an award graphic).
- **DONE (S807, #4752):** one Barstow in the College filter: `collegeKey()` drops "Community", so *Barstow College*
  counts under the crosswalk's *Barstow Community College*; no two of the 118 names collide (tested).
- **NEXT:** Sam drops the deck into *Add photos from the deck*; photos for the five stories with none.
- The release wording needs the Chancellor's Office's review before any release field opens.
- The public permission page and the held PII fields (full name, email, release form) stay held until Sam decides
  to collect student contact data.
- The Pasadena City College example page is unread (pasadena.edu is off the allowlist).
- Later, from the mock: *Bring in from the MAP website* and the *Shown in* toggles.
