---
title: "SkyView — the engineering invariants"
created: 2026-09-09
updated: 2026-12-28
tags: [reference, skyview]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference
related:
  - "[[skyview-ccr-interface]]"
---

# SkyView — the engineering invariants

> **Read this BEFORE touching `prototype/ccr_universe.js`,
> `prototype/ccr_atlas_v1.html` or the SkyView builders.** Every rule below is
> here because a session got it wrong once; several are silent failures that
> look like correct output. The lane's STATE — what is shipped, what waits on
> Sam, what is next — is
> [`lanes/skyview-ccr-interface`](lanes/skyview-ccr-interface.md); the dated
> story behind each rule is [`ccr_atlas_lessons`](../ccr_atlas_lessons.md).
>
> ⭐ **Split out of the lane file on 2026-09-09**, which was 2.75× its 12,000 B
> budget and had carried the warning for three checkpoints. The invariants are
> not lane state — they answer a question you arrive with, which is the PULL
> side of `CLAUDE.md`'s assignment rule. **Do not move them back**, and do not
> re-inflate a rule with its evidence: the evidence goes to the lessons doc and
> a pointer comes back.

## Invariants — do not violate these

### The payload and the model

⭐ **AN ORBIT IS A PLACEMENT SUGGESTION, NEVER A CURATION DECISION.** Hollow,
tethered, reasons named. Moves accept ONE course at a time as a
`CN:<control number> merge_into <identity>` row. **Nothing is written from the page.**

⭐ **THE TITLE CARRIES THE WEIGHT** (`kb/_build_ccr_universe.py`): title 8 × Dice
over lightly stemmed tokens; shared local subject code 1.5; TOP 0.5, units 0.15,
credit type 0.05 count only after a subject or title signal fired (Rule 7's
two-signals gate); a bare SUBJ4 match 0.3, never enough alone.
`tests/ccr_universe_orbits_test.py` pins both directions.

⭐ **A MEMBER HAS NO POSITION OF ITS OWN.** It is drawn on a SPOKE of its
parent's ring, so "leave it where I dropped it" cannot be a screen coordinate. A
parked course lives in the WORLD frame (`parkedMem`). Parking records NOTHING:
`applyMove` and `unstageMove` both clear it — "Put back" means both halves.

⚠️ **`ar` (articulation count) is ABSENT, never 0** — "none recorded" and "we did
not look" are the same thing on this feed. ⚠️ **The join must NOT resolve through
the alias chain**: those `course_id`s are already current-era.

⚠️ **`e` (CTE) IS 1 / 0 / ABSENT, AND ABSENT IS ITS OWN SWITCH.** 15% of points
carry no resolvable TOP code; folding them into "Academic" asserts something
about 7,569 courses the data does not say. ⚠️ On a `top_mixed` identity `e` is a
SUMMARY, not a fact (39%; those carry `em:1`).

⚠️ **LEVEL ORDERS WITHIN A RING, NEVER ACROSS THEM.** Which ring a course sits on
is decided by MATCH SCORE, and that is real signal. Only 12% carry a level word,
so `by_level` is a STABLE sort on the level rank alone.

⚠️ **THE LIVE SET IS THE CATALOG, NOT THE BROWSER PAYLOAD** (with Rule 7's alias
chain). `unified_courses_data.js` ships 16,480 of 76,008 rows, so "not in the
payload" read as "dead" over-reported it fourfold. `ALIAS_MAPS` is a list of
paths — call `load_maps()` first, or `resolve_id()` resolves nothing and does not
error; the tell is direct and chain agreeing EXACTLY.

### Building and serving

⚠️ **The page must be SERVED, not opened** — `file://` blocks the payload fetch.
The layout is hand-built (`kb/_build_ccr_universe.py`, ~20 s) and committed; the
harness needs the gitignored shards (`--shards-only`). Descriptions live in the
public Supabase bucket `ccr-desc`, 179 shards / 50 MB (December 28); the daily build
publishes them again when the courses change.

⚠️ **The daily run rebuilds the decision payload AND `skyview.html` with it** —
the payload AND `ccr_universe.js` are INLINE in the served page, so regenerating
the JSON alone never reaches it, and neither does a JS change. Rebuild with
`prototype/build_ccr_atlas.py`; never hand-patch `skyview.html`.
⚠️ **THIS RULE WAS ALREADY HERE ON 2026-09-18 AND A SESSION HAND-PATCHED THE PAGE
ANYWAY** — reading the lane file's pointer to this document is not the same as
opening it. The read-only band shipped in #1618 as an artifact edit, survived a
browser check, a jsdom suite, review, merge and deploy, and #1617's rebuild
stripped it out of main twenty minutes later. **Knowing the rule is not the
defense; the check is.** `tests/skyview_built_from_source_test.py` compares the
served page to its sources and names the source file and line of the first
divergence, in `js-tests.yml` and in `scripts/check_generated.sh` — which had
listed every other generated file and not this one.
`prototype/ccr_cpl.json` and `prototype/ccr_sky.json` rebuild every run; their
tests fail CI on a stale file.

⚠️ **`npm test` proves nothing about layout** — jsdom returns zeroes for every
rectangle. Run `npm run a11y skyview` (11 routes) or drive a real browser.
⭐ **`npm run sweep` DRIVES THE SERVED PAGE THROUGH EVERY ACTION** (S252,
`prototype/check_skyview_sweep.js`, ~200 checks): the Sky opening, the row, the
More menu, Show, ticking then Enter and the chips, the Ask with a MOCKED assistant
and with the network refused, hover and click, the carry and the drop, the outline
sheet's staged edits, the grip, the window steps, every route, a phone's pinch. It
needs the shards (`--shards-only`) and a Chromium; a FAIL is a defect or a harness
assumption gone stale — read the bracketed detail before deciding which.
⚠️ **`prototype/check_ccr_atlas.js` is OLDER THAN THE PAGE.** It drives the built
page as the flat map and clicks a suggestion row expecting a fly; since the
2026-09-06 ruling a row only ticks and Enter applies, so eleven of its checks read
red on a page that is right (the row's chips, the Sky's readout, `#prov`, the
hidden Controls word, the staged words). Read its FAILs as stale until it is re-cut
or retired in favor of the sweep.
The dependency map records LINE NUMBERS, so any edit to a mapped file moves it.
A PR leaves it as `main` has it: one job on `main` rebuilds it after each merge
(Sam, 2026-11-18), and CI reports a map behind the PR as a notice.

### The window, the row and the canvas

⚠️ **Full screen paints ONE element.** A control outside `#u-full` does not exist
there; the page's single search form is **borrowed** into the map's row and sent
home by `setCrumbs`. And **state painted at render time goes stale on every path
that changes it without rendering** (`setSolo`, `paintFace`, `paintLit`,
`paintProj`, `paintCtls`).

⭐ **THE CANVAS HEIGHT IS JS-OWNED, AND CSS CANNOT TAKE IT** (S247). `fitCanvas()`
writes `#u-wrap`'s height inline, so a stylesheet rule for it is overridden and
only looks as though it works. ⚠️ **Its branch ORDER is load-bearing**: the solo
test must precede `window.innerWidth<700`, or the map is pinned at 0.62 × the
viewport on every phone by arithmetic no header change can free. 0.62 remains
correct for the comprehensive view, which scrolls.

⭐ **THE CANVAS HEIGHT IS DERIVED FROM THE ROW'S, SO IT GOES STALE WHEN THE ROW
CHANGES HEIGHT** (S247). A `ResizeObserver` on `#u-top` / `#u-foot` /
`#u-face-line` is the fix; a resize listener cannot be, because the window never
resizes on a phone. It also covers the row wrapping at a breakpoint and a font
landing late.

⭐ **BELOW 1100px THE ROW FOLDS BEHIND THE WORD *Controls*, AND THE FOLD IS CSS
ONLY** (Sam, 2026-09-09: *"It now takes up half the screen"*). `#u-bar` keeps its
place in the DOM — lifting it elsewhere was tried and is wrong (two `#u-bar`
under one id, and it vanishes in full screen), so every id, handler and `paint*`
function is untouched. ⚠️ **`NARROW_MAX` must equal the stylesheet's breakpoint**
(`tests/ccr_skyview_mobile_row.test.js` pins them): the CSS decides whether the
word shows and the constant decides whether the legend starts shut, so a drift is
a legend folded with no way to unfold it. ⚠️ A rail down the left edge was
considered and refused — 48px of a 390px canvas cannot hold words, so it settles
the plain-words rule by geometry.

⚠️ **THE CLOSED SIDEBAR IS ZERO-WIDTH, NOT `display:none`** — it collapses below
`INSP_COLLAPSE` and leaves its grip on the stage's edge, or there is nothing to
drag back out. ⚠️ **That grip must sit ENTIRELY INSIDE**: closed, a 5px straddle
failed `npm run a11y skyview` on all 11 routes at every width. ⚠️ Below 700px the
stage is a COLUMN, where a zero-*width* rule still measures 1px tall — enough for
a phone to rubber-band a map that should hold still.

⚠️ **THE DOCKED PANEL NARROWS THE CANVAS.** A screen position computed from the
canvas rect BEFORE an identity opens is stale after it. Measure after.

⚠️ **A REFUSAL THAT PRINTS OUT OF SIGHT IS A DEAD CONTROL.** `#u-hint` sits at the
foot of the window; `#u-writes` is inside `#u-below`, which `body.u-solo` — the
default — never paints. Anything that can say *no* says it where the hand is.

### Pointer, touch and the turn

⭐ **TWO FINGERS NEED A REGISTRY, AND WITHOUT ONE THEY FIGHT** (S247). The canvas
carries `touch-action:none`, so the browser's own pinch is off; `pointerdown` set
`drag` unconditionally, so a second finger replaced the first one's grab and both
fed the same pan — a 5× spread changed the zoom by nothing. `pts` keyed by
`pointerId` is what makes "how many fingers" answerable; `zoomAt()` already
serves both projections. ⚠️ **`pointercancel` must clear the registry** — the OS
takes a pointer away on a system gesture or palm rejection and never sends
`pointerup`, so the phantom would make the next single drag count two.
⚠️ A carried course outranks a pinch (the rule below).

⭐ **THE TURN STOPS AT THE FIRST TOUCH, AND THERE IS NONE UNDER REDUCED MOTION.**
`startTurn()` returns under `prefers-reduced-motion`; a pointer, a key, a search
or a carry stops it; *Rotate* restarts it. **A carried course never sees a moving
target.**

⭐ **THE CARRY ENDS WHERE THE MOVE IS STAGED, BY WHATEVER ROUTE.** The canvas
paths cleared `drag`; the PANEL paths went straight to `applyMove` and left the
reader invisibly carrying, and the pick-up handlers refuse a second carry — so
every *Drag…* became a silent no-op for the session. Released in `applyMove`
**after** the gates, so a refused move keeps the carry.

⭐ **A DROP LANDS ON A CIRCLE; ONLY A READ LANDS ON A STAR.** An open identity's
member ring spreads over its neighbors and `pick()` gives those stars absolute
priority — right for reading, wrong for aiming. `pick(px,py,forDrop)` resolves
circles only while carrying. ⚠️ Neither rule may be widened onto the other.

⭐ **A DRAG REPOSITIONS UNTIL A CURATOR CHOOSES MOVE** (Sam, 2026-12-23: *"often when I
mean to reposition I end up grabbing a course and dragging it somewhere unintended and
there's no easy way to let go or undo"*). SkyView opens on Pan. **Esc lets go from
anywhere on the page** (one capture-phase document listener, because the panel's
Drag… button leaves the focus in the panel), and `pointercancel` lets go too. **Undo**
(the bar, the word in the hint, Ctrl+Z) restores the exact earlier state, a course's
earlier resting place and staged target included. It covers this page only: Save and
Put back drop the steps they settle, and a saved merge is taken back in COBI.
⚠️ **A dot's place is `nodeXY()`, never `w2s(nd.x…)`**: a stand-alone left on open ground
is drawn and picked up where it was left, and a reader that skips it sends the dot home.
The closest zoom is 28,000%, 1° across, 0.04 R (*"it doesn't zoom in quite enough"*).
Pinned by `tests/ccr_skyview_let_go_undo.test.js`.

⚠️ **A MOUSE CLICK ON *Drag…* IS `pointerdown` THEN `click`, AND THE CLICK BRANCH
MUST NOT BE DEAD** (S252). `pointerdown` picks the course up and `preventDefault`
keeps focus where it was; a click handler that acts only when nothing is carried
never repaints the panel or focuses the canvas, so *Esc puts it back* was a promise
only the keyboard kept — and the reader's next click on the map, made to get focus
back, PARKED the course. The click completes the pick-up it started:
`tests/ccr_skyview_carry_release.test.js` (17).

⚠️ **THE TURN'S `dt` CLAMP MUST SIT ABOVE THE REAL FRAME TIME** (`TURN_DT_MAX`).
It guards a backgrounded tab and is not a frame-rate limiter; below the real
frame time it pins every frame into a fixed angular step at an irregular cadence,
which is the lurch. ⚠️ Fixing it made the picture WORSE — **frame rate is what
buys smoothness**. The pace stays as ruled.

### The sphere

⭐ **THE SPHERE IS THE MAP THROUGH A PROJECTION, NOT A SECOND RENDERER.** One
canvas, one `draw()`, one `pick()`: `prepSphere()` projects each island's center
and its Jacobian once a frame; `w2s(x,y,isl)` is one multiply-add from it and
`pick()` reads the same cache. ⚠️ **The globe is the sky mirrored** — the
window's right is the globe's left. ⚠️ **A flat-map suite declares
`window.CPL_SKYVIEW_OPENS="map"` in `beforeParse`**, or it is testing the sphere.
[note](../../kb-notes/methodology-the-sphere-is-the-map-through-a-projection.md)

⭐ **AN ISLAND BEHIND THE READER IS NOT A SMALL ISLAND, IT IS A HUGE ONE.** The
sky is stereographic — the scale at `ang` off the view direction is `sec²(ang/2)`,
131× at 170° — and a bounding-box cull built from `isl.r * k` PASSES on that
inflated radius, so the island sprays its courses over everything. The test is
ANGULAR: an island whose nearest edge lies beyond the screen's far corner is not
in view. ⚠️ It was in the prior session's own numbers and read as a normal cull.

⭐ **AN ISLAND ON SCREEN IS NOT AN ISLAND WHOSE POINTS ARE ON SCREEN.** Within a
passing island, a discipline wider than the window spills 20.6% of its dots past
every edge. ⚠️ **The test belongs INSIDE the fast branch and nowhere earlier** —
only there is the node a plain dot whose radius is its whole extent; a point on
the slow path can legitimately light the window from off screen.

⭐ **EVERY ZOOM BAND NEEDS HYSTERESIS — A BARE THRESHOLD BLINKS.** On the sphere
`k` is PER ISLAND and drifts as the sky turns, so islands sitting within ±3% of
`NODE_ZOOM` flip repeatedly, each switching a discipline's whole dot field.
`nodesShown()` remembers its side (`NODE_ZOOM_KEEP`); ⚠️ **`pick()` reads that
memory via `nodesOnScreen()` and never re-tests**, or eye and hand disagree.

⚠️ **THE OPENING WIDTH IS WRITTEN IN TWO PLACES** — `sph`'s initializer and
`resetView()` — and **`resetView` is the one that runs.** Both read `OPEN_HALF`,
94° half = **188° across** (Sam, 2026-09-08). The constraint is `NODE_ZOOM`: as
the window widens the per-island scale falls, and past ~226° islands start losing
their stars (150°: 70/70 · **188°: 99/99** · 240°: 128/**124**). An island's
scale drifts as the sky turns, so the margin is the point.

⭐ **THE SCALE IS PROPORTIONAL TO THE CANVAS'S WIDTH, SO A PHONE OPENS BY SCALE,
NOT BY ANGLE (S301, Sam's "narrow" of 2026-09-22).** 188° across on a 390px
canvas drew every island at about a quarter of the desktop's scale: 117 islands in
view, 100 of them with no stars, and the 17 that drew stars sat at the window's
edge, where the projection enlarges. On a phone (`phoneView()`, the viewport under
700px, fitCanvas's own test) `resetView()` takes `openingHalf()`, the width whose
center scale equals 188° at `OPEN_REF_W` (1440px): **65° across at 390px** (31 of
31 islands with stars, held through a turn), 60° at 360, 71° at 430. ⚠️ **The test
reads the VIEWPORT, never the canvas:** the canvas has not settled when
`resetView()` first runs, and a 768px tablet measured 489px there, which opened it
at 80°. On a phone an island name is drawn whole or not at all (`placeLabels`):
nudged inside when its island's center is on the canvas, dropped when it is not. `__ccrUniverseState().skyWindow` reports in view,
stars, names and names clipped; `__ccrSkyAcross(deg)` sets a width for a harness.
Guards: `tests/ccr_skyview_sky.test.js` (9) and the sweep's phone section.

⭐ **A TINT THAT FILLS THE WINDOW IS NOT A TINT, IT IS THE SKY.** The selected
island's fill reads against the ground AT ITS EDGE; past the zoom where that edge
leaves the window it simply *is* the sky. Falls back to `pal.island` when the
farthest window corner is inside the disc.

⭐ **NIGHT ON THE SPHERE, LIGHT ON THE MAP, ONE MEMORY; DAY KEEPS THE RIM.**
`darkChoice` (`skyview:theme`) is the one stored choice; with none stored,
`dark = sphereOn()`. By day every dot is rimmed seal blue — silver on the day
ground is 1.24:1.

⭐ **THE SPHERE PLACEMENT IS A DAILY ARTIFACT**: `kb/_build_ccr_sky.py` →
`prototype/ccr_sky.json`. Fingerprinted; `--check` runs in half a second;
`prototype/globe/globe_layout.py` IMPORTS the relaxation. ⚠️ Its "kind" is TOP's
one sanctioned use as a display arrangement, never a classification.

⚠️ **THE MAP BUTTON HAS LEFT THE ROW; THE MAP HAS NOT LEFT THE CODE** (Sam,
2026-09-08, reversing his own ruling of the day before). `proj==="map"` is still
the flat renderer the sphere is a projection OF, `#map` still routes, and seven
suites declare `CPL_SKYVIEW_OPENS="map"`. Putting the word back is one line.

### Labels and the frame budget

⭐ **A MEMO KEYED ON A VALUE THAT DRIFTS IS NOT A MEMO.** `textW` cached on
`ctx.font` + string, and a label is sized off its DRAWN radius — a new float
every frame, so it never hit once, and each miss handed Chromium a font to build
(`measureText` 11.2% of the profile). ⚠️ **And the fix moved the bill rather than
removing it**: with the measure no longer asking, `strokeText` inherited the same
work. Only stopping the drift helped — `labelSize()` rounds to whole pixels
**with a 0.6px dead band**, because a bare round is itself a threshold on a
drifting value. [note](../../kb-notes/methodology-fixing-a-cost-can-move-it-rather-than-remove-it.md)

⚠️ **THE FRAME BUDGET IS PER-POINT JS, NOT THE CANVAS.** Drawing is nearly free
(27,000 rects in 5.9 ms), so an offscreen layer or a WebGL pass buys almost
nothing. **What has worked, three times running, is doing less per point.**
⚠️ Numbers are headless with no GPU: the ORDER holds, the absolutes do not, and
nobody has a number from Sam's machine.

### Search, the ask, and the lists

⭐ **TICKING COLLECTS; ENTER APPLIES.** A tick writes to a pending set and
repaints ONE row; Enter commits and closes; Escape abandons; a choosing session
spans every term typed. ⚠️ Enter closing the list is safe **only because ticking
no longer commits**.

⭐ **INTENT IS RECORDED, NEVER DERIVED BY SUBTRACTION.** `pendItem` holds the
ticks, `pendOff` the explicit unticks, and one `pendingEdit()` feeds the footer
**and** the commit.
[note](../../kb-notes/methodology-a-snapshot-cannot-be-the-authority-on-intent.md)

⭐ **A QUESTION IN THE SEARCH BOX RETURNS A SELECTION, NOT A PARAGRAPH** (S247,
Sam: *"use the search box for questions, like Sierra handles"*). cpl-chat
retrieves from the knowledge base, which does not contain SkyView's payload — so
prose about it would be composed from a corpus that cannot hold the answer. The
model translates into the map's token grammar and the map answers by moving.
⚠️ **Nothing the model names is trusted as a key**: every discipline and course
id resolves against the live payload, and what does not resolve is REPORTED, not
dropped — a dropped name and an empty island look identical and mean opposite
things. An ambiguous near-match resolves to NOTHING rather than the first hit.
⚠️ A question that resolves to nothing leaves the map exactly as it was.

⭐ **A TERM BESIDE A DISCIPLINE IS THE TERM WITHIN IT — on the ask path only**
(S252, from Sam's screenshot: *"show me all introductory welding courses"* came
back as {Welding} + {introductory}; the chips are a UNION, so every introductory
title in every discipline was ringed and the map flew to the densest one — Welding
was not in view). `askResolve()` stamps `within` on the term, `tokenHits()` searches
inside those islands only, and `focusScoped()` lands on the hits. ⚠️ **The model's
word is not the catalog's**: *introductory* names 2 Welding titles, *Introduction
to …* 44 — a scoped word with under three hits is retried as its first five letters
and the answer beside the box says so. A typed search stays literal; dropping the
discipline chip drops the scope. `tests/ccr_skyview_ask.test.js` (17)-(18).

⚠️ **A NEW cpl-chat SURFACE MUST BE DECLARED IN FIVE PLACES**, and three suites
enforce it: `KNOWN_SURFACES`, `DRAFTING_SURFACES` + its cap table, the
`sierra_guidance` CHECK constraint, the curator's picker in `sierra_training.js`,
and the vetted-owner map in `tests/sierra_memory_isolation.test.js`. ⚠️ An
undeclared surface does not error — it normalizes to null and silently takes the
1,000-character chat cap, truncating the contract. ⚠️ `skyview-ask`'s envelope is
6,178 chars, over `QUERY_CAP_DRAFTING`, hence its own cap.
⚠️ **`retrieval_query` carries the QUESTION, never the envelope** — embedding the
contract searches the knowledge base for the contract.

⭐ **A REFUSAL OR AN OFFER MUST BE VISIBLE WHERE IT APPLIES** (S247). A question
matches no course title, so the suggestion list hid itself and took the "Enter
asks" footer with it — the affordance was invisible exactly when it became
available. It renders with no options instead. ⚠️ And the footer's condition must
be the SAME test the commit makes, or the label promises what the key will not do.

### The outline, the skills and the CPL universe

⭐ **THE OUTLINE IS A SHEET OVER THE MAP, NOT A VIEW INSTEAD OF IT** (Sam: *"we
never have to exit skyview"*). `__ccrOutline` opens `#u-outline-sheet` and
**leaves the hash alone**. ⚠️ Mounts inside `#u-full`. Every other exit parks the
camera, so **Back** returns to the framing, not the opening view.

⭐ **A STAGED MOVE IS MARKED ON THE MODEL, AND EVERY VIEW ASKS IT.**
`stagedHere` / `stagedAwayFrom` / `stagedWords` are the only way a view learns
about one; the words are written once. ⚠️ A view that reads `movedTo` to decide
what to SAY is the drift this prevents.
[note](../../kb-notes/methodology-a-staged-state-lives-on-the-model-and-every-view-asks-it.md)

⭐ **ONE SKILL, ONE ROW — FOLD THE KEY, KEEP THE COLLEGES' WORDS.** Fold at the
COUNTING step, never by collapsing finished rows; display the spelling the most
colleges published. **The fold stands as shipped** (Sam, 2026-09-07).
⚠️ **A REVIEWER'S REMOVAL IS RECORDED, NEVER DERIVED** — the imputation re-runs
whenever a description lands, so storing *what is left* would delete every skill
that arrived since. `skillDrop` names the struck keys.

⭐ **THE ARTICULATIONS TOGGLE IS A LIGHT, NOT A FILTER, AND SHOWS PRESENCE ONLY**
(Sam's ruling 2, 2026-09-07). It lights what has a number and leaves the rest
drawn as it is (1,490 of 49,896 carry `ar`). The Show menu keeps the *filter*.
⚠️ "Where they differ college to college" is NOT a map layer — four cases, two of
them data defects, in `kb/ccr_articulation_disagreements.json`.

⭐ **CPL IS A UNIVERSE, NOT A LENS (Sam, 2026-09-10; shipped S252).** The CPL
word swaps the PAYLOAD under the same map: `prototype/ccr_cpl_universe.json`
places one point per curated credential and `…_members.json` carries the rows
(local MAP exhibits folded in; course identities articulated to it). `universe`
is the state; `face` tracks it so the hash (`#skyview/cpl`, `#globe/cpl`,
`#comprehensive/cpl`), the pressed word and the coverage line follow.
`bindUniverse` swaps `U`, `window.CPL_CCR_UNIVERSE[_MEMBERS]` and every memo of
the leaving universe, then `__ccrUniverse` re-enters and RENDERS IN FULL.
⚠️ `U===window.CPL_CCR_UNIVERSE` is true right after the swap too, so the swap
carries its own `rebound` flag — without it the guard read the swap as nothing to
do and the legend, the Show menu, the corpus and the course jump stayed the old
universe's while the canvas drew the new. ⚠️ The hash follows the WORD, not the
payload (`syncFaceHash`), and a route whose payload never comes still draws the
courses (`fallBack` re-enters with the route's other options) — a blank page with
a hint was the first cut. The Show switches and the light are remembered PER
UNIVERSE (`showMemo`, `litMemo`): CPL opens lit (Sam: *"circles around the
exhibits"*); Deselect all on one map never touches the other's. **A swap keeps
the turn as the reader left it** (`turnBefore`) — the render starts the turn
only for an OPENING. ⚠️ **The render repaints `#u-writes`** (`drawWrites()`):
it is seeded empty, and until S252 only a new move ever painted it, so every
re-render blanked the staged list. **Nothing moves
on the CPL map** (`canMove` refuses with the reason; no *Drag…*; the card says
curation lives in the Credential Reference); the workspace tables and the outline
of record bind the courses first. `tests/ccr_skyview_exhibits.test.js`.

⭐ **`ar` COUNTS ARTICULATION LINES, NOT COURSE IDENTITIES.** It is the CER's
`n_articulation_lines` — one per receiving college course under the identities
the card lists (AP English Language: one identity, three lines). Say
*articulations*; the card's header says both numbers.
`tests/ccr_cpl_universe_members_test.py` pins ring = card.

⭐ **THE COVERAGE LINE TAKES BOTH NUMBERS FROM ONE UNIVERSE** — now the CPL
universe's own counts (credentials · local exhibits · disciplines · articulated ·
statewide), never a figure from `ccr_cpl.json` or the credit funnel.
[note](../../kb-notes/methodology-a-coverage-line-takes-both-numbers-from-one-universe.md)
`ccr_cpl.json` (course → credentials) still serves the COURSES map: the
Articulations light's card line, the course card's CPL block, and the outline's
CPL layer. ⚠️ Its 55 crosswalk exhibits absent from today's feed stay flagged
`s:1`, never dropped.

⚠️ **`ensureCorpus()`, NOT `__ccrUniverse` ALONE.** An outline reached by its own
`#outline/<id>` link had ZERO college courses — a false statement about the data.

⚠️ **A CLOSED `<details>` STILL MEASURES.** Chromium hides its content with
content-visibility, not `display:none`, so the rect is real while `focus()` is a
no-op; the a11y script opens them. ⚠️ **A DISABLED control is the same shape** —
`focus()` is a no-op there too, so it read as "no ring" on every view that
disables one (fixed in `scripts/a11y.js`, S247).

⭐ **v4 IS THE GOVERNING REVIEW, AND ALL EIGHT ITEMS HAVE SHIPPED** —
[`skyview_video4_findings.md`](../../skyview_video4_findings.md).
⚠️ `skyview_video2_findings.md` is a **different, earlier** recording; the two
lists must not be merged. **Do not build** hover-on-the-title — he decided
against it on camera. **Praised, do not break:** Fit all; the panel moving to the
selection.

**Durable facts:** grinding the whole merge queue perfectly lands at 35,937,
14.4× short of 2,500, so **packaging** is the only mechanism with the right shape
(ESL proved it at 85:1); ~5,700 decisions, 97.1% ≤ 12 identities; 3,001 carry NO
discipline; `CN:` names more than one course on 1,761 keys and those moves are
refused with the reason.

## The outline of record — BUILT (S235, CPL layer S238, the CPL universe S252)

*Moved here from the SkyView lane at the S251 checkpoint: these are
invariants, and invariants live in the invariants file. The lane states
current truth about the lane; this states what must not be violated.*

`#outline/<id>`, six layers, `tests/ccr_skyview_outline.test.js`.

⭐ **The description is CONSOLIDATED and NAMES NO COLLEGE** (Sam, 2026-09-10:
attribution *"could lead to division as some faculty may question the choice"*).
The unit is the SENTENCE; the selector is agreement, not typicality; what only
some add sits under *Some colleges also include* with its count. Invariants, none
optional: ⚠️ **COMPLETE-link at Dice 0.3, never single-link** (single-link chains
and reports agreement no two colleges have); ⚠️ **ordered by position in the
source, not by support**; ⚠️ **the catalog's administration is stripped FIRST**
and is the most-agreed text in the corpus — a numeric heading is stripped and its
sentence KEPT, a prose-valued key takes its sentence with it; ⚠️ **placeholder
text never enters a derived layer**. Measurements:
[`methodology-consolidate-sentences-not-documents`](../../kb-notes/methodology-consolidate-sentences-not-documents.md).

⭐ **A C-ID or CCN course shows the OFFICIAL TEXT, word for word, never the
consolidation** (Sam, 2026-12-27: *"any time there is a CID or CCN, we just go
with the official text"*). `olOfficial` reads the two files the course list's
builder reads; the rule is `kb/official_descriptions.py`'s. No official text on
file, or a file that cannot be read: the card says which, above the consolidation.

⭐ Sam's MAP-Generated sentence prints verbatim. ⭐ Two level axes, neither
derived. ⚠️ Confidence is agreement BETWEEN colleges. ⭐ A reviewer may add a
skill and take one out — staged, nothing written.


## Moved from CLAUDE.md (S760, 2026-12-01)

Verbatim, as `CLAUDE.md` carried it until S760 trimmed it under its 60,000-byte budget. `CLAUDE.md` keeps the
short rule and a link here.

### SkyView's naming as CLAUDE.md carried it

- **SkyView, not "Atlas" (Sam, 2026-08-24; tightened 2026-09-05).** The CCR curation
  prototype is **SkyView**, and **when Sam says it he means the map alone, filling the
  window** — the canvas you pan, search and drag on, one row of controls, nothing else
  painted. The map with panes below is **the comprehensive view**, one Views-menu click
  away and never the default; the discipline and subject tables and the ESL card are the
  **workspace** (*Disciplines and subjects* tab). Verify such an ask against the screen,
  not the code (`methodology-verify-an-ask-against-what-the-reader-sees`). Files keep
  `ccr_atlas_*` paths; the user-facing name is what changed.


## The curation rungs (moved from the lane, S768)

Verbatim from `lanes/skyview-ccr-interface.md`, 2026-12-03; the lane keeps the rung table and the pointer.

⛔ **`ccr_atlas_graph.js`'s `__ccrDecision` IS A SECOND CURATION SURFACE**, and
had no gate: `curationRung()` never saw it because it lives in another file,
and the suite's *"nothing outside curationRung() decides authorization"* passed
for the same reason. It asks the exported `window.__ccrRung` now, failing
CLOSED. **A single-decider guard is only as wide as the files it reads.**

⚠️ **THE BAND NAMES THE CREDENTIAL** (**Read only** · **Team phrase** · **Magic
link**) — rungs 0 and 1 used to open on the same words. Rungs 1 and 2 add
*"here and in COBI"*: one origin, one credential. The static `u-ro-line` markup
no longer ships a COBI link, which painted before the gate could reach it.

Story, measurements and two attribution failures:
[`ccr_atlas_lessons`](../ccr_atlas_lessons.md) (2026-09-19).

`curationRung()` is the ONLY place any of it is decided — the rungs moved twice
inside one conversation, and nothing else reads the storage keys. Its ranking
matches `nav_overlay.js`'s `AUDIENCE_RANK`, so rung 2 satisfying rung 1 falls out
rather than being special-cased. **Re-mint is NOT built**: Sam called it the
process *after* merge execution, and his 2026-09-05 ruling makes a re-mint view a
queue he approves, never a fire button.

Sign-in and the curation line live in the band inside `#u-full` — the only chrome
surviving both `body.u-solo` and browser full screen. ⚠️ The staged list
(`#u-writes`) is in `#u-below`, which solo HIDES, so a Save control there would be
invisible in the default view. The band's older sentence stays exactly true below
rung 2: nothing under EXECUTE sends anything anywhere, and Sam shared the page on
that sentence.

⚠️ **The rung gate is a convenience, not a boundary, and the code says so.**
Staging writes nothing, so gating it in the browser IS the mechanism; for EXECUTE
the button is a courtesy and `kb_curation`'s RLS is the real refusal. Withholding
a view or a COBI link removes the OFFER rather than the access — `pages.yml` serves
`prototype/` and COBI alike, so anyone holding an address walks in. 12 of the 29
Everyone-rung tabs render live internal data to a signed-out reader; closing that
is RLS or the [public/private split](lanes/public-private-repo-split.md).

Governance: `tab:skyview-merge-execution` → **DR-04**, the row already governing
`kb_curation` (Rule 10 a3). The dependency map now derives the same edge —
`prototype/ccr_universe.js` writes `kb_curation`, and all three phrase RPCs gain
both SkyView pages as readers.
