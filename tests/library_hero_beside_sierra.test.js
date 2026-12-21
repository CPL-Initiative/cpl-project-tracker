// The public Library hero beside the Ask Sierra side bar (S847; the Library lane's NEXT since S819: "the hero still
// sizes from the window when the Ask Sierra sidebar is open").
//
// What fails without the change:
//   B1  a size in library/index.html reads the window (a bare Nvw) rather than the page: with the bar open the page
//       gives up the bar's width, and the hero's gutter, title, photo and mark sized as if it had not (at 1440px with
//       the bar open, the mark covered Pause photos and the story's name ran into the photo).
//   B2  the page unit does not take the bar's width off, or takes it off below 1200px, where the bar covers the
//       page instead of sitting beside it (sierra/sidebar.js WIDE).
//   B3  the hero's two layout steps (900px, 901 to 1100px) read the window, not the page.
// Measured in Chromium (S847): with the bar closed, every hero box is the same at 1440, 1000 and 880px.
//
// Run: node tests/library_hero_beside_sierra.test.js
"use strict";
const fs = require("fs"), path = require("path");
const HTML = fs.readFileSync(path.join(__dirname, "..", "library", "index.html"), "utf8");
const BAR = fs.readFileSync(path.join(__dirname, "..", "sierra", "sidebar.js"), "utf8");
const css = (HTML.match(/<style[^>]*>([\s\S]*?)<\/style>/g) || []).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
let pass = 0, fail = 0;
function check(name, ok, why) { if (ok) pass++; else { fail++; console.log("FAIL  " + name + (why ? "  — " + why : "")); } }

const vw = (css.match(/[-\d.]+vw\b/g) || []);
const bareVw = vw.filter((v) => v !== "100vw" && v !== ".15vw");
check("B1: ⭐ no size in the page's styles reads the window, apart from the page unit itself and the body's type", bareVw.length === 0, bareVw.join(", "));
check("B1: the one 100vw is the page unit's, and the gutters read the page unit",
  (css.match(/100vw/g) || []).length === 1 && /--pvw:\s*calc\(\(100vw - var\(--sbw\)\) \/ 100\)/.test(css) &&
  /--gutter-l:\s*max\(16px, calc\(5\.5 \* var\(--pvw\)\), calc\(\(100 \* var\(--pvw\) - 1320px\) \/ 2\)/.test(css));
check("B2: ⭐ the bar's width comes off the page only where the bar sits beside it (1200px and wider, as sidebar.js has it)",
  /@media \(min-width: 1200px\) \{ html\.sbar-open \{ --sbw: var\(--sierra-bar-w, 420px\); \} \}/.test(css) &&
  /var WIDE = '\(min-width: 1200px\)'/.test(BAR) && /--sbw:\s*0px/.test(css) &&
  /setProperty\('--sierra-bar-w'/.test(BAR) && /html\.sbar-open body \{ margin-right:var\(--sierra-bar-w, 420px\); \}/.test(BAR));
check("B3: the hero's layout steps are container queries on the page (#main)",
  /#main \{ container: lib-page \/ inline-size; \}/.test(css) &&
  /@container lib-page \(max-width: 900px\) \{\s*\.hero \{/.test(css) &&
  /@container lib-page \(min-width: 901px\) and \(max-width: 1100px\) \{ \.hero-markwrap/.test(css) &&
  !/@media \(max-width: 900px\)/.test(css));
console.log(pass + "/" + (pass + fail) + " checks passed");
process.exit(fail ? 1 : 0);
