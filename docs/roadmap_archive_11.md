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

## Moved from lanes/nc-learning-partners.md (S873 memory sweep)

### NC / Learning Partners

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** Noncredit + not-for-credit + adult-school + ROP + HS-Cx + apprenticeship CPL — the thinking doc, the six modes, and the COBI register tab.

#### Status

**The CAEP workbook arrived (S860, 2026-12-21, from Sam).** It is in the private vault beside the page's source, with a
build that files all 5,332 records with who teaches each, a match flag and a confidence. **The Commons list is built (S861):**
*Learning partner offerings (CAEP)*, `#commons/lists/offerings`, read-only, from `kb/caep_offerings.json`. The 2,049 online
catalog listings start hidden with a filter that shows them (Sam, 2026-12-21: *"1 y"*). A new export: the vault's
`build_offerings.py` and `build_descriptions.py`, then `kb/_build_caep_offerings.py`. **RULED (Sam, 2026-12-22):** publish all
5,332 records with their descriptions and any office inbox; leave out employee names, their contacts and phone numbers.

✅ **Thinking doc + tab + write layer DONE** (SkyPartner, #981–#989). **Next by value÷effort:** ① populate the 4 standalone NC institutions in MAP (at ZERO); ② EMS Corps landing page + 500-alumni outreach (28 colleges already articulated); ③ work the 49 dormant statewide exhibits; ④ the mirroring playbook; ⑤ the 26-college dental list. **6 "Needs Input" items open in-tab** — biggest is HS-articulation scale. ⭐ **Pre-apprenticeship CPL now has a named mechanism set (Sam, 2026-08-10)**: noncredit coursework · industry certifications · **clearing admission requirements for the apprenticeship itself** (the one nobody names — it speeds *entry*, not just completion). Sharpens this row: noncredit coursework is a *named source* of pre-apprenticeship CPL and the four standalone NC institutions are still at ZERO. `reference-cpl-at-the-pre-apprenticeship-stage`. **The funding metric is un-parked (Sam, 2026-10-22):** the noncredit share of each award keeps its FTES sizing and releases on outcomes a noncredit program can meet without the origination feed (a noncredit CPL coordinator and strike team; exhibits built or adopted for the program’s own courses; students awarded credit through them). The feasibility measurement of his 5% rule and the five calls sit with the [implementation-funding lane](reference/lanes/implementation-funding.md) and Open Asks Sheet 113; this lane’s thinking doc §11 ladder (NC-1 standing articulations, NC-2 credit awarded through them) is the order the proposal keeps. The tagging convention that makes the measure countable is this lane’s to write: an exhibit whose training agency names the noncredit program (today 67 of 2,446 unified titles name a high school, ROP or adult school as trainer; none names a college noncredit program).

✅ **Adult Education CPL Starting Points is live (S735 SkyAlvord, 2026-11-25, for Sam's meeting with the CDE Adult
Education Office and LWDA).** The page reads the CAEP noncredit inventory (5,332 records; 1,733 programs adult schools
deliver themselves) against MAP: Adopt now (one row per credential and region: Get credit at, Could adopt, the exhibit
to adopt; 441 pairings), Browse by credential, Adopt from one college, Build first (with Credential Catalog records),
Join the Commons, Ask partners, Read the method; filters for region, SOC major group, training site and what the program
prepares for (a certification or license: 667 programs at 140 schools), and a keyword search. The sidebar draws MAP's
exhibit card from its public collaborative-exhibits API, a Send a student link to each college's MAP landing page,
Request Quick Adopt, and the Catalog's Statewide recommendation and CPL-AI course match badges. 1,118 of 1,733 adult
school programs matched. Private original https://claude.ai/artifact/8WrsvrvViQtxJWPfeVzdfP; public copy
`library/adult-ed-cpl-starting-points/` (#3861, #3864, #3868, #3970 merged); source in CPLBrain
`04-projects/cpl-initiative/20261125_Adult_Ed_CPL_Starting_Points/` (samueltlee/CPLBrain#870 and #884, drafts; #884
stacks on #870).
- **DECIDED (S735):** a program joins a credential by its own name or its stated credential, never by its CIP title; a
  Quick Adopt exhibit must credit the credential itself (22 exhibits dropped, each with its reason); *could adopt*
  reads `statewide_prescriptive.js` (the held M-ID list), never the CER's `potential_colleges` (478 pairs to 261);
  every college name goes through `kb/college_short_names.json` (fixes *CaÃ±ada*, and its region resolves).
- **RULED (Sam, 2026-11-25):** *"Get Credit instead of Give credit ... because you might send your alvord student to
  Pierce to get credit"*; *"format like the credential catalog style, which is the style we use for most public tools
  like this"*.
- **Found (S735):** MAP's sandbox org CA MAP INITIATIVE COLLEGE (slug `CAMAP`) shows on two public exhibits
  (MAPICI-CRES1-1-001, MAPICI-DRES-1-001); Sam is telling Pedro. The page should drop it once MAP does.
- **Thin rows:** CNA, pharmacy technician and CDL each have only 1 to 3 colleges that could adopt.
- **Noncredit and ROPs added (S753 SkyAuk, 2026-11-29; Kathy's ask through Sam; #3970 merged `d6e66e33`).** The
  inventory's 422 college noncredit rows matched to a credential (419 programs at 81 colleges) are full program rows
  beside the adult schools; each row carries who teaches it (`ae`, `rop`, `nc`, field 15) and a "Pick who teaches it"
  filter reads it. A noncredit program's sidebar names its own college's credit: 64 sit at a college that already gives
  credit for the credential, 36 at one that could adopt. The CPL chip with the MAP pointer (CPL Pathways' `cplControl`)
  follows the credential title, is sized in em, opens the colleges that give credit, shows wherever credit exists and
  falls back to the statewide list when the row's region has none. Preview:
  https://claude.ai/artifact/9W1XV1DR3ZbF53XTnUW6Fj. The library check (run 46212552579) passed with 0 findings at
  01:45Z 2026-11-29.
- **68 credentials (S753).** Combined families split by named credential, each with a "not named" row: CompTIA into
  A+, Network+, Security+ and Tech+; OSHA 10 and OSHA 30; food protection manager and food handler card; water and
  wastewater operator; AWS and LA City welding. ASE and Microsoft Office stay whole.
- **RULED (Sam, 2026-11-29, comments on the preview):** the labels read *"1,733 adult school programs"*, *"1,550
  noncredit programs"*, *"64 noncredit programs with CPL"* and *"27 credentials with CPL at colleges"*; the tabs are in
  regular weight.
- **DECIDED (S753):** the published copy is the page's source; the S735 58-credential build never reached the vault,
  so CPLBrain's `build_data.py`/`build_page.py` make the 33-credential first version (`add_noncredit.py` and
  `split_families.py` run on the published data; CPLBrain#884). ROP coverage is the 14 ROPs and county offices CAEP inventoried; ROP programs for high
  school students need a second source (CDE CTE and ROP data). The noncredit subject titles
  (`kb/status/noncredit_subject_titles.json`) are keyed by college and course subject code, and the page's noncredit
  rows are programs (the inventory's Record ID carries the COCI program control number), so they join once a
  noncredit program-to-course link is filed; not built.

**The listing waits on Sam's press.** The check passed; Sam sets the public summary and the record title (*Adult Education and
Noncredit CPL Starting Points*) with *Publish to Public Library* on the piece's card, since a session cannot write a
public field; the next `library-publish.yml` run lists it ([library lane](reference/lanes/library.md)).

**The noncredit CPL chip, three PRs in order A, B, C, all LIVE (S765, S771, S772)** (Sara's mirror-pair rule, the Courses bot's review for COBIx, Dec 2; the order is Sam's, Dec 3, 1:26 PM PT). **PR A, LIVE (#4143, `ea16216e`, S771; the brief for it: `docs/notes/noncredit-mirror-chip-2026-12-03.md`):** `kb/_build_noncredit_mirror_pairs.py` and `kb/noncredit_mirror_pairs.json`: 3,738 pair rows, 104 colleges, bands 2,354 (90 to 100) / 451 (70 to 89) / 568 (50 to 69) / 365 (under 50); every row loads with a score and flags, `kb/crnc_mirrors.json` stays a confirming source (+8; its pairs with no title match carry as `crnc_only`). **Verified differences from the note (named in #4143):** Mt. SAC EMT 90 / VOC EMT90 scores 100, not the note's 40; Cabrillo ACCT 151A/451A sit under BUSI M1020, not M1019; Cabrillo has 142 rows, 77 at 100 (the note's "all 59 at 100" does not reproduce). 2,805 of the rows are public. **PR B, LIVE (#4148, S772; the page rebuilt in #4153, build `ac531ae34270`):** program-requirements-college.yml step=display, run 47251765331 on main `2636d0fe`, wrote 19,182 of 19,344 statements (162 missing: build statements with no live row, per the run log); the applied record is on main `257e56f8`, and #4156 put the run on `kb/receipts/noncredit_mirror_chip_s765.json` `display_run`. Live check: Cabrillo 40585 and 42431 both hold MAPCBEN-ITAB-1-001 and MAPCBEN-PTAW-1-001 (42431 held neither on Dec 2). `kb/_build_roep_display.py` and `cpl_pathways.js` read the pair table; the chip says "the credit version of this course" (never mirror or twin; a pair under 100 adds "Matched by course title; the college hasn't confirmed this match yet."); Mode of Learning N decides noncredit-sourced, Credit By Exam comes from the official CPL type, NCE is not an exhibit filter; join exhibits by exhibit id as well as credential (adds AP 14A MAPCXN-VI1, AP 32A MAPCXN-CPI, MUS 57B MAPCXN-MPIA; Cabrillo 59 to 62). **PR C, LIVE (#4158, `fa9c394c`, S772; approved by Sam, Dec 2, 2:36 PM PT):** this lane's Adult Ed page (`library/adult-ed-cpl-starting-points/`, built by `kb/_build_adult_ed_noncredit_exam.py` and `scripts/library_page.py`). Each college's noncredit program row lists "Exam credit through the credit version of a course", joined on college and program title (Accounting for Quickbooks: ACCT 463 through ACCT 163, MAPCBEN-Q-1-001); an "All noncredit programs" list per college from COCI's noncredit programs; one hunt row with owner and recheck for Cabrillo's 5 noncredit exhibits with no articulated course (MAPCBEN-PP-1-001, three Creative Careers exhibits, MAPICN-PORI1-1-001). Cabrillo reads 39 of 81.
- **RULED (Sam, Dec 3, 7:17 PM PT):** a noncredit course COCI lists as "Active - Teachout Only" counts toward exam credit, because students still take it; `COURSE_LIVE` stays as built (`d-noncredit-exam-credit-counts-teachout-courses-s772`, verified by Sam).
- **The page's source is in the vault (CPLBrain#906, merged):** `CPLBrain/04-projects/cpl-initiative/20261125_Adult_Ed_CPL_Starting_Points/page.html` (the Library record's `rebuild_from` folder had never been committed); `library_page.py` rebuilds the live page from it, apart from the accessibility line. A page edit goes into `page.html` first (`f-adult-ed-page-source-in-vault-s772`).
- **DECIDED (S772), LIVE as #4159** (merged 2026-12-04; the vault's `page.html` took its wording in CPLBrain#908, S773): COCI noncredit programs with STATUS Approved count too (`PROGRAM_LIVE` = Active, Approved): statewide page rows matched 275 to 311 of 419, programs with exam credit 66 to 70, Cabrillo unchanged at 39 of 81; hunt row `hunt-exhibits-noncredit-page-rows-no-coci-program` for the 4 rows with no COCI program (Bakersfield Security Guard Card, Santa Ana Dental Assisting and ECE Pre-Apprenticeship, De Anza Bookkeeping) (`d-adult-ed-approved-coci-programs-count-s772`, proposed).

- **LIVE (S857, #5244 `800609f5`, #5245 `09027c8b`; Sam's ask of 2026-12-21):** the page's College noncredit block covers every college COCI lists with noncredit programs, not only the 81 matched in CAEP: 2,807 Active and Approved programs at 106 colleges with their mirror-pair exam credit, rebuilt nightly in `cer-procedures.yml`. Detail in the Library lane.

**NEXT:** (1) the listing above, on Sam's press; (2) join the CAEP inventory into the Commons as a
learning partner offerings collection: registered S860 ([`data_sources`](reference/data_sources.md), *The CAEP noncredit
inventory*); **built S861**, and next it names the partners beside each credential; (3) widen the thin credentials (CNA, pharmacy tech, CDL) where an exhibit could
be built; (4) item ① of the value÷effort list above, the four standalone noncredit institutions at zero in MAP
(S602, COBIx #2891). **Re-measured live S775** (`chatbox_exhibits`, synced 2026-12-04 20:52Z): North Orange Continuing
Education 0, San Diego College of Continuing Education 0, Calbright College Non-Credit 0; Mt. San Antonio College 75,
with no separate noncredit entity in `map_colleges`. Populating them is data entry in MAP, which no session can write,
so it waits on a person; the hunt row `hunt-nc-standalone-institutions-map-zero` asks who enters it (owner Sam, recheck
2026-12-19; `f-standalone-nc-still-zero-2026-12-05-s775`).

## Moved from lanes/repo-size.md (S873 memory sweep)

### Repo size

**What this lane is:** keeping the tracker small enough to clone, check out and test, by moving bulky generated data
out of the git tree into private storage and holding the tree under a limit on every pull request. Issue #3476 is the
plan; Part 4 is the slimming, Part 5 the history rewrite.

**Sam's words (2026-11-17, relayed by COBIx on #3358 and #3476):** *"Let's move the bloated data out first thing and
make sure we don't allow to go beyond a limit."* and *"As cto you can restructure us."* `cpl_memory`
`sam-repo-size-limit-2026-11-17`; [`sam_rulings`](reference/sam_rulings.md).

#### What lives where

- **The tree** keeps code, docs, the generated files the site serves, and one small index entry per stored file under
  `kb/receipts/index/` (one file an entry, so branches never conflict over the index). From S695 the display applied
  records leave too (below); one stays in the tree only when its store fails.
- **The private Supabase Storage bucket `cpl-receipts`** (created by `supabase-migrate.yml` run 44255184017,
  `kb/migrations/2026-11-18_s680_cpl_receipts_bucket.sql`) holds what left the tree: program display receipts under
  `display/`, display applied records under `display/applied/` (S695) and dated row Trust-Card reports under
  `row_audit/`. Live count, S680: 141 under `display/` (1,596.1 MB
  stored), 165 under `row_audit/` (982.5 MB stored). One store module, `kb/_receipt_store.py`; its `PUBLIC_SAFE` table
  names the kinds a run may hand out.
- **Display receipts are never committed (#3495).** Git ignores `kb/receipts/program_requirement_records_display_*`.
  `step=display` on `program-requirements-college.yml` rebuilds the receipt on the runner, stores it, files its sha256
  index entry and only then applies it. Procedure: the [harvest lane](reference/lanes/program-requirements-harvest.md), *No display
  receipt is committed*.
- **Display applied records (S695, #3476 item 1):** the display job's step *Store this run's applied record in
  cpl-receipts* runs `kb/_receipt_store.py store-applied` on the run's record (kind `display_applied`, gzipped at
  `display/applied/<name>.gz`, `PUBLIC_SAFE`). The file leaves the runner's tree only after the bucket reads back bytes
  that unpack to its sha256 and its entry names its git blob; otherwise the record is committed as before.
- **Row audit reports (#3498, carrying #3501; KEEP 0 from S695):** `kb/_row_audit_prune.py`, run by
  `scripts/daily_build.sh`, stores every dated report, the day's own included, and removes each from the tree only once
  its index entry is written; a same-day rewrite of the newest report is stored beside the first (`supersedes`). It is
  time-boxed and can never fail the daily run. `kb/row_audit/latest.json` stays committed. The daily commit stages the
  removals and the entries in two `git add` commands, because a pathspec that matches nothing fails its whole command.

- **Fixed S863 (2026-12-22): three reports blocked the daily move.** The bucket held other bytes under the names of
  2026-11-24, 2026-12-02 and 2026-12-09, with no index entry in the tree, so the prune refused them every day and they
  spent all three daily uploads; the tree reached 2,000.6 MB. Such a report is now stored beside the older object, which
  the entry lists. `receipt-slim.yml` (`mode=apply`) clears a backlog in one run.

#### How a stored file comes back

- Re-apply a stored display receipt (the rollback): `step=display force="<receipt name> [<applied record>]"`.
- A rollback limited by a stored applied record names it by its old path,
  `force="<receipt name> kb/receipts/<record name>"`: the apply finds the entry and fetches the record to a temporary
  folder, checked by sha256 (`local_or_stored`), and refuses before any table read when the bucket cannot be read.
- Fetch one for a session: `step=fetch force=<receipt name>` hands it over as a one-day run artifact, for the
  `PUBLIC_SAFE` kinds only. COBIx found that a fetch artifact on this public repo would publish a private-bucket
  receipt; the table was the fix, confirmed by COBIx at 07:38Z 2026-11-18.
- A file removed by the one-time moves also stays in the parent of the commit that removed it.

#### The limits (#3490, `scripts/repo_size_guard.py`)

A step of the `lints` job, so a red guard is a red `test`, and `repo-size-guard.yml` beside it: no added or changed file
over 5 MB outside the shrink-only list `.github/repo_size_exceptions.txt` (68 entries, 810.7 MB; a listed file may not
grow past 1.5 times its listed size); 25 MB compressed a pull request; the tree's total under 2,000 MB; a weekly job
that fails when `main` grew more than 50 MB compressed in 7 days. Tests: `tests/repo_size_guard_test.py`.

#### What landed (S680, 2026-11-18)

- #3495 merged (`main` 25c79493): the display path through the bucket; second reader's three findings fixed.
- #3498 (+ #3501): 141 display receipts (2,266.4 MB in the tree) and 165 row audit reports left the tree after the
  one-time moves (runs 44259862567 and 44258551009), each verified by sha256; `tests/receipt_move_gate_test.py` holds
  every removed path to an index entry.
- #3490: the size guard. COBIx on #3490 (08:49Z, not blocking): a red weekly run reached nobody, and the cron's pushes
  skip the file rules; fixed in the wave: the weekly job stays on the failure watch list, and weekly mode lists the
  over-limit files on `main`.
- #3498, #3501 and #3490 landed inside the wave PR #3504 (one merge of `main`, one CI run, one squash).
- Measured on the wave's tree: the tree 1,619.8 MB (was 4,862 MB); a depth-1 download 438.6 MB (was about 2.0 GB).
- **FACT** `f-display-receipts-hold-no-person-data-s680`: the conductor scanned all 141 committed display receipts and
  found no email address and no person key, so the history rewrite is a size question only (COBIx agreed).

#### The first display build through the bucket (S681, 2026-11-18)

- **DONE** (`m-display-build-through-bucket-s681`): #3507 (carried by the wave #3509) built `545de21a6edc` from `main`'s
  records with `kb/_build_roep_display.py` and committed the page alone. `program-requirements-college.yml`
  `step=display` run 44286209178 (dispatched on the branch 10:31Z, succeeded 10:42Z) stored
  `cpl-receipts/display/program_requirement_records_display_2026-11-13_545de21a6edc.sql.gz` (18,109,323 bytes, sha256
  `fbfa00dd…0e0e`), filed its index entry under `kb/receipts/index/` and committed the applied record
  `kb/receipts/program_requirement_records_display_2026-11-13_545de21a6edc.applied_44286209178.json` (1.5 MB): 18,209
  planned, 18,209 written, state confirmed, 0 errors. Live: 18,209 rows on the build; 31 rows outside it keep older
  builds.
- The table's prior build was `f0f1ee88c04f` (18,204 keys; 5 null), not `cdd185495ce4`; both receipts are in the bucket
  index, so the rollback (`step=display force="<receipt name> [<applied record>]"`) is reachable.

**The base is the merge commit's first parent (#3559, `cf7f6ca0`, S686).** An older PR's event `base.sha` can sit a day
behind `main` (#3511 measured from `afc29292` under a merge onto `5a7a6f24`: 1,490 files and 36.6 MB, the daily bot's
6.8 MB row audit among them, read as the PR's own). Both guard steps now read the base from `HEAD`'s first parent, with
the event value as the fallback, and log both.

#### The applied records and the row audit reports (S695, 2026-11-21)

- **Built** (branch `claude/s695-repo-slimming-receipts`): the `display_applied` kind, `store_applied`,
  `local_or_stored` and `store-applied` in `kb/_receipt_store.py`; the display job stores its own record; the rollback
  reads a stored record through its entry; KEEP 0 in the prune; the gate in `tests/receipt_move_gate_test.py` covers
  applied records; `.github/workflows/receipt-slim.yml` (dispatch only, the `daily-dashboard` group) moves the
  committed ones once. The move gate holds every removal to its entry: an applied record by its git blob and
  sha256, a row audit report by its size and sha256 (`gate` in `kb/_row_audit_prune.py`); `receipt-slim.yml` runs it
  on its own commit before the push. The undo is the bucket copy by its entry, or git history.
- **Measured before the move:** 139 applied records, 124.7 MB; 14 dated row audit reports, 99.7 MB (7.1 MB each, the
  newest three missing from the size guard's exceptions list, which the weekly listed-file check fails on).
- **To finish:** after the merge, dispatch `receipt-slim.yml` with `mode=dry-run`, then `mode=apply`. The apply commits
  the removals, their entries and the shrunk exceptions list to `main` in one commit, after the gate passes.

#### Part 5 runbook (the history rewrite)

**Sam's go (2026-12-04, 7:30 AM PT):** *"Repo-size Part 5 history rewrite: go, on a quiet night with no PRs open, per
docs/reference/lanes/repo-size.md."* `cpl_memory` `d-repo-size-part5-history-rewrite-go-sam-2026-12-04`. Rule 5's one
permitted rewrite of `main`. The executor is `.github/workflows/history-rewrite.yml` (dispatch only): `main`'s ruleset
21839496 (`deletion`, `non_fast_forward`; bypass Integration 262318) stops a session's force-push. Guard:
`tests/history_rewrite_workflow_test.py`. **LIVE (#4187, S774):** the workflow is merged and pinned in the `daily-dashboard` group. **OPEN
#4190** (`claude/history-rewrite-notes`): COBIx's five notes on #4187 and his blocker (both run-status reads fail
closed: a `for` loop in a command substitution reports only its last pass); it waits on CI and COBIx's re-review.

- **What it removes:** `.github/history_rewrite_paths.txt`, one list for the live-file check and `filter-repo`: the
  display receipts (`kb/receipts/program_requirement_records_display_*`, which also catches the applied records), the
  videos and audio under `prototype/` (mp4, mov, webm, m4a, mp3, wav) and `exports/unified_courses.xlsx`. Every commit
  stays (`--prune-empty never`); HEAD's tree must be the same object before and after.
- **It refuses** on any open PR, any other run queued or in progress on `main`, `rewrite` without `confirm` =
  `REWRITE MAIN HISTORY`, or any listed path still at `main`'s HEAD. **As of 2026-12-04 HEAD holds 68**: 67 videos and
  audio under `prototype/funding_video/` and `prototype/noncredit_video/`, and `exports/unified_courses.xlsx`. NEXT 2
  (move them out of the tree) comes first, or the run stops at that step.
- **Backup:** a bundle of the full mirror (`refs/pull/*` included) in `cpl-receipts` under
  `history/<UTC stamp>_run<id>_<attempt>/`, as gzipped 40 MiB parts and `manifest.json` (the bucket takes 50 MB an
  object and gzip or JSON), read back part by part and as a whole by size and sha256 before `filter-repo` runs.
  Restore: `python3 scripts/history_backup.py fetch <prefix> repo.bundle` on a runner with the service key, then
  `git clone --mirror repo.bundle`.
- **Steps:** (1) dispatch `mode=dry-run` on `main`; read the step summary and the `history-rewrite-report-<run>` artifact
  (count-objects before and after, commit counts, the tree check). (2) On a quiet night, outside the cron rungs
  (06:17, 09:17, 12:17 UTC; 30 minutes clear), every PR merged or closed, dispatch `mode=rewrite` with the phrase.
  The dry-run's duration sets how wide that window must be: the run holds the `daily-dashboard` group, and a newer
  pending run in the group cancels an older one, so a cron rung inside the window can drop. It
  disables every active workflow with a timer (the list goes to the summary), pushes `main` alone with
  `MERGE_BOT_TOKEN` and a lease on the old head, and re-enables exactly that list in an `always()` step. (3) After a
  push: every session and clone re-clones (Sam's Windows clone and the vault clones included; `/coord` tells the live
  sessions), stale `claude/*` branches are deleted on Sam's list, the tags (`catalog-files`, as of 2026-12-04) are re-pointed
  at rewritten commits or deleted, since each still holds the old objects, and someone opens a GitHub Support request to purge
  the cached objects behind the old pull requests. Open PRs from before are re-created, never rebased (the playbook).
- **Unverified:** whether `MERGE_BOT_TOKEN` may bypass the ruleset (the run says *REFUSED* plainly and re-enables the
  timers); whether the job token's `actions: write` may disable and enable workflows; the bucket upload of a
  multi-GB bundle in parts (the dry-run proves it).

#### The Pages site (S791, S792)

The deployed site was 1,011 MB until #4541 (S791) published `kb/course_outcomes/queue.json` alone and withheld `kb/course_outcome*`, which took it to 796 MB (run 48661202532). #4558 adds a `pages_size` job that fails at 900 MB. **DECIDED (Sam, 2026-12-10, 5:39 PM PT; COBIx #4560 item 5):** withhold the seven unlinked video drafts. A literal withhold under a published folder was not excluded, so the export needs a change first; target about 713 MB. Built as #4562 (No blockers on `4c83ef6d`; 796 to 713 MB). **NEXT:** #4562 merges after #4561; then `tests/pages_size_guard.test.js` `isPublished` subtracts exclusions, `pages.yml`'s `awk $2` stops cutting a withhold name with spaces, and the `pages_size` limit drops toward the new size.

#### NEXT, in order

0. **Dispatch `receipt-slim.yml`** (`mode=apply`) once this lane's S695 PR merges, outside the daily cron windows
   (06:17, 09:17 and 12:17 UTC; keep 30 minutes clear): it shares the `daily-dashboard` group, and a newer pending
   run in a group cancels an older pending one. Then the workflow has nothing left to move and a later PR may remove
   it.
1. **Part 5, the history rewrite: go given (Sam, 2026-12-04).** The workflow is built (*Part 5 runbook*, above); it
   runs after NEXT 2 empties HEAD of the listed files: dry-run first, then rewrite on a quiet night with no PRs open.
2. **Recheck 2026-12-11.** The spreadsheet export and the videos out of the tree; the PR that moves them lowers `TOTAL_CAP_MB` (1,500 MB, then
   1,000 after Phase 3).
   - **Started S863 (2026-12-22):** five superseded, unlinked cuts of the funding film left the tree (Scenario 2 v10, v11,
     v12 and narrated drafts 3 and 4; 58 MB). `git show <parent>:<path>` returns one until the history rewrite.
   - **Before the rewrite:** the Noncredit Summit film (both cuts) and the linked funding cuts need a copy outside git,
     and the Library records that link a pinned commit need new links. The tree grew about 45 MB in the week to
     2026-12-22, most of it `kb/content_remint_out/` and `kb/misfile_remint_out/` receipts.
3. Cap the timed workflows' commits (once a day), in a plain session (`d-slimming-to-plain-session-s683`: Sam's routine
   prompt of 2026-11-17 keeps conductor runs to collection; S683 left this, 4 and 5 untouched).
4. The session trim (Part 3A), with COBIx in a plain session: as written it assumes a session rooted at the repo, while
   ours root at the parent with three repos (the repo's own settings do not load; the environment's setup script
   installs the guards at the root), and a trimmed tree breaks `check_generated.sh` and the tests until the data
   folders are added back.
5. `START_HERE.md` and the `CLAUDE.md` cut, after COBIx's rulings digest (the guard already warns past 600 and 2,000
   words), in a plain session: the cut moves doctrine every session loads.
6. Worker worktrees under `.claude/worktrees/` take about 2.3 GB each (six took the disk from 27 GB free to 13 GB):
   remove a finished worker's worktree once its head is pushed (S681).
7. **#3526 merged (`d-dependency-map-on-main-s683`):** one job on `main` (`dependency-map.yml`) rebuilds
   `kb/dependency_map.json`, `docs/reference/dependency_map.md` and `cobi_admin_surface.js` once an hour on a timer
   (S698, #3476's cap on timed commits: a rebuild per merge wrote 17 map commits in two days; `d-dependency-map-hourly-s698`); a PR does
   not run `kb/_build_dependency_map.py` and leaves them as `main` has them. COBIx's two follow-ups: the suite shards
   still read the committed map, and `check_generated.sh` should print its own line when the builder crashes (rc 2).

## Moved from lanes/memory-tab.md (S874 memory sweep)

> The lane as it stood before Sky 874 made it the one note for its workstream. Kept word for word, links re-pointed.

**What this lane is:** Drafting a memory row from a typed topic, reading the entries back, and curating them.

### Status

✅ **THE PUBLIC DIGEST AND THE RULINGS PAGE (Sky 869, 2026-12-23).** DECIDED, Sam's to revise:
- **What `docs/memory/cpl_memory.md` may show.** The repo is public and every row is internal, so
  `kb/_build_cpl_memory_doc.py` lists a row only when it is verified, is a decision or a pitfall, and its slug already
  stands in another committed file; it shows the date, slug and title. Rebuild it at a full checkpoint from the export
  its docstring gives. It replaced the July hand-written page.
- **`docs/reference/sam_rulings.md` stays written by hand** and is not generated from the table. Its *Where* and
  *Governs* cells hold links the table does not, and `kb/_check_sam_rulings_parity.py` finds any row that parts from
  the table. Every dated row names its slug as of this date.
- **The proposed rows are swept by kind.** Of 3,069, the 99 that ask or warn (question, risk, opportunity, wishlist)
  were read against the code and the lanes: 10 are settled and marked so (receipt
  `kb/receipts/cpl_memory/2026-12-23_s869_open_row_sweep.json`). The dated pitfalls, facts and decisions stay as they
  are; a session that finds one wrong marks it then. **NEXT:** reread the open rows that are left at a full checkpoint.

✅ **AUTOGENERATE + BRIEFING + CURATE ACTIONS LIVE; BRIEFING CONFIRMED BY SAM IN A BROWSER (2026-08-25) — do not re-ask.** Corpus after the 2026-09-05 audit: **496 proposed / 303 verified / 14 stale / 39 inactive.** ⭐ **THE HOPPER WAS TESTED END TO END (SkyGrain S229, 2026-09-05, Sam's ask: *"test all the unverified memories … against what we know is most current knowledge and clear out anything stale"*).** All 527 proposed rows were read against current truth (lane files, `CLAUDE.md`, code, the live tables, verified rows) by thirteen read-only auditors, one per workstream, every verdict carrying a file:line, a query or a slug; a mechanical spot-check found 1,150 of 1,240 file citations verbatim. **31 rows cleared** (11 stale, 20 superseded with a pointer to the newer row), every write one guarded statement keyed on `id`, logged with its before-image under actor `SkyGrain S229` (receipt: [`kb/memory_audit/2026-09-05-receipt.json`](../kb/memory_audit/2026-09-05-receipt.json)). **352 rows corroborated at high confidence and HELD** — the corroboration gate lets a second session promote them, but that doubles the tab's default list and thins the Briefing's share per entry, so it waits for Sam's yes. **144 rows on a plain-English sheet**: 86 human-sourced (his own rulings overturned by his later ones, mostly the funding model), 13 open direction items, the rest medium-confidence. ⭐ **Structural rot is RARE, staleness is SEMANTIC:** 3 dead paths in 653 citations and 1 near-duplicate pair, against 31 claims a later ruling overturned. ⭐ **THE TABLE HAS A LINT NOW** — `kb/_memory_audit.py` (twelve rules, receipts under `kb/memory_audit/`, 47-check guard in CI) closes the gap DR-19 recorded. ⚠️ **Sam's two rulings this run (2026-09-05):** the OLDER memories are the concern, not the recent ones (202 rows were over three weeks old; 131 of them are now cleared or corroborated) — and **a decision sheet reads in PLAIN ENGLISH**, since the entries are technical. ⚠️ **Paging a slice with `order by created_at` is unstable on ties** (two auditors got a duplicate and a skip); order by `(created_at, id)`. ⚠️ **The auto-mode permission layer declined a bulk write handed to a subagent and the command that prepared it; the direct, receipted, status-guarded statement went through** — a bulk write is the session's own hand, one statement, never delegated. **Still open from before:** the false stamp (`funding-overlay-holds-the-live-priorities`: stale, `verified_by` "measured live + merged PR"), 38 verified rows naming no verifier, 28 proposed rows already carrying a human verifier (real attribution, never swept — Sam's to promote), 6 rows with no slug, 2 pre-existing `superseded_by` pointers naming no row, 9 dead paths and 8 dangling `related` pointers. ⭐ **THE SHEET TAKES REPLIES (SkyKeep S230, 2026-09-05, #1481; Sam: *"add decision chips on each memory decision sheet item so I can record my responses for you and add any clarifying notes needed"*).** Every item carries reply chips (Yes takes the recommendation; Keep · Retire · Edit · Later; item 1 offers *Older only*; the class rulings Yes · No; the 31 retired rows *Undo*), a **Follow up** toggle independent of the verdict, and a note — **and so does every memory a batch item lists** (Sam: *"I need the response controls on each memory, not just on the whole batch"*): 76 compact blocks under items 2 and 3, ids `<item>.<reference>` (`2.o3`), chips read off the batch's ask (Verify · Hold out · Rewrite · Later under a verify batch; Retire · Keep · Later under a retire batch — the first chip NAMES the action because Sam found a Yes under a claim-shaped title reads both ways, 2026-09-05; a reply saved before that relabel carries `v: "yes"` on an entry and means the batch's recommendation for that memory). On the artifact the replies save to its own store (`replies/<item>`: `item`, `ref`, `v`, `note`, `fu`, `t`) and the session reads them back with the Artifact tool's `read_db`; opened from the repo they stay in the browser and *Copy replies* builds the numbered line the how-to box describes. Added by `kb/_decision_sheet_replies.py --inject` (idempotent, marker-guarded) because ⚠️ **the committed sheet builder predates the sheet** — S229 evolved it in-session and the version that produced item 2 and the section order was never committed, so re-running it would REGRESS the sheet; never re-run it over the committed file. The artifact's wake subscription was refused by the service (a session credential is required), so no session is woken by a reply: the next session reads the store on arrival. ⚠️ **The store's echo is FROZEN** — the first script adopted it as state and silently lost every click after an item's first save (Sam: *"it doesn't turn blue but does say response was saved"*; the store showed memories at versions 2 to 6 with one `t` each); fixed the same day by copying in both directions, strict mode and a state line in words (*Saved to the sheet: Retire, follow up.*), guarded by `tests/decision_sheet_replies.test.js` against the committed sheet with a store stub that freezes. **Sam's in-chat replies of 2026-09-05 are replies too:** `3.bog-amendment-is-funding-authority` is retire + follow up (his Follow up click was lost to the bug), and his Yes on `3.nc-funding-targeted-plus-advisory-column` means retire (*"Yes to mean means that I agree it is no longer true"*). ✅ **THE FIFTEEN ROWS S281 AND S283 STAGED LANDED 2026-09-24** (receipt `kb/receipts/cpl_memory_2026-09-24_s285.sql`; each re-read against the day, six changed, one written superseded). ⭐ **ONE CALL PER WRITE (Sam's SQL budget ruling, 2026-09-24):** rows, log and verify as three statements in one `execute_sql` call; only a data-modifying CTE hides its rows. **NEXT:** ① READ Sam's replies from the store first (`read_db`, collection `replies`; a reply names `item`, `ref`, `v`, `note`, `fu`, `kind` item / entry / done, `parent`) — the 352 promotions are item 1, and an entry reply (`2.o3`) overrides its batch for that one memory; ② execute his verdicts from the receipt; ③ a second reading of the 33 medium-confidence confirmations; ④ raising the 20,000 cap needs a `cpl-chat` deploy (his call); ⑤ run the lint whenever the hopper is worked. Story: [`docs/cobi_memory_tab_lessons.md`](cobi_memory_tab_lessons.md); durable [`a-memory-table-goes-stale-in-its-claims-not-its-links`](kb-notes/methodology-a-memory-table-goes-stale-in-its-claims-not-its-links.md) · [`a-silent-input-cap-is-a-content-swap`](kb-notes/methodology-a-silent-input-cap-is-a-content-swap.md) · [`when-a-corpus-does-not-fit-the-order-is-the-selection`](kb-notes/methodology-when-a-corpus-does-not-fit-the-order-is-the-selection.md).

⚠️ **A SESSION LOGS ITS MEMORY WRITES THROUGH `execute_sql` (Sam's yes, 2026-09-23, evening sheet item 3).** The playbook's step 6 logs every write to `cpl_memory_log` and checks the log landed. `scripts/supabase_sql_guard.py` lets a session write `cpl_memory` and INSERT into the log; an update or a delete of the log keeps the deny. Until that day the guard denied the log insert: S280 logged through `apply_migration` (its log note says so), which S281 ruled out, and S284's eight rows sat unlogged until the change merged. A session's edit to its own guard draws the auto-mode classifier's `[Self-Modification]` refusal; this one went through on Sam's direct yes.

## Moved from lanes/governance-team-enablement.md (S874 memory sweep)

> The lane as it stood before Sky 874 made it the one note for its workstream. Kept word for word, links re-pointed.

**What this lane is:** Decision rights (who decides what), acceptance standards per input, and which cadences actually run — plus onboarding as the team grows past Sam.

**Conductor mode is retired (Sam, 2026-11-15):** one Opus 5.5 session works the queue, and a handoff carries no `## Conductor settings` block (checkpoint step 8; [`scheduled_sessions`](reference/scheduled_sessions.md)). The S638 paragraph: [`governance_lessons`](governance_lessons.md), *Moved from the lane (S666 checkpoint)*.

**The ask test (Sam, 2026-11-16, relayed by COBIx on issue #3358 and #3395; CLAUDE.md *Decide, carry out, record*, merged #3395 `d35d8d53`):** *"it's better for sky with your collaboration to pick a side when ambiguity is the current state, run with it, and I will see how it looks when I can see it in action."* An ask is filed only for an irreversible act, an external send, a go-live, a touch of student or staff data, or a delete of college- or person-entered data, beside the standing list (a public KB merge, funding figures to colleges, the program's name, who does what, a cost above a limit, reversing a dated ruling, a call a lane marks as his). Everything else is decided, recorded in `cpl_memory` and the lane, and reversed if he reacts; an ask never blocks the queue, nothing settled is asked again, and a person's save wins (`d-person-saved-never-returns-s666`). First carried out the same day: Honors step 2 applied as not a hold (`d-honors-step2-applied-not-a-hold-s666`, [commons](reference/lanes/commons.md)). The safety check refused adding `apply_migration` to `.claude/settings.json`; COBIx dropped that ask, and migrations stay on `supabase-migrate.yml`.

**The Execute SQL prompt is the app's (Sam, 2026-11-16):** the paragraph as it stood, [`governance_lessons`](governance_lessons.md), *Moved from the lane (S778 checkpoint)*; the rule is in CLAUDE.md, *Decide, carry out, record*.

**DECIDED (S778; COBIx, issue #4310; OPEN #4312, draft, head `7b16f7ee`): the Rule 9a practice.** At WARN (110,000
tokens left) a session runs a full checkpoint, then finishes only the merges and Ready lines its handoff names and
starts nothing new; it runs the meter at start, after every 10 PR wake-ups or merge sweeps, and before any done; it
never writes "session done" until the next handoff sits in an open, ready PR; a night run past 50,000 bytes of handoff
writes `docs/session_<N>n_<date>.md`; a session reads only the handoff's first 150 lines at start. **NEXT:** #4312's
gates; then a small docs PR moving the daytime size-rule sentence in `docs/reference/scheduled_sessions.md` (end of
Step 0's queue-lock paragraph) to the end of *A daytime code session takes the night's number* (COBIx on #4312).

**DECIDED (the S642 conductor): a worker brief that adds a test file names its floor in `tests/check_floor.json`** (`p-check-ledger-floor-fails-new-tests-s642`); the paragraph: [`governance_lessons`](governance_lessons.md), *Moved from the lane (S678 checkpoint)*.

**Landed (#3266, S649):** four guard fixes; [`governance_lessons`](governance_lessons.md), *Moved from the lane (S653b)*.

**DECIDED (Sam, in session S639, 2026-11-11; `sam-cobix-relay-confirms-2026-11-11`):** a ruling COBIx relays is confirmed and recorded as Sam's, with his verbatim words and "relayed by COBIx" as where they reached the session; the conductor takes COBIx's findings and information as given and pushes back only where it disagrees. Sam's words: "confirmation can count in this session or relayed from cobix--remember, ask forgiveness, not permission:)" and "trust what cobix says and only push back if you disagree with his recommendation, action, information. Forward motion is good motion." The two-rounds rule and the hold list in `CLAUDE.md` stand.

**DECIDED (Sam, S639, 2026-11-11; `sam-sheet-carries-conductor-decisions-2026-11-11`):** the decision sheet carries the conductor's decisions (Decided, Evidence, Carried out with how to reverse it); a card that needs him carries steps and links (Sam, 2026-11-13). The paragraph as it stood: `docs/governance_lessons.md`, *Moved from the lane (S648 checkpoint)*; mechanics: [`conductor_mode`](reference/conductor_mode.md).

**The Pierce question is closed (Sam, 2026-11-11, `sam-pierce-drop-was-its-own-cleanup-2026-11-11`):** moved verbatim to `docs/governance_lessons.md`, *Moved from the lane (S648 checkpoint)*. Nothing goes to MAP or ITPI.


**LIVE: the `live-counts` environment** (Sam, S647, 2026-11-13; `sam-live-counts-environment-2026-11-13`): it holds `SUPABASE_SERVICE_KEY` for `main` only; groups 1 and 2 moved (#3334, #3425), census guard `tests/service_key_environment_test.py`. The paragraph as it stood: [`governance_lessons`](governance_lessons.md), *Moved from the lane (S792 checkpoint 2)*.

**DECIDED (Sam, 2026-12-10): the tiered merge gate and the speed rules.** (a) About 3:10 PM PT (S791): COBIx's anchored *No blockers* gates only high-risk PRs (migrations and SQL, funding text and figures, data-write plans, `.github/workflows/**` and the gate, the `cobix-review` label), built in #4549 (`scripts/cobix_merge.py`; `r-cobix-review-high-risk-only-sam-2026-12-10`; [`branch_policy`](reference/branch_policy.md#the-tiered-merge-gate-sam-2026-12-10)). (b) 5:02 PM PT: a low-risk PR merges on non-draft plus a green `test`, with no Ready line; a COBIx *Blockers* verdict still holds it, and a draft is not done (#4557, open, No blockers on `02fba546`). (c) `check_generated.sh` runs before a push only when it changes `kb/*.py`, a generator or `kb/status/`; a docs-only push runs `kb/_build_docs_index.py --check` (#4554, #4556). (d) Subscribe only to PRs awaiting a COBIx verdict; Rule 9 counts human commits (#4556). (e) 5:38 PM PT: a newer `main` push cancels a waiting JS-tests run (a concurrency group), and main-green readers skip a canceled run; #4563, awaiting COBIx (high-risk). (f) Database writes go only through `kb/migrations` and `.apply` (relayed by COBIx as Sam's 7:33 AM ruling; its record was not found). **NEXT:** #4557 and #4558 (the lints rebalance: six steps off shards 1 and 5, projected 12.7 to 13.5 minutes from 16.5) merge once #4561 greens `main`; COBIx #4560 item 1, refresh `tests/durations.json` and the stale comment at `js-tests.yml` lines 281-282; item 2 only with timing proof; not item 3.

⚠️ **RISK (COBIx on #3334; `key-rotation-two-copies-until-pending-empty-s653b`):** until PENDING is empty, rotating the Supabase service key means updating both copies, the environment's and the repository's; one alone fails half the workflows.

**DECIDED (the S653b conductor; `d-key-readers-environment-groups-s653b`):** one environment, `live-counts` as it stands; a workflow moves only when every run of it is on `main` (its triggers, its last 30 runs, no playbook dispatching it on a branch). **NEXT:** (1) done (S678): group 2's two scheduled workflows ran green in `live-counts` (above); (2) `daily-dashboard.yml` in its own PR, after group 1 has run on its schedules; (3) the branch-run files (12), once they dispatch on `main` with a data-branch input or split a keyed job gated on `refs/heads/main` (#3232's shape). **Yours to do (Sam), only when PENDING is empty:** remove the repository copy of `SUPABASE_SERVICE_KEY` (a card then, never before). Sam, in session S653b, 2026-11-14 (`sam-fact-sheet-no-header-logo-2026-11-14`): "Guide me when the service key needs to go". So when `tests/service_key_environment_test.py`'s PENDING list is empty, the session gives him a *Yours to do* card with numbered steps and the link https://github.com/CPL-Initiative/cpl-project-tracker/settings/secrets/actions (Repository secrets, `SUPABASE_SERVICE_KEY`, Delete), then reads one scheduled run of a moved workflow. (4) From #3227's review (S648), outside that PR: the post-deploy `{}` calls to `program-requirements-extract` wait on a key the session does not hold (COBIx asked on #3227).

**DECIDED (the S653b conductor; `d-test-counts-only-on-pull-request-s653b`; #3332, #3337):** a test counts as run only when a workflow with a `pull_request` trigger names it in a step that can fail; grouped steps go through `scripts/test_group.sh`; guard `tests/every_test_runs_test.py`. The paragraph as it stood: [`governance_lessons`](governance_lessons.md), *Moved from the lane (S655 checkpoint)*.

**DONE: card 10 (Sam, [Open Asks Sheet 198](https://claude.ai/artifact/4C48Gufarc7L11b34Gu6Hy) card 10, 20:34Z 2026-11-14; `sam-sheet-198-answers-2026-11-14`): "forty"; #3351 `c0cf44b9`, S655.** Every paid model caller is gated at $40 a run through the one spend meter, `kb/_spend_meter.py` (`STANDING_LIMIT_USD`; **DECIDED** `d-one-spend-meter-s654`, [harvest lane](reference/lanes/program-requirements-harvest.md)), now on `main`: #3351 carries the reland of #3330 and #3327, which had merged into a stacked base, never `main` (`p-3330-merged-into-stack-base-s655`). **DECIDED** `d-classifier-asks-what-fits-s655`: `cer-classify` asks the longest front run of titles that fits $40, simulated post by post at three attempts a post, leaves the rest for the next night and ends green with a warning; red (`classifier_held`) only when no chunk fits. At 173,548 characters of rules a post is $5.74: 6 of 27 chunks, 90 of 400 titles, $34.46 a night. **DECIDED** `d-chat-priced-at-dearest-accepting-model-s655`: `cpl-chat` is priced at $5/$25 (Opus 5, 4.8 and 4.7 accept Sierra's request), $0.7048 an answer: smoke $23.96, preflight $7.05, health $1.41, ask $0.70, the A/B at most 56 answers ($39.47; the 70-answer run is refused). `cpl-news-harvest`: 9 calls, $27.27. `CALL_MAX_USD` $1.55. `_second_reader.run()` refuses a refused rate before any call; a test computes `M.worst_case` over the committed requests. **NEXT, at the next function deploy:** the functions return usage (the callers then move to the meter's hard stop and the classifier's fit loosens), and `maxRetries: 0` on `new Anthropic()` in the extraction function and `cer-classify` (the gate reserves three attempts until then). The paragraph as it stood: [`governance_lessons`](governance_lessons.md), *Moved from the lane (S655 checkpoint)*.

**District profiles landed (S648, #3246; #3198):** COBIx's schema 1, README and LACCD example in `kb/district_profiles/`; no staff or student detail found. Next: the builder, a Rule 10(a3) question before it writes ([harvest](reference/lanes/program-requirements-harvest.md) NEXT 7).

### Owned rows — DR-24, DR-25, DR-26 (2026-09-08)

**The register had ONE owned row for months.** Every `owner` was null except
DR-24 (Sam, 2026-09-07). Two more landed on 2026-09-08, both Sam's, both from
work that could not ship without them.

⭐ **DR-25 — the subject–discipline edge** (Sam, 2026-09-08): subject → discipline is the primary edge and `kb/reference/subject_discipline_map.json` its authority. The paragraph as it stood: [`governance_lessons`](governance_lessons.md), *Moved from the lane (S655 checkpoint)*.

⭐ **DR-26 — the live-session banner.** SkyView's first outward write surface,
and a disclosure decision rather than a display setting: the link points at a
Claude Code session, which is private by default and may carry code and
credentials from private repos. ⚠️ **THE AUDIENCE TOOK THREE PASSES**, and the
register records all three because each was wrong differently:
`is_allowed_reviewer()` (10 people; **34 of the 42 team members are not in it**),
`is_map_team()` alone (exact, but demanded a sign-in Sam did not want), and
`is_map_team() OR team_pass_ok()` (the phrase as the trade — a shared secret,
wider than the roster, far narrower than the public). **Writing stays
`is_map_team()`**: a phrase holder may see the banner and never point it.

⚠️ **"Not signed in" and "only the team table" cannot BOTH hold.** Identity comes
from a credential. With none, the server sees an anonymous visitor and cannot
tell a team member from anyone else. Any surface asked for both gets the same
answer: name the trade, do not pretend it is absent.

**The banner's two switches (2026-09-09)** moved verbatim to [`governance_lessons`](governance_lessons.md), *Moved from the lane (S653b)*; the notice that fixed it is the next line.

✅ **BUILT 2026-09-10 (#1537): the expired-banner notice to its author**, and its lesson (failing closed and failing silently are separable): moved verbatim to [`governance_lessons`](governance_lessons.md), *Moved from the lane (S653b)*.

⚠️ **DR-26 REVERSED TO OPTION B (Sam, 2026-09-10) — a session DOES set the row
now.** *"It's a hassle to do it that way; I'd prefer it be automatic ... perhaps
add an opt out."* The opt-out is `cobi_live_session.auto_announce`, on by
default, in Admin. ⚠️ **What he asked for could not be built:** "automatic as
long as I set the CC session public" needs a visibility signal, and nothing
exposes one — so the banner may now point at a Private session and the team
sees a link that will not open. Option A's fail-closed property is gone; the
failure is a dead link, and the banner copy names it. Procedure, the two things
a session cannot know, and why the hook is only a hint:
[`docs/reference/live_session_banner.md`](reference/live_session_banner.md).

⚠️ **Rule 10 a3 worked as designed** (DR-25 and DR-26): The paragraph as it stood: [`governance_lessons`](governance_lessons.md), *Moved from the lane (S655 checkpoint)*.

### Status

**RULED (Sam, 2026-12-19, S841; `r-cobi-sends-no-email-on-its-own-sam-2026-12-19`): COBI sends no email on its own.** *"I don't want COBI sending any emails on its own."* No session, workflow, edge function or scheduled run sends mail without a person pressing send; COBI drafts, a person sends. A search of the repo that day found no automatic sender (`nudges/build_nudges.py` and `raci.js` only name Graph sendMail as a later upgrade, which this ruling closes). The funding Nudge stays with the team (`r-no-cobi-nudge-team-sends-sam-2026-12-19`).

**RULED (Sam, 2026-12-14, S809): no person's name on a public page.** *"Public pages must not show people's names in internal notes or attributions. Role contacts ... and My CPL Story student names stay."* Built in #4805 (open, high-risk, waits on COBIx): neutral wording on about 40 page files, one migration (`kb/migrations/2026-12-14_s809_strip_name_attributions.sql`: registry 65, records 3,638, item_updates 2, kb_curation 11, cpl_library 1, rollback beside it), `tests/public_pages_no_names_test.py` failing PR CI on a hit, and `--scrub` in `commons-data-main.yml` (Sam: a name never stops the rebuild). **DECIDED (S809):** `our_process.js` names roles, *the project lead* and *the account administrator*; Sam has not confirmed those titles. **NEXT:** Sierra's `cpl-chat` `index.ts` change is not deployed (COBIx schedules the deploy); `item_updates` id 53 still names three staff; `kb/discipline_canonical_subj4.json` keeps `reviewed_by` emails; two reference notes cite *supplied by Sam*.

✅ **Two Claude Team accounts, one seat per person (S576, 2026-11-05).** The MAP team has its own account, so teammates
stop sharing `map@rccd.edu` and every session knows who is driving. RCCD also set up a pilot account for the Chancellor's
Office Division of Academic Affairs, which the CO may later offer to its other divisions. Sam's rulings: **Malone is an
Owner** of the MAP team's account and runs it; the CO's repo is **CO-owned, with Sam and Malone as owners**; **CPLBrain
is open to both the MAP team and the CO pilot** (*"The only PII is still public info, just not info we necessarily want
published to the public without careful eyes on it--either from the MAP team or CO"*); `cpl_memory` and
`cpl-program-records` stay closed to the pilot. Recommended, Sam to run: **transfer CPLBrain to `CPL-Initiative`** so
Malone can manage its access (a collaborator on a personal repo cannot). The steps live in COBI's **Our Process** tab,
*Getting set up* (Start here for Sam and Malone, a card per account, each person's first day; #2784, #2786); the runbooks
and the files to copy in `CPLBrain/04-projects/map-team-claude-accounts/` and `04-projects/co-academic-affairs-pilot/`
(CLAUDE.md draft, shared Project instructions, the `aa_memory` schema). **NEXT:** Malone confirms the managed-settings
editor accepts a CLAUDE.md (if not, the per-machine `install-three-repo-check.ps1` stays); the managed three-repo check
then replaces that script; the CO's repo gets its CLAUDE.md once its GitHub organization exists. Lessons:
[`governance_lessons`](governance_lessons.md), *S576*.

**The CLAUDE.md pass (Open Asks Sheet 109, 2026-10-21; applied S442)** moved verbatim to [`governance_lessons`](governance_lessons.md), *Moved from the lane (S647)*; it stands.

✅ **Vision 2030 goal figures: one set for both views** (Sam, Open Asks Sheet 66 card 1, 2026-10-11; `vision_2030_goals()`): moved verbatim to [`governance_lessons`](governance_lessons.md), *Moved from the lane (S653b)*; it stands.

✅ **RULED (Sam, open-asks sheet 8 card 1, 2026-09-30): curate a public draft of the CO style guide note** (CPL-Initiative/cpl-knowledge-base#24): moved verbatim to [`governance_lessons`](governance_lessons.md), *Moved from the lane (S653b)*.

**Cadence CA-08 (the ESL monthly pass) and the doctrine hygiene of S295** moved verbatim to [`governance_lessons`](governance_lessons.md), *Moved from the lane (S647)*; both stand.

✅ **LIVE — the team-gated Governance tab** (23 decision rights, 8 acceptance standards, 7 cadences, 8 open questions; `tests/governance.test.js`). Every `owner` is unset on purpose, since filling them is the review (OQ-01); owners live in the gated `governance_owners` table, overlaid by row id. The drift detector proposes and never adds, projecting from `kb/dependency_map.json`; Rule 10 (a3) routes every new write surface through the register. The 15 tables and 2 tab candidates are ruled (Sam, 2026-08-30). The paragraph as it stood: [`governance_lessons`](governance_lessons.md), *Moved from the lane (S641)*. **Next:** ① the 9 cadence candidates as their own sheet; ② fill the owner column, DR-13 first, then DR-19 to DR-23 and CA-07 (which also needs a frequency); ③ run that cadence once end to end with a named owner; ④ decide CIP's promotion criteria before the fall-2026 cutover (OQ-03); ⑤ cut the load-bearing list (8 of 10 is too many). Team guide: `docs/working_with_claude_code.md`.

**Scheduled sessions (Sam, 2026-10-04, S329):** Sam's routine `CPL queue — scheduled session` runs at twelve past each hour from 10:12 PM to 6:12 AM Pacific (`CRON_TZ=America/Los_Angeles 12 22,23,0,1,2,3,4,5,6 * * *`, set by Sam 2026-10-16, Open Asks Sheet 85 card 1); its settings stay his. What its sessions do: [`scheduled_sessions`](reference/scheduled_sessions.md). The record: [`governance_lessons`](governance_lessons.md), *Moved from the lane (S653b)*.

**DECIDED: the suite runs on `main` on push (#3111), a lost push is rebuilt inside the job by one build script (`scripts/daily_build.sh`, #3150), and a clean rebase over a changed input rebuilds the same way (`d-daily-rebuild-on-changed-input-s643`, #3180); guard `tests/apply_concurrency_test.py`.** The paragraph as it stood: [`governance_lessons`](governance_lessons.md), *Moved from the lane (S666 checkpoint)*. **NEXT:** (1) read the first daily log that carries `Daily push conflicted` or `Daily push rebased over a changed input`: the rebuild's minutes, and whether its push landed. (2) Twenty-one workflows push to `main` from groups of their own (lessons, *Moved from the lane (S641)*); which should share a group is open. (3) Lessons 2 and 4 (a run-health file) wait on a scheduled writer that commits to `main`, its own PR with a governance-surface entry.

## Moved from INDEX.md, Update history (S874)

- 2026-12-21 (Sky 856, Sam's ask from spotty wifi, full checkpoint): #5233 and #5237 (`fixes-main`: the reader's tree walks named; three San Jose City renumber pairs retired), #5231 (San Jose City's course codes from the COCI Subject column), #5234 (guest reread rows name the guest read; a San Jose City hunt row), #5235 (the guest road's new-only reread), #5238 (the Adult Ed page: one Quick Adopt row per credential, Could adopt built from the Exhibits data); open: #5239 (the page's Share sidebar link), #5240 (could adopt nightly); `docs/session_857_handoff.md`.
- 2026-12-21 (Sky 850, Sam's session, full checkpoint): #5204 (re-mint step 5, the misfile split list applied: 46 re-keys, one split, 49 pointer and title rows; live 0 old keys left), #5206 (its live SELECT on the receipt), #5205 (step 6, the pile mint reads `kb/split_codes.py`), #5190 (the Library hero sizes from the page beside Ask Sierra), #5207 (step 7, the weak-flags review list, open); `docs/session_851_handoff.md`.
- 2026-12-21 (Sky 849, Sam's session, checkpoint in two commits): #5200 (`fixes-main`: the adoption page's accessibility rerun), #5202 (re-mint step 4, the split list), #5201 (step 3, the split-code hold, open), #5198 (the funding hero on the shared curve, open, COBIx), #5190 (Library hero units, `main` merged twice, open); this handoff.
- 2026-12-21 (Sky 848, Sam's session, full checkpoint at WARN): #5192 (the hero header type takes the funding look, one shared hug), #5193 (story editor: crop and focus under the preview, Save and Publish say when done), #5195 (pile-mint guard, re-mint step 2), #5186 (59 learning-outcome rows, `main` merged in); Sky 847's handoff carried in from #5191.
- 2026-12-20 (Sky 846, Sam's session, full checkpoint): #5147 (lists saves Subjects and CRs), #5150 (`fixes-main`: publish line and 300 floors), #5151 and #5157 (Commons lane, memory rows), #5152 and #5154 (AI Assist grouping and lightning round), #5153 (S842 and S843 docs salvaged), #5158 (Start here block), #5159 and #5161 (follow-ups), #5156 (this handoff).
- 2026-12-19 (S839 SkyShearwater, Sam's session, full checkpoint): #5083 (ride through one compact, hand off before the second), #5082 and #5087 (`fixes-main`: the hero test counts stories; a floor), #5085 and #5088 (Stories Organization and Audience, eight audiences seeded), #5092 (a crop per view), #4893, #5091 and #5093 (the Batch-1 content re-mint applied: 23 ids re-keyed, 80 cross-lists, 109 guarded rows), #5095 (`fixes-main`: subject recommendations after the re-mint), #5096 (a 60-minute ceiling on the JS jobs), #5097 (the Common CR Reference reads the decisions live under Sam's final rules).

## Moved from lanes/audit-rules.md (S874 memory sweep)

> The lane as it stood before Sky 874 made it the one note for its workstream. Kept word for word.

**What this lane is:** more audit rules in `kb/_row_audit.py` — the dual-score
auditor that grades every identity row.

### Status — in progress

More audit rules — **9 of 10 landed:** `discipline_title_mismatch`, `generic_title_concrete_discipline`, `top_discipline_disagreement` (+ SISTER_PAIRS suppression), `description_discipline_disagreement`, `subject_collision_signal` (Phase 1e diagnostic — **7,203 flags pre-re-mint**, target 0 post-re-mint), `unit_anomaly` (2026-05-26, 4,385 flags — first member-level cross-validation, also first non-discipline penalty via `TAG_PENALTY_ON_UNITS`; surfaces possible over-merges across credit-vs-noncredit unit-load variants), and **`merge_into_orphan`** (2026-05-27, **0 flags on current data** — preventive data-integrity detector for dangling `merge_into` pointers; valid targets = courses ∪ singletons ∪ `UC-CUR-*`; fires symmetrically on M-IDs + clusters with bad curation pointers). **`member_top_divergence`** (2026-05-29, **1,299 flags** — the cross-discipline over-merge detector; member colleges' TOP codes span ≥2 broad divisions, ≥30% minority; 736 carry no other strong signal; second member-level rule after `unit_anomaly`). **`subject_discipline_outlier`** (2026-07-13, Session 113, #761 — **~302 flags**, penalty 0.20; the mis-mint detector Sam's HVAC M10FR catch motivated: a row's assigned discipline is a small minority (≤15%, ≤3 rows) of its LOCAL SUBJECT CODE cohort AND the TOP code OR curated lexicon corroborates the SAME correction — two-signals-agree; **covers singletons** the corroboration-gated `top_discipline_disagreement` skips; 41 corrections fired `mismint-s113@bot`, `kb/mismint_out/2026-07-13/`; carries a `suggested_fix`). **Still queued:** `cluster_title_drift` (low yield until more clusters mint)

**NEXT:** the tenth rule, `cluster_title_drift`, the one the §11 row names as still queued. Nothing else waits. (S602, 2026-11-07, COBIx #2891.)

## Moved from lanes/excel-to-supabase.md (S875 memory sweep)

> The lane as it stood before Sky 875 made it the one note for its workstream. Kept word for word.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** Retire the master `.xlsx`; Supabase is the system of record.

### Status

🔨 **Nearly done — the writer is gone.** Phases 1–2 + the config/KPI-ladder/budget/D-row work all shipped (Sessions 15–25, PRs #189–#223); the master `.xlsx` is **no longer written on any run**. **Remaining: P3** Update Log history — a product fork Sam **parked** 2026-06-01 (38 projects / 120 stale entries, latest 2026-04-08; options = read-only snapshot / retire keeping `latest_update` / a Supabase `project_update_log`) — and **P5**, dropping the `.xlsx`, blocked only by `read_projects` (KPI-ladder + outage fallback), `read_budget_plan` (+ budget `factors`/`year_labels`) and `read_update_log`/`archive_updates_to_log` (the one remaining writer, gated on P3). Independent: budget `total`/`avg` formulas + a personnel editor (fix the 26→13 dedupe row-identity first). Keep a Supabase→xlsx backup. Full shipped-phase history: [`docs/roadmap_archive.md`](roadmap_archive.md); method: `docs/kb-notes/methodology-verify-consumer-before-migrating.md`.

**NEXT:** P5, dropping the `.xlsx`, once `read_projects`, `read_budget_plan` and the update-log readers have Supabase sources; P3 stays parked as Sam left it on 2026-06-01. (S602, 2026-11-07, COBIx #2891.)

## Moved from lanes/ess-25-82-tab.md (S875 memory sweep)

> The lane as it stood before Sky 875 made it the one note for its workstream. Kept word for word.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** Turn the three bare outcome checkmarks into where-you-are / where-you-should-be / how-to-get-there, so colleges get unstuck and award real CPL in MAP.

### Status

🔨 **GROUNDWORK DONE, REWORK NOT BUILT** (SkyPlan, #1007/#1012/#1014). ⭐ **The measure is the DISPOSITION RATE** — share of a college's credit recommendations carrying any disposition (Applied / **Not Applicable** / In Process). Median **4.7%**; MVC 3rd · Bakersfield 6th · Cabrillo 13th of 106 — the ONLY metric matching Sam's own read (three volume metrics ranked Cabrillo 24th–29th). Counting N/A as work done is load-bearing: Cabrillo is 844 N/A vs 320 Applied, so an applied-only metric scores it 9% not 34%. **Applied, not transcribed, is this phase's target** (Sam's correction — transcribing actualises when outcomes funding is live). Data: 436,720 rows at Needs Action (81%); **top 20 exhibits = ~40%** of the backlog; **11,495 rows are "Credit Is Not Recommended"** = a free auto-N/A win. **Build rules:** every step a FRACTION not a check (the Veteran Star taught colleges that uploading is the finish line — applied ≈ JSTs at ratio 1.00); reframe the Star as a starting line; **never rank colleges publicly**. **Next:** the rework itself, then wire Malone's view (expected 8/7) into `fetch_custom_report.py` + `_build_cr_backlog.py`.

**Outcome 2's statewide count (S543, 2026-11-01).** `funding/_build_funding_ess.py` reads the credential reference's `statewide` flag, which marked 84 credentials (articulation lines alone). Sam's card 4 (2026-10-01): *"there are more than 84"*; his ruling of 2026-11-01 counts every title that includes a statewide exhibit. #2667 seeds the flag from the Fact Sheet's set: 84 to 152 credentials, 70 to 72 colleges meeting outcome 2. Sam, Open Asks Sheet 154 card 2, *count* (00:08Z 2026-11-02): #2667 merged; the next daily run carries the 152.

## Moved from lanes/public-private-repo-split.md (S875 memory sweep)

> The lane as it stood before Sky 875 made it the one note for its workstream. Kept word for word.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** Partition the truly public views (Sierra, Fact Sheet, veteran map, landing pages) from COBI + the methodology, so the approach is not trivially cloneable.

### Status

🔨 **SCOPED, NOT BUILT** (SkyRegister). Read [`docs/public_private_repo_split_scope.md`](public_private_repo_split_scope.md) — it is the authority. ⭐ **The concern is IP PROLIFERATION, not privacy** (Sam, 2026-08-19); he explicitly ruled the 67 published college-staff emails fine as public data, comms presentation aside. **The legal half is already done** — `LICENSE` is All Rights Reserved with an explicit no-copy clause, so public never meant permitted. ⭐ **MOVE COBI, NOT THE PUBLIC STUFF** — the URL path IS the repo name, so whatever moves gets a new address; moving COBI keeps Sierra + Fact Sheet on the links already sent to colleges and breaks only ~10 team bookmarks. ⭐ **Cloudflare needs ZERO changes** — `ALLOWED_ORIGINS` exact-matches the ORIGIN (`https://cpl-initiative.github.io`), never a path, so a second repo in the same org passes untouched. ⚠️ **`fact-sheet/` is NOT self-contained** — an earlier read called it portable off its nine `./` tags; `factsheet.js` fetches `../fact_sheet_metrics.json` + `../live_metrics.json` at RUNTIME. **A tag scan cannot see a `fetch()`.** ⚠️ **The cron commits INTO the public surfaces** (`fact-sheet/statewide_recs.js`, `college_activity_template.html`; `cpl-stories.yml` writes `cpl_stories.js`), so a split needs cross-repo publishing: **B (deploy-key push) now, C (public pages read Supabase live, as Sierra already does) as the destination.** ⚠️ **Phase 3 needs the Team plan** — GitHub Free publishes Pages only from public repos, so flipping on Free takes the site dark. **Phase 1 is zero-risk and unbundled:** `sierra/` + `veteran-sprint-map/` are fully static with no root deps. ⚠️ **Secrecy is the WEAKEST moat** — a vendor with a full copy still cannot write to MAP, lacks the 116 college relationships and has no ESS 25-82; this trade is cheap only because what private hides (engineering docs) is not what drives adoption. **BLOCKED ON SAM:** ① should `cpl-knowledge-base` stay **CC BY 4.0** (it permits commercial remix of the methodology — the highest-leverage question); ② Free or Team; ③ option B or C; ④ private-repo name; ⑤ does the Alpha notice stay on the public surfaces.

## Moved from lanes/cpl-cleanup-worklist.md (S875 memory sweep)

> The lane as it stood before Sky 875 made it the one note for its workstream. Kept word for word.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** What to fix in the CPL data, in what order, and who fixes it.

### Status

✅ **LIVE — `map_cleanup_worklist`**, a TABLE rebuilt inside the nightly promotion. Authority: [`docs/map_cleanup_worklist.md`](map_cleanup_worklist.md) — **read it before acting; the numbers live there.** ⭐ **BUILT FOR THE CUSTOMER SUCCESS TEAM** (Natalie Powell lead, Chelsea Mirada, Ally Barker); carries the **college contact for that class of work**. ⚠️ **THEY NEED THE TEAM PHRASE, NOT REVIEWER ACCESS** — reviewer is all-or-nothing and also reaches `map_student_credit` (student grain), `kb_curation`, `gr_*` and **`team_access` itself**. ⭐ **The gate dropped by MATERIALISING, not by weakening**; **`G9` refuses to finish the promotion if the rebuilt table loses it.** ⚠️ **No k-anonymity — internal tool, NEVER public.** ⚠️ **12 colleges have work and NO contact to call.** ⭐ **RANKED BY DECISIONS, NOT ROWS** (`effort_shape` per class). ⚠️ **A class marked `one rule` must be checked against its own TEXT before one instruction is written for it** — that is how **5,311 ACE deferrals nearly got a refusal's instruction** ([`a-one-rule-class…`](kb-notes/methodology-a-one-rule-class-must-be-checked-against-its-own-text.md)). **P1 cannot yield credit 12,283** · **P2 Transcribed-no-units 14,348** (94% LA Pierce + Merced, an **ingest gap**) · **P3 Applied-zero 413** · **P4 approval cascade 2,225** (Initiator 1,026 across only NINE) · **P5 Credit by Exam 5,311**. ✅ **P5 RULED (Sam, 2026-08-20): present to STUDENTS as Cx options, never bulk-close** — the only close reason is a college not permitting Cx for that course. **SPLIT the same day on his own challenge**: `cx-course-named` **1,310 / 89 colleges, sendable** vs `cx-no-course-named` **4,001 / 95, NOT SENDABLE**. ⚠️ **A Cx offer must NAME A COURSE TO CHALLENGE** — without one it collapses into *"you may request Cx"*, which every student can already do. ⭐ **`map_ace_exhibit_titles` (25,794) + `map_cx_exhibit_guidance` (225 exhibits) now say what each blank exhibit IS and where peers put it** — 219 of 225 resolve; tier **3 / 47 / 175**. ⚠️ **COUNTING AGREEING COLLEGES CANNOT TELL CORROBORATION FROM A BLANKET MAPPING** — the second axis is **SPECIFICITY** (`MAG-51` spans **33** exhibits, `ADJ-1` spans **1**) ([`agreement-is-not-corroboration`](kb-notes/methodology-agreement-is-not-corroboration-when-the-behavior-is-systematic.md)). **The titles are the deliverable; peer precedent is mostly noise.** **NEXT:** ① **Sam picks the surface — the guidance list is LIVE and INVISIBLE** (recommend a lookup panel behind the P5 row on MAP Data Quality, not another queue) and rules whether **tier 2 earns its place**; ② P1 as one instruction to ~100 colleges; ③ the 1,310 `cx-course-named` as the Cx offer; ④ P2 to Pierce + Merced; ⑤ the nine Initiator colleges.

## Moved from lanes/college-cr-evidence.md (S875 memory sweep)

> The lane as it stood before Sky 875 made it the one note for its workstream. Kept word for word.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** A college names courses it will award for a CPL type but holds no credit recommendation — and MAP needs one before an articulation can exist.

### Status

✅ **BUILT + REUSABLE, FIRST RUN DELIVERED (LATTC, 139 military-CPL courses)** — `kb/_match_courses_to_ace_recs.py`, worklist `kb/college_cr_evidence/`, PR #1365. Jessica: *"This is a common problem we have with colleges."* ⭐ **TWO SIGNALS, NEVER BLENDED**: the recommendation EXISTS (ACE publishes it, CA students hold it — a proposal) vs PEER PRECEDENT (a named college attached it to a named course — a fact). **87 / 46 / 6.** ⚠️ **THE PEER CORPUS IS THIN WHERE TRADE COLLEGES TEACH** — only **2.7%** of ACE rows in `map_college_cr_unit` name a local course (5,442 of 200,364); after dropping `CPL-N Elective` placeholders, **15 colleges** supply trade precedent, and there were **zero** carpentry/plumbing/water/architecture peers. But the ACE vocabulary is rich there (blueprint reading **31 exhibits / 69 colleges**), so the 46 are a **ready-to-adopt shelf**. ✅ **JESSICA'S UNIT RULE (2026-08-27):** hours more than **1 unit** from the course are **NOT LISTED**; exactly one apart stays at a lower score. Measured basis: of **3,419** peer articulations carrying both numbers, **81.1% match hours to units exactly**. ⚠️ **The cut applies ONLY where COCI gave units** — the 8 courses without them are unfiltered, because an absent measurement must not read as a failed one. ⭐ **A CR MAY SERVE SEVERAL COURSES AND A COURSE SEVERAL CRs** (Jessica) — an earlier build inferred a prohibition from the fact that peers *rarely* do it; that is a frequency, not a rule (`cpl_memory` `a-cr-can-serve-several-courses-and-a-course-several-crs`). ⚠️ **RANKING BY BREADTH STARVES SMALL COURSES** — the widely-held recommendations are the 3-hour ones, so a top-N-by-confidence list hid **22 exact-hour matches** on one 2-unit course and the only fitting option on **12 courses, 5 at ≤2 units**. Each card now carries top-5 **plus** up to 5 whose hours EQUAL its units. ⭐ **A UNITS JOIN IS ALSO A COURSE-IDENTITY CHECK** — **5 of LATTC's course numbers name a different course in COCI** (`BLDGCTQ105` = *CPR/AED/First Aid*, not *Basic Blueprints*); flagged, never silently carried. ⭐ **111 of 139 courses have a CR LATTC's own veterans already hold.** ⚠️ **Welding is NOT typically a lecture+lab pair** — of 1,198 welding courses at 79 colleges, 55 (4.6%) are lab-titled at 17 colleges, and of 19 `L`-suffixed numbers exactly ONE has a lecture counterpart. **NEXT:** ① LATTC faculty work the 87 peer-backed rows; ② ask LATTC about the 5 divergent numbers; ③ the 46-row ready-to-adopt shelf; ④ run the matcher for the next college that asks. Story: [`docs/college_cr_evidence_lessons.md`](college_cr_evidence_lessons.md).

## Moved from lanes/noncredit-cip-categories.md (S875 memory sweep)

> The lane as it stood before Sky 875 made it the one note for its workstream. Kept word for word.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** Which of the CO's ten noncredit CIP categories a program belongs to — and what that means for CDCP eligibility and funding.

### Status

🔨 **SCOPED + PARTLY BUILT; a blanket rule shipped and was reverted** (SkyCode, #1191 · #1192→**#1194** · #1198 · #1199). Read [`docs/noncredit_cip_category_scope.md`](noncredit_cip_category_scope.md) before touching this — it is the authority and the numbers live there. ⚠️ **#1192 shipped "all noncredit programs → `32.0111`" and was live ~20 minutes.** Jenni clarified: **Short-Term Vocational ONLY** — ESL, Job Prep and some Basic Skills are CDCP-eligible on *other* codes, the rest of noncredit is leisure. The blanket rule was wrong for the **majority** of 3,187 programs. ⭐ **THE TOP IS NOT LOAD-BEARING.** Short-Term Vocational is `32.0111` **plus a secondary credit CIP** aligning with the subject, so the **1,796** programs on a "wrong" credit CIP are not errors — that code IS the secondary — and **1,789 of 1,796 (99.6%)** already sit inside their own TOP's crosswalk. A TOP-correction project was unnecessary. ⚠️ **TOP cannot decide the category even when correct**: only **28.8%** of programs are claimed by one category (Short-Term Vocational and Workforce Preparation are both "any vocational code" → **1,928 undecidable**); it blocks compliance for **17 programs / 13 colleges**; peer consensus repairs **38 of 3,187**. **Ladder:** 997 read to one category from their noncredit CIP · 76 off-list · 1,796 hold the secondary · 247 no CIP · 71 retired. Secondary CIP categories: CTE 1,327 · Both 177 · Non-CTE 292. ⚠️ **CTE IS FUNDING-BEARING** (CTE noncredit qualifies, non-CTE does not) → **category confirmed BEFORE CTE concluded**; the *"noncredit TOP must start with 49"* flag is **deliberately unshipped** (1,970 would flag, **1,601 of them `GOAL = CTE`**, and moving them off an asterisked TOP can strip the marker). ⚠️ **A relayed code table had its Basic Skills labels shifted by one, silently** — caught only by checking **all seven pairs** against the CO's certified catalog; the validator now runs on every rebuild. **Guards that survived the revert:** computed **never stored**; a proposal says `proposed · COCI has X`, never *"changed from"* (which claims a human decision); a proposed code must appear in the row's own option list. **BLOCKED ON JENNI:** the Basic Skills pairing (alone unblocks build phases 1–3) · `32.0199` (60) and `35.0101` (16) in use but off her list · is the 2026-07-15 crosswalk cut the locked one · is the secondary CIP becoming a COCI field · **can non-CDCP categories be CTE at all** (~1,300). Where a confirmed category is saved: **answered** (Sam, [Open Asks Sheet 169](https://claude.ai/artifact/42Wrb1UqxNE6tX3okfu1Re) card 2, 2026-11-07: *"table"*). Designed through Governance (DR-33; S603): `kb/migrations/2026-11-07_nc_cip_category_decisions.sql`, reviewer-signed writes with who and when from the sign-in, a history trigger, no anon read; held until the picker (phase 3) is its first writer. Design: the scope doc §8. Story: [`docs/cip_crosswalk_lessons.md`](cip_crosswalk_lessons.md); durable [`methodology-the-record-may-already-hold-a-better-signal…`](kb-notes/methodology-the-record-may-already-hold-a-better-signal-than-the-field-you-are-repairing.md).

**NEXT:** the build order in [`docs/noncredit_cip_category_scope.md`](noncredit_cip_category_scope.md) §7. Phases 1 to 3 wait only on Jenni's Q1 (the Basic Skills shift), and phase 3 applies the held category-table migration in the same PR; phases 4 and 5 wait on her Q4 and Q5. Read the scope doc for which phases shipped before building. (S602, 2026-11-07, COBIx #2891.)

## Moved from lanes/military-ace-cr-reference.md (S875 memory sweep)

> The lane as it stood before Sky 875 made it the one note for its workstream. Kept word for word.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** The same canonical-vocabulary question for the 98% of MAP's CR rows that come from ACE-reviewed military training.

### Status

✅ **SCOPED, NOT BUILT** (Sky153). Sam: *"the military ones may be the stickiest"* — right about the lane, wrong about the mechanism. ⭐ **ACE IS ALREADY A CONTROLLED VOCABULARY**: **93.4%** of (`exhibit_id`, units, topic) groups hold exactly ONE text; the 6.6% residue is **case and punctuation**, never wording. So automation reaches **3× further than the freehand lane — 33.5%** of the vocabulary resolves with zero judgment (ladder: 10,117 raw → 7,106 after typography+units → 6,749 after the rank strip → **6,725** real topics). ⭐ **THE STICKINESS IS VOLUME + NAMING.** 6,725 topics vs 2,183, and a much flatter head: **250 decisions for half the lane vs 50** (top 25 = 21.5%, top 250 = 52.5%). The CCN>C-ID>M-ID cascade fires on **2.6%** of ACE rows vs **94%** of MAP-local — the mechanical proof behind "subject areas, not courses" — but the cascade **already ends in *published line*, and ACE's own text IS that line**, so no new naming ruling is needed. The two lanes share only **134 of 7,106 topics (5.9% of ACE rows)**: the built CCRR does not cover this one. ⭐ **A RUNG UNIQUE TO THIS LANE** — USMC skill-level tokens leaked into the topic text (`ssgt gysgt supervision`): **482 topics / 12,157 rows / 181 exhibits / 94 colleges**, and stripping the rank lands **306 topics / 10,550 rows** on an existing base topic. This is `cpl_memory` row **`f8`** (Marine JSTs repeat CRs at every skill level) surfacing at the text grain. ⚠️ Strip list **needs widening before it ships** — 176 don't land (`leadership ssgt and above` → dangling qualifier; spelled-out `gunnery sergeant … only`). The rank is an attribute (who qualifies), never part of what the credit is FOR. ⚠️ **THE FREEHAND RANKING RULE DOES NOT TRANSFER** — every head topic already sits at ~80–100 of 108 colleges (top 200 average **78**), so collapse value multiplies by a near-constant and ranks nothing. **Rank by ROWS** (the backlog each topic represents). ⚠️ **Token containment is SUGGESTION-ONLY**: `management` contains 21 narrower topics — `project management`, `records management`, `supply chain management` — **none of which are `management`**; merges stay pairwise and gated, never transitive. ⭐ **POSTURE CHANGE, not just a build change: a third of this lane is an INGEST defect.** 58 colleges hold BOTH casings of the same string and **0** hold only one, so no human ever chose — the variance travels with the record, not the institution. A workbench here would ask curators to do a parser's job **767 times**. **FREE WIN READY:** the not-a-topic class is **47 strings / 6,663 rows** (`Credit Is Not Recommended` 32/3,892 + individualized-assessment 15/2,771) — bigger than the 3,242 §11 previously cited, which was one string not the class. **The four questions of §10 of the scope were ANSWERED 2026-08-14** (Sam, session 154): ① unit variants are one recommendation, units shown as a spread; ② the typographic class is absorbed downstream; ③ subject-area granularity is suggestion-only, pairwise and never transitive; ④ the not-a-topic class is canonicalized into three recommendations, none excluded (*"We still need a canonicalized CR for it to account for every CR in the corpus"*). **Sam reaffirmed ③ and ④ on 2026-09-27** (open-asks sheet cards 4 and 3, completed through card 8), after the 2026-09-22 sheet had asked all four again without showing the August answers; its defaults *merge empty qualifiers* and *auto-N/A with a receipt* do not stand. **① is now a rule for every merge and mint** (card 5, answering his 2026-09-22 note *"I think this should be a rule for all merges and mints. Advise"*): an identity shows the unit range of what it joins, and units never split an identity (`CLAUDE.md` Rule 7; [`mid_lifecycle`](reference/mid_lifecycle.md)). **Next:** ① build the not-a-topic class into its three canonical recommendations (the free win above, ruled twice); ② widen the USMC rank strip list before it ships; ③ show each identity's unit range (To-Do `s296-fable-unit-range-display`). Scope: [`docs/military_cr_reference_scope.md`](military_cr_reference_scope.md); durable: [`methodology-tell-a-parser-defect-from-a-people-defect`](kb-notes/methodology-tell-a-parser-defect-from-a-people-defect.md).

## Moved from lanes/t5-55050-article-9.md (S875 memory sweep)

> The lane as it stood before Sky 875 made it the one note for its workstream. Kept word for word.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** A regulation that does not implement the statute it operates under — and the amendment package that fixes it.

### Status

✅ **SENT — Sam filed the v5 package on 2026-08-28** (*"I sent it already last Friday"*, 2026-08-30, ruling Open Verdicts item 6). The 2026-27 calendar was still the one blank when it went out — the five dates now belong to the PROCEDURE work Sam says he will continue **on the GR Priorities tab** (his note: he went around the tab and drafted §55050 directly with a session, *"so the tab's value is not yet proven"* — the gr-register lane carries that finding). v5 story: (Sky196, #1339 · #1341–#1356). ⭐ **THE ASK WAS A FRESH REDRAFT AND THE ANSWER IS A RESTORE** — a final §55050 already exists, adopted by the BOG **2026-08-12**, and **its renumbering is Sam's own November 2025 work**. ⭐ **NOBODY ERRED**: stamp 6/19/26, Article 9 effective 7/13/26. ⭐ **THE ARGUMENT IS ABOUT DISTRICTS** — §78093.2(b)(1)/(b)(2) bind every campus TODAY. ⭐ **SB 135 IS WIDER THAN ARTICLE 9: §75013 is Sec. 14 of the SAME chapter**, its (b) opens *"As part of the Credit for Prior Learning Initiative"* (CO + ASCCC **shall** make CPL recommendations **per program**, **the same systemwide**, by **2027-07-01**), and it moves the program-level/GE-area broadening **from Tier 2 to Tier 1**. **A section-number range is not a scope.** ✅ **§88782 CONFIRMED as the Career Passport Program**; it **NAMES MAP IN STATUTE** and makes CPL a **named input to the Passport**. ✅ **SAM'S RULINGS ARE ALL IN:** (m) demographics restored · (b) keeps the documents list · competencies restored · **Cal-GETC deliberately NOT restored** (the generic *"local or transfer general education area"* is his anti-staleness lever, and it sidesteps §66025.71 still naming IGETC/CSU-GE Breadth) · independent institutions kept. ✅ **ROW #9 SETTLED — STRUCK.** He asked whether the Ed. Code requires the transcript annotation; **it does not** (§78093.2(b)(2) binds the RECEIVING campus, §88782(a)(1) binds the CO, §88782(b) builds the Passport off MAP). The earlier keep-it argument was about **enforceability, not law** — withdrawn. Identification lives in the draft's own **(b)(4)** infrastructure duty. ⚠️ **#10 wants a second look** (recording the CREDIT ≠ flagging its SOURCE). ✅ **(f) *"course content"* CONFIRMED DELIBERATE** — a tracked change against the adopted *"outcomes"*, disclosed in drafting note (2): **(h) already says "course content"**, so (f) and (h) now describe one standard in one set of words. ⭐ **Final lettering (a)–(n), contiguous**, asserted by the verifier. ⚠️ **NOTHING RE-LETTERS BELOW (l)** — adopted §55051(d) points at §55050(i), a pointer the SAME rulemaking created; (a)–(k) untouched. ⚠️ **THE ADOPTED PDF IS A REDLINE AND `pdftotext` DROPS THE FORMATTING** — draft against the generated `t5_55050_clean_after_2026-08-12.txt`; **reject-all must reproduce the adopted text** (`kb/_verify_55050_redline.py`, **95 checks**, perturbations one per ruling). ⚠️ **A returned file is not necessarily a descendant of what you sent** — his "cleaned up version" was built on the FIRST draft; **diff the accept-all views before merging**. ⭐ **REGISTER COMPARISON DONE** — **6 of 16 CPL rows drafted**, closing **2 of the 4 gaps** the SB 135 sweep called uncovered. ⭐ **§75013(a) hands row #7 a venue it never had** (a CBE→FTES workgroup reporting to the **Department of Finance** by 2028-10-01, row #7's own named obstacle). ⚠️ **Row #16's instrument says `§55050(d)`** — the adoption moved that clause to **(c)**. ✅ Sponsor **James Todd, VC Academic Affairs** · Staff Lead **Mari Estrada**. **On the GR Priorities tab, where Sam rules them (his verdict, 2026-09-27, open-asks card 8):** ① the **2026–27 timeline** — the package is SENT with it blank, so the five dates are procedure work on the tab, no longer a pre-send blocker; ② register rows **#2** (still asks for enacted law), **#10**, **#16** (To-Do `s296-sam-gr-rows-on-tab`); ③ **Tier 2 RULED (Sam, 2026-08-30, sheet item 7, overriding the send-separately recommendation): the four November items travel TOGETHER as one filing** — *"Yes, I should send everything together"* — carrying both riders: the grading clause's **§55023** companion and the fee amendment's second anchor in **§88782(c)(3)** *"no or low cost"*. Downstream: Sam will prep **guidance memos** from the proposed/draft changes and the funding — the GR register rows are the source (see the gr-register lane). **Next:** Sam's rulings on rows #2, #10 and #16 and the timeline's five dates, both on the GR Priorities tab; then his guidance memos, drawn from the register rows. Register comparison: [`docs/t5_55050_vs_gr_register.md`](t5_55050_vs_gr_register.md) · review [`docs/t5_55050_sam_revision_review.md`](t5_55050_sam_revision_review.md) · story [`docs/t5_55050_lessons.md`](t5_55050_lessons.md); durable [`a-change-inherits-every-reference-into-it`](kb-notes/methodology-a-change-inherits-every-reference-into-it.md) · [`resolve-a-redline-as-an-edit-list`](kb-notes/methodology-resolve-a-redline-as-an-edit-list.md).

## Source texts

The authoritative statute and regulation texts this lane drafts against live in
[`docs/reference/statute/`](../statute/) — including `t5_55050_clean_after_2026-08-12.txt`,
the generated clean copy the doctrine above says to draft against (the adopted PDF is a
redline and `pdftotext` drops the formatting). Added 2026-08-28: the directory was
reachable from scripts and lessons docs but from nothing `CLAUDE.md` points at.

## Moved from lanes/disposition-grain-student-detail.md (S876 memory sweep)

> The lane as it stood before Sky 876 made it the one note for its workstream. Kept word for word.

# Disposition grain / student detail

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** What a college has ACTED on, not just what credit exists.

## Status

**RULED (Sam, 2026-11-08, in session S604, confirming COBIx's relay on #2919): *"yes the ruling is mine."*** COBI pulls
student-level MAP data only to analyze and summarize it and never acts on an individual record, so it keeps none:
summarize, then delete. The plan (#2919, comment 6723544749), smallest first, each applied only on Sam's word:
(1) **done** #2920: anon and authenticated lost TRUNCATE and every write on the three base tables (run 42497305017);
(2) **done** #2922: `map_student_credit_prev` (220,588) and `stg_student_credit` (543,579) dropped, no reader, backup
2026-11-08 09:29Z confirmed by Sam (run 42498803570); (3) **done** #2932 (Sam's *merge*, Open Asks Sheet 171 card 3, 20:14Z
2026-11-08): `map_student_key_sketch` down to one pull; it held 148,000 hashes over 74 pulls because the loader's one read hit
PostgREST's 1,000-row cap, and the next load deletes the 73 older pulls; (4) summarize-then-delete inside the load, two PRs (summaries and a backfill first, then the delete),
reproducing today's dashboard, Course Credit tab and Sierra numbers before anything retires; (5) guards (no browser or
`index.ts` names a student table; a workflow read fails if one holds rows outside the load). **What breaks without a
replacement:** `exhibit_title_students` (the Exhibits Review ranking, distinct students across a title's exhibits at
query time; replace with per-title counts built in the load from that day's title map) and the salt check. **Found:**
the three credential-volume materialized views (`map_exhibit_credential`, `map_credential_student_rollup`,
`map_credential_volume`) are refreshed by hand only; they held 18,682 rows of the 32,661 that map today, so PR 4 must
refresh them before it deletes. Backups (Pro, daily physical) also hold the grain; their retention is part of the ruling.
**ANSWERED (Sam, Open Asks Sheet 172 card 1, 20:24Z 2026-11-08):** no legal and datashare review involves COBI; the plan
rests on his summarize-then-delete ruling. The CO General Counsel is working two other datashare matters: the DAS agreement's
update so the CO may redisclose apprenticeship data to colleges, and a procedural OK for the CCCCO to bring CCCApply-authorized
JSTs into MAP through jst.mil (cpl_memory `sam-no-cobi-datashare-review-2026-11-08`). His earlier follow-up was answered from
the schema: no names, emails or MAP ids reach COBI; a per-pull number; pseudonymous rows. **RULED (Sam, Sheet 171 card 2, *accept*, 20:13Z 2026-11-08):** the Exhibits ranking may lag a curator's
regrouping by one day once per-title counts are built in the load.

✅ **TABLES LIVE + SIERRA WIRED.** `map_student_credit` **537,908 rows** (student grain, reviewer-only RLS, **no write policies**) · `map_college_cr_unit` 204,714 · published aggregates `map_college_goal2` + `map_college_credit_summary` (suppression at write time) · lookup `map_colleges` (128). 🎓 **Course Credit tab LIVE.** ⭐ **THE HEADLINE: 1,051,870 units at Needs Action across 106 colleges, 63,991 ALREADY ARTICULATED** — everything built, nobody acted. Lead with the second figure; the million is a ceiling (~30% of reviewed credit is correctly Not Applicable). ⭐ **BUCKET MILITARY vs NON-MILITARY BEFORE TOTALLING (Sam, 2026-08-13).** A JST lands a few to **scores** of ACE-reviewed CRs per service member; a non-military exhibit lands **1–2**. Same lifecycle, so an undifferentiated total is **98.8% military** — military **432,693 CRs / 1,040,447 units** (17.4/student) vs non-military **3,305 / 10,698** (3.8/student, 868 students, 28 colleges). "A million units awaiting action" describes a college's veteran population, not its workload, and **hides the tractable non-military backlog**. ⚠️ **Bucketing is NOT discounting** and **raw inert volume never means "behind"**. ⚠️ **No military flag exists** — `military_credits` is an applied AMOUNT, zero on 84% of rows. [`methodology-bucket-military-and-non-military-credit-recommendations`](docs/kb-notes/methodology-bucket-military-and-non-military-credit-recommendations.md). **Number policy (Sam):** show published AND unsuppressed with a chip — published 1,051,870/63,991, unsuppressed 1,052,531/64,074, **both scoped `entity_kind='college'` (106 entities)**; **never change one half alone**. ⚠️ **Show both ONLY while ≥3 cells are suppressed** — at one, the difference IS that college's figure (`adr-student-detail-aggregate-disclosure-control`). ⚠️ **The person key is `tblStudentKey`, NOT `TblSOURCE.Student`** (a grouping counter; Sam, twice); the MAP id must never reach Supabase. ⚠️ **`applied_credits > 0` IS NOT "credit was awarded"** — it is **identical to `articulated_credits` on ALL 462,355 Needs Action rows**, so it measures whether credit EXISTS. Scoped to rows actually marked Applied the two measures agree to **0.1%** (30,055 students by units vs 30,091 by status). **Sam's ruling stands — publish BOTH and name the gap** — but the old **55%** figure is RETIRED (Sam, 2026-08-19): it came from an UNSCOPED comparison. Worklist view `map_applied_zero_units`. Students served **42,346** · transcribed **13,412**. ⚠️ **Never rank on TRANSCRIBED** — colleges batch-upload already-transcribed credit, so it exists at only 24 of 111 colleges (`reference-batch-uploaded-transcribed-credit`). ⭐ **Apprenticeship CPL IS measurable** — `apprenticeship_credits`, 309 students / 12 colleges / 6,617.80 units. ⚠️ **Only 4.2% of student rows are nameable** (22,606 of 537,908) — per-credential counts are a FLOOR and the denominator ships as a COLUMN. ⚠️ **537k is fine to STORE, too slow to aggregate LIVE** (~6s vs Sierra's 1.7–5.0s budget) — read pre-computed rollups, never the grain. Runbook [`docs/map_student_credit_reload.md`](docs/map_student_credit_reload.md); story `docs/student_detail_load_lessons.md`.

**2026-09-30 (Sierra credit-source sheet):** the credit summary now suppresses **each figure on its own students** (it had tested only the college's headcount) and carries `applied_in_plan` (student view, *Applied to CPL Plan* only; lead with it) beside MAP's `applied_credits`, which contains the Needs Action articulated credit. Real statewide totals: `map_college_credit_statewide`. Military / non-military: `map_college_credit_bucket` (MAP's `military_credits` + `non_military_credits` partition applied credit on 73,933 of 73,939 in-plan rows, so the bucketing note's warning is about classifying ROWS, not splitting applied credit). Exhibit and recommendation source: `map_college_exhibit_credit`. All three rebuild inside the promotion and raise on their own suppression property. Detail: [sierra lane](sierra-retrieval-corpus.md).

**Parked:** the tables, the Course Credit tab and Sierra's wiring are live and no session work is queued. The lane reopens when a Sierra or funding ask needs an aggregate these tables do not publish. (S602, 2026-11-07, COBIx #2891.)

## Moved from lanes/local-course-cr-alignment.md (S876 memory sweep)

> The lane as it stood before Sky 876 made it the one note for its workstream. Kept word for word.

# Local course ↔ CR alignment

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** "Which of MY courses should I articulate against this credit recommendation, and how did other colleges do it?" — so faculty don't guess.

## Status

✅ **LIVE — cpl-chat v43** (#1153/#1154/#1155/#1158/#1161). **Three surfaces:** `chatbox_peer_articulations` (9,413 rows · 1,516 credentials · 82 colleges — the FACT), `chatbox_college_courses` (141,696 · 120 colleges), and `credential_alignment_for_college()` returning both in one round trip, discriminated by `row_kind`. ⭐ **THE LADDER — C-ID, then title, then best-aligned (Sam's ruling).** Only the **best available rung renders** — a fallback, never a blend, because rung 1 says the equivalence is ESTABLISHED by a statewide standard and rung 3 says "closest thing you have"; blending lets a guess outrank a fact. 16,067 of 141,696 courses carry a C-ID across 112 colleges. ⭐ **TWO SIGNALS, NEITHER SUFFICIENT, NEVER MERGED** — Santa Ana mapped `WELD 240 Structural Welding SMAW` / `WELD 244 D1.1 Code Clinic` to **FCAW** recs and **neither title contains "FCAW"**, so title similarity can never propose them; peer precedent is the only signal that finds the broader-course pattern. Candidates print above the peer heading, labeled; **no score reaches the model**. ⚠️ **A C-ID match whose NAMES diverge is FLAGGED, never suppressed** (`cid_title_divergent`) — POST carries `AJ 110` on two lines, and suppressing it would auto-resolve the repeat Sam ruled must never be auto-resolved. ⚠️ **A plausible false positive costs more than a miss here** — the first cut ranked `ART 100 Introduction To World Art` third for an FCAW rec, so `cx_align_tokens()` drops structural words and the scorer requires **≥1 CONTENT token** (`advanced`/`beginning`/`basic` deliberately NOT stopped). ⚠️ **Bound BOTH sides of the union and resolve the grouping key** — `per_rec` once capped candidates only (3,807 peers vs 9 candidates) and peers were keyed on their own wording (43 groups where POST's set is TEN, ~34 of them phantom), which together buried five C-ID matches and rendered them as *"check catalog"*. **A phantom empty group is indistinguishable from a real one.** Now 10 groups / 94 rows / 6 of 6. **`peer_total` ships as a COLUMN** ("showing 9 of 261") — a capped list must never read as a census. ⚠️ **Do NOT re-add a "closest match anyway" fallback** — built and withdrawn; it proposed `AUTO 160 Introduction to Automotive Electrical` for a *policing* rec, and it is structural, not tunable: a rec with no candidate is one where nothing shares a subject word. Real empties point at the **peer courses**. ⚠️ Candidates come from the **whole catalog** — scoping by TOP would gate on TOP (Rule 7). ⚠️ **`attribution`**: 8,809 `per_course`, 604 `group_wide` — name group-wide peers as a GROUP, never pair a college to a course. Recs come from the peer table UNION the published sets, so the **ready-to-adopt shelf aligns too**. ⚠️ **A C-ID rung is only as good as the college's COCI claim (SkyHarbor, 2026-11-06).** Sam saw Basic Military Training recommended on Sierra College's `HIST 50`: Moreno Valley's COCI row puts `HES 1 Health Science` under C-ID `HIST 150`, no ASCCC approval behind it, and the rec took the first peer C-ID it met (*"Definitely don't want Sierra recommending this"*). Fixed at the source, the flag rule unchanged: `kb/reference/cid_claim_holds.json` sets aside a claim that four signals call a mis-entry (no ASCCC approval; subject, TOP family and title all disagree with the group); the export blanks it, `kb/_apply_cid_claim_holds.py` moved the record to `HLTH M1148`, and `kb/_audit_cid_claims.py` lists new ones daily (2 statewide). **Sam's rulings (Open Asks Sheet 164, 2026-11-07, carried out by SkyBramble):** (1) *Keep one peer*: a recommendation's C-ID may rest on one college's peer row, guarded by the daily claim audit. (2) *Do not send* the note to Moreno Valley: "I don't think MVC has it articulated with History — I think it's some mistake we should track down on our end." Tracked down: MAP's own exhibit rows carry the articulating course's COCI C-ID, so Basic Military Training's statewide *Principles of Health Education* still read `HIST 150` after the hold, and Sierra College's `HIST 50` matched it at the C-ID rung. `_build_statewide_adoption` now reads the same holds (`tests/statewide_cid_hold_test.py`); the peer table took the hold on the 04:07Z catalog sync. **The claim audit decides on content (Sam, 2026-11-07, on the HIST 150 mock-up):** *"the control number characters carry no meaning that should be use to align course numbers are [and] titles. The weight of the comparison between 'HIS' and 'HES' has been vastly overweighted. More important factors are the indicator in the course title, description, slos, soc, CIP."* `kb/_audit_cid_claims.py` now needs no ASCCC approval, no shared title word, and a catalog description under 0.3 of the group's own closeness; subject letters and TOP stand in only when a course has no description, and both must disagree (`tests/cid_claim_audit_test.py`). HES 1's description: best 0.056 against the HIST 150 group, 1.000 against Norco's HES 1. First run: 10 findings, none held (*Introduction to Addiction Counseling* under AJ 110, *Pharmacology* under BIOL 110 B). Course SLOs, SOC and course CIP join the content test when the repo carries them. (3) *Tighten the floor*: a level word (`advanced`, `beginning`, `basic`, `intermediate`) scores but never meets the one-content-word floor alone, and `training` is dropped (`kb/migrations/2026-11-07_alignment_level_words.sql`, rollback beside it; applied 2026-11-07 04:24Z, receipt `kb/receipts/migration_alignment_level_words_42338146882.json`). Measured before it: six credentials at Sierra College, 10 of 18 candidates on a level word alone. Read back after: *Advanced Strength Training* at Sierra College offers only `KIN 5B` *Strength Training - Circuit and Power Lifting*. **Route ALIGN picks the credential the question names** (`askedTitlePick`, shared with the CPL-AI section; `tests/sierra_cpl_ai.test.js` (9)); built, not deployed: **Deploy ruled (Sam, Open Asks Sheet 167 card 2, 15:03Z 2026-11-07)**; dispatched through `cpl-chat-deploy.yml` by S601, which runs its own smoke test. **NEXT: Sam + team testing via Sierra Training; triage the feedback into instructions.** Story: `docs/local_course_alignment_lessons.md`; SQL of record: `kb/supabase_alignment_routes.sql`.

## Moved from INDEX.md, Update history (S876)

- 2026-12-23 (Sky 865, Sam's session, full checkpoint at WARN): #5314 (the adult ed page lists all 68 credentials, Show all clears every filter), #5315 (`fixes-main`: the Courses card check reads its newest act), #5316 (keep-better keeps a tied record with later work and restores a pinned one), #5317 (AI Assist a filled blue button at the top of Details and Curate), #5318 and #5319 (Sam's rulings on misfile splits 60 to 74). Lanes compacted: `commons`, `common-subjects-reference`, `library`, `program-requirements-harvest`; `docs/session_866_handoff.md`.
- 2026-12-22 (Sky 864, Sam's session, full checkpoint at WARN): #5308 (the 130 held misfiled courses as one Priority List job), #5309 (Sam's 59 rulings), #5311 (no false context emergency after a compaction), #5312 (keep-better refuses a partial live read, open).

## Moved from lanes/admin-tab-side-menu.md (S877 memory sweep)

> The lane as it stood before Sky 877 made it the one note for its workstream. Kept word for word.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** One place to manage the COBI side menu — order, grouping, naming, which sites show what, who sees it — beside what actually protects each tab.

### Status

✅ **LIVE AND IN USE** (SkyGate #1193/#1195/#1196; SkyKey #1203; Sky159 #1209/#1210; Sky160 #1212/#1213/#1214). ⭐ **SAM HAS DRAGGED AND SAVED — `cobi_nav` holds 43 rows** stamped `slee@cccco.edu`, 2026-08-15 13:59 UTC (his renames *Metrics and Plans* / *MAP Team Tools*, a `settings` category, CPL Assistant hidden, audience rungs set). The three-handoff "unproven in a real browser" item was **closed by reading the table**, not by asking — the answer had been sitting there for hours. ⭐ **THE OVERLAY NEVER GATES THE MENU**: the page builds from code and paints, then applies the overlay if it arrives. Offline · HTTP error · malformed rows · a throwing `plan()` · a corrupt cache each land on the shipped menu, each tested. ⚠️ **LOCKOUT IS PREVENTED IN CODE, NOT THE TABLE.** **THREE lists, each on its own axis** — `PROTECTED` (never hidden) = admin+dashboard · `AUDIENCE_LOCKED` (never narrowed) = dashboard · `GROUP_LOCKED` (never grouped) = **dashboard alone**. Admin MAY now live in a category (Sam's Settings): `plan()` already LIFTS a protected tab out of a hidden group, so the drag ban was a second belt over a sealed door. The axis is always *what could the viewer not undo*. ⚠️ **DISPLAY IS NOT SECURITY** — menu columns and the live RLS gate (`cobi_rls_gates()`) share ONE table. **73 tables + 6 views: 29 public-read · 24 team-phrase · 10 server-only · 5 reviewer-only · 4 Finance · 1 GR · 0 with RLS off**; five tabs render **unknown with the reason**, never a clean bill. ⭐ **SHARE IS A REAL GROUP (#1213)** — it was synthesised from anchors with no `data-tab`, so **two menu items were invisible to the manager while the page looked complete**. Launchers carry `data-nav-link`, stored `kind='tab'` (no migration). ⚠️ Widening the set made three rules lie: the site filter (a link key isn't in any site's TAB list → would hide both), `sitesFor()` (would describe the menu differently from how it behaves), and `rowGate()` (**"Not checked" would have RISEN by two the day Share became visible** — a count going up because you started SHOWING something is a false finding). New `link` gate. [`methodology-a-manager-must-show-everything-it-manages`](kb-notes/methodology-a-manager-must-show-everything-it-manages.md). ⭐ **PLAIN WORDS, NO GLYPHS (#1212)** — every control is a word (Rename · Hide · Remove · Seen by: … · All sites). ⚠️ **The no-cheesy-glyphs rule was recorded in `cpl_memory` 2026-08-14 and the tab shipped covered in emoji that same week** — recording a rule and applying it are two events. ⚠️ **A FULL-REWRITE SAVE MUST ROUND-TRIP WHAT IT DID NOT TOUCH**, and **a bulk POST is ONE INSERT over the UNION of the array's keys** (why `cobi_nav` held zero rows for two days). ⭐ **THE SURFACE MAP NOW TELLS THE TRUTH (#1398, 2026-08-30, Sam's go)** — `kb/_build_cobi_admin_surface.py` projects tab→tables/RPCs from `kb/dependency_map.json` instead of its own per-module regex, which could not see helper wrappers, chained modules, or far-fetched URL consts: **raci reported "reads: [], writes: []" while touching four tables**; college-briefing, contracts and map-queue under-reported 8 more tables + 3 RPCs; the memory tab's `cpl_memory` flipped read→**write** (what `writeReq("PATCH", …)` does). Boot-dispatch parsing stays in the admin builder (the map imports it), so the two scanners cannot drift; an absent map fails LOUD. Display semantics unchanged; the five NOT MEASURED tabs byte-identical; `admin_tab.test.js` 177/177. **A "Blast Radius" pane mock is published and awaiting Sam's reaction** (dataset → consuming tabs/pages/scripts/workflows, writers, direct-to-main and stale-copy strips; First Light, AA-computed, words not glyphs; 28-dataset real subset) — **prototype-first: NOT ported into `admin.js` until Sam reacts**. ✅ **BLAST RADIUS IS BUILT (Sam's "yes, blast away", 2026-08-30, Open Verdicts item 19):** the Admin tab now carries the impact-map pane ported from the approved S209 mock — search + kind filters over all ~643 datasets, a detail card with the **Bypasses-pull-requests strip** (from `main_committers`; Pages serves from main, so a bad value ships without review), stale-copy cautions, the tabs-touched roll-up, per-consumer **writes** marks, and producers. Reads `kb/dependency_map.json` LIVE (never a carried copy — the derivation even mapped its own viewer: `module:admin.js` reads it now), honest states when unloaded, `Public on GitHub Pages` chip derived from `not_served` (claim nothing when a pattern cannot be read). `tests/admin_blast_radius.test.js` 17/17; `admin_tab` 177/177 unchanged. **NEXT:** ① Sam drags Admin into Settings and saves — enabled, his call; ② **the Finance phrase scope** (below); ③ **org roster as data** — `cobi_orgs.js` ORGS becomes a table, which is what makes "what is in Finance" ONE list and what a per-site Admin filter would read. Story: `docs/admin_tab_lessons.md`; ADR [`adr-the-side-menu-as-an-overlay-over-code-defaults`](kb-notes/adr-the-side-menu-as-an-overlay-over-code-defaults.md).

**A reviewer-only tab needs its menu row (S642, 2026-11-12).** The menu shows an item to everyone until a `cobi_nav` row narrows it. The First Light tab's row (`tab`, `first-light`, audience `magic_link`, label, parent and order NULL so the code places it in Sierra & Team Tools after Letters; `updated_by` `menu-s642@bot`) went live 14:29Z 2026-11-12, insert only. Receipt and rollback: `kb/receipts/cobi_nav_first_light_magic_link_2026-11-12_s642.sql`. Display only: the tab's pane still checks the sign-in.

**Side menu, one line per item (S304, 2026-09-30, #1767).** Sam: *"clean up the Cobi side menu so it doesn't wrap and isn't bold font."* A `<button>` is inline-level, so inside a group body short items shared a line, and the launcher anchors lost their inline `display:block` to the site filter's `el.style.display = ''`. `.cpl-sidebar .cpl-tab` is now a full-width block, nowrap with an ellipsis fallback, weight 400; the rail width is one token, `--rail-w` (280px), read by the grid and the mobile slide-over. `tests/cobi_side_menu_one_line.test.js` pins it. ⚠️ A curator label longer than "Common Credit Rec Reference (CCRR)" reaches the ellipsis: widen `--rail-w` rather than let it wrap.

## Moved from lanes/ctdl-partner-exchange.md (S877 memory sweep)

> The lane as it stood before Sky 877 made it the one note for its workstream. Kept word for word, less one outside email address.

**What this lane is:** how COBI's records carry their CTDL identity, and how Credential Engine (catalog extraction,
the Credential Registry) and WestEd (the full COCI, the CCR) plug in, with COBI kept as the record for what it decides.
Sam, 2026-10-19 ~23:37Z, opening S428 (verbatim in the vault braindump
`braindump-2026-10-19-2337-ctdl-partners-and-cobi-authoritative`; `cpl_memory`
`sam-ctdl-partners-cobi-authoritative-2026-10-19`): *"A key in all this is to code instructional data with CTDL so it
is portable and interchangeable with other systems--increasing visibility and portability and interconnectivity,
setting us up for national scaling."* And: *"Let's keep COBI authoritative in all this and plug in where it makes
sense."* He named Malone integral: *"he's our tech lead and is involved on all fronts."*

**The strategy** is a Claude Doc Sam edits and comments on:
[CTDL Partner Strategy](https://claude.ai/artifact/MYxdr83s2HjDQbKTXaGr6C) (S428). The verified CTDL vocabulary, the
block-by-block mapping of a harvest record to a Pathway, and what xTRA's keys are:
[`reference-ctdl-classes-for-cobi-records`](kb-notes/reference-ctdl-classes-for-cobi-records.md).

### Status

🔨 **Ruled (Sheet 102, 2026-10-20); the exchange's seed is drafted and waits on Malone.** The plan in one line: one
owner per fact, one writer per store, partners file into a private exchange repository Malone administers, and
COBI's contribution is the crosswalk from every COBI record to the state's numbers and, once published, its CTID.

**The exchange's seed** (S430, card 1): [`partners/ctdl-exchange/`](../partners/ctdl-exchange/README.md) holds
the repository Malone copies (the README, the exchange's `CLAUDE.md` kept as `CLAUDE.exchange.md` so it never loads
into a tracker session, contract v0 with its identifier rules, CTDL mapping, file kinds and four JSON Schemas,
`tools/check_drop.py`, the CI workflow, CODEOWNERS and decisions 0001 and 0002) and the paste that creates it.
The check refuses a drop whose folder, manifest, checksums, row counts, required columns or CTIDs disagree with the
contract, a CTID that names two resources (Taft's case), a column named for student data, an edit to a merged drop,
and a party branch writing another party's folder; `tests/ctdl_exchange_seed_test.py` (24 cases) runs it in the lints
job. Version 0 holds M-IDs, CR groups and exhibit keys out of the exchange, by card 4's reasoning.

**The three decision rights** (card 6) are on the register: DR-27 partner intake (Malone), DR-28 match confirmation
(Sam, until he delegates it), DR-29 Registry publishing (Sam); the crosswalk table is mapped to DR-28 on
`kb/governance_surface_map.json` as `table:identifier_crosswalk` before its migration. The table is named
`identifier_crosswalk` because the partner-crosswalks lane already uses "crosswalk" for occupations.

**What Credential Engine runs** (read 2026-10-20, `CredentialEngine/ctdl-xtra@03a9a1b`, branch `xtra-backup`): xTRA
crawls a catalog and a model extracts four separate lists (courses, learning programs, credentials, competencies)
into Credential Registry bulk-upload CSVs; a person reviews and uploads them. A course is keyed on its printed code
(a repeat becomes `-2`), a credential on a fresh random UUID per export, a program on its name; no list links to
another, and the program prompt drops the requirements section. The harvest holds exactly what xTRA leaves out.

**CE's tracker sheet** (["California Community Colleges - xTRA Extracts"](https://docs.google.com/spreadsheets/d/1r--t46ng0LlcqePe993pjcuEHAv3Guk8N2iq-Z8uJEs),
modified 2026-10-19): 114 colleges, catalog vendor and URLs per college, four
dataset columns (courses, credentials, credential competencies, course competencies) and a Finder URL. Twelve are
High Priority; ten read *Ready to Publish*, the subset of ten Sam named: Antelope Valley, Berkeley City, City College
of San Francisco, Coastline, El Camino, Fullerton, Moreno Valley, Mt. San Antonio, Norco and Taft. San Bernardino
Valley and West Los Angeles are High Priority and not started. The harvest holds 1,822 records at the ten. Its 33 linked
datasets (read through the Google Drive connector, 2026-10-20; copies in the session scratchpad only) show CE's review
step adding CTIDs (course CTIDs at four colleges, credential CTIDs at four), program-to-course links only at Berkeley
City (9 credentials, 17 course CTIDs), and no COCI number or CIP anywhere. A second reading caught, before publishing:
Antelope Valley's credential web addresses one row off (184 of 185), Taft's 237 credential CTIDs equal to its own
competency `@id`s, masked course codes at Norco (112) and Moreno Valley (75), degrees filed as courses at Mt. San Antonio
(96 of 140 rows without a course code), one Coastline framework holding 4,604 competencies, and two tracker links
opening another college's file (City College of San Francisco's courses, Taft's course competencies).

**Measured on our side (2026-10-20, live):** 15,964 harvest records at 114 colleges, 36,090 requirement blocks: `all`
19,374, `choose_courses` 8,482, `choose_units` 7,603, `recommended` 631. The first three map to stable CTDL terms except
the unit minimum, which needs `Constraint`/`hasConstraint` (unstable, CE's conditions-and-constraints proposal).
`course_outcomes` holds 7,450 courses at nine colleges, three of them among CE's ten (Coastline 522, Moreno
Valley 674, Norco 817), so CE's course competencies there have a second reading on our side.

### RULED (Sam, [Open Asks Sheet 102](https://claude.ai/artifact/4VKzfjdbAUTmUqPfNaNoD4), 00:29-00:31Z 2026-10-20, all six his own call; `cpl_memory` `sam-sheet-102-rulings-2026-10-20`)

1. *exchange*: a private exchange repository under CPL-Initiative that Malone administers.
2. *all-ten*: CE's ten Ready to Publish colleges at once, keyed on COCI control numbers, with his condition
   *"Provided you think it's as good as our pull."* S428's answer: for program requirements it is not, since xTRA reads
   none; for courses, credentials and outcomes the pilot measures it, college by college, against COCI and our records.
   CE's rows enter as a second reading and a source of CTIDs and outcomes, and replace nothing of ours.
   Sam, ~00:50Z, on that answer: *"Good call! I suspected our pulls would be better than theirs, so the real benefit will be dragging in their CtdL and any missing data they have compared to ours."* The pilot's deliverable is CE's CTIDs and the fields CE holds that we lack.
3. *linked-step*: a Linked step at the end of each Commons reference, after Complete.
4. *hold*: the CCR stays out of the Registry until the M-ID layer is declared faculty-published.
5. *reviewers*: WestEd's reviewers propose on COBI's surfaces; a COBI curator confirms; M-ID minting stays with the CPL
   Initiative.
6. *as-proposed*: three new decision rights, partner intake (Malone), match confirmation (Sam, until he delegates it to
   a curator) and Registry publishing (Sam).

**Credential CTIDs in the CER (#2528, S505; from #2469, 2026-10-26).** Credential Engine sent Sam its 50 most-referenced
credentials; `kb/_fetch_ce_top50.py` reads each CTID's CTDL from the Registry into
`kb/reference/credential_engine_top50.json`, and the catalog joins all 50 (`ctid` plus a `ctdl` block, shown as a
Registry link on the CER industry record). Sam widened the catalog to any field on 2026-10-30: the licenses, the national
sample and CareerOneStop's list come in whole, with a CIP sector from the Registry, the name or the issuer, or *Not yet
assigned* ([`credential_watch_agent`](reference/credential_watch_agent.md)).

### NEXT

- Malone runs the paste in `partners/ctdl-exchange/README.md` (Sam hands it to him; a session cannot create a
  repository in the CPL-Initiative organization). When the repository exists, the PR that records its address here
  also deletes `partners/ctdl-exchange/`, so the contract has one home.
- Card 2: once the exchange holds CE's ten extracts, the crosswalk to COCI and our records, the agreement rate per
  college (the answer to Sam's condition), three sample Pathways in CTDL JSON-LD, and the findings back to CE.
- Card 3: the Linked step in `commons_progress.js`, Program Requirements first, with its procedure card and check.
- Ask CE (Sam or Malone, not a session): whether a re-upload matches on External Identifier, and how CE plans to link
  programs to courses.

## Moved from lanes/esl-packaging.md (S878 memory sweep)

> The lane as it stood before Sky 878 made it the one note for its workstream. Kept word for word.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** Collapse the ESL discipline to comprehensives + carve-outs — the proof that packaging reaches the target.

### Status

**Applied 2026-09-27 through `.github/workflows/esl-sheet-apply.yml`; the daily run published it the same day (2cc2f03).** Sam completed the ESL merging procedure sheet ([LaZmu7NYj11DigAEbxsUMS](https://claude.ai/artifact/LaZmu7NYj11DigAEbxsUMS), his ask of 2026-09-21) on 2026-09-26, all nine items as proposed, and said go on 2026-09-27. He does not run SQL (*"It's not feasible for me to run one-off procedures like this..."*), so sessions carry the writes: `kb/_esl_sheet_apply.py` reads a plan dir's `plan.json`, re-checks every row at write time, and writes a receipt that `--rollback` restores from. The rule changes are in code: the reader reads `Careers`, `Interm` and health words, and `Part N` is no rung (items 1 and 3, `kb/_esl_package_dryrun.py`, which the apply and the re-level reader import). The data changes, `kb/esl_sheet_out/2026-09-26/plan.json` (built by `kb/_esl_sheet_apply_build.py` from an md5-verified live read), applied all 147 rows with none held (receipt `applied_2026-09-27T115648Z.json`): 18 health folds to Vocational ESL — Healthcare (item 3), 30 ladder re-levels (item 6), 6 catalog re-levels (item 2), the transfer three into Advanced (item 4), 89 of the 92 new identities (item 5, placed by `kb/_esl_new_identities_dryrun.py`), and `FTVE M1018` out of Enrichment (item 9). Live counts, read back 2026-09-27: `esl-catalog-s294@bot` 6 · `esl-health-s294@bot` 18 · `esl-ladder-s294@bot` 30 · `esl-newfold-s294@bot` 89 · `esl-transfer-s294@bot` 3 · `esl-vesl-s294@bot` 2. ⚠️ **Item 2 is 6 rows, not the sheet's 102:** the ladder vote keeps 92 of them at Beginning (his 2026-08-24 ruling: the statewide standard wins over catalog wording) and item 3 claims 4. **Kept apart, by his rulings:** item 4's five transfer composition identities (`M1205`, `M1239`, `M10KY`, `M10PO`, `M10PN`) and `ESOL M9309`, a noncredit supplemental composition course (follow-up sheet [PaozKqfruMT3hZ93vcg5gr](https://claude.ai/artifact/PaozKqfruMT3hZ93vcg5gr), his own call, 2026-09-27). The same sheet folded `M9267` and `M9272`, *Optical Technician*, into Vocational ESL (`kb/esl_sheet_out/2026-09-27/`, receipt `applied_2026-09-27T120326Z.json`). Item 7 keeps his 2026-08-24 ruling (the nine over-claims stay). 88 of the 147 identities already held courses from earlier merges, four of them Sam's own June merges; `flatten_merge_chains` carries those courses to the survivor.

**The monthly pass (item 8) runs from `kb/_esl_monthly_pass.py`** (cadence CA-08 in `kb/governance_register.json`). A session runs it with its session number. What a level or purpose word places becomes a plan in `kb/esl_sheet_out/<date>-monthly/`, which `esl-sheet-apply.yml` writes under `esl-monthly-s<N>@bot` with a receipt; the rest (Beginning by default, and held identities he has not ruled on) goes to Sam on a sheet. His ruled-apart identities are counted and never re-listed. The docs lint's `esl_monthly_pass_due` flags the pass 31 days after the last one. **First pass 2026-09-27:** nothing new to apply or list; three ruled apart (`M1205`, `M1239`, `M9309`). **Second pass 2026-10-29 (S513):** the same, nothing to apply or list, three ruled apart; no workflow run, since the plan holds no write. **Third pass 2026-12-04 (S772):** the same again; no workflow run.

✅ **APPLIED, PUBLISHED AND SPOT-CHECKED — ESL went 2,300 identities → 27** (SkyView #1311/#1312; spot-check Sky188 #1315). Cohort `package-esl-s187@bot`, 1,997 rows, receipts `kb/esl_package_out/2026-08-24/` + `kb/esl_fold_spotcheck/2026-08-24/`. Survivors: Beginning `ESOL M9168` · Intermediate `ESOL M9256` · Advanced `ESOL M1141` · Vocational `ESOL M9023` · Civic `ESOL M9177` · Enrichment `ESOL M1152` · Voc—Healthcare `ESOL M91IL`. ⭐ **THE MECHANISM IS SURVIVORS, NOT NEW IDS** (Sam) — `merge_into_orphan` self-trusts only `UC-CUR-*` and Session 56 re-minted all 4,053 away, so a Z-scheme target would flag as an orphan forever. ⭐ **CALIBRATE THE SIGNAL, DON'T RANK BY INTUITION** — measured against the colleges' own catalogs (96% coverage): `default-beginning` **76.7%** wrong · `numeric` **49.2%** · `word/high` **6.2%**; `numeric` is a coin flip and had been ranked BELOW `default-beginning`. ⚠️ **The denominator is rows the source can DECIDE** — 1,217 folds assert nothing either way and are EXCLUDED, never counted as agreement. ✅ **SAM'S BANDS, TWICE REVISED THE SAME DAY** — the absolute `0-2/3-5/6-10` superseded the P-4 pinning (its **32 re-levels are LIVE**), then his **PER-LADDER sets** superseded those (`kb/reference/esl_level_sets.json`, attributed data; **L=4 is `1|2,3|4`** — his divergence from an even split, and the largest group at 22 colleges). ⚠️ **A canonical standard scored against local records looks WORSE (49.2% → 54.5%) and that is blast radius, not a verdict.** ⚠️ **Extending the reader to 0-10 needs THREE guards, each from live data**: a level WORD beats a number (`Beginning Skills 9`), a grade range is not a level (`K-12`), roman numerals stop at VII (`Beginning Skills 2 X` reads the trailing X as 10) — `tests/esl_relevel_bands_test.py`, all three proven to fail when broken. ⭐ **DIRECTIONAL ERROR BEATS AGGREGATE** — in the numeric lane 85 under-claim vs **9** over-claim, and the small half is the one to work. ⚠️ **A local course NUMBER is not a level ordinal** (a ladder was built and rejected at 325 false proposals). ⚠️ **A purpose bucket is not a level bucket** — 45 rows name a level inside Enrichment/Civic/Vocational; re-pointing strips the carve-out. ✅ **Survivor-member audit clean** — 1 non-ESL (`FIMS M1018`); the four big level survivors at **zero**. ✅ **ALL SEVEN OF SAM'S CALLS ARE IN** (`kb/_esl_ladder_relevel_dryrun.py`, receipt `kb/esl_ladder_relevel_out/2026-08-24/`; #1318/#1319) — over-claims STAY · no rollback · apply only at **≥2 members** · **L=2 = `L1 Intermediate, L2 Advanced`** (NOT an extension of the pattern above it — never regularise to `1=Beginning`) · Chabot both Advanced · NOCE `Academic Success` I/II = Beg/Int · **"Scope it to NC not just NOCE."** **The ladder plan proposes 122 re-levels, and Sam's rulings clear 30** (17 would undo the applied 32; 75 more rest on a single member course). **The 30 are applied** (`esl-ladder-s294@bot`, 2026-09-27). ⭐ **SAM: "You should have data for each course as credit or noncredit" — he was right.** The first NC rule read the worklist's derived `credit_type`, **blank on 24% including the NOCE courses he had just ruled on**, and was propped up with a hand-listed institution set. The authoritative field was in COCI staging all along: **`credit_status` over memberships ∪ singletons, joined on `control_number` — 118,195 numbers, 100% ESL coverage**. List DELETED. **A rule needing a hand-maintained list to cover its own subject is usually reading the wrong field.** ✅ **No rollback (Sam, 2026-08-24):** the plan's 17 reverts stay out, and all 12 whose catalog speaks disagree with the revert. ⚠️ **89 of the 122 rest on a SINGLE member course**; the weakest reader tier is a bare trailing integer. ⚠️ **Derive ladders from the WHOLE ESL corpus, never the folded worklist** — the subset undercounts length and a short ladder pushes rungs HIGHER; corpus reproduces S188 in 6 of 7 buckets, folded in none. The four questions that stood here were settled on 2026-08-24: the over-claims stay, the per-ladder sets replace the numeric pinning, no rollback, and L=2 is `1 Intermediate, 2 Advanced`. Story: [`docs/ccr_atlas_lessons.md`](ccr_atlas_lessons.md); durable [`calibrate-a-signal-before-you-rank-the-queue`](kb-notes/methodology-calibrate-a-signal-before-you-rank-the-queue.md).


### Open

**NEXT:** #4165 (S773: `kb/_esl_new_identities_dryrun.py` reads transfer composition "ruled apart", item 4, 2026-09-26, not "unruled") through COBIx; then the next monthly pass, when `esl_monthly_pass_due` fires (after 2027-01-04).

- **Tests:** `tests/esl_reader_and_ladder_test.py` covers the reader fixes, Sam's sets table with the L=2 row, the noncredit shift, the member vote and its tie, the identity word's precedence, and the purpose carve-out skip, with the pair that keeps the guard honest (*no carve-out was re-banded* **and** *carve-outs were seen*). `tests/esl_monthly_pass_test.py` pins the monthly split: a level or purpose word applies, Beginning by default and unruled holds are listed, his ruled-apart identities never are. The whole-corpus ladder derivation itself has no assertion yet.

## Moved from lanes/gr-register.md (S878 memory sweep)

> The lane as it stood before Sky 878 made it the one note for its workstream. Kept word for word.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** Every CO priority area's regulatory / Ed. Code revisions under consideration, with the artifacts informing them — pointed at the whole CO, not just CPL.

### Status

✅ **BUILT, AUDITED, PHRASE-SCOPED; EDIT + BOTH ANALYSIS LANES LIVE** (Sky168 #1237/#1240; SkyFixer #1331; Sky195 #1333/#1334). `gr_areas → gr_revisions → gr_artifacts`; 2 areas · 20 revisions · `dual-enrollment` is a marked **SAMPLE**. ⭐ **CITATIONS ARE DATA** — a section dropdown cannot exist while §55050 lives in a sentence. ⚠️ **The JS bands MUST mirror `gr_citation_code()` character-for-character**; assign by explicit range and REFUSE the rest. ⭐ **Lane A is DETERMINISTIC and that is the design** — `blast_rank` is computed by nothing, so "reanalysis" had no referent; what a register needs before the CO is the checks a lawyer makes first. ⭐ **LANE B + THE AREA SWEEP SHIPPED (Sky195).** Sam: *"Your sweep is the routine I want to be able to run on demand after edits"* + *"add the ability to add new priorities as proposed"*. **The sweep is NOT the per-row call widened** — three findings are structurally invisible per-row: the headline needs an AREA-level document, *weakened* is comparative, and a duty no row covers is not a finding about any row. ⭐ **THE DOCTRINE IS MEASURED AND AREA-SCOPED** — regulation-must-change → T5 only **3 of 3**, statute-blocks → EC + `ed_first=Yes` **2 of 2**; keyed to `cpl` in `DOCTRINE_AREAS`, never a string sniff, because the sample area's rows exist to demonstrate the absence of positions. ⚠️ **THE SURFACE VOCABULARY IS FIVE PLACES** (`KNOWN_SURFACES`, `DRAFTING_SURFACES`, `SURFACE_QUERY_CAPS`, the SQL CHECK **and the live DB**, the `sierra_training.js` picker) — the scope doc named three and a memory row named a different three. ⚠️ **TWO BUDGETS AND THE RAISED ONE IS NOT BINDING**: input 40,000, but `MAX_TOKENS=2048` caps the REPLY, which must carry a verdict for every row — a truncated reply is diagnosed as a reply-budget problem, never as an undeployed surface. ⚠️ **A CLIENT CANNOT SEE THE CAP THE SERVER ENFORCES** — Pages ships the client, a dispatch ships the function, and in between an unknown surface takes the 1,000-char chat cap and eats the contract at the END; CI cannot see it either. ⭐ **ARTIFACTS ARE EVIDENCE** and the model is told it holds the RECORD, not the document. ⚠️ **A proposed priority is a DRAFT ROW** — same insert path, stamped `proposed` + `citations_derived`, citations through `parseCites` with rejects SHOWN, capped at 3, and numbering REFUSES on a failed read. ⭐ **SB 135 CHANGED THE GROUND** — Ed. Code Article 9 (§78093–78093.2, eff. 2026-07-13): **row #2 asks for enacted law**; #1/#11/#14/#16 gain statutory hooks; **one finding cuts AGAINST #12**; four duties no row covers. The bands were widened to Part 48 (78/79) because the register could not cite its own governing statute. ⚠️ **0 of 20 verified** — Sam's authenticated PDFs are the first material that can move it. ⚠️ **THE TAB'S VALUE IS NOT YET PROVEN — SAM'S OWN FINDING (2026-08-30, ruling Open Verdicts item 6):** the first real §55050 filing was drafted by going AROUND the tab, straight to a session (*"I actually went around it and straight to you to draft the 55050 revisions"*), and the v5 package went out 2026-08-28. He intends to RETURN to the tab to continue the procedure (the 2026-27 calendar's five dates, Consultation Council, Board readings). Standing recommendation given him: stop measuring the tab on DRAFTING — drafting is conversational and will keep happening in sessions — and prove it as the register a session cannot be: package-level status (sent 2026-08-28, to whom, which version), the procedure's five dates as fields that show what is booked vs blank, and the sent docx recorded in `gr_artifacts` as evidence. If it still feels like overhead after carrying the procedure once end-to-end, that is the honest signal to fold it. **SAM ANSWERED THE VALUE QUESTION HIMSELF minutes later (item 7): the rows prove their value feeding the GUIDANCE MEMOS he needs to prep** — *"I need to prep guidance memos for a few things based on these proposed (and draft) changes as well as the funding. So, the GR tab priorities rows will prove their value there."* The register's purpose sharpens: not a drafting surface, the SOURCE OF RECORD guidance memos draw from (each row's approach, citations, and status become memo raw material; the funding model feeds the funding memos). ⭐ **THE RE-ANALYSIS MANDATE (Sam, 2026-08-30, ruling item 8 — approving all three fixes and widening them):** he wrote the register items **before realizing SB 135's trailer bill language becomes verbatim Ed Code** (*"I wasn't aware that TBL for funding actually results in law"*), so §55050 revisions now stand on much stronger ground and **every one of the ~16 reforms needs re-analysis: still needed at all, and if so, which INSTRUMENT — memo, Title 5, legislative change, or procedure.** The instrument dimension converges with his guidance-memos intent: rows landing on "memo" become the memo queue. ⭐ **THE SHEET IS RULED 22/22 AND EXECUTED** (#1413 built it 2026-08-30; Sam ruled every item reply-by-number the same night; verdicts executed as receipted `gr_revisions` edits — before-values in `docs/receipts/2026-08-30-register-reanalysis-receipts.md`, ruled sheet republished as the scoreboard). Outcome: 7 rows ride the sent §55050 v5 package (row **#6 the first re-verified** against authenticated EC §75013(b)); **#5 RETIRED** (reason on the row; residual folds to #2/#6/#16); **rows 17–19 + 21 ADDED** (n=20 deliberately absent — the demonstrate-before-allocation gate folded to the implementation-funding lane as a documentation task); **#4 softened and retitled** (clarify: no caps required — by regulation OR accreditation standard); **#7 carries Sam's verbatim note** (a regulation change may enable FTES apportionment — still exploring with the CO; if it firms up the rank-1 instrument stack reorders); **#10 rides the November filing as its fifth item**; **#12 carries Sam's full (f)(2)/COR doctrine** as the memo pre-emption (approval THROUGH the curriculum process is not listing ON the COR; ~a million known credentials make COR enumeration infeasible and unrequired). ⭐ **GUIDANCE SEQUENCING IS DOCTRINE (Sam, 2026-08-30):** *"Ed Code is the basis for regulation and the CO issues memos based on regulation supported by ed code, not solely on ed code"* — Title 5 revised and BOG-adopted FIRST, guidance after; drafting may precede (a draft that cannot cite its regulation is a November amendment found in time). **Three-memo plan adopted: Memo A** "what is already law" (#12 leads, #4 promoted in, plus #1, #2, #8-award, #14, #6) · **Memo B** (#15) · **Memo C** (#11, the #16 condition, the (d)(2) gate, #21 privacy) — draft A first, issue after adoption. ⚠️ The Sierra small-model sweep (todo `s210-fable-sierra-sweep-test`) did NOT run before verdict execution — the rows have moved, so when it runs, compare against the post-execution rows and say so; the same-ground comparison window closed with the sitting. ⭐ **THE GUIDANCE MEMOS LIVE ON THE TAB (2026-08-31 — Sam: *"wire it into the current memo generator there? So I can iterate?"*).** `gr_memos` + `gr_memo_sections` (migration `gr_memos_guidance_surface`; same gate posture — phrase/reviewer read, reviewer-only write — `gr_history`-audited, mapped to DR-22 beside the register's other three tables). **Memo A draft 1 is SEEDED from the ruled register** (7 sections: #12 leads, then #4, #1, #2, #8, #14, #6), B/C stubs beside it per the three-memo plan; sections edit per-row (citations through `parseCites`, `revision_ns` holds the register row NUMBERS a section draws from); the Word export is the register generator pointed at a document — TO/FROM/DATE/SUBJECT, and the sequencing hold banner + internal drafting annex (authority classes, the §2 ACCJC confirm) render ONLY while status ≠ issued, so flipping status is what strips the draft apparatus, not someone remembering to. The vault docx (`20260830_..._Draft_1.docx`) stays the delivered snapshot; **the tab rows are the working copy Sam iterates.** Seed receipt (INSERT-only, rollback bounded): `docs/receipts/2026-08-31-gr-memos-seed-receipt.md`. Tests: `tests/gr_memos.test.js`. **NEXT: ① Sam iterates Memo A in the tab (issuance still HOLDS for BOG adoption; the §2 accreditation claim needs its ACCJC touchpoint before issuance); ② the verification pass (row #6 done; the rest need Sam's authenticated PDFs); ③ package-level status + the five procedure dates on the §55050 area, so Sam's return to the tab meets the procedure laid out; ④ the CO priority-area list; ⑤ the §75013(a) seat outreach note (row #18) whenever Sam wants it.** Story: [`docs/gr_register_lessons.md`](gr_register_lessons.md) · [`docs/gr_sb135_row_sweep.md`](gr_sb135_row_sweep.md); durable [`a-client-cannot-see-the-cap-the-server-enforces`](kb-notes/methodology-a-client-cannot-see-the-cap-the-server-enforces.md).
