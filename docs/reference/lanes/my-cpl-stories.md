---
title: "My CPL Stories / the team's story manager — lane state"
created: 2026-12-12
updated: 2026-12-18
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

🔨 **In progress (S817, 2026-12-15): all 37 `cpl_stories` rows read Published and all 37 are on the public pages;**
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
  No blockers on `14779150`, a11y pass, S816); it merged; seen live at S817 (below).

**S817 SkyKilldeer (2026-12-15, Sam driving).**
- **Santiago Jr.'s photo lay on its side in the funding page's hero (Sam's screenshot).** Cause: `scripts/stories_sync.py`'s
  `to_jpeg` and `to_png` saved an upload without applying its EXIF orientation, and the saved file keeps no tags.
  **MERGED: [CPL-Initiative/cpl-project-tracker#4873](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4873)**
  (head `8db95c59`): `upright()` (Pillow `ImageOps.exif_transpose`) in both converters, four new checks in
  `tests/stories_sync_test.py`, `library/my-cpl-story/photos/santiagojr.jpg` and `santiagosr.jpg` (one picture) turned
  upright to 1200x1600, and the pair's framing moved up (`dy` 40% to 30%, `py` 35% to 27%) in `library.js` `HERO_FRAME`,
  `library/story_hero.js` `FRAME` and `cpl_stories.js`. Valencia, Matthew H. and John R. stand upright. The framing was
  checked by simulating the hero's CSS with Pillow, not in a browser (`stories-sync-exif-orientation`).
- **The heroes with logos are live (#4859):** the Chaffey College logo sits below Valencia's headline on the
  funding page (Light), the Public Library (Light and Dark) and the Adopt page (Light and Dark); no broken images.

**S818 SkyLapwing (2026-12-15, Sam driving).**
- **Refresh now (Sam's ask 1 of `library-three-asks-sam-2026-12-15`; #4877, merged):** a *Public pages* group on the
  manager posts to the deployed `stories-sync-now` function, which dispatches `stories-sync.yml` on `main` (the
  workflow commits and starts the deploy); no Edge Function or workflow change. A press inside two minutes of the last
  one waits and retries once on its own timer. Guard `tests/cpl_stories_refresh_now.test.js`; a11y pass on
  `cpl-stories` and `cpl-stories-dark`. Lessons: [`my_cpl_stories_lessons`](../../my_cpl_stories_lessons.md), *S818*.
- **LIVE (S838, #5078):** every press since Dec 15 had answered 503 (the function held no dispatch token);
  `stories-sync-now` now falls back to `LIBRARY_DISPATCH_TOKEN`, deployed on Sam's go (cpl-chat-deploy run
  50319356294). Sam pressed it at 14:54Z: 200, and stories-sync run 50320352350 succeeded. By hand on GitHub: Actions,
  Stories sync, Run workflow. **NEXT:** a look at Santiago's hero upright on the funding page (#4873 merged).

**S835 SkyMerlin (2026-12-17): ten stories' logos switched on (#5038, merged).** Sam: *"the college logos aren't showing on the hero stories"*. Ten published rows had `show_logo` false with the college's logo on file, all saved in the same second Dec 16 (a batch load, not a person's choice); a guarded UPDATE set them true, receipt `kb/receipts/stories_show_logo/2026-12-17_s835.json` with before-values and the undo line. A story Sam wants without its logo is unticked in the manager.

**S808 SkyAvocet (2026-12-14):** Hide is status Hidden, Valencia's consent, the frozen Save row and autosave (#4790), the closing panel's face from `cta` (#4792), the hourly sync (#4793) and #4796: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/my-cpl-stories.md (S817 full checkpoint)*.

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
- **LIVE (S822, 2026-12-16; Sam: *"we also have some new stories on the map website that aren't in the list yet. is
  there already an easy way to bring those in?"*): four website stories are Drafts in the manager.** The page held 42
  stories and the manager 38; Jeremiah R. and Daisy M. (San Bernardino Valley College), Celeste L. and Markus B.
  (Cabrillo College) were inserted as Drafts, INSERT only, cohort `stories-web-s822@bot`, order 39 to 42. Live SELECT
  20:17Z: 42 rows, 37 Published, 5 Draft, 4 in the cohort (receipt `kb/receipts/stories_web/2026-12-16_s822.json`,
  with its undo). `scripts/stories_from_map_website.js` repeats the comparison ([`data_sources`](../data_sources.md)).
  **RULED (Sam, same message): Kristen manages the page and loads new stories in the manager before anywhere else.**
  **NEXT (a person):** a headline, a short story and the permission for each of the four, then Publish. Noticed: the
  website card for John S. names "San Bernardino College". Garet W.'s row reads Draft. The MAP site's photo host `staging2.map.rccd.edu` is blocked from a cloud session. Later, from the mock: the *Shown in* toggles.
- **IN REVIEW (S822, #4940, COBIx No blockers on `58a6eeda`; Sam, 2026-12-16: photos *"come in zoomed with no room to
  crop (or zoom out)"*, *"many of the college logos come in too small"*): photo fit and logos.** *Show the whole photo*
  (`frame.fit`); `frame.v` 2 is set only when a person moves a framing control, and the sync carries a v2 frame to the
  public heroes; Zoom runs 100 to 300 from the whole photo; logos are sized by a box, with `trim_logo` trimming
  margins. Its quick `test` failed only on the card-format check that #4942 fixed on main, so it waits on the merge
  workflow's freshen. Not in it: the Fact Sheet card, Zoom on the slide show, the manager's own logo. A bare Pillow
  import failed the quick CI job (guarded, the skip printed; `p-ci-fast-job-has-no-pillow-s822`). **NEXT:** after it
  merges, confirm on a real story after the next Stories sync and tell Sam.

**DECIDED (S814, 2026-12-15; `d-stories-sync-carries-edits-on-public-stories-s814`): a story already on the public pages takes its edited words on the next sync whatever its status reads, unless Hidden or consent Declined or Withdrawn; a story not yet on the pages still needs Published.** Sam: *"I updated the mini story for Corey but it did not make it to the rotating stories on the public funding page. make sure that's all wired up so when a change is made on the cpl story manager, it's shown on the pages that use it."* Corey's row held the new headline and short_story (saved 2026-12-14T23:06Z) and read *Needs a look*; the sync had left any story not Published as it stood. **LIVE: #4845 merged 14:52Z** (`scripts/stories_sync.py`) and **#4847 merged 15:16Z** (a blank headline or story on a row not yet Published keeps the page's words). The hint was reworded in #4851 (above).

**S836 SkyKestrel / S837 SkyGannet (2026-12-18): the v8 UI spec, 13 items, on draft #5045.** Sam approved all 13. Draft
until Sam tests the focal-point controls on real photos and says go (no public page before then). S837 fixed COBIx's
blockers 1 and 2 (comment 7827454415): a surface reset to 0 under the Hero header's nudge now carries its 0
(`pub_frame`, `pubFrame`), and the slide show and `library/my-cpl-story/` take fit from the merged frame.
**DECIDED (S836, Sam's to revise):** framing is per surface (`frame.s.{story,fact,web}`), over the Hero header's
values; the nudge is `sx/sy`, the left-edge safe zone sx 15. No data writes: Sam sets John's values in the editor.
Live pages get the name popup, nudge and caption rule once merged; the full v8 header layout draws in the manager
preview only. MAP website framing shows in the preview only (MAP's own page). The slide show's 2.7:1 frame comes from
the preview iframe size alone.

**S838 SkyPetrel (2026-12-18): Sam's five updates after testing the framing on John (A to E), on draft #5045.** Sam,
in session: (A) *"Replace the focal-point sliders with a fixed-size draggable lens control"*: a thin ring with a glass
tint, always repositionable, one focal point for all four surfaces; (B) the preview moves below Student and Story,
right above Photo; (C) no explanatory text on any preview tab, only the preview and Open live view; (D) none under the
Photo heading; (E) *"Remove the entire MAP website card block"* and Source, the previews drawing from the story's own
fields, with `web` and `source` left in `cpl_stories` (no drops, no deletes). Built: `setFocus`/`moveLens` in
`cpl_stories.js` (drag, press-to-place, arrow keys, 2 a press, 10 with Shift); `cardOf` for the two card previews;
checks K1-K11 in `tests/cpl_stories_v8.test.js`. Still a draft until Sam tests these.
**DECIDED (S838, Sam's to revise):** the lens writes `dx`, `dy` and the phone band `py` at the top level and clears
`dx`/`dy` from every `frame.s.<surface>`; each surface keeps its own Zoom, Show the whole photo and nudge. The card
previews read `display_name`, `path`, `college`, and `quote`, else `short_story`. The live Fact Sheet still reads the
MAP website's own words through `tools/source_cpl_stories.mjs`; only the manager's previews changed.
**DECIDED (A6; Sam, 2026-12-18: *"Use that plan"*, COBIx agreeing the same hour):** the lens replaces Left to
right and both Top to bottom sliders; Zoom and Show the whole photo stay in sight; the two nudges, the left-edge safe
zone and Clear the nudge sit behind a *More framing* fold (closed each visit; its word reads *More framing (nudged)*
while a nudge is set), since a nudge moves a subject past the photo's edge, which a focal point cannot. The framing
box below the lens shows the crop only: a drag there no longer sets a position per surface.
**Fixed (COBIx, 2026-12-18):** the Cards gallery's `.cst-cards`/`.cst-card` grid rule overrode the header's summary
cards and stacked them; the gallery is `.cst-gallery`/`.cst-gcard` now (check C1).
**NEXT, after #5045 merges, as its own PR (COBIx, 2026-12-18):** Points F and G, an Organization selector and an
extensible Audience multi-select with per-audience views.
**LIVE (S838, 2026-12-18): Refresh now works.** Every press from Dec 15 to 18 had answered 503: the function held no
working GitHub key. #5078 (merged on COBIx's No blockers) falls back to `LIBRARY_DISPATCH_TOKEN`; deployed on Sam's go
(`cpl-chat-deploy` run 50319356294, function version 2). Sam pressed it at 14:54Z: the function answered 200 and
started `stories-sync.yml` run 50320352350 (`workflow_dispatch`). The save-triggered sync uses the same function.

**DECIDED (S838, 2026-12-18): Refresh now shows a progress popup (on #5045).** Sam: *"would be better to have a progress bar like the team library uses when drafting a document"* and *"popup progress bar that disappears when the process has completed successfully"*. A fixed popup (`cst-refresh-pop`) follows the Stories sync, then the site deploy, from GitHub's public API (no key, a read every 20 s; the deploy's bar and its 90 s wait start when the page sees the sync done, COBIx on #5045), and closes itself when the deploy succeeds, or 90 s after a sync with nothing to deploy. A failed run keeps it up with the run's link. If GitHub can't be read, it runs on time and closes at 5 min; it gives up at 15 min. `tests/cpl_stories_refresh_now.test.js` check 8.

**IN REVIEW (S839, 2026-12-18): a crop for each view (`r-stories-per-view-crop-sam-2026-12-18`).** Sam: *"i can't seem
to find a position and size for the photo that works on all views"*, *"could we just use a tradition crop method for
each view?"* and *"keep the focus point so when people resize their screen the image tries to keep the focal point as
much as possible"*. Column `cpl_stories.crops` (jsonb, keyed by view, fractions of the photo; migration
`2026-12-18_s839_cpl_stories_crops.sql`, add only). Six views with their shapes in `library/story_hero.js` `VIEWS`:
Hero header desktop 1.55 and phone 1.83, slide show desktop 0.9 and phone 1.79, Fact Sheet card 4:3, MAP website card
3:1. *Crop this view* under the preview tabs opens a crop box locked to the view's shape (eight handles, the outside
dimmed, arrows move, Shift and an arrow resize, Reset, Done); the focus point (lens) stays and starts every view's
default crop, which is today's framing as a rectangle. Zoom, the nudges, the safe zone, Show the whole photo, the
framing box and the signature sliders leave the panel once the column is live. The slide preview is a true 16:9,
measured whole; the signature drags on it (frame `sigX`/`sigY`, `sigV: 2`) and the slide show draws it there. The
sync carries `crops`, `focus` and `sig`; the heroes, the slide show and the Fact Sheet card draw a crop, keeping the
focus point in view when a frame's shape differs (`cropWindow`). Guard `tests/cpl_stories_crop.test.js`.
**DECIDED (S839, Sam's to revise):** the slide show's true shape is 16:9 (1440 by 810); the public Fact Sheet's cards
still come from the MAP website (`tools/source_cpl_stories.mjs`), so the Fact Sheet crop shows in the preview only, as
does the MAP website card's (MAP's own page).
