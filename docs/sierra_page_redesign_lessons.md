---
title: "Sierra's page redesign — lessons"
date: 2026-10-08
tags: [lessons, sierra, first-light, accessibility, logotype, veteran-map]
artifacts:
  - sierra/index.html
  - sierra/sierra.css
  - sierra/sierra.js
  - tests/sierra_redesign.test.js
  - a11y.config.js
related:
  - "[[sierra-page-redesign]]"
  - "[[sierra_surface_alignment_lessons]]"
---

# Sierra's page redesign — lessons

## 2026-10-08 (S348 SkyMeadow): the port, and the logo in five rounds

**A port keeps the tests' promises, not their selectors.** Seven Sierra test files pinned the old page's
structure (the navy band, the suggestion pills, the Whitney wordmark). Each changed check was rewritten to guard
its new equivalent (the starter question in the placeholder, the landing folding away, the logo link's new-tab
cue), never dropped. A check that passed vacuously after the port (*starter chips removed*: there were no chips
left to remove) is the sign to rewrite it, not to keep it.

**Measure the painted page at 320px before trusting a flex layout.** The question bar pushed the page 15px
sideways at 320px: an implicit `auto` grid track takes the input's intrinsic width (its size attribute) as a
floor. `grid-template-columns: minmax(0, 1fr)` fixed it; only `npm run a11y` saw it.

**A contrast checker reads a transparent gradient stop as black.** "New question" measured 2.49:1 over the
dock's `linear-gradient(transparent, paper)`. The words already sat on solid paper; giving their row its own
paper background made the measurement match what the eye sees.

**A one-line input truncates a hint; a growing textarea does not.** The phone cut every *Try:* starter
mid-word, and the CPL Pathways `?ask=` question showed a fraction of itself. A one-row textarea sized to the
tallest hint keeps one bar height through the cycle (no jump every 9 s) and shows the whole question.

**A logotype is placed by measuring the glyphs, not by eye.** Sam's logo rounds: a thin ridge behind ink
letters; a ghosted dark-blue name with a stem-weight ridge (Playfair SemiBold's lowercase stem measures
0.126em); the logo as drawn, mostly above the word; out of the S (its ink ends at 18.9% of the word); the dot
of the i lowered (the font's dot runs 0.627-0.772em over the baseline, the stem stops at 0.528em). Each
placement came from a canvas measurement of the font file the page ships, so each held at every size.

**Same color and weight means the line and the letters merge.** A halo in the page color on each letter
(16 `text-shadow` offsets at 0.05em) cuts the line where it passes behind and keeps the word readable.

**A glyph's dot cannot be moved; the word can be set without it.** The font carries a dotless i (U+0131, in
Fontsource's latin subset). The page draws its own dot from an empty inline-block anchor (its bottom sits on
the baseline, so offsets read from the baseline) and gives a screen reader a clipped plain *Sierra*.

**Show placements side by side.** Four variants rendered on one page settled a question three single
screenshots had not.

**Class names collide in a single stylesheet.** `.s-word` already styled the Previous/Pause/Next buttons, so
the logotype's word took their font and size; the rename to `.s-nameword` fixed it. Grep a class before adding it.

**`apply_migration` times out on `cpl_library`.** Three tries for the sheet 53/54 series record, as four for
sheet 49: nothing written each time. Hand the receipt to Sam as a paste rather than retrying.

## 2026-10-09 (S349 SkyHarbor): the docked Sierra full screen, and the veteran map mock-up

**Full screen in place means the same node in a new parent.** `position: fixed` inside First Light's glass cards
is trapped by their `backdrop-filter`, so the wrap moves to `<body>` while expanded and a hidden placeholder keeps its
seat. Moving the node keeps everything the box carries: the tab's scope, its surface, the credential, a streaming
bubble. Moving it also drops focus to `<body>`, so the expand picks its own target: the dialog when a send is about to
disable the box, the box when the reader chose *Full screen*.

**A modal makes the rest of the page inert, except a layer that paints above it.** First Light's daily greeting
(z 12000) could open over her from its keystroke; made inert, it would be a cover nobody could dismiss. A fixed
child of `<body>` with a higher z-index stays live.

**A control the host can move must live where the host never reaches.** My College hoists the widget's intro into
its `<summary>` and above the box. A *Full screen* button placed in the intro would have been left behind, inert,
when the wrap moved. It is a direct child of the wrap; a box a later mount superseded ignores its own control.

**A repaint under an expanded box is a rebuild; finish it after the host does.** `mountInto()` collapses into the
old (possibly detached) host, rebuilds, and re-expands in a microtask, because My College goes on to hoist the new
box's heading and looks for it inside its own section. The turn rows move into the new log on a same-tab repaint,
which also closed an older gap: a docked repaint emptied the visible log while `convo` still sent it.

**The first seeded conversation found the feedback row below AA on every COBI surface.** 23.4px pills and a .75
fade at 2.48:1 had passed every sweep because no sweep had painted an answer. KB note
[`methodology-a-sweep-sees-only-the-states-its-seed-reaches`](kb-notes/methodology-a-sweep-sees-only-the-states-its-seed-reaches.md).

**A stub's URL literal is a dependency edge.** The seed's `"/functions/v1/cpl-chat"` made the dependency map list
`a11y.config.js` as a caller of the chat function; a pattern (`/\/cpl-chat(\?|$)/`) stubs the same request and
claims nothing. Same for a seed link to a real host: use `example.org`, as the other seeds do.

**A mock-up with real assets reuses the builder's data, not a copy of it.** The veteran map's builder wrote its page
at import, so its data could not be reused; moving the write under `__main__` (output byte-identical) let the mock-up
import the colleges, installations, pairings and projection, and `extract_military.snapshot()` gave it today's
counts. The same ids keep the live page's a11y target and its pin exemption valid for the mock-up.

**A public figure baked at build time goes stale silently.** The veteran map showed 30 June's 24,834 with no date
for 100 days; today's figure is 28,884. The mock-up prints the date, and the live page's counts were refreshed.

**`apply_migration` on `cpl_library` timed out again** (once, nothing written). One receipt that reaches the new
version from either earlier state (50 or 54) replaces two queued pastes.

## 2026-10-09 (S350 SkyTide): the veteran map ported to First Light

**An approved mock-up is approved for the page it showed, never for the frames that embed it.** Sam approved the
standalone page. COBI's Military Partnerships tab frames the same file at `calc(100vh - 170px)`, at least 700px, and
nobody had looked at it there. Measured: the new document-flow page overflowed the frame by 170 to 280px at desktop
heights, repeated the tab's own heading, and left the reader scrolling inside the frame while the wheel zoomed the
map. The old page had filled its frame because it was a 100dvh app column. The fix is a mode the host asks for
(`?embed=1`, both HTMLs): above 980px the h1 and lede go to the screen reader only and the page fills the frame as one
column. Below 981px it is the ordinary page. KB note
[`methodology-check-a-page-inside-every-frame-that-embeds-it`](kb-notes/methodology-check-a-page-inside-every-frame-that-embeds-it.md).

**A marker counter-scaled for zoom still shrinks with the map's drawn size.** `rescaleMarkers()` divided by the zoom
alone, so in the frame's 352px map the installation stars drew at 4px against 7.7px on the approved laptop view.
Above 980px a floor now holds the approved size (0.55 screen px per map unit, capped at 1.8x). Phones keep the drawn
size, where a bigger pin would merge the Los Angeles basin, the reason the pins carry an SC 2.5.8 exemption.

**A page in someone else's frame follows that frame's theme only if it listens.** Reading `cpl_theme` before the
first paint covers a fresh load; COBI's control changes the theme while the frame is open. The `storage` event fires
in every other same-origin document, the iframe included, so a few lines in the page's head follow it live.

**Port the template, retire the mock-up.** The mock-up's generator imported the builder's data and carried its own
copy of the template. Once the builder holds the template, a second copy can only drift, so it went. The approved
look stays on claude.ai. `build_selfcontained.py --check` (CI and `check_generated.sh`) now fails when the committed
page is not its build. The jsdom checks were rewritten to guard the old failure modes in the new layout: the panel
never hidden, one column below 981px, 100vh only in the embedded desktop layout.

**Format a date by hand when the script may run on Windows.** `strftime("%-d")` is a glibc extension that Windows
rejects; Sam's Cowork sessions run there.

**The Library paste landed.** Sam pasted the Sheet 55 receipt (01:46Z): the record reads version 55, 28 entries,
Sheet 55 first. It went in as a paste after `apply_migration` on `cpl_library` timed out once more in S349.

## 2026-10-09 (S350 SkyTide, continued): the Fact Sheet's first UI pass

**The instrument had never read the page.** The glyph sweep scanned `fact-sheet/*.js` and `sierra/*.js` but neither
page's `index.html`, where the toolbars are written, and its glyph set skipped the squared operators (⊞ ⊟), which pages
use as icons. Three labeled glyphs on the Fact Sheet's toolbar sat outside every report since the sweep was written.
The fix is narrow on purpose: the two standalone pages' markup, and only U+229E to U+22A1 from the math block, since
− ≤ ≥ are typography. The same shape as `methodology-a-sweep-sees-only-the-states-its-seed-reaches`, one level up: a
sweep sees only the files its target list names.

**A token the page never defines falls through to its fallback, silently.** The statewide-recs toggle asked for
`var(--accent,#1c5d99)`. The Fact Sheet defines no `--accent`, so every toggle painted the fallback, a blue outside First
Light, and nothing flagged it: the hex sat inside a `var()`. The injected CSS's other fallbacks were harmless (their
tokens exist), so dropping every fallback also removes the place the next undefined token would hide.

**A link in running text reaches the 24px floor with vertical padding on the inline box.** The padding enlarges what a
press lands on and does not enter the line box, so the text does not move. Standalone links and buttons take
`min-height: 24px` instead.

**A sticky bar's cost is its height at the narrowest width.** The Fact Sheet's action bar is sticky at every width; on a
390px phone it wraps to three rows, 200px of an 844px screen. Below 561px it now scrolls away with the page. Desktop
keeps it sticky (two rows, 117px, as before).

**A hidden header row is a finding until each value carries its label.** The harness reported the statewide grid's
label strip dropped below 561px. The CSS had moved the labels onto each figure through `::before` (S175); measured at
390px, 56 of 56 figures were labeled, so the target declares the strip in `mayHideBelow` with that reason.

**The look stays Sam's call.** The colors are First Light's; the type (Cambria and Calibri) matches the Word download,
and there is no dark mode. Open Asks Sheet 56 asks whether to mock the screen up on First Light, downloads unchanged.

## The 2026-10-08 build, retired by the library look (moved from the lane by S469, 2026-10-24)

Sam asked for the paintings to go and for the library's look (lane, *State*). The text below described the build it replaced.

**State: the port is live (S348).** The public page follows the approved mock-up ([Sierra Redesign](https://claude.ai/artifact/JZQhzzC1w2LtoFbSvtjT83), `prototype/sierra_redesign_mockup.html`). Sam on it: *"Love the Sierra mock up. Make the CPL Initiative logo a link to map@rccd.edu"* (built as a link to `https://map.rccd.edu`, the MAP site the old header linked; Sam ruled *Site*, Sheet 53 card 2, 22:44Z), then *"Yes, painting folds away as you designed"*.

**The page, as built** (`sierra/index.html`, `sierra.css`, `sierra.js`).
- **Arriving** (`<body data-view="arriving">`): the CPL Initiative logo (the link to MAP, new tab, said in words) and *About Sierra*; a Playfair greeting (*Hello, I'm Sierra* and one line beneath); the painting in a framed card (16:10 desktop, 4:5 phone) with the question bar on its top edge: the box, *Ask*, and *Answering for* with the five audience words; on a phone one *Answering for: …* control opens the row. The box's placeholder carries a starter question per painting (*Try: …*). Under the card: the caption (artist, *title*, year) and *Previous*, *Pause*, *Next*.
- **Asking**: the greeting (kept as the page's h1, clipped) and the card fold away; the conversation takes a centered column on paper, the question as a tinted line, the answer as plain text under her name and her Whitney roundel; the bar docks beneath it (sticky), with *Answering for: …* and *New question*. The page scrolls, not the log.
- **Her logo stays** (Sam, 2026-10-08, on the port: *"If you can preserve sierras logo, keep it in. I like the mountain line:)"*; then *"a dark blue ghosted font with a much thicker same color mountain line"*; then *"Keep the ridgeline mostly above Sierra. Can you just use the current logo expanded?"*). *Sierra* in the greeting and the reading header is one ghosted dark blue (`--sierra-ghost`: seal blue at 70% over paper, #4A6A93, 5.03:1; dark #6885AE, 4.84:1). Above it stands `whitney-mark.svg` as drawn, ridge and snow, inline in the same color, expanded with its foot at the letters' tops; its stroke scales with it. It stays out of the S (*"Keep the ridgeline out of the S"*): the S's ink ends at 18.9% of the word, so the drawing is trimmed before it, square to the line, and rises from just right of the S's top. The dot over the i sits lower than the font's (*"If you move the dot over the i down lower it won't interfere with the ridgeline"*): the word is set with a dotless i and a drawn dot 0.05em lower (the font's runs 0.627-0.772em, the stem stops at 0.528em); a screen reader hears a clipped plain *Sierra*. A halo in the page color keeps the letters clear where the foot meets them. Tried first and set aside in S348: a thin ridge behind ink letters, then a stem-weight ridge through the word. The roundel (`SIERRA_MARK`, shared with the COBI tab and the Fact Sheet drawer) sits beside her name on each answer.
- **One footer line**, the introduction and the beta note behind *About Sierra*.
- **Paintings**: seven California works from First Light's set in `sierra/art/` (`manifest.json`; `scripts/fetch_sierra_art.py`, `sierra-art-fetch.yml`, #1916). The list in `sierra.js` mirrors the manifest (`tests/sierra_redesign.test.js` fails a drift). Only the painting shown and the next are fetched. The cycle (9 s) runs only when the browser reports no reduced-motion preference, and stops for good at the reader's first keystroke or return to the box, and when the conversation starts.
- **First Light, self-contained**: tokens under Sierra's own names with First Light's values, every hex in a `:root` block; dark by the `cpl_theme.js` contract (the OS, or the reader's COBI choice read from `cpl_theme` in `<head>`); Playfair Display and Source Sans 3 self-hosted in `sierra/fonts/` (OFL, from Fontsource), so the page sends nothing to a third party.
- **Verified**: `npm run a11y -- sierra sierra-dark sierra-asking sierra-asking-dark`, nine widths each: AA (13 painted pairs arriving, 17 asking), 24px targets, focus rings, keyboard (End reaches the latest answer, the docked bar stays on screen, the h1 survives), reduced motion.

**Where the build differs from the mock-up, and why.**
- **The audience words keep the shared labels** (*Student / future student*, *Employer / industry*): the COBI CPL Assistant shows the same list under the same saved key, and `sierra_surfaces_aligned`, `cpl_chat_audience` and the My College tests pin it. Sam ruled *Keep* (Sheet 53 card 1, 22:44Z, his own call).
- **The footer keeps the privacy line** (*Please don't enter personal information; questions are logged anonymously*): a reader about to type must not have to open a panel to learn what is logged (`sierra_header_about`).
- **The box is a one-row textarea that grows**: a phone cut the *Try:* starters off mid-word, and the program question CPL Pathways sends in `?ask=` showed a fraction of itself. Enter sends; Shift+Enter is a new line.
- **New question starts over**: the landing returns and the conversation and its history clear.
- **The audience pick is still required** before the first send (Sam, 2026-07-01), so no word starts selected; a send without one opens the folded row and says where it is.

## S500 (SkyLingonberry, 2026-10-27): no header row, links on every reference, the asker read from the question

- **A reference she quotes is only as linked as the instruction she quotes.** Sam's portfolio instruction wrote
  `creditforbeingyou.org` bare; she repeated it word for word and the renderers, which linked only `https://` text, showed
  it as text. Three layers now carry the link: the renderers (bare domains, emails, `mailto:`), `LINK_RULE` in her stable
  prompt, and Suggest wording's rule 8. `tests/sierra_links.test.js`.
- **The audience pick changed her wording, never her substance** (matched questions: insider terms in 21% of student
  answers, 63 to 68% of faculty and administrator answers), and 95% of her answers carried no pick. Sam ruled *infer*:
  `READER_RULE` reads the asker; an AUDIENCE section still wins for COBI's box.
- **The header's controls moved to the footer**: the logo became the footer's link to MAP (Sheet 53 card 2 carried), and
  About Sierra opens under the footer's row without hover, since text appearing under the pointer at the page's foot
  moves the row.

## S503 SkyElderberry (2026-10-27): deployed after #2511, on six answers of A/B

- **The hold's three modes were variance.** S502's A/B found four regressions; re-asked alone under Sam's fewer-runs rule (`modes=7q,7v,7x`, about six answers), both sides passed, and the deploy (run 40573709433) shipped READER_RULE and LINK_RULE.
- **A claim guard must read past a denial.** The deploy smoke's one red was 7v's certification-tie guard on a right answer: *"general computer-skills courses, not aimed at a specific certification exam like CompTIA"*. The word it bans for the claim (*aimed*) is the word a correct denial uses. 7v now runs through `answer_must_not_match_unnegated` (#2520; `smoke_negation_stripper` block 8), the sixth guard of this class. Write any new claim-shape guard on the stripper from the start.
- **Deleting the preview costs two answers.** `cpl-chat-preview-ab.yml` with `modes=none` and `cleanup=true` asks no smoke mode, only the cap probe (run 40578186640).

## Moved from the lane (S642, 2026-11-12)

Moved verbatim from `docs/reference/lanes/sierra-page-redesign.md` to keep the lane under its budget.

**The Fact Sheet's UI passes.** S350 (#1926): 141 targets under 24px reach the floor; the action bar scrolls away below 561px instead of pinning 200px of a phone; raw hex and injected fallbacks became tokens; the recs toggle's undefined `--accent` became `--cobalt`; three toolbar glyphs became words. S352 (#1934): the page never defined `--on-accent`, which `factsheet_sierra.js` and `factsheet_edit.js` write on their cobalt and crimson fills, so the drawer's *Send* and *Ask Sierra* on hover painted the body's ink on cobalt at 1.35:1 (white is 8.44:1), on no route the sweep loads; `tests/factsheet_a11y.test.js` (g) now fails any bare `var()` the page or its scripts read that `factsheet.css` does not define. Wiring agrees: the tier counts match `live_metrics.json`, the 28,884 served matches the veteran map, and four story cards rotate from the 36-story corpus.

## Moved from the lane (S643, 2026-11-12)

✅ **Deployed (S503, 2026-10-27; `cpl-chat-deploy.yml` run 40573709433 on 903626a3, carrying #2511's READER_RULE and LINK_RULE).** The A/B that had held it (run 40557355204: 7q, 7v, 7x) was re-checked alone under Sam's fewer-runs ask (run 40572788604, `modes=7q,7v,7x`, about 6 answers): both sides passed, no regressions, so S502's four were variance. The deploy's own smoke failed 1 of 114 assertions, 7v's certification-tie guard, on a right answer that denied the tie (*"not aimed at a specific certification exam like CompTIA"*); #2520 runs that guard through the negation stripper (`tests/smoke_negation_stripper.test.js` block 8). The preview function was deleted by run 40578186640 (`modes=none`, `cleanup=true`: only the two-answer cap probe). #2520 merged; its one re-check, `cpl-chat-smoke.yml` with `modes=7v` (run 40581354534), passed on the live function. Nothing waits.

## Moved from the lane (S643)

**The veteran map is on First Light (S350, ported).** Sam ruled *Port it* on Open Asks Sheet 55 card 1 (00:42Z, Oct 9, his own call) on the mock-up [Colleges and Installations](https://claude.ai/artifact/NXB75PqESUBumqSajpdHbm). The mock-up's template now lives in `veteran-sprint-map/build_selfcontained.py`, which writes `ca_cpl_map_selfcontained.html`; the mock-up generator (`prototype/veteran_map_mockup.py` and its page) is retired, since a second copy of the template would drift.
- **The page.** First Light tokens in `:root` only, light and dark on the `cpl_theme` contract: read before the first paint, and followed live through the `storage` event, so the map inside COBI's iframe changes with COBI's control. Playfair Display and Source Sans 3 embedded from `sierra/fonts/` (the page loads nothing). Installations are ink stars (crimson is First Light's alert); every control a word; the controls beside the map; the served count with its date (28,884 as of October 8, 2026, from `military_by_college.json`; nothing refreshes it on a schedule: rerun `extract_military.py`, then the builder, when the figure matters). Where the build differs from the mock-up: the page title is *California Community Colleges and Military Installations* (the mock-up's was the artifact's short name), and the panel keeps the live page's id, `side`.
- **COBI's Military Partnerships tab** frames it with `?embed=1` (both HTMLs, Rule 4). Measured before: the page overflowed the frame by 170 to 280px at desktop heights and repeated the tab's own heading, so a reader scrolled inside the frame while the wheel zoomed the map. Embedded, above 980px, the h1 and lede go to the screen reader only and the page fills the frame as one column; below 981px it is the ordinary page and scrolls.
- **Marker size.** A marker's size followed the map's drawn size, so in the frame's shorter map (352px tall at the frame's 700px floor) the stars drew at 4px. Above 980px markers now never draw smaller than on the approved laptop view (0.55 screen px per map unit: stars 7.7px, dots 5.5px), capped at 1.8 times; the 1440x900 page is unchanged. Phones keep the drawn size, where a bigger pin would merge the Los Angeles basin.
- **Verified.** `npm run a11y -- veteran-map veteran-map-dark veteran-map-embed`, nine widths each (AA, the 24px floor with the pins' directory exemption, the keyboard checks); `tests/public_pages_a11y.test.js` (the map's section rewritten for the new layout: the panel is never hidden, one column below 981px, 100vh only in the embedded desktop layout, every hex in `:root`, the dark contract, the embedded fonts, the frame's `?embed=1`, the marker floor); `build_selfcontained.py --check` in CI and `scripts/check_generated.sh` (the committed page must be the build).

## Moved from the lane (S682 checkpoint)

Moved verbatim from `docs/reference/lanes/sierra-page-redesign.md` to keep the lane under its budget. #3159 merged 22:28Z 2026-11-12 (`be7dcb88`).

**The painting gallery (live for Sam's marks, S372, #2038; Sam: *"build the painting gallery"*).** https://claude.ai/artifact/21o45k6MbPKsPMgNQk69hn shows First Light's 89 paintings (7 on Sierra) and 432 California plein air candidates from 41 added Commons categories (`tools/.art-run` run 4). Thumbnails come from `first-light-gallery-thumbs.yml` (521, none failed); an artifact version holds at most 511 files, so 507 ride as `thumbs/<key>.webp` and 14 inline in `thumbs-more.json`. Marks: collection `picks`, doc id = painting key, `v` keep/drop/add/skip, `sierra`, `note` (empty at publish). Sam has marked: 318 marks. #3159 (draft, `claude/first-light-apply-marks-s642`, head `27b5e0bb`, green `test`) applies them to `tools/first_light_selection.json` and its manifest: 39 drops, 221 of 225 adds (4 held as duplicates), the rotation 89 to 271; 136 new entries read "undated", 175 "Collection not recorded", 4 weak images. Sierra is untouched (Sam: *"no images on sierra for now so not impacted."*). **#3159 is Sam's to review and merge** (COBIx's brief); no session merges it. The hidden reviewer still works: type `almanac` on any COBI tab, outside a text box.

**Phase B, the marks (S643): the migration and the readers.** Migration `kb/migrations/2026-11-12_first_light_marks.sql` applied 21:31Z 2026-11-12 on the push of its `.apply` change to the branch, before the merge (run 43310349633; receipt `kb/receipts/migration_s643_first_light_marks_43310349633.json`; rollback `kb/migrations/2026-11-12_first_light_marks_rollback.sql`). The conductor's live read at 21:33Z: both stamp functions execute for service_role only; both tables have row security on with 2 policies each; anon holds no grant, authenticated INSERT and SELECT only, behind `is_allowed_reviewer`; both ids identity ALWAYS; 0 rows. `first-light-apply.yml` (#3183) looks hourly and opens the one PR. Four readers (migration, tab, workflow, then a second reader refuting the fixes) found five major faults, each fixed with a test: a client-settable id ordered the resolver; marks were never spent; the older of two moves won; the controls showed to a non-reviewer; the workflow read `SB_KEY` where the secret is `SUPABASE_SERVICE_KEY`, so every Apply failed. Three more followed: held marks were lost, PR-branch code ran beside the secrets, and the words test checked only `alt`.

**COBIx's three findings on #3183, fixed in S644 (#3188, `b999cf76`), with four more from review:** the look reads the pending requests, then the highest mark id, and the Apply consumes no mark above it (`--through`); a request-table answer other than 200 exits 1 except a 404, which is a notice, so the failure watch fires; the open-PR lookup ignores a fork's PR; a held mark is never reported as carried; a look that read no mark id runs no apply job; the tab's *nothing* line links the PR its stamp names. Guards `tests/first_light_apply_findings.test.js` (44), `tests/first_light_marks.test.js` (111).

**The Fact Sheet's italic face (S660, done).** Its 9 italic runs (the `<em>` notes and the italic links) now draw Source Sans 3's own italic at 400: `sierra/fonts/source-sans-3-latin-400-italic.woff2`, from @fontsource/source-sans-3 5.0.0, the release whose upright files match the three already there byte for byte (OFL, the same `OFL-source-sans-3.txt`). `fact-sheet/factsheet.css` carries its `@font-face`; `tests/factsheet_first_light.test.js` counts five faces and checks the italic rule. A headless Chromium loaded it (`italic 400 loaded`). The veteran map builds its own face list and has no italic run, so it was left alone. The S655 pass also set the two screen rules that asked for 800 to 700, the heaviest face loaded.

## S880 (December 27, 2026): the public blue header behind her greeting

- **One class turns the header on, and it draws nothing when it is off.** `cpl-band` sits on a wrapper with no box of its own. The page takes it off in the side bar and in another page's frame before anything is drawn, and `sierra.js` takes it off when a question is asked. So every other view of her matched the old one pixel for pixel, Light and Dark, wide and phone (#5623).
- **A focus ring is measured on the ground it lands on.** Her blue ring reads 2.1 to 1 on this blue, and a ring needs 3. On the header it is white, as every ring there is.
- **A page that changes one of Sam's rulings waits as a draft, with its picture and one question.** The October rulings made her page white. The build was finished and tested first, the picture went to him with *Shall Sierra's page go live with the blue header?*, and his answer took four words.

## Moved from the lane (S880)

**The Fact Sheet is on First Light (S352).** Sam ruled *Mock it up* (Open Asks Sheet 56 card 1, 14:08Z, 2026-10-09), then said of the mock-up in chat the same afternoon: *"Fact Sheet looks great!"* That carried Sheet 57's *Port it* ([Open Asks Sheet 57](https://claude.ai/artifact/XGgsHHu54rJmNGeEuT1teL), no reply on the sheet). The mock-up is [Fact Sheet on First Light](https://claude.ai/artifact/VLgB5mNnRCYVYdhneEeLus), drawn by the page's own code (`prototype/mockup_harness/capture_fact_sheet.mjs`, `assemble_fact_sheet.py`). `fact-sheet/factsheet.css` now carries it: Playfair Display 600 for the masthead, the section and card headings and the headline figures, Source Sans 3 for the rest, both self-hosted from `sierra/fonts/` (the first screen's two faces preloaded); COBI's dark palette, screen-only so paper prints light, with `fact-sheet/index.html` reading the reader's `cpl_theme` choice before the stylesheet paints and following a change in another tab; seal navy split into the fill (`--seal-blue`) and the ink (`--seal-blue-text`, #7DA1D4 in dark), which the Ask Sierra drawer and the editor read with `--seal-blue` as fallback for the funding explainer; the logo on a white plate in dark; print and *Save as Word* keep Cambria and Calibri. Measured: `npm run a11y -- fact-sheet fact-sheet-dark` passes at nine widths (the dark target fails at a sub-AA muted grade); the drawer read open in dark (Send #141413 on #7DA1D4); print emulation with the reader in dark stays white with Cambria headings and Calibri 800 figures. `tests/factsheet_first_light.test.js` (19) and `tests/factsheet_a11y.test.js` (98, now with dark pairs) pin it.

**The Apply builds and cannot open its pull request (S682, 2026-11-18; #3153).** Sam pressed Apply on 2026-11-12 (request 1, run 43355121683) and 2026-11-17 (request 2, run 44107318402). Both rows in `first_light_apply_requests` read `failed` with no PR link: each run built its set and failed at `gh pr create` (*"GitHub Actions is not permitted to create or approve pull requests."*). The setting reads off at both runs, after the Sheet 186 ruling above; COBIx relayed on #3153 (comment 6980642612, 13:55Z 2026-11-18, COBIx's words) that *"Sam chose not to turn on the repo setting"* and that *"Sam asked for this one (Nov 18, 5:54 AM PT)"*. Nothing reached `main`. `first_light_marks` holds 90 rows: 77 painting drops (ids 1 to 76 and 90) and 13 My CPL Story photo adds (77 to 89). **#3511** (`claude/awesome-fermat-xx99dj`, head `3270ae9d`) carries the paintings half alone as the 2026-11-17 run built it (271 to 194, marks consumed through 90); four B&W paintings are among the 77. **Sam merges #3511; no session merges it** (`d-first-light-paintings-half-only-s682`). It also repairs four tests that assumed no Apply had landed: `first_light_needs_words` and `first_light_marks` used fixture ids 1 to 50, spent once a list records a consumed 90 or 89 (`p-fixture-marks-spent-after-an-apply-s682`); `first_light_picks_applied` read the selection as a list (an Apply writes an object) and runs its receipt checks only before a tab Apply, floor 7 to 5 (`d-receipt-checks-retire-after-tab-apply-s682`); `first_light` no longer requires a B&W painting. `kb/dependency_map.json` records line numbers in `first_light.js`, so an Apply that changes the rotation's length stales it, and `first-light-apply.yml` does not regenerate it. `first-light-art.yml` commits `tools/first_light_verify.json` back with `[skip ci]`, which leaves the PR head with no `pull_request` check: dispatch `js-tests.yml` on the branch (`p-skip-ci-head-leaves-a-pr-without-test-s682`). **The photos wait on the hero rule** (`f-hero-photo-rule-refuses-story-photos-s682`): `tests/public_library.test.js` (6e) wants each hero photo a 4:3 JPEG at most 1,200px wide named `photos/<name>.jpg`, and `tests/public_adopt.test.js` wants exactly 11 slides; the 13 story photos are PNGs and JPEGs, 126x152 to 2560x1920, nine under 400px wide, 6.3 MB. The 13 marks stay live (`library/photos/hero_photos.json` records no consumed mark), so every Apply that carries a photo Add comes out red. Their alt words are in the conductor's reply on #3153 (comment 6981931214); the group photo shows a legible name tape and other service members' faces, so look at it before it reaches three public views, and never write the name. **NEXT:** (1) Sam merges #3511 (ready; `test` green). (2) The photo design call, in a plain session, one of: the Apply crops and resizes each story photo to a 4:3 JPEG; small portraits get their own treatment in the hero; or the tab declines a photo the pages cannot show. (3) COBIx's Ask B: the workflow opens its PR with a token that may, stored as a secret (an owner creates it); the same PR makes the workflow regenerate the dependency map and check the photo half against the pages' rule before writing it. (4) COBIx's Ask C: a failed Apply writes its reason into `first_light_apply_requests.detail` and the tab shows it. (5) The three views read `hero_photos.json` instead of their copies.
