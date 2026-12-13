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
most. Split out of the [Library lane](library.md) at S801. Lessons: [`library_lessons`](../../library_lessons.md),
*S800* and *S801*.

## Status

🔨 **In progress (S802, 2026-12-13): 37 stories live; the manager v2 waits on `main`.**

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
- **Manager v2 (#4693, S802; COBIx No blockers on fda41e64, ready, waits on #4694 turning `main` green).** Sam's asks of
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
  and a `show_logo` checkbox with a per-college logo upload at `stories/logos/<slug>`. Migration
  `2026-12-13_s802_cpl_stories_photos_logo` applies after the merge.
- **The deck is Sam's to drop:** the 50 MB .pptx exceeds the Drive connector's 10 MB limit
  (`fact-story-deck-over-drive-connector-limit-2026-12-13`); he drops it into *Add photos from the deck* himself.
- **Five stories have no photo at all:** valencia, johnr, matthewh, santiagojr, santiagosr.
- **College logos:** Sam (2026-12-13): *"the college logos are on the map cpl landing pages"*
  (`https://cpl-landing-pages-eight.vercel.app/<college>`, data from the MAP college landing API on
  azurewebsites.net). Both hosts were added to the environment, but the session's auto-mode check refused the fetch.
- **The mock** (https://claude.ai/artifact/KpVy7wMJdSxKuZJCKNN1J1) gained the *My CPL Story in MAP* flow board at
  S801; the matthewh and johnr web cards were mislinks and are now unlinked (CPLBrain#989, merged).

**My CPL Stories manager mock (S800, 2026-12-12; https://claude.ai/artifact/KpVy7wMJdSxKuZJCKNN1J1, record `my-cpl-stories-manager-mock`, draft, seen by the team; source `CPLBrain/04-projects/cpl-initiative/my-cpl-stories/`).** Full and short story, a 1 to 5 feature rating, photo framing, the signature chip, names, permission and release fields, and a second board for the public permission page. **DECIDED (Sam, 2026-12-12, in session):** Sam owns it and Kristen uses it most (*"you can list me as owner"*); names follow the MAP website spelling first, then the deck; the feature rating is a number 1 to 5, team only (*"the stars should never be shown to the public"*); the public permission page is held over student PII and stays in the team library (*"that's a line i have to think about crossing"*). The S799 handoff's Sam "hold ruling" was wrong (Sam: *"i don't recall ruling on that"*).

## Next

- **NEXT:** #4693 merges once #4694 turns `main` green; then a live select of `photos` and `show_logo` on
  `cpl_stories` on the receipt, and tell Sam to drop the deck into *Add photos from the deck*.
- **NEXT (S803):** the logo filer is built: `scripts/story_logos_file.py`, `.github/workflows/story-logos.yml`, sources `kb/stories/logo_sources.json` (12 colleges, read from each landing page's `/api/ui-settings/<portal>`; the images sit on mappingarticulatedpathways.azurewebsites.net, which the sandbox cannot reach). Once its PR merges, dispatch Story logos on `main` and read the receipt in `kb/receipts/story_logos/`. Cerritos has no landing-page settings; San Bernardino Valley's slot holds an award graphic: both by hand in the tab.
- **DONE (S803, live 2026-12-13):** Story logos run 49069908515 on main filed 11 and skipped Chaffey (a PNG filed by hand in the tab at 04:12Z); receipt `kb/receipts/story_logos/2026-12-13.json`. Live SELECT on `storage.objects` (bucket `cpl-library`, `stories/logos/%`) at 05:10Z: 12 objects, Chaffey's 04:12Z and eleven 05:07Z. Still by hand: Cerritos and San Bernardino Valley. Follow-up (COBIx's notes on #4696): a receipt per run (`<date>_<run id>.json`) and the existence check through `/object/info`.
- One name for Barstow: the story says *Barstow College*, the tab's crosswalk list *Barstow Community College*, so the College filter shows it twice.
- **The preview shows the real views (S803, 2026-12-13).** Sam: *"the cpl story manager site works great! please revise
  the view options to show the actual view of each ... I need to be able to preview how it will really work"* and *"match
  on the manager page the same title font format as the team library, which reflects the current format scheme I am
  using throughout cobi."* Built: the tabs are Team Library hero, Story slide show, Fact Sheet, MAP website, Sources and
  history; each real view is the page itself in a frame at its own width (Desktop 1440, Phone 390), scaled to the panel
  and fed the record. The hero copies `library.js`'s `HERO_CSS` and `HERO_FRAME` (a test fails on drift); the story view
  reads `previewStory()` with `?preview=1` (`stories_template.html`); the Fact Sheet card runs the Fact Sheet's own
  renderer and stylesheet on the MAP website card's words. The page and panel titles take the Library's Georgia title.
- **FOUND (S803): a save in the manager does not reach the public pages.** The Team Library hero, the funding hero and
  the story view read `scripts/innovation_showcase/stories.json`; nothing carries `cpl_stories` there, so *Publish* changes
  the record only. The preview says so. **NEXT:** a sync from `cpl_stories` to `stories.json` (and its photos), and the
  college logo drawn by a real view (none draws it today).
- Photos for the five stories with none.
- The release wording needs the Chancellor's Office's review before any release field opens.
- The public permission page and the held PII fields (full name, email, release form) stay held until Sam decides
  to collect student contact data.
- The Pasadena City College example page is unread (pasadena.edu is off the allowlist).
- Later, from the mock: *Bring in from the MAP website* and the *Shown in* toggles.
