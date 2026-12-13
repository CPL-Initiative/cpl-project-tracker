---
title: "Library / where decks, films and documents live — lane state"
created: 2026-10-05
updated: 2026-12-12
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

**S796 (2026-12-12).** **Merged:** #4619, the Team Library built from the mock (gold off the view tabs), and #4617 (the hero with mini stories). The S792 paragraph (#4546, #4553, #4523, #4543, #4531) as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S796 checkpoint)*. Hero photos 9 to 37 carry an estimated framing (`HERO_FRAME`); the four phone crops are fixed (#4658, below).
**DECIDED (Sam, S795, 2026-12-11, in session): the hero with mini stories is the rule for every view with a hero.** *"Looks so great with the mini stories in the hero. Let's make that the rule for all the views with the hero"*: the My CPL Story photo cycling with the story (name, caption, quote) set tight against it and the signature on the photo's lower edge, as in the Team Library mock (https://claude.ai/artifact/En9d8rhoLNRJ8Ar4Z8HLQV; source `CPLBrain/decision-sheets/20261211_library_redesign_piece2_full_width_mock.html`). Read as settling the signature on the photo, replacing #4501 ruling 3 (*"always on the wash, never on a photo"*); Sam may revise. Each hero view converts at its build; **DONE (S798, #4664):** all 37 photos checked at desktop width for a face under the signature; eight framed higher (Jorge, Garet, Corey, Marth, Eric, Connor, David, Doron; `dy` 70 to 90% in `HERO_FRAME` and the funding `FRAME` copy). A new story photo gets the same check before it ships in a hero. Long-piece revise drafting works (Sam, 2026-12-11: *"the long piece is working now"*).

**Sam's four asks on the New Exhibit Module guide (2026-12-12) are built and merged** (#4649, #4650, #4651, #4655, #4656, #4658; the hero-photo check is done, S798, #4664): the paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S800 checkpoint)*. **NEXT:** topic chips (a new shared table and its governance entry first). **#4477 step (2):** the drop saves to the bucket. **Open from S786 to S789:** Sam's magic-link browser check (#4441); the Cerritos record's public summary and Publish (#4440); the ELL record's `public_topics`; Kristen's Student Portal Guide 2027 as a Library web page (#4477).

**My CPL Stories manager mock (S800, 2026-12-12; https://claude.ai/artifact/KpVy7wMJdSxKuZJCKNN1J1, record `my-cpl-stories-manager-mock`, draft, seen by the team; source `CPLBrain/04-projects/cpl-initiative/my-cpl-stories/`).** Full and short story, a 1 to 5 feature rating, photo framing, the signature chip, names, permission and release fields, and a second board for the public permission page. **DECIDED (Sam, 2026-12-12, in session):** Sam owns it and Kristen uses it most (*"you can list me as owner"*); names follow the MAP website spelling first, then the deck; the feature rating is a number 1 to 5, team only (*"the stars should never be shown to the public"*); the public permission page is held over student PII and stays in the team library (*"that's a line i have to think about crossing"*). The S799 handoff's Sam "hold ruling" was wrong (Sam: *"i don't recall ruling on that"*). **NEXT:** Matthew H. links to a MAP card reading "Matthew M." and John R. to one reading "John N." (both Needs a look); the release wording needs the Chancellor's Office's review; any build of the manager or the permission page waits on Sam's PII decision; the Pasadena City College example page is unread (pasadena.edu is off the allowlist).

**The check run, the S735 pitfalls and the publish prefill (#3865):** the check-run paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S765 checkpoint)*.

**PITFALL (S735): a session cannot write `public_summary` or any other public field;** only `cpl_library_set_public()` with the team phrase or a reviewer sign-in does: verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S800 checkpoint)*.

**Adult Ed CPL Starting Points (#3970, S753) passed its check; the listing waits on Sam's press** (public summary and title on the card): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/library.md (S786 checkpoint)*.

**LIVE: Publish now shows one status line (#3562):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/library.md (S786 checkpoint)*.

**LIVE: the publishing model and the check run (#3560 parts 1 and 2; #3572, #3577, #3581):** a listing needs a passing check at the page's current version key and url; the paragraph as it stood, with its DECIDED lines and guards: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S744 checkpoint)*.

**#3600 and the #3560 NEXT (S690):** the two paragraphs as they stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S792 checkpoint 2)*.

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

**Adult Ed CPL Starting Points' *Send a student* names the card's exhibit (S766)**; MAP's side is two hunt rows for Pedro (`hunt-library-map-landing-*`): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S789 checkpoint)*.

**LIVE (#3909, S744): a Library button opens the landing page on its exhibit** (`?Exhibit=<MAP ID>`): moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S753 checkpoint)*.

**The Cable Splicer flyer waits on Sam's press** (the re-point is *Revise* on its card; open question: no record for "Foothill Sheet Metal"; Ashley's remaining flyers through Start): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S789 checkpoint)*.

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
- **Build order:** (1) the bucket, its policies and the `library` home value (migration, governance map; done, #4531);
  (2) the drop saves the file and files the record with home `library`; (3) Download; (4) the intake drops its link
  fields and keeps the one link kind left, a page the Library itself hosts (COBIx on #4504); (5) move the existing records' files that a session can reach (the 29 Google Drive and team rows wait on a
  person's download and drop). **Open:** a size limit for video (other buckets cap at 25 to 50 MB); whether Storage's
  policies see the `x-team-pass` header (a reviewer sign-in works either way; a small function is the fallback).

**How a file reached the SharePoint folder (Sheet 49, 2026-10-08) is superseded by the upload-only section above;** the section as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S789 checkpoint)*.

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

- **ELL Healthcare Pathways v3 draft (S796n, Dec 12):** Sam's two links, #4628; #4636 applied it (48957921204); the record read ready at 09:32Z. Approving it is Sam's.
- **One door, remediation built in (Sam, 2026-12-10, S790):** *"thinking that the remediation as a stan alone process
  should be eliminated and instead alway remediate everything put into the library and the choice is what type of
  artifact you want to produce."* S790 proposed it to COBIx on #4477 (comment 7594162904): Add to the Library, every
  file remediated at intake, the choice web page (default), remediated file, or both. **NEXT:** COBIx's answer, then
  COBIx's option-1 file route, the single Add view inside the #4501 redesign, one path on every card.
- **DECIDED (Sam, 2026-12-12, S801, in session): no stand-alone Remediate purpose in Start.** *"i wanted to eliminate
  the the stand alone remediate choice and have all materials remediated as a part of the procedure. if user wants to
  keep the current format and just remediate, they should be able to pick keep original file type."* A picked file is
  background for something new or filed as is; Kind: Keep the original file type runs the in-browser remediation. For
  typed as the Chancellor's Office or the system under College reads as Made for Chancellor's Office, and a college
  visual with a document to work from is its own piece, never the CPL Opportunity pair. Both titles fill from the
  file's name. `tests/library_start_one_door.test.js`.
- **DECIDED (S801, 2026-12-12): Sam's fifteen Team Library fixes after Start on "Module 3.1 - Leads and Coordinators"**
  (item 13, Sierra's read limit, is the conductor's). Every Open the draft, the In development list's and the title open
  the newest draft (`newestDraft()`: a draft on the record before the page); the section shows one Open the draft, a
  button with an edge, never a link in a sentence (Publish or Replace stays the one filled button). The draft opens in
  the section at `#library/piece/<id>/draft`, written to the address bar and copied by Copy link (Sam's 12-10
  "about:blank" ask, again). Open shrinks the List to a short window and scrolls to the section, a newer word than the
  Dec 11 mock's list that grew in full. The draft view stamps the accessibility line from the Library's own check;
  the stored draft carries none until `scripts/library_check.py` stamps the page (the drafter, `new_page.mjs` in
  `library-revise-draft`, strips the starter's line; giving drafts a Not yet certified line there is open). Keywords
  offer chips of every keyword other pieces use, and the box takes twelve keywords of 200 characters, split on commas.
  The KB fields explain themselves. Made by is its own field beside Made for (For names the audience); Start's box
  that read For was Seen by and now says so. Group is `project`, labeled Group, offered from the groups in use (a new
  name starts one: CPL Training Modules). Template asks what it is for (`template_use`). Seen by gains All Colleges
  (`all_colleges`), and `colleges` reads The colleges it is made for. Link to the file leaves Details for a piece
  Claude drafts on its card; File it and a hand-made record keep it, and Start's paste box waits for upload-only step
  (4). Template use and All Colleges show once the S801 migration
  (`kb/migrations/2026-12-12_s801_library_seen_all_colleges_template_use.sql`) applies. `tests/library_s801_fixes.test.js`.
- **Long pieces draft whole (Sam, 2026-12-10):** live (#4523, #4543); NEXT above. The bullet as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S792 checkpoint)*.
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
- **Pictures in a piece (Sam, 2026-11-11, #3095):** `cpl_library_pictures`, placed by `pictures.mjs`, checked on the card, written to `library/<slug>/img/`; tests `library_pictures`. The record: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.
- **Owed to COBIx on the next Library change:** the `style=` entity pattern in either quote or unquoted
  (`apply_edits.mjs` RISKS, `library_publish.py` _RISKS); `tests/pages_size_guard.test.js` walking `kb/` minus
  `kb/receipts`; Leave it out on a published picture opens a request that replaces the public copy (the file stays
  served until the piece's next publish); a replace-at-once draft with pictures shows the box and a publish step (the
  run skips it every pass); the box's line counts the pictures kept (`fresh.length`), not found.
- **The Veteran map and the Fact Sheet's public header** (minor NEXT: the vault's `header.html` lacks `aria-current`): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S745 checkpoint)*.
- Five shipped records (Revise from the card, S577; the Catalog in the Share menu, #2826; ELL IET Version 5 public; Version 5 in the library look and the dated public cards; the card's quick
  revise, #2824) moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (SkyLoop)*.
- **Four open rows, each waiting on a person (S650; DECIDED `d-library-four-wait-on-people-s650`):** Ally Barker's
  Draft 2 waits on her *Publish it*; the MAP roles guide's pictures 4, 5 and 14 need covering; IACA waits on Crystal
  Nasio's file. The paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S792 checkpoint)*.
- **The Microsoft 365 connector bullet** (superseded by upload only, S789): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S789 checkpoint)*.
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
