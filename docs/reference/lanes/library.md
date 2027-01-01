---
title: "Library / where decks, films and documents live — lane state"
created: 2026-10-05
updated: 2026-12-31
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

**The tab follows Sam's approved mock of 2026-12-02** ([spec](../library_mock/library-mock-spec.md), the source of
truth for wording and behavior; path `docs/reference/library_mock/library-mock-spec.md`). PR A built every approved
change except the replace step: the gold view tabs, one 13px size, Find a document, the six-column List with None and
the Public tag, the bottom bar with Copy link, the Publish step on `cpl_library_set_public()`, and Ask a session to
redraft. Replace with a new version opens a panel that says the step ships in PR B, which holds the database work.

**S807 (2026-12-14): the open piece (#4761), the team-only lock (#4762, #4763) and the accessibility line (#4764) are LIVE;** the block as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S810 checkpoint)*. It stands: `cpl_library.public_allowed` No is refused by the trigger `cpl_library_team_only_trg` for every writer (no listing, no `publish_target='public'`, no Library Pages url), and No blocks Internal too; tests `tests/library_open_piece.test.js`, `tests/library_team_only_lock_ui.test.js`, `tests/library_check_footer.test.js` E.
**S808 (#4786, #4789): a long piece's contents list is its h2 headings, built by COBI** (RULED, Sam, 2026-12-14); the paragraph as it stood: [`library_lessons`](../../library_lessons.md), *S813*. **S841n (2026-12-19): Module 4.1 is published** (Version 1, not on the public list; run 50500280690, its check passed with 0 findings). Sam approved it on Dec 14 and every publish run to Dec 19 refused it for "the tag `<nav>`": the publisher's allowlist ran on the page with COBI's own contents list in it. #5126 takes that one fixed form out first (`strip_contents`, `tests/library_publish_test.py`). Read `library-publish.yml`'s `skipped` list each night: an approved draft it refuses says so only there. **NEXT:** Sam looks at the published Module 4.1 and confirms; then record it as the long-piece template; a heading whose id starts with a digit (`hunt-library-contents-id-starting-with-digit-refused-s841n`).
**Accessibility, still to build (Sam, 2026-12-13):** certified means the automated pass plus a review by someone other than the maker (a five-point checklist); the Public gate stays the automated pass. Labels: "Passed an automated check against WCAG 2.1 AA and Section 508 (axe-core, <date>). A person has not yet reviewed it." and "Certified to WCAG 2.1 AA and Section 508. Passed an automated check (axe-core) and reviewed by <name>, <date>."
**S810 to S813 (Start, the drafting sidebar, the kept quiz, Edit text; the sidebar says each thing once; sort, focus and Close):** verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S856 checkpoint)*. Standing: **RULED (Sam, 2026-12-15)** every drafting choice lives in the new piece's sidebar and Start drafts nothing (approved mock https://claude.ai/artifact/Mq8wTVta5v6FZtLzq4rHy2); `r-library-sidebar-status-and-revise-sam-2026-12-15`, `r-library-sort-focus-close-sidebar-mock-sam-2026-12-15`.
**S811:** `npm run a11y` passes on `cobi:library` and the four library-cards and library-list views (light and dark); the *Open Version 2* link at about 9px did not reproduce. **NEXT, in order, each with before and after captures from `scripts/cobi_snapshot.js` (never committed) on #4744:** (1) The human accessibility review: the five-point checklist, who and when recorded on the record, the Certified label; then the line on decks and documents. (2) The queue below: topic chips, #4477 step (2), the S786 to S789 open items.
**DECIDED (Sam, S795): the hero with mini stories is the rule for every view with a hero;** all 37 photos checked (S798, #4664), and a new story photo gets the same face check before it ships in a hero. The paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S801 checkpoint)*.

**Open, the queue's item (2):** topic chips (a new shared table and its governance entry first); #4477 step (2), the drop saves to the bucket; from S786 to S789, Sam's magic-link browser check (#4441), the Cerritos record's public summary and Publish (#4440), the ELL record's `public_topics`, Kristen's Student Portal Guide 2027 as a Library web page (#4477). Sam's four asks of 2026-12-12 (built): [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S810 checkpoint)*.

**My CPL Stories** has its own lane since S801: [`my-cpl-stories`](my-cpl-stories.md) (the S800 mock paragraph moved there; its NEXT now lives in that lane's Next).

**PITFALL (S735): a session cannot write `public_summary` or any other public field;** only `cpl_library_set_public()` with the team phrase or a reviewer sign-in does: verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S800 checkpoint)*.

**Two public pieces follow MAP by themselves (S881, December 30).** The **Credential Catalog** is rebuilt in the daily build (`kb/_build_adopt_page.py`): 2,577 settled credentials on December 30, 364 being reviewed and 7,308 not yet evaluated. The **Adult Ed page** (`library/adult-ed-cpl-starting-points/`) takes its colleges and its exhibits each night (#5888, #5891). Its state, and the edits its vault copy still lacks, are the [NC / Learning Partners lane](nc-learning-partners.md)'s. Its paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S881, first checkpoint)*.

**LIVE: the publishing model and the check run (#3560 parts 1 and 2; #3572, #3577, #3581):** a listing needs a passing check at the page's current version key and url; the paragraph as it stood, with its DECIDED lines and guards: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S744 checkpoint)*.

✅ **The tab is built** (`library.js`, under *Sierra & Team Tools*, 2026-10-05): it reads `cpl_library` live behind the team phrase; Add, File it, Edit and Retire write to the table, nothing deletes, and a trigger files every prior row in `cpl_library_history`. Schema `kb/supabase_cpl_library.sql`; test `tests/library.test.js`. The paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

✅ **Finished lines, moved verbatim** (Module 3.1's cleared request; the older pointer lines; the SharePoint section; four built Next bullets; Sam's fifteen Team Library fixes; five shipped records; the College Collections Plan; the public Library's hero; the Catalog's three bullets, now its own section): [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S881, fifth checkpoint)*.

✅ **The public library is built** (2026-10-20): one record and a switch, never a copy; `cpl_library_set_public()` lists, `cpl_library_public()` (anon) serves `library/` and the Admin tab's panel. Schema `kb/supabase_cpl_library_public.sql`; test `tests/public_library.test.js`; `npm run a11y -- public-library public-library-dark` (a bare `library` is not a target). The paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

**LIVE (S880, #5609): the public Library, its sixteen pieces, the Credential Catalog, CPL Opportunity Analysis, My CPL Story and the Innovation Showcase carry the College Collections header.** `library/piece_header.js` dresses a piece's own header, so a new piece gets it with no line of its own; a piece whose markup already carries `cpl-band` is left alone. The run of 20:01Z found nothing new; two pieces still fail on older faults: two buttons one pixel wide on My CPL Story, and parts both drop on a small screen. The list of pages: [`cpl_pathways_lessons`](../../cpl_pathways_lessons.md), *Moved from the My College lane*.

**The Cable Splicer flyer waits on Sam's press** (the re-point is *Revise* on its card; open question: no record for "Foothill Sheet Metal"; Ashley's remaining flyers through Start): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S789 checkpoint)*.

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

## The Credential Catalog (`library/adopt/`)

Sam's five changes of December 31 (`r-credential-catalog-five-changes-sam-2026-12-31`) come after CPL Pathways' own, and the Adult Ed and
noncredit page follows, *"integrated and in harmony"*.

- **Open figures, one row of filters, no explainer text** (#5969). The five figures stand on the blue without boxes, and each is a filter
  (`tileInUse()` in `adopt.js`; a second press lets go of it). The search box shares one row and one top edge with the five filters, and a
  chip has their corners.
- **Sierra, as on CPL Pathways** (#5971): a question on the *Ask Sierra* line, or a follow-up in her panel, also filters the list, and a
  credential's own panel has *Ask Sierra*. Her service is unchanged.
- **Worth a faculty review** (#5980): 28 credentials as cards or a list, in a section the reader resizes (`review.js`). A review sets the
  issuer's own skills beside a common course's outcomes, each with a 0 to 100 bar: how much of the outcome the certification covers.
  Nothing is checked for the reader; *Check 70 and up* is one press. What is checked fills MAP's exhibit form, field by field, with
  *Copy*. Its address holds the marks, travels in the request's note and opens again from the Exhibits tab's *Requests*; nothing new is
  stored, and storing a finished review would go through Governance first. Certified Welder's best match is 44, WELD M1014
  (`r-certified-welder-review-look-sam-2026-12-31`). 21 of the 28 are compared (#5983). Seven wait: ASE MLR, ASE AST, CPC, Stukent and
  CRCST for the issuer's own list of skills, SACA C-101 and C-103 for more than one line each. The nightly job rebuilds
  `library/adopt/review_matches.json` (#6073). **NEXT:** Certified Welder gains *personal safety equipment* from the society's standard.
- ***Resource Links* and *CPL* in place of a vague *credit*** (#5997), on the Catalog, its evidence page and the Library's front page, and
  on every piece with the public header (#6042, from `library/piece_header.js`). *What is CPL?* and *Common terms* lead the list. A college
  *gives CPL*, a credential *earns* it: the one wording here, in the list's CSV and on the Adult Ed page (#6037).
- **LIVE: COBI's blue masthead, with no logo** (`r-public-pages-take-cobis-blue-masthead-sam-2026-12-31`), on the Catalog, its evidence
  page and the Library's front page (#6016), its pieces (#6035), the Fact Sheet on screen (#6047, looked at live; its saved PDF keeps the
  logo) and the Adult Ed page (#6037). **NEXT:** the funding page, once December 31 has passed.
- **A new exhibit in MAP** starts with its title, CPL type and learning mode. The three MAP reports we take each day carry those; none carries
  the status, agency, sector, SOC, CIP, description, hours, dates, notes or competencies. Sam has a draft note to Malone that asks for them.
- **A request carries its evidence** (`library/adopt/evidence/`; #5893, #5897, #5902): the [CPL Pathways lane](cpl-pathways.md)'s.
- **NEXT, standing:** COBIx's scoring of the 185 unreviewed credentials in `kb/_build_adopt_align.py`. 603 of the 7,308 not yet evaluated
  say what comes first, a graduate degree, and offer no request (#5718).
- **After an edit to `library/adopt/index.html`,** run `python3 scripts/library_a11y_line.py adopt`, or
  `tests/library_check_footer.test.js` fails. Its scripts, its data and the evidence page do not count.

## Next

- **ELL Healthcare Pathways v3 draft (S796n, Dec 12):** Sam's two links, #4628; #4636 applied it (48957921204); the record read ready at 09:32Z. Approving it is Sam's.
- **One door, remediation built in (Sam, 2026-12-10, S790):** *"thinking that the remediation as a stan alone process
  should be eliminated and instead alway remediate everything put into the library and the choice is what type of
  artifact you want to produce."* S790 proposed it to COBIx on #4477 (comment 7594162904): Add to the Library, every
  file remediated at intake, the choice web page (default), remediated file, or both. **NEXT:** COBIx's answer, then
  COBIx's option-1 file route, the single Add view inside the #4501 redesign, one path on every card.
- **Library records for the S745 sketches (CPLBrain CLAUDE.md: an artifact made to share gets a record).** PPM
  https://claude.ai/artifact/4rRKYwJaeTwXmfiYQ6DW7v and ASSIST https://claude.ai/artifact/Vi6yN9NUH2cckKJYqt7KxQ, home
  `web`, sources in `CPLBrain/04-projects/cpl-initiative/connections/`, through a committed receipt; private until Sam
  shares them. **NEXT:** write the records, with Trained by (https://claude.ai/artifact/VbgjS2qtA86E8CUDHJvQxe); CVC joins when built.
- **Owed to COBIx on the next Library change:** the `style=` entity pattern in either quote or unquoted
  (`apply_edits.mjs` RISKS, `library_publish.py` _RISKS); `tests/pages_size_guard.test.js` walking `kb/` minus
  `kb/receipts`; Leave it out on a published picture opens a request that replaces the public copy (the file stays
  served until the piece's next publish); a replace-at-once draft with pictures shows the box and a publish step (the
  run skips it every pass); the box's line counts the pictures kept (`fresh.length`), not found.
- **The Veteran map and the Fact Sheet's public header** (minor NEXT: the vault's `header.html` lacks `aria-current`): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S745 checkpoint)*.
- **Four open rows, each waiting on a person (S650; DECIDED `d-library-four-wait-on-people-s650`):** Ally Barker's
  Draft 2 waits on her *Publish it*; the MAP roles guide's pictures 4, 5 and 14 need covering; IACA waits on Crystal
  Nasio's file. The paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S792 checkpoint)*.

## Remediation, one place to add, one card per project (Sam, 2026-10-28; mockup S508)

**S815 SkyRedshank (2026-12-15): mock 2 is live (#4850, #4856), and the public pages take the story hero (#4855):** the paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S819)*. **NEXT, still open from it:** the shared-drive chooser (mock 2 note 16), which needs a drive connection; the Library's human accessibility review (Sam's).

**S818 SkyLapwing (2026-12-15): Revise and every redrafting choice in the sidebar (#4876), the draft at full length (#4878), both merged:** the paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S819 full checkpoint)*. It stands: **RULED** `r-library-whole-draft-fewer-scroll-bars-sam-2026-12-15`; **DECIDED:** no session write to a record a teammate is working in.

**S819 SkyYellowlegs (2026-12-15): SC's ask is built (#4879, #4880, #4882, #4883, #4886 merged; `d-library-export-and-edit-on-every-doc-built-s819`):** the paragraph as it stood, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/library.md (S819 checkpoint)*. **NEXT, in order:** (1) one live Revise on a never-published piece now that #4886 is merged. (2) The live looks: exports, *Make this the newest draft* on Module 3.3, Edit text on a published page, the Word export's pictures after #4882's deploy. (3) S811's NEXT list. Open: a ready draft of a published page has no word that drops it.
