# CPL Pathways: Cerritos Iron and Steel, public-safe showcase copy

This is a static copy of the CPL Pathways mock "CPL Pathways: Cerritos Iron and Steel", canvas revision 52 (8 December 2026). It was made for tomorrow's showcase.

- `index.html` loads `app.js` and three font files from the same folder. Open `index.html` in a browser directly; there is no build step and no server is needed.
- `app.js` is the TSX precompiled ahead of time with esbuild 0.24. It bundles the production builds of React 18.3.1 and ReactDOM 18.3.1. Babel standalone is no longer included, so the page does not compile anything in the browser. The minified output was run through Prettier (print width 120) so no line is longer than about 1 KB.
- `source-sans-3.woff2`, `source-sans-3-italic.woff2` and `playfair-display.woff2` are the Source Sans 3 (normal and italic) and Playfair Display fonts, subset to the characters the page uses. They are separate files, not base64 inside the HTML. If a font file is missing, the page falls back to Arial and Georgia.
- `showcase-1440.png` and `showcase-390.png` are screenshots of this copy at 1440 px and 390 px, with Area 2 expanded in a full-width row, showing the Rev 50 chips.

## What was stripped, and why

| Removed | Why |
|---|---|
| The ASSIST course table: 22 ASSIST course ids, 22 campus counts, and 22 links to the ASSIST public site | These came from ASSIST. ASSIST's terms don't allow reuse yet, so the copy must not carry ASSIST data. |
| The ASSIST chips on course cards | They linked to the ASSIST public site and were backed by that table. The chip function now returns nothing. |
| The code comments that described where the ASSIST ids came from | They named the ASSIST endpoints. |
| Internal identifiers named ASSIST (for example `ASSIST_COURSES`, `assistChip`) | Renamed so the product name appears only in this README. |

The canvas itself was not changed. It still has its ASSIST chips and ids, which are demo-only.

## What was kept

- The CB05 transfer chips on the local general education course lists. These come from the Chancellor's Office course file `kb/reference/cb_course_basic_fall2025.csv` (Cerritos, fall 2025), not from ASSIST. Since Rev 50 (Sam, 8 December 2026), CB05 A courses show two small chips, "CSU" then "UC", and CB05 B courses show one "CSU" chip. C and not-in-file courses are unchanged: no transfer chip. Clicking a chip opens a popup:
  - A: "This course transfers to the California State University (CSU) and the University of California (UC). This comes from the Chancellor's Office course file (CB05 transfer status, fall 2025)."
  - B: "This course transfers to the California State University (CSU). This comes from the Chancellor's Office course file (CB05 transfer status, fall 2025)."
- The CVC chips and the CVC sidebar, including "Go to CVC" (opens search.cvc.edu in a new tab).
- The corrected CLEP rows from Rev 48 and everything else from Rev 49.
- Since Rev 51 (Sam, 8 December 2026): clicking or tapping anywhere on a certificate, degree or B.S. path card that has an "Open courses" link opens that card's course map in place, the same as the link. "Open courses" stays. "Details", the CPL chip and other controls inside the card keep their own behavior, and their clicks and key presses do not reach the card. The card is keyboard-accessible: it is role="button" with tabindex="0", Enter and Space open the course map, it has a visible focus ring, and its aria-label reads "Open courses for <card name>". The pointer changes over the card, and the card gets a light hover and press tint.
- Since Rev 52 (8 December 2026): a card click or tap, and the "Open courses" link, both mark that program as chosen for its step (as in Rev 42), so the path step shows the program and its "Up to N units" CPL count, and both open the course map. The two paths stay identical. "Details" does not choose the program.

## Known limitations

- **No CVC iframe.** The canvas kit does not allow iframes, so the CVC sidebar shows "CVC can't be shown here." with the Go to CVC link. CVC's own headers would allow framing from https.
- **One layout difference from the published canvas.** In this copy, the note "Not in the Chancellor's Office course file, so no transfer chip." sits on its own line under the chips. In the published Rev 49 it sits in the chip row, where it can wrap beside the CVC chip in narrow columns.
- **Full-width expanded area (showcase copy only).** When a local general education area is expanded, its course list is drawn as a full-width row placed right below the grid row that holds that area's card, instead of inside the narrow card. The card keeps its "Hide the N courses" link, and it does not move when the list opens. The published canvas still expands the list inside the card.
