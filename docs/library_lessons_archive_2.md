---
title: The Library and its filer — lessons, archive 2 (2026-10-24 to 2026-10-29)
date: 2026-11-06
tags: [lessons, library, archive]
related:
  - "[[docs/library_lessons]]"
  - "[[docs/library_lessons_archive]]"
  - "[[docs/reference/lanes/library]]"
---

# The Library — lessons, archive 2

Moved verbatim from `docs/library_lessons.md` at SkyBeacon's checkpoint (2026-11-06), when the lessons doc passed its
120 KB budget. The sections from S468 (2026-10-24) to S509 (2026-10-29), in their original order.

## S468 SkyMatilija (2026-10-24): the toolkit photos in the hero

- **Getting the photos.** Sam's Drive folder *Photos* (`1Ip4KaipYU6xNCbogeEG81-ZPQkbzMJpd`) held ten synced JPEGs (0.15 to
  0.93 MB); Baking and Nursing exist only inside zips over the connector's 10 MB limit. Each download's base64 lands in a
  saved tool-result file; decode with Python `-I` into a fresh directory and verify with PIL before cropping.
- **One object-position serves every slide only if every slide shares an aspect.** The hero box runs from 1.13:1 (1024
  px) to 1.40:1 (1440 px), a 3.2:1 strip at 768 px (the middle 42% of a 4:3 photo's height shows) and 1.95:1 at 390 px.
  So every photo is cropped to 4:3 with its faces between about 30% and 45% of the height, and the arc masks the left
  tenth. Check each slide at the four widths by eye; a crop that clears the numbers can still cut a face.
- **A cycling page keeps a jsdom test alive.** With eleven slides the cycle's `setInterval` started in every window the
  test opened, and the process ran to its timeout after printing 108/108. Windows that do not test the cycle load the
  page stripped to its first slide (`ONE`); the cycle's own windows close themselves.
- **Mutation-test the photo checks** by breaking the page, not the test: an eager slide, a changed object-position, a
  wrong height attribute, a missing file, a portrait file and a single slide each failed a named check.

## Moved from the lane (S469, 2026-10-25)

Verbatim from `docs/reference/lanes/library.md`, carried out and settled.

### Sam's rulings ([Open Asks Sheet 121](https://claude.ai/artifact/NsRnyxTJ3pZmHBWk2qSoLN), 2026-10-23 ~21:27Z, all three his own call: 1 fold-rule, 2 attached, 3 text)

**Carried out by S459 the same day: card 3 (the ELL IET grantees page from the notice Sam sent at 21:28Z, filed at `CPLBrain/04-projects/cpl-initiative/ell-iet/`, and Sheet 120 card 5's template with it) and card 1, the fold: the Knowledge Base tab is gone from the side menu and lives inside the Library as its second view (two underlined words at the top, *Pieces* and *Knowledge Base*; the portal frame `#library-kb` sits beside `#library-root` and never re-renders, so its own magic-link sign-in holds; `#knowledge-base` links open `#library/knowledge-base` through `tabs.js` `FOLDED`; the view opens without the team phrase, since the portal gates itself). The rule: `cpl_library.knowledge` (true, false or not set) and `kb_note` (the note's path in `cpl-knowledge-base` or its link; a typed note says knowledge on its own, `cpl_library_kb_note_ck`); Add and Edit take both, the record shows them, and **Needs attention** counts *knowledge pieces with no KB note* (`flagsOf` `kb_note`). The note itself still reaches the public KB only through its curation pipeline (`CURATION.md`); the Library links it. Tests: `tests/library.test.js` (12), `tests/kb_portal_tab.test.js` rewritten. Card 2 waits on Sam attaching the four Coordinator Guide files in a session. `cpl_memory` `sam-sheet-121-rulings-2026-10-23`.** The asks as put to him:

1. **The Knowledge Base tab and the Library.** Sam, 2026-10-23 ~20:18Z (vault braindump `03-professional/braindumps/braindump-2026-10-23-2020-consolidate-the-kb-tab-and-the-library.md`): *"our KB tab might be a consolidation into the Library or vice versa ... ensure that whatever is in the library is also in the KB, since the knowledge helps us build our unified knowledge informing all the COBI work."* Measured: the Knowledge Base tab is an iframe over `kb-portal/`, a reader of the public `cpl-knowledge-base` repo behind its own magic-link sign-in (Sam and Malone); the Library is `cpl_library` behind the team phrase, 40 live records, none linked to a KB note. Recommended: fold the tab into the Library as a second view (the side menu loses one entry; the portal keeps its sign-in) and one rule with a check: a piece whose substance is knowledge gets a KB note through the curation pipeline, the record links it, and Needs attention names a piece without one. It might be wrong if the KB reader should stay its own door for Malone, or if no rule is wanted.
2. **The CPL Coordinator Guide's four files.** The audit (S458, `CPLBrain/04-projects/cpl-initiative/coordinator-guide/audit_workflow.js`) needs `CPL_Coordinator_Guide.docx`, `.pdf`, `CPL_Coordinator_Quick_Reference.docx` and `.pdf` attached again: the uploads died with S458's container and no report was committed. Recommended: attach them in the next session; the audit runs as he asked ("ultracode").
3. **The ELL IET award notice's text.** Card 5's build (the agency template, the ELL IET grantees page first) needs the notice's text and its eight grantees; the sandbox cannot read edd.ca.gov, and search found five grantees and the $17.97 million total. Recommended: paste the text or attach the PDF.

### The hero photos and the deck (Sam, Open Asks Sheet 124, 16:20Z 2026-10-24, both his own call)

**Card 1, *attach*:** Sam attaches the toolkit photos, since no session can reach
`careereducationtoolkit.cccco.edu`: it is his local directory (Sam, ~16:30Z), which is why the name resolves nowhere else. He put
them on Google Drive as zips (`CCC-LATTC-<Program>-<number>_V1.zip`, the folder 1WNtaaKMGSYsKsdJLxi4fbR24fXD4fGUZ); the Drive
connector refuses a download over 10 MB, and the first zip is 43.8 MB, so the photos come unzipped, attached to a message or
as JPEGs under 10 MB on Drive.
**Done (S468, 2026-10-24):** the ten JPEGs in the Drive folder *Photos* (`1Ip4KaipYU6xNCbogeEG81-ZPQkbzMJpd`) are on the
page (Status, above). Baking and Nursing exist only as zips over 10 MB, so the page has neither; either one joins by
syncing its JPEG into *Photos*, cropping it to 4:3 around its people, and adding a slide.

**Card 2, *unlist*:** *Turning IT and AI credentials into credit* comes off the public library until it has a public
home: its link points into the vault's private GitHub repository, so a public visitor got GitHub's 404 page. Receipt
`kb/receipts/cpl_library_it_ai_deck_unlist_2026-10-24_s467.sql` (one guarded UPDATE; seen_by, summary and topics kept, so
relisting is one switch once the deck has a link that opens without a sign-in), applied by `supabase-migrate.yml` run
40111416395 and read back at 16:33Z: `public_listed` false, `listed_by` *Sam, Open Asks Sheet 124 card 2 (S467
receipt)*, and `cpl_library_public()` lists 15 pieces. The file is in the vault
(`04-projects/cpl-initiative/20260929_CPL_IT_AI_Credentials_3.pptx`).

## S469 SkyLemonadeBerry (2026-10-25): Sierra reads the library, the bar resizes, public pieces on Pages

Sam asked Ask Sierra *"What is one step I can take to create CPL for the ELL IET grantees?"* and she answered in general
terms, never naming *ELL IET CPL Starting Points*: nothing in `cpl-chat` read the library. The LIBRARY BLOCK now reads
`cpl_library_public()` and the text of a piece the tracker hosts, and the production smoke's mode 7x asks his question
on every run.

- **A text cap that keeps a page's start loses its next steps.** The ELL IET page reads 17,157 characters and ends on
  *Practical next steps*, the part a one-step question needs. A 14,000-character cap cut from the end dropped exactly
  that. `libraryCut` keeps the opening 60% and the closing 40% of the budget and drops the middle, where a piece's tables
  of evidence sit (`cpl_memory` `pitfall-page-text-cap-loses-next-steps-2026-10-25`).
- **Strip the public header, never every header.** The first cut removed each `<header>` and took the page's own title
  with the site's; the strip now takes the `cpl-public-header` markers block or `header.cplh` alone.
- **A word every piece shares matches every piece.** *CPL*, *college*, *credit* and their kind never match alone, or a
  question about anything names the whole shelf; a college's piece matches only through the college the detection
  resolved.
- **A public piece's address is the team's, not the artifact host's.** Sam's ask for a *cplinitiative* alias had no
  domain to land on; GitHub Pages already serves the tracker, so `scripts/library_page.py` copies a piece there and its
  record links there. The claude.ai page stays the editable original, so an edit there is followed by a rerun.
- **The URL switch waits for the page.** The receipt was applied only once both Pages copies answered 200, so no listed
  link pointed at a 404 for a minute.
- **A bar beside the page is resized by words too.** Dragging is one way; *Narrower* and *Wider* and the separator's
  arrow keys are the others (WCAG 2.5.7). During a drag the frame takes no pointer events, or the drag dies as the
  pointer crosses into her page.
- **A host page names its starters and its surface; the frame reads them from its parent.** The Fact Sheet's drawer
  carried its own questions; the bar reads `CPL_SIERRA_SUGGESTED` and `CPL_SIERRA_SURFACE` from the same-origin parent,
  never from the address, and only `fact-sheet` may be claimed, so a link cannot pick her surface.

## S480 (SkyChia), 2026-10-25: Changes to make, Copy the request, the Coordinator Guide Draft 1

- **Reuse the field before you add one.** Sam asked for "a place to enter my comments and then Refresh". The record
  already had `refresh_note`: free text, written by the team-phrase PATCH, flagged under Needs attention, kept on
  every edit in `cpl_library_history`. Relabeling it **Changes to make** and adding **Copy the request**
  answered the ask with no schema change, no new write surface and no governance mapping.
- **Say what the page cannot do.** A static tab cannot run a session. The request lives on the record; a session (from
  the paste, or the scheduled run's step 6) rebuilds from `rebuild_from`, keeps the link, and empties the box. A
  Refresh-now button would mean a stored trigger token in the worker and a session spent per press: offered to Sam as
  his call, not built.
- **A guide the team iterates on is a web page, kept private until listed.** Draft 1 is a Claude page built from one
  HTML source in the vault, so a revision republishes to the same link and, once listed, the public library and Sierra
  can read it; a Word copy can come from the same source. Its open questions sit at its top, in a panel that comes off
  before release, so each revision round can close them in place.
- **The migrate run's receipt commit starts no CI** (S471's lesson, met again): the follow-up commit that resets
  `kb/migrations/.apply` to main's content is what starts `test`. The SQL guard refuses a direct `insert` through the
  MCP, so a Library record always rides a receipt.

## S482 (SkyShootingStar), 2026-10-26: the first request through Changes to make, ELL IET Version 2

- **The box worked as built, and the Refresh-now question answered itself.** Sam typed his request into the ELL record's
  Changes to make and asked why no button reran it. The request asked for new analysis (example articulations per card),
  which no rerun of the old script produces, so a button would have rebuilt v1. **Copy the request into a session is
  the path; the box is the record.** The session rebuilt, published Version 2 beside v1, added the version and emptied
  the box through one guarded UPDATE (receipt `kb/receipts/cpl_library_ell_iet_v2_2026-10-26_s482.sql`).
- **The course a college awards for an exhibit is already in `statewide_data.js`:** `credit_recs[]` with
  `adopter_rec_idx` per college (the course code), `adopter_units`; titles and units come from `coci_lookup_data.js`
  (`[college_idx, control_no, subj, num, title, units, credit_char, TOP, cid, ccn, mid]`) and the common-course ids
  from `unified_courses_members.js`. Three bases, strongest first: articulated at that college; the same common course
  articulated elsewhere and taught here; a title match. Filter by credential family on the course title too (a work
  experience or pharmacology course never stands in as an example).
- **Sam's framing rule (verbatim in `cpl_memory` `sam-s482-frame-what-is-possible-2026-10-26`):** *"focus on what is
  possible rather than what's not already there. That's what folks are interested in."* A card line that leads with an
  absence (*No articulation yet nearby*, *Nothing nearby in MAP or COCI*, *none yet*) reads as discouraging to the field
  even when true; lead with the opening (*Ready for a first articulation at …*, *A precedent to adopt*, *Open for the first
  exhibit in MAP*). A numeric zero stays a number.
- **A data write from a session goes through the migrate workflow:** the repo's PreToolUse guard refused the MCP
  UPDATE outright, as Rule 10 intends; `kb/migrations/.apply` on the branch applied it in about two minutes and the run
  committed its own receipt back.

## Moved from the lane (S480)

Moved verbatim from `docs/reference/lanes/library.md` on 2026-10-26 to bring the lane under its 20 KB budget; the lane keeps a pointer.

### Ask Sierra beside the page (Sam, 2026-10-24; built S469)

Sam asked at ~17:10Z for *"an Ask Sierra chat chip that opens a Sierra side bar if clicked"*; at the start of S469 he picked
**the library first, as one script any page can load,** and **the chip in the bottom-right corner**. `sierra/sidebar.js`
adds the chip and a side bar that frames the public `sierra/` page, so she is the same assistant with the same surface and
logging. The frame loads on the first open and stays loaded while shut, so a reopen keeps the conversation. From 1200px the
page narrows beside her and stays in use; below that she takes the screen as a modal and the page behind is inert. **Beside
the page the reader sets her width** (Sam, ~23:20Z: *"Make the sidebar resizable horizontally"*; built S469): her left edge
is a separator that drags and takes ArrowLeft and ArrowRight (40px), Home and End; the words *Narrower* and *Wider* in her
header do the same for anyone who cannot drag (WCAG 2.5.7). She keeps 340px, the page keeps 600px, and the width is
remembered per reader (`cpl_sierra_bar_w`). The library's cards fit the room she leaves through a container query on
`.results`: three columns while a card keeps about 260px, then two, then one. Close and Escape (in her frame too, unless her About panel is open) hand focus back
to the chip. The frame takes the library's theme in `?theme=`, which her page lets beat a stored choice, and follows a
switch. The library maps the `--sierra-bar-*` tokens onto its own. **COBI's Library tab carries it too** (Sam, ~21:05Z:
*"Library and more importantly on the public library site:)"*): `library.js` loads the bar on the tab's first visit, shows
the chip on that tab alone (`setChip`; any other tab hides it and shuts an open bar) and maps the tokens onto First Light.
Test: `tests/sierra_sidebar.test.js` (51); sweep: `public-library-sierra` and `-dark` (its keyboard checks drag the edge
across her frame at 1440px), `cobi:library`.
**The Fact Sheet and the funding model page open her in the bar too** (Sam, Open Asks Sheet 126 card 1, *public*, 23:08Z
2026-10-24; built S469); COBI stays as it is. Each opens her from its own *Ask Sierra* word in its action row, just ahead of
its PDF control (Sam, 2026-10-01: *"Include an Ask Sierra link as in the Fact Sheet"*): a page with a `[data-sierra-open]`
word shows no chip, and Close hands focus back to the word. Each names her starter questions (`CPL_SIERRA_SUGGESTED`, three
shown) and her surface (`CPL_SIERRA_SURFACE`, `fact-sheet`, the one a host may claim); `sierra.js` reads both from the
same-origin parent, never from the address. Their drawer (`fact-sheet/factsheet_sierra.js`, a second copy of her chat) and
its test are gone. A page joins with one script tag and a token map. Sweep: `fact-sheet-sierra`, `-dark`,
`funding-model-sierra`.

### Sierra reads the library (Sam, ~23:20Z 2026-10-24; built S469)

Sam asked Ask Sierra *"What is one step I can take to create CPL for the ELL IET grantees?"* and she gave general steps,
never naming *ELL IET CPL Starting Points*: nothing in `cpl-chat` read the library. *"Can you make sure she's wired to grab
that info?"* (`cpl_memory` `sam-sierra-sidebar-asks-resize-library-prompt-2026-10-24`). `cpl-chat`'s LIBRARY BLOCK reads
`cpl_library_public()` beside the other routes (cached ten minutes per instance; drafting surfaces skip it) and keeps up to
three pieces the question names: a college's piece through the college the detection resolved, any other piece by a word
of its title, who it is for or its topics, or two words of its summary (words every piece shares never count). A piece on
the tracker's `library/` is read too, and its text (to 20,000 characters, a longer page losing its middle) rides beside
the link, so she answers from what it says; a question about the library lists every piece. The rule: link the piece in
the first paragraph, answer from its text, add nothing to it. Tests: `tests/sierra_library.test.js` (30); smoke mode 7x
(his question). Live: `cpl-chat` deployed 03:13Z 2026-10-25 (run 40157254434); the production smoke (run
40158212946) passed 7x, her answer linking the piece first and naming Fresno, Lemoore and Chaffey from its text.

## S483 (SkyCoyoteMint), 2026-10-26: DSP Version 2 on the agency template, Sheet 129

**Learned.** The ELL bases collapse for DSP: MAP holds no DSPT exhibit (0 of 2,952), so no row can rest on an
articulation, here or elsewhere. The useful second signal is the common course's reach: PSYT P020A sits in one common
course with three more colleges, Introduction to Disability Studies at 7, Medication Administration at 12, so a crosswalk
faculty build once can guide the next college. The COCI inventory surfaced what Version 1 missed, Taft's Direct Support
Education certificate and A.S. dds.ca.gov still does not resolve from a session; a web search returned the tables of
contents of the DSPT Year 1 and Year 2 student guides, enough to name each row's topic, and the guides' text stays unread.
Two data traps: the CCR names one college with a trailing space (`Cypress College `), and the COCI lookup's common-course
ids date from July, so ids come from `unified_courses_members.js` and the COCI list fills in only a course the CCR lacks
(PSYT P020F). And one process trap: the open-asks series record had sat at Sheet 123 for five sheets.

**State.** Version 2 (https://claude.ai/artifact/K2h4XZQ9oRb2AXbPSJYbPa) is the public copy: Sam answered Sheet 129 at
03:53Z (card 3 *replace*, and card 2 *replace* for ELL IET), and `library/<slug>/` for both now carries Version 2. `dsp-training/make_brief.py` imports the ELL brief's helpers rather than copying them,
and both v2 pages rebuild byte-identical.

**A public copy is also Sierra's reading.** Version 2 of the ELL page reads 25,516 characters, and cpl-chat stops a page
at 20,000 (its opening and end kept), so the swap would have cut about two grantee cards out of what Sierra reads;
`tests/sierra_library.test.js` caught it on the PR. The repo now reads 26,000 a page and 32,000 in all; the deploy is
Sam's call (Sheet 130). Measure a page's text with cpl-chat's own reader before it replaces a public copy.

**Next.** Reading the DSPT guides' objectives against Taft's and Porterville's course outlines is the step that would turn the
title matches into a crosswalk.

## Moved from the lane (S483 SkyCoyoteMint, 2026-10-26)

The library lane ran past its 20,000-byte budget; this finished section left it verbatim, a pointer in its place.

### Public pieces live on GitHub Pages (Sam, 2026-10-25)

Sam, ~23:25Z 2026-10-24: *"the url that shows for the public library visuals has a claude url. Any way we can use an alias
for all public surfaces--with cplinitiative?"* No team-owned domain exists; at ~02:00Z he picked **GitHub Pages now**
(`cpl_memory` `sam-public-pieces-on-github-pages-2026-10-25`). A public piece made as a Claude artifact gets a copy at
`library/<slug>/`, written by `python3 scripts/library_page.py SLUG SOURCE.html` from its vault source (or `Artifact read`
with `path` index.html), and its record links there; the claude.ai page stays the editable original, so an edit there is
followed by a rerun and a commit. Pages, 2026-10-25: `ell-iet-cpl-starting-points`, `dsp-credit-starting-points`
(their vault copies match the published artifacts byte for byte). The URL switch is one guarded UPDATE per record
(`kb/receipts/cpl_library_pages_urls_2026-10-25_s469.sql`, before-values in the receipt). Test:
`tests/library_pages.test.js`; sweep: `library-ell-iet`, `library-dsp` and their `-dark`. Both records point there
(applied 03:12Z, supabase-migrate run 40156994192, #2429). **Every listed piece opens at a cpl-initiative.github.io
address:** the last, `ironworker-pathway-in-motion`, moved from the film's github.com file page to the same file on Pages
(`.../prototype/ironworker_video/20261004_Ironworker_Pathway_in_Motion_v1.mp4`; receipt
`kb/receipts/cpl_library_ironworker_pages_url_2026-10-25_s470.sql`, supabase-migrate run 40162123856, read back 04:32Z).
Sam's edits of that record only listed it; the github.com link came from the seed. Its versions keep the github.com link
(the team view; `cpl_library_public()` returns `url` alone).

### Changes to make: a reader's comments on a piece (Sam, 2026-10-25; built S480)

Sam: *"before I send out the link to the ELL visual in the Library, I'd like to request some edits from the Library edit
form but there's no place for me to enter my comments and then Refresh based on the input. That would be needed for the
Coordinator Guide and other visuals as well. Advise."* The record's `refresh_note`, which held figures to refresh, is now
**Changes to make**: a comment box in Edit (and in an In development card's Edit record). Saved, the piece lists under
Needs attention (*with changes to make*), and **Copy the request** on its card gives the whole paste: the record, its link,
its source (`rebuild_from`), the comments with who asked and when, and what a good result is. No schema change: the field
was free text, written by the team-phrase PATCH, and every edit keeps the prior row in `cpl_library_history`.

**The page rebuilds nothing; a session does.** It runs from the paste, or from the scheduled run, which reads open
requests as queue items ([`scheduled_sessions`](reference/scheduled_sessions.md), step 6). It rebuilds from the source, keeps the
link (republish a Claude page to the same artifact; rerun `scripts/library_page.py` for a public piece's Pages copy), shows
the revision to whoever asked before it replaces a public copy, adds the version, and empties the box. **The advice given
on a Refresh-now button:** the worker could fire the routine on demand, but that needs a stored trigger token and spends a
session per press, a cost and permission call for Sam; until he asks, the queue and the paste carry it. Test:
`tests/library.test.js` (13).

## S483 (SkyCoyoteMint), 2026-10-26, later: one Links menu, Ask Sierra on every visual, the people on each card

**Learned.** Naming people made the ELL IET page Sierra's longest read again: 30,975 characters, past the 26,000 the repo
had raised the cap to that morning, so `tests/sierra_library.test.js` caught a second cut. The cap now reads 31,000 a page
and 37,000 in all; Sam answered Sheet 130 *deploy* at 12:32Z, and that deploy ships 26,000 from `main`, so this raise needs a second
deploy after #2466 merges (at 20,000 Sierra would lose three grantee cards whole). The page test's "no email address" check guarded against a leaked address.
Sam's ruling makes a card's contacts the one place an address may appear, so the check now allows one only as the
visible text of its own mailto link inside a card's contacts block; an address planted anywhere else still fails it. The
ELL next steps now name the people on the card, and the Sierra test had pinned the old wording.

**State.** The lane's new section holds the three changes and the counts. Both claude.ai originals match their vault
pages again (DSP Credit Starting Points and ELL IET Version 2, republished between 12:22Z and 12:24Z, capabilities unchanged), and
`library/<slug>/` carries the same pages through `scripts/library_page.py`.

**Next.** Contacts for Butte, Lake Tahoe and Taft, and a DDS, Aging or LWDA contact for the DSP page, come from a person
who knows them; a Noncredit CPL Lead waits on MAP adding the role.

## Moved from the lane (S483, later)

The library lane ran past its 20,000-byte budget again; this finished section left it verbatim, a pointer in its place.

✅ **The page in Malone's look (Sam, 2026-10-24, S467; built the same day, mock-up
https://claude.ai/artifact/1eotDvtmj56cHMEFP363T2).** His words: *"see the page Malone designed with you for the AI
Outcomes to Skills project. I like the look of it and it seems consistent with the CO webpages. Can you depart from our
First Light motif and redesign the CPL Public Library based on Malone's."* The page takes map.rccd.edu/CPL-AI's look: a
navy Georgia title over a gold rule, the search and **For** beside it in the hero, a photo in an arc on the right, white
cards on a pale blue ground, a navy foot; colors only as tokens in the two `:root` blocks (the test fails a raw color
anywhere else). From his markup of the old page: the eyebrow, the description, the kind and audience word filters, the
*The library* label and the header's link to the page itself are gone; **For** sits right of the search and groups its
names by kind when there is more than one; **Sort** opens on *Most recent* (then *Oldest first*, *Title A–Z*; undated
pieces last); a card shows one line of its occasion and two of its summary, ending in an ellipsis, with the whole text
in the page for search and screen readers, and the title opens the piece. **Light by default:** no device-setting
query anywhere; dark only from the reader's own Dark click, here or in COBI (the shared `cpl_theme`). The header is the
public header's copy restyled to the page; its other copies (`CPLBrain/04-projects/cpl-initiative/public-header/`) still
follow the device setting. **The photo cycles** through every `.hero-slide` the page lists, one every seven seconds,
with *Pause photos* beside it; with one photo, or for a reader who asks for reduced motion, nothing moves. It shows
eleven (S468): the student from Malone's page first (`library/photos/hero-student-1.jpg`), then ten Career Education
toolkit photos Sam supplied (LATTC Architecture, Construction, Fashion, InfoCommTech and Transportation; Sequoia Welding
twice; CCD Advanced Manufacturing, BioTech and Health). Every slide is a 4:3 JPEG at most 1,200 pixels wide with its
people near the middle, so one `object-position: 50% 50%` serves them all; only the first loads up front, each next one
a turn ahead. `tests/public_library.test.js` (6e) fails a slide whose file is missing, is not 4:3, or whose tag misstates
its size. CLAUDE.md's First Light rule names this page as its one departure. `cpl_memory`
`sam-public-library-malone-look-2026-10-24`.

## S490 (SkyGooseberry), 2026-10-26: Regenerate, documents on a record, and the CPL Opportunity page under the library

- **One procedure for both kinds of visual.** Sam asked to regenerate a visual when he adds a note or a document, to start
  one from an uploaded document, and whether the Library and CPL Opportunity procedures and sites should consolidate.
  Regenerate on every record now carries the note, the documents (`sources`) and the request (`regen`); Start a piece
  takes documents; a college page takes the MAP team's notes from `library/cpl-opportunity/notes/<slug>.json`. The college
  page is one template for every college, so a note about one college needed a layer of its own; a change every college
  needs still goes to the template.
- **A draft needs somewhere to be read before it replaces a public copy.** For a Claude page that is a separate artifact
  link; for a college's notes it is `<slug>.draft.json`, shown only with `?draft=1`. The card's *Replace the public copy*
  records who approved it and when, so the run that publishes has the approval on the row.
- **The builder's `b.notes` was taken.** `college_cpl_workbook.js` already keeps its data-gap messages in `b.notes`; the
  team's notes are `b.teamNotes`. The first test run failed on `b.notes.map`, which is how it showed.
- **A session cannot create a working scheduled task here.** `create_trigger` refused `connectors` ("not available for this
  organization"), and without it the task stored no connectors and its session request carried `sources: []`, so its
  sessions could reach neither the repos nor Supabase. S490 deleted it before its first firing; Sam creates the daytime
  run on claude.ai with the paste in `scheduled_sessions.md`.
- **Repointing public links waits for Pages.** The twelve college records' new address is its own receipt, applied after
  the move merges and Pages serves `library/cpl-opportunity/`; until then the old address forwards, so no public link
  points at a page not yet served.
- **A page moved under `library/` meets the copied pages' tests.** `tests/library_pages.test.js` treats every folder under
  `library/` as a `library_page.py` copy, so the live page is named and skipped there and guarded in
  `tests/college_cpl_workbook.test.js`; `scripts/ui_pass.py` names a page by its first folder, so the moved page keeps
  its ledger id `cpl-opportunity` by name.
- **Sam's menu edits of the day never saved.** `cobi_nav`'s last write was 2026-10-22 (S448) when he asked why hidden
  items still showed after a Pages deploy: the menu reads `cobi_nav` on every load, and saving it takes a reviewer
  sign-in, never the team phrase.

## Moved from the lane (S490 SkyGooseberry, 2026-10-26)

## The ELL IET page is listed publicly (Sam, Open Asks Sheet 123 card 1, *list*, 13:17Z 2026-10-24)

*ELL IET CPL Starting Points* (https://claude.ai/artifact/WnEFhH4yuoSdx6mCnoqRpe; Library record `ell-iet-cpl-starting-points`)
is on the public library: Sam listed it himself from the Library tab at 13:44Z (`listed_by` Sam, `seen_by` public), and he
contacts the eight projects himself. The session's staged receipt,
`kb/receipts/cpl_library_ell_iet_public_2026-10-24_s466.sql`, was never applied. Its public topics are empty; Sierra links
it by title and summary until someone adds them.

**Version 2, the first request through Changes to make (S482, 2026-10-26).** Sam asked for *"a short table to each
grantee card that gives specific examples of potential articulations ... between the training (course or certificate)
and specific college courses in the region of the grantee"*, then, mid-run: *"Those cards that repeatedly say 'nothing
nearby' sound pretty negative and discouraging. Perhaps reframe it to focus on what is possible rather than what's not
already there. That's what folks are interested in."* (`cpl_memory` `sam-s482-frame-what-is-possible-2026-10-26`).
Each card now ends in up to six rows, Training · College · Course (units) · Basis, the basis one of three, strongest
first: articulated in MAP at that college (`statewide_data.js` `credit_recs` by `adopter_rec_idx`); the same common
course another college articulated, taught at this one (`unified_courses_members.js` ids); a matching course title
(`coci_lookup_data.js`). The lines lead with what a project can start (*Ready for a first articulation at …*, *A
precedent to adopt: … already award credit for it*, *Open for the first exhibit in MAP, built with the nearest
college*). Draft: https://claude.ai/artifact/Skw4HTtnQUPkQBUYYGFwtw; source `ell-iet/make_brief.py` and the brief
`briefs/20261023_ELL_IET_CPL_Starting_Points_2.json` (CPLBrain#485); `agency-visual/build.py` now takes a table on a
card, and the v1 brief rebuilds byte-identical. The record carries Version 2 as *Draft for review* and an empty box
(receipt `kb/receipts/cpl_library_ell_iet_v2_2026-10-26_s482.sql`, supabase-migrate run 40256725268, read back).
**Version 2 is the public copy** (Sam, Sheet 129 card 2, *replace*, 03:53Z 2026-10-26): `library/ell-iet-cpl-starting-points/` rewritten from it, the record at version 2 (receipt `kb/receipts/cpl_library_v2_public_2026-10-26_s483.sql`).
It reads 25,516 characters, past Sierra's 20,000-character page cap; the repo raises it to 26,000 (total 32,000).
**Deployed** (Sam, Open Asks Sheet 130 card 1, *deploy*, 12:32Z 2026-10-26, his own call): production reads a library page to 31,000 characters and 37,000 in all, from main f9c86491 (cpl-chat-deploy run 40329644423, 13:21Z, byte-verified; the 12:35Z run 40323496549 shipped 26,000 before #2466 raised it). Smoke run 40331201968, run alone, passed, mode 7x included; the three suites that overlapped from 12:48Z to 13:28Z failed on search and statement timeouts, never on 7x.

## DSP Credit Starting Points, Version 2 (Sam's S482 ask; built S483)

On the agency template now: `CPLBrain/04-projects/cpl-initiative/dsp-training/make_brief.py` writes
`briefs/20261020_DSP_Credit_Starting_Points_2.json` and `agency-visual/build.py` paints it. Five cards, each ending in up to six rows of Training ·
College · Course · Basis, every line opening on what a DSP *could count toward*. Cards name courses by code; the CCR
(`unified_courses_members.js`, with `coci_lookup_data.js` for P020F) and `coci_programs_data.js` supply the rest. MAP holds
no DSPT exhibit (0 of 2,952, 2026-10-26), so every basis is a matching course, with the common course's reach where the
CCR names one. Topics: the tables of contents of DDS's DSPT Year 1 and Year 2 student guides (web search; dds.ca.gov does
not resolve). Draft: https://claude.ai/artifact/K2h4XZQ9oRb2AXbPSJYbPa (CPLBrain#487); the record carries it as *Draft for
review* (receipt `kb/receipts/cpl_library_dsp_v2_2026-10-26_s483.sql`, run 40263656296, read back).
**Version 2 is the public copy** (Sam, Sheet 129 card 3, *replace*, 03:53Z 2026-10-26): `library/dsp-credit-starting-points/` rewritten from it, the record at version 2 (same receipt).

## CPL Initiative Workplan Update, November 2026 (Sam's Library request, 2026-10-26)

Record `cpl-initiative-workplan-update-mvpvigf6` (Start a piece, Sam, for the Chancellor's Office). The draft
updates the May 2026 accomplishments report Sam attached, in its own format:
`documents/20261026_CPL_Initiative_Workplan_Update_build.py SRC OUT`, where SRC is that report
(Google Drive `1sZlIHNv72WjFHuHQydw2nNeeiPAq7xiA`, not committed). It keeps the template's styles, Vision 2030
paragraph, footers and contributors, and replaces the period, the executive summary and the four activities' bullets.
Sources: every COBI `item_updates` row posted since May (activities 1 to 3, projects 1.1 to 4.8), `workplan_goals`,
and the MAP CPL Dashboard (`live_metrics.json`, `fact_sheet_metrics.json`, 18:46Z 2026-10-26). The template's
typed page numbers became a PAGE field, its mid-list section break (a PDF-conversion artifact) went, the date box
widened for "November", the headings gained outline levels, and the CO's A11Y stamp of 5/18/26 came off, since it
belonged to the May report. Handed to Sam as `20261026_CPL_Initiative_Workplan_Update.docx` for the Drafts folder.

For Sam before it goes out: the dashboard's transcribed units fell from 103,669 (2026-07-15) to 76,262 (2026-08-07)
and read 84,401 now, below the May report's 96,449; nothing on file explains the August drop. The contributors line
is the May list unchanged.

## File it on the In development card (Sam, 2026-10-27)

Sam filed the Workplan Update's edited draft and it seemed to vanish. The In development card offered no **File it**,
only Copy the brief and Edit record, so he linked the file through Edit and set Approved; one write at 00:06Z
(history row) moved the record out of In development, and with no `made_on` it sorted to the bottom of the register
under *No occasion yet*. The brief's paste promised that File it moves the record to Draft, but File it wrote only the
link. Now the card carries File it; filing a Requested piece sets `draft`; a record with no `made_on` takes the day it is
filed, or the day Edit moves it past Requested; the form names the piece it files. Guarded by `tests/library.test.js`
(9b). The Workplan record itself still has no date until its next Edit save.

## Moved from the lane (S508)

### Links, Ask Sierra and the people on each card (Sam, 2026-10-26; built S483)

- **One Links menu.** The public header (`CPLBrain/04-projects/cpl-initiative/public-header/`) puts its links behind one
  word, **Links**, each with a gray line saying what it is, CPL and MAP spelled out (*"so new-to-CPL users will not be
  immediately lost in our acronyms"*). `library/` (its adapted copy), `cpl-opportunity/` and every `library/<slug>/`
  carry it. Tests: `library_pages` (6), `public_library`.
- **Ask Sierra on every visual** (*"opens the same way it does in the Public Library"*): `scripts/library_page.py` adds
  `sierra/sidebar.js` to every `library/<slug>/` copy, its bar on the header's tokens; `cpl-opportunity/` loads it too.
  Test: `library_pages` (7).
- **Who is in the conversation.** `agency-visual/build.py` paints a card's `contacts`: name, role, organization, email as
  a mailto link. Sam ruled everyone may be named publicly, with email (`cpl_memory`
  `sam-s483-visual-links-sierra-contacts-2026-10-26`); `library_pages` (3) allows an address only there. The two
  `make_brief.py` read `data/contacts_2026-10-26.json` (Supabase read 11:58Z), at most eight a card. ELL IET: 50 on 8
  cards (8 project contacts from EDD's July 2023 notice, 19 CPL Coordinators, 19 MAP Faculty Leads standing in where a
  college records no coordinator, 4 faculty in an example course's subject). DSP: 13 on 4 of 5 cards (2 coordinators,
  11 Faculty Leads); no vault file names a DDS, Aging or LWDA contact. Three colleges record neither: Butte and Lake
  Tahoe (ELL), Taft (DSP, so its card names no one). No store records a Noncredit CPL Lead yet (MAP's College Contacts
  has no such field; `cpl_funding_nc_attestation` held 0 rows).
- **The page cap again.** With the contacts the ELL IET page reads 30,975 characters, so this branch's `cpl-chat` reads
  31,000 a page and 37,000 in all, deployed under Sheet 130 (run 40329644423).

## Moved from the lane (S509)

From *The Coordinator Guide is In development (Sam, 2026-10-25; Draft 1 by S480)*, verbatim:

Sam: *"For the Library artifact maker, that would be a good place to have the Coordinator Guide we are curating"*, then
*"go ahead and build a draft incorporating all the analysis you got from the initial run ... I will likely like to add more
specific MAP procedural docs later and ask for a refresh and keep iterating like that before we publish to the public
library."* Draft 1 (https://claude.ai/artifact/7HPvgHpX8jnfpCLd7e4Tv1, private) is built from the S479 audit
(`CPLBrain/04-projects/cpl-initiative/coordinator-guide/20261025_Coordinator_Guide_Audit.md`): every core correction, the
three local sections as *your college's version*, the Phase 2 workflow starting from identification, and at its top the
eleven items to confirm before release. Source: `20261025_CPL_Coordinator_Guide.html` beside the audit; a web page so a
revision keeps its link and the public library and Sierra can read it once listed. Record
`cpl-coordinator-getting-started-guide` (status draft with a brief, so In development at step 2; the Chaffey draft in the
Drive folder *CPL Coordinator Getting Started Guides* is its first version), through
`kb/receipts/cpl_library_coordinator_guide_2026-10-25_s480.sql`, applied by `supabase-migrate.yml` run 40245260779
(23:34Z) and read back: the record, two `cpl_memory` rows and their two log rows. Each revision comes from **Changes to make**; listing it
publicly, and anything sent to the Chaffey drafter, are Sam's.

From *Regenerate, and the documents a piece is built from*, verbatim:

- **Sam's Sheet 131 rulings (14:55-14:56Z, each his own call):** card 1 *two-hours*, a run every two hours on weekdays,
  7 a.m. to 5 p.m. Pacific, working only Library requests; card 2 *move*. **The college page moved** to
  `library/cpl-opportunity/` (S490); `cpl-opportunity/` forwards with its `?college=` and `#section`, so every link
  already sent works, and COBI, My College, CPL Pathways and the Library tab link the new address. The twelve records'
  links moved there by `kb/receipts/cpl_library_opportunity_urls_library_2026-10-26_s490.sql` after Pages served the
  page (16:06Z), read back 12 of 12 (#2473).
  **The daytime run waits on Sam:** a session's `create_trigger` takes no connectors here and attaches no repos (S490
  made one and deleted it unfired), so he creates it from claude.ai's routines page with the paste in
  [`scheduled_sessions`](../scheduled_sessions.md), *The daytime Library run*. Until then the overnight routine works
  requests (nine firings, 22:12 to 06:12 Pacific).

From *Status*, verbatim (the first mockup, superseded by Version 20): Approved mockup: https://claude.ai/artifact/VPpbDp7DD4acvHErVFkCqH.

From *Remediation, one place to add, one card per project*, verbatim (built as ① to ③ by S509):

**The mockup as Sam left it, Version 20 (S508, 2026-10-29).** The header reads *every visual, deck, video and document … and how to rebuild or remediate it* (Sam: video, not film; *or remediate* added). One panel, always shown, headed *Create or Remediate a Document*; no *Add to the Library* control anywhere (*"we don't need the Add to the Library link at top--drive everyone to one place"*). Inside one wide drop box: drop or choose a file, or paste a link (a deck, document, PDF, picture, video, a SharePoint file or a web page); once a file is in, *what is it for?* with Remediate this file, Use it as background for something new, or File it as is; an Instructions box, always shown (what they need, the audience, the focus); and one control at the box's foot, *Start*, which runs whichever path the choice names (Sam asked for one word that kicks off the whole process; *Start* over *Go*, which reads as navigation). Defaults: a deck starts on the Chancellor's Office template with a speaker script in each slide's notes; a memo or report starts in the Chancellor's Office styles (the build needs both template files). No sample-deck button and no separate *Write the brief*: the instructions are the brief. Sam on the comment-and-move loop that made it: *"man, I love this process...should have been using it all along!"*

## The build to Version 20, and remediation (S509 SkyElderberry, 2026-10-29)

What shipped, in four merges: #2538 one card per project (`cpl_library.project`, receipt
`kb/receipts/cpl_library_projects_2026-10-29_s509.sql`, 13 projects of 2 read back); #2540 the one *Create or
Remediate a Document* panel; #2541 remediation of a .pptx or .docx in the browser, chart drafts from the chart's own
numbers, and *Draft from the picture* through the new `alt-text-draft` Edge Function (v1, deployed through the MCP).

What we learned:

- **Real files find what fixtures miss.** Run on four team files from the vault, the first build left generator titles
  (*PowerPoint Presentation*, *PptxGenJS Presentation*) in place, joined a title's lines across `a:br` with no space,
  listed nineteen *no title* and nineteen *reading order* items for a deck built without placeholders, and counted
  nested shapes as crowding. Each became a rule and a test. Try a remediation change on `CPLBrain/04-projects/` decks
  before shipping it.
- **A picture on two of three slides is not a logo.** The repeated-picture rule needs at least three slides and 80% of
  them; at 60% a chart reused on two slides was marked decorative.
- **A stacked chart's labels are its totals.** The IT and AI deck's slide 9 shows 374 where its two series hold 25 and
  349; a draft from the first series alone read 25. The chart draft sums every series and names them.
- **Write answers into a fresh read.** Remediate and download re-reads the original before writing, so a second press
  never writes a slide title twice.
- **Ask whether a picture may leave the browser before building it.** The first build promised that nothing leaves the
  browser. Sam asked for screenshot reading (*"We do a lot of MAP screenshots and hoping you can decipher them and at
  least take a shot at alt text"*), so one picture goes to Claude only when a person presses the button, and the panel
  says so.
- **A session's own live test can be impossible.** This sandbox cannot reach `*.supabase.co`, the database has no
  `pg_net`, and no secret holds the team phrase, so the function's first real call is Sam's. Say so rather than claim
  it works.
- **A long-running test needs its window closed.** A 60-second revoke timer kept the jsdom test alive past its checks;
  `m.w.close()` at the block's end ends it.

## Moved from the lane (S510)

Sam: *"PPT accessibility remediation is top of mind as we spend a bunch of money paying a service to remediate our decks before we can publish them to the field after a webinar or training. Can you look at the Library and see if you can make it easy for a user to drag and drop their decks (or other docs) into the library and run a remediation process? We have to do this for written reports as well."* And: one button in place of Make a visual, Start a piece and Add to the Library; one card for a whole project (the ELL IET visual and its document). Mockup, Version 10: https://claude.ai/artifact/DNzaPRUD1qsrBTAhbn29kR. His comments on it: *"can you add a Remediate option?"* (added: *Remediate a deck or document* beside *Make something new* and *File something already made*; the card's action reads Remediate), *"This looks good!"* on the project card, and *"Add a Chip if it is published to the public library"* (added under the card's title), and *"Do we need the Add to the Library link? Would it be simpler to put the link on the card title that matches?"* (each piece's title is its link; List publicly sits on the unlisted piece's row; asked whether he meant the top control).

## A deck's contrast (S510 SkyWineberry, 2026-10-29)

- **Measure against what the words sit on, never the slide's background alone.** The first build read each run against
  its slide's background and reported 72 failures on five team decks, almost all white text "on white". Our generators
  lay a text box over a separate filled rectangle, and the Taco Tuesday deck's section layout draws a full-slide navy
  rectangle beneath its placeholders. Reading the topmost shape drawn before the text that covers its middle, the
  layout's and master's own shapes included, brought it to 6, and each of those held on a LibreOffice render.
- **Confirm every remaining finding on a render.** `soffice --headless --convert-to pdf` and `pdftoppm` in the sandbox
  show the slide; a finding that does not hold on the picture is a bug in the reader, not in the deck.
- **A fix keeps the hue.** The offered color steps the lightness away from the ground until it clears the bar by 0.1,
  so a gold kicker stays gold (`E8A32C` to `9D6A11`), and it is ticked by default but shown both ways first.

## Moved from library_lessons.md (S856 checkpoint)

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

