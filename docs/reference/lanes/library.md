---
title: "Library / where decks, films and documents live — lane state"
created: 2026-10-05
updated: 2026-12-15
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

**S807 (2026-12-14): the open piece (#4761), the team-only lock (#4762, #4763) and the accessibility line (#4764) are LIVE;** the block as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S810 checkpoint)*. It stands: `cpl_library.public_allowed` No is refused by the trigger `cpl_library_team_only_trg` for every writer (no listing, no `publish_target='public'`, no Library Pages url), and No blocks Internal too; tests `tests/library_open_piece.test.js`, `tests/library_team_only_lock_ui.test.js`, `tests/library_check_footer.test.js` E.
**S808 SkyAvocet (2026-12-14, Sam driving): a long piece's contents list.** Module 4.1 (Supporting CPL for Veterans) was refused (*"the page carried a link that is not https: or mailto:"*): the model wrote its own `#heading` contents list. **RULED (Sam, 2026-12-14):** every long piece's contents list is its main (h2) headings only, two columns, no numbers, regular weight, built by COBI from the headings; the model never writes one. Sam: *"every long piece would be good. I want to use this as a template once it looks good."* **LIVE (#4786, #4789; drafter deployed, cpl-chat-deploy run 49336327274, `library-revise-draft`):** `contents.mjs` lists the h2s as an unnumbered `ul.cpl-contents-list` (no style attribute); the starter CSS `nav.cpl-contents ul{columns:2 14em}` folds to one column on a phone; an `href="#<id>"` passes both gates (`new_page.mjs`, `library_publish.py`, rule ends `\Z`), a bare `#`, a scheme or an entity is still refused; checkDoc asks for every h2 linked and no list below two h2s. **NEXT:** Sam retries Module 4.1 and confirms; then record it as the long-piece template.
**S809 SkyCurlew (2026-12-14): the list sorts by Last edited (#4801, merged).** Sam: *"make it so I can sort for most recent (by date last edited) items in the list"*. `library.js` `listCols` gains *Last edited* (widths Piece 22, Status 8, Next step 13, Last edited 7); its first press sorts newest first through a new opt-in `firstDir: -1` in `commons_list.js` (other lists keep ascending). **FOUND (S809, already on main):** the open piece's versions table squeezes the *Open Version 2* link to about 9px at 1440px; fold it into NEXT (1)'s `npm run a11y` pass.
**Accessibility, still to build (Sam, 2026-12-13):** certified means the automated pass plus a review by someone other than the maker (a five-point checklist); the Public gate stays the automated pass. Labels: "Passed an automated check against WCAG 2.1 AA and Section 508 (axe-core, <date>). A person has not yet reviewed it." and "Certified to WCAG 2.1 AA and Section 508. Passed an automated check (axe-core) and reviewed by <name>, <date>."
**S810 SkyGodwit (2026-12-15, Sam driving): Start, the sidebar and Edit text, from Sam's demo with Kristen (Module 3.3 Counseling Faculty).**
- **#4810 merged:** an Add word beside the tag box (Sam: *"need an add button"*).
- **#4809 (merged 00:42Z Dec 15, head `dbe834f6`, COBIx No blockers; high-risk for its migration):** a dropped file has no *File it as is*; Start's box folds after Start; opening Start closes the previous sidebar; Made for gains *All colleges* (`for_kind` `'colleges'`) and *A specific college*. Migration `kb/migrations/2026-12-15_s810_library_for_kind_colleges.sql` through `.apply`, applied by supabase-migrate after the merge. **NEXT:** a live read that `cpl_library_for_ck` accepts `'colleges'`, on the receipt.
- **RULED (Sam, 2026-12-15): every drafting choice lives in the new piece's sidebar.** Sam: *"as i'm working with it, it might make sense to put all the choices needed to draft a new doc into the side bar. Many of the choices are repeated but don't carry over from the main entry box to the sidebar"*. Approved mock https://claude.ai/artifact/Mq8wTVta5v6FZtLzq4rHy2. **Start drafts nothing:** it asks the file, title, name and instructions (a dropped file keeps Kind; a fold for the college CPL Opportunity pair, with the public question for the pair only), files the record and opens the sidebar. This supersedes Sam's 2026-11-18 *"draft once you click start"*, by his approval of the mock that says so. The sidebar: words as written, Quiz (keep the document's own, a new one, none), Based on (templates first), the public question (required), Made for, Seen by, Kind, Group, More about it, Instructions; *Make the draft* PATCHes the record, then drafts, sending `quiz_keep` and `based_on`. A published piece shows *Edit this page* (filled), a revision *Revise the draft*. **BUILT on `claude/library-sidebar-s810` (`8d9e0d4a`, pushed, no PR: it holds #4809's commits); every Library test passes. NEXT:** #4809 has merged: merge `main` into it once and open its PR (`library.js` is low-risk: it merges on a green `test`).
- **#4811 (`claude/library-quiz-keep-based-on-s810`, high-risk Edge Function, COBIx No blockers on `e98f6cee`; the workflow merges it):** `library-revise-draft` takes `quiz_keep` (the document's own quiz kept, made clickable) and `based_on` (follow a chosen piece's sections and look). **NEXT, a small new PR, never a push to #4811 (COBIx note 2):** `new_page.mjs` `quizKeepFlags`: `docHasQuiz` for a new piece also scans `brief.say` and `refresh_note`, so a brief line like *"Quiz: keep it"* sets `keep_quiz` with no quiz in any document; the kept-quiz part then has 0 fieldsets and `quizProblems(…, true)` loops a 502 *Try again*. Fix: scan only the documents and fall back to quiz off; fold the second `./page_url.mjs` import (`index.ts:44`) into line 43. Then deploy the function (`cpl-chat-deploy.yml`).
- **APPROVED, NOT STARTED (Sam, 2026-12-15): Edit text.** Sam: *"how hard would it be to allow user to edit right in the draft?"*, then *"yes, build it as mocked and add Edit text"*. Corrections typed straight into a draft in the sandboxed frame (no `allow-same-origin`): a script injected into the srcdoc turns on `contenteditable` for headings, paragraphs, list items and quiz wording and posts the edited HTML out by `postMessage`; the Library sanitizes it (the page's own scripts kept, nothing new), saves a new draft version (Restore undoes), and re-runs the accessibility check; the public copy stays until Replace. Restructuring stays with *Revise the draft*. COBIx reviews it (frame security).
**NEXT, S810 first:** #4809's live read; the sidebar PR; #4811's follow-up PR; then Edit text. **Then, in order, each with before and after captures from `scripts/cobi_snapshot.js` (never committed) on #4744:** (1) `npm run a11y` on the COBI Library view (#4766 merged without it). (2) The human accessibility review: the five-point checklist, who and when recorded on the record, the Certified label; then the line on decks and documents. (3) The queue below: topic chips, #4477 step (2), the S786 to S789 open items.
**DECIDED (Sam, S795): the hero with mini stories is the rule for every view with a hero;** all 37 photos checked (S798, #4664), and a new story photo gets the same face check before it ships in a hero. The paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S801 checkpoint)*.

**Open, the queue's item (3):** topic chips (a new shared table and its governance entry first); #4477 step (2), the drop saves to the bucket; from S786 to S789, Sam's magic-link browser check (#4441), the Cerritos record's public summary and Publish (#4440), the ELL record's `public_topics`, Kristen's Student Portal Guide 2027 as a Library web page (#4477). Sam's four asks of 2026-12-12 (built): [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S810 checkpoint)*.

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
