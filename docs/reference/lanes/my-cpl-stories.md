---
title: "My CPL Stories / the team's story manager — lane state"
created: 2026-12-12
updated: 2026-12-15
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

🔨 **In progress (S815, 2026-12-15): all 37 `cpl_stories` rows read Published and all 37 are on the public pages;**
a save in the manager now starts the sync itself (#4853), and the story hero is one shared component on every public
view with a hero (#4855). Valencia P. is Published with her consent recorded; the manager sets one story order (#4802);
the closing panel shows Valencia since a person's save in the manager marked her (sync run 49589820243, 16:38Z, 2026-12-15); Rocio's Dec 14 legacy `cta` mark is still underneath (S816 finding, for Sam).

**S815 SkyRedshank (2026-12-15, Sam driving).**
- **The sync, both halves (#4851, #4852, #4853, all merged).** Finding: the hourly cron `'23 * * * *'` fired once in
  about 21 hours, and a hand run previewed by default (`p-stories-sync-hourly-cron-rarely-fires-and-hand-run-previews-s815`).
  #4851: the hint reads *at the next Stories sync*. #4852: a hand run writes by default; preview is a choice
  (`d-stories-sync-hand-run-writes-by-default-s815`). #4853: after a save the manager calls the Edge Function
  `stories-sync-now`, which dispatches `stories-sync.yml` on `main` with `mode=on` (team phrase or reviewer sign-in; it
  reads and writes no table); the hourly cron stays as the backstop (`d-stories-manager-starts-the-sync-itself-s815`).
  **DEPLOYED** on Sam's go (*"Deploy sync function"*): `cpl-chat-deploy` run 49591128665, ACTIVE version 1.
  **NOT SEEN end to end:** Sam's next save in the manager is the test; read the `stories-sync.yml` run it starts.
- **The logo box set 26 published stories to Draft (fixed, #4857).** Sam ticked *show the college logo* on every story
  between 15:55Z and 16:15Z; the manager's rule (an edit to a published story returns it to Draft) did it, not a
  workflow. All 37 read Published again. #4857: `show_logo` joins `META` in `cpl_stories.js`, so ticking it leaves a
  published story Published (`p-logo-box-set-published-stories-to-draft-s815`). The 16:29Z sync (run 49589820243) put
  26 logos and 14 logo files on `main`. **11 stories still have the box off:** julio, joey, darrell, josias, mauricio,
  perry, johnr, jason, juan, harold, doron (Sam's to tick).
- **RULED (Sam, 2026-12-15): every public COBI view with a hero uses the stories** (*"I want all public cobi views that
  use a hero to use the stories instead of static pics...advise"*, then *"yes to all 3"*;
  `r-story-heroes-on-all-public-views-sam-2026-12-15`). **LIVE (#4855, merged 17:02Z):** `library/story_hero.js`
  (`window.CPL_STORY_HERO`: `frame`, `parse`, `caption`, `mount`) holds the one copy of the frame and the rotation; the
  funding page, the Public Library index and the Adopt page mount it (`d-story-hero-is-one-shared-component-s815`).
  After any edit to `library/adopt/index.html`, run `scripts/library_a11y_line.py adopt`: its accessibility line is
  bound to the page's sha (`p-adopt-a11y-line-binds-to-page-sha-s815`).
- **RULED (Sam, 2026-12-15): the college logo shows on the hero just below the mini story's headline.** His words:
  *"i set all to show the college logos and assume they will show on the hero versions just below the mini story
  (headline)"* (`r-hero-shows-college-logo-below-headline-sam-2026-12-15`). **IN REVIEW: #4859** (head
  `14779150`, high-risk): all four heroes draw it (funding, Public Library, Adopt, Team Library), 26 of 37 stories
  carry a logo, the manager's preview does not draw it, the phone funding band grows 180 to 216px. **CLEARED** (COBIx
  No blockers on `14779150`, a11y pass, S816); it merges once main's `test` is green. **NEXT:** check the hero on the
  funding page, the Public Library and Adopt in Light and Dark; read the `stories-sync.yml` run Sam's next save starts.

**S808 SkyAvocet (2026-12-14, Sam driving).**
- **Hide is status Hidden (same save path).** A public page changes only when `stories-sync.yml` runs. Sam hid Valencia
  P. (Chaffey College) at 17:22Z pending consent: the story came from a Chaffey CPL handout, and whether Chaffey got her
  consent is not known. `mode=on` run 49348244677 (preview 49347989110 showed that one change) removed her and her photo
  (commit `73df339f`, receipt `kb/receipts/stories_sync/2026-12-14_49348244677.json`); Pages dispatched (run 49349123556).
- **Consent (live read of `cpl_stories`, S813, 13:20Z Dec 15):** Valencia P. (Chaffey College) reads consent *Given*,
  release "The college's own release", consent date 2026-12-14, saved in the manager at 23:01:48Z Dec 14, status
  Published. A person's save settles the Chaffey question. The other 36 read *Not recorded*. Sam: *"we have most
  permissions; just haven't recorded them on here yet"*.
- **#4790 (merged):** Sam: *"the save, publish, hide buttons are way down on the bottom and the save should be a normal
  button and we need another save button on top--though it should really auto save on entry."* Save, Publish to every
  view and Hide sit in the panel's frozen top row and at its foot; Save is the one filled button (`.cst-go`, 6.3:1 Light
  and Dark); a saved story autosaves 1.5 s after typing stops (0.3 s on a list, checkbox, slider or rating); a new story
  waits for its first Save. Test `tests/cpl_stories_tab.test.js` 17.
- **#4792 (merged S810; `main` merged in once, both sides of `scripts/stories_sync.py` kept: the `web` column and `display_order`):** Sam: *"Use Rocio's story for any the had valencia's
  previously...but it would be better to get hard coded pages wiored into our cpl mnanager"*. The closing panel's face
  is `__CTAFACE__`, filled by `build.py cta_face()` from the story whose `stories.json` entry carries `cta`; the manager's
  **Closing panel** checkbox writes `web.closing` (no migration) and `stories_sync.py` carries it as `cta`. Rocio is
  marked; `photos/valencia_cta.jpg` is removed.
- **#4793 (merged 18:22Z):** `stories-sync.yml` runs hourly (`'23 * * * *'`), dispatches Pages after a run that commits,
  and has a failure-watch entry. COBIx's blocker fixed with `photoFrom`/`photo_synced`, so an unchanged upload is never
  fetched again (No blockers on `cdd6d7cd`). Non-blocking: a photo that keeps failing would commit every hour; fix only
  if it shows.
- **#4796 (merged 18:37Z, `fixes-main`):** `tests/library_team_library.test.js` expected 37 stories and
  `tests/innovation_showcase_pages.test.js` expected Valencia first; both now read `stories.json`.

**S809 SkyCurlew (2026-12-14, Sam driving): one order for the stories (#4802, merged; migration applied, supabase-migrate run 49398282531, receipt `kb/receipts/migration_s809_cpl_stories_display_order_49398282531.json`).** Sam: *"on the story manager, add a place i can set the order the stories appear in the various views"*. `cpl_stories.display_order` and an **Order** view in the manager (Move to top, up, down; Save the order); `scripts/stories_sync.py` sorts the stories by it. **DECIDED (S809): one shared order for every view** (the slide show, the hero, the Fact Sheet), not one per view; reverse it if Sam asks for a per-view order. **NEXT:** a live SELECT of `display_order` on the receipt; then remove `stories_sync.py`'s HTTP 400 fallback (COBIx's non-blocking note on #4802), a small follow-up PR. **#4792 merged (S810).**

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
- Later, from the mock: *Bring in from the MAP website* and the *Shown in* toggles.

**DECIDED (S814, 2026-12-15; `d-stories-sync-carries-edits-on-public-stories-s814`): a story already on the public pages takes its edited words on the next sync whatever its status reads, unless Hidden or consent Declined or Withdrawn; a story not yet on the pages still needs Published.** Sam: *"I updated the mini story for Corey but it did not make it to the rotating stories on the public funding page. make sure that's all wired up so when a change is made on the cpl story manager, it's shown on the pages that use it."* Corey's row held the new headline and short_story (saved 2026-12-14T23:06Z) and read *Needs a look*; the sync had left any story not Published as it stood. **LIVE: #4845 merged 14:52Z** (`scripts/stories_sync.py`) and **#4847 merged 15:16Z** (a blank headline or story on a row not yet Published keeps the page's words). The hint was reworded in #4851 (above).
