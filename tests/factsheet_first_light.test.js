/* The Fact Sheet on First Light (S352).
 *
 * Sam, Open Asks Sheet 56 card 1 (2026-10-09): "Mock it up"; on the mock-up
 * (https://claude.ai/artifact/VLgB5mNnRCYVYdhneEeLus), in chat the same day:
 * "Fact Sheet looks great!" The proposal was ported into fact-sheet/factsheet.css.
 * These checks pin what the cards promised him: First Light's type on screen, a
 * dark palette that never reaches paper and follows COBI's theme control, and
 * print that keeps Cambria and Calibri. Text checks, because jsdom computes no
 * cascade across media.
 */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "fact-sheet/factsheet.css"), "utf8");
const HTML = fs.readFileSync(path.join(ROOT, "fact-sheet/index.html"), "utf8");
const code = CSS.replace(/\/\*[\s\S]*?\*\//g, "");

let pass = 0, total = 0;
function check(name, cond, why) {
  total++; if (cond) pass++;
  console.log((cond ? "PASS " : "FAIL ") + name + (cond ? "" : "  — " + (why || "")));
}

// Find the body of an at-rule block by its prelude, matching braces.
function block(src, prelude) {
  const at = src.indexOf(prelude);
  if (at < 0) return null;
  let i = src.indexOf("{", at), depth = 0, start = i;
  for (; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}" && --depth === 0) return src.slice(start + 1, i);
  }
  return null;
}

// ── type ──
check("the five faces are Sierra's self-hosted files, and each exists",
  [...code.matchAll(/url\('\.\.\/sierra\/fonts\/([\w.-]+)'\)/g)].map((m) => m[1])
    .filter((f) => fs.existsSync(path.join(ROOT, "sierra/fonts", f))).length === 5);
check("the italic runs draw a real italic face, not a slanted copy of the upright",
  /font-style:\s*italic;\s*font-weight:\s*400;[^}]*source-sans-3-latin-400-italic\.woff2/.test(code));
check("no font is fetched from another host", !/fonts\.googleapis|fonts\.gstatic|https?:\/\//.test(code));
check("the screen's body face is Source Sans 3", /--font-body:\s*'Source Sans 3'/.test(code));
check("the display face is Playfair Display", /--font-display:\s*'Playfair Display'/.test(code));

// ── the figures stand open: no box, the number first, two columns on a phone ──
const figRules = (code.match(/(^|[\s}])\.(kpi|stat)(\.[\w-]+)?\s*\{[^}]*\}/g) || []).join("\n");
check("no KPI or stat figure draws a box", /\.kpi/.test(figRules) && !/border|background|box-shadow|padding/.test(figRules.replace(/break-inside[^;}]*/g, "")));
check("a KPI's number stands before its label, a stat's caption under its number",
  /\.kpi \.kpi-value \{ order: -1;/.test(code) && /\.stat \.cap \{[^}]*font-weight: 600/.test(code));
check("on a phone the stat figures stand in two even columns",
  /@media \(max-width: 560px\) \{ \.stat-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/.test(code));

// ── dark never reaches paper ──
// The page opens Light unless the reader picks Dark (Sam, Open Asks Sheet 126 card 2,
// 2026-10-24): the dark values sit under the reader's choice alone, and the device's
// setting never picks them.
const darkPick = block(code, "@media screen {");
check("the dark block is the reader's choice, screen-only", !!darkPick && /:root\[data-theme="dark"\]/.test(darkPick));
check("one dark block, and no device query anywhere in the stylesheet",
  (code.match(/data-theme="dark"\]/g) || []).length === 1 && !/prefers-color-scheme/.test(code));

// ── print keeps the document pair ──
const print = block(code, "@media print");
check("print restores Cambria for prose and headings",
  !!print && /--font-body:\s*'Cambria'/.test(print) && /--font-display:\s*'Cambria'/.test(print));
check("print restores Calibri for data", !!print && /--font-data:\s*'Calibri'/.test(print));
check("print sets the figures back to the data face at 800",
  !!print && /\.kpi \.kpi-value, \.stat \.big \{ font-family: var\(--font-data\); font-weight: 800; \}/.test(print));

// ── seal navy: a fill everywhere, ink only through --seal-blue-text ──
const screenOnly = code.replace(print || "", "");
check("seal navy is never screen text except as --seal-blue-text",
  !/(^|[;{\s])color:\s*var\(--seal-blue\)/m.test(screenOnly));
const darkOf = (name) => (new RegExp("--" + name + ":\\s*(#[0-9A-Fa-f]{6})").exec(darkPick || "") || ["", ""])[1].toUpperCase();
check("dark sets titles and figures in the very light gray, never the links' blue (Sam, 2027-01-01)", darkOf("seal-blue-text") !== "" && darkOf("seal-blue-text") === darkOf("ink") && darkOf("seal-blue-text") !== darkOf("cobalt"));

// ── the page follows COBI's one theme control ──
check("index.html reads cpl_theme before the stylesheet, and follows a change in another tab",
  HTML.indexOf('localStorage.getItem("cpl_theme")') > -1 &&
  HTML.indexOf('localStorage.getItem("cpl_theme")') < HTML.indexOf('href="./factsheet.css"') &&
  /addEventListener\("storage",function\(e\)\{if\(e&&e\.key==="cpl_theme"\)/.test(HTML));
check("index.html preloads the two faces the first screen paints, and both files exist",
  [...HTML.matchAll(/<link rel="preload" href="\.\.\/(sierra\/fonts\/[\w.-]+)" as="font"/g)]
    .filter((m) => fs.existsSync(path.join(ROOT, m[1]))).length === 2);
// The editor writes seal navy as text through the ink token, so it lifts in dark.
// (The drawer that shared this rule retired when Ask Sierra moved onto the side
// bar, Sam, Open Asks Sheet 126 card 1.)
for (const f of ["fact-sheet/factsheet_edit.js"]) {
  const src = fs.readFileSync(path.join(ROOT, f), "utf8");
  check(`${f} writes no seal navy text except through --seal-blue-text`,
    !/(^|[^-\w])color:var\(--seal-blue\)/m.test(src) && /color:var\(--seal-blue-text,var\(--seal-blue\)\)/.test(src));
}

// ── no phantom tokens ──
const defined = new Set(code.match(/--[\w-]+(?=\s*:)/g) || []);
// The page links the shared band, whose tokens the masthead reads; tests/factsheet_a11y.test.js (g) holds them to it.
const band = new Set(fs.readFileSync(path.join(ROOT, "library", "public_band.css"), "utf8").match(/--[\w-]+(?=\s*:)/g) || []);
const bare = [...code.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map((m) => m[1]).filter((t) => !defined.has(t) && !band.has(t));
check("every bare var() it reads is defined, by itself or by the shared band the page links", bare.length === 0 && HTML.includes('href="../library/public_band.css"'), [...new Set(bare)].join(", "));
check("no raw hex outside the token blocks",
  !/:[^;{}]*#[0-9a-fA-F]{3,8}\b/.test(code.replace(/:root[^{]*\{[^}]*\}/g, "")));

// ── every screen weight has a face (S655 UI pass) ──
// The page self-hosts Source Sans 3 at 400, 600 and 700 and Playfair Display at 600,
// First Light's weights. A screen rule asking for 800 drew the 700 face anyway, so the
// stylesheet said one thing and the screen another (11 cells: the statewide total and
// the table total rows). Print keeps its 800: paper uses Calibri, a local face.
const faces = new Set([...code.matchAll(/@font-face\s*\{[^}]*font-weight:\s*(\d+)/g)].map((m) => m[1]));
const screen = print ? code.replace(print, "") : code;
const unbacked = [...screen.replace(/@font-face\s*\{[^}]*\}/g, "").matchAll(/font-weight:\s*(\d+)/g)]
  .map((m) => m[1]).filter((w) => !faces.has(w));
check("every numeric screen font-weight is one the page loads a face for",
  faces.size === 3 && unbacked.length === 0, "unbacked: " + [...new Set(unbacked)].join(", "));

console.log("\n" + (pass === total ? "All " + total + " checks passed" : (total - pass) + " FAILED"));
process.exit(pass === total ? 0 : 1);
