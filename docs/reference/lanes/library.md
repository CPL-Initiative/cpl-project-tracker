---
title: "Library / where decks, films and documents live — lane state"
created: 2026-10-05
updated: 2026-12-09
tags: [reference, roadmap-lane, library, drive, deliverables]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Library / where decks, films and documents live

**What this lane is:** one COBI tab that lists every deck, film, spreadsheet and
document the CPL Initiative makes, with a link to where the file lives, who it is
for, and the source that rebuilds it. And the rule behind it: **the files live in a
CPLLibrary folder on the MAP team's SharePoint site; the repos keep only the source.**

## Status

**The tab follows Sam's approved mock of 2026-12-02** ([spec](library_mock/library-mock-spec.md), the source of
truth for wording and behavior; path `docs/reference/library_mock/library-mock-spec.md`). PR A built every approved
change except the replace step: the gold view tabs, one 13px size, Find a document, the six-column List with None and
the Public tag, the bottom bar with Copy link, the Publish step on `cpl_library_set_public()`, and Ask a session to
redraft. Replace with a new version opens a panel that says the step ships in PR B, which holds the database work.

**LIVE (S780, #4332, #4334, #4337): the Innovation Showcase pages.** `library/cpl-innovation-showcase/` and `library/my-cpl-story/` (37 stories, Caladea self-hosted), built by `scripts/innovation_showcase/build.py` (`--check` in tests); figures read at build time, programs with CPL from `pathways_with_cpl.compute()` (2,663 of 20,352; Sam, Dec 7, after COBIx could not correct it on its side). Records `cpl-innovation-showcase` and `my-cpl-story` live in `cpl_library` (cohort `library-showcase-s780@bot`; v3 apply run 47968337220). #4396 and #4397 merged (Sam, Dec 8: star colleges, no *gold*; photos higher). **NEXT (Sam, Dec 8):** each trade shows its top program's units, blocked until `apprenticeship_launch_data.js` lands on `main`. **LIVE (S782, #4384): part B, Replace with a new version, Version history and Restore.** Part A (#4095) is in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S780 checkpoint)*. **Applied (#4387, `e16cf495`):** `supabase-migrate` 48120024046, its receipt reads replace and restore true. **NEXT (part B):** Sam presses Replace on CPL Funding in Motion (`8b406c1c-5834-4018-ab10-b7b54e363bf0`) with the n2 page link. No session makes that swap.

**S786 (2026-12-09):** #4441 (#4417): a reviewer's magic-link sign-in opens the Library without the team phrase; Sam's browser check is open. #4442: `scripts/library_check.py` reads a showcase record's page by its url, showcase folder only, 24px targets (#4415). #4440: Cerritos showcase Rev 52; Sam owes the Cerritos record's public summary and Publish. **DONE: #4457 merged (17:11Z):** the ELL Healthcare Pathways v2 draft at `library/ell-healthcare-pathways-cpl-starting-points-v2-draft/`; its receipt ran 17:11:56Z, 1 row. **NEXT (COBIx, non-blocking):** a signed-in non-reviewer's lock, its text naming sign-in; the README's screenshots line; library-publish's globs. **S787:** Sierra finds a hosted piece by its page text when no title matches (#4462, [Sierra lane](sierra-retrieval-corpus.md)); the guard refused a session's write of the ELL record's empty `public_topics`, so Sam adds them in the Library tab.

**The check run, the S735 pitfalls and the publish prefill (#3865):** the check-run paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S765 checkpoint)*.

**PITFALL (S735): a session cannot write `public_summary` or any other public field.** `cpl_library_guard_public`
refuses every write of a piece's public fields except through `cpl_library_set_public()` with the team phrase or a
reviewer sign-in, the service role's migration included (migrate run 45719960204: *"Listing in the public library
needs the team phrase or a reviewer sign-in"*). The S735 summary migration was withdrawn from #3864, so
`adult-ed-cpl-starting-points` holds `public_summary` NULL; a person signed in adds it from the card's *Publish to
Public Library* form, which #3865 prefills from the internal summary.

**Adult Ed CPL Starting Points (#3970, S753) passed its check; the listing waits on Sam's press** (public summary and title on the card): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/library.md (S786 checkpoint)*.

**LIVE: Publish now shows one status line (#3562):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/library.md (S786 checkpoint)*.

**LIVE: the publishing model and the check run (#3560 parts 1 and 2; #3572, #3577, #3581):** a listing needs a passing check at the page's current version key and url; the paragraph as it stood, with its DECIDED lines and guards: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S744 checkpoint)*.

**#3600 (S690, `9fc88a07`): the check line stays out of the reading text and out of new pieces** (the paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S736 checkpoint)*). **Not deployed:** `cpl-chat-deploy.yml` for `cpl-chat` and `library-revise-draft` waits for a plain session.

**NEXT (#3560):** deploy #3600 (a plain session); read the failing piece's findings on its card; then part 4 (Publish all, Add existing, redraft and republish), then part 3 (the progress bar). A plain session's work; conductor runs stay on collection.

✅ **The tab is built** (`library.js`, under *Sierra & Team Tools*, 2026-10-05): it reads `cpl_library` live behind the team phrase; Add, File it, Edit and Retire write to the table, nothing deletes, and a trigger files every prior row in `cpl_library_history`. Schema `kb/supabase_cpl_library.sql`; test `tests/library.test.js`. The paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

✅ **Four finished pointer lines** (a piece's link beside a file, any file, Start a piece, the team phrase lists publicly): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S783 checkpoint)*.

✅ **The public library is built** (2026-10-20): one record and a switch, never a copy; `cpl_library_set_public()` lists, `cpl_library_public()` (anon) serves `library/` and the Admin tab's panel. Schema `kb/supabase_cpl_library_public.sql`; test `tests/public_library.test.js`; `npm run a11y -- public-library public-library-dark` (a bare `library` is not a target). The paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

✅ **The page in Malone's look, the box's line beside its field, the public 25px target floor, the CPL Initiative overview, the JST guide, version stamps off Pages, Create as one form and DSP Version 3:** moved verbatim to [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S735 checkpoint)*.

✅ **Who a piece is made for** (Sheet 120, built S459: `for_kind`, `for_category`, `for_name`; **Make a visual**): the paragraph as it stood, [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

✅ **New pieces and the drafter's data (Sam with Ashley Mooney, 2026-11-18; #3527, #3532; DECIDED
`d-library-duplicate-is-a-warning`, `d-library-start-drafts-and-reads-cobi-data`).** A duplicate is a warning with three
choices, and only on a matching working title and occasion. Start drafts at once on the piece's card. A no-change draft
offers Change what you asked. The drafter reads any COBI table or published file (`cobi_data.mjs`); a student count
under 10 reads `<10`; buttons open the college's MAP landing page (`reference_data.mjs`). Deployed (cpl-chat-deploy runs
107, 108). The full record: [`library_lessons.md`](../../library_lessons.md), *Moved from the lane (S683 Library side
job)*.

**Adult Ed CPL Starting Points' *Send a student* now names the card's exhibit (S766, 2026-12-03; COBIx found the bare
link on main and live MAP, Dec 2).** Both *Get credit at* and *Credit at this college* build the link with
`studentUrl(landing, MAP ID)`, the MAP ID of the exhibit the chip opens (shared builders included); 253 of the 255
credit rows carry `?Exhibit=`, and Cerro Coso and Canyons read *CPL page not on file*. Request Quick Adopt is unchanged.
MAP's side is two hunt rows for Pedro: the `?Exhibit=` course search runs past 60 s, and the landing page takes no
course parameter (`hunt-library-map-landing-*` in `kb/reference/area_hunt_seeds.json`).

**LIVE (#3909, S744): a Library button opens the landing page on its exhibit** (`?Exhibit=<MAP ID>`): moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S753 checkpoint)*.

**The Cable Splicer flyer waits on Sam's press** (`cable-splicer-cpl-opportunities-mwmo31a1`, Apprenticeship Sprint, for
San Joaquin Adult School; draft, not publicly listed, has a Pages copy). Its five college buttons go to bare landing
pages. The re-point is *Revise* on its card with the ask *"Point each college's Request CPL button at its exhibit on
the landing page."*; a session cannot call the revise function. Expected buttons: Cabrillo `CABC?Exhibit=MAPICP-GEC-1-001`
(all 4 courses, live-checked); Chaffey `CHC?Exhibit=MAPCXS-ITE1-1-001,MAPCXS-OST-1-001` (not live-checked); Laney the
landing page alone (only a `&` code); Modesto Junior `MJC?Exhibit=MAPCXS-E2OE-1-001,MAPPRA-E2RF-1-001` (2 of 3; ELTEC 320
has only `--` codes); Norco its IBEW codes (6 of 10). **Open question:** no record exists for "Foothill Sheet Metal"
(Sam named it); is it filed under another title? **NEXT:** the re-point (Sam's press); Ashley's remaining flyers through
Start (her press or Sam's); read the logged usage of a tool-reading draft (`library-revise-draft usage`) to see what one
costs.

✅ **Version 22 and the List** (2026-11-05): moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (tender-fermi, 2026-11-10)*.

## Files live in the Library itself: upload only, Supabase Storage (Sam, S789, 2026-12-10)

**DECIDED (Sam, 2026-12-10, in session; replaces the Oct 8 SharePoint home below):** *"i'm thinking about eliminating
using links because of not knowing until you try to draft a doc that the link is not usable"*; the SharePoint folder
*"we don't use ... we can't give you access to office 365"*; on Supabase Storage over git: *"sounds good and supabase
is a good call!"*, *"this will make the ui simpler as well"*. Capture: `CPLBrain` braindump
`braindump-2026-12-10-1415-library-upload-only-files-off-sharepoint.md`; `cpl_memory`
`d-library-upload-only-supabase-storage-s789`.

- **Upload only.** A piece enters as a dropped file, read and checked at the drop. The one link kind left is a page the
  Library itself hosts (a claude.ai original and its Pages copy). No Google Drive, SharePoint or other outside link.
- **Where files live.** A private bucket `cpl-library` holds every piece's file; the team phrase or a reviewer sign-in
  reads and adds, nobody deletes from the page (a new version is a new object; `versions` keeps the history). A listed
  public piece keeps its Pages copy as today. Not git: the tracker is public and under the Nov 17 size ruling.
- **Download** on every record saves the file anywhere (a person's own SharePoint folders, a desktop, an email).
- **Build order:** (1) the bucket, its policies and the `library` home value (migration, governance map);
  (2) the drop saves the file and files the record with home `library`; (3) Download; (4) the intake drops its link
  fields; (5) move the existing records' files that a session can reach (the 29 Google Drive and team rows wait on a
  person's download and drop). **Open:** a size limit for video (other buckets cap at 25 to 50 MB); whether Storage's
  policies see the `x-team-pass` header (a reviewer sign-in works either way; a small function is the fallback).

## How a file reaches the SharePoint folder (Sam, Open Asks Sheet 49, 2026-10-08; SUPERSEDED by the section above, S789)

The folder is **CPLLibrary** on the MAP team's SharePoint site (`studentrcc.sharepoint.com`, site
*MilitaryArticulationPlatform*, Shared Documents/CCCCO/AI/CPLLibrary), drafts in a Drafts folder inside it;
`LIBRARY_FOLDER` in `library.js` carries the link. Sam made it, the whole team can open it, and guests from
outside RCCD are allowed (cards 1 and 2).

- **By hand, now (card 3):** a cloud session sends Sam the file, he drops it in, and the link is filed with
  **File it**. The brief's paste says so.
- **Through his OneDrive sync, now:** a Cowork session on Sam's computer saves into the synced folder.
- **Automatic, later:** *"For now by hand and sync but later automatically so we avoid creating different artifact
  storage solutions."* The later upload goes to this same folder: a Microsoft app RCCD IT approves for the one
  site, three saved values, `graph.microsoft.com` added to the environment's allowed domains (refused today,
  CONNECT 403, measured 2026-10-08), and a filer for Microsoft Graph. The Drive filer (`scripts/library_file.py`,
  [`library_filer`](../library_filer.md)) is parked; its Google sign-in was never completed. Its privacy page
  (`privacy.html`, the link on Google's consent screen) stays while that screen links it; S351's UI pass put it on
  First Light's type and dark palette (`npm run a11y -- privacy privacy-dark`, clean).
- **Reading the folder** and **the tab's home label** moved verbatim to the lessons, *Moved from the lane (S643)*.

**What stays in a repo** moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S643)*.

**A shareable Claude artifact gets a Library record, routinely (Sam, 2026-10-20)**: CLAUDE.md carries the rule; the first record and its receipt moved verbatim to `docs/library_lessons.md` (*Moved from the lane, S557*).

Sheet 121's rulings (the Knowledge Base fold, the Coordinator Guide files, the ELL IET notice) and Sheet 124's (the hero
photos, the IT and AI deck unlisted) are carried out; their text moved verbatim to `docs/library_lessons.md`
(*Moved from the lane, S469*). Still open from them: the Baking and Nursing photos.

## Regenerate, and the documents a piece is built from (Sam, 2026-10-26; built S490)

Built S490 (`refresh_note`, `sources`, `regen`, the one box, the college page's notes layer); the Microsoft 365 connector waits on RCCD; the Coordinator Guide, ELL IET and DSP records. The full record moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S553)*.

## Sierra beside the library and reading it (Sam, 2026-10-24; built S469)

Live; its record moved verbatim to `docs/library_lessons.md` (*Moved from the lane, S557*).

## Public pieces live on GitHub Pages (Sam, 2026-10-25; built S469 and S470)

Every listed piece opens at a cpl-initiative.github.io address; a public piece made as a Claude artifact gets a copy at
`library/<slug>/` from `python3 scripts/library_page.py SLUG SOURCE.html`, and after an edit to the claude.ai original
the copy is rerun and committed. The full record moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md),
*Moved from the lane (S483)*.

## Next

- **Library records for the S745 sketches (CPLBrain CLAUDE.md: an artifact made to share gets a record).** PPM
  https://claude.ai/artifact/4rRKYwJaeTwXmfiYQ6DW7v and ASSIST https://claude.ai/artifact/Vi6yN9NUH2cckKJYqt7KxQ, home
  `web`, sources in `CPLBrain/04-projects/cpl-initiative/connections/`, through a committed receipt; private until Sam
  shares them. **NEXT:** write the records, with Trained by (https://claude.ai/artifact/VbgjS2qtA86E8CUDHJvQxe); CVC joins when built.
- **DECIDED (S669, 2026-11-16): the Credential Catalog (`library/adopt/`), #3405 built.** #3406: the Statewide and
  CPL-AI figures are header boxes that still filter; the introduction starts closed, review cards are short until
  opened, field groups fold (`cpl_catalog_folds`, layout only); Clear all filters sits by the chips. #3407: 16
  not-yet-evaluated credentials carry a CPL-AI course match chip by folded title and issuer (Certiport's Swift row held
  out; never from CIP alone). **NEXT:** COBIx's next step, scoring the 185 unreviewed credentials with issuer skill
  areas against harvested outcomes in `kb/_build_adopt_align.py` (a chip only for a clear standout at 0.20).
- **Publish now and one queue check (S642, S643, S648):** shipped and deployed; detail moved verbatim to
  [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S669)*.
- **Pictures in a piece (Sam, 2026-11-11, #3095):** `cpl_library_pictures`, placed by `pictures.mjs`, checked on the card, written to `library/<slug>/img/`; tests `library_pictures`. The record: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.
- **Owed to COBIx on the next Library change:** the `style=` entity pattern in either quote or unquoted
  (`apply_edits.mjs` RISKS, `library_publish.py` _RISKS); `tests/pages_size_guard.test.js` walking `kb/` minus
  `kb/receipts`; Leave it out on a published picture opens a request that replaces the public copy (the file stays
  served until the piece's next publish); a replace-at-once draft with pictures shows the box and a publish step (the
  run skips it every pass); the box's line counts the pictures kept (`fresh.length`), not found.
- **The Veteran map and the Fact Sheet's public header** (minor NEXT: the vault's `header.html` lacks `aria-current`): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S745 checkpoint)*.
- Five shipped records (Revise from the card, S577; the Catalog in the Share menu, #2826; ELL IET Version 5 public; Version 5 in the library look and the dated public cards; the card's quick
  revise, #2824) moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (SkyLoop)*.
- **Four open rows, each waiting on a person (S650; DECIDED `d-library-four-wait-on-people-s650`).** Ally Barker's
  "How to confirm and qualify for CPL funding": Draft 2 (`b18c5759`, S647, #3216) is stored on `...mwdvs6l1`, her card,
  and waits on her *Publish it*; `...mwdv9pl5` is its superseded duplicate, and retiring it is her press. Receipt
  `kb/receipts/cpl_library_s647_how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1.sql` (its `_rollback.sql` restores
  from `cpl_library_history`). "Adding CPL Coordinator & Noncredit Lead to MAP" (`...mwauxci5`) has ready draft
  `7a26c199` (2026-11-12 18:04Z), which answers her note (the MAP login link, the two role names bold, *Open Ambassador
  Module*, pictures 25% smaller); pictures 4, 5 and 14 show names or emails and need covering before it publishes. IACA's
  `regen` (`iaca-mvpmcjyl`, Crystal Nasio) waits on her file, a SharePoint deck a session cannot read. ELL IET reads
  33,971 of Sierra's 34,000 characters. The paragraph as it stood: lessons, *Moved from the lane (S650 checkpoint)*.
- **Once RCCD's admin approves it, Sam connects the Microsoft 365 connector** (held, Sam, 2026-10-26); the next session after that reads the CPLLibrary folder, confirms the 16
  copies he made on 2026-10-08, and moves the three Drive-linked records and the six repo pieces to their SharePoint links
  (a guarded update per record). The Summit film's v3 cuts (S482) go into the SharePoint Drafts folder, Sam's by hand.
- **PR 2, the move (call 5):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/library.md (S787 checkpoint)*.
- The noncredit visual's bullet (published 2026-11-06) moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S605)*.
- Three standing notes (the open-asks series record, a film re-render's record, Sam's sheet 47 to 49 calls) moved verbatim to
  [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (SkyLoop)*.

## Remediation, one place to add, one card per project (Sam, 2026-10-28; mockup S508)

Sam's ask (2026-10-28) and his comments on mockup Version 10 are in [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S510)*; his words in short: *"make it easy for a user to drag and drop their decks (or other docs) into the library and run a remediation process."*

The mockup as Sam left it (Version 20) is described verbatim in [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S509)*.

✅ **① One card per project and ② the one panel are built (S509, #2538).** Their records moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S650 checkpoint)*.

✅ **③ Remediation in the browser (S509) and ④ ⑤ the contrast checks (S510, S511) are built.** Their summaries moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S653b, T9)*.

✅ **⑥ to ⑰ are built** (S512 to S576): `docs/library_lessons.md`, *Moved from the lane (S667 checkpoint)*.

✅ **⑪ Revise and remediate from the one box** (Sam, 2026-10-29; S520's side session): the paragraph as it stood, [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

**The Chancellor's address** is on Pages with its film: lessons S531.

**FILED (S661): the College Collections Plan** at `library/college-collections-plan/`, record `college-collections-plan` (draft, seen by the team, not publicly listed): the paragraph as it stood, [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.
