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
