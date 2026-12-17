---
title: The Library and its filer — lessons
date: 2026-10-06
tags: [lessons, library, drive, filer, oauth]
artifacts:
  - scripts/library_file.py
  - docs/reference/library_filer.md
  - privacy.html
  - kb/receipts/library_filed/
related:
  - "[[docs/reference/lanes/library]]"
  - "[[docs/reference/library_filer]]"
---

# The Library and its filer — lessons

## Moved to the archive (S806 checkpoint)

The sections *S531 SkyOlallieberry*, *Archived* and *Moved from the lane (S512)* to *(S517)* moved verbatim to [`library_lessons_archive_3`](library_lessons_archive_3.md), *Moved from library_lessons.md (S806 checkpoint)*.

## Moved to the archive (S812 checkpoint 2)

The sections *Moved from the lane (S577): remediation items ⑥ to ⑰*, *2026-11-05 SkyBarnard (S577): revise a visual from its card*, *2026-11-05 SkyCartwheel (Library side session): revise on the card, and the List*, *Moved from the lane (SkyCartwheel, 2026-11-05)*, *2026-11-05 SkyRoundoff (ELL IET Version 4; the List's band order)* and *2026-11-05 SkyFlipFlop: Version 5, the Initiative at a glance* moved verbatim to [`library_lessons_archive_3`](library_lessons_archive_3.md), *Moved from library_lessons.md (S812 checkpoint 2)*.

## Moved from the lane (S518)

## The Coordinator Guide is In development (Sam, 2026-10-25; Draft 1 by S480)

Draft 1 (https://claude.ai/artifact/7HPvgHpX8jnfpCLd7e4Tv1, private) is record `cpl-coordinator-getting-started-guide`, In development at step 2; each revision comes from **Changes to make**, and listing it publicly is Sam's. The full record moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S509)*.

## The ELL IET and DSP pages, Version 2 (built S482 and S483)

Both are the public copies (Sheet 129). The record moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S513)*.

## A form's limit must be the column's, and its answer must land where the reader is (S520's side session, 2026-10-29)

Sam: *"I want to revise the ELL visual in the library and added instructions but the regenerate doesn't seem top work."*
The record showed no write after S509's project receipt. Regenerate's textarea took 4,000 characters (`maxlength`), while
`cpl_library_text_ck` caps `refresh_note` at 600, so a long note was refused with a 400. The refusal went to `say()`, which
paints under the panel at the top of the tab, while the form sat on a card far below it. The request failed, and the person
saw nothing. Two rules came out of it. A field's limit is the column's, or the overflow goes somewhere that holds it:
instructions past 600 characters now go whole into `sources`, with a pointer in the note. And a form's answer lands beside
the form: the request is now made in the one box, where the message prints beside Start. Built as Revise and remediate
from the one box; the lane's ⑪ has the record.

## Moved from the lane (S520's side session)

✅ **⑪ Revise and remediate from the one box (Sam, 2026-10-29; mockup Version 21; built by S520's side session).** Sam's ELL
revision never reached its record: Regenerate's box took 4,000 characters, `refresh_note` takes 600
(`cpl_library_text_ck`), and the refusal printed above the panel, far from the card. Sam: *"Seems like we need to
integrate/consolidate the edit and regenerate function for existing items into the new function"*, *"I really like how
simple the new function is, so if we can keep the simplicity, all the better"*, *"could be as simple as choosing an existing
item in the drop box"*, and on Version 21 *"Maybe make Revise 'Revise and Remediate'"*. The panel is now *Create, Revise or
Remediate a Document*. It finds a piece already here four ways: picked by a label that names its kind (*ELL IET CPL Starting
Points (Visual, Version 2)*, his ask on seeing two ELL titles), its own link pasted, a page or picture named for it dropped,
or **Revise and remediate** or **Edit** pressed on its card. It then asks what to do with it: Revise and remediate this
piece, Change its details (the edit form, now only here), File a new version of it, or Use it as background for something
new. A dropped Word file's words are read in the browser. Instructions past 600 characters are kept whole as a document to
work from, with a pointer in the note. The request's paste asks the session to remediate the draft before handing it over
(a page through `npm run a11y`, a deck, document, workbook or PDF through `library_remediate.js`). The Regenerate form, its
publish question and its separate document fields are gone. Mockup: https://claude.ai/artifact/DNzaPRUD1qsrBTAhbn29kR
(Version 21 beside Version 20). Test: `library` block (19), and (13), (14) moved to the box.

## SharePoint is closed to a session, and the card says so (S540 SkyBunchberry, 2026-11-01)

- **The ask.** Crystal Nasio's IACA request (`iaca-mvpmcjyl`, 2026-10-26) named no change, no document and no source to
  rebuild from, and its one file is a SharePoint deck, so five handoffs read it and left it. Sam, about 14:15Z through a
  side session: *"I will have Crystal reload it. Can you build in a note to the user that sharepoint is not currently
  accessible and offer instructions on what to do instead?"*
- **Built.** `sharePointOnly(r)` in `library.js`: no `rebuild_from`, no pasted text, no non-SharePoint link, and a
  SharePoint file on the record or its documents. Such a waiting card reads *Its file is on SharePoint, which a session
  cannot open yet ... Download a copy of the file from SharePoint, then drop that copy into Create, Revise or Remediate a
  Document with this piece picked*, in place of *The next scheduled run rebuilds it*. The request's confirmation and a
  brief started from a SharePoint link say the same. Two older messages told people to *put it in SharePoint and paste
  its link*, which no session can read; they now say to save a Word or plain-text copy and drop it. Guard: `library` (20).
- **Lesson.** Advice that routes a file through a store the reader cannot open is worse than no advice: the request
  looks complete and sits. When a connector is held, every hint that names the held store needs its way around.
- **The two summit refresh notes** (`noncredit-summit-in-motion`, `noncredit-summit-cpl-slides`) were cleared on Sam's
  *"yes, clear them"* by migration `2026-11-01_library_summit_refresh_notes.sql` (the side session's #2644, before-values
  in its rollback). The summit met on October 8.

## Every draft applied, and a PDF written (S553 SkyPinwheel, 2026-11-02)

- **The ask.** Sam, opening the session: *"Can you have a look at the COBI Library and make sure we can remediate any
  type of file uploaded. A team member tried a pdf on Friday and it didn't seem to work. I think it should do a full
  remediation without waiting for confirmation on each element but then present the elements remediated as it does
  now for any edits needed."* The Friday PDF got S513's read-only report: what it carries, the program that made it,
  the export steps and *Choose the source .pptx*, with no download. Correct, and it read as nothing happening.
- **A report that applies nothing is a report of work to do.** Keep and Keep all asked the person to confirm each draft
  before the file took it, so a deck with twenty pictures was twenty clicks from done. Now every answer with words is in
  the file from the start: the alt texts, the slide titles, the sheet names, the contrast fixes, a PDF's title. The
  report shows them under *Remediated for you, to edit as needed*, each with its field, and *Needs you* keeps only what
  has no words yet or needs a person in the program. The bar counts a draft as fixed by the page until an edit makes it
  the person's (`edited`, not `kept`); `remBy` is the one place that says which. Sam's purpose for the bar stands: what
  is left is what to automate next.
- **What a browser can write into a PDF.** Its title, its language and whether a reader shows the title are entries in
  the Info dictionary and the catalog. They are written the way Acrobat saves, as an incremental update: the original
  bytes untouched, the changed objects appended, then a cross-reference section pointing back at the last `startxref`.
  The section must take the file's own form, a table or a stream: 51 of the team's 55 PDFs use streams (Office, linearized,
  with /Prev chains up to 27 deep), 4 tables (Quartz, Chromium, two from Acrobat). A table update starts at object 0
  with the free entry, or pypdf suspects the off-by-one of a broken writer. The XMP's `dc:title` is rewritten too,
  uncompressed, since Acrobat reads it first when both are there.
- **Read the newest definition of each object, never the first.** An incremental update keeps every earlier version
  in the file, so the first `/Type/Catalog` or `/Type/Page` is often stale: the object index maps each number to the
  definition furthest into the file, top-level or inside an object stream (parsed by its `/N` and `/First` header),
  and the page count reads the Pages root's `/Count`. Counting `/Type/Page` over the file read 50 pages on a 13-page
  handbook.
- **`endstream` reads as a stream's start in a file that ends lines with LF.** `/stream\r?\n/` matched inside
  `endstream\n` and took the next bytes as a second XML stream, so the metadata's body read *endobj*; `\bstream` fixes
  it. Office's `\r\nendstream\r` never showed it.
- **PDFDocEncoding's upper half.** A literal `/Title` with an en dash holds 0x85, which is not Latin-1; without the
  map the report printed a control character. Hex strings carry their own BOM.
- **What stays at the source, said in words.** Tags (the structure a screen reader follows), a tagged PDF's pictures
  with no `/Alt`, and a scan's text cannot be made here; each is a *Needs you* item with the steps, the Library record
  that may hold the source, *Choose the source*, and a box to tick when done. An untagged PDF is not shown passing the
  alt-text and headings checks it cannot take (`checksFor(ext, report)` drops them); a scan drops tags too. An encrypted
  PDF is read and never written, and says so. A language other than English is written as English unless the person
  clears the box, since the one such file in the corpus (the Law TMC, `/Lang(fr)`) is English.
- **Every kind of file says what happens to it.** A file not offered Remediate used to show two other choices and no
  word why. The panel now says what it is and the step: save a `.ppt` as `.pptx` in PowerPoint, export Keynote to
  PowerPoint, a picture is remediated where it is used, a video needs captions. Macro-enabled and slideshow packages
  (`.pptm`, `.docm`, `.xlsm`, `.ppsx`) read as their plain kin and come back under their own extension and MIME type.
- **Verified on the real corpus.** Every PDF on disk through `inspect` and `finish` as the page would run them, then
  pypdf in strict mode and poppler on the result: 7 changed (a Quartz letter and a Chromium sheet took a title, English
  and the title display; the ELL IET notice and the color palette their title display; the Law TMC English), 48 came
  back byte-identical, 0 problems, text and tags unchanged on all 55. Node runs the writer with the same
  `DecompressionStream` the browser uses, so the sweep is the browser's path.

## Finish remediation from the card (S554, 2026-11-02)

Sam, opening the session: *"last week, team members tried to use the library to remediate some docs and I guess the
Library wasn't configured well enough to handle pdfs, etc. They are sitting in the Library and when I go to try to
complete the remediation, there doesn't seem to be an intuitive way to do that."*

- **Measured (live read, `cpl_library`, 2026-11-02):** three records with `remediation = 'in_remediation'`, all
  `home = 'not_filed'`, no link: *CPL Focus Group Activities* (`.pptx`, 10-30), *Sample Resume* (`.pdf`, 10-30) and
  *0900 0945 Welcome and Introduction* (`.pptx`, 10-29). None reached a download. The PDF failure itself was fixed by
  S553 (#2699); the stuck records were not.
- **The cause:** remediation runs in the browser on the person's own copy, and a record holds a link, never bytes (the
  tab's standing rule). A record left mid-way therefore has nothing to resume from, and the card's only path was
  *Revise and remediate*, which opens the one box to request a session rebuild.
- **The fix:** on a record In remediation with no link, *Revise and remediate* gives way to **Finish remediation**, a
  `<label>` for a file input that accepts what remediation reads. The chosen file opens the report with the record's id
  already bound (`pk.recordId`), so `remRecord` writes nothing new, and the download's PATCH lands on that record. The
  card's flag says *the Library keeps the record, not the file* and names the file to choose. A remediated record with
  no link makes *File it* primary and says to put the file in the CPLLibrary folder first.
- **Lesson:** a record that names a state must name the next step from that state. *In remediation* with no action
  that resumes it reads as broken, the same lesson S553 learned from a report that applied nothing.

## Moved from the lane (S553 SkyPinwheel, 2026-11-02)

### Regenerate, and the documents a piece is built from (Sam, 2026-10-26; built S490)

Sam: *"I want to make sure I can Regenerate a visual when I either add a document or note to it ... Also, when I want
to generate a new visual based on a document I upload. Seems like perhaps we should consolidate the Library and CPL
Opportunity Analysis procedures and sites."* One procedure now serves both: **Revise and remediate** on every record opens the one box with that piece picked (⑪
below), saving `refresh_note`, `sources` and `regen`; a public piece's draft waits for **Replace the public copy**. **Start a piece** (and Make a visual for anyone but a college) takes
documents too, so a new visual can start from a document. A session does the rebuild: the scheduled runs read the
requests (step 6 of [`scheduled_sessions`](../scheduled_sessions.md), which says how each kind of piece is rebuilt), and
*Copy the request* hands the same paste to a session. A college's CPL Opportunity page gained a notes layer: what a note or
document asks for goes to `library/cpl-opportunity/notes/<slug>.json`, shown under At a glance, with a draft at
`<slug>.draft.json` read at `?college=<name>&draft=1`. Schema: `kb/supabase_cpl_library.sql` (sources, regen, two checks).
Tests: `library` (13, 14, 9, 19), `college_cpl_workbook` (the notes).

- **The Microsoft 365 connector waits on RCCD's approval** (Sam, 2026-10-26). A card whose only file is on SharePoint
  says to drop in a downloaded copy (S540; lessons, *SharePoint is closed to a session*).
- **Sam's Sheet 131 rulings:** a Library-only run every two hours on weekdays, 7 a.m. to 5 p.m. Pacific. Not created: Sam, Sheet 153 card 1, *overnight*, left it to the overnight queue (paste in [`scheduled_sessions`](../scheduled_sessions.md)); the college page lives at `library/cpl-opportunity/`. The full text moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S509)*.

The Coordinator Guide (In development, Draft 1) and the ELL IET and DSP pages (Version 2, the public copies): [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S518)*.

## S557 SkySculptor (2026-11-03): the ELL IET Version 3 draft from a forwarded email

- **A Revise request can carry a third party's email inside Sam's note.** Sam's words name the asks (remove one
  grantee, fold in the agenda, add Request Adopt, scan the Commons); the forwarded email from Amber Shevin (IRC) is
  the content those asks point at. Each of her questions got an answer on the page: the *Wider ring* band now reads
  *A course-to-course path* and says the path exists, and a band *After the grant* lists what grantees can do.
- **Request Adopt on an agency visual** uses the same address the CPL Opportunity visual builds
  (`?Exhibit=<id>&View=Non-Military`), and only for an ID `kb/reference/map_cpl_opportunities_verified.json` lists:
  25 of the page's example rows. A row resting on a course alone says *No credit recommendation for this course yet*.
- **The harvested programs reach a piece through its Basis column**: `make_brief.py` reads
  `kb/program_requirements_college/*/records/*.json` (blocks with rule `all`, alternatives included) and names the
  programs a course is required in (20 rows).
- **A link inside a table cell is a target.** `npm run a11y` failed 25 *Request Adopt* links at 16px; the agency
  template (`agency-visual/build.py`) now sets `td a` to 24px, which every agency visual inherits on its next build.
- **Stamp `ready_at` from the clock at apply time.** The migration carried a guessed time 45 minutes ahead; S557
  corrected it in place and wrote the correction into the migration file, whose rollback restores `regen` whole.

## Moved from the lane (S557 SkySculptor, 2026-11-03)

**A shareable Claude artifact gets a Library record, routinely (Sam, 2026-10-20):**
*"I want to add artifacts like this routinely to the library."* A page made for others
stays on claude.ai; the session adds a record with `home` `web`, the artifact link, and
`rebuild_from` naming the HTML source it commits to the vault beside the work. Writes go
through a committed receipt and `supabase-migrate.yml`. First:
`dsp-credit-starting-points` (`kb/receipts/cpl_library_dsp_starting_points_2026-10-20.sql`,
applied 2026-10-20 by `supabase-migrate.yml` run 39500044669; the record, the memory row and
its log row read back 1, 1, 1).
`cpl_memory` `sam-claude-artifacts-go-in-library-2026-10-20`.

### Sierra beside the library and reading it (Sam, 2026-10-24; built S469)

Sam's asks of 2026-10-24 are built: an Ask Sierra side bar any public page loads with one script (`sierra/sidebar.js`,
resizable, light by default; the library, COBI's Library tab, the Fact Sheet and the funding model page carry it; test
`tests/sierra_sidebar.test.js`), and `cpl-chat`'s LIBRARY BLOCK, which reads `cpl_library_public()` and answers from a
listed piece's own text (test `tests/sierra_library.test.js`). The full record, his words and the mechanics moved verbatim
to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S480)*.

## Moved from the lane (SkyLoop, 2026-11-06)

Three standing notes from the lane's *Next*, verbatim, so the lane stays under its budget:

- **Each new open-asks sheet updates the series record** `open-asks-sheets` (version 137 since S503, receipt
  `kb/receipts/cpl_library_s503_2026-10-27.sql`): one guarded UPDATE from the version as read; `made_by` (capped at 300
  characters) is a range each sheet extends.
- **A film re-render moves its record.** `cpl-funding-in-motion` names Scenario 2 v13 and Sierra's narrated Draft 7 (Sam's
  own script), what the public funding page carries, with Scenario 1's approved cuts kept (S504, receipt
  `kb/receipts/cpl_library_s504_film_v13_2026-10-28.sql`, links pinned to #2525's head 57246801c). `noncredit-summit-in-motion` still names v1
  (ladypatty1): its v3 cuts are not in the repo, so it moves when Sam files the SharePoint copy with the tab's File it.
- Sam's sheet 47, 48 and 49 calls of 2026-10-07 and 2026-10-08 (the sheets to the vault, one Library record per series,
  the Ironworker film public, the Drive sharing dropped, the SharePoint folder with guests, hand and sync) are recorded in
  `cpl_memory` (`sam-sheet47-rulings-2026-10-07`, `sam-drop-cpllibrary-sharing-2026-10-07`,
  `sam-sheet49-sharepoint-rulings-2026-10-08`) and in `docs/library_lessons.md`, *Moved from the lane (S460)*.

And three shipped records from the same *Next*, verbatim:

- **ELL IET Version 5 is public** (SkyFlipFlop, 2026-11-05; Sam's Replace at 22:34Z, `library-publish` dispatched, run
  42122991947): the Initiative at a glance and top cards that link; built by `make_tabs.py` from Version 3.
- **Version 5 in the library look; public cards date the newest version** (2026-11-06, Sam in session): `make_tabs.py`'s
  `library_look`; agenda item 2 opens the overview. `cpl_library_public()` returns `revised_on` and `version_label`
  (`kb/migrations/2026-11-06_library_public_revised_on.sql`, applied through the MCP). Still Version 5.
- **The card's quick revise closes its gaps** (Sam: *"build fixes 1-3"*, #2824; `library-revise-draft` v3 deployed):
  the drafter is told Sierra's budget and records `request.sierra`; the card's check adds target size and Sierra's count;
  a published model draft of a scripted piece raises *Source behind the page* until the source catches up.

And two more, verbatim:

- **Revise from the card, no session** (S577, SkyBarnard): its build record moved verbatim to `docs/library_lessons.md` (*Moved from the lane, SkyCartwheel*).
- **The Credential Catalog sits in COBI's Share menu** (Sam's ask, #2826): a launcher to `library/adopt/` after CPL Funding.


## 2026-11-06 — CPL-AI hosted, joined and shown; the Catalog's one-line List and badges (SkyLantern)

**Sam's decisions this run** (in session): the Catalog's List one line a credential with the status and the ask as
columns, its tiles following the filters, lazy loading, faculty review above (#2850); *"connect CPL-AI in the Exhibits tab
and make sure we can host all the data, which for now will not have any further updates"* (#2851); *"join the 115 to
common exhibits"*; *"make the seven title fixes in the CER"* and *"fold the duplicate ServSafe Manager exhibit"* (#2852);
*"have the Exhibits List row name its CPL-AI pairs"* (#2853); badges *"like badges on the credential"*; *"I do want the
CPL-AI recs on public view"*; the mock *"looks good"*, with a resizable panel and the recommendation shown in place.

**What the run learned.**
- **A button swallows a cell's ellipsis.** `text-overflow` on the `td` clipped titles silently; the button inside needs
  `display:inline-block; max-width:100%; overflow:hidden; text-overflow:ellipsis`.
- **Tile listeners were bound on every data load** (init and again after `adopt_more.json`); wire once, redraw often.
- **A partner's whole dataset fits when repetition folds.** 33,232 reports read once (six at a time, 17 minutes, no
  failures) are 154 MB; each certification's text and each course outline once per file, source lines in a table, and
  gzip make 23 MB, the largest file 282 KB. Artifacts serve no gzip: the mock ships the same bytes as base64 text.
- **A hand fixture hid a type bug.** The index counted every tier as 0 (a string key read as a number) while every test
  passed; the build's check now requires the tiers to sum to the pairs.
- **The join is a judgment, so it records one.** Ranked candidates (title tokens, a code that must agree) then a person's
  call per certification, each with its reason. The reference's "Information Technology Specialist" is a city job title,
  and three personal-trainer certifications and two State Water Board grades sat under course-proposed titles: the
  aligned course misnames brands, again.
- **A title a person placed moves only in the revise shape**: a guarded replace of the assignment beside
  `unified_title_supersedes`. Preview the fold by editing a copy of the synced overlay and running its dry run.
- **`cred-rename-apply.yml` applies the whole queue**, so one stale override holds every merge: read the nightly
  `alias_map.json` summary (`apply_safe`) before dispatching. Three of Sam's own rows held the ServSafe fold.
- **A generated file's merge is not its build**: the auto-merged `exhibit_join.json` differed from the builder's in 68
  lines.
- **A timed-out create can leave nothing**: list the branch's PRs before creating again.

### Moved from the lane file at this checkpoint (verbatim)

**CPL-AI in the Exhibits tab (SkyLantern, 2026-11-06; Sam: "connect CPL-AI in the Exhibits tab and make sure we can
host all the data, which for now will not have any further updates").** The view **CPL-AI recommendations**
(`#exhibits/cpl-ai`, `#exhibits/cpl-ai/<code>`; `exhibits_cpl_ai.js`, loaded on first open) lists the 115 certifications
with pairs by evidence tier (a college pick narrows the counts), opens one to its pairs one line each (tier words,
college, search, CSV, lazy batches), and opens a pair to its full report: scores, the domain-by-domain alignment with
both sides' quoted evidence, the course outline's outcomes and skills, the sources, and a link to the same report on
the CPL-AI page. Data: `kb/cpl_ai/hosted/` from `kb/_harvest_cpl_ai_reports.py` + `kb/_build_cpl_ai_hosted.py`
(`--check` in CI via `tests/exhibits_cpl_ai.test.js`). Frozen, so nothing schedules a re-read. **The 115 joined to
common exhibits (Sam, same day: "go ahead and join the 115 to common exhibits"):** `kb/_build_cpl_ai_join.py` holds each
judgment with its reason and writes `kb/cpl_ai/exhibit_join.json`: **39 exact**, **7 named under another exhibit** (ACE,
ACSM and NASM personal trainer titles under two mistitled exhibits; the State Water Board's wastewater grades II to V
under exhibits titled like courses: title fixes for the CER, never made here), **8 related**, **61 with no exhibit**;
`--check` fails when a named exhibit is re-titled. The view names each certification's exhibit and, for one MAP awards,
who awards it and which colleges hold a Strong evidence course and do not award it yet (Security+: 25 award, 74 leads).
Session judgments; a curator's correction wins. **The seven title fixes (Sam, same day: "go ahead and make the seven
title fixes in the CER"):** five local titles, each placed by Sam in Review on 2026-10-31 under a title the aligned course
proposed, move to the credentials they name through `kb/cer_decisions_out/2026-11-06/plan.json` (cohort
`exhibits-s594@bot`): ACE, ACSM and NASM personal trainer certifications to their own exhibits (Personal Trainer
Instructor retires; Personal Training Certification keeps its one generic local title), and the State Water Board's
wastewater grades to *Wastewater Treatment Plant Operator Certificate, Grade II or Higher* and *Grade IV or Higher*.
The rows are the Exhibits tab's Change to Proposed Title shape (a guarded replace of the assignment beside
`unified_title_supersedes`), which `kb/_cer_decision_apply.py` now accepts and nothing looser; the nightly fold's revise
lane re-points them. After the fold the join reads 46 exact. The same plan folds the duplicate *ServSafe Food Protection
Manager* (one machine-placed prep-course title) into *ServSafe Food Protection Manager Certification* (Sam: "go ahead and
fold the duplicate ServSafe Manager exhibit"), an override with its merge confirm that `cred-rename-apply.yml` carries.
**CPL-AI goes public (Sam, in session 2026-11-06: "I do want the CPL-AI recs on public view"),** which answers Sheet 147
card 5's hold for the public pages. **The Catalog features them as badges** (Sam, same day: "maybe by using the attributes
we will be attaching for next gen credential registry? like badges on the credential"): one attribute layer, each badge a
fact with its source and date that opens what it names; first *Statewide recommendation* (the Fact Sheet's 153, a pale
fill) and *CPL-AI course match* (42 joined, a dashed outline: evidence for faculty review, never a CPL determination).
Mock: https://claude.ai/artifact/2FhevexZqhwdyMyuVT9vFu (Version 1, real data for 22 credentials). **Next:** the badges
on the live Catalog once Sam reacts to the mock; Sierra's CPL-AI answers. **The ServSafe fold waits:** its rows are
written (receipt `kb/cer_decisions_out/2026-11-06/applied_2026-11-06T19-49-56Z.json`), and `cred-rename-apply.yml`
refuses while three of Sam's 2026-10-27 overrides are unsafe (Spanish 1 and 2, whose titles left the reference; Wheel
Alignment, Chassis Dynamics, and ADAS, a rename into an existing title with no merge confirm). NEEDS SAM.

**The Exhibits List names each row's CPL-AI pairs (SkyLantern, 2026-11-06; Sam: "have the Exhibits List row name its
CPL-AI pairs"):** under the title, *CPL-AI, 343 pairs* (several certifications counted, a related join marked), its full
sentence in the word's title; one certification opens on itself, several open the CPL-AI list searched to the exhibit; the
side panel spells each out; the filter *CPL-AI recommendations* (`#exhibits/list/cplai`) and the search find them. Read
from `kb/cpl_ai/exhibit_join.json`'s `by_exhibit`.

**The Credential Catalog, the public adoption page — built (SkyTwinberry, 2026-10-31; Sheet 147 cards 1, 3 and 4; named
on Sheet 148).** `library/adopt/`, Pages-served, linked from the Library and the public header.
`kb/_build_adopt_page.py` writes `library/adopt/adopt_data.json` daily from `kb/exhibits_adoption.json`: **settled means a
local title under the credential carries a review stamp** in `kb/unified_titles.json`, a person's or a cohort's, the
classifier's sure saves included (the mock-up's Reviewed tile, which Sam answered on). That gives 957 credentials of 2,232
in the reference, against 677 without the classifier's stamps and 495 on a person's alone. Columns are the 119 colleges
`college_lookup.js` holds; CSU Los Angeles takes none. The page has Malone's CPL/AI look and the Library's header with the
Library linked. Its filters are College, Show (*Not adopted yet*, *Adopted here*, *Every credential*), Field (CIP sector),
CPL type, SW Region, ASCCC Area, District and Search. The **Credentials** view puts the college's own course first, then
the most colleges, with Request Quick Adopt chips per building college (a scope never sees its own) and each college's
units and credit lines. The **College matrix** is windowed like EACR's, shows units or *C* for a college that already
teaches a matching course, has arrow keys and a tooltip, and a content filter never drops a column. The page also offers
both CSVs and **Create Handout** (the college's `library/cpl-opportunity/` visual). It writes nothing and remembers no
filter, and `?college=` follows the pick. Guards: `tests/public_adopt.test.js` (44), `tests/adopt_page_build_test.py` (19),
`npm run a11y -- public-adopt public-adopt-dark public-adopt-matrix` passing at every width.

## SkyBeacon (2026-11-06): the Catalog's badges and college view, the CER retire path, the Commons from a recording

- **Read the open PR's branch, not main, for a handoff.** SkyLantern's emergency handoff rode its open PR (#2853), so
  `main` still carried SkyLoop's; the greeting's moniker (SkyBeacon) was the tell. `list_sessions` plus the open PRs found it.
- **A test can pin a fixture that moved with the rule.** The ask rule moved the ask off articulated cards; the one failing
  check (92/93) looked for a review row's count in the List, where review rows never appear. Fix the check's fixture, keep
  the rule.
- **Ship data the page loads after first paint as its own file.** CPL-AI's per-college ratings for 47 exhibits are 1.2 MB
  (241 KB compressed); inlined they would have doubled `adopt_data.json`. `adopt_ai.json` loads after the first paint and
  the college block redraws when it lands. The full recommendation stays in the hosted shard, read on request.
- **A regenerated map can name a file you did not commit.** The dependency map built while the uncommitted
  `adopt_ai.json` sat in the worktree named it, and CI's `--check` failed. Regenerate after cleaning the tree.
- **A retire is a delete, so it carries the row whole.** The CER applier's retire path keeps the full row (value,
  reviewer, dates) in the receipt before a guarded DELETE, and `--rollback` inserts it back, letting a row a curator wrote
  since win. Without that a data write cannot be undone from its receipt (Rule 10 a2).
- **A silent screen recording still answers.** Sam's 13-second clip had no audio; eight stills named three faults
  (overflowing Details lines, stale Subjects counts, a hidden Mark done). Measure the page in a real browser before
  fixing: the overflow read 3,414px in a 1,920px window, 15 of 15 lines; after the fix, none.
- **A CSS grid's auto column defeats an ellipsis.** A list styled `display:grid` with no template gives each item an
  automatic minimum width equal to its unwrapped text, so `text-overflow: ellipsis` never fires and the cell grows.
  `grid-template-columns: minmax(0, 1fr)` and `min-width: 0` on the items restore it.
- **A note should settle every finding it answers.** The Subjects scan let a note settle a divergence (CS4, CS5) and not a
  weak mnemonic (CS6), while the card told Sam to *confirm or note*. Nine notes he wrote never counted.
- **A sign-in gate drawn once must follow the keeper's renewal.** See the KB note
  `methodology-refresh-token-before-write` (the draw-time half) and the lane `reviewer-session-lifetime`.

## SkyHarbor, 2026-11-06 (Library side session)

- **A college's C-ID claim is its own word, not ASCCC's.** Sam saw Basic Military Training offered on Sierra College's
  HIST 50. Moreno Valley's COCI row put HES 1 Health Science under C-ID HIST 150, with no ASCCC approval behind it, and
  the identity layer trusted it; one bad member reached 106 colleges' visuals and Sierra's alignment tool, which took the
  first peer C-ID a recommendation met. Four signals agreeing (no approval; subject, TOP family and title all apart from
  the group) found exactly 2 statewide. Fix at the source, keep the consumer's rule: see the KB note
  `methodology-a-c-id-claim-is-a-colleges-word-not-asccc`. (#2862)
- **Measure the blast radius before naming it.** The first cut (subject and TOP disagree) flagged 214 members, mostly real
  cross-listings (Medical Terminology under business, networking under electronics). Adding the title signal brought it
  to 2. A finder that lists cross-listings teaches the team to ignore it.
- **A stored file the daily run never rebuilds needs its own apply.** `kb/coci_articulations.json` is re-keyed by
  scripts, not reseeded, so the hold re-keys the record itself with a receipt; `--rollback` restored the file byte for
  byte before the real apply.
- **A data change ripples into prototype payloads.** Moving one record left `prototype/ccr_universe.json` counting six on
  HIST 150, and `lints` caught it. Main's universe was already behind its own inputs (157 vs 159 islands), so the sky
  placement had to follow the fresh build. Run every lints step locally after a data move, not one.
- **A workflow's receipt commit starts no CI.** The migrate workflow's push left #2860's head with no checks; merging main
  in (a real change) started them. Never an empty commit.
- **The statewide view was already loaded.** CPL Pathways read all 17,547 records' index at open; widening that read by
  `counts:display->counts` (about 60 bytes a row) gave the statewide cards and List with no new read. Look for the read
  you already pay for before adding one. (#2863)
- **The List engine draws the title in the first column.** Putting College first printed program names under it; the
  statewide List names the college second and sorts by it.
- **Add your credential: nothing a visitor types shows until verified.** One INSERT-only add, a reviewer-only decide that
  keeps each prior state in the row's history, a verified-only public read. The repo's Supabase guard blocks DDL in a
  rolled-back dry run, so the first real run is the migrate workflow; verify the grants live after it. (#2860)
- **Judge a local test sweep by exit code, never by the last line.** Four CPL Pathways checks pinned the old rulings and
  printed `N/M passed` as their last line while exiting 1; a sweep that grepped the last line for "fail" let #2863 reach
  CI red (suite 3). `node $t >/dev/null || echo FAIL $t` over every test that loads the file caught them all.

## SkyMeadow, 2026-11-07 (Library side session)

- **A mis-fold has a cause upstream of the table that shows it.** The handoff named *Plant Propagation* as a credential
  carrying Spanish and nutrition lines in `chatbox_peer_articulations`. Measured, it carried 101 rows across 28 subjects,
  and the cause sat in `kb/unified_titles.json`: the 2026-11-01 unclassified triage (rows reviewed by slee@cccco.edu) gave
  *Credit By Exam at Saddleback College* one course's title. The same pass did it to three more whole-college Credit by
  Exam exhibits and put CompTIA A+, Network+ and Server+ under Security+. A curator's rows are held for him (Rule 8):
  Open Asks Sheet 163 card 4. A credential whose rows span many subjects is the tell: rank titles by distinct subjects.
- **A live interval in a tab hangs a jsdom suite.** The Pathways hero's first cut ran `setInterval` on draw, and
  `tests/cpl_pathways_ui_pass.test.js` never exited. Gating the cycle on IntersectionObserver (absent in jsdom) fixed the
  suite and gave a better rule: photos move only while the reader can see them. (#2866)
- **insurance.ca.gov is outside this environment's network.** The proxy refuses it and the fetch agent cannot resolve it;
  the Department of Insurance's license list waits on that host being allowed or on a run that can reach it.

## Moved from the lane, SkyFern (2026-11-07)

From `docs/reference/lanes/cer-procedures.md`, verbatim, to keep the lane under its budget:

**The List view** (S540, S541): every credential A to Z, edited in place, *Re-analyze* (step 9); find by college, district or region; find and replace; **AI sort** with suggested folds and Re-point; Edit every row; **Basis**, based on statewide or local (`fact-sheet/statewide_recs.js`: 152; the reference flag reads 84); the **exhibit-to-cert link** (`kb/exhibit_cert_links.json`: 280 titles to 235 certs); **kept groups** (S542, #2655): a band over every run (titles alone under *Not in a group*), tick rows to Move, Out of every group or Back to the AI sort, Keep this group, Rename (a shared name joins two), Release; `exhibit_group` on `_CREDENTIAL_REVIEW::<title>` laid over the nightly sort (the builder does not read it yet). Since S542 the List is drawn by the shared engine `commons_list.js` (#2656) and spans the window (#2661). A title opens a side panel (2026-11-03): the folded members, issuer and sites edited there, the rest folded; a Students column. **SLO hints (#2684):** a title whose articulated courses match another's at SLO similarity 0.5 or more, through distinct courses, shows *Outcomes match:* with that title and its group; Sam acts with Move. `kb/_build_exhibit_slo_neighbors.py` writes `kb/exhibit_slo_neighbors.json` daily (guard `tests/exhibit_slo_neighbors_build_test.py`).

## 2026-11-07 SkyTriangulum (S599, the CPL Queue routine): DSP Version 3

Sam's fourth Revise request on DSP Credit Starting Points (11:29Z): *"update this using the new format (like ELL IET visual
uses) and add any new data as well as Request Adopt Links wherever possible and any needed links to CPL Pathways or
Credential Catalog,"* noting *"my previous 3 attempts to make those changes have not been effective."*

- **A change of format is a session's job.** `library-revise-draft` edits exact passages of the Pages copy, so three
  requests on 11-06 came back as small edits or as "no changes asked". The session rebuilt from the vault source:
  `dsp-training/make_brief.py` (Version 3) and a new `dsp-training/make_tabs.py`, which imports ELL IET's tab script,
  tab CSS and `library_look` rather than copying them.
- **Request Adopt needs an exhibit.** MAP holds no DSPT exhibit and no example course is articulated, so no example row
  can carry the link. The page gains a band of five MAP exhibits a DSP may already hold (first aid and CPR, nurse
  assistant, community health worker), each with Request Adopt.
- **The link forms:** a college's CPL opportunities, the visual CPL Pathways opens, is `library/cpl-opportunity/?college=<MAP
  name>`; its Credential Catalog view is `library/adopt/?college=<MAP name>`.
- **Checks:** `npm run a11y` (light, dark) and axe on each of the six tabs at 390px and 1440px, light and dark: no
  findings. Sierra reads 16,657 of 34,000 characters.

## Moved from the lane (SkyTriangulum, 2026-11-07)

- **The List's project bands lead with the newest piece** (#2812, SkyRoundoff; Sam's report: *"the sort descending by
  modified date only partially works--ELL is not at the top of the list but was last modified"*): `bandNewestFirst`
  orders them, as the Cards' project cards already were.

## S605 SkySextans (2026-11-08, the CPL Queue routine): the Coordinator Guide's Request Quick Adopt links

Sam's Revise request of 2026-11-05 on the CPL Coordinator Getting Started Guide: *"can you add the Request Adopt buttons
to any courses or exhibits possible?"*

- **A guide for every college names no college's exhibits, so the links go where it tells a coordinator to adopt.**
  Under *Setting up MAP*: a table of Basic Military Training and the seven statewide credit recommendations the most
  colleges have adopted (`statewide_data.js` `adopters`, among the 169 IDs `fact-sheet/statewide_recs.js` names), each
  with *Request Quick Adopt* opening its MAP exhibit card. The Credential Catalog joins Resources for the rest.
- **Basic Military Training takes `View=Military`.** `map_links.js` hard-codes `View=Non-Military` because every ID in
  its index was non-military; MAP's API (`/api/collaborative-exhibits?searchTerm=MAPMM-BMT1-1-001`) gives BMT
  `CPLTypeDescription` *Military*, so a military exhibit's link names the Military tab (Pedro, 2026-10-28: both exist).
- **Draft 2 republished at the same artifact**; the record moves by `kb/migrations/2026-11-08_library_coordinator_guide_draft2.sql`
  through `supabase-migrate.yml`, because an unattended firing's `execute_sql` write waits on an approval prompt.
- **Checks:** axe (WCAG 2.2 AA) at 390 and 1440px, light and dark: none beyond the fragment's `lang`, which the artifact
  wrapper sets; every link at least 24px tall; no sideways scroll.

## Moved from the lane (S605)

- **Sam's noncredit visual, Draft 1 on its record (SkyLoop, 2026-11-06):** *Noncredit to Credit: How Noncredit Learning Can
  Result in Credit* (`cpl_library` 5e29e1d3…, his brief, 14:50Z) is drafted in the
  public library's look from the brief and `docs/noncredit_cpl_thinking.md` (who does what; six ways, each with its
  credit for prior learning type; four steps to an exhibit; the first question; where to go next). Mock https://claude.ai/artifact/Wi6htw18rtQ9WCM6ajtmnM (Version 3); draft row
  `cpl_library_drafts` 5b5f9e8a… and the record at Draft (receipt
  `kb/receipts/cpl_library_noncredit_draft1_2026-11-06_skyloop.sql`); source
  `CPLBrain/04-projects/cpl-initiative/noncredit-to-credit/`. His reactions of the hour are applied (the companion README lists them). Sam, ~16:10Z: *"visual looks great! go with it"* (and one correction: the Chancellor's film is her address to the 7th
  Annual CPL Summit): **published** at https://cpl-initiative.github.io/cpl-project-tracker/library/noncredit-to-credit-how-noncredit-learning-can-result-in-cre-mw53clp5/
  (`scripts/library_page.py`; the record Approved, Version 1, listed in the public library; `library-noncredit` in the a11y sweep).

## tender-fermi (2026-11-10, Sam's Library side session): any file, a new piece drafted on its card, and Pages

Sam: *"when I dropped the Adding CPL Coordinator and Noncredit Lead in MAP pdf of a ppt, apparently it didn't upload,
but I wasn't aware until cobix hunted that down"*; *"I can drop files when starting at the beginning, but not when
revising"*; *"need to be able to handle office docs, pdfs, google slides, videos"*.

- **Causes.** A PDF or deck picked as background was never read: `startPanel` saved the record with `sources: []` and
  a note at the end of a long line (record `71931018`). A card's Revise box had no drop target, so the browser took the
  file. A new piece had no drafter.
- **#3077 shipped:** `readWords` (Word, PowerPoint with notes, Excel, PDF through vendored pdf.js 4.10.38, captions,
  text); a file with no words saves nothing; drop targets on the Revise box and a Requested card; Google links read by
  their export in `library-revise-draft`; Draft it now on a Requested piece from the starter frame (`new_page.mjs`);
  Publish it; `library_publish.py` makes `library/<slug>/` as Version 1.
- **COBIx found four security gaps on #3077, each real:** a denylist passing `<svg/onload>`; a `blob:` draft running as
  the tracker (reads the team phrase); revision edits stored unchecked; edits rewriting code inside existing scripts or
  repointing `sidebar.js`. The fixes: an allowlist for new pages, a sandboxed `srcdoc` frame, frozen executable parts
  (scripts, handlers, sources string for string), CSS `url(`/escape/`image-set(` counts, a second gate in the publish
  script. Lesson: a count-based check on a page that already carries scripts misses edits inside them; freeze them.
- **A new test file can tip `check_ledger` (4):** the suite must stay over 60% floored; one unfloored file made it
  exactly 60%. Floor new files in `tests/check_floor.json` (append, never re-sort).
- **Pages.** From 16:53 UTC `deploy-pages` timed out in `syncing_files`. COBIx measured a 1.6 GB artifact, over the
  1 GB published-site limit; `kb/receipts/` was 2.0 GB of 2.9 GB, never served (#3088 prunes it, size check fails over
  1000 MB). `deploy-pages` caps its wait at 10 minutes whatever `timeout` says. **After the prune (374 MB) the deploy
  still timed out**, so size was not the whole cause; unresolved at this checkpoint.

## Moved from the lane (tender-fermi, 2026-11-10)

✅ **A piece's link beside a file: both reach the request (Sam, 2026-11-09, the ELL Healthcare Pathways side
session).** *"I tried adding the link to the previous ELL IEP visual to the new project link box, but it just shot me
down to the existing ELL IEP project thinking I was wanting to work on it."* The jump to that card also cleared the
Word file he had attached, so record `ell-healthcare-pathways-cpl-starting-points-mw9tepdk` was saved with no
document. `knownLink()` in `library.js`: a person who has picked a file or typed what to make is making something new,
so the piece's link becomes a document to work from and the file stays; a second link beside a file picked as
background is a second document, never a replacement. With the box empty the link still opens the piece's card, which
says how to use it as background. `tests/library.test.js` (22). The piece itself was built in session and filed
(`kb/receipts/library_ell_hp_filed_draft_2026-11-09.sql`). Its Pages copy is `library/ell-healthcare-pathways-cpl-starting-points/` (Sam the same day: a git address, never claude.ai), in `a11y.config.js` as `library-ell-hp`; every tab passed axe at 390px and 1440px, light and dark. It is not listed publicly; List publicly is Sam's switch.

✅ **Version 22 and the List (SkyCartwheel, 2026-11-05; Sam: "Version 22 looks better", then "Add a list view option to the
Library just like our CPL Commons list views and the current cards you have can be the sidebar details like in the Commons.
Also use the new commons format.").** Mockup Version 22 (advised by Fable) on the Library canvas,
https://claude.ai/artifact/DNzaPRUD1qsrBTAhbn29kR.
- **Three views, each with an address:** List (`#library`, the default), Cards (`#library/cards`), Knowledge Base.
- **The List** is `commons_list.js`: six columns that fit beside the side menu (Title, Kind, Made for, Where it stands,
  Status, Updated), last modified first, banded by project; filters for drafts to review, changes asked, replacing, in
  development and the attention flags. A row's title opens its card in the side panel. The create box folds shut.
- **The card names one of four states** in a line and offers the next step under it as underlined words: Revise; Draft it
  now, Change what you asked, Copy for a session; Open the draft, Replace the public copy, Ask for more changes; Keep
  Version N instead. Revise opens its box on the card (or in the panel): What to change, a document, one press that
  saves the request and drafts it in place for a page with a Pages copy, or sends it to a session.
- **More changes build on the draft** (`regen.based_on_draft`, earlier drafts under `regen.earlier`; a draft known only
  by its claude.ai link, `based_on_url`, goes to a session). Start over from Version N drops it by choice.
- **What changed** on a ready draft: the summary, each edit as Was and Now (`request.pairs`, stored by
  `library-revise-draft` once redeployed), and an accessibility check run on the draft in a script-free frame.
- Edit the record, File a new version and Start something new from it sit in Details. The size box is gone; the size
  and format sit beside the title. The Library takes the Commons look (`commons_look.js` names `#tab-library`).
- Tests `library` (280), `library_revise_draft` (44), `library_list` (23), `public_library` (112), `commons_look` (12);
  `npm run a11y -- library-cards library-cards-dark library-list library-list-dark` (seeded) pass.

## Moved from the lane (SkyWhirlpool, 2026-11-11)

Verbatim from `docs/reference/lanes/library.md`, to keep the lane under its budget.

✅ **The team phrase lists publicly too (Sam, 2026-10-23 18:50Z, his own call, reversing
2026-10-20; built S458):** *"can you set the Library page to be editable with Team phrase and not
just magic link? I want the team to be able to make their artifacts public on the public library."*
`cpl_library_set_public()` takes `team_pass_ok()` or `is_allowed_reviewer()`, anon holds EXECUTE on
it, the tab's switch sends the phrase when there is no reviewer token, and `listed_by` reads the
name given, else the sign-in's email, else *team phrase*. The guard trigger and the governance
dismissal say the same. Applied by `supabase-migrate.yml` run 40011678930 (19:32Z; the schema file
is re-runnable; receipt `kb/receipts/migration_cpl_library_public_team_phrase_2026_10_23_s458_40011678930.json`),
and read back live: anon, authenticated and service_role hold EXECUTE, the function reads
`team_pass_ok()`, the trigger's message names the phrase, the ledger holds the row. The tab's
`library.js` reaches COBI with the merge of #2390 (Pages serves `main`); until then the page still
asks for a sign-in. `cpl_memory` `sam-library-public-listing-with-team-phrase-2026-10-23`. The
workflow it serves (Sam, 2026-10-23): Ashley makes a college's CPL Pathways visual, files it here,
lists it publicly and gives the college the link as the CSM team meets with them.

✅ **Any file, and a new piece drafted on its card (Sam, 2026-11-10, #3077).** *"when I dropped the Adding CPL
Coordinator and Noncredit Lead in MAP pdf of a ppt, apparently it didn't upload, but I wasn't aware until cobix hunted
that down"*; *"I can drop files when starting at the beginning, but not when revising"*; *"need to be able to handle
office docs, pdfs, google slides, videos"*; and (2026-11-09) *"I haven't been able to successfully create a doc from
there yet--always need some sort of out side intervention"*. Causes: a PDF or deck picked as background was never read
and the record saved with `sources: []` (record `71931018`); a card's Revise box had no drop target; a new piece had no
drafter. Now:
- **One reader, `readWords`**, for every box: Word, PowerPoint (slides and notes), Excel, PDF (pdf.js 4.10.38 under
  `vendor/pdfjs/`, loaded only for a PDF), captions (.vtt, .srt), text. A file with no words (a scan, a video, an old
  .ppt) saves nothing and says why. A video's words come only from its captions or a transcript.
- **Drop targets:** the top box, a card's Revise box, and a Requested card (*Add a document* saves the words at once).
- **Google Docs, Slides, Sheets:** a link with instructions is a document to work from; `library-revise-draft` reads
  its plain-text export when the file is shared by link (docs.google.com only).
- **Draft it now on a Requested piece:** `library-revise-draft` writes Draft 1 from the starter page (the noncredit
  visual's frame, `new_page.mjs`, which keeps the frame and refuses scripts); **Publish it** approves it;
  `library_publish.py` makes `library/<slug>/` as Version 1 (`regen.new_piece`). Then List publicly, as for any piece.
- Tests: `library_any_file` (33), `library` (288), `library_publish_test.py`.

- **Pictures in a piece (Sam, 2026-11-11, S635):** *"the visual didn't include any of the map screenshots from the pdf
  that the user will need to know how to navigate map. i'd like to edit it in the library (not here)"*, then *"it would
  be even better if you ... just assemble the pics together with the text from the get go"*. A PDF's pictures are found
  in the browser (`readPictures`: pdf.js names where each image sits, the rendered page is cropped there at 200 dpi, so
  a deck's red boxes stay; a logo and a background are skipped) and saved as rows of `cpl_library_pictures`
  (`kb/migrations/2026-11-11_library_pictures.sql`). `library-revise-draft` shows them to the model, which writes only
  a marker, `<p>[[picture N: alt text]]</p>`; `pictures.mjs` turns each into the one fixed figure, so the allowlist and
  the frozen sources stand. The card shows the pictures (*Check the pictures*: Cover or crop, which rewrites the bytes,
  and Leave it out); Publish it and Replace the public copy wait for the box that says they were checked;
  `library_publish.py` writes `library/<slug>/img/<n>.webp`, deletes a picture file the page no longer shows, and
  skips a draft with pictures whose approval does not carry `regen.pictures_checked_by` (COBIx on #3095). A picture
  once published stays in the repo's history: a name in one needs a history purge (Rule 5), so the check before
  publishing is the gate. A PowerPoint is saved as PDF first. COBIx's session
  recipe (`pdftoppm -r 200`, crop, captions, full size on a click, alt text, the review step) is the same result by
  hand. Tests: `library_pictures` (38), `library_publish_test.py`.

## S641 (SkyOtter, the conductor, 2026-11-12): a target at exactly the minimum fails at fractional zoom

- **Sam's Revise and remediate on `dsp-credit-starting-points`** (2026-11-11 15:30Z, approved 15:31Z) was the run's one
  Library request. The public copy became Version 3, remediated (#3151, `fb2d35b3`), and the record moved by a guarded
  UPDATE with its receipt (`kb/receipts/cpl_library_dsp_v3_public_s641_2026-11-12.sql`).
- **Cause:** eight targets set to exactly `min-height:24px` measured 23.9px at 90% and 133% browser zoom, so WCAG 2.2's
  24px target minimum failed on them though the CSS named 24. Three were in the shared public header (Links, Light,
  Dark), so every public page carried the fault. A length at exactly a threshold leaves no room for the rounding a
  fractional zoom applies; the floor is now 25px.
- **The fix belongs in the source, not the copy.** The vault sources (public header, the agency visual, tabs) changed
  first (CPLBrain `0e4b1091`), then the public copies took the header's lengths. `tests/public_target_floor.test.js`
  fails a public page whose target floor drops below 25px.
- Carried untouched: `iaca-mvpmcjyl` (requested 2026-10-26, no note).

## Moved from the lane (S643)

**What stays in a repo:** build scripts, specs, narration text and voice clips (a
library voice can be withdrawn), the vault's companion notes, and a film a public
page plays (the funding explainer's cuts stay where Pages serves them). Pipeline
outputs (`reports/*.docx`) and source documents under `docs/reference/` are
inputs, not deliverables. Claude artifacts (decision sheets, mockups) stay on
claude.ai.

- **Reading the folder:** a session reaches it only through the Microsoft 365 connector (claude.ai connectors,
  connected by Sam with his RCCD account; read and search, no upload). This environment's network refuses
  `studentrcc.sharepoint.com` too.
- **The tab:** a SharePoint link files under the stored home `drive` (the `cpl_library_home_ck` value for the
  team's file home, so no schema change) and reads *Team SharePoint*; a record still linking Google Drive reads
  *Google Drive* (`homeOf`). Guarded by `tests/library.test.js` (7).

## Moved from the lane (S646)

Verbatim from the lane's Next list, moved at the S646 checkpoint when Ally Barker's requests became the carried item:

- **Still open from the ELL IET and Coordinator Guide asks:** IACA's `regen` (`iaca-mvpmcjyl`, Crystal Nasio, 2026-10-26) has no
  note or sources: it waits on what she wants changed. The Coordinator Guide's request (Sam, 2026-11-05 12:36Z, Request Adopt
  links) is done (S605): Draft 2 at the same artifact, Request Quick Adopt for Basic Military Training and the seven
  statewide recommendations the most colleges adopted, the Credential Catalog in Resources; the record moves by
  `kb/migrations/2026-11-08_library_coordinator_guide_draft2.sql` (lessons, S605). ELL IET reads 33,971 of Sierra's 34,000 characters: room for anything
  more comes out of repeated wording (the build already trims two phrases) or a `cpl-chat` cap raise.

- **DSP Credit Starting Points is Version 3 in public, remediated (S641, #3151, `fb2d35b3`; Sam's Revise and remediate
  of 2026-11-11 15:30Z, approved 15:31Z).** ELL IET Version 5's form, from the vault source. The record moved by guarded
  UPDATE (version `3`, a fourth `versions` entry, `refresh_note` and `regen` emptied, `library-s641@bot`); receipt and
  rollback `kb/receipts/cpl_library_dsp_v3_public_s641_2026-11-12.sql`.

## Moved from the lane (S650 checkpoint)

Verbatim from `docs/reference/lanes/library.md`, replaced by short lines in the S650 checkpoint (the four open rows restated as one current paragraph).

✅ **① One card per project is built (S509, #2538).** `cpl_library.project` names a piece's project; pieces that share it draw as one card, a row per piece with its title as the link, and Edit, Regenerate and Details on each row (each acts on one record; the one departure from the mockup). Edit sets the project; a college's pair files under one. Receipt `kb/receipts/cpl_library_projects_2026-10-29_s509.sql` (13 projects of 2, read back). Test: `library` block (15).

✅ **② The one panel is built (S509).** *Create or Remediate a Document* replaces the three add buttons, under the filters: drop or choose a file, or paste a link; *what for?* (Remediate, offered for a .pptx or .docx; Use it as background; File it as is); Instructions; *Start*. Start opens the brief (the instructions as *What it must say*, the kind read from their words, Sam's template defaults), the brief with the link or a text file's words as a source, or the filing form. A dropped file filed as is asks for its SharePoint link: a record holds a link, not bytes. A visual made for a college writes its pair from the brief's Save. Proceeded on the recommendation (S509's reading of Version 20). Test: `library` block (16).

- **Ally Barker's "How to confirm and qualify for CPL funding" (S647, #3216 `42b2d9eb`):** Draft 2 (`b18c5759`) is
  stored on `...mwdvs6l1`, her card, and `...mwdv9pl5`'s ask is closed with a note pointing at it. Receipt
  `kb/receipts/cpl_library_s647_how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1.sql` (cohort `library-s647@bot`, one
  plain `with` statement, md5 `087e2c7c08e4b653fc4d76332006b376`, 49,995 characters); its `_rollback.sql` restores
  from `cpl_library_history`. **Waits:** IACA's `regen` (`iaca-mvpmcjyl`, Crystal Nasio, 2026-10-26) has no note or
  sources and waits on what she wants changed; S647 did not work it. "Adding CPL Coordinator & Noncredit Lead to
  MAP" (`...mwauxci5`) has its ready draft. ELL IET reads 33,971 of Sierra's 34,000 characters: room for more comes
  out of repeated wording or a `cpl-chat` cap raise. The Coordinator Guide's Draft 2: lessons, *Moved from the lane (S646)*.

## Moved from the lane (S651 checkpoint)

Verbatim from `docs/reference/lanes/library.md`, replaced when #3294 built the Veteran map's public header (S651).

- **NEXT (S650 UI pass): the public veteran map carries no public header.** `veteran-sprint-map/ca_cpl_map_selfcontained.html`
  has no `cpl-public-header` block, no Links and no Light or Dark words (it follows `cpl_theme` only); the Fact Sheet has
  none either. The fix belongs in `build_selfcontained.py`, not the HTML (`--check` in `scripts/check_generated.sh`): take
  the header's markup and its 25px lengths, hidden under `?embed=1` so COBI's Military Partnerships iframe stays one
  column, and loading nothing from another host (the page is self-contained: logos as data URIs, as `apply.py` writes them).
  The same pass raised the map's own control floors to 25px and the directory's CPL page link to its 44px row.

## Moved from the lane (S653b)

The Fact Sheet took the public header and the Veteran map its 480px logos (#3333, 2026-11-14); the lane's text as it stood moved here verbatim.

From the *One queue check* bullet: Open (#3227's review):
  a comment in `cpl-chat-deploy.yml` names only `group_queue.mjs`.

- **The Veteran map carries the public header (S651, #3294 merged `f0339e38` about 10:10Z 2026-11-14).** Built in
  `build_selfcontained.py` (logos as data URIs, the header's 25px lengths), hidden under `?embed=1` (absent from the
  accessibility tree and the tab order), so COBI's Military Partnerships iframe stays one column; `npm run a11y` passes
  light, dark and embed; a second reader served it and found nothing broken. Guard `tests/veteran_map_public_header.test.js`.
  **NEXT (minor):** the two embedded logos are 1115px copies (480px copies would cut about 55 KB); a public HTML comment
  names the vault path; a theme choice on the public map sets `cpl_theme` for the whole github.io origin, COBI included
  (the existing design). The Fact Sheet still has no header. The record as it stood: lessons, *Moved from the lane (S651 checkpoint)*.

- **Create is one form** (Sam, 2026-11-06: *"it opens up a secondary view and process after clicking start. need to
  simplify and clean this up"*): a new piece's working title and your name sit in the panel, the rest of the old brief
  folds under *More about it (optional)*, and Start saves the Requested record and opens its card with the brief. No
  second form. The kind the instructions name first wins (his noncredit visual had read as a Document). A new piece
  drafts on its card with Draft it now (2026-11-10, above).

- **A draft read off Pages drops its version stamps (2026-11-11, #3097):** Pages serves local scripts as
  `x.js?v=<hash>`; the starter and a public page are read from Pages, so the first card-published piece carried the
  stamp into the repo and `library_pages.test.js` failed on `main`. `unstamp` in `apply_edits.mjs` and
  `library_publish.py`. That test also lets MAP's two office addresses stand as help links (`OFFICE_ADDRESSES`).

From the *Veteran map and the Fact Sheet* bullet, when the Fact Sheet's logo was settled (#3342), these phrases moved
here verbatim: "(`sierra/cpl-initiative-logo-navy-480.png`, `sierra/cpl-initiative-logo-480.png`; 225,221 to 166,896 bytes)"; "and no public comment names the vault path"; "(no generator writes it)"; "its `--cplh-*` roles map onto `factsheet.css` `:root`;".

## Moved from the lane (S653b, T9)

Moved verbatim from `docs/reference/lanes/library.md` on 2026-11-14 to keep the lane under 20,000 bytes.

✅ **③ Remediation in the browser is built (S509):** a dropped .pptx or .docx read here by `library_remediate.js` over the vendored `jszip.min.js`, *Fixed for you* and *Needs you*, *Remediate and download*, and *Draft from the picture* through `alt-text-draft`. The full record moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S517)*.

✅ **④ A deck's contrast (S510) and ⑤ a Word document's (S511) are checked:** each text run's color against the fill it sits on, one *Needs you* item per color pair with the nearest passing color of the same hue as the fix. The full record moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S512)*.

## Moved from the lane (S667 checkpoint)

Verbatim from `docs/reference/lanes/library.md` (links rewritten for this folder):

✅ **Any file, and a new piece drafted on its card** (Sam, 2026-11-10, #3077: one reader `readWords`, drop targets, Google links, Draft it now, Publish it; tests `library_any_file`, `library`, `library_publish_test.py`): moved verbatim to the lessons, *Moved from the lane (SkyWhirlpool, 2026-11-11)*.

✅ **⑥ to ⑰ are built** (S512 to S576: Word headers and text boxes, PDFs, workbooks, charts, drafting first, slide titles and scripts, every draft applied, Finish remediation, last modified first and the draft's version named). Their records moved verbatim to [`docs/library_lessons.md`](library_lessons.md), *Moved from the lane (S577)*.

## Moved from the lane (S669)

- **Publish now (S642, #3171 `3ac95dab`):** edge function `library-publish-now`, reviewer session only, `busy_behind`
  when another `daily-dashboard` group run waits; deployed 17:19Z (*as reported*). Sam presses it first.
- **One queue check (S643, #3184 `1ee58637`):** `docket-process` and `library-publish-now` import
  `_shared/group_queue.mjs`. **DECIDED (the S643 conductor; `d-docket-shared-queue-check-s643`):** merged. **RULED: Sam said deploy both** (13:11Z 2026-11-13, [Open Asks Sheet 186](https://claude.ai/artifact/XFkUDiDttRRAPmYaUxLCrt) card 4).
  **DEPLOYED (S648, from `main`, `cpl-chat-deploy.yml` `confirm=DEPLOY`, each with its smoke, *as reported*):**
  `docket-process` run 43469609500, then `library-publish-now` run 43469887510, both success. The SHARED CODE comment in `cpl-chat-deploy.yml` already named both shared files (S653b): closed, no change.

## Moved from the lane (S683 Library side job)

Moved verbatim from `docs/reference/lanes/library.md` on 2026-11-19 to keep the lane under 20,000 bytes (links as they
stood in the lane).

✅ **A duplicate is a warning, never a refusal (COBIx relaying Sam, 2026-11-18; DECIDED
`d-library-duplicate-is-a-warning`).** Ashley Mooney's *Foothill College Sheet Metal CPL Opportunities*
(Apprenticeship Sprint) was refused at Start because Foothill's CPL Opportunity pair existed. A college visual now
writes the pair only with no working title of its own or the pair's own title; one with its own title is a Requested
piece under its own `slugFor` slug. A piece is a duplicate only when its working title and occasion both match a
live record (the pair's fixed slugs always count), and then Start offers three choices: open it, add this as a new
version of it, or start a separate piece anyway under its own slug. `library.js` `duplicateOf`/`askDuplicate`;
`tests/library.test.js` (11e).

✅ **Start drafts at once; the drafter reads COBI's college data (Sam with Ashley, 2026-11-18; DECIDED
`d-library-start-drafts-and-reads-cobi-data`).** Start on a new piece that can draft opens its card beside the list
and calls library-revise-draft with no Draft it now press (`draftOnStart`). A new piece whose draft came back with no
change offers **Change what you asked** and opens the draft it builds on. A piece that drafts on its card offers no
File it beside the card and no File a new version (the In development list keeps File it for a session-made piece).
The drafter adds a reference block for each college a request names: its MAP landing page
(`map_college_contacts.landing_page_url`), its CPL Opportunity page, and the exhibits MAP names it the owner of, with
MAP IDs, as a head start for exact names, never a filter (`reference_data.mjs`). **Sam's rulings (COBIx on #3527, 2:42,
2:44 and 3:03 PM PT):** a button opens the college's landing page, never the MAP dashboard; the landing page shows only
articulated courses, so the drafter checks no articulation; a college with no landing page on file is said so, with no
fallback link; the piece tells the student to choose the exhibit by MAP's exact name under Possible Qualifications.
**Waiting on MAP:** Sam asked Malone and Pedro for `?Exhibit=<MAP ID>` on the landing-page template; when it ships,
`landingButton` is the one line that changes, and no parameter is added before then. **Full read access (Sam's rulings, relayed by COBIx on #3527, 2026-11-18):** the model reads any COBI table
(PostgREST GET with the caller's credential) and any published file through three tools (`cobi_data.mjs`); staff
names, titles and work emails are not filtered; the one student-data rule is that a student count under 10 for a
category shows as `<10`, applied to every read result and to the finished draft's text, with a prompt rule against a
total that backs a hidden count out. The count rule touches count-shaped people fields only (never units, credits or
hours), and on a revision it runs on each edit's new text, so every rewrite shows in What changed.

- **Sam's test of pictures passed (2026-11-11):** request `71931018` drafted with its five MAP screens under their
  steps, he ruled *"the addresses are OK"* on slide 4's two screens, and it published as Version 1 with
  `img/1.webp` to `img/5.webp` (library-publish run 42940831782; read back live). **NEXT 0:** his List publicly, and
  the link from the public funding dashboard that his brief asks for.
- **Changes after the first draft (Sam, 2026-11-11, S635):** *"there doesn't appear to be any way to add new instructions
  when I click edit in the library side bar"*. A new piece's ready draft offered Open, Publish it and Draft it again, and
  no box. Now **Ask for changes** opens the card's box; `library-revise-draft` edits that draft (`regen.based_on_draft`,
  `new_piece` kept for the publisher), the piece's documents stay on the record, the card counts Draft 2, 3, and
  *Start over from the brief* sits in the box (it replaces Draft it again). Test: `library_any_file` E2.

## 2026-11-19: new pieces from a college visual, and the drafter's data (S683 Library side job)

COBIx's four probe rounds on the under-10 rule each found a pattern the last fix missed (unit fields, labels, whole-page
rewrites, lists and ranges, a singular label's `and`); every probe string is a test in
`tests/library_revise_draft.test.js` G1 to G7. Pattern rules over prose need a reviewer who probes adversarially.

## Moved from the lane (S686 light checkpoint)

✅ **Start a piece is built** (2026-10-06, as mockup version 2 shows it). The brief form
(kind, now including spreadsheet; working title; occasion; needed by; for; what it must
say; sources; length or template) saves a record with status `requested` and the brief in
one `brief` jsonb column (migration `cpl_library_start_a_piece`). **In development** sits
above the register and holds every Requested record, and every briefed record still at
Draft, at its step of four (Requested, Draft, Approved, Presented). Approval moves a piece
into the register. A Requested record never counts as Not filed, because it has nothing to
file yet. *Copy the brief* gives the whole paste for a new session: the ask, the
`scripts/library_file.py` command for that record, and what a good result looks like.
**File it** sits on the In development card: filing a Requested piece moves it to Draft, and a record with no made-on date takes the day it is filed, or the day Edit moves it past Requested (2026-10-27, after the Workplan Update reached Approved through Edit and sorted last, undated). Sam's routine reads Requested records as queue items (step 6 of *At the start* in
[`scheduled_sessions`](../scheduled_sessions.md)). The versions table shows the time
each version was filed (`filed_at`, call 8).

## S735 SkyAlvord (2026-11-25): a piece made in a session waits on its own Pages address

Adult Education CPL Starting Points was made as a Claude artifact, copied to `library/adult-ed-cpl-starting-points/`
with `scripts/library_page.py`, and filed while its record's url still named claude.ai. Three things followed:

- **The check run plans only a record whose url is its own Pages copy** (`on_pages` in `scripts/library_check.py`).
  With the claude.ai url the piece got no check row and the card showed no progress, so it looked stuck. The fix was
  the record's url, moved by a guarded update with its rollback beside the receipt. The lesson: when a session copies a
  piece to Pages, the record's url moves in the same PR.
- **Publish now shows only on a card with an approved card-drafted revision.** A piece built outside the card never
  sees it; its listing is the run's after a passing check, and the run lists only a piece with a public summary.
- **Sam asked for the summary to fill itself:** *"can you have library auto add a summary I can edit so if I forget and
  click publish, we'll still have a summary?"*; and for the sidebar: *"the libraries sidebar should be same height as
  the listview and use same font type and size. height should be optimized to window hight"*. A worker drafted both, with
  the top Publish button's form drawn in sight for an uncertified piece, in #3865.
- **A page under `library/` carries the vault's canonical header** (`public-header/apply.py --tracker-logos
  ../../sierra/`); the Catalog's adapted copy fails `tests/library_pages.test.js`.
- **A session cannot write a public field.** A migration setting the piece's `public_summary` was refused by
  `cpl_library_guard_public` (run 45719960204: *"Listing in the public library needs the team phrase or a reviewer
  sign-in"*), the service role included, and was withdrawn from #3864. Public fields change only through
  `cpl_library_set_public()` from the card; the summary waits on a person's press of Publish to Public Library.

## S736 SkyBrant (2026-11-26 to 11-27): the publish fixes, the 3-hour check and a first check that failed

- **The check runs every three hours.** `library-publish.yml` fires on cron `41 */3 * * *` UTC, so a piece that has
  just moved to its Pages address can wait up to three hours for its check row. The card now shows the steps, a bar and
  the next run's time, so a wait reads as a wait (`f-library-check-runs-every-3h-s736`; #3865).
- **A timer keeps a jsdom shard alive.** A `setInterval` the card starts for its countdown kept one CI test shard from
  exiting, and the shard hung; #3865 carries a jsdom timer guard for it
  (`p-setinterval-keeps-jsdom-test-shard-alive-s736`).
- **A page's first check can fail, and the card must say so.** Adult Ed CPL Starting Points looked finished and failed
  its first check with 19 findings (target size, the eyebrow's contrast, the column grip's aria). #3868 fixed them and
  the re-check passed at 01:13Z 2026-11-26 with 0. Read the check row before calling a piece done.
- **Sam's asks:** the top Publish opens the form, the public summary is prefilled, the sidebar matches the list, a
  waiting piece offers *Add its public summary*, and *File a new version* is gone (*"the file feature is not needed"*).
  The summary itself is still his to press: a session cannot write a public field.

## S744 SkyCurlew (2026-11-27): the exhibit deep link and the Cable Splicer flyer

- **Verify a MAP behavior live and read its bundle before building on a report of it.** Pedro's word (relayed by COBIx)
  was that the landing page takes the exhibit in the address. Live, `?Exhibit=<code>` fills the page's search box and
  lists that exhibit's courses; Possible Qualifications stays unpicked. MAP's own bundle gave the rest: each
  comma-separated value must match `^[A-Za-z0-9]+(?:-[A-Za-z0-9]+){2,}$`, at most 10, or the page drops the whole
  parameter; `Exhibit` or `exhibit`; no course parameter; a numeric `map_id`, a course code or a title does nothing.
  The KB note: `docs/kb-notes/reference-map-landing-page-exhibit-parameter.md` (`f-map-landing-exhibit-param-pattern-s744`).
- **#3909 (`3ef5933a`).** `reference_data.mjs` `landingButton`/`exhibitParam` keep only passing codes; the pick
  instruction is gone; the drafter is told in `cobi_data.mjs`. Codes MAP refuses: Chaffey MAPICI-BP&C-1-001, Laney
  MAPICI-E&ET-1-001, Modesto Junior MAPICI-E3S--1-001, Cerritos MAPCXA-E&R-1-001 (renamed, they would work).
- **The Cable Splicer flyer** (`cable-splicer-cpl-opportunities-mwmo31a1`) predates the link, so its five buttons open
  bare landing pages. The re-point is *Revise* on the card, Sam's press; a session cannot call the revise function. The
  expected buttons are in the lane. No record exists for "Foothill Sheet Metal", which Sam named.

## S753 SkyAuk (2026-11-29): noncredit and ROPs on Adult Education CPL Starting Points

Kathy asked, through Sam, for noncredit and ROPs on the page. #3970 (`d6e66e33`) added 422 college noncredit rows (419
programs at 81 colleges), a segment field (`ae`, `rop`, `nc`) with a "Pick who teaches it" filter, the CPL chip with
the MAP pointer, and split credentials (68 in all). The check passed at 01:45Z (run 46212552579, 0 findings). The
listing waits on Sam's press for the public summary and the record title.

- **The published copy can outrun its source, and when it does, say so.** The S735 build of 58 credentials was
  published to `library/` but never reached the vault, whose `build_data.py`/`build_page.py` still make the
  33-credential first version. S753 built on the published data and recorded that the published copy is now the
  source (CPLBrain#884). A rebuild from the vault scripts alone would have gone back to the first version silently.
- **A combined credential pairs the wrong exhibit.** With CompTIA or OSHA as one credential, a program for one named
  credential pairs with an exhibit for another. Split a family by the named credential (CompTIA A+, Network+,
  Security+, Tech+; OSHA 10 and 30; food protection manager and food handler card; water and wastewater operator; AWS
  and LA City welding) and keep a "not named" row for programs that name only the family. ASE and Microsoft Office
  stay whole.
- **Hero figures are static text.** The page's top figures are written into the HTML at build time, so a data change
  leaves them stating the old counts. Recompute them in the same build as the data, then read them against the rows.
- **Batch label edits into one push.** Sam's label edits came as comments on the preview, one or two at a time. Each
  push restarts about 12 minutes of CI, so collect a round of comments and push them together.
- **Noncredit subject titles do not join yet.** `kb/status/noncredit_subject_titles.json` is keyed by college and
  course subject, and the page lists programs; the join needs a noncredit program-to-course link. ROP coverage is
  partial: only the 14 ROPs and county offices that report through CAEP.

## Moved from the lane (S753 checkpoint)

**LIVE (#3909, S744): a Library button opens the landing page on its exhibit.** MAP's landing page takes
`?Exhibit=<MAP ID>` (Pedro, relayed by COBIx, 2026-11-27; `f-map-landing-exhibit-param-pattern-s744`): the code fills the page's search box and lists that exhibit's
courses; Possible Qualifications stays unpicked. `reference_data.mjs` `landingButton`/`exhibitParam` pass only codes
MAP accepts (the pattern and its limits: [`reference-map-landing-page-exhibit-parameter`](kb-notes/reference-map-landing-page-exhibit-parameter.md));
the pick instruction is gone and the drafter is told in `cobi_data.mjs`. Four codes MAP itself refuses (Chaffey
MAPICI-BP&C-1-001, Laney MAPICI-E&ET-1-001, Modesto Junior MAPICI-E3S--1-001, Cerritos MAPCXA-E&R-1-001) open the page
alone; renamed, they would work, which is worth passing to Pedro. Cerritos's landing slug on file is `/www.cerritos.edu`.

## S780 SkyMarten (2026-12-07 to 12-08): the Innovation Showcase pages and their Library records

- **What shipped.** #4332 put two pages in the public Library for the CCCCO Innovation Showcase (Dec 8):
  `library/cpl-innovation-showcase/` and `library/my-cpl-story/` (37 stories, self-hosted Caladea), built by
  `scripts/innovation_showcase/build.py` with a `--check` mode. #4333 carried COBIx's dash and fact-sheet patches;
  #4334 the follow-ups; #4337 the records.
- **Read every figure at build time.** The page figures come from `live_metrics.json`, `kpi_history.json`,
  `veteran_jst.json`, `fact_sheet_metrics.json` and the Commons statewide block. The programs-with-CPL figure comes
  from the dash card's own call (`pathways_with_cpl.compute()`, 2,663 of 20,352 current programs), so the two never
  disagree. The 22,335 harvested count belongs in the sentence about collecting catalogs, a different base. Sam asked to
  leave the count to COBIx, then put it back in #4334 when COBIx could not correct it on its side.
- **A public page that is not the public header must not use its class.** `tests/public_library.test.js` treats any
  `class="cplh"` page as carrying the public header; the showcase's own header is `sc-head`.
- **A migration that writes rows declares them.** The records took three files. v1 failed on
  `cpl_memory_summary_check` (summary at most 400 characters; the long text goes in `detail`). v2 passed every lint
  and rolled back at apply: the runner's safety nets refuse a write to a table that no `-- declared-rows:` header
  names. v3 declares `public.cpl_library 2 max` and `public.cpl_memory 2 max`. #4339 adds the lint that fails a
  writing migration with no header, so the third failure cannot recur. The first apply also raced GitHub linking the
  merge commit to its PR; one re-run cleared it.
- **a11y on a story slideshow.** A ghosted name failed at 2.92:1 until its opacity rose to .55; a gold star at 1.86:1
  became an SVG star with a navy stroke; decorative signature masks carried text that read at 1:1 and lost it;
  Prev and Next need a `targetSizeExempt` entry, since the slide itself is the equivalent control.

## S783 (SkyHeron, 2026-12-08): part B merged

- **Retired from the lane:** "the Replace engineering starts from `main`". S782 shipped it (#4384, Replace with a new
  version, Version history and Restore); its apply, #4387, adds four functions and writes no rows. The Funding in
  Motion swap stays Sam's press.

## S786 (SkyFalcon, Sam's session, 2026-12-09): sign-in, the showcase check, the ELL v2 draft

- **#4441:** a reviewer's magic-link sign-in opens the Library without the team phrase (COBIx's #4417). The lock for a
  signed-in person who is not a reviewer is COBIx's non-blocking follow-up; the lock text should name sign-in.
- **#4442:** `scripts/library_check.py` finds a showcase record's page from its url, in the showcase folder only, and
  checks 24px minimum targets (#4415). The library-publish globs are a follow-up.
- **#4440:** the Cerritos showcase Rev 52. The record's public summary and Publish are Sam's press.
- **#4457 (cleared, open):** the ELL Healthcare Pathways v2 draft; its receipt
  `kb/receipts/library_ell_hp_v2_draft_2026-12-09.sql` runs after the merge. CPLBrain #951: the ELL `make_brief.py`
  reads the adult-ed page's `caep_core.json`.

## S789 (SkyKestrel, Sam's session, 2026-12-10): upload only, Supabase Storage, and #4456

- **Sam decided the Library takes uploaded files only** (*"i'm thinking about eliminating using links because of not
  knowing until you try to draft a doc that the link is not usable"*; on Storage: *"sounds good and supabase is a good
  call!"*, *"this will make the ui simpler as well"*). Files go to a private bucket `cpl-library` with Download on every
  record; the SharePoint home of Oct 8 is superseded (moved verbatim to `library_lessons_archive_3`, *Moved from the
  lane (S789 checkpoint)*). #4504 recorded it; COBIx's note on #4504: step (4) keeps the one link kind left, a page
  the Library itself hosts.
- **Made for offers Student/Community** (#4502, migrate run 48569641857; live constraint verified).
- **#4507 merged** (`d2f0f1bc`) builds #4456: *Make the draft* works for suffixed slugs through a pure
  `page_url.mjs`, a failed draft never goes to a session, one primary button per step, titles open the piece, *Open*
  reads *Details*, Replace wording. `library-revise-draft` needs a `cpl-chat-deploy.yml` dispatch before it is live.
- **The redesign's build order** (agreed with Sam): #4456, the wash and buttons, full-width bottom sections,
  upload-only storage, the hero (after COBIx commits its framing table, fill images and mock boards; asked on #4501),
  topic chips (a new shared table, governance entry first).
- **a11y on #4507's head:** every Library view passes; two failures outside the diff stand: the dashboard's dark
  `p.kpi-trends-fn` at 2.21:1 and the public Fact Sheet.
- Lesson: a link that fails only when a draft tries to read it is a late failure; taking the file at the drop moves
  the check to the moment a person can fix it.

## S791 (SkyWren, Sam's session, 2026-12-10): drafting whole, the earlier-draft route, the bucket

- **A request field can silently pick the path (#4543).** A new piece whose request named an earlier draft (`regen.based_on_draft`) went down the edit path and was refused as "edit 3 is too long"; COBIx traced it on #4523. Every new piece now routes to `draftNew` (plan, parts, assemble). Lesson: route on what the card asked for, never on an optional field's presence.
- **A function change is not live until its deploy runs.** S791's `cpl-chat-deploy.yml` dispatch was denied by the permission check; the fix waits on COBIx or Sam. Record a denied deploy on the lane as NEXT; never route around it.
- **Upload-only step 1 (#4531):** the private `cpl-library` bucket with read, add and change policies and no delete; the governance map dismisses `bucket:cpl-library` with its reason (Rule 10 a3).
- **#4501 piece 1 (#4546, merged 23:51Z):** the blue wash and one filled button per step on Add.
- Lane state: [`library`](reference/lanes/library.md); retired lane text: `library_lessons_archive_3.md`, *Moved from the lane (S792 checkpoint)*.

## S796n (night run, 2026-12-12): a card request sat three days; the ELL v3 draft

- **Sam's revise request on ELL Healthcare Pathways (Dec 9, 18:38 UTC) had no draft and no hunt row until Dec 12.** Step 6's second query listed it each night beside three older rows that already carry a `ready_at`, so it read as part of a standing list. Lesson: in that query's result, a row whose `regen` has a `requested_at` and no `ready_at` is open work; read that pair first, and a request a firing cannot work becomes a hunt row that night.
- **Version 3 draft (#4628):** one line at the top links Adult Education and Noncredit CPL Starting Points and Noncredit to Credit, at the addresses Sam gave. A rebuild reads MAP as it stands, so 31 other lines moved with the data (nursing assistant: 7 exhibits at 5 colleges, where Version 2 read 4 at 4). Say so on the version row.
- **The record update is a migration now (#4629),** since database writes go through `kb/migrations` (Sam, 2026-12-10): a guarded UPDATE declared as 1 row, applied by its own `.apply` PR. The page PR stays low-risk and merges first.
- Lane state: [`library`](reference/lanes/library.md), *Next*.

## S797 (SkyHeron, Sam's session, 2026-12-12): a picture's size on the page, and the phone hero crops

- **Resize needed a column, not a draft write.** No browser path writes a draft's HTML, so a picture's size lives on its record: `cpl_library_pictures.shown_pct` (null, 25, 50, 75 or 100; #4655, high-risk, COBIx No blockers, applied, the constraint read back), and the publish step applies it to the draft and the published page alike (`size_pictures` in `scripts/library_publish.py`, #4656). Lesson: when a person wants to change how a generated page looks, store the choice beside the record the generator reads, and let the next build carry it.
- **The migration and the feature split into two PRs** (#4655 high-risk, #4656 low-risk), so the slider waited only for the column it reads, never for a second review.
- **A frame table now has two readers.** `HERO_FRAME` in `library.js` (the four phone crops fixed in #4658: April 40%, Matthew H 16%, Connor 28%, Joey 12%) also frames the funding page's story hero (#4659), and `tests/funding_story_hero.test.js` fails when the two copies differ. Fix a crop in `library.js` first.
- Lane state: [`library`](reference/lanes/library.md).

## S798 SkyPlover (2026-12-12): every hero photo checked for a face under the mark

- **Check each photo with the real page and the real mark, not by eye on a list.** The method: serve the funding page locally with reduced motion, make each slide active in turn at 1280px, screenshot the photo half of the hero, put the shots on contact sheets, then try three `dy` values on each photo that failed. Eight of 37 had a mouth or chin under the mark (#4664). Raising `dy` moves the face up in the curve; past about 90% the top of the head goes.
- `HERO_FRAME` (Library) and `FRAME` (funding hero) change together. `tests/funding_story_hero.test.js` holds them equal.
- Lane state: [`library`](reference/lanes/library.md).

## S800 SkyWren (Sam's session, 2026-12-12): the My CPL Stories manager mock

- **A mock answers ownership before it answers design.** The S799 handoff said Sam had ruled a hold on the stories work; Sam: *"i don't recall ruling on that"*. The claim was wrong, and no `cpl_memory` row backed it. Lesson: a handoff's "Sam ruled" needs his words or a row; without either it reads as unverified. Sam settled ownership in session: *"kristen will be the one primarily using it but not necessarily owner; you can list me as owner."*
- **Names have one authority order.** *"always go with the map website spelling as most authoritative, then the ppt."* Two records already disagree with their MAP website card (Matthew H. reads "Matthew M.", John R. reads "John N."); both are flagged Needs a look rather than renamed.
- **A team-only signal never leaves the team view.** The feature rating is a number 1 to 5 (Valencia is 5): *"the stars should never be shown to the public. in fact, change the stars to just numbers 1-5 keeping the same level of focus function."*
- **Student PII is Sam's line.** The public permission page mock collects names and releases, so it stays in the team library with the manager mock: *"good point on the pii. that's a line i have to think about crossing."* Any build of either waits on that decision; the release wording also needs the Chancellor's Office's review.
- **Ten students have no deck story** (valencia, jorge, santiagojr, santiagosr, matthewh, darrell, mauricio, johnr, jason, joey); the mock's Generate long story fills their Full story. Transfer institution, training agency and credential issuer are read from the story text until MAP exhibits are linked.
- Record `my-cpl-stories-manager-mock` (draft, seen by the team, `added_by` `library-s800@bot`; undo: delete where `added_by='library-s800@bot'`). Mock: https://claude.ai/artifact/KpVy7wMJdSxKuZJCKNN1J1. Source: `CPLBrain/04-projects/cpl-initiative/my-cpl-stories/` (CPLBrain#984, #985).
- Lane state: [`library`](reference/lanes/library.md).

## S801 SkyHeron (Sam's session, 2026-12-12): My CPL Stories becomes a tab; Start loses its stand-alone Remediate

- **Sam's rulings, in session.** The manager: *"add it as a cobi view accessible from the side menu to team phrase on majic link only"*. The PII: *"gray out the pii collecting fields so we can't store data there yet (full name, email)"*. The name spelling: *"Keep Garet"* (the MAP website spelling stands; every funding-page story name matched the MAP website). Start: *"i wanted to eliminate the the stand alone remediate choice and have all materials remediated as a part of the procedure. if user wants to keep the current format and just remediate, they should be able to pick keep original file type."* Titles prefill from the upload's name.
- **A check constraint is the cheapest PII guard.** `cpl_stories` refuses a `display_name` that is more than a first name and a last initial (a suffix such as ", Jr." allowed) and any email anywhere in a row (#4676, applied by #4683, run 49038800406; live 34 columns, 0 rows). The guard sits in the table, so no tab, seed or later session can store what Sam held.
- **The constraint did not reach free text.** COBIx blocked the seed (#4677) for 8 full student names inside `full_story`, a field the name check never reads. The fix used each story's published form and made the seed builder refuse a surname; COBIx cleared 350b3fd9. Lesson: a guard on one column says nothing about prose columns that quote the same person; check the builder's output, not only the schema.
- **Split the seed from the table and the tab.** The schema (#4676), its `.apply` (#4683), the seed (#4677, cohort `cpl-stories-s801@bot`) and the tab (#4679) each cleared its own gate; the high-risk seed review did not hold the low-risk tab.
- **Two mock cards were mislinked** (matthewh and johnr pointed at other students' MAP cards) and are unlinked (CPLBrain#989). A link to a person's page is checked against the name on that page before it ships.
- **Library #4680 (merged):** Start with an uploaded doc no longer forces the college pair; Chancellor's Office, CCCCO or statewide under College reads as Made for Chancellor's Office; errors show beside Start; the purpose is remembered per file; stand-alone *Remediate this file* gave way to Kind *Keep the original file type*.
- **In flight at the checkpoint:** Sam's Library list (items 1 to 15 less 13) on `claude/s801-library-fixes-batch` and `claude/s801-library-schema`. Item 13 (long verbatim documents in Sierra) is advice awaiting his OK: keep `SIERRA_MAX` at 34,000 and split by the document's own headings into per-section reads, words unchanged.

## S802 SkyPhalarope (Sam's session, 2026-12-12 to 12-13): Sheet 201, the long-document split, stories v2

- **Open Asks Sheet 201** (https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz; vault CPLBrain#991 merged). Card 1, the
  funding rewording: *"leave"*, so the text colleges read stays. Card 2, Library item 13: *"split"*.
- **The split lives on Sierra's read, never in the Library (#4688).** One document stays one record; cpl-chat's
  `libraryParts` splits a long verbatim document by its own headings into per-section reads, words unchanged, and
  `library-revise-draft`'s `withContents` adds a contents list. `SIERRA_MAX` stays 34,000. Both Edge Functions deployed
  from `main` (runs 49045050298 and 49045048248); cpl-chat's smoke failed 7v on "COCI", the same failure as 2026-12-09,
  so it is the Sierra lane's, not the split's.
- **The fifteen fixes landed as two PRs** (#4686 the UI, #4687 the schema with Seen by All Colleges and `template_use`,
  migration applied and read back live). The high-risk schema review never held the UI.
- **My CPL Stories:** the seed's `.apply` (#4691) put 37 stories live (count read at 00:39Z). Manager v2 (#4693) built
  Sam's nine asks in one PR; COBIx cleared it, and it waits only on a green `main`. A 50 MB deck is over the Drive
  connector's 10 MB limit, so the import reads the .pptx in the browser and Sam drops it himself.
- **A host on the allowlist is not a fetch the session may make:** both landing-page hosts were added to the
  environment and the session's auto-mode check still refused the logo fetch. Logo collection stays open.

## S805 SkyDunlin (Sam's session, 2026-12-13): capturing a COBI view, the Details form, Delete

- **A capture runs COBI's own code, never a redraw.** `scripts/cobi_snapshot.js` (#4739) loads the real tab headless
  and saves each named step (`scripts/cobi_snapshot_views.json`) as a PNG and a static HTML copy. `--fixtures DIR`
  answers Supabase reads from JSON a session read live through the MCP (writes never sent, other hosts blocked);
  `--live` runs on Sam's computer with `COBI_TEAM_PASS`, never written to disk. Pitfall: in cloud every fixture passes
  through the model's context, so each new view costs context; prefer `--live` on Sam's machine for big views.
- **Output is team-only.** `.cobi-snapshot/` is gitignored; a capture holds live records and is never committed.
  Published captures are private claude.ai artifacts (static, buttons inert).
- **Cloud setup:** `COBI_CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` when the installed Playwright has
  no browser (#4740); `npm install --no-save` before the Library jsdom tests (no lockfile, so `npm ci` fails).
- **A marked screenshot is a brief.** Sam marked up the Details form and asked to *"clean up the interface without me
  detailing nearly 100 changes"*; #4740 read the marks as a pattern (labels above fields, one grid, fold the empty)
  rather than a list of edits.
- **Delete and Take off are two acts.** Delete unlists first through `cpl_library_set_public()`, then sets
  `retired_at`, and #4741's publish run removes the public folder; Take off only unlists and removes no page. COBIx's
  follow-ups on #4741: a guarded `remove_phase()`, a paged live-record read, and help text that a restored record does
  not restore its page.
- **The next step is a real button** (#4742): the one action that moves a piece forward is filled; every other control
  stays an underlined word.

## S806 SkyKnot (Sam's session, 2026-12-13 to 14): the Team Library mock rulings, the draft writer's quiz and as-written flags

- **A mock settles a dozen rulings in one sitting.** Sam reacted to two claude.ai mocks (proposed,
  https://claude.ai/artifact/Cw2souqF3JmRFuaGxE3CL8; before and after,
  https://claude.ai/artifact/1z2TUYyn1fQYP3r9Lh2uNT; linked on #4744) and ruled on the hero, the organization picker,
  the list, the sidebar, the tracker, the Details form, the bottom draft section, the team-only lock and the
  accessibility labels. The rulings are in the lane's *S806* block and four `cpl_memory` rows; no code shipped from
  them yet, and the build queue is four PRs, each with before and after captures from `scripts/cobi_snapshot.js`.
- **A draft lives below the list, not in a bar.** Sam wanted the sidebar to stay full height beside the draft, so the
  draft is a bottom section inside the list's column and the list shrinks; a page-wide bottom bar would have run under
  the sidebar.
- **"Certified" needs a second person.** An automated axe-core pass is a check, never a certification: the label says
  a person has not yet reviewed it until someone other than the maker works the five-point checklist. The Public gate
  stays the automated pass, so certification never blocks a listing.
- **A lock a person sets needs a server refusal.** Hiding the publish buttons for a team-only piece is the UI half;
  the publish run and Publish now must refuse too, and the record keeps who set it and when. Existing pieces read Yes,
  so the lock ships as its own migration PR.
- **Flags on a request ride the jsonb already there (#4747).** `quiz` and `as_written` live in the draft request and
  the record's `regen`, so no migration; the card's flag wins over a brief's wording, and a brief saying "verbatim" or
  "stay as written" also turns `as_written` on.
- **Escaping twice shows as `&amp;amp;`.** The writer escaped text that was already escaped; `decodeText` in
  `sierra_text.mjs` and an `esc` in `new_page.mjs` that decodes first fixed it. Decode once at the boundary, escape
  once at output.
- **A shared class name leaks styles.** The contents list's h3 entries carried `class="sub"`, the hero subtitle's
  class, so they rendered as subtitles; the hero's class became `cpl-contents-sub`.
- **One chip, added at publish.** A draft carries no Ask Sierra chip; `library_publish.py --write` adds one through
  `library_page.with_sierra()`, and `build()` strips any copy first, so a republish never stacks two.
- **`about:srcdoc` in a copied link** comes from an in-page anchor clicked inside the sandboxed srcdoc frame; the
  open-piece PR intercepts `#id` clicks there. Copy link itself worked.


## S807 SkyPlover (2026-12-14): one bug, five copies

COBIx's note on #4747 named `String.fromCodePoint` throwing past U+10FFFF in two decoders. #4756 fixed those two, and
COBIx's review found two more; a `git grep fromCodePoint` over shipped code found a fifth pair in `library.js`. #4757
put one guard in each copy and one test (`library_split_long_verbatim` R) that fails if any single file is reverted.
Lesson: when a review names a bug pattern, sweep the repo for the pattern before closing it, and pin each copy in one
test so a later edit to any one shows. Also: two parallel PRs on one test file (#4745, #4747) each appended a block at
the same spot; the merge keeps both, in order.

## S807 SkyPlover, full checkpoint (2026-12-14): the open piece, the team-only lock, the accessibility line

- **A lock belongs in the database, not the button.** #4762 put the team-only rule in a trigger
  (`cpl_library_team_only()`), so every writer (COBI, the publish run, the check run, a session's SQL) meets the same
  refusal; #4763 only hides the controls and shows PostgREST's message when a write is refused. Reading the ruling
  against the code changed its scope: both publish buttons put a page on Pages, so No blocks Internal as well as
  Public. A page already on Pages keeps its address after No until Delete removes it.
- **A docstring can make a PR high-risk.** #4763 was UI work, but its one line in `scripts/library_publish.py` put it on
  `HIGH_RISK_PATHS`, so it waited for COBIx. Keep a UI PR's edits out of the publish scripts when the change can wait.
- **A shared component's limits are part of its contract.** `CPL_COMMONS_SUBJECTS.sidebar` has a 360px minimum; the
  ruling asked for 320px, so #4761 drew its own small grip rather than bend the shared one.
- **A sandboxed srcdoc frame needs its anchors handled from outside.** Without `allow-same-origin` a contents link
  inside the draft navigated the frame to `about:srcdoc#id`, which is the address Copy link once picked up; #4761
  injects a click handler into the srcdoc that scrolls within the frame.
- **An accessibility line on a folder the check run skips** needs the same engine and stamp, not a second one:
  `scripts/library_a11y_line.py` wraps `library_check.py`'s and labels the result automated-only (#4764).
- **PITFALL: a handoff with a `Spend:` line needs `python3 kb/_build_spend_daily.py --sessions-only` in the same PR.**
  #4760 went red on the `fast` job's STALE line until that rebuild was committed.
- **A red `main` holds even a green PR's `fast` job:** #4765 fails only on `tests/priority_job_rulings.test.js`, which
  fails on `main` too (signin on Sam's list with eleven colleges and no `job_ruling` entry). Fix `main` first
  (`fixes-main`), then the queue moves.

## S808 SkyAvocet (2026-12-14, Sam driving)

**A model-written contents list collides with the link gate.** Module 4.1's draft was refused because the model wrote
its own list of `#heading` links and the new-page allowlist took only https: and mailto:. The fix is at the source, both
ways: COBI builds the list from the h2s (`contents.mjs`), the drafter is told never to write one, and an exact
`#<id>` passes both gates (`new_page.mjs`, `library_publish.py`, the rule ending `\Z`). Sam's ruling: main headings
only, two columns, no numbers, regular weight, for every long piece, and a template once Module 4.1 looks right
(#4786, #4789; drafter deployed by cpl-chat-deploy run 49336327274). A check that asks for what the builder never builds
is a false ask: checkDoc now asks for no list below two h2s.

## S809 SkyCurlew (2026-12-14, Sam driving)

**A date column sorts newest first on its first press.** Sam wanted *"most recent (by date last edited)"*. A shared list
that sorts ascending on the first press shows the oldest piece first, which is never what a date column is for. #4801
added an opt-in `firstDir: -1` to `commons_list.js` and set it on *Last edited* only, so every other list keeps its
behavior. An a11y finding already on `main` surfaced while checking it: the open piece's versions table squeezes the
*Open Version 2* link to about 9px at 1440px; it joins the next `npm run a11y` pass on the Library view.

## S810 SkyGodwit (2026-12-15, Sam driving): the demo with Kristen

**A demo is the cheapest usability test the Library gets.** Sam drafted Module 3.3 (Counseling Faculty) beside Kristen
and named four fixes in one sitting (#4809, #4810) and one shape change: *"Many of the choices are repeated but don't
carry over from the main entry box to the sidebar"*. Two forms asking the same question drift apart, so the fix is one
home per choice: Start asks only what files the record, and every drafting choice lives in the sidebar, where *Make the
draft* PATCHes the record before it drafts. The mock went to Sam first (https://claude.ai/artifact/Mq8wTVta5v6FZtLzq4rHy2);
his approval of a mock that says Start drafts nothing is what supersedes his 2026-11-18 *"draft once you click start"*,
so the lane names both.

**A UI branch that needs a server field waits on two PRs, not one.** The sidebar (`claude/library-sidebar-s810`) sends
`quiz_keep` and `based_on`, which the drafting function learns in #4811, and it was built on #4809's commits, so it
cannot open as a PR until #4809 merges (stacked-PR rule). Building the two halves on separate branches kept the
low-risk `library.js` change out of the Edge Function's high-risk review.

**A flag inferred from free text needs the evidence it names.** COBIx's note 2 on #4811: `docHasQuiz` also read the
brief's own words, so *"Quiz: keep it"* set keep-quiz with no quiz in any document, and the checker then demanded a quiz
part that could not exist (a 502 loop). Infer a document fact only from the documents, and fall back to off.

## S811 SkyPlover (2026-12-15): the sidebar, the kept quiz and Edit text, live

- #4812 (the drafting sidebar), #4814 (a kept quiz reads only the documents; with none, the quiz is off) and #4815
  (Edit text) merged; `library-revise-draft` deployed (cpl-chat-deploy run 49436206168). COBIx probed Edit text with
  12 script payloads; the sanitizer kept the page's own scripts and let none through.
- A live read shows `cpl_library_for_ck` accepts `'colleges'` (#4809's migration); it is on the receipt.
- `npm run a11y` passes on `cobi:library` and the library-cards and library-list views, light and dark. The *Open
  Version 2* link at about 9px did not reproduce. Left: the human accessibility review.
- **Learned:** a flag inferred from free text must read only the documents it names: a brief line saying *"Quiz:
  keep it"* turned on a kept quiz with no quiz to keep, and the check looped a 502 *Try again*.

## S812 SkyDunlin, second pass (2026-12-15, Sam driving): the piece's sidebar says each thing once

- **One fact, one place.** Sam's screenshots of Module 3.3 showed the status as a chip, in the kicker and on the
  tracker, and *Seen by* as a chip and in its box. Copies drift: a requested piece whose draft was back read
  *Requested* in one place and *Draft to review* in another. #4833 keeps one *Status:* line in step with the tracker,
  the kind and group as labeled words (*Kind: ... · Group: ...*), and *Seen by* only in its box in Details.
- **A note the title's tag already says is noise.** The opening *Team only until published...* note repeated the *Team
  only* tag on the title; it is gone from the sidebar and the full page.
- **The next step is the one filled button.** With a draft open under the list, *Copy the brief* no longer applies; the
  filled button is **Revise**, which opens *What to change* for the draft (Sam's example of a change: add Export as PDF
  and Word buttons). This carries his 2026-12-13 rule that the action taking the next step is a filled button.
- Guard: `tests/library_open_piece.test.js` gains six checks; the `library_mock` and `library_piece_address` tests
  follow the removed note. Ruling `r-library-sidebar-status-and-revise-sam-2026-12-15`.

## S813 SkyKnot (2026-12-15, Sam driving): sort, focus, Close, sidebar mock 2, and a Revise that sent Sam to a session

- **Sam's asks (about 13:23Z, verbatim):** *"more tweaks on the library: 1. default sort order should be descending by
  last updated (most recent) 2. ensure that the selected (clicked on) row maintains focus and the sidebar opens and
  matches it when clicked and that the sidebar does not open for a particular row when the page is first loaded. 3. The
  page needs a Close button 4. Sidebar formatting is still inconsistent and unclear in places. show me another mock we
  can work together on so i don't have to list all the small but important details to correct"*. On his screenshot of
  Module 3.3's sidebar he marked the *Public* step, "a session makes it" in the Status line, the bare date "15 DECEMBER
  2026", "Made for" run into "All colleges", "Not filed / File it", and "Can it go in the public library?" with Yes on
  the next line. Ruling `r-library-sort-focus-close-sidebar-mock-sam-2026-12-15`.
- **A mock instead of a list.** When the small faults are many, a numbered mock Sam can answer by number costs him less
  than a list of fixes he must check one by one. Mock 2 carries fourteen notes; nothing in the real sidebar changes
  until he answers.
- **Revise sent Sam to a session (about 13:30Z, verbatim):** *"I had asked in the last revision for an export pdf and
  word button to be added, but it doesn't appear to be. when i clicked revise, i gave it the same request and it did not
  start the draft process but directed me to a claude session. i believe we stopped that practice and now just have it
  routinely draft on the fly with the timing bar. advise"*. Cause: the on-page draft fires only for a piece with a Pages
  copy (`canDraftHere`) or a new request (`status === "requested" && !r.url`, in `library.js` and
  `library-revise-draft/index.ts` line 127). Module 3.3 reads `draft` with no url, so it is neither. A status test
  stands in for "the Library holds its drafts"; test the thing itself
  (`p-library-drafted-piece-status-draft-cannot-redraft-on-page-s813`).
- **A request a draft cannot carry.** A draft's `<main>` passes `new_page.mjs` `ALLOWED_TAGS` (no `<button>`,
  `<script>` or form), so "add an export button" can never land through drafting. Controls belong to the Library page
  itself (mock 2, note 14).

### S809's sort paragraph, moved from the lane (S813 checkpoint)

**S809 SkyCurlew (2026-12-14): the list sorts by Last edited (#4801, merged).** Sam: *"make it so I can sort for most recent (by date last edited) items in the list"*. `library.js` `listCols` gains *Last edited* (widths Piece 22, Status 8, Next step 13, Last edited 7); its first press sorts newest first through a new opt-in `firstDir: -1` in `commons_list.js` (other lists keep ascending).

### S808's contents-list paragraph, moved from the lane (S813 checkpoint)

**S808 SkyAvocet (2026-12-14, Sam driving): a long piece's contents list.** Module 4.1 (Supporting CPL for Veterans) was refused (*"the page carried a link that is not https: or mailto:"*): the model wrote its own `#heading` contents list. **RULED (Sam, 2026-12-14):** every long piece's contents list is its main (h2) headings only, two columns, no numbers, regular weight, built by COBI from the headings; the model never writes one. Sam: *"every long piece would be good. I want to use this as a template once it looks good."* **LIVE (#4786, #4789; drafter deployed, cpl-chat-deploy run 49336327274, `library-revise-draft`):** `contents.mjs` lists the h2s as an unnumbered `ul.cpl-contents-list` (no style attribute); the starter CSS `nav.cpl-contents ul{columns:2 14em}` folds to one column on a phone; an `href="#<id>"` passes both gates (`new_page.mjs`, `library_publish.py`, rule ends `\Z`), a bare `#`, a scheme or an entity is still refused; checkDoc asks for every h2 linked and no list below two h2s. **NEXT:** Sam retries Module 4.1 and confirms; then record it as the long-piece template.
## S814 SkyTurnstone (2026-12-15): a status save moved a new piece off the new-piece path

- **A status is not the fact it stood for.** Module 3.3 had no public copy and the Library held its drafts, yet a
  status save took it off the new-piece path, so Revise could not draft on the page. #4843 (`84073830`) decides *new*
  from the facts: no public copy, drafts held, whatever the status reads (`d-library-new-piece-by-drafts-s814`).
- **One rule on both sides.** The page (`isNewPiece` in `library.js`) and the Edge Function
  (`library-revise-draft/page_url.mjs`) each decide it; #4843 changes both, guarded by
  `tests/library_new_piece_by_drafts.test.js` on a record shaped like Module 3.3's. The function's side is live only
  after its deploy, and the session's dispatch of `cpl-chat-deploy.yml` was denied by the permission check: owed to Sam.
- **Mock 2** took Sam's four answers (version 1797342309-7c17); the port to the page waits on his reaction.

### S814, full checkpoint (15:10Z): the deploy, and what a draft cannot hold

- **The deploy went at Sam's word, never around the check.** The permission check refused the session's dispatch of
  `cpl-chat-deploy.yml` twice; Sam said *"Deploy Revise function"* and run 49566235107 finished at 14:44Z. A live read
  then showed Module 3.3 as status draft, no url, `based_on_draft` and two `earlier` drafts: new under the fixed rule.
  His click on Revise is the last check.
- **A draft cannot carry a control.** The pending request on Module 3.3 asks for an export button; a draft's `<main>`
  passes `new_page.mjs` `ALLOWED_TAGS` (no `<button>`, `<script>` or form), so no redraft meets it. Export as PDF and
  Word belong to the Library's own top row (mock 2, note 14), a follow-up beside the port.
- **A mock with answers needs no second ask.** Sam asked whether mock 2 needed a decision; it did not (his four answers
  are in it), and he said *"sounds good. will carry on next session."* A worker ports it to `library.js` as a draft PR
  (`claude/library-sidebar-mock2-port-s814`) for Session 815 to review; the shared-drive chooser (note 16) needs a drive
  connection and stays out.

### Moved from the lane (S815)

**S814 SkyTurnstone (2026-12-15): a drafted piece is new, the deploy, and mock 2.** #4843 merged (`84073830`): a piece with no public copy whose drafts the Library holds stays new whatever its status reads, one rule on both sides, `isNewPiece` in `library.js` and `library-revise-draft/page_url.mjs`; guard `tests/library_new_piece_by_drafts.test.js` (`d-library-new-piece-by-drafts-s814`). **DEPLOYED:** `library-revise-draft` from `main` (`cpl-chat-deploy.yml` run 49566235107, finished 14:44Z) at Sam's go (*"Deploy Revise function"*), after the permission check refused the session's dispatch twice. Live read: Module 3.3 - Counseling Faculty reads status draft, no url, `based_on_draft` and two `earlier` drafts, so it is a new piece under the fixed rule. **NEXT:** Sam's click on Revise on Module 3.3 is the remaining check. Its pending request (an export button) cannot be met by a draft: a draft's `<main>` passes `new_page.mjs` `ALLOWED_TAGS` (no `<button>`, `<script>` or form), so Export belongs to the Library's own controls. **Mock 2 is being built as shown** ([mock 2](https://claude.ai/artifact/MzNyEf6PBapziGzpgCiMdX), version 1797342309-7c17, with Sam's four answers; source `CPLBrain/decision-sheets/20261215_library_sidebar_mock_2.html`, samueltlee/CPLBrain#1020 merged). Sam asked whether he needed to decide; no, and he said *"sounds good. will carry on next session."* **IN FLIGHT:** a worker ports it to `library.js` on `claude/library-sidebar-mock2-port-s814`, left a DRAFT PR for Session 815 to review, with captures under the S814 scratchpad (`library-port/`); not pushed when this checkpoint was written. **NEXT:** review the draft against the mock and its captures, then mark it ready. **Out of the port, follow-ups:** Export as PDF and Export as Word (note 14) as Library controls in the open page's top row beside Copy link and Close; the shared-drive chooser (note 16), which needs a drive connection.

## S815 SkyRedshank (2026-12-15): mock 2 live, and the stock slides gone

- #4850 ported mock 2 to `library.js`; the one S815 fix was the Save row overlapping Ask Sierra's button, caught by
  looking at the port beside the mock. #4856 carried S814's three wording fixes.
- #4855 replaced the Public Library's eleven stock slides and the Adopt page's hero with the shared story hero (Sam's
  ruling on all public heroes). A page bound to an accessibility line by sha needs the line rerun after any edit.
- Not verified this run: the live Team Library after #4850 and #4856, and `npm run a11y` on the changed views.

## S818 SkyLapwing (2026-12-15, Sam driving): Revise in the sidebar, the whole draft, a redraft from the starter

- **"I can't find the button" was a state, not a place.** Edit text needed the ready state, and Module 3.3 read
  *Changes asked*, so it never drew. #4876 offers Edit text while changes are asked too, in the draft's sticky top row
  and the sidebar; a new piece that holds a draft reads **Revise**, and every redrafting choice moved to the sidebar.
- **Fewer scroll bars by fitting the frame, not widening the bars (#4878; Sam: *"i like seeing the whole draft"*).**
  The sandboxed draft posts its height (`cpl-draft-fit`) and library.js sets the frame to it: measured exact first,
  growth-only after, so a page that fills its window cannot loop. The height is remembered per draft for the visit so a
  repaint keeps the page's place. Checked in a real browser with Module 3.3's real rows (30,431px). A mock on a real
  record (Sam asked for 3.3) settled it in one round.
- **Revise on a never-published piece redrafts from the starter** (`draftNew`, since #4523): the brief, the record's
  documents and the changes asked. A record with no documents (Module 3.3) gets a 380-word placeholder as its newest
  draft; the earlier drafts stay in `cpl_library_drafts` and `regen.earlier`. A draft's page admits no button, script
  or form, so a request for export buttons can only be met by COBI controls (SC's ask, the lane's NEXT 1).
- **Testing in a cloud session:** the full `npm test` (834 files) did not finish in over an hour; run the family
  (`tests/library*.test.js`) plus every test that greps the changed file, and let CI run the suite.
  `tests/library_any_file.test.js` E2 pins the box's button word.
- **Two PRs on one file:** a second Library PR that touches `library.js` waits for the first to merge, then moves onto
  `main` (a WIP commit or a tagged stash, `checkout -B` from `origin/main`, reapply) rather than stacking.


## S819 SkyYellowlegs (2026-12-15, Sam driving): exports, earlier drafts, and the draft in hand

- **A live look after deploy found what tests and a stand-in browser missed.** The Word export (#4879) passed its jsdom
  tests, yet the training guide exported 0 of 10 pictures: a `.docx` cannot hold WebP. #4882 redraws each WebP picture
  as PNG in the browser. Look at the deployed page with a real record before calling an export done.
- **Words that describe a deployed function turn untrue when the function changes.** #4883 and #4886 touched the same
  `library.js` lines an hour apart. Ship the words and the function in one PR.
- **The new-piece Revise fix kept COBIx's route.** #4886 still drafts from the starter in parts (#4523) and adds the
  draft in hand as input, rather than reverting to the edit path; three tests pin that choice.
