---
title: The Library — lessons, archive 3 (the lane's text moved at the S690 checkpoint, 2026-11-20)
date: 2026-11-20
tags: [lessons, library, archive]
related:
  - "[[docs/library_lessons]]"
  - "[[docs/library_lessons_archive_2]]"
  - "[[docs/reference/lanes/library]]"
---

# The Library — lessons, archive 3

Moved verbatim from `docs/reference/lanes/library.md` at the S690 checkpoint (2026-11-20), when the lane passed its
20,000-byte budget; `docs/library_lessons.md` sits near its own 120 KB budget, so the text lands here. Relative links
are re-pointed to this folder. The lane keeps the current text.

## Moved from the lane (S690 checkpoint)

**BUILT in #3572, its three migrations applied (runs 44621258767, 44624282220, 44628207752): the publishing model, #3560 part 1 of 4
(S687; Sam's decisions of Nov 19 via COBIx).** A new piece's ready draft has two buttons, exactly *Publish to Internal Library* and *Publish to Public
Library*; no approval from Sam. Internal approves the draft; one press starts the publish run at once only for a
signed-in reviewer (Publish now's holds and one status line), and a team-phrase press waits for the scheduled run
(every three hours). Public shows *"This lists it in the Public Library, where anyone can find
it."*, does the same, and keeps `cpl_library.publish_target = 'public'`; a piece already on its page lists at once
through `cpl_library_set_public()` only with a passing check record for its page, and otherwise waits; a waiting
piece whose page check passes offers the listing form again. The function itself refuses a listing without that pass
(the service role exempt, unlisting unchanged), so the tab is not the only gate.
The card then carries *In the Public Library*. List publicly is retired. Removing a piece from the Public Library
leaves it in the Internal Library (a trigger resets `publish_target` on any unlisting). Template: a checkbox in Edit
the record, a chip, a Templates filter (cleared at the next visit), templates first in the finder and at the head of
a new draft. Details shows the check record under Sam's labels. Schema
`kb/migrations/2026-11-19_library_publishing_model.sql` (`cpl_library_checks`, `cpl_library_division_settings`
seeded with `cobi` and *WCAG 2.1 AA and Section 508*; columns `publish_target`, `template`, `division`); without it
the tab publishes to the Internal Library and Public says the check record is not available yet. Guard
`tests/library_publishing_model.test.js`, `tests/public_library.test.js`, and `tests/library_publishing_sql_proof.py`
(the migration and its rollback against a throwaway Postgres, in `js-tests.yml`).
- DECIDED (S687, `d-library-check-per-version-key-s687`): a check covers one version key: `draft:<draft id>` for a card draft ready or approved and not yet
  published, `version:<version>` for the page, `page` for a page with no number. Listing reads the page's key alone
  (second read of #3572), in the tab and in `cpl_library_set_public()`; the draft's key speaks only to a new piece's
  Public confirmation. A draft's check never carries to the page, which is checked again once it is up.
- DECIDED (S687): the rollback refuses while `cpl_library_checks` holds rows, since nothing else keeps them.
- DECIDED (S687 conductor, on COBIx's #3572 comments 7022946691, 7023361983 and 7023581179;
  `d-library-new-page-unlists-s687`): a listed piece leaves the Public Library when its `url` or its `version`
  changes, always (S688 part 2 dropped the version exception, `d-library-check-after-page-change-s688`). It keeps `publish_target = 'public'` so part 2's run checks the new page and lists it again. Every writer, the service
  role included, since unlisting is the safe direction. Until part 2 relists, this overrides Sam's "a Public Library
  piece stays listed while redrafted, showing the last published version" (Nov 19, item 9; his to reverse): a draft
  stays a draft and unlists nothing, and only a published new version or a new url does. Trigger
  `cpl_library_unlist_new_page_trg`: `kb/migrations/2026-11-19_library_relist_on_new_version.sql` (applied, run
  44624282220), its url rule `kb/migrations/2026-11-19_library_unlist_on_url_change.sql` (applied, run 44628207752; it also
  corrects the memory row's summary with a guarded UPDATE).
- DECIDED (S687, `d-library-internal-one-press-s687`): Publish to Internal Library approves a new piece and starts the
  publish run in one press for a signed-in reviewer, through Publish now's holds; a team-phrase press waits for the
  scheduled run.
- DECIDED (S687, `d-library-3560-in-four-prs-s687`): #3560 lands in four PRs, one after another, since its asks share
  `library.js`: 1 the two publish buttons, Template and the check gate (#3572); 2 the check run and the footer; 3 the
  progress bar; 4 Publish all, Add existing, redraft and republish. Memory rows: run 44624406317.
- Known limit (S688 part 2): what is left is the tab's and `cpl_library_set_public()`'s view between runs. A check
  row names a version key, a url and a time, not the page's bytes, so from a content change at the same url and version
  (a session's `scripts/library_page.py` rebuild, a hand commit, a page `--finish` left for the next run) until the next
  run, a team press of Public can list the page on the earlier page's pass while its line reads Not yet certified. The
  next run closes it: `--plan` sees the drift, `--check` takes a listed piece off before its new check, and only a pass
  of the new content relists it. A content hash on the check row, matched against the served page, would close the gap
  between runs.
- DECIDED (S688 conductor, COBIx on #3572, 7023899407; `d-library-check-binds-url-s688`): a check binds to the url it
  checked (`cpl_library_checks.url`). `cpl_library_set_public()` counts a pass only at the record's current url and
  key, so the old url's pass never relists a moved piece. Old rows keep a null url, which
  matches nothing. Part 2's check run must write `url` on every check row.
  `kb/migrations/2026-11-19_library_check_binds_url.sql`, not yet applied.
- DECIDED (S687): a new piece pressed to Public is never listed at the press (it has no page yet); part 2's check run
  lists it once its page passes. Only the service role writes a check, so the tab never certifies a piece.
- DECIDED (S687): Replace the public copy on a revision is unchanged until part 4 (redraft and republish).

**BUILT, not yet run (#3560 part 2, S688; Sam's order of Nov 19 via COBIx, comment 7025524965): the check run, list
on a pass, the footer line, and the tab's url-aware pre-check.** After `--finish` moves the records,
`library-publish.yml` plans (`scripts/library_check.py --plan`), installs Node and Chromium only when a page needs
checking, then `--check`: each page writes the line it will show on a pass, `scripts/a11y.js` checks it through
`scripts/library_check.config.js` (Light at nine widths, Dark at two; geometry, paint and axe-core's WCAG 2.0 to 2.2 A
and AA rules; `--json` gives one result per target), a plain-words report lands at
`library/<slug>/accessibility/<time>.txt`, and one `cpl_library_checks` row per page goes in with the service key
(record's current url and key, the division's standard and tool, pass or fail, findings, the report's Pages address,
`created_by` = `library-publish.yml run <id> attempt <n>`, `checked_at` the database's). The receipt
(`kb/receipts/library_checks/`) is written as soon as the rows are in, and every Library page's line is rewritten from
the rows written. `--plan` also plans any page whose content on disk differs from its latest check's committed sha (or
has no proof), and `--check` first takes a listed one off the Public Library when it has a passing check its page no
longer matches (guarded, before-values in the receipt, `publish_target` put back to `public`). `--check` lists nothing: `--list` is its own step, after the checks commit is
pushed and only when that push succeeded, reading the waiting passes from `check.json`; each listing's before-values
join a listing receipt before its update, which a last commit carries, and one failed listing never stops the next (the
step goes red at the end). A page whose version label the table's key check refuses
is skipped with its reason in `check.json` and on the card, and the rest of the batch goes in. A second commit carries
lines, reports and the receipt: whatever is on disk is what the receipt proves. Both push loops fail their step after
three failed pushes, and Pages deploys though a check step failed. Schema
`kb/migrations/2026-11-20_library_check_after_page_change.sql` (apply after `..._check_binds_url.sql`). Tests
`tests/library_check_test.py`, `tests/library_check_footer.test.js`, `tests/library_publishing_model.test.js` (I),
`tests/library_publishing_sql_proof.py`.
- DECIDED (S688, `d-library-check-run-on-publish-s688`): the run checks every page it published and every piece waiting
  on the Public Library, and every Library page whose content differs from its latest check's committed sha or has no
  proof; a page whose check failed waits for new content, and the run never checks the same content twice. Only a page at its own Pages address (`library/<slug>/`) is checked; a piece
  elsewhere (claude.ai, SharePoint) reads Not yet certified until it has a Pages copy.
- RULED (Sam, Nov 19, 2026, 7:32 PM PT, relayed by COBIx on #3581,
  [7029505105](https://github.com/CPL-Initiative/cpl-project-tracker/pull/3581#issuecomment-7029505105);
  `r-library-legacy-listings-stay-sam-2026-11-19`, keeping `d-library-legacy-listings-stay-s688` as written): *"The 21
  pieces listed today stay on the Public Library as "Not yet certified" while their findings are fixed. They are not
  taken off when the first check fails."* A legacy listing, listed with no passing check at its current key and url,
  stays listed whatever its checks find; a failed check shows its findings on the card for the team to fix. The
  exception covers only those legacy listings: anything new, and any version or url change, still lists only on a pass.
  From a piece's first pass on, the drift rule applies. The rule is `drift_unlists` in `scripts/library_check.py`.
- DECIDED (S688, `d-library-run-lists-by-guarded-update-s688`): the run lists a passing piece whose `publish_target` is
  `public` by writing the columns `cpl_library_set_public()` writes, as the service role (the guard trigger admits it),
  guarded on the record as read and on the url and version checked. `set_public()` refuses the service key at its first
  gate (no phrase, no reviewer email), and widening it would add a writer path. The pass must be no older than the
  record's `page_changed_at`, as in `latest_check` and the tab.
- DECIDED (S688 conductor, second read of #3581; `d-library-list-needs-typed-summary-s688`): the run lists only a piece
  that already holds a `public_summary` a person typed; it never copies the internal summary or the title. Otherwise
  the piece waits, and the card says *"Its accessibility check passed. The Public Library lists it once it has a public
  summary: press Publish to Public Library and add one."*
- DECIDED (S688, `d-library-footer-from-check-s688`): one marked line before the Ask Sierra script, from the latest
  check at the page's key and url since its last change; none or a fail reads the division's Not yet certified. The run
  stamps the pass line before it checks, so the page checked is the page served; a fail puts Not yet certified back.
  `{report}` links "report"; the CPL Initiative's template has none, so its words "report linked" carry the link.
  `library_publish.py --write` stamps Not yet certified (a copied line never speaks for a new page), and
  `scripts/library_page.py` writes Not yet certified on every page it builds. Colors are the public header's tokens.
- DECIDED (S688 conductor, third round on #3581; `d-library-footer-binds-page-hash-s688`, replacing the per-run hold
  list): each check records `content_hash`, the sha256 of the page it checked with the accessibility line taken out, in
  a committed JSON beside its report (`library/<slug>/accessibility/<time>.json`, with the check row's id, key and url).
  The restamp prints a pass only when the record's latest check (current key and url, no earlier than
  `page_changed_at`) has that proof and its sha equals the page on disk now; every other page, a rebuilt page or one
  `--finish` left included, reads Not yet certified, in any later run too. An insert that errs reads back the rows that
  landed by `created_by`, so they get their receipt, proof and line.
- DECIDED (S688, `d-library-check-after-page-change-s688`): every version of a Pages piece shares one url, so the url
  binding alone left a relabel open (v5 set back to "4", which passed). `cpl_library.page_changed_at`, stamped by a
  trigger on any url or version change and held against a hand-set value, closes it: `set_public()` counts a pass only
  at or after it, and a listed version change always unlists.
- DECIDED (S688, `d-library-tab-precheck-url-s688`): `library.js` `latestCheck` reads the newest check per piece,
  version key and url, no older than `page_changed_at`; a draft key reads the draft's newest. A waiting piece whose check
  failed says so, with the findings count and The check report.

**NEXT (#3560):** apply `2026-11-19_library_check_binds_url.sql`, then `2026-11-20_library_check_after_page_change.sql`
and the part 2 memory rows; part 3, the progress bar; part 4, Publish all, Add existing, redraft and republish.

✅ **The tab is built** (`library.js`, under *Sierra & Team Tools*; the side
session beside S336, 2026-10-05). It reads `cpl_library` live behind the team
phrase and seeds twelve real pieces across nine occasions
(`kb/receipts/cpl_library_seed_2026-10-05.sql`, cohort
`library-seed-skyshelf@bot`). Needs attention is computed from each record:
**not filed** (no link anywhere a session can reach), **a public file with no
audience set** (in the public tracker repo and Sam has not said who it is for),
and **figures to refresh**. Add, File it, Edit and Retire write to the table;
nothing deletes, and a trigger files every prior row in `cpl_library_history`.
Schema: `kb/supabase_cpl_library.sql`. Test: `tests/library.test.js`.

✅ **The public library is built** (2026-10-20, DSP side session). One record and a switch, never a copy
(*"Copy or move...to save space"*): **Publish to Public Library** (List publicly until #3560) on a record in the Library tab sets `public_listed` through
`cpl_library_set_public()`; a trigger refuses the public columns any other way, and retiring a piece or narrowing its
audience unlists it. `cpl_library_public()` (anon) returns the listed pieces' public fields only, to the page at
`library/` and the Admin tab's **Public library** panel (Remove beside each). A Claude page also needs its claude.ai
link set public, which the switch asks the lister to confirm. Schema `kb/supabase_cpl_library_public.sql`; test
`tests/public_library.test.js`; `npm run a11y -- public-library public-library-dark` (the targets' names; a bare
`library` is not one).

✅ **Who a piece is made for (Sam's Open Asks Sheet 120, 2026-10-23; built S459):** `for_kind` (college, district,
agency, vendor, co, other), `for_category` (Other's typed category) and `for_name` under one check; the tab filters on
them and every form takes them, a college's name from MAP's `map_colleges`. **Make a visual** writes a college's CPL
Opportunity record pair in one step, and opens Start a piece for any other entity, naming the agency template
(`CPLBrain/04-projects/cpl-initiative/agency-visual/build.py`). The rulings, the build and the six asks as put to him
are in `docs/library_lessons.md`, *Moved from the lane (S467)*, verbatim; Sam's 2026-10-05 rulings, his calls 7 to 9
and the Drive filing history moved there with them.

- **Pictures in a piece (Sam, 2026-11-11, #3095):** a PDF's pictures are cropped in the browser (`readPictures`),
  saved in `cpl_library_pictures`, placed by the drafter through a marker (`pictures.mjs`), checked on the card (Cover
  or crop, Leave it out; `regen.pictures_checked_by`), and written to `library/<slug>/img/` by `library_publish.py`. A
  picture once published stays in the repo's history. A PowerPoint is saved as PDF first. Tests: `library_pictures`
  (44). The full record: lessons, *Moved from the lane (SkyWhirlpool, 2026-11-11)*.

- **The Veteran map and the Fact Sheet carry the public header (S653b).** The Veteran map (S651, #3294 `f0339e38`): built
  in `build_selfcontained.py`, hidden under `?embed=1` so COBI's Military Partnerships iframe stays one column; since #3333
  it embeds the 480px logos. Guard `tests/veteran_map_public_header.test.js`. The Fact Sheet (#3333 `908d9b8d`, read live
  19:51Z 2026-11-14): in `fact-sheet/index.html`, between the skip link and the masthead; the masthead is a `div`, so the
  page has one banner; nothing frames the page, so it has no embed case. Guard `tests/factsheet_public_header.test.js`.
  **DECIDED:** the Fact Sheet shows one logo, the CPL Initiative's, in the header; the masthead's California Community
  Colleges-only logo is out (Sam, in session S653b, 2026-11-14: "Don't need the ccc logo added to the top of fact
  sheet. Leave masthead in." then "Confusion by me on masthead vs header. I just want the ccc Cpl back in and the ccc
  only logo out"; then "Picture 2: CPL logo only"; `sam-fact-sheet-no-header-logo-2026-11-14`; #3342).
  **DECIDED:** the header carries the page's controls, moved whole (same ids): map.rccd.edu, the snapshot chip, Collapse
  all, Print or save; the masthead is the title. On paper the header prints its logo, the map link and the chip (Sam,
  S653b, 2026-11-14: "2 is right. Can you move all the buttons and map website link and update chip all into the header
  to clean up the title?"; `sam-fact-sheet-controls-into-header-2026-11-14`; #3342).
  **NEXT (minor):** the vault's `header.html` has no `aria-current`, so the Fact Sheet's own "CPL Fact Sheet" link opens a
  second copy; that test checks the links against the Veteran map's copy, not the vault's header; a theme choice
  on a public page sets `cpl_theme` for the whole github.io origin, COBI included (the existing design). Records: lessons,
  *Moved from the lane (S651 checkpoint)* and *(S653b)*.

✅ **⑪ Revise and remediate from the one box (Sam, 2026-10-29; built by S520's side session).** The box finds a piece
already here (by a label naming its kind, its link, a file named for it, or the card's Revise and remediate or Edit) and asks
what to do with it; long instructions go whole into `sources`, and every rebuild is remediated. The record moved verbatim to
[`docs/library_lessons.md`](library_lessons.md), *Moved from the lane (S520's side session)*.

**FILED (S661): the College Collections Plan** (Sam, in session: *"Make a Visual for the Moonshot plan and add it to the Library and call it 'College Collections Plan'"*): the #3111 v2 agreed final on one page at `library/college-collections-plan/` (source in the vault, `04-projects/cpl-initiative/college-collections-plan/`), record `college-collections-plan` (draft, seen by the team, not publicly listed; receipt `kb/receipts/library_college_collections_plan_s661_2026-11-15.sql`). The full College Collections ETA opens it in a new tab.

## Moved from the lessons (S735 checkpoint, 2026-11-25): S511 to S518

## A Word document's contrast (S511 SkyBilberry, 2026-10-29)

- **Word writes the resolved hex in `w:color`'s `val` beside a `themeColor`**, so `val` wins when it is a hex; the theme
  and its tint or shade are the fallback for files a generator wrote.
- **A table style can shade a header row the cell itself never names.** Measuring such a cell's text against the page
  would report white on white; the reader names it for a person instead.
- **A finding can be text nobody sees.** The spring update ends a paragraph with a white run on white ("— Spring 2026"),
  invisible on the page and read aloud by a screen reader. The finding is right; the fix is to delete the run.

## Headers, footers and text boxes in a Word document's contrast (S512 SkyCloudberry, 2026-10-29)

- **A text box is written twice.** Word keeps a VML copy of each DrawingML text box in `mc:Fallback`, with the same
  words; reading every `w:r` counted each run twice. The reader skips `mc:Fallback`, and the fix lands on the
  `mc:Choice` copy, which Word 2010 and later draw.
- **The run that holds a text box holds the box's runs.** `w:r > w:drawing > … > w:txbxContent > w:p > w:r`, so a
  run's words are only the `w:t` whose nearest run is that run; otherwise the anchor run is read with the box's words
  and its own color.
- **What the page shows through:** a box with `a:noFill`, or no fill and no theme `fillRef`, is measured on the page; a
  `fillRef` with an index (the theme's fill style), a gradient, a picture or a VML-only box is named for a person.
- **On the team's 84 Word files** the one new finding is the fact sheet's header line, `#888888` on white at 3.5:1
  (`cpl-fact-sheet-2026-02.docx`), confirmed on a render. None of the 84 holds a text box, so the boxes are proved by
  the test's fixture alone.

## A PDF is fixed at its source (S513 SkyLingonberry, 2026-10-29)

- **Office keeps a PDF's catalog in a compressed object stream.** The language, the tags and the title display live in
  the catalog; read without inflating `/Type/ObjStm`, a Word PDF looks untagged with no language. The reader inflates
  object streams and the XMP metadata only, never page content.
- **The first `/Title` or `/Lang` in a file is often the wrong one.** A bookmark carries a `/Title` and a span a `/Lang`;
  read that way the TMC titles came back as their first heading and the TMCs' language as French. Read the Info
  dictionary the trailer names and the dictionary around `/Type/Catalog`.
- **Even so, one ASCCC TMC really is French**: `2023_Nov_Law_Public_Policy_and_Society_TMC_r.pdf`'s catalog reads
  `/Lang(fr)`, so a screen reader voices its English in French. The report names a language other than English as a gap.
- **On the team's 55 PDFs** the reads agree with `pdfinfo` (creator, producer, title, tagged): 50 from Word (tagged), two
  from InDesign, a Chromium print, and an untagged macOS Quartz print (the ADT high-unit STEM letter). A Quartz print
  names no source program, so the report asks for the file it came from.
- **The report changes nothing in the PDF.** It names what the PDF carries, the program that made it, any Library
  record whose title or file name matches, and the export steps (PowerPoint's Create PDF/XPS, Word's Save As PDF, each
  with *Document structure tags for accessibility*), then offers to choose the source .pptx or .docx.

## A workbook in remediation (S514 SkyMarionberry, 2026-10-29)

The lane's NEXT after the PDF: an Excel workbook, checked the way Excel's Accessibility Checker checks one.

- **What it does.** The title from the file's name (a workbook has no heading to take it from). A sheet left at
  its default name (*Sheet1*, and the French, Spanish, German, Dutch, Italian and Portuguese defaults) is a
  *Needs you* item with a draft from the sheet's first words, cut to Excel's 31 characters and its banned
  characters. Alt text for each picture and chart in the sheet's drawing; a chart's draft comes from its cached
  numbers through the same `chartDraft` the decks use. A table with no header row, data on a sheet with no
  table (three or more rows of two or more cells), and merged cells are each one item, listed for a person.
- **A header row is listed, never switched on.** Setting `headerRowCount` makes the table's first row of data
  its headers: a judgment about the data, so it stays a person's.
- **A rename reaches everything that points at the sheet.** Formulas, data validation and conditional
  formatting on every sheet, the workbook's defined names, each chart's `c:f`, a pivot cache's
  `worksheetSource`, and `docProps/app.xml`. Each new reference is quoted (a quoted name is always valid); a
  formula's string literals and a reference into another workbook (`[1]Sheet1!`) stay. A name Excel would
  refuse (empty, *History*, a duplicate) is not written.
- **openpyxl writes relationship targets from the package root** (`/xl/worksheets/sheet1.xml`). The shared
  `Doc.rels` joined them to the part's folder and found no sheets, so the first run on our own exports
  reported nothing. It now reads a leading slash from the root, for decks and documents too.
- **A chart's large values read whole** (`12,702,751`, not `12,702,751.227`): the budget pie in
  `CPL_Initiative_Project_List_v3.xlsx` showed the old rounding.
- **The run on team files.** Six workbooks (the project list, the IT and AI credential catalog, the
  OpenClassrooms crosswalk, the top-50 export, the TOP lookup, the ARC fill-out): two charts drafted from the
  budget's numbers, data with no table on every one, merged cells on two sheets, no default sheet name. A copy
  of the crosswalk with its sheet renamed *Sheet1* came back renamed, and both remediated files open in
  LibreOffice.

## A workbook's contrast (S515 SkyRaspberry, 2026-10-29)

The lane's NEXT after S514: each cell's words against what they sit on, as the deck and Word checks do.

- **Where the colors live.** A cell's `s` indexes `cellXfs`; its `fontId` gives the font's `color` and size, its
  `fillId` the fill. A solid `patternFill` paints its `fgColor`; no pattern shows white. A gradient or any other
  pattern (*gray125*, *darkGrid*) is counted for a person.
- **Excel counts theme colors lt1 first.** `theme="0"` is Background 1 (lt1) and `theme="1"` Text 1 (dk1), the
  reverse of the theme file's own `dk1, lt1` order. A `tint` moves the HSL lightness: toward black by
  `L*(1+tint)` when negative, toward white by `L+(1-L)*tint` when positive. `indexed` reads the old 64-color
  palette (a workbook's own `indexedColors` replaces it); 64 and up, and `auto`, mean the system color, which
  never fails.
- **A styled table paints its own header and bands**, so a cell inside one with no fill of its own is counted,
  never measured. A cell's own fill still wins there and is measured.
- **The fix never edits a shared format.** For each cell format a failing item covers, the fix copies the
  format's font with the new color and copies the format to use it, then points those cells at the copy. Other
  cells on the old format keep theirs.
- **Words colored inside a cell** (a shared string's runs) are named with their cells for a person: a shared
  string can sit in cells with different fills, so one new color would not serve them all.
- **The run on team files.** Six workbooks. The project list's budget sheet carries six cells in Background 1
  on white (Cambria 10, likely hidden on purpose) and fourteen in gray 808080 at 3.9:1; one link in 4A90D9 on
  the project list reads 3.3:1. All 22 were fixed and a second inspect found none; the file opens in
  LibreOffice. The CEO lookup's conditional formatting is listed. Hidden text gets its own sentence: a screen
  reader still reads it, so the fix stays offered and the item says how to keep it hidden instead.

## A workbook's conditional formatting (S516 SkyBoysenberry, 2026-10-29)

The lane's NEXT after S515: each conditional-formatting rule measured the way cells are.

- **Where the colors live.** A `cfRule`'s `dxfId` indexes `dxfs` in `xl/styles.xml`. A dxf carries only what it
  changes: a font color, a bold, a fill. What it leaves out comes from the cell, so a fill-only rule is measured
  against the cell's own words and a font-only rule against the cell's own fill.
- **A dxf's solid fill is its `bgColor`**, the reverse of a cell fill (which paints `fgColor`); read `fgColor`
  only when no `bgColor` is written. A dxf `patternFill` often names no `patternType`, which means solid.
- **One item per dxf, and the fix has to pass everywhere the failing rules reach.** One dxf can serve rules on
  white cells and on navy ones. The fix is a copy of the dxf with the new font color; only the failing rules point
  at it, and when no single color passes on every fill those rules meet (red on white and on navy) the item goes to
  a person.
- **A range with no written cell** still holds the rule; it is measured against the sheet's default (format 0, on
  white).
- **Name the rule's range, not a sample cell.** The first cell in the range need not be one the rule fires on (the
  CEO lookup's *Interim* rule spans a column of titles), so a sample there would mislead.
- **Excel's three highlight presets pass:** dark red on light red 5.9:1, dark yellow on yellow 4.7:1, dark green
  on green 6.1:1, so the common case raises nothing.
- **The run on team files.** Of the repos' workbooks one carries conditional formatting, the CEO lookup: three
  border-only rules, correctly clean. Given a yellow font in one dxf, the check found it, the fix repointed one
  rule, a second inspect found none, and the file opens in LibreOffice.

## Each picture with its slide (S517, Sam's session, 2026-10-29)

Sam's session, the day before the 7th Annual CPL Summit, on his first live run of remediation (the Summit's
*0900-0945 Welcome and Introduction* deck: 35 slides, 27 items).

- **A browser cannot paint a slide, but it can draw its plan.** Each shape's box (its own `xfrm`, else its
  layout's or master's placeholder), its words at their size and alignment, its fill and its picture, the layout's
  and master's own shapes beneath, and a background picture, drawn at percentages inside a box with the slide's
  aspect ratio, the text in `cqw` so it scales with the box. A group's children sit in the group's own coordinates
  (`chOff`, `chExt`) and scale into its box. It is not PowerPoint's rendering (no theme fonts, effects or crops),
  and it is enough to see what sits under a QR code.
- **The label nearest a picture is the best context it has.** Below it first (the usual place under a QR code),
  then above, beside, or laid over it, within reach of the picture's own size; never the title, which goes to
  Claude on its own line, and never body text over 120 characters.
- **Read the QR code; do not describe it.** Office's automatic alt text for one is *"A qr code on a white
  background"*. jsQR reads the address in the browser, and the draft names the label and the address without its
  scheme: *QR code to MAP Website, map.rccd.edu*. A code drawn on a see-through ground reads only after the canvas
  is painted white first, as a phone sees it. Claude is not asked about a code the page read: its draft is exact.
- **Alt text a program wrote is no alt text.** python-pptx writes the picture's file name into `descr`, and Office's
  own description says it is one (*"Description automatically generated"*, *"AI-generated content may be
  incorrect."*); both used to pass as described. Now each is listed, Office's words kept as the draft without the
  notice.
- **A video's poster frame** is a `p:pic` whose `nvPr` holds `a:videoFile` (or `p14:media`). It is labeled a video
  and drafted from the name a person gave it in the file.
- **Claude drafts every picture before the report opens** (Sam: *"Can you have it draft from the picture as a
  default"*), four at a time, under a line that counts them back and a *Show the report now*. Every picture leaving
  the browser is now the default, so the box beside Remediate says so and turns it off for a file that shows a
  student's record. A draft never replaces words a person typed meanwhile.
- **A draft is not done.** The bar counts an item when a person keeps it (*Keep*, an edit, or Decorative); a
  contrast fix the page applies counts as fixed while its box stays on. One bar, an equal part per check, each
  part solid for what the page fixed or found passing, striped for what the person did, gray for what is left, the
  words under it saying the same, each check named with its WCAG 2.2 criterion: alt text 1.1.1, document title
  2.4.2, slide titles, headings and sheet names 2.4.6, language 3.1.1, table headers 1.3.1, reading order 1.3.2,
  color contrast 1.4.3. Its line counts down to *Ready for the Chancellor's Office review*. Sam's purpose for the
  split: *"we'll use that to work on ways to automate those user inputs that are needed later on."*
- **The standard is the Chancellor's Office's own.** Its 2025 Certificate of Website Accessibility names WCAG 2.2
  at level AA and Government Code 7405, 11135 and 11546.7; its accessibility page names WCAG 2.1 AA. 2.2 AA
  includes 2.1 AA, so the header names both.
- **Say what the draft reads.** The button is *Draft from the slide*, then *Redraft from the slide* (the section in a
  Word document, the sheet in a workbook), Sam's naming: *"If we say from the slide, it implies that it's with the
  context of the slide."* The note under the list says each draft sends one picture and its slide's words, since
  the words now go too.
- **One line, said once.** The report's count and the bar's line became one sentence above the bar (Sam: *"make
  sure none of the information there is redundant"*). Each check's words under the bar are a link to its first
  item left, or to its line in *Fixed for you*; the bar's part takes a click too, though the words carry the
  keyboard, since a 10-pixel bar is under WCAG 2.2's 24-pixel target.
- **Keep all and the next file.** *Keep all* keeps every alt text with words or marked decorative, and says how
  many still have none. *Remediate another file*, beside *Close*, opens the next report in place, and asks first when
  kept or edited answers are not yet in a downloaded file.
- **A tab keeps the module it loaded.** Sam's first look after the merge (07:03 his time) still drew the old report:
  the Library loads `library.js` once per page and Pages serves it with a ten-minute cache, so an open COBI tab
  needs a reload to show a deploy. His second confusion was the button: *Remediate and download* read as the
  start of the routine, which had already run, so it is now *Download the remediated file*. The panel's line
  that nothing leaves the browser until filing now names what drafting sends.
- **A file is in the Library from the moment it opens.** Sam: *"there's really no reason to start a file without
  having it in the library regardless of it's state of remediation or revision"*, and *"the library is functioning
  as much as a work space for all docs as a repository."* Remediate writes a Draft record as the file opens (no
  link, `home` not filed, `file_name` the file's), the same file opened again finds it by that name, and the
  download notes what it fixed there and opens the record's form for the SharePoint link, the one step a browser
  cannot take.
- **The Library counts its remediation.** A record's `remediation` (new, nullable: `in_remediation` as the file
  opens, `remediated` at its download; applied by MCP, `cpl_library_remediation_2026_10_29_s517`) feeds two boxes
  beside *Needs attention*, each a filter (Sam: *"a box to count and filter for the files in remediation or
  remediated"*). The count boxes shrank to one line each (*"you can shrink these metric boxes to save real
  estate"*).
- **A grid item's minimum width is its content's.** A long URL in a hint widened the whole list item past its
  column until the item took `min-width:0` and the hints `overflow-wrap:anywhere`.

## A chart's contrast (S517 SkyPartridgeberry, 2026-10-29)

The lane's NEXT after S516: a chart in a deck, a document or a workbook, the one part each check still left to a person.

- **What is measured.** Each series' bars, slices or line against the plot area (WCAG 1.4.11, 3:1): the plot
  area's fill, else the chart's, else the slide's background (a deck) or white. Words with a color of their own
  or the chart's (the title's runs, the legend, each axis, the data labels) against what they sit on, at 4.5:1 or
  3:1 when large. A label inside a bar or slice (`ctr`, `inEnd`, `inBase`, a pie's `bestFit`, a stacked bar's
  default) sits on that bar or slice. A gradient or picture under a chart is named for a person.
- **Office's own colors are measured as drawn** (Fable's advice, taken): a series with no fill of its own takes
  the theme's accent by its `c:idx`, a pie's slice by its point index, the first six only. Office's 2013 gray
  (accent3) reads 2.4:1 on white, its orange 2.7:1, its gold 1.6:1, so most default charts raise an item. The fix
  writes the color into the series' `c:spPr`, or into a `c:dPt` of the slice's own, so it survives a theme change.
- **A series whose values show as labels is advisory**, not exempt (Fable): the labels carry the numbers, but a
  low-vision reader still reads the bars. Its item says *yours to weigh* and its box starts unticked.
- **A bar's new color must keep its own labels readable.** The first build lightened the IT and AI deck's pale blue
  bar to pass on white, and the navy labels inside it fell to 4.1:1. Now the fix walks the hue until it passes on
  the plot area and keeps every label on it at its own ratio; that deck's bar has no such blue, so it goes to a
  person with *give the bars a dark outline*.
- **Slices side by side** below 3:1 against each other are one item for a person (a white border is the usual
  fix, not a new color). Fable: adjacency has no WCAG threshold, and a recolor cannot keep the theme.
- **A chart item finds its element by position** (element-child indices from the part's root), resolved for the
  whole part before any fix inserts an `spPr` or `dPt` that would shift the rest. Alt-text items already carry a
  `chart` flag, so these carry `inChart`.
- **The run on team files.** Three files hold charts. The IT and AI credentials deck: one series at 1.8:1, held for
  a person as above. The project list workbook's two budget pies (Office 2007 colors, white labels): three slices
  advisory, white labels on green named for a person; after the fixes, a second inspect finds the white labels on
  blue at 4:1 fixable, and the file opens in LibreOffice. Tests: `library_remediate` (135, block 15).

## Each slide beside its item, and empty boxes removed (S518 SkyServiceberry, 2026-10-29)

Sam, reading the report's last items on the Summit deck: *"Is it possible to show the slides next to the problem item
with these notes so the ppt doesn't need to be opened separately?"* and *"another example is the blank title box on
slide 12 where it would be good to see the slide next to it."* Then: *"often when using ppt master slides a title box or
text box is auto added and the user adds their own text boxes ... Could you delete blank boxes with no background color
or outline color as part of the remediation? Sometime users add decorative boxes for formatting purposes but they would
always have some sort of color added."*

- **Every item that names a slide draws it**, from S517's slide plan (`report.slides[n].plan`): one slide to an item's
  left with *Larger slide* (a blank title, text below AA, a chart's items, which now carry `slide` and `shapeId`
  through `onSlide`); several as a strip under its words, a slide's number showing it larger (no title box, a crowded
  slide, text on a gradient). The blank title box, the runs below AA or the chart are outlined.
- **A crowded slide is numbered in reading order**: the slide's own shapes in the file's order (groups flattened), a
  picture marked decorative and a wordless shape skipped. Its box reads *Checked here or in PowerPoint*.
- **Empty boxes go before any check reads the slide** (`emptyBoxes`): a slide's own top-level `p:sp` with no words, no
  fill and no outline, its layout's and master's placeholder looked at too, and a placeholder kept when the layout
  cannot be read. Kept: the title box, a box with a link, alt text or an animation (`p:timing`'s `spTgt`), and any box
  with color, a theme `fillRef` or `lnRef` counting as color. *Fixed for you* names the count and the slides, under
  Reading order. On the five team decks in the repos it removes nothing: code made them, and none holds an empty box.
- **The title box stays (Sam asked "why not just also delete empty title boxes?").** A screen reader finds a slide's
  title only in its title box, and the Accessibility Checker flags a slide without one, so deleting it would turn a
  typed title into a PowerPoint fix. Instead `titleDraft` drafts the title from the largest words in the slide's top
  half, the item offers *Keep* (a draft is left until kept, as alt text is), and *Keep the title box just off the
  slide* (on when the slide's own words show its title) moves the box just above the slide at download, so nothing
  shows twice. Sam: *"good! draft title will help."*
- **Phone width:** the strip is a grid item, so it carries `min-width:0;width:100%` or its fixed-width slides widen
  the column past the screen (measured 430 at 390 before the fix).
- `cpl_memory`: `sam-remediation-slides-beside-items-2026-10-29`, `sam-remediation-removes-empty-boxes-2026-10-29`.
  Tests: `library` (17), `library_remediate` (7, 17).

## A title box for every slide, a script in the notes, and the deck's own order (S518, later)

Sam, 2026-10-29, after #2556: *"yes, add the title boxes to slides with none. Also, can you add a prompt once someone
uploads a ppt for revision or remediation (maybe in the instructions window) to ask if they have notes that they want
to preserve and the option for you to add a script below or replacing their notes?"*

- **A slide with no title box asks for its title** (`missing: true`), one item a slide in place of the old *no title a
  screen reader can find* line that sent people to PowerPoint. It is drafted from the slide's largest words in its top
  half, kept with *Keep*, and at download `addTitleBox` writes a title placeholder first in the slide's shapes, kept
  just above the slide (the box defaults to off the slide: the design has no title area). A box kept off the slide also
  moves first, so a screen reader meets the title first. Rendered in LibreOffice, Taco Tuesday's slides are
  pixel-identical before and after: the six new boxes show nowhere.
- **Speaker notes.** A dropped .pptx asks *does the deck have notes you want to keep?*: keep them (the default), keep
  them and add Claude's script below, or replace them with Claude's script. As background, the choice rides in the
  brief's template line to the session that makes the new deck. To remediate, the page drafts each slide's script
  through `slide-script-draft` (new, deployed S518, reads no table and writes nothing; the slide's title, its words top
  to bottom, its pictures' alt text and its notes), four at a time after the pictures' drafts, and shows a *Speaker
  notes* section, each slide beside its script with *Redraft the script*. At download `writeScripts` puts each script
  into its notes page's body box, below the notes after one blank line or in their place; a slide with no notes page
  gets one on the deck's notes master, with its relationships and content type. An empty box leaves a slide's notes as
  they were.
- **The deck's own order.** A slide moved in PowerPoint keeps its file's name, and the report numbered slides by file
  name: in Taco Tuesday the second slide shown is `slide14.xml`, so the report called it Slide 14. `slideOrder` now
  reads `presentation.xml`'s slide list, and a file the list leaves out is not read. Every report before S518 that came
  from a reordered deck numbered its slides this way.
- **Checked on Taco Tuesday:** 6 title boxes added and drafted (5 from the slide's words), 14 scripts written (8 on new
  notes pages), each script on the slide PowerPoint shows at that number; python-pptx and LibreOffice open the file.
- Tests: `library_remediate` (1, 2, 5, 18, 19), `library` (17, 18). `cpl_memory`:
  `sam-remediation-title-boxes-and-notes-2026-10-29`, `pitfall-pptx-slide-order-is-presentation-xml-2026-10-29`.

## Moved from the lane (S735 checkpoint, 2026-11-25)

✅ **The page in Malone's look (Sam, 2026-10-24, S467):** map.rccd.edu/CPL-AI's look, Light by default (dark only from
the reader's own Dark click), eleven hero photos cycling with *Pause photos*; CLAUDE.md's First Light rule names it as its
one departure. The full record, his words and the photo list moved verbatim to
[`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S483, later)*.

- **The box says what it did beside its field (Sam, 2026-11-11, #3097):** *"the text showing they uploaded is below
  the window of view and I thought nothing happened when I first clicked"*. The line shows inside the card's box under
  the document field; a file added twice says so and saves its words and pictures once.
- **Public targets have a 25px floor (S641, #3151).** Eight targets at exactly `min-height:24px` measured 23.9 at 90% and
  133% browser zoom: the shared header's Links, Light and Dark, and five Request Adopt links. The floor sits in the vault
  sources (public header, the agency visual, tabs; CPLBrain `0e4b1091`), and seven other public pages, `library/index.html`
  and `library/adopt/` took the header's lengths. Guard `tests/public_target_floor.test.js`. A new public page takes the
  header's lengths, never `24px`.
- **The CPL Initiative overview** (`library/cpl-initiative-overview/`, record `cpl-initiative-overview`; Sam: *"publish the
  overview"*): in the public library's look, figures live from `live_metrics.json`; its own source, so revise it on its card.
  Every public page's header leads its Links with it (`header.html`; guarded in `tests/public_library.test.js`).
- **The JST guide (S642):** record `7ca43e3c`, Version 1 (commit `41eeb44a`); `public_listed` false: Publish to Public Library
  is the team's press once its check passes, linked from the funding dashboard's 75% JST condition.
- **A draft read off Pages drops its version stamps** (#3097; `unstamp`): lessons, *Moved from the lane (S653b)*.
- **Create is one form** (Sam, 2026-11-06): lessons, *Moved from the lane (S653b)*.
- DSP Credit Starting Points, Version 3 in public (S641, #3151): lessons, *Moved from the lane (S646)*.

## Moved from the lane (S736 checkpoint)

**#3600 (S690, `9fc88a07`; DECIDED `d-main-red-check-line-stays-out-s690`): the check line stays out of the reading text and out of new pieces.** The first run stamped every page's line, the starter page's included (653864b7), so ELL IET's reading text passed Sierra's `LIBRARY_TEXT_MAX` (33,996 to 34,078 of 34,000 characters) and `buildNewPage` copied the starter's line into new pieces; `main` stayed red until the merge. `cpl-chat`'s `libraryPageText`, the drafter's `readingText` and the card's `sierraText` now skip the `cpl-library-check` block, and `buildNewPage` drops it (`sierra_library` 31, `library_revise_draft` 120, `library_qualify_draft` 40 and the footer's 11 pass, with `library_check_test`). **Not deployed:** `cpl-chat-deploy.yml` for `cpl-chat` and `library-revise-draft` waits for a plain session.

## Moved from the lane (S744 checkpoint)

**LIVE: the publishing model and the check run (#3560 parts 1 and 2).** Part 1 (#3572, S687; three migrations applied, runs 44621258767, 44624282220, 44628207752): a new piece's ready draft offers *Publish to Internal Library* and *Publish to Public Library*, and a listing needs a passing check at the page's current version key and url (`cpl_library_set_public()` refuses one without it; the service role is exempt). Part 2 (#3577 `45af74fd` and #3581 `ac093582`, S688; applied from trigger branches, runs 44653210148 and 44673522564): after `--finish`, `library-publish.yml` checks each page it plans (`scripts/library_check.py`, `scripts/a11y.js`), writes one `cpl_library_checks` row per page with its receipt and a content-hash proof, lists a passing piece that holds a typed public summary, and stamps each page's accessibility line from the rows; a pass line prints only while the page on disk matches its proof. The first real run (2026-11-20 12:10Z, run 44733588776, success): 8 check rows, 7 pass and 1 fail. The 21 pieces listed before the checks stay listed as Not yet certified while their findings are fixed (RULED `r-library-legacy-listings-stay-sam-2026-11-19`). Known limit: between runs, a team press of Public can list a page changed at the same url and version on the earlier pass; the next run closes it. Every DECIDED line of parts 1 and 2, in the paragraphs as they stood ([`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*): `d-library-check-per-version-key-s687`, `d-library-new-page-unlists-s687`, `d-library-internal-one-press-s687`, `d-library-3560-in-four-prs-s687`, `d-library-check-binds-url-s688`, `d-library-check-run-on-publish-s688`, `d-library-legacy-listings-stay-s688`, `d-library-run-lists-by-guarded-update-s688`, `d-library-list-needs-typed-summary-s688`, `d-library-footer-from-check-s688`, `d-library-footer-binds-page-hash-s688`, `d-library-check-after-page-change-s688`, `d-library-tab-precheck-url-s688`. Guards: `tests/library_publishing_model.test.js`, `tests/public_library.test.js`, `tests/library_publishing_sql_proof.py`, `tests/library_check_test.py`, `tests/library_check_footer.test.js`.

## Moved from the lane (S745 checkpoint)

- **The Veteran map and the Fact Sheet carry the public header** (S653b; `sam-fact-sheet-no-header-logo-2026-11-14`, `sam-fact-sheet-controls-into-header-2026-11-14`; guards `tests/veteran_map_public_header.test.js`, `tests/factsheet_public_header.test.js`). **NEXT (minor):** the vault's `header.html` has no `aria-current`, so the Fact Sheet's own *CPL Fact Sheet* link opens a second copy, and that test checks the links against the Veteran map's copy. The bullet as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

## Moved from the lane (S765 checkpoint, 2026-12-02)

**The check run checks a piece only at its own Pages address (S735 SkyAlvord, 2026-11-25).** `scripts/library_check.py`
plans a record only when its url is its own Pages copy (`on_pages`); a piece whose record still names claude.ai waits
with no check row and no progress line. Adult Education CPL Starting Points (`adult-ed-cpl-starting-points`) waited
that way until its url moved to `library/adult-ed-cpl-starting-points/` (guarded update, rollback beside the receipt;
memory `p-library-check-needs-pages-url-2026-11-25`). **Publish now** shows only on a card holding an approved
card-drafted revision, so a piece built in a session and copied with `library_page.py` never sees it
(`f-library-publish-now-scope-2026-11-25`); its listing is the run's after a passing check and a public summary.
**RULED (Sam, 2026-11-25):** *"can you have library auto add a summary I can edit so if I forget and click publish,
we'll still have a summary?"* (`r-library-publish-prefills-public-summary-sam-2026-11-25`) and *"the libraries sidebar
should be same height as the listview and use same font type and size. height should be optimized to window hight"*
(`r-library-sidebar-matches-list-sam-2026-11-25`). **LIVE (#3865, S736):** the top *Publish to Public Library* opens
the form, prefilled from the internal summary; the sidebar matches the list's height and type; a waiting piece shows its
progress (steps, a bar, and the next `library-publish.yml` run, cron `41 */3 * * *` UTC, a check waits up to three
hours: `f-library-check-runs-every-3h-s736`) and offers *Add its public summary* while it waits. *File a new version* is
gone (Sam: *"the file feature is not needed"*). A page under `library/` carries the vault's canonical header (`public-header/apply.py --tracker-logos ../../sierra/`), never the Catalog's adapted copy
(`tests/library_pages.test.js`).

## Moved from the lane (S780 checkpoint)

The S765 OPEN line as it stood; #4095 (part A) has merged.

**OPEN (S765): the Library tab to Sam's mock, part A (the UI), #4095** on `claude/focused-keller-s4nslm` (main merged in; its push pending at the checkpoint); the spec is `docs/reference/library_mock/` on that branch. **NEXT:** part B starts from `main` after A merges: the Replace engineering (a migration with `cpl_library_replace_version` and `cpl_library_restore_version`, `kb/reference/library_replace_config.json`, a Now/New preview, version history with Restore, and the optional "Your edits were saved; the listing was not made" message). COBIx's Film to Video blocker is fixed. **RULED (Sam, S765):** keep both departures from the mock: no Note field in Publish, and the Knowledge Base view keeps its magic-link sign-in.

## Moved from the lane (S783 checkpoint)

✅ **A piece's link beside a file** (2026-11-09, #3000): moved verbatim to the lessons, *Moved from the lane (tender-fermi, 2026-11-10)*.

✅ **Any file, and a new piece drafted on its card** (#3077): `docs/library_lessons.md`, *Moved from the lane (S667 checkpoint)*.

✅ **Start a piece is built** (2026-10-06): moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S686 light checkpoint)*.

✅ **The team phrase lists publicly too** (Sam, 2026-10-23; `cpl_library_set_public()` takes `team_pass_ok()` or `is_allowed_reviewer()`): moved verbatim to the lessons, *Moved from the lane (SkyWhirlpool, 2026-11-11)*.

## Moved from the lane (S789 checkpoint)

Superseded on 2026-12-10 by Sam's upload-only ruling (files in the private Supabase Storage bucket `cpl-library`).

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

From the lane's Next list:

- **Once RCCD's admin approves it, Sam connects the Microsoft 365 connector** (held, Sam, 2026-10-26); the next session after that reads the CPLLibrary folder, confirms the 16
  copies he made on 2026-10-08, and moves the three Drive-linked records and the six repo pieces to their SharePoint links
  (a guarded update per record). The Summit film's v3 cuts (S482) go into the SharePoint Drafts folder, Sam's by hand.

Two more paragraphs from the lane's Status (S789 checkpoint, for size):

**Adult Ed CPL Starting Points' *Send a student* now names the card's exhibit (S766, 2026-12-03; COBIx found the bare
link on main and live MAP, Dec 2).** Both *Get credit at* and *Credit at this college* build the link with
`studentUrl(landing, MAP ID)`, the MAP ID of the exhibit the chip opens (shared builders included); 253 of the 255
credit rows carry `?Exhibit=`, and Cerro Coso and Canyons read *CPL page not on file*. Request Quick Adopt is unchanged.
MAP's side is two hunt rows for Pedro: the `?Exhibit=` course search runs past 60 s, and the landing page takes no
course parameter (`hunt-library-map-landing-*` in `kb/reference/area_hunt_seeds.json`).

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

The S786 paragraph (S789 checkpoint):

**S786 (2026-12-09):** #4441 (#4417): a reviewer's magic-link sign-in opens the Library without the team phrase; Sam's browser check is open. #4442: `scripts/library_check.py` reads a showcase record's page by its url, showcase folder only, 24px targets (#4415). #4440: Cerritos showcase Rev 52; Sam owes the Cerritos record's public summary and Publish. **DONE: #4457 merged (17:11Z):** the ELL Healthcare Pathways v2 draft at `library/ell-healthcare-pathways-cpl-starting-points-v2-draft/`; its receipt ran 17:11:56Z, 1 row. **NEXT (COBIx, non-blocking):** a signed-in non-reviewer's lock, its text naming sign-in; the README's screenshots line; library-publish's globs. **S787:** Sierra finds a hosted piece by its page text when no title matches (#4462, [Sierra lane](sierra-retrieval-corpus.md)); the guard refused a session's write of the ELL record's empty `public_topics`, so Sam adds them in the Library tab.

## Moved from the lane (S792 checkpoint, 2026-12-10)

**LIVE (S780, #4332, #4334, #4337): the Innovation Showcase pages.** `library/cpl-innovation-showcase/` and `library/my-cpl-story/` (37 stories, Caladea self-hosted), built by `scripts/innovation_showcase/build.py` (`--check` in tests); figures read at build time, programs with CPL from `pathways_with_cpl.compute()` (2,663 of 20,352; Sam, Dec 7, after COBIx could not correct it on its side). Records `cpl-innovation-showcase` and `my-cpl-story` live in `cpl_library` (cohort `library-showcase-s780@bot`; v3 apply run 47968337220). #4396 and #4397 merged (Sam, Dec 8: star colleges, no *gold*; photos higher). **NEXT (Sam, Dec 8):** each trade shows its top program's units, blocked until `apprenticeship_launch_data.js` lands on `main`. **LIVE (S782, #4384): part B, Replace with a new version, Version history and Restore.** Part A (#4095) is in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S780 checkpoint)*. **Applied (#4387, `e16cf495`):** `supabase-migrate` 48120024046, its receipt reads replace and restore true. **NEXT (part B):** Sam presses Replace on CPL Funding in Motion (`8b406c1c-5834-4018-ab10-b7b54e363bf0`) with the n2 page link. No session makes that swap.

**S789 (2026-12-10):** **Made for** offers Student/Community (Sam; #4502, migrate run 48569641857; the live constraint
includes `community`). **#4507 merged** (`d2f0f1bc`, builds #4456): *Make the draft* works for suffixed slugs
(`page_url.mjs`), a failed draft never goes to a session, one primary button per step, titles open the piece, *Open*
reads *Details*, Replace wording. a11y on its head: every Library view passes. **NEXT:** dispatch `cpl-chat-deploy.yml`
`function=library-revise-draft confirm=DEPLOY` (the function change is not live until then). **Build order (Sam,
S789):** #4456 (done), the wash and buttons, full-width bottom sections, upload-only storage (Replace takes a dropped
file), the hero (after COBIx's assets), topic chips (a new shared table, its governance entry first). COBIx's redesign
is issue #4501; asked (comment 7589070598) for the per-photo framing table, two fill images and the mock boards.
**NEXT (#4477, Sam's Dec 9 decision):** a Library web-page copy of Kristen's CPL Student Portal Guide 2027 (a
SharePoint PDF the a11y check cannot read); Sam wants Kristen to remediate PDFs and PPTs from Google Drive into the
Library. **Open from S786 and S787:** Sam's magic-link browser check (#4441); the Cerritos record's public summary and
Publish (#4440); COBIx's non-blocking notes (a signed-in non-reviewer's lock naming sign-in, the README's screenshots
line, library-publish's globs); the ELL record's `public_topics`, Sam's in the Library tab. The S786 paragraph as it
stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S789 checkpoint)*.

- **Long pieces draft whole (Sam, 2026-12-10):** *"i want short or long pieces to draft whole, so as long as we have the
  progress bar showing how long it might take"*. #4523 (COBIx: No blockers on f902c2f7): plan, part and assemble steps;
  the card's bar names the step and the time left. **NEXT:** merge, deploy `library-revise-draft`, Sam retries the
  Exhibit Module guide. #4522 (merged, deployed) already says "ran long" in place of the JSON error.

- **Four open rows, each waiting on a person (S650; DECIDED `d-library-four-wait-on-people-s650`).** Ally Barker's
  "How to confirm and qualify for CPL funding": Draft 2 (`b18c5759`, S647, #3216) is stored on `...mwdvs6l1`, her card,
  and waits on her *Publish it*; `...mwdv9pl5` is its superseded duplicate, and retiring it is her press. Receipt
  `kb/receipts/cpl_library_s647_how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1.sql` (its `_rollback.sql` restores
  from `cpl_library_history`). "Adding CPL Coordinator & Noncredit Lead to MAP" (`...mwauxci5`) has ready draft
  `7a26c199` (2026-11-12 18:04Z), which answers her note (the MAP login link, the two role names bold, *Open Ambassador
  Module*, pictures 25% smaller); pictures 4, 5 and 14 show names or emails and need covering before it publishes. IACA's
  `regen` (`iaca-mvpmcjyl`, Crystal Nasio) waits on her file, a SharePoint deck a session cannot read. ELL IET reads
  33,971 of Sierra's 34,000 characters. The paragraph as it stood: lessons, *Moved from the lane (S650 checkpoint)*.

## Moved from the lane (S792 checkpoint 2, 2026-12-11)

**S791 (2026-12-10).** **Merged:** #4523 (a new piece drafts whole, a part at a time, with a time-left bar; its

## Moved from the lane (S792 checkpoint 2, the #3600 and #3560 lines)

**#3600 (S690, `9fc88a07`): the check line stays out of the reading text and out of new pieces** (the paragraph as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S736 checkpoint)*). **Not deployed:** `cpl-chat-deploy.yml` for `cpl-chat` and `library-revise-draft` waits for a plain session.

**NEXT (#3560):** deploy #3600 (a plain session); read the failing piece's findings on its card; then part 4 (Publish all, Add existing, redraft and republish), then part 3 (the progress bar). A plain session's work; conductor runs stay on collection.

## Moved from the lane (S796n night run, 2026-12-12)

- **Publish now and one queue check (S642, S643, S648):** shipped and deployed; detail moved verbatim to
  [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S669)*.

## Moved from the lane (S796 checkpoint, 2026-12-12)

Verbatim from `docs/reference/lanes/library.md`; #4619 built the Team Library this NEXT named.

**S792 (2026-12-10).** **Merged:** #4546 (#4501 piece 1: the blue wash and one filled button per step on Add; guard `tests/library_add_wash_buttons.test.js`) and #4553 (one drafting bar for a piece that drafts in parts; Copy link copies `#library/piece/<id>`, which opens that exact piece, and a sign-in returns to it). From S791: #4523, #4543 and #4531 (the private `cpl-library` bucket, build step 1 below). **#4477 step (2):** the drop saves to the bucket. **Open from S786 to S789:** Sam's magic-link browser check (#4441); the Cerritos record's public summary and Publish (#4440); the ELL record's `public_topics`; Kristen's Student Portal Guide 2027 as a Library web page (#4477).
deploy run by COBIx), #4543 (COBIx's #4523 note, fix 1: a new piece that names an earlier draft drafts in parts from
the starter, never down the edit path) and #4531 (build step 1 below: the private `cpl-library` bucket, 50 MB, its
read, add and change policies on the team phrase or a reviewer, no delete, home value `library`; applied through MCP).

**NEXT:** build the Team Library mock into the Library tab (#4501): the title Team Library; the hero with mini stories; full-width bottom sections; sortable list columns; one Details section (editable in place, Save with Your name; reword the three Edit details mentions); Clear filters; a one-sentence explanation on every button; each row's Sierra keywords (`cpl_library.public_topics`) with Edit keywords after the label; Open, Take off the Public Library and Replace file on one row, with an In the Public Library or Team only tag. Then topic chips (a new shared table and its governance entry first). **#4477 step (2):** the drop saves to the bucket. **Open from S786 to S789:** Sam's
magic-link browser check (#4441); the Cerritos record's public summary and Publish (#4440); the ELL record's
`public_topics`, Sam's in the Library tab; Kristen's Student Portal Guide 2027 as a Library web page (#4477). The
S789 paragraph and the Showcase pages (LIVE S780; NEXT the trades' top-program units, blocked until
`apprenticeship_launch_data.js` lands; part B's Replace press on CPL Funding in Motion is Sam's) as they stood:
[`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S792 checkpoint)*.

## Moved from the lane (S797 checkpoint, 2026-12-12)

Sam's four asks paragraph as S796 left it, verbatim:

**Sam's four asks on the New Exhibit Module guide (2026-12-12):** (a) the signature overlays the section below: #4649 (low-risk); (b) a picture never stretches past its natural size, capped at a slide's size: #4650 (`cobix-review`, waits on COBIx); (c) the logo flush left and *Back to Team Library* on a team piece, while a public copy keeps the public header: #4651 (low-risk); (d) resize and save an image on a draft (drag or arrow keys, snaps at 25, 50, 75 and 100%): **not built**, since no browser path writes a draft's HTML, so it needs a new write surface. #4649, #4650 and #4651 are out of draft; #4650 carries its Ready line on `0bf4f3ec`. **NEXT (asked of Sam, Fine or Change it):** (d) by the proposed default, a nullable width column on `cpl_library_pictures` (a migration, COBIx review, a `kb/governance_surface_map.json` entry), with the figure pattern updated in its three places; the alternative is a non-model draft-write mode in `library-revise-draft`. Then check every hero photo for a face under the signature and fix the four phone crops. Then topic chips (a new shared table and its governance entry first). **#4477 step (2):** the drop saves to the bucket. **Open from S786 to S789:** Sam's magic-link browser check (#4441); the Cerritos record's public summary and Publish (#4440); the ELL record's `public_topics`; Kristen's Student Portal Guide 2027 as a Library web page (#4477). The Team Library build list, the S789 paragraph and the Showcase pages as they stood: archive_3, *Moved from the lane (S796 checkpoint)* and *(S792 checkpoint)*.

## Moved from the lane (S800 checkpoint, 2026-12-12)

**Sam's four asks on the New Exhibit Module guide (2026-12-12) are built and merged.** (a) the signature overlays the section below (#4649); (b) a picture never stretches past its natural size, capped at a slide's size (#4650, COBIx cleared); (c) the logo flush left and *Back to Team Library* on a team piece (#4651); (d) **resize a picture on a draft** (Sam: *"build it"*, S797): #4655 adds `cpl_library_pictures.shown_pct` (null, or 25, 50, 75 or 100; migration `kb/migrations/2026-12-12_s797_library_picture_shown_pct.sql`, COBIx No blockers, applied, the check constraint read back) and #4656 the *Size on the page* slider on the card in `library.js` with `size_pictures` in `scripts/library_publish.py`, so the draft and the published page show the size (`tests/library_picture_size.test.js`, 21 checks). #4658 fixed the four phone hero crops (April 40%, Matthew H 16%, Connor 28%, Joey 12%; `HERO_FRAME` `py`). `HERO_FRAME` now has a second reader: the funding page's story hero (#4659, open), held equal by `tests/funding_story_hero.test.js`. **NEXT:** check every hero photo for a face under the signature (2 of 37 checked). Then topic chips (a new shared table and its governance entry first). **#4477 step (2):** the drop saves to the bucket. **Open from S786 to S789:** Sam's magic-link browser check (#4441); the Cerritos record's public summary and Publish (#4440); the ELL record's `public_topics`; Kristen's Student Portal Guide 2027 as a Library web page (#4477). The paragraph as S796 left it: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S797 checkpoint)*.

**PITFALL (S735): a session cannot write `public_summary` or any other public field.** `cpl_library_guard_public`
refuses every write of a piece's public fields except through `cpl_library_set_public()` with the team phrase or a
reviewer sign-in, the service role's migration included (migrate run 45719960204: *"Listing in the public library
needs the team phrase or a reviewer sign-in"*). The S735 summary migration was withdrawn from #3864, so
`adult-ed-cpl-starting-points` holds `public_summary` NULL; a person signed in adds it from the card's *Publish to
Public Library* form, which #3865 prefills from the internal summary.

## Moved from the lane (S801 checkpoint, 2026-12-12)

From `docs/reference/lanes/library.md`, *Status*, verbatim:

**DECIDED (Sam, S795, 2026-12-11, in session): the hero with mini stories is the rule for every view with a hero.** *"Looks so great with the mini stories in the hero. Let's make that the rule for all the views with the hero"*: the My CPL Story photo cycling with the story (name, caption, quote) set tight against it and the signature on the photo's lower edge, as in the Team Library mock (https://claude.ai/artifact/En9d8rhoLNRJ8Ar4Z8HLQV; source `CPLBrain/decision-sheets/20261211_library_redesign_piece2_full_width_mock.html`). Read as settling the signature on the photo, replacing #4501 ruling 3 (*"always on the wash, never on a photo"*); Sam may revise. Each hero view converts at its build; **DONE (S798, #4664):** all 37 photos checked at desktop width for a face under the signature; eight framed higher (Jorge, Garet, Corey, Marth, Eric, Connor, David, Doron; `dy` 70 to 90% in `HERO_FRAME` and the funding `FRAME` copy). A new story photo gets the same check before it ships in a hero. Long-piece revise drafting works (Sam, 2026-12-11: *"the long piece is working now"*).

## Moved from the lane (S802 checkpoint, 2026-12-13)

From `docs/reference/lanes/library.md`, *Status*, verbatim:

**S796 (2026-12-12).** **Merged:** #4619, the Team Library built from the mock (gold off the view tabs), and #4617 (the hero with mini stories). The S792 paragraph (#4546, #4553, #4523, #4543, #4531) as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S796 checkpoint)*. Hero photos 9 to 37 carry an estimated framing (`HERO_FRAME`); the four phone crops are fixed (#4658, below).

From `docs/reference/lanes/library.md`, *Next*, verbatim:

- **DECIDED and live (S801, 2026-12-12; merged S802 as #4686 and #4687, migration applied and live-verified): Sam's fifteen Team Library fixes after Start on "Module 3.1 - Leads and Coordinators"**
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
  (4). Template use and All Colleges are live (migration
  `kb/migrations/2026-12-12_s801_library_seen_all_colleges_template_use.sql` applied, S802). `tests/library_s801_fixes.test.js`.

## Moved from the lane (S805 checkpoint, 2026-12-13)

From `docs/reference/lanes/library.md`, *Next*, verbatim:

- **DECIDED (Sam, 2026-12-12, S801, in session): no stand-alone Remediate purpose in Start.** *"i wanted to eliminate
  the the stand alone remediate choice and have all materials remediated as a part of the procedure. if user wants to
  keep the current format and just remediate, they should be able to pick keep original file type."* A picked file is
  background for something new or filed as is; Kind: Keep the original file type runs the in-browser remediation. For
  typed as the Chancellor's Office or the system under College reads as Made for Chancellor's Office, and a college
  visual with a document to work from is its own piece, never the CPL Opportunity pair. Both titles fill from the
  file's name. `tests/library_start_one_door.test.js`. Built in #4680 (merged): Start with an uploaded doc no longer
  forces the college pair, errors show beside Start, the purpose is remembered per file.
- **DECIDED and built (Sam, Open Asks Sheet 201 card 2, 2026-12-12: "split"): item 13, a long verbatim document.**
  `SIERRA_MAX` stays 34,000; a long verbatim document is split by its own headings into per-section Sierra reads,
  words unchanged. One document stays in the Library; the split happens only on Sierra's read (`libraryParts` in
  cpl-chat), and `library-revise-draft` (`withContents`) adds a contents list. #4688 merged; both Edge Functions
  deployed from main by `cpl-chat-deploy.yml` (library-revise-draft run 49045050298 green; cpl-chat run 49045048248
  deployed, its smoke red on 7v, unrelated: see the Sierra lane).
- **Long pieces draft whole (Sam, 2026-12-10):** live (#4523, #4543); NEXT above. The bullet as it stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S792 checkpoint)*.

From `docs/reference/lanes/library.md`, *Status* and *Next*, verbatim:

✅ **New pieces and the drafter's data (Sam with Ashley Mooney, 2026-11-18; #3527, #3532; DECIDED
`d-library-duplicate-is-a-warning`, `d-library-start-drafts-and-reads-cobi-data`).** A duplicate is a warning with three
choices, and only on a matching working title and occasion. Start drafts at once on the piece's card. A no-change draft
offers Change what you asked. The drafter reads any COBI table or published file (`cobi_data.mjs`); a student count
under 10 reads `<10`; buttons open the college's MAP landing page (`reference_data.mjs`). Deployed (cpl-chat-deploy runs
107, 108). The full record: [`library_lessons.md`](../../library_lessons.md), *Moved from the lane (S683 Library side
job)*.

- **Pictures in a piece (Sam, 2026-11-11, #3095):** `cpl_library_pictures`, placed by `pictures.mjs`, checked on the card, written to `library/<slug>/img/`; tests `library_pictures`. The record: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

- **DECIDED (S669, 2026-11-16): the Credential Catalog (`library/adopt/`), #3405 built.** #3406: the Statewide and
  CPL-AI figures are header boxes that still filter; the introduction starts closed, review cards are short until
  opened, field groups fold (`cpl_catalog_folds`, layout only); Clear all filters sits by the chips. #3407: 16
  not-yet-evaluated credentials carry a CPL-AI course match chip by folded title and issuer (Certiport's Swift row held
  out; never from CIP alone). **NEXT:** COBIx's next step, scoring the 185 unreviewed credentials with issuer skill
  areas against harvested outcomes in `kb/_build_adopt_align.py` (a chip only for a clear standout at 0.20).

## Moved from the lane (S806 checkpoint)

From `docs/reference/lanes/library.md`, *Status*, *Next* and *Remediation*, verbatim:

**S805 SkyDunlin (2026-12-13, Sam driving).**
**Merged:** #4739, `scripts/cobi_snapshot.js` (views in `scripts/cobi_snapshot_views.json`; test `tests/cobi_snapshot_fixtures.test.js`) runs COBI's own code headless and saves each named step of a view as a PNG and a static HTML copy, from `--fixtures DIR` (JSON read live through the MCP) or `--live` on Sam's computer. Output stays in the gitignored `.cobi-snapshot/` (team-only records, never committed). First view `library`; capture https://claude.ai/artifact/BrNx29BDgPKeNLk2FzT5ug. Use and pitfalls: [`library_lessons`](../../library_lessons.md), *S805*.
**Open:** #4740 (low-risk), the Details form cleanup from Sam's marked screenshot (labels above fields in one grid, Made for beside Seen by, keywords first, empty facts folded into *Not recorded yet*) and **Retire renamed Delete**: a listed piece is unlisted through `cpl_library_set_public()` first, then `retired_at` is set; `tests/library_details_and_delete.test.js` (13 checks). #4742 (low-risk), the fold summary as a filled button, *Start a New Document*. #4741 (high-risk; COBIx: No blockers on `ddc6eb11`): `library-publish.yml` and `scripts/library_publish.py --write` remove `library/<folder>/` for a piece deleted since `DELETE_SINCE` 2026-12-14 whose url is that folder and that no live record shares; receipts under `kb/receipts/library_publish/removed/`; governance map entry updated. **NEXT after #4741 merges, one small PR (COBIx's three non-blocking follow-ups):** wrap `remove_phase()` in try/except so a read error lands in `skipped` and never blocks that run's published drafts; page the live-record read in `remove_phase` (or filter it `&url=like.*library*`) so a live record past the PostgREST cap still protects a shared folder; one Library help line: restoring a record does not bring its page back (a `git revert` of the removal commit, named in the receipt).
**DECIDED (Sam, 2026-12-13, in session):** Delete wipes the piece from the public library too (*"i need a way to delete a document from the list"*; *"delete should wipe it (the same version) from the public library as well"*). Take off keeps the team record and removes no page (*"take it off the public library probs shouldn't delete the original on team library. it would just remove the public view while leaving the origianl for further revision if needed"*). The one next-step action is a filled button (*"I want to use typical buttons for the action items that need the real focus to take the next step"*; CLAUDE.md).
**The improved mock** (private, a design canvas, source in no repo): https://claude.ai/artifact/PcNhcji8rCRLhSuDxxUeYZ, the current tab beside a proposal. **NEXT:** the rest of that mock, each its own PR, before and after captured with `cobi_snapshot`: the four-step tracker and tabs bar; one status area for the four repeated status lines; the smaller hero. Topic chips (below) wait behind Sam's UI work.

✅ **Four finished pointer lines** (a piece's link beside a file, any file, Start a piece, the team phrase lists publicly): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S783 checkpoint)*.

✅ **The page in Malone's look, the box's line beside its field, the public 25px target floor, the CPL Initiative overview, the JST guide, version stamps off Pages, Create as one form and DSP Version 3:** moved verbatim to [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S735 checkpoint)*.

✅ **Who a piece is made for** (Sheet 120, built S459: `for_kind`, `for_category`, `for_name`; **Make a visual**): the paragraph as it stood, [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

✅ **New pieces and the drafter's data (Sam with Ashley Mooney, 2026-11-18; #3527, #3532):** verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S805 checkpoint)*.

**LIVE (#3909, S744): a Library button opens the landing page on its exhibit** (`?Exhibit=<MAP ID>`): moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S753 checkpoint)*.

✅ **Version 22 and the List** (2026-11-05): moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (tender-fermi, 2026-11-10)*.

- **The Microsoft 365 connector bullet** (superseded by upload only, S789): verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S789 checkpoint)*.

- **PR 2, the move (call 5):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/library.md (S787 checkpoint)*.

- The noncredit visual's bullet (published 2026-11-06) moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S605)*.

- Three standing notes (the open-asks series record, a film re-render's record, Sam's sheet 47 to 49 calls) moved verbatim to
  [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (SkyLoop)*.

✅ **① One card per project and ② the one panel are built (S509, #2538).** Their records moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S650 checkpoint)*.

✅ **③ Remediation in the browser (S509) and ④ ⑤ the contrast checks (S510, S511) are built.** Their summaries moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S653b, T9)*.

✅ **⑥ to ⑰ are built** (S512 to S576): `docs/library_lessons.md`, *Moved from the lane (S667 checkpoint)*.

✅ **⑪ Revise and remediate from the one box** (Sam, 2026-10-29; S520's side session): the paragraph as it stood, [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

**S796 (2026-12-12):** #4619 and #4617 merged; the paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S802 checkpoint)*.

**The check run, the S735 pitfalls and the publish prefill (#3865):** the check-run paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S765 checkpoint)*.

**LIVE: Publish now shows one status line (#3562):** verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/library.md (S786 checkpoint)*.

**#3600 and the #3560 NEXT (S690):** the two paragraphs as they stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S792 checkpoint 2)*.

Sam's ask (2026-10-28) and his comments on mockup Version 10 are in [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S510)*; his words in short: *"make it easy for a user to drag and drop their decks (or other docs) into the library and run a remediation process."*

The mockup as Sam left it (Version 20) is described verbatim in [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S509)*.

**The Chancellor's address** is on Pages with its film: lessons S531.

## Moved from library_lessons.md (S806 checkpoint)

Verbatim, the oldest sections of `docs/library_lessons.md` (their headings demoted one level):

### S531 SkyOlallieberry (2026-10-30): the Chancellor's Summit address, a public page with its film

- **Live** at https://cpl-initiative.github.io/cpl-project-tracker/library/chancellor-summit-address/ (#2592; CPLBrain#565).
  Sam: *"Can I host it from git or the library itself?"*, after his Library record linked SharePoint, which only RCCD
  opens. The page is `library_page.py`'s copy of a source in the vault, with the public header, the film (13.7 MB,
  H.264 CRF 23, AAC 128k, faststart), captions as a default WebVTT track, and the transcript under its own heading.
  `tests/library_pages.test.js` (8) holds a film page to that; `a11y.config.js` sweeps it light and dark.
- **The vault encodes and the session carries.** Handoff 531 planned a tracker workflow, which would need the Drive
  file's id in this public repo. The vault's runner (`tools/video_accessible.py`, a job with `web`) commits the web
  MP4 to its branch; the session copies it to `library/<slug>/` and deletes it from the vault branch before review.
- **The high end.** Sam: *"Her voice audio still has distortion on the high end, not sure you can fix that."* The
  recording clipped at capture. An `ab_of` job rendered the loudest 40 s five ways, each at -16 LUFS so the louder
  one never wins. Round 1's dynamic treatments moved 3-8 kHz only 1-2 dB, because the source runs compressed (LRA 4);
  round 2 set their thresholds under the average. Sam picked *gentle* (a light de-esser and a 3 dB shelf above 6 kHz):
  *"Ok, still has the distortion but nothing you can do about that. gentle sounds the best to me."* In the full film
  it lowers 3-8 kHz 6.5 dB and above 8 kHz 12.2 dB (`cpl_memory` `sam-chancellor-address-gentle-high-end-2026-10-30`).
- **Settled:** Sam repointed the address's Library record to the Pages address himself on 2026-10-31 (read by S540;
  Sierra reads a `library/` page only through a record that links it). Still open: filing the gentle MP4s from run
  41139746530 to CPLLibrary.

### Archived

The sections from S338 (2026-10-06) to S458 (2026-10-23) moved verbatim to [`library_lessons_archive`](library_lessons_archive.md) at S557.

*S459 to S467 (2026-10-23 and 24) moved verbatim to [`library_lessons_archive.md`](library_lessons_archive.md) at S577.*

The sections from S468 (2026-10-24) to S509 (2026-10-29) moved verbatim to
[`library_lessons_archive_2.md`](library_lessons_archive_2.md) (SkyBeacon, 2026-11-06).

*S509 and S510 (2026-10-29: the build to Version 20, the lane's S510 move, a deck's contrast) moved verbatim to
[`library_lessons_archive_2.md`](library_lessons_archive_2.md) at the S683 Library side job's checkpoint.*

*The lane's publishing-model and check-run paragraphs (parts 1 and 2 of #3560, S687 and S688) and six shipped records
moved verbatim to [`library_lessons_archive_3.md`](library_lessons_archive_3.md) at the S690 checkpoint.*

*S511 to S518 (2026-10-29: a Word document's, a PDF's, a workbook's and a chart's contrast; each picture and title box with its slide) moved verbatim to [`library_lessons_archive_3.md`](library_lessons_archive_3.md) at the S735 checkpoint.*

### Moved from the lane (S512)

✅ **④ A deck's contrast is checked (S510).** Each text run's color (its own, else inherited through list style, layout, master and theme) is measured against the fill the words sit on: the shape's own, else the topmost shape drawn before it covering its middle (the layout's and master's own shapes included), else the slide's background through layout and master. Below 4.5:1, or 3:1 for 18pt or 14pt bold, each slide's color pair is one *Needs you* item showing the words both ways, with the nearest passing color of the same hue ticked as the fix; *Remediate and download* writes it onto those runs. Text over a picture, chart, table, gradient or pattern is named for a person (one item). On the five team decks, 6 findings, each confirmed on a render; the first build, against the background alone, reported 72 (`docs/library_lessons.md`, S510). Tests: `library_remediate` (8), `library` (16).

✅ **⑤ A Word document's contrast is checked (S511).** Each run's color (its own `w:color`, its character and paragraph styles through `basedOn`, the defaults; a theme color with its tint or shade) is measured against its highlight or shading, the paragraph's, the table cell's, else the page color. `auto` never fails. Text in a text box, on patterned shading or in a table its style shades is named for a person (one item). One *Needs you* item per color pair, the fix written as the run's `w:color`. On the team's 82 Word files the findings held on renders (white headers on `#8EAADB` in the quarterly reports, small gold on white in the guidance memo, a stray white-on-white run in the spring update). Tests: `library_remediate` (9).

### Moved from the lane (S513)

✅ **⑥ Headers, footers and text boxes join a Word document's contrast (S512).** Every `word/header*.xml` and `word/footer*.xml` is read beside the body, its item saying *in a header* or *in a footer* and its fix written in that part. A text box's words are measured on its own fill, or on the page when it has none; Word's VML copy in `mc:Fallback` is skipped, so nothing counts twice. A box its theme fills, or a VML-only box, is named for a person. On the team's 84 Word files: one new finding, the fact sheet's gray header line (`#888888`, 3.5:1), held on a render. Test: `library_remediate` (70).

### The ELL IET and DSP pages, Version 2 (Sam's S482 asks; built S482 and S483)

Both agency visuals are on the template at Version 2, each card ending in example articulations and the people in the
conversation, and both are the public copies (Sam, Sheet 129 cards 2 and 3, *replace*, 03:53Z 2026-10-26). Sierra reads
the ELL IET page whole: production reads 31,000 characters a page (cpl-chat-deploy run 40329644423, 13:21Z; smoke run
40331201968, run alone, passed). The full record moved verbatim to
[`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane (S490)*.

### Moved from the lane (S514)

✅ **⑦ A PDF is fixed at its source (S513).** Remediate on a dropped PDF reads its Info, catalog and XMP and changes nothing: what it carries (tags, language, title, text), the program that made it, any Library record that matches, the export steps, and *Choose the source .pptx* or *.docx*. Detail and the 55-file run: *A PDF is fixed at its source (S513)*. Tests: `library_remediate` (81), `library` block (16).

### Moved from the lane (S515)

✅ **⑧ A workbook is remediated (S514).** Remediate on a dropped .xlsx sets the title and lists a sheet at its default name (renamed everywhere it is referenced), alt text per picture and chart, a table with no header row (listed, never switched on), data with no table, and merged cells. Detail and the six-workbook run: [`docs/library_lessons.md`](../../library_lessons.md), *A workbook in remediation (S514)*. Tests: `library_remediate` (95), `library` block (16).

### Moved from the lane (S516)

✅ **⑧ A workbook is remediated (S514) and ⑨ its contrast is checked (S515):** each cell's font color against its own fill, the fix written as a new font and format so cells sharing the old one keep it; a styled table, a patterned fill, words colored inside a cell and conditional formatting are listed for a person. Detail: [`docs/library_lessons.md`](library_lessons.md), *A workbook's contrast (S515)*. Tests: `library_remediate` (109).

### Moved from the lane (S517)

✅ **⑩ A workbook's conditional formatting is measured (S516):** each rule's colors against every cell in its range, one item per format, fixed by a copy that only the failing rules point at. Detail: [`docs/library_lessons.md`](library_lessons.md), *A workbook's conditional formatting (S516)*. Tests: `library_remediate` (121).

✅ **③ Remediation in the browser is built (S509).** Remediate on a dropped .pptx or .docx reads it here (`library_remediate.js` over the vendored `jszip.min.js` 3.10.1, MIT, loaded on demand like `docx.min.js`) and reports, as the mockup draws it, *Fixed for you*: the title (from the first slide's title or first heading, a generator's stock title counting as none), the language, table header rows, a picture on most slides (a logo) marked decorative as Office writes it; and *Needs you*: alt text per picture and chart, with its thumbnail and a draft from the slide's or section's words, or Decorative; an empty slide title; slides with no title box (one item); crowded slides' reading order (one item); a document with no headings. *Remediate and download* writes the answers into a fresh read and hands back `<name>_Remediated.<ext>`, the date code kept; *File it in the Library* opens the filing form. A chart's draft comes from its own numbers. *Draft from the picture* (Sam, 2026-10-29: *"We do a lot of MAP screenshots and hoping you can decipher them and at least take a shot at alt text"*) sends that one picture, shrunk to 1568 pixels, to the `alt-text-draft` function (S509, v1; checks the team phrase itself; writes nothing), which asks Claude; *Draft every picture* runs all. Tried on four team files; all reopen. Tests: `library_remediate`, `library` block (16).

## Moved from the lane (S807 checkpoint)

From `docs/reference/lanes/library.md`, *Status*, verbatim (S806's block, the 2026-12-13 rulings and S807's first paragraph, superseded by #4761 to #4766):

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

**S807 SkyPlover (2026-12-14):** #4745 merged (one test-file conflict with #4747: both blocks kept, pushed once). COBIx's
follow-ups closed: #4756 and #4757 guard every numeric character reference past U+10FFFF (`new_page.mjs`,
`sierra_text.mjs`, `apply_edits.mjs`, cpl-chat's `libraryPageFull`/`libraryParts`, `library.js`), so one bad reference no
longer 500s a draft or a Sierra turn; cpl-chat's copy goes live at its next deploy. **NEXT** unchanged: the open-piece
PR in `library.js` (S806's list).

## Moved from the lane (S808 checkpoint)

**Open:** #4765 (low-risk, head `ab0f3cf6`): Adopt's Dark *Show the introduction* control was 3.05:1, now a `--hero-link` token (Dark: `--title`, 5.19:1); adopt stamped (`library/adopt/accessibility/20261214-051209Z.txt`); section E includes adopt (floor 19); its `fast` fails only on the red-main test. #4766 (low-risk, head `53a9acef`, `test` green): *Choose your Organization* (filters `cpl_library.division`; CPL is `cobi`, the default; the others are empty today), status chips with counts, three sortable columns Piece, Status, Next step (Status in workflow order through `trackStep`, default ascending; Updated gone; Kind and set under the title), a Guide button that opens *How the Team Library works* in the sidebar and replaces the Rules fold, one 14px sans type (the Team Library title and the hero's story signature stay serif). `npm run a11y` was not run on it.

## Moved from the lane (S810 checkpoint)

**S807 SkyPlover (2026-12-14, Sam driving).** S806's block, Sam's 2026-12-13 rulings on the Team Library mock and S807's first paragraph, as they stood: [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S807 checkpoint)* (rows `r-library-details-form-labels-tags-sam-2026-12-13`, `r-library-choose-organization-sam-2026-12-13`, `r-library-a11y-line-on-all-materials-sam-2026-12-13`, `r-library-human-a11y-review-sam-2026-12-13`; mocks on #4744). Built: items (1) and (2) of that NEXT.
**Merged:** #4745, #4747, #4756 and #4757 (every numeric reference past U+10FFFF reads as nothing), #4761, #4762, #4763, #4764.
**LIVE: an open piece (#4761).** A resizable sidebar beside the list (min 320px, leaves 360px of the view, covers it below 900px; its own grip, since `CPL_COMMONS_SUBJECTS.sidebar` has a 360px min); the four-step tracker Requested, Drafting, Review, Public; the draft in a section under the list with *Publish to Internal Library* (filled), *Ask for changes* (chips: Use plainer words, Add a question, Add a quiz when none) and *Publish to Public Library*; the Details form per the rulings. `quiz`, `as_written` and `parts` go to the draft writer; a click handler injected into the srcdoc frame (no `allow-same-origin`) keeps contents anchors in the draft; an older draft's Ask Sierra chip is hidden in the preview only. Test `tests/library_open_piece.test.js` (61).
**LIVE: the team-only lock (#4762 server, #4763 UI; COBIx No blockers on `c9b89439` and `11fdb606`).** `cpl_library.public_allowed` (not null, default true), `public_allowed_by`, `public_allowed_at`; trigger `cpl_library_team_only_trg` (`cpl_library_team_only()`) refuses, when No, a listing, `publish_target='public'` and a url at a Library Pages address, for every writer; setting a listed piece to No unlists it and resets `publish_target` to internal. `library_publish.py --write` skips a No piece (`skipped`, `team_only`); `library_check.py` skips it. Migration `kb/migrations/2026-12-14_s808_library_team_only_lock.sql` plus rollback, applied by supabase-migrate run 49212282068; live read ~04:33Z: 72 records, 72 Yes, 0 No, the trigger present (on #4762). **No blocks Internal too** (both buttons put the page on Pages); a page already on Pages keeps its address after No until Delete. The UI: Start asks *Can it go in the Public Library?* (required, nothing ticked); No hides every publish control with *Team only: this piece is not published to the Library's pages.*; Details *Change to No* and *Change to Yes* each confirm; every `public_allowed` PATCH sends `updated_by`; More Details shows *Team only, set by <who>, <date time UTC>*; a refused write shows PostgREST's message. *File it as is* and remediation inserts are not gated (default Yes). Test `tests/library_team_only_lock_ui.test.js` (34).
**The accessibility line (#4764):** `scripts/library_a11y_line.py FOLDER` (the engine, report and stamp of `library_check.py`, with the automated-only label) put it on `chancellor-summit-address`, `cpl-opportunity` and `ell-healthcare-pathways-cpl-starting-points` (reports in each folder's `accessibility/`, dated Dec 13, 2026, California, from checks at 04:46 to 04:52Z); `tests/library_check_footer.test.js` section E.
**#4765 and #4766 merged (Dec 14, 07:05Z and 06:35Z):** the *Open* line as S807 left it, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S808 checkpoint)*.

**Sam's four asks on the New Exhibit Module guide (2026-12-12) are built and merged** (#4649, #4650, #4651, #4655, #4656, #4658; the hero-photo check is done, S798, #4664): the paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S800 checkpoint)*. **NEXT (after the S807 build queue above):** topic chips (a new shared table and its governance entry first). **#4477 step (2):** the drop saves to the bucket. **Open from S786 to S789:** Sam's magic-link browser check (#4441); the Cerritos record's public summary and Publish (#4440); the ELL record's `public_topics`; Kristen's Student Portal Guide 2027 as a Library web page (#4477).

## Moved from the lane (S812 checkpoint 2)

**S810 SkyGodwit (2026-12-15, Sam driving): Start, the sidebar and Edit text, from Sam's demo with Kristen (Module 3.3 Counseling Faculty).**
- **#4810 merged:** an Add word beside the tag box (Sam: *"need an add button"*).
- **#4809 (merged 00:42Z Dec 15, head `dbe834f6`, COBIx No blockers; high-risk for its migration):** a dropped file has no *File it as is*; Start's box folds after Start; opening Start closes the previous sidebar; Made for gains *All colleges* (`for_kind` `'colleges'`) and *A specific college*. Migration `kb/migrations/2026-12-15_s810_library_for_kind_colleges.sql` through `.apply`, applied by supabase-migrate after the merge. **LIVE (S811):** a live read shows `cpl_library_for_ck` accepts `'colleges'`; it is on the migration's receipt.
- **RULED (Sam, 2026-12-15): every drafting choice lives in the new piece's sidebar.** Sam: *"as i'm working with it, it might make sense to put all the choices needed to draft a new doc into the side bar. Many of the choices are repeated but don't carry over from the main entry box to the sidebar"*. Approved mock https://claude.ai/artifact/Mq8wTVta5v6FZtLzq4rHy2. **Start drafts nothing:** it asks the file, title, name and instructions (a dropped file keeps Kind; a fold for the college CPL Opportunity pair, with the public question for the pair only), files the record and opens the sidebar. This supersedes Sam's 2026-11-18 *"draft once you click start"*, by his approval of the mock that says so. The sidebar: words as written, Quiz (keep the document's own, a new one, none), Based on (templates first), the public question (required), Made for, Seen by, Kind, Group, More about it, Instructions; *Make the draft* PATCHes the record, then drafts, sending `quiz_keep` and `based_on`. A published piece shows *Edit this page* (filled), a revision *Revise the draft*. **LIVE (#4812, merged).**
- **#4811 and its follow-up #4814 (merged; `library-revise-draft` deployed, cpl-chat-deploy run 49436206168):** the drafter takes `quiz_keep` and `based_on`; a kept quiz reads only the documents, and with no quiz in any of them the quiz is off (no more 502 *Try again* loop). Guard: `tests/library_draft_quiz_and_frame.test.js`.
- **LIVE S811 (#4815, merged; COBIx probed 12 script payloads, all came out clean): Edit text.** Sam: *"how hard would it be to allow user to edit right in the draft?"*, then *"yes, build it as mocked and add Edit text"*. Corrections typed straight into a draft in the sandboxed frame (no `allow-same-origin`): a script injected into the srcdoc turns on `contenteditable` for headings, paragraphs, list items and quiz wording and posts the edited HTML out by `postMessage`; the Library sanitizes it (the page's own scripts kept, nothing new), saves a new draft version (Restore undoes), and re-runs the accessibility check; the public copy stays until Replace. COBIx reviews it.

## Moved from library_lessons.md (S812 checkpoint 2)

Verbatim, six sections of `docs/library_lessons.md` (their headings demoted one level):

### Moved from the lane (S577): remediation items ⑥ to ⑰

✅ **⑥ Headers, footers and text boxes in a Word document's contrast (S512), ⑦ a PDF read at its source (S513; written since S553, ⑮ below), ⑧ a workbook remediated (S514), ⑨ its contrast (S515) and ⑩ its conditional formatting (S516).** Each full record moved verbatim to [`docs/library_lessons.md`](../../library_lessons.md), *Moved from the lane* (S513 to S517).

✅ **⑪ A chart's contrast is measured (S517)** in a deck, a document or a workbook: series against the plot area, Office's own colors as drawn, its words against what they sit on. Detail: [`docs/library_lessons.md`](../../library_lessons.md), *A chart's contrast (S517)*. Tests: `library_remediate` (135).

✅ **⑫ Remediation drafts first and files as it opens (S517, Sam's session, #2552 to #2554).** Each picture is drawn with its slide and drafted before the report opens (Claude from the picture and its slide's words, a QR code from the address the page reads, a video from its name); the person keeps, edits or redrafts, or uses *Keep all*. One bar, a part per WCAG 2.2 check, counts down to the Chancellor's Office review, the standards beside the header (the CO's 2025 certificate, which Sam shared). A file is a Draft in the Library the moment it opens (`cpl_library.remediation`), and two boxes count and filter it; the download opens its form for the SharePoint link. Sam: *"the library is functioning as much as a work space for all docs as a repository."* Detail: [`docs/library_lessons.md`](../../library_lessons.md), *Each picture with its slide (S517, Sam's session)*.

✅ **⑬ Each slide beside its item, empty boxes removed (S518, #2556).** Detail: [`docs/library_lessons.md`](../../library_lessons.md), *Each slide beside its item (S518)*.

✅ **⑭ A title box for every slide, a script in the notes, the deck's own slide order (S518, #2557; `slide-script-draft` v1).** Detail: [`docs/library_lessons.md`](../../library_lessons.md), *A title box for every slide (S518, later)*.

✅ **⑮ Every draft applied as the report opens, and a PDF written (S553, 2026-11-02; Sam: *"a full remediation without waiting for confirmation on each element but then present the elements remediated as it does now for any edits needed"*).** Every alt text, slide title, sheet name and contrast fix is in the file from the start under *Remediated for you, to edit as needed*; *Needs you* holds only what has no words or needs a person in the program; Keep and Keep all are gone. A PDF gets *Download the remediated file*: its title, language and title display written as an incremental update that keeps every byte (55 team PDFs verified); tags, pictures' alt text and a scan's text stay at the source, each an item with the steps and *Choose the source*. `.pptm`, `.ppsx`, `.docm`, `.xlsm` read as their kin; other kinds say what to do. Detail: [`docs/library_lessons.md`](../../library_lessons.md), *Every draft applied, and a PDF written (S553)*. Tests: `library_remediate` (178), `library` (270).

✅ **⑰ Last modified first, a quieter project count, and the draft's version named (Sam, 2026-11-05).** The register
sorts by each piece's `updated_at` (falling back to `made_on`), so a group sits where its most recently changed piece
does, and a project card's *Updated* date reads the same field. The project card's 176px "2 pieces" tile became a small
muted label to the title's right (*"shrink the chip and put it to the right, so it doesn't get focus and the title is the
focus"*). A ready draft now reads *Version 3 is ready to review* and *Version 2 stays public until you replace it*: the
card said "Version 2" over "A draft is ready," and Sam read Version 3 as missing. Tests: `library` (279).

✅ **⑯ Finish remediation from the card (S554, 2026-11-02; Sam: the team's remediations sat in the Library with no intuitive way to complete them).** The Library keeps a remediation's record, never its file, so three records (two decks, one PDF, 2026-10-29 and 10-30) sat at *Not filed* and *In remediation* with only *Revise and remediate*, which asks a session to rebuild. A record left In remediation with no link now offers **Finish remediation**: a chooser for the kinds remediation reads, opening the report bound to that record; its download marks the same record Remediated and opens its form for the link. A remediated record with no link makes *File it* its first action. Detail: [`docs/library_lessons.md`](../../library_lessons.md), *Finish remediation from the card (S554)*. Tests: `library` (275).

**NEXT:** the other inputs the bar shows people doing most, in that order (Sam's framing); a chart's per-label colors (`c:dLbl`) when he asks; a tagged PDF's pictures drafted and written (`/Alt` on each Figure, which needs the picture's bytes out of the page's content) when a dropped PDF shows the need. The Chancellor's Office review still certifies.

### 2026-11-05 SkyBarnard (S577): revise a visual from its card

Sam said "Build it" to SkyMice's plan. The card's Draft it now calls `library-revise-draft`, which asks Claude for edits
to the Pages copy, each an exact passage occurring once, so every byte the request did not ask about stays; the
draft lands in `cpl_library_drafts` and the card offers Open the draft and Replace the public copy; `library-publish.yml`
publishes approved drafts every three hours with a receipt (#2791). The function holds no service key: it reads and
writes with the caller's own credential, so the table's policies and history trigger stand as they do for the page.
The MCP migration timed out on its confirmation prompt; `supabase-migrate.yml` applied the same file from the branch.
The function deploys through `cpl-chat-deploy.yml` once #2792 adds it to the choices (Sam: "Deploy it").

### 2026-11-05 SkyCartwheel (Library side session): revise on the card, and the List

Sam pressed *Ask for more changes* on ELL IET's ready Version 3 and "nothing seemed to happen". Three lessons came out of it.

- **A control that acts somewhere else reads as one that did nothing.** The click worked: it scrolled up to the box at the
  top of the tab and focused its Instructions, with the box's heading and the piece's name off the screen, far from the
  card he pressed. Version 22 puts the box, its answer and its errors on the card itself (`sayOn`), and a piece found
  anywhere opens its own card or row.
- **More changes to a draft must start from the draft.** Start on a ready draft wrote a fresh `regen` (dropping
  `ready_at`, `draft_id`, `draft_url`), and `library-revise-draft` always read the public copy, so more changes to
  Version 3 would have come back built on Version 2 with Version 3's changes gone. A request now names its base
  (`based_on_draft`) and keeps every earlier draft (`regen.earlier`); the box starts with no documents, because the ones
  the draft was made from are already in it. `tests/library_revise_draft.test.js` D fails on the old behavior.
- **A draft held only at a claude.ai link is out of reach of the machine.** Neither `library-publish.yml` nor the edge
  function can read claude.ai, so Replace waited on a queue session. SkyCartwheel stored S557's Version 3 Pages copy as a
  `cpl_library_drafts` row (migration `2026-11-05_library_ell_iet_v3_stored_draft.sql`, sha256 in its header).

Two smaller ones from the build:

- **An iframe's `srcdoc` set after it is in the page fires its first load for about:blank.** The draft check read an empty
  page and reported no title and no language; set `srcdoc` before appending the frame.
- **A seeded a11y target measures what the unseeded one never opens.** `cobi:library` reaches only the locked view. The
  seeded `library-list` target, with a panel open, found the Details links at 20px and a skipped heading level; the
  Cards view had hidden both behind a closed Details. A lead word in `--seal-blue` vanished in dark mode, found by the
  dark screenshot; a lead takes `--cobalt` (the link role every theme defines) and weight, never a second color.

Fable advised on the flow (one public copy, at most one draft, four states, the next step on the card; "promise a check,
not a repair"). Sam: "Version 22 looks better"; "Do we need the One chip? Why not put focus on the title"; then the List.

### Moved from the lane (SkyCartwheel, 2026-11-05)

- **Revise from the card, no session (built S577, SkyBarnard; Sam, 2026-11-05: "Build it").** On a piece with a Pages
  copy, Revise and remediate's request now offers **Draft it now**: the edge function `library-revise-draft` reads
  `library/<slug>/` from Pages, asks Claude for edits (each an exact passage occurring once, all or none, the page's frame
  kept; `apply_edits.mjs`), stores the draft in `cpl_library_drafts` and sets `regen.ready_at` and `regen.draft_id`, all
  with the caller's own credential. The card offers **Open the draft** and **Replace the public copy**; every three hours
  `library-publish.yml` (`scripts/library_publish.py`) writes an approved draft to `library/<slug>/index.html` with a
  receipt (`kb/receipts/library_publish/`), commits to main, then moves the record (Version N+1 Current, the one before
  Replaced, Changes to make and regen cleared), guarded on the `updated_at` it read. A piece with no Pages copy, a
  SharePoint file, or only a linked document still goes to a session (Copy the request). Governance: dismissed with
  reasons (`table:cpl_library_drafts`, `function:library-revise-draft`, `workflow:library-publish.yml`). Migration
  `kb/migrations/2026-11-05_library_drafts.sql` (rollback beside it); the function deploys with `cpl-chat-deploy.yml`
  (`function: library-revise-draft`). Tests: `tests/library_revise_draft.test.js`, `tests/library_publish_test.py`.

### 2026-11-05 SkyRoundoff (ELL IET Version 4; the List's band order)

Sam's Revise request (15:42Z): *"move the grantee sections each to a tab on the visual so there is a main section and a
tab for each project"*. On seeing the draft: *"new visual looks wonderful!"*

- **The card answers before a session starts.** `library-revise-draft` had a machine draft ready two minutes after the
  request (b1925d33, 15:44Z). The session's build from the vault source took `regen.draft_id`; the machine draft moved to
  `regen.earlier`, kept rather than dropped, and the migration's guard named it.
- **`scripts/library_page.py` writes the public path.** Building a draft with it changes `library/<slug>/index.html`;
  copy the result aside and restore the file before committing, or the public copy changes without Replace.
- **axe sees only the shown tab.** `npm run a11y` passed on the Overview while every project tab failed target size
  (contact emails at 22.8px). A tabbed page needs each tab selected and checked; the 390px and 1440px pass did that.
- **Tabs add text Sierra counts.** Tab names, a heading per panel and the Overview's project lists took Version 3's
  33,273 characters to 35,104; trimming the repeats brought it to 33,979 of `LIBRARY_TEXT_MAX` 34,000.
- **A sort key for "none" must be a letter.** The List engine orders bands A to Z by `localeCompare`, and ICU puts
  `~` before digits; a band with no modified time takes `z` so it goes last.
- **Merging `main` into a branch carries `main`'s `kb/migrations/.apply`** and fires `supabase-migrate.yml` on that
  branch (run 42061383625 on #2808). The V3 migration it named is guarded, so it could not write twice.

### 2026-11-05 SkyFlipFlop: Version 5, the Initiative at a glance

Sam's Revise request (18:30Z): *"add a brief high level overview of the Chancellor's Office CPL Initiative as a visual with a
link on this page"*. Then, in session: *"is there a way to do this from the Library on the fly without opening a session or
waiting for an overnight cron?"*, *"I just integrated grokbot, so if we could pass it to a bot to do from the Library,
advise"* and *"I could add a bot specifically trained for this by you"*.

- **The card already does it on the fly.** `library-revise-draft` drafted the change 27 seconds after the request
  (22d6f5de, 18:30:45Z). What a session adds: the change lands in the vault source, so the next rebuild keeps it; a browser
  a11y pass of every tab; and Sierra's character budget, which the machine draft overran (about 900 characters over
  `LIBRARY_TEXT_MAX`).
- **Sierra's budget sets the size of any addition.** Version 4 sat 21 characters under 34,000. Version 5 made room by
  shortening two phrases repeated 14 and 7 times; the build checks both counts, so a moved phrase stops the build.
- **The top cards open what they count** (Sam, in session: *"can you make the top cards clickable so they go to the items
  they are counting?"*, then *"this should be a rule for all visuals if advisable"*; now a Presentation rule in `CLAUDE.md`).
  The figure is the link and the whole card takes the click; the participants card stays plain, its figure summed from a
  line on six tabs. `npm run a11y` failed the first try: a focus ring moved to the card is no ring on the link.
- **A stored draft is kept as made.** `cpl_library_drafts_guard` refuses any change but the publish stamp, so the first
  try at adding the card links to the stored draft failed (receipt `..._v5_card_links_42088269186.json`). The next build of the
  same version is a new draft row, and the one it replaces joins `regen.earlier`.

## Moved from the lane (S814 full checkpoint)

The S813 paragraph and the S814 emergency checkpoint's S814 line, verbatim as they stood in `docs/reference/lanes/library.md` (#4840 merged at 13:55Z; #4843 and the `library-revise-draft` deploy then carried out NEXT (0)):

**S813 SkyKnot (2026-12-15, Sam driving): sort, focus, Close and sidebar mock 2;** S809's sort paragraph moved to [`library_lessons`](../../library_lessons.md), *S813*. **RULED** `r-library-sort-focus-close-sidebar-mock-sam-2026-12-15` (Sam, about 13:23Z): newest first by last updated; the clicked row keeps focus and the sidebar matches it; no sidebar opens on a plain arrival; a Close button; *"show me another mock we can work together on"*. **DECIDED (conductor):** the default sort is *Last edited*, newest first (replacing Dec 13's Status order); a piece's address still opens that piece; "the page" is the document opened inside the Library (the draft section and the full page), each with a top row that stays in sight and a bordered **Close**. **IN REVIEW (#4840, ready, low-risk, head `83606880`, branch `claude/library-sort-focus-close-s813`):** a guard in `activate()` (no path opened a sidebar on a plain load) and a piece's address opens on a return visit; a title whose file opens on another site no longer leaves the sidebar on the earlier row; the open row gets `lib-rowcur` and `aria-current`; the draft and the full page each get one bordered Close in a sticky top row. Guard `tests/library_sort_focus_close.test.js`; the external-file title path has no test. **NEXT (1):** see #4840 through and check its four behaviors live. **Mock 2 waits on Sam** ([Team Library sidebar: mock 2](https://claude.ai/artifact/MzNyEf6PBapziGzpgCiMdX), 13:26Z, private to Sam; source `CPLBrain/decision-sheets/20261215_library_sidebar_mock_2.html`; his comments: `read_comments`, slug `a9f9b513-183a-48af-bfae-feea19b0dbce`): fourteen numbered notes, among them newest first, the pressed row marked, Close, a frozen sidebar top row, *Published* with where, *"Changes asked. COBI is making the new draft."*, one labeled line per fact, *File: not in the team folder yet*, sentence-case labels, three form groups, *Record status*, Save and Cancel in a bottom row, and (note 14) Export as PDF and Export as Word. Nothing in the real sidebar changes until he answers; no Library record (a working mock). **Sam's second ask (about 13:30Z)** `r-library-revise-must-draft-on-page-and-export-sam-2026-12-15`: *"when i clicked revise, i gave it the same request and it did not start the draft process but directed me to a claude session. i believe we stopped that practice and now just have it routinely draft on the fly with the timing bar. advise"*. **Cause** (`p-library-drafted-piece-status-draft-cannot-redraft-on-page-s813`): the page drafts at once only for `canDraftHere(r)` (a Pages copy) or `isNewPiece(r)` (`status === "requested" && !r.url`), and `library-revise-draft/index.ts` line 127 tests the same; Module 3.3 reads `draft`, no url, so its request (13:13:45Z, *"add export as pdf or word button"*) fell to the scheduled run and the session words. Export never appeared because a draft's `<main>` passes `new_page.mjs` `ALLOWED_TAGS` (no `<button>`, `<script>` or form). **NEXT (0, first):** a piece with no public copy whose drafts the Library holds counts as new whatever its status reads, in `library.js` and the Edge Function (high-risk, needs its deploy), with a test on a record shaped like Module 3.3's; the session wording leaves that path. Export as PDF and Word wait on Sam's word on mock 2 note 14, as Library controls in the open page's top row beside Copy link and Close; his saved request stays untouched until then.

**S814 SkyTurnstone (2026-12-15):** #4843 merged (`84073830`): a piece with no public copy whose drafts the Library holds stays new whatever its status reads, one rule on both sides, `isNewPiece` in `library.js` and `library-revise-draft/page_url.mjs`; guard `tests/library_new_piece_by_drafts.test.js` (`d-library-new-piece-by-drafts-s814`). Mock 2 republished with Sam's four answers applied ([mock 2](https://claude.ai/artifact/MzNyEf6PBapziGzpgCiMdX), version 1797342309-7c17; source in the vault, samueltlee/CPLBrain#1020). **OWED:** the `library-revise-draft` deploy (`cpl-chat-deploy.yml`, function `library-revise-draft`): the session's dispatch was denied by the permission check, so Sam runs it or allows it; then a live check of Module 3.3's card. **NEXT:** Sam's reaction to mock 2, then port it to the page (the live grip `.lib-sgrip` is invisible until hover).

## Moved from the lane (S818 full checkpoint)

The S815 paragraph, verbatim as it stood in `docs/reference/lanes/library.md` (its NEXT (1) was pressed by a teammate at 20:56Z, 2026-12-15, and its (3) is S818's NEXT):

**S815 SkyRedshank (2026-12-15): mock 2 is live, and the public pages take the story hero.** The S814 paragraph as it stood: [`library_lessons`](../../library_lessons.md), *Moved from the lane (S815)*. **LIVE:** #4850 (the mock 2 port, `library.js`, with S815's fix so the Save row clears Ask Sierra's button) and #4856 (S814's three wording fixes: the open row reads Open, No copy yet is the control, newest first). **LIVE (#4855, 17:02Z):** the Public Library index and the Adopt page show the story hero from the one shared `library/story_hero.js`, in place of the eleven stock slides (Sam: *"I want all public cobi views that use a hero to use the stories instead of static pics"*; the lane: [`my-cpl-stories`](my-cpl-stories.md)); the Adopt page's accessibility line was restamped and its Clear all filters reads 5.19:1 in Dark. **NOT VERIFIED:** the live Team Library after #4850 and #4856; `npm run a11y` on the changed views. **NEXT:** (1) Sam's click on Revise on Module 3.3 (a new piece under #4843; `library-revise-draft` deployed S814); (2) #4840's four behaviors live; (3) Export as PDF and Export as Word (mock 2 note 14) as Library controls in the open page's top row beside Copy link and Close, never in a draft (a draft's `<main>` cannot hold a `<button>`); (4) the shared-drive chooser (note 16), which needs a drive connection; (5) the Library's human accessibility review (Sam's).

The S812 and S813 paragraphs, verbatim as they stood in the lane (S818 moved Revise and the redrafting choices to the sidebar, #4876):

**S812 SkyDunlin (2026-12-15, Sam driving): the piece's sidebar says each thing once (#4833, `453a8bc5`, merged).** **RULED** `r-library-sidebar-status-and-revise-sam-2026-12-15` (Sam's asks in session, with screenshots of Module 3.3): no *Team only until published...* note (the *Team only* tag on the title says it); the kicker reads *Kind: ... · Group: ...*; one *Status:* line in step with the tracker, which reads *Ready for Review* at Review; no status or *Seen by* chips (Seen by is set only in its box in Details); *Copy the brief* only before a draft exists; with a draft open under the list, the one filled button is **Revise**, which opens *What to change* (Sam's example of a change: add Export as PDF and Word buttons). Guard `tests/library_open_piece.test.js`.

**S813 SkyKnot (2026-12-15): sort, focus and Close (#4840, merged 13:55Z), and Revise on a drafted piece:** the paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S814 full checkpoint)*. It stands: **RULED** `r-library-sort-focus-close-sidebar-mock-sam-2026-12-15` (newest first by last edited; the clicked row keeps focus, `lib-rowcur` and `aria-current`; no sidebar on a plain arrival; a bordered **Close** in a sticky top row of the draft and of the full page); guard `tests/library_sort_focus_close.test.js` (the external-file title path has no test). **NEXT:** check #4840's four behaviors live.

## Moved from the lane (S819)

**S815 SkyRedshank (2026-12-15): mock 2 is live (#4850, #4856), and the public pages take the story hero (#4855):** the paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S818 full checkpoint)*. Still open from it: #4840's four behaviors live; the shared-drive chooser (note 16, needs a drive connection); the Library's human accessibility review (Sam's).

**S818 SkyLapwing (2026-12-15, Sam driving; one message from a teammate signing *SC*).** Lessons: [`library_lessons`](../../library_lessons.md), *S818*. **LIVE (#4876, merged):** a new piece that holds a draft reads **Revise** (a first draft keeps *Make the draft*); every redrafting choice (the quiz and keep-the-words boxes, *Change what you asked*, *Add a document*, *What to change*) renders in the sidebar, and under the draft only the publish steps remain; **Edit text** sits in the draft's sticky top row and in the sidebar and is offered while changes are asked too (Save writes a new `cpl_library_drafts` row and re-points `regen.based_on_draft`; Restore undoes it). Guard `tests/library_redraft_in_sidebar.test.js`. **RULED (Sam, 2026-12-15; `r-library-whole-draft-fewer-scroll-bars-sam-2026-12-15`):** *"i like seeing the whole draft"*, on the mock https://claude.ai/artifact/AjbmLL2erPVPzSf49g5Ge4 (Module 3.3; private, source not in a repo). **IN REVIEW (#4878, ready):** the draft's frame posts its height (`cpl-draft-fit`) and takes it, remembered per draft for the visit; a contents link moves the page; the List folds to the open piece's row with *Show the list (N pieces)*; *Your next step* sticks at the window's foot at 900 by 640 and up; the sidebar keeps its own bar (four bars to two, none widened). Guard `tests/library_one_scroll.test.js`. **FINDING (`p-library-revise-on-new-piece-redrafts-from-starter-module-3-3-s818`):** Revise on a never-published piece rebuilds from the brief, the record's documents and the changes asked (`draftNew` in `library-revise-draft`, by design since #4523); it never edits the draft in hand. Module 3.3 Counseling Faculty (`d27dcd1b-c963-4967-86c9-62efa79b15a9`) has no documents, so the 20:56Z redraft (a teammate's press asking for PDF and Word buttons) left a 380-word placeholder as Draft 3; Drafts 1 (6,191 words) and 2 (`e3e8a3b6-8c21-4080-9d67-44b1a7a69351`, 6,188 words) are intact. A draft's page admits no button, script or form, so no revision adds an export button. **DECIDED (S818):** Module 3.3's record stands as it is (no session write to a record a teammate is working in); the build below gives the team the control. **NEXT, in order:** (1) built in S819, below. (2) The function-side fix (revise a new piece's earlier draft in parts; an Edge Function change is high-risk), and correct the *on top of the draft* lines in `library.js` that are untrue for a new piece. (3) After #4878 merges, a live look at the sidebar Revise and the full-length draft; the sidebar's sideways bar in Sam's screenshot did not reproduce at a 429px sidebar.

## Moved from the lane (S819 full checkpoint)

**S818 SkyLapwing (2026-12-15, Sam driving; one message from a teammate signing *SC*): Revise and every redrafting choice in the sidebar (#4876), the draft at full length (#4878), both merged:** the paragraph as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S819)*. It stands: **RULED** `r-library-whole-draft-fewer-scroll-bars-sam-2026-12-15` (*"i like seeing the whole draft"*); **FINDING** `p-library-revise-on-new-piece-redrafts-from-starter-module-3-3-s818` (Revise on a never-published piece rebuilds from the brief and documents, never the draft in hand; Module 3.3, record `d27dcd1b-c963-4967-86c9-62efa79b15a9`, holds a 380-word Draft 3 over full Drafts 1 and 2); **DECIDED:** no session write to a record a teammate is working in. **NEXT, in order:** (1) built in S819, below. (2) The function-side fix (revise a new piece's earlier draft in parts; an Edge Function change is high-risk), and correct the *on top of the draft* lines in `library.js` that are untrue for a new piece. (3) A live look at the sidebar Revise and the full-length draft.

## Moved from the lane (S850 full checkpoint)

**MERGED (#4926, S819, 17:30Z Dec 16): the public Library hero on a wide window.** In `library/index.html` the caption's cap adds the gutter, *Pause photos* sits clear of the mark, and the photo column's min-height is a clamp; live-checked on Pages at 1011, 1517 and 2170 px. The cause: past the 1320px page the left gutter grows, and `.hero-sig` was capped at `34rem` with the gutter inside it (at 2,170px the caption had about 130px of text); *Pause photos* slid under the My CPL Story mark; the photo column went wide and short and cropped a face. The cap is now `calc(34rem + var(--gutter-l))`, the photo `min-height: clamp(260px, 30vw, 640px)`. **NEXT:** `npm run a11y` not run (the sandbox's browser closes). **DONE (S847):** the hero sizes from the page, not the window, when the Ask Sierra bar is open beside it: `--pvw` is 1% of the page (the window less `--sbw`, the bar's width at 1200px and wider), every hero size reads it, and the 900px and 1100px steps are container queries on `#main`; with the bar closed every hero box measured the same at 1440, 1000 and 880px; guard `tests/library_hero_beside_sierra.test.js`.

## Moved from the lane (S856 checkpoint)

Two Status lines of `docs/reference/lanes/library.md`, as they stood before the S856 checkpoint:

**S810 SkyGodwit (2026-12-15): Start, the drafting sidebar, the kept quiz and Edit text (#4809 to #4815, merged and live):** the block as it stood, verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S812 checkpoint 2)*. It stands: **RULED (Sam, 2026-12-15)** every drafting choice lives in the new piece's sidebar and Start drafts nothing (approved mock https://claude.ai/artifact/Mq8wTVta5v6FZtLzq4rHy2, superseding his 2026-11-18 *"draft once you click start"*); a published piece shows *Edit this page*, a revision *Revise the draft*; Edit text saves a new draft version and re-runs the check. Guards `tests/library_draft_quiz_and_frame.test.js`, `tests/library_edit_text.test.js`.

**S812 (#4833) and S813 (#4840):** the sidebar says each thing once (one *Status:* line, *Kind: ... · Group: ...*, no status or *Seen by* chips, *Copy the brief* only before a draft; `r-library-sidebar-status-and-revise-sam-2026-12-15`) and sort, focus and Close (`r-library-sort-focus-close-sidebar-mock-sam-2026-12-15`); both paragraphs verbatim in [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S818 full checkpoint)*. Guards `tests/library_open_piece.test.js`, `tests/library_sort_focus_close.test.js`.

## Moved from the lane (S881, first checkpoint)

Three finished lines of `docs/reference/lanes/library.md`, as they stood on December 30, 2026:

**Adult Ed CPL Starting Points** (`library/adult-ed-cpl-starting-points/`, in use with CAEP; source `CPLBrain` `04-projects/cpl-initiative/20261125_Adult_Ed_CPL_Starting_Points/page.html`, copied with `scripts/library_page.py`): its check, *Send a student*, and S856 and S857's Quick Adopt, could adopt and noncredit block (#5238, #5239, #5240, #5244, #5245, #5243, all merged), verbatim in [`roadmap_archive_10`](roadmap_archive_10.md), *Moved from lanes/library.md (S865 checkpoint)*. **S865 (#5314, merged; CPLBrain#1090):** the list holds every credential: it opens on one unfiltered *All credentials (68)*, led by what the most adult schools and noncredit colleges teach, with one plain line saying that order, and *Show all N credentials* also clears every filter. Guard `tests/adult_ed_show_all.test.js`. Library and COBI Share open the same page. **NEXT:** the next `library-publish.yml` run writes the page's a11y report (dispatch one if the 3-hourly run has not).

**MERGED (#4926, S819) and DONE (S847, #5190 merged S850): the public Library hero on a wide window and beside the Ask Sierra bar:** verbatim in [`library_lessons_archive_3`](library_lessons_archive_3.md), *Moved from the lane (S850 full checkpoint)*. **VERIFIED (S858, 2026-12-21):** `npm run a11y` passes `public-library`, `public-library-sierra` and both dark variants (9 and 6 widths; axe-core 4.10.2).

**S848 (2026-12-21): the public Library hero follows the photo's curve** (#5192; `library/story_hero.js`): verbatim in [`roadmap_archive_12`](roadmap_archive_12.md), *S880, ninth checkpoint*.

## Moved from the lane (S881, fifth checkpoint)

**RULED (Sam, 2026-12-22), done (S862):** the stuck Dec 13 change request on Module 3.1 is cleared; the piece, its draft and
his instructions stay (`kb/receipts/2026-12-22_s862_library_module_3_1_request_cleared.json`).

✅ **Finished pointer lines** (four finished lines; the page in Malone's look; who a piece is made for; new pieces and the drafter's data; #3909; Version 22; the Microsoft 365, PR 2, noncredit visual and three standing notes bullets; remediation ① to ⑰ and ⑪; and, under *Status* and *Remediation*, the S796, check-run, one-status-line, #3600, Oct 28 ask, Version 20 and Chancellor's address pointers): verbatim in [`library_lessons_archive_3`](library_lessons_archive_3.md), *Moved from the lane (S806 checkpoint)*.

**How a file reached the SharePoint folder (Sheet 49, 2026-10-08) is superseded by the upload-only section above;** the section as it stood: [`library_lessons_archive_3`](library_lessons_archive_3.md), *Moved from the lane (S789 checkpoint)*.

- **Four built Next bullets (no stand-alone Remediate in Start, #4680; the long-document split, #4688; long pieces draft whole, #4523, #4543; pictures in a piece, #3095):** verbatim in [`library_lessons_archive_3`](library_lessons_archive_3.md), *Moved from the lane (S805 checkpoint)*.

- **Sam's fifteen Team Library fixes (S801; #4686, #4687 merged in S802, migration applied and live-verified):** the bullet as it stood, verbatim in [`library_lessons_archive_3`](library_lessons_archive_3.md), *Moved from the lane (S802 checkpoint)*.

- **The Credential Catalog (`library/adopt/`, S669, #3405 to #3407) is built;** **NEXT:** COBIx's scoring of the 185 unreviewed credentials in `kb/_build_adopt_align.py`. 603 of the 7,308 it lists as not yet evaluated say what comes first, a graduate degree, and offer no request ([#5718](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5718)). Bullet: [`library_lessons_archive_3`](library_lessons_archive_3.md), *S805 checkpoint*.

- **A request carries its evidence (S881, [#5893](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5893)):** `library/adopt/evidence/` sets each skill of the certification beside the outcome that asks for it, then MAP's exhibit to adopt or MAP's own form answered ([#5902](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5902)). Scores follow ([#5897](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5897)); the work is the [CPL Pathways lane](reference/lanes/cpl-pathways.md)'s.

- **After an edit to the Catalog's page itself** (`library/adopt/index.html`), run `python3 scripts/library_a11y_line.py adopt`, or `tests/library_check_footer.test.js` fails.

- Five shipped records (Revise from the card, S577; the Catalog in the Share menu, #2826; ELL IET Version 5 public; Version 5 in the library look and the dated public cards; the card's quick
  revise, #2824) moved verbatim to [`docs/library_lessons.md`](library_lessons.md), *Moved from the lane (SkyLoop)*.

**FILED (S661): the College Collections Plan** at `library/college-collections-plan/`, record `college-collections-plan` (draft, seen by the team, not publicly listed): the paragraph as it stood, [`library_lessons_archive_3`](library_lessons_archive_3.md), *Moved from the lane (S690 checkpoint)*.

**The public Library's hero** (its photo's curve, a wide window, beside *Ask Sierra*) is finished: two lines, verbatim in [`library_lessons_archive_3`](library_lessons_archive_3.md), *Moved from the lane (S881, first checkpoint)*.

## Moved from the lane (S881, seventeenth checkpoint)

As it stood on January 1, 2027, before 10:32 AM PT. Its links are written from the lane's folder, `docs/reference/lanes/`.

✅ **Finished lines, moved verbatim** (Module 3.1's cleared request; the older pointer lines; the SharePoint section; four built Next bullets; Sam's fifteen Team Library fixes; five shipped records; the College Collections Plan; the public Library's hero; the Catalog's three bullets, now its own section): [`library_lessons_archive_3`](../../library_lessons_archive_3.md), *Moved from the lane (S881, fifth checkpoint)*.

**LIVE (S880, #5609): the public Library, its sixteen pieces, the Credential Catalog, CPL Opportunity Analysis, My CPL Story and the Innovation Showcase carry the College Collections header.** `library/piece_header.js` dresses a piece's own header, so a new piece gets it with no line of its own; a piece whose markup already carries `cpl-band` is left alone. The run of 20:01Z found nothing new; two pieces still fail on older faults: two buttons one pixel wide on My CPL Story, and parts both drop on a small screen. The list of pages: [`cpl_pathways_lessons`](../../cpl_pathways_lessons.md), *Moved from the My College lane*.
