---
title: "Library / where decks, films and documents live — lane state"
created: 2026-10-05
updated: 2026-12-14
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

**S806 SkyKnot (2026-12-13 to 14, Sam driving).** **Merged:** #4740 (the Details cleanup; Retire renamed Delete, which unlists through `cpl_library_set_public()` before `retired_at`), #4741 (the publish run removes `library/<folder>/` for a piece deleted since 2026-12-14 that no live record shares; receipts `kb/receipts/library_publish/removed/`), #4742 (*Start a New Document* as a filled button). S805's block as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S806 checkpoint)*.
**Open:** #4745 (COBIx's three follow-ups on #4741: a `remove_phase()` read error lands in `skipped`; the live read takes only records with a Library url; Delete's confirmation says restoring a public piece does not bring its page back; COBIx No blockers on `abcb6123`, Ready posted, held only by red `main`). #4747 (high-risk, `chatbox/supabase/functions/**`; COBIx No blockers on `042a15de`): the draft writer takes request flags `quiz` and `as_written` (kept in the existing jsonb: the draft request and the record's `regen`; the card's flag wins); `quiz` appends a *Take a Quiz* section (fieldset, legend, radios, details; no script); `as_written` adds the keep-the-words rule to the plan, part, answer and edit prompts, and a brief saying "stay as written" or "verbatim" turns it on; the contents list's h3 entries no longer carry the hero subtitle's class (`cpl-contents-sub`); double-escaped entities fixed (`decodeText` in `sierra_text.mjs`, `esc` in `new_page.mjs` decodes first); a draft carries no Ask Sierra chip and `library_publish.py --write` adds exactly one through `library_page.with_sierra()`. Tests: `tests/library_draft_quiz_and_frame.test.js` (32), `library_publish_test.py` (71).
**DECIDED (Sam, 2026-12-13, in session, on the Team Library mock; rows `r-library-details-form-labels-tags-sam-2026-12-13`, `r-library-choose-organization-sam-2026-12-13`, `r-library-a11y-line-on-all-materials-sam-2026-12-13`, `r-library-human-a11y-review-sam-2026-12-13`):** mocks https://claude.ai/artifact/Cw2souqF3JmRFuaGxE3CL8 (proposed) and https://claude.ai/artifact/1z2TUYyn1fQYP3r9Lh2uNT (before and after), on #4744; mock source `CPLBrain/decision-sheets/20261213_team_library_mock.html`.
- *Top and list:* the original hero stays; *Choose your Organization* at the top (CPL default, the five orgs of `cobi_orgs.js`); status chips with counts; three sortable columns Piece, Status, Next step (Status sorts in workflow order); a Guide button beside Find opens *How the Team Library works* in the sidebar and replaces the *Rules for the Library* fold. One type style: 14px sans, only the Team Library title serif.
- *An open piece:* a resizable sidebar (inner-edge grip, frozen top row, min 320px, leaves 360px of the view; no Back to top); the four-step tracker Requested, Drafting, Review, Public; the draft opens in a bottom section under the list in the list column (the list shrinks, the sidebar stays full height), never a bar; under it Publish to Internal Library (filled), Ask for changes, Publish to Public Library. Ask for changes opens a box under the draft with one-click common fixes and quiz chips.
- *Details form, no group headings:* Seen by; Made specifically for (takes new entries, e.g. Building Trades Meeting); Part of a set of documents (optional, a placeholder hint); the tag box *Add a tag that helps Sierra and the team find it* (comma or Enter adds a chip, alphabetical, an existing spelling wins, used tags clickable, 6px corners); Made by. The KB choice is gone. The record: Where it lives, Based on (was Works from), Accessibility, Added and edited with times; the fold is *More Details*. Before drafting: *Include a quiz* and *Keep the document's words as written*.
- *Team-only lock:* "Can it go in the Public Library?" is required at Start; No hides both publish buttons and the server refuses; a reset to Yes asks to confirm; the record keeps who and when; existing pieces read Yes (a migration, its own PR).
- *Accessibility:* certified means the automated pass plus a review by someone other than the maker (a five-point checklist); the Public gate stays the automated pass. Labels: "Passed an automated check against WCAG 2.1 AA and Section 508 (axe-core, <date>). A person has not yet reviewed it." and "Certified to WCAG 2.1 AA and Section 508. Passed an automated check (axe-core) and reviewed by <name>, <date>." The line goes on all materials.
**Copy link** (Sam's report): it worked; the `about:srcdoc` address came from contents anchors inside the sandboxed draft frame, fixed by the open-piece PR's click intercept.
**NEXT, in order, each with before and after captures from `scripts/cobi_snapshot.js` (never committed) posted on #4744:** (1) after #4745 merges, the open-piece PR in `library.js`: the sidebar, tracker, Details form, record, bottom section, Ask for changes with chips; send `quiz` and `as_written` on plan, part, assemble and revise and `parts` on the quiz part; intercept `#id` clicks inside the srcdoc frame; hide older drafts' Sierra chip in COBI. (2) The team-only lock: migration, the publish run and Publish now refuse. (3) Accessibility: the human review, the two labels, and the line on all materials, the four Pages folders without it first (`adopt`, `chancellor-summit-address`, `cpl-opportunity`, `ell-healthcare-pathways-cpl-starting-points`), then decks and documents. (4) The list and top: chips, the sortable list, the action row, Choose your Organization, the Guide. **Also, a small PR (COBIx's non-blocking finding on #4747):** `decodeEntities` (`new_page.mjs`) and `decodeText` (`sierra_text.mjs`) throw RangeError on a numeric reference past U+10FFFF (`&#99999999;`), an uncaught 500; guard `n <= 0x10FFFF`, else "".
**DECIDED (Sam, S795): the hero with mini stories is the rule for every view with a hero;** all 37 photos checked (S798, #4664), and a new story photo gets the same face check before it ships in a hero. The paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S801 checkpoint)*.

**S807 SkyPlover (2026-12-14):** #4745 merged (one test-file conflict with #4747: both blocks kept, pushed once). COBIx's
follow-ups closed: #4756 and #4757 guard every numeric character reference past U+10FFFF (`new_page.mjs`,
`sierra_text.mjs`, `apply_edits.mjs`, cpl-chat's `libraryPageFull`/`libraryParts`, `library.js`), so one bad reference no
longer 500s a draft or a Sierra turn; cpl-chat's copy goes live at its next deploy. **NEXT** unchanged: the open-piece
PR in `library.js` (S806's list).

**Sam's four asks on the New Exhibit Module guide (2026-12-12) are built and merged** (#4649, #4650, #4651, #4655, #4656, #4658; the hero-photo check is done, S798, #4664): the paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S800 checkpoint)*. **NEXT (after the S806 build queue):** topic chips (a new shared table and its governance entry first). **#4477 step (2):** the drop saves to the bucket. **Open from S786 to S789:** Sam's magic-link browser check (#4441); the Cerritos record's public summary and Publish (#4440); the ELL record's `public_topics`; Kristen's Student Portal Guide 2027 as a Library web page (#4477).

**My CPL Stories** has its own lane since S801: [`my-cpl-stories`](my-cpl-stories.md) (the S800 mock paragraph moved there; its NEXT now lives in that lane's Next).

**PITFALL (S735): a session cannot write `public_summary` or any other public field;** only `cpl_library_set_public()` with the team phrase or a reviewer sign-in does: verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S800 checkpoint)*.

**Adult Ed CPL Starting Points (#3970, S753) passed its check; the listing waits on Sam's press** (public summary and title on the card): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/library.md (S786 checkpoint)*.

**LIVE: the publishing model and the check run (#3560 parts 1 and 2; #3572, #3577, #3581):** a listing needs a passing check at the page's current version key and url; the paragraph as it stood, with its DECIDED lines and guards: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S744 checkpoint)*.

✅ **The tab is built** (`library.js`, under *Sierra & Team Tools*, 2026-10-05): it reads `cpl_library` live behind the team phrase; Add, File it, Edit and Retire write to the table, nothing deletes, and a trigger files every prior row in `cpl_library_history`. Schema `kb/supabase_cpl_library.sql`; test `tests/library.test.js`. The paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

✅ **Finished pointer lines** (four finished lines; the page in Malone's look; who a piece is made for; new pieces and the drafter's data; #3909; Version 22; the Microsoft 365, PR 2, noncredit visual and three standing notes bullets; remediation ① to ⑰ and ⑪; and, under *Status* and *Remediation*, the S796, check-run, one-status-line, #3600, Oct 28 ask, Version 20 and Chancellor's address pointers): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S806 checkpoint)*.

✅ **The public library is built** (2026-10-20): one record and a switch, never a copy; `cpl_library_set_public()` lists, `cpl_library_public()` (anon) serves `library/` and the Admin tab's panel. Schema `kb/supabase_cpl_library_public.sql`; test `tests/public_library.test.js`; `npm run a11y -- public-library public-library-dark` (a bare `library` is not a target). The paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

**Adult Ed CPL Starting Points' *Send a student* names the card's exhibit (S766)**; MAP's side is two hunt rows for Pedro (`hunt-library-map-landing-*`): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S789 checkpoint)*.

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
- **Four built Next bullets (no stand-alone Remediate in Start, #4680; the long-document split, #4688; long pieces draft whole, #4523, #4543; pictures in a piece, #3095):** verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S805 checkpoint)*.
- **Sam's fifteen Team Library fixes (S801; #4686, #4687 merged in S802, migration applied and live-verified):** the bullet as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S802 checkpoint)*.
- **Library records for the S745 sketches (CPLBrain CLAUDE.md: an artifact made to share gets a record).** PPM
  https://claude.ai/artifact/4rRKYwJaeTwXmfiYQ6DW7v and ASSIST https://claude.ai/artifact/Vi6yN9NUH2cckKJYqt7KxQ, home
  `web`, sources in `CPLBrain/04-projects/cpl-initiative/connections/`, through a committed receipt; private until Sam
  shares them. **NEXT:** write the records, with Trained by (https://claude.ai/artifact/VbgjS2qtA86E8CUDHJvQxe); CVC joins when built.
- **The Credential Catalog (`library/adopt/`, S669, #3405 to #3407) is built;** **NEXT:** COBIx's scoring of the 185 unreviewed credentials in `kb/_build_adopt_align.py`. The bullet verbatim: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S805 checkpoint)*.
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

## Remediation, one place to add, one card per project (Sam, 2026-10-28; mockup S508)

**FILED (S661): the College Collections Plan** at `library/college-collections-plan/`, record `college-collections-plan` (draft, seen by the team, not publicly listed): the paragraph as it stood, [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.
