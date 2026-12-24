---
title: My CPL Stories — Decisions & Lessons
date: 2026-12-13
updated: 2026-12-18
prs: [4693, 4696, 4697, 4699, 4700, 4716, 4721, 4728, 4729]
tags: [lessons, my-cpl-stories, library, sierra, workflows, testing]
artifacts:
  - cpl_stories.js
  - kb/stories/logo_sources.json
  - scripts/story_logos_file.py
  - .github/workflows/story-logos.yml
  - library.js
  - scripts/stories_sync.py
  - .github/workflows/stories-sync.yml
  - tests/library_team_library.test.js
  - chatbox/supabase/functions/cpl-chat/index.ts
related:
  - "[[my-cpl-stories]]"
  - "[[library_lessons]]"
  - "[[sierra-false-absences]]"
---

# My CPL Stories — Decisions & Lessons

> **Closed history (S873, 2026-12-24).** What still holds was folded into the workstream's one note,
> [`lanes/my-cpl-stories.md`](reference/lanes/my-cpl-stories.md). Add new lessons there, not here.

The lane's state is [`lanes/my-cpl-stories.md`](reference/lanes/my-cpl-stories.md). The S800 to S802 record (the mock,
the table, the seed, the manager v2) is in [`library_lessons`](library_lessons.md), *S800* to *S802*; this doc carries
the workstream from S803 on.

## S803 (SkyAvocet, Sam's session, 2026-12-13)

**Shipped.** College logos for the stories (#4696, follow-up #4700): 12 colleges read from each MAP CPL landing page's
`ui-settings`, filed add-only by a dispatch-only workflow (run 49069908515: 11 filed, Chaffey skipped as hand-filed; 12
objects live at 05:10Z). The story manager's preview shows the real pages in frames at Desktop 1440 and Phone 390, and
its titles take the Team Library's Georgia title (#4699). Sierra's offerings rule stops denying or echoing COCI and MIS
(#4697); the always-sent naming rule bans COCI from every source (#4716, open at this checkpoint). The funding test
harness prints its summary when `runBlocks` rejects (#4698).

**Decisions (Sam, in session):** the preview shows the real views (*"I need to be able to preview how it will really
work"*); the manager's titles take the Team Library's title format (*"which reflects the current format scheme I am
using throughout cobi"*).

**Lesson 1: a workflow that reads `SUPABASE_SERVICE_KEY` sits in the `live-counts` environment, so it has no branch
dry run.** The lints (3) service-key census fails any workflow that reads the key outside that environment, and the
environment runs only from `main`. The story-logos workflow first carried a branch dry run; the census turned it red,
and the dry run was dropped. Plan such a workflow as dispatch-only on `main`, add-only (`x-upsert: false`), with a
receipt per run, and prove it with the first real run and a live SELECT.

**Lesson 2: a test that slices source text by a function's name breaks when the code moves.** Moving the hero CSS out
of `ensureCss` into the shared `HERO_CSS` constant (so the manager's preview and the Team Library draw one hero) broke
`tests/library_team_library.test.js`, which found its CSS by slicing `library.js` from the text `ensureCss`. The fix
tests the shared constant itself. A test that reads source text should read a named export, never a span between two
function names.

**Lesson 3: a prompt ban placed in a context-conditional block covers only answers built from that context.** The COCI
ban lived in `OFFERINGS_RULE`, which cpl-chat sends only with catalog data. Smoke 7v's failure was the visitor's own
words echoed back (#4697 fixed it there); after the deploy (run 49130355360) smoke 17 (Norco Quick Adopt) failed
because Sierra read "COCI programs" off the CPL Opportunity Analysis library page, a turn that never carried
`OFFERINGS_RULE`. Identity and vocabulary bans go in the always-sent `NAMING_RULE`, and name every source: records,
library text and the visitor's words. Durable form: [`methodology-a-vocabulary-ban-belongs-in-the-always-sent-rule`](kb-notes/methodology-a-vocabulary-ban-belongs-in-the-always-sent-rule.md).

**Found.** A save in the manager does not reach the public pages: they read `scripts/innovation_showcase/stories.json`,
and nothing syncs `cpl_stories` there. No public view draws the college logo. Asked of Sam in session; unanswered at
this checkpoint, with building the sync next as the default.

## S804 (SkyGrebe, Sam's session, 2026-12-13)

**Shipped.** The sync from `cpl_stories` to the public pages (#4721, #4728): `scripts/stories_sync.py` and the
dispatch-only `stories-sync.yml`. Preview run 49141331186 read 37 rows and found nothing to carry. The Sierra ban
(#4716) merged; its deploy waits on a dispatch. The `cpl-opportunity` page's meta description lost its COCI (#4729).

**Lesson 1: a sync from a curated table changes the page only where the table has spoken.** The obvious rule, "the
page shows the Published rows", would have removed 13 stories already on the pages whose rows sit in Needs a look or
Draft. The sync instead lets a Published row update or add a story, and lets only an explicit Hidden status or a
Declined or Withdrawn consent remove one. Every other story stays as it stands. A first sync over a table seeded from
the page reads as a no-op, and that no-op is the proof the two agree.

**Lesson 2: drop a photo's framing only once the new photo is written.** The first cut cleared `pos` and `fit` before
the photo download; a failed download left the old photo with no framing (#4728 moves it inside the `try`, and the
change record carries the old framing).

**Lesson 3: a migration cannot change publicly listed Library text.** `cpl_library_guard_public` refuses any change to
`public_summary` (or the listing) without the team phrase setting or a reviewer sign-in, and a migration runs with
neither, so the whole 14-row COCI rewording rolled back (run 49147696881). The dry run cannot see a trigger. Before a
migration touches `cpl_library`, read the rows' `public_listed`: a listed row's public text is a reviewer's edit in the
Library tab. A permission guard is never opened from inside a migration without Sam's say.

## S808 SkyAvocet (2026-12-14, Sam driving)

**Lesson 4: Hide is a status, so the public page moves only when the sync runs.** Sam hid Valencia P. (Chaffey College)
pending consent; the manager saved status Hidden at 17:22Z and the pages kept her until `stories-sync.yml` ran `mode=on`
(run 49348244677, commit `73df339f`). A preview first (49347989110) showed that one change. #4793 puts the sync on an
hourly schedule so a save reaches the pages within the hour.

**Lesson 5: a face written into a template outlives its consent.** The closing panel's photo was Valencia's, written
into `stories_template.html`; hiding her row could not change it. #4792 makes the face a field the manager sets
(`web.closing`, carried as `cta`), so a person changes it without a code change (Sam: *"it would be better to get hard
coded pages wiored into our cpl mnanager"*).

**Lesson 6: two tests named a story by position and count.** Removing one story turned `main` red in
`library_team_library` (37 stories) and `innovation_showcase_pages` (Valencia first). #4796 makes both read
`stories.json`. A test of curated content reads the content's own file.

**Lesson 7: an hourly sync must not re-fetch an unchanged photo.** COBIx's blocker on #4793: the photo fetch ran on
every pass. `photoFrom`/`photo_synced` record what was carried, so an unchanged upload is skipped; a photo that keeps
failing would still commit hourly (watch it).

## S809 SkyCurlew (2026-12-14, Sam driving)

**Lesson 8: one order, held by the record, beats an order per view.** Sam asked for *"a place i can set the order the
stories appear in the various views"*. #4802 put `display_order` on `cpl_stories` and an Order view in the manager; the
sync sorts by it, so the slide show, the hero and the Fact Sheet follow one list. A per-view order would ask the team to
keep three lists in step; the session chose one and recorded it as a decision Sam can reverse.

**Lesson 9: a fallback written for an unapplied migration is a debt with a date.** `stories_sync.py` retries without
`display_order` on HTTP 400 so it ran before the column existed. The migration applied after the merge
(supabase-migrate run 49398282531), so the fallback now hides a real error; COBIx asked for its removal as a follow-up.

## S813 SkyKnot (2026-12-15): a person's save settles a held question

- A live read of `cpl_stories` at 13:20Z: Valencia P. (Chaffey College) reads consent *Given*, release "The college's
  own release", consent date 2026-12-14, saved in the manager at 23:01:48Z Dec 14, status Published. The lane's ask on
  Chaffey's consent was answered by the save, not on a sheet; read the table before asking again
  (`f-valencia-consent-recorded-in-manager-2026-12-14`). The other 36 still read *Not recorded*.

## S814 SkyTurnstone (2026-12-15): a story already public takes its saved words

- **The status gate hid an edit.** Sam: *"I updated the mini story for Corey but it did not make it to the rotating
  stories on the public funding page."* Corey's row held the new words and read *Needs a look*; the sync changed only
  Published rows, so a public story's edit waited on a status nobody meant as a gate. #4845 (merged 14:52Z) carries a
  saved edit to a story already on the pages whatever its status, unless Hidden or consent Declined or Withdrawn; a new
  story still needs Published (`d-stories-sync-carries-edits-on-public-stories-s814`).
- **COBIx's note became a small follow-up, not a hold:** #4847 keeps the page's words when a row not yet Published has
  a blank headline or story.
- **The state by 15:06Z:** all 37 rows read Published and all 37 are on the public pages; Sam published Corey at 14:25Z.
  The manager's hint *"Publish and Hide reach the public pages when the Stories sync runs"* (`cpl_stories.js` near line
  1502, pinned by `tests/cpl_stories_tab.test.js`) no longer says the whole truth.

## S815 SkyRedshank (2026-12-15): a schedule is not a trigger, and an edit rule meets a bulk tick

- **An hourly cron is a backstop, never the path.** `stories-sync.yml`'s `'23 * * * *'` fired once in about 21 hours,
  and a hand run previewed by default, so a saved edit could wait a day. The fix is that the act starts its own
  consequence: #4852 makes a hand run write, #4853 has the manager call `stories-sync-now` after a save. The cron stays.
- **A deploy is the person's word.** `stories-sync-now` went out on Sam's *"Deploy sync function"* (run 49591128665);
  it is not seen end to end until his next save starts a run.
- **A rule that guards an edit must say which fields are edits.** Ticking *show the college logo* on every story sent
  26 published stories to Draft between 15:55Z and 16:15Z, because the manager treated every field as content. A
  display flag belongs in `META` beside the other non-content fields (#4857). Test the rule against a bulk change of
  the field you add, not only a single save.
- **One component, one rotation.** The hero's frame and rotation moved into `library/story_hero.js` before a third
  page copied them (#4855); the Adopt page's accessibility line is keyed to the page's sha, so an edit there reruns
  `scripts/library_a11y_line.py adopt`.

## S816 SkyDunlin (2026-12-15): the closing panel follows the manager

A save in the Stories manager marked Valencia for the closing panel, and the next sync (run 49589820243, 16:38Z) put
her there, as the manager intends; Rocio's Dec 14 legacy `cta` mark is still underneath. The page was right and the
test was wrong: `tests/innovation_showcase_pages.test.js` asserted the page never says *valencia*, so it failed `main`.
#4863 moved the guard to the template, whose closing figure holds only the placeholder. Which face stays is Sam's.

## S817 SkyKilldeer (2026-12-15): a photo's orientation lives in a tag the converter drops

- **Apply EXIF orientation before re-encoding.** Santiago Jr.'s photo lay on its side in the funding page's hero (Sam's
  screenshot): a phone stores the picture sideways with an orientation tag, and `scripts/stories_sync.py`'s `to_jpeg`
  and `to_png` re-encoded the pixels without it, so the tag was lost and the picture stayed sideways. `upright()`
  (Pillow `ImageOps.exif_transpose`) now runs first in both converters (#4873; four checks in `tests/stories_sync_test.py`).
  The two committed files (`santiagojr.jpg`, `santiagosr.jpg`, one picture) were turned upright to 1200x1600.
- **A per-story frame is a measurement of one file.** The `HERO_FRAME` (`library.js`), `FRAME` (`library/story_hero.js`)
  and `cpl_stories.js` values for the Santiago pair were measured on the sideways file; once upright the faces sat low,
  and `dy` moved 40% to 30%, `py` 35% to 27%. When a photo changes, re-measure its frame.
- **The sync clears framing only on the entry.** `drop_framing` clears `pos` and `fit` on the story's `stories.json`
  entry when a new photo arrives, but the JS FRAME tables keep their old numbers, so a replaced photo can still be
  framed for the old one. Check the three tables beside any photo replacement.
- **A simulated look is not a look.** The framing was checked by drawing the hero's CSS crop with Pillow; the browser
  look on the live page after deploy is still owed.

## S818 SkyLapwing (2026-12-15): Refresh now reuses the deployed function

Refresh now (#4877) needed no Edge Function or workflow change: `stories-sync-now`, deployed at S815 for the
save-starts-the-sync path, already dispatches `stories-sync.yml` on `main`, so the button is one more caller. A press
inside two minutes of the last one waits and retries once on its own timer rather than reporting a failure. Not yet
pressed on the deployed site.

## S822 SkyDunlin (2026-12-16): new website stories, photo fit, and a test that pinned every story

- **The MAP website can run ahead of the manager.** The page held 42 stories and the manager 38;
  `scripts/stories_from_map_website.js` compares the two and writes nothing, and the four new ones went in as Drafts
  under one cohort (#4939). Sam then ruled that Kristen manages the page and loads new stories in the manager first,
  so the manager stays the source.
- **A test that pins code framing for every story fails when a person adds one.** Read the seeded keys instead, so a
  new Draft does not turn CI red (the same shape as S816's `test-pins-persons-choice-in-data`).
- **Photo fit (#4940).** A framing written by code and a framing a person chose must be told apart: `frame.v` 2 marks a
  person's choice, and only that one travels to the public heroes. Logos are sized by a box after trimming margins,
  since the source files carry wide blank borders.
- **The MAP site's photo host** (`staging2.map.rccd.edu`) is blocked from a cloud session, so the four new photos come
  through the manager.

## S838 SkyPetrel (2026-12-18): a button that was never pressed was broken for three days

- **Refresh now answered 503 on every press from Dec 15 to Dec 18.** S818 shipped it with a jsdom guard and "not yet
  pressed on the deployed site"; the deployed `stories-sync-now` held no dispatch token, so the first real press
  failed. #5078 falls back to `LIBRARY_DISPATCH_TOKEN`, deployed on Sam's go (cpl-chat-deploy run 50319356294); Sam's
  press at 14:54Z answered 200 and stories-sync run 50320352350 succeeded. Lesson: a button that calls a deployed
  function is not done until one live press returns 200; a jsdom test proves the call, not the token behind it.
- **Progress the reader can see (#5045, draft):** Sam asked for *"popup progress bar that disappears when the process
  has completed successfully"*. The popup follows the Stories sync run, then the deploy, through GitHub's public API and
  closes when the deploy succeeds. COBIx caught a timing blocker (fixed in 3954551b): the popup must find the run the
  press started, not the newest run before it.
- **One focal point for four surfaces (#5045, A6 DECIDED by Sam, "Use that plan"):** a fixed-size draggable glass lens
  replaces Left-to-right and both Top-to-bottom sliders; Zoom and Show the whole photo stay; nudges sit in a "More
  framing" fold. The MAP website card's own fields and Source are gone; card previews read the story fields
  (display_name, path, college, quote or short_story). No data was deleted. COBIx's `.cst-cards` class collision was
  fixed by renaming the gallery `.cst-gallery` / `.cst-gcard`.
- **NEXT:** Sam tests #5045 on real photos; then F and G (the Organization selector, the Audience multi-select with
  per-audience views) as their own PR after #5045 merges (COBIx; Sam said the newer decision stands).

## S839 SkyShearwater (2026-12-18): one crop per view beats one framing for every view

- **What Sam found:** no single position and size worked on all the views (*"i can't seem to find a position and size
  for the photo that works on all views"*). The hero header, the slide show, the Fact Sheet card and the MAP website
  card differ in shape from 3:1 to 0.9, so one focal point plus zoom and nudges always cut someone's head on one view.
- **What landed:** a crop box per view (#5092, column `cpl_stories.crops`), locked to each view's shape, with the focus
  point kept as the default crop's start and kept in frame when a visitor's screen changes the shape (`cropWindow` in
  `library/story_hero.js`). Zoom, nudges, the safe zone and Show the whole photo left the panel. Sam's words: *"could we
  just use a tradition crop method for each view?"* and *"keep the focus point so when people resize their screen the
  image tries to keep the focal point as much as possible"*.
- **Organization and Audience (F and G, #5085, seed #5088):** an audience list a person can grow is a table
  (`cpl_story_audiences`, insert only for the team), not a fixed list in code.
- **Stacked PRs:** #5085 was stacked on #5045; #5045 closed at Sam's ask and its commits landed through #5085, which
  is the order to prefer when the earlier PR's own merge is no longer wanted.
- **NEXT:** confirm the nightly Stories sync carries `organization` and `audiences`; the Fact Sheet and MAP website
  crops stay preview-only while those cards draw from MAP's own site.

## S848 (2026-12-21): the hero header type, the hug, and the editor's crop (#5192, #5193)

- **A preview that draws its own layout drifts from the pages.** The manager preview used `SH.header()` while the Library, the Credential Catalog and the funding page each drew their own hero. Sam: *"the preview view should always be delivered in the prod views"*. The preview now draws the funding hero at its 1440px desktop width scaled down, and the live pages share the hug in `library/story_hero.js`. The rule covers one type at a time: hero header, slide show, website and fact sheet are separate types.
- **Measure a hug against the curve, never by eye.** The Library's lines ended at one straight edge, 7 to 122px off the ellipse; the funding page held 35 to 41px. The shared `hug()` writes its polygon to `data-shape`, so a check can compare each line's end with the ellipse minus 36px.
- **A control that works below the fold reads as broken.** The focus circle moved every preview, but it sat under a tall portrait photo, so the preview had scrolled away while it was dragged. Sam read it as doing nothing. Put a control and the thing it changes in one view.
- **An acknowledgment belongs beside the button.** Save already wrote *Saved* on a line under the panel's frozen top row; nobody saw it. The result now sits in the button row, top and foot, and the top one is a status region.
- **A starting crop must start where the page shows the photo.** Valencia's hero shows her whole photo anchored at the top (`contain`), but the default crop assumed a filled frame and cut across her mouth. A contained photo starts its box at the hero's anchor.
- **Logos that look missing may be a cached page.** All 38 published stories carried a logo that loaded on Pages; Sam's missing logos showed after a reload.
