---
title: Reference — Dashboard UI design system (tokens + canonical components)
created: 2026-06-04
updated: 2027-01-01
tags: [reference, ui, design-system, css, dashboard, aesthetics]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
artifacts:
  - CPL_Dashboard.html
  - index.html
---

# Reference — Dashboard UI design system (tokens + canonical components)

> **One-sentence summary** — new dashboard CSS should reference the `:root`
> design tokens via `var(--token)` (never a raw hex) and reuse the canonical
> component shapes below, so every tab stays visually consistent without each
> session re-inventing colors.

## Context

The dashboard is a single ~14k-line HTML (`CPL_Dashboard.html`, mirrored to
`index.html` — **Rule 4**). It already defines a `:root` token block, but an
audit (Session 32) found **148 distinct hex colors** with the brand navy
`#0A2240` hardcoded **568×** vs only **92 total `var()` uses** — i.e. the token
system existed but new CSS (and Claude's edits) kept hardcoding hex, so the
newer tabs (CCR/CER/CSR) drifted onto an ad-hoc slate scale. This note is the
canonical palette + component reference to converge on.

## The claim

**Rule: new CSS uses `var(--token)`, never a raw hex.** If a needed role isn't
in the palette, add a token to `:root` (in BOTH HTMLs — Rule 4) rather than
inlining a hex.

### Tokens (the `:root` block, ~line 19 of both HTMLs)

> **FIRST LIGHT (Session 49, 2026-06-12).** The palette flipped to the
> Sam-blessed First Light spec (`prototype/first_light_theme_v1.html` v1.6).
> Values below ARE the spec; `prototype/check_contrast.py --live` lints the
> live `:root` against them in CI (worst-case-backdrop AA math). Five accents,
> one job each; the base is warm monochrome — **color is meaning**.

**Base — warm monochrome:**
| Token | Value | Use |
|---|---|---|
| `--paper` | `#F4F2ED` | the page background |
| `--text-strong` | `#1C1C1A` | ink — headings / emphasis (15.26:1) |
| `--text-body` | `#3A3A36` | body text (10.21:1) |
| `--text-muted` | `#5C5C55` | secondary / meta text (6.02:1) |
| `--text-faint` | `#87877F` | decorative only — never essential text |
| `--surface` | `rgba(255,255,255,.78)` | **glass CHROME fill** — rail/masthead/hero/modals |
| `--surface-opaque` | `#FFFFFF` | **data** — tables NEVER on glass |
| `--surface-subtle` | `#F7F5F1` | subtle zebra / header fill |
| `--surface-muted` | `#ECE9E2` | muted chip / hover fill |
| `--border` | `rgba(28,28,26,.14)` | default hairline border |
| `--border-strong` | `rgba(28,28,26,.30)` | input / chip outline |

**The five accents — one job each, always glyph-paired (▲▼ ✓ ⚠ ⚙ ✨):**
| Token | Hex | Job |
|---|---|---|
| `--cobalt` (+`--accent-link`, `--focus-ring`) | `#0047AB` | interactive · focus · selection; a clickable word takes `--link-text`, this blue in light and white in dark |
| `--crimson` (+`--red-alert`) | `#920000` | negative · alerts · audit flags · LIVE dot |
| `--hunter` (+`--green-progress`) | `#2C601A` | positive · savings · human-verified |
| `--violet` | `#6D28D9` | machine-generated · inferred · suggested |
| `--mustard-fill` | `#E3B341` | bright brand hue — dots/banners/on-dark; **NEVER text on light** |
| `--mustard-text` (+`--yellow-warning`) | `#8B6800` | caution/brand TEXT grade on light |

**On-dark grades** (ink cards, dark gradients — the analytics/KPI dark cards):
`--crimson-on-dark #CF8F8F` · `--cobalt-on-dark #7DA1D4` · `--hunter-on-dark
#89A67F` · `--violet-on-dark #B28DEB` · `--mustard-on-dark #E3B341`.

**Legacy aliases (deprecated — still consumed by the generator + older CSS):**
`--navy-primary → #1C1C1A` (ink) · `--navy-secondary → #3A3A36` ·
`--gold-accent → var(--mustard-on-dark)` (bright; for TEXT on light use
`--mustard-text`) · `--light-blue → var(--cobalt-on-dark)` · `--bg-off-white →
var(--paper)` · `--text-gray → var(--text-body)` · status tokens map onto
hunter/mustard-text/crimson/text-muted. New code uses the First Light names.

**Hard-won pairing rules:** bright mustard takes INK text (8.77:1), never
white; white text needs cobalt/crimson/hunter/violet fills; canvas
`fillStyle`/SVG presentation attributes can't resolve `var()` — use the
resolved literal hex there (chart code + `_sparkline_svg`).

### Canonical components (reuse these shapes/classes; don't invent new ones)

- **Chip** — `border-radius:10px; font-size:.7rem; font-weight:600; padding:2px 8px`.
  CER's `.cr-chip*` family is the reference (CCC = navy fill; Local = light;
  Generated = gold-bordered amber). A chip = a *category/qualifier* tag.
- **College badge / pill** — `.cr-college-badge` (green = articulated, orange =
  potential). Use short names via `window.cplCollegeShort()` with the full name
  in `title=""`.
- **Audit/severity chip** — `⚠ N` graded by score: red `<0.40`, amber `0.40–0.65`,
  gray `≥0.65` (matches the auditor `READINESS_TIERS`).
- **Data table** — sticky `<thead>` on `--navy-primary` (now ink) with
  `--gold-accent` (bright mustard) text; rows hairline `--border`; long-text
  identifier columns left-aligned, numeric centered/right. Tables sit on
  `--surface-opaque` — never glass.
- **Curate affordance** — a collapsed `✎ Curate` button that expands an inline
  panel (CER pattern), not a modal, for per-row edits.

### CSS placement rule (avoids the Rule-4 mirror tax)
Inject tab-scoped CSS **from the tab's JS** (the CER `ensureCerScopeCss()`
pattern: one guarded `<style>` appended to `<head>`) rather than editing the
HTML `<style>` blocks. JS is a single static file → it covers both
`CPL_Dashboard.html` and `index.html` with no mirror. Only edit the HTML
`<style>` for genuinely global things (like the `:root` tokens — which then DO
need the Rule-4 mirror).

### Prototype-first practice
For a new tab or a visual rework, **prototype the look in a fast-feedback canvas**
(a Claude artifact / claude.ai) to iterate on layout + spacing with live preview,
lock the design with Sam, **then** port it into the monolith — instead of
blind-editing 14k lines of HTML. The in-repo analog is the EACR **versioned
prototype gallery** (`docs/kb-notes/methodology-versioned-prototype-gallery.md`):
keep v1, stack v2 beside it, graduate the winner.

## The public header: the College Collections blue (Sam, 2026-12-27)

Every public page carries the header of College Collections: the CO blue, the light
from the corner and the seal. Sam confirmed it in session
(`r-college-collections-header-is-the-public-standard-sam-2026-12-27`), then asked
for it on the public funding page: *"the same blue header with the downlight and
seal"* (`r-funding-page-takes-the-blue-header-sam-2026-12-27`, #5595).

- **One source.** The drawing lives in `commons_canonical_lists.js` (`RAYS`, `LIGHT`,
  `SEAL`). `scripts/build_public_band.js` writes `library/public_band.css` from it,
  and `tests/public_band.test.js` fails when the two differ. A page links that file
  and puts the class `cpl-band` on its header. Never copy the gradient.
- **Where a page has a hero, the public CPL stories stand on the blue,** drawn by
  `library/story_hero.js` as the story manager draws them.
- **The words are white, and each is measured against the pixels behind it,** because
  the light changes the ground from place to place. On the funding page the lowest are
  4.81 to 1 for the name in the masthead's corner, 5.52 to 1 for the title and 6.79 to 1
  for its note (2026-12-31). A small word in the brightest corner stands on a 38 percent
  shade. The keyboard's ring is white here.
- **A header whose words cross the light takes `cpl-band-words` too,** which adds
  that shade behind them. A Library piece gets both from `library/piece_header.js`,
  so a new piece carries the header without a line of its own.
- **The masthead above it is the same blue, with no logo (Sam, 2026-12-31).** On a
  picture of the Credential Catalog: *"I prefer the blue masthead background we are
  using for cobi front page rather than the white masthead with the CPL Initiative
  logo...just looks simpler and less distracting."* A Library piece needs no line for it:
  `library/piece_header.js` turns the logo's link into the words, and joins the piece's
  own header to the masthead where it touches it edge to edge. Another page takes it in
  four lines, as the Catalog and the Library do: the link to `public_band.css` in its
  head, `cpl-band-mast` beside `cplh` on the header, `<a class="cplh-name">` with
  *Credit for Prior Learning Initiative* where the logo link stood, and `cpl-band-below`
  on the band. The band must be the first thing after the header, since it draws the
  ground behind both; a page that leaves room there, or puts a control there, has a plain
  blue masthead over that room. The words take one line, and two where the page is
  under 700px wide; with the team's *Back to Team Library* they take two under 900px and
  three under 560px. A page's skip link needs a `z-index` over 50, or the masthead's
  words show through it. On paper the page's own header rules hold.
- **Its list is *Resource Links* on every page, with *What is CPL?* first (Sam,
  2026-12-31).** `resource_links.js` keeps the one list and opens the window. A Library
  piece takes the name and the list from `library/piece_header.js`; another page says
  *Resource Links* in its header and loads the file with one script line.
- **On paper the header keeps its light ground,** where white words would vanish.
- **A page with tools of its own gives them a second line** (the Fact Sheet, 2026-12-31:
  its date, map link, *Collapse all* and *Print or save*). Its stylesheet says how tall
  the masthead then stands, in `--band-mast` on the header and the band alike, and
  nothing about its look. The Fact Sheet's saved PDF keeps the CPL Initiative logo.
- **The funding page holds its Simple view switch between the words** (2026-12-31), and
  on a line of its own where the page is 66rem wide or less. It is the one control there
  that is not a word: a white pill with blue words while it is on, a white outline while
  it is off, drawn and measured for by `funding-model/simple_view.js`. The page's list
  keeps its own links, since the CPL Library is off it, so its word asks
  `resource_links.js` for *What is CPL?* and *Common terms* alone. Its saved PDF keeps
  the logo too.
- **Live since December 27** on the funding page (#5595), 25 more public pages
  (#5609), Sierra's page while she arrives (#5623) and CPL Pathways' new front page
  (#5628). A page that comes next goes with a picture to Sam first. The list:
  [`cpl_pathways_lessons`](../cpl_pathways_lessons.md), *Moved from the My College lane*.

## Controls: blue words (Sam, 2026-12-27)

Sam, on the pictures of the funding page's header and the CPL Pathways mock: *"I
think we can take off the underlines on the links and just rely on the blue to
indicate clickable. will make things look cleaner"*
(`r-links-carry-no-underline-sam-2026-12-27`). It revises his rule of 2026-10-09,
when he took the boxes off and kept the underline: *"Yes, make it a First Light
rule."* It also makes his trial of 2026-12-24 on `#commons/lists` (#5387) the rule
for every view.

**The rule: a control is a blue word, with no border, no fill and no underline at
rest.** The underline returns on hover and on keyboard focus. Inside a sentence, or
on the blue header, the word is also weight 600. One action is the exception: the
next step on a screen is a filled button (Sam, 2026-12-13). In dark mode the word is
white (Sam, 2027-01-01: *"the blue font doesn't look good to me, better to have it
white..."*), through the role `--link-text`; its ring, its edge and a check box keep
the blue.

| Requirement | Why it keeps AA |
|---|---|
| Weight 600 inside a sentence or on the blue header | The cue that is not color (1.4.1). Cobalt beside the body text measures 1.35 to 1, where color alone would need 3 to 1, and on the blue header every word is white. A control that stands apart is told by its place. |
| The underline on `:hover` and `:focus-visible` | The pointer and the keyboard each see that the word acts. |
| `var(--link-text)` | The cobalt in light and white in dark, so it clears 4.5:1 on the page ground and on a card in both. A page with a link role of its own (`--link`) turns that role white in dark, and a script that such a page runs too writes `var(--link-text, var(--cobalt))`. |
| `min-height: 24px`, words at least 18px apart | WCAG 2.2 target size, 2.5.8 (AA). The old boxed buttons met the 44px AAA size; AA does not require it. |
| A visible `:focus-visible` ring | Keyboard focus, 2.4.7. The underline joins the ring and never replaces it. Never `outline:none` inline. |
| `<button>` where it acts, `<a>` where it goes | A screen reader names the role from the element, so the look can change without the meaning changing. |

**Not covered:** a form field keeps its outline (a field needs a boundary to be
found); a chip is a category, not a control (the glass-quiet chip spec stands); a
toggle in a set marks its selected state with weight and `aria-pressed`, never
color alone.

**The CSS,** the shape a view takes as it converts:

```css
.word { border:0; background:none; color:var(--link-text); padding:2px 0;
  min-height:24px; text-decoration:none; }
p .word, .cpl-band .word { font-weight:600; }
.word:hover, .word:focus-visible { text-decoration:underline;
  text-decoration-thickness:1px; text-underline-offset:3px; }
```

**Rollout.** `#commons/lists` has carried it since the trial, and the public pages
since December 27 (#5619; the funding page and its memo, #5624), held by
`tests/public_links_rest_plain.test.js`. Each COBI tab converts at its next pass
(`/a11y-pass` step 7), measured, rather than by a blind sweep: many tests pin the
underline of the view they guard, and each changes with its view. The boxed buttons of 2026-10-09 went the same way: the funding explainer
(#1940) and the Fact Sheet with its Sierra launcher first (S353), in
`prototype/first_light_theme_v1.html` v1.7.

**The CPL chip is a ruled exception (Sam, 2026-11-27).** The CPL control on CPL
Pathways (`cplControl` in `cpl_pathways.js`) is the word CPL and the MAP pointer
on one white tile, with no underline: *"now give the cpl chip white background
and get rid of the underline"*. The tile is `var(--surface-opaque)` with a 1px
`var(--border)` ring (the `--seal-blue-text` ring on hover), radius 5px, padding
3px 6px 3px 7px, so it goes dark in dark mode. The button itself keeps no
border, no fill and no underline, a 24px minimum target and the focus ring. The
pointer sits on the baseline of CPL and rises a little above it (*"align
vertically on the bottom of the cpl text--it should extend a bit above"*), close
to the L with a hair of space (*"bring the pointer as close as possible the the
L"*, *"now just a teeny bit of space between the L and pointer"*), and leans 30
degrees clockwise (*"tilt it another 5 degrees to the right"*), turned in its
path data with no CSS rotate. The word CPL is the cue that it acts, so the
underline is not needed for 1.4.1; CPL on the tile is `#002F6D` on `#FFFFFF`
(12.9:1) in light and `#7DA1D4` on `#1E1E1C` (6.3:1) in dark; the pointer is `#9E2A2B` (7.45:1) and `#E07A7B` (5.76:1). Settled in the PPM
sketch (`CPLBrain/04-projects/cpl-initiative/connections/20261127_ppm_cpl_pathways_sketch.html`)
and carried to the live surfaces at his word: *"looks great! yes carry that ver
of the chip over to the other surfaces"*.

**The pointer turns toward what the chip opened (Sam, 2026-11-27).** *"it would
be totally ridiculous to have the pointer fly out when clicked and point to the
bottom bar or sidebar it opens, right?"*, then *"try it!"*, and on seeing it,
*"that's cool!"*. While the chip's `aria-expanded` is true the pointer turns
down (150 degrees) toward a bottom bar or list below, or right (60 degrees)
toward a sidebar when the chip carries `data-opens="side"`, and swings back on
close. The motion never leaves the chip: the pointer turns in place over 200ms,
and under `prefers-reduced-motion: reduce` it snaps. The open chip keeps its
regular weight; state is carried by `aria-expanded` and the turn, never bold.

## Microcopy: minimal labels (Sam, 2026-12-29)

Sam: *"Stop overexplaining in COBI's UI. Most things should be understood from a
simple, minimal label."* (`r-microcopy-minimal-labels-sam-2026-12-29`). It covers
every button, chip, header, caption, tooltip, empty state and status line on a page
we ship. It does not cover receipts or pull request bodies.

| Slot | The rule | Yes | No |
|---|---|---|---|
| Button | The action and its object, 1 to 3 words, never a sentence | *Adopt* · *Request* · *See all programs* | *Click here to see all of the programs* |
| Label, column header | A noun | *Units* | *Units this program requires* |
| Caption, tooltip, status line | Only a fact that changes what someone does next | *Chaffey College, 27 units* | *Each row is one whole pathway* |
| Empty state | What is empty, and the next step | *No programs yet. See all programs* | *There is nothing to show here right now* |
| Error | What failed, and the way back | *Not saved. Try again* | *Something went wrong* |

**Cut** text that narrates the controls (*Click below to…*), repeats the title,
reassures, or explains how a number was counted. A method note goes behind a hover or
into the sidebar, never on the face of the page.

**Keep** three kinds of fact: scope (which college, how many), what cannot be undone,
and what to do when something fails or is empty.

**If a slot adds nothing, drop it. If the copy is already good, leave it.**

**Before shipping,** reread each screen and ask: what could someone still
misunderstand? Add back only that.

The method is the `better-microcopy` skill (`.claude/skills/better-microcopy/`, Riley
Hennigh, 0BSD), used on every change to a page: read the screen and the code behind
the control, write the controls first, cover the body, and restore only what the
reader would get wrong. When a button gets shorter, its spoken name keeps the object:
the words on the button first, then what it acts on.

## Glyphs: decorative ones are out; state ones stay

**Sam, 2026-08-14:** *"Also want a design rule to not add glyphs to them (as some
have now and should be removed). I'm not a fan of cheesy glyphs. If we use them
they should be muted, simple, a bit ghosted based on CO blue and white."*

**The rule: separate DECORATIVE from FUNCTIONAL before removing anything.**

- **Decorative** — a glyph that merely labels a thing whose name already says
  what it is. `📋 Contracts`, `🎓 CPL Pathways`, `⚖️ Governance`. These go.
  Applied 2026-08-14: **10 of 36 side-menu items** carried one; all ten were
  decorative and all ten were stripped, from both HTMLs (Rule 4).
- **Functional** — a glyph that renders *state*, where removing it would remove
  information. The masthead lock is the worked example: `🔒` vs `🔓` says whether
  you are signed in. That is not decoration, and it stays. It also happens to
  live in JS (`team_phrase.js`, `raci.js`, `budget_editor.js`), not in the nav
  markup, which is why a nav-scoped strip cannot touch it.

**If a glyph survives that test, it goes in as a `var(--token)` — muted, simple,
slightly ghosted CO blue on white — never as an inline emoji.** Per the standing
rule that new CSS uses `var(--token)`, never a raw hex.

⚠️ **A nav label may be pinned by a test.** Six suites asserted the label
*including* its glyph (`/data-tab="governance"[^>]*>⚖️ Governance</`), so a strip
that ignores them turns a deliberate design change into six red checks. Grep the
label, not just the markup, before editing nav text.

⚠️ **In-page headings are a separate surface from the side menu.** `team_phrases.js`
renders `<h2>🔑 Team Phrases</h2>` inside its own tab; that was left alone here
because the ask was specifically about side-menu items. Decide it deliberately
rather than letting a regex reach it.


## When this applies (and when it doesn't)

- **Applies** to all new/edited dashboard CSS. Adding a token is cheap; do it
  rather than hardcoding.
- **Doesn't replace** the brand palette — `--navy-primary`/`--gold-accent` stay
  the identity; the new tokens are the neutral scaffold around them.
- The **bulk migration** of the 568 existing literals → tokens is a separate,
  parity-verified pass (staged), NOT something to do piecemeal mid-feature.

## See also

- `[[docs/kb-notes/methodology-self-contained-injected-component-styling]]` — inject CSS from JS
- `[[docs/kb-notes/methodology-versioned-prototype-gallery]]` — prototype/graduate
- CLAUDE.md "Engineering & UI practices" — the rule lives there too

---

*Authoring check: durable (the palette + components persist), reusable (every
future tab + Claude edit), distilled (one concept: the design system),
self-contained.*
