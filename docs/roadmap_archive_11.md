---
title: CPL Project Tracker — Roadmap Archive, part 11
date: 2026-12-24
tags: [archive, roadmap, project-memory, session-history]
related:
  - docs/roadmap_archive_10.md (part 10, near the 150 KB archive budget)
status: archive
---

# Roadmap Archive, part 11

Opened on 2026-12-24 (S873, the memory sweep) because part 10 was near the 150 KB archive budget. Text here moved
verbatim from the file it names; only its links were re-pointed to work from here.

## Moved from lanes/my-cpl-stories.md (S873 memory sweep)

### My CPL Stories / the team's story manager

**What this lane is:** the student stories the CPL Initiative tells (the 37 on the public My CPL Story page and the
funding page's hero), kept in one Supabase table and managed from a COBI tab by the team. Sam owns it; Kristen uses it
most. Split out of the [Library lane](reference/lanes/library.md) at S801. Lessons: [`my_cpl_stories_lessons`](my_cpl_stories_lessons.md) (S803 on) and [`library_lessons`](library_lessons.md),
*S800* and *S801*.

### Status

🔨 **In progress (S839, 2026-12-18): each story now carries a crop per view, an Organization and its Audiences (#5085, #5092); all 37 original rows read Published and on the public pages;**
a save in the manager now starts the sync itself (#4853), and the story hero is one shared component on every public
view with a hero (#4855). Valencia P. is Published with her consent recorded; the manager sets one story order (#4802);
the closing panel shows Valencia since a person's save in the manager marked her (sync run 49589820243, 16:38Z, 2026-12-15); Rocio's Dec 14 legacy `cta` mark is still underneath (S816 finding, for Sam).

**S815 to S818 (2026-12-15):** the sync both halves (#4851 to #4853), the logo box fix (#4857), story heroes on every public view (#4855), the logo below the headline (#4859), the EXIF fix (#4873) and Refresh now (#4877; live since #5078): verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/my-cpl-stories.md (S839 full checkpoint)*. **NEXT:** a look at Santiago's hero upright on the funding page.

**S835 (#5038):** ten stories' logos switched on by a guarded UPDATE (receipt `kb/receipts/stories_show_logo/2026-12-17_s835.json`); verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/my-cpl-stories.md (S839 full checkpoint)*.

**S808 SkyAvocet (2026-12-14):** Hide is status Hidden, Valencia's consent, the frozen Save row and autosave (#4790), the closing panel's face from `cta` (#4792), the hourly sync (#4793) and #4796: verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/my-cpl-stories.md (S817 full checkpoint)*.

**S809 (#4802):** one shared story order (`cpl_stories.display_order`, the Order view); verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/my-cpl-stories.md (S839 full checkpoint)*. **NEXT:** a live SELECT of `display_order` on the receipt; then remove `stories_sync.py`'s HTTP 400 fallback (COBIx on #4802), a small PR.

**DECIDED (Sam, 2026-12-12, S801, in session): the manager is a COBI tab behind the team phrase or a magic link.**
*"add it as a cobi view accessible from the side menu to team phrase on majic link only"*. **The PII fields are held:**
*"gray out the pii collecting fields so we can't store data there yet (full name, email)"*; the release form is held
with them. **"Keep Garet":** the MAP website spelling stands; the funding page's story names all match the MAP website.

The build record (the table #4676, the seed #4677 and #4691, the tab #4679, manager v2 #4693 with Sam's asks, the college logos #4696 and #4700, the real-view previews #4699, the mock's flow board): verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/my-cpl-stories.md (S839 full checkpoint)*. **Five stories have no photo at all:** valencia, johnr, matthewh, santiagojr, santiagosr. The 50 MB deck is Sam's to drop into *Add photos from the deck* (over the Drive connector's 10 MB limit).

**My CPL Stories manager mock (S800, 2026-12-12; https://claude.ai/artifact/KpVy7wMJdSxKuZJCKNN1J1, record `my-cpl-stories-manager-mock`, draft, seen by the team; source `CPLBrain/04-projects/cpl-initiative/my-cpl-stories/`).** Full and short story, a 1 to 5 feature rating, photo framing, the signature chip, names, permission and release fields, and a second board for the public permission page. **DECIDED (Sam, 2026-12-12, in session):** Sam owns it and Kristen uses it most (*"you can list me as owner"*); names follow the MAP website spelling first, then the deck; the feature rating is a number 1 to 5, team only (*"the stars should never be shown to the public"*); the public permission page is held over student PII and stays in the team library (*"that's a line i have to think about crossing"*). The S799 handoff's Sam "hold ruling" was wrong (Sam: *"i don't recall ruling on that"*).

**DECIDED (S840, 2026-12-19, Sam's to revise; `d-stories-sync-skips-organization-audiences-s840`):** the stories sync
(`scripts/stories_sync.py`) does not carry `organization` or `audiences` to the public JSON. No public view reads them
yet; add both to the sync when a view filters by audience.

### Next

- **LIVE (S804, #4721, #4728; first real run S808): the sync from `cpl_stories` to the public pages.**
  `scripts/stories_sync.py` (`mode=preview` default, `mode=on`): only a Published row changes a page; a story whose row
  is not Published stays as it is; Hidden or consent Declined/Withdrawn removes it and its photo; a new Published row is
  appended; `photo_path` replaces the photo as JPEG; it runs `build.py` and writes
  `kb/receipts/stories_sync/<date>_<run>.json`. DECIDED (S804): never "Published only", which would remove 13 stories.
  The hourly runs after #4793 were read at S815: the cron rarely fires, so a save now starts the sync (S815 above).
- **DONE (S807, #4753):** the story slide show draws the college logo. `stories_sync.py` carries a Published row's
  `show_logo` logo from `stories/logos/<slug>` to `library/my-cpl-story/logos/<slug>.png`; the template draws it after the
  college line, `alt=""`. **NEXT:** the one `show_logo` row (Needs a look, live read 02:1xZ Dec 14) shows once it is
  Published and `stories-sync.yml` runs `mode=on`. SVG logos are not fetched (none filed; COBIx's note on #4753).
- **NEXT (Sam):** record the other 36 permissions in the manager (each reads *Not recorded*); tick the logo box on the
  11 stories that have it off (S815 above).
- **The closing panel follows the manager (S816, #4863).** A save marked Valencia for the closing panel, and
  `tests/innovation_showcase_pages.test.js` failed `main` because it asserted the page never says *valencia*; the guard
  moved to the template (its closing figure holds only the placeholder), so a person's next choice cannot fail a test
  (`test-pins-persons-choice-in-data`). **NEXT (Sam):** whether Valencia or Rocio is the closing face; clear the other mark.
- **NEXT:** logos by hand in the tab for Cerritos (no landing-page settings) and San Bernardino Valley (its slot holds
  an award graphic).
- **DONE (S807, #4752):** one Barstow in the College filter: `collegeKey()` drops "Community", so *Barstow College*
  counts under the crosswalk's *Barstow Community College*; no two of the 118 names collide (tested).
- **NEXT:** Sam drops the deck into *Add photos from the deck*; photos for the five stories with none.
- The release wording needs the Chancellor's Office's review before any release field opens.
- The public permission page and the held PII fields (full name, email, release form) stay held until Sam decides
  to collect student contact data.
- The Pasadena City College example page is unread (pasadena.edu is off the allowlist).
- **LIVE (S822, 2026-12-16; Sam: *"we also have some new stories on the map website that aren't in the list yet. is
  there already an easy way to bring those in?"*): four website stories are Drafts in the manager.** The page held 42
  stories and the manager 38; Jeremiah R. and Daisy M. (San Bernardino Valley College), Celeste L. and Markus B.
  (Cabrillo College) were inserted as Drafts, INSERT only, cohort `stories-web-s822@bot`, order 39 to 42. Live SELECT
  20:17Z: 42 rows, 37 Published, 5 Draft, 4 in the cohort (receipt `kb/receipts/stories_web/2026-12-16_s822.json`,
  with its undo). `scripts/stories_from_map_website.js` repeats the comparison ([`data_sources`](reference/data_sources.md)).
  **RULED (Sam, same message): Kristen manages the page and loads new stories in the manager before anywhere else.**
  **NEXT (a person):** a headline, a short story and the permission for each of the four, then Publish. Noticed: the
  website card for John S. names "San Bernardino College". Garet W.'s row reads Draft. The MAP site's photo host `staging2.map.rccd.edu` is blocked from a cloud session. Later, from the mock: the *Shown in* toggles.
- Photo fit and logo sizing (#4940, S822): verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/my-cpl-stories.md (S839 full checkpoint)*; its Show the whole photo and Zoom left the panel with the per-view crop (#5092, below).

**DECIDED (S814, 2026-12-15; `d-stories-sync-carries-edits-on-public-stories-s814`): a story already on the public pages takes its edited words on the next sync whatever its status reads, unless Hidden or consent Declined or Withdrawn; a story not yet on the pages still needs Published.** Sam: *"I updated the mini story for Corey but it did not make it to the rotating stories on the public funding page. make sure that's all wired up so when a change is made on the cpl story manager, it's shown on the pages that use it."* Corey's row held the new headline and short_story (saved 2026-12-14T23:06Z) and read *Needs a look*; the sync had left any story not Published as it stood. **LIVE: #4845 merged 14:52Z** (`scripts/stories_sync.py`) and **#4847 merged 15:16Z** (a blank headline or story on a row not yet Published keeps the page's words). The hint was reworded in #4851 (above).

**S836 to S838 (2026-12-18, #5045, closed; its commits landed through #5085):** the v8 UI spec, Sam's A to E, the focus lens and A6, and Refresh now's progress popup: verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/my-cpl-stories.md (S839 full checkpoint)*. The lens stays as the focus point; Zoom, the nudges, the safe zone and Show the whole photo left with #5092.

**LIVE (S839, #5085, migration run 50369790157; seed #5088, run 50371859734): Organization and Audience (F and G).**
`cpl_stories.organization` (text, default *CPL Initiative*) and `cpl_stories.audiences` (text[] of slugs), and the
table `cpl_story_audiences` (slug, label, sort; RLS team phrase or reviewer; insert, no update or delete for anon) so
the team can add an audience. Seeded with eight under cohort `cpl-stories-s839@bot` (Prospective CPL students, Current
CPL students, Faculty and counselors, College administrators, General public, Adult ed / non-credit, Apprenticeship
and journey worker, High school); undo: the seed's rollback deletes the cohort. #5045 (the photo editor) closed at
Sam's ask; its commits landed through #5085. **NEXT:** read one nightly Stories sync receipt and confirm it carries
`organization` and `audiences` to the public pages, or add them to `scripts/stories_sync.py`.

**LIVE (S839, #5092; migration `2026-12-18_s839_cpl_stories_crops.sql`, supabase-migrate run 50410217323): a crop for
each view (`r-stories-per-view-crop-sam-2026-12-18`).** Sam: *"i can't seem to find a position and size for the photo
that works on all views"*, *"could we just use a tradition crop method for each view?"* and *"keep the focus point so
when people resize their screen the image tries to keep the focal point as much as possible"*. Column
`cpl_stories.crops` (jsonb, keyed by view, fractions of the photo; add only). Six views with their shapes in
`library/story_hero.js` `VIEWS`: Hero header desktop 1.55 and phone 1.83, slide show desktop 0.9 and phone 1.79, Fact
Sheet card 4:3, MAP website card 3:1. *Crop this view* under the preview tabs opens a crop box locked to the view's
shape (eight handles, the outside dimmed, arrows move, Shift and an arrow resize, Reset, Done); the focus point (the
lens) stays and starts every view's default crop. Zoom, the nudges, the safe zone, Show the whole photo, the framing
box and the signature sliders left the panel. The slide preview is a true 16:9; the signature drags on it (frame
`sigX`/`sigY`, `sigV: 2`) and the slide show draws it there. The sync carries `crops`, `focus` and `sig`; the heroes,
the slide show and the Fact Sheet card draw a crop, keeping the focus point in view when a frame's shape differs
(`cropWindow`). Guard `tests/cpl_stories_crop.test.js`.
**DECIDED (S839, Sam's to revise):** the slide show's true shape is 16:9 (1440 by 810). **Open:** the Fact Sheet and
MAP website crops are preview-only, since those public cards draw from MAP's own site
(`tools/source_cpl_stories.mjs`). **NEXT:** Sam crops a story's six views and the next sync shows them live.
**S848 (2026-12-21, #5193 merged; `r-stories-crop-in-frame-and-save-ack-sam-2026-12-21`):** Sam: the crop is *"a simple
ability to crop the picture in the frame"*, and Save and Publish *"should both acknowledge when they are successfully done"*.
The crop box and the focus circle now sit on one photo right under the preview, always open for the open tab's view (no
Crop this view toggle); moving the circle moves an uncropped view's box; a contained photo (Valencia) starts its box at the
hero's anchor; Saved, Published or Hidden and the time show beside the buttons. The circle always moved the previews: it sat
below the fold. **The Hero header type (S848, #5192 merged; `r-preview-is-what-prod-delivers-sam-2026-12-21`,
`r-match-funding-hero-header-type-only-sam-2026-12-21`):** the preview draws the funding hero at 1440 scaled down, and the
Library and the Credential Catalog take its look (no ring, no fade, the shared 36px hug in `library/story_hero.js`). Sam:
curate in the preview first, then publish to every view of that type (hero header, slide show, website, fact sheet are
separate types). **S849 (#5198 merged on COBIx's No blockers; `d-funding-hero-on-shared-curve-s849`, proposed):** the funding hero now
draws its curve with the shared `curve`, `narrowest` and `shapeFloat` in `library/story_hero.js`, and David's phone band
(`BAND_Y`, `--by:80%`) moved there too, so the preview's Hero header frames him as the funding page does. Screenshots before
and after match at 1366, 1440, 1600, 2000 and 390px; `tests/funding_hero_shared_curve.test.js` (11 checks) guards it.
#5190 (the Library hero's units follow Sierra's bar) merged in S850 and keeps the shared hug and no ring.
**NEXT:** Sam crops a story's six views and the next sync shows them live.
