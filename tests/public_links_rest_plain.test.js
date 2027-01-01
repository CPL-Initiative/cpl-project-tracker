// The public pages' links carry no underline at rest.
//
// Sam, 2026-12-27: "I think we can take off the underlines on the links and just rely on the blue to indicate clickable. will
// make things look cleaner" (r-links-carry-no-underline-sam-2026-12-27). A link or a control is a blue word; its line returns
// under the pointer and at keyboard focus, and inside a sentence the word is a little bolder.
//
// The failure is silent: a page with a line under every link still works and still passes contrast, so nothing errors when a new
// rule, or a new script a page loads, brings one back. jsdom draws nothing, so this reads the styles: each page's <style>
// blocks, and every style sheet and script the page loads from this repository. It fails on
//   (1) a rule that draws a line at rest and is not on the KEPT list below, and an entry there that no page uses any more;
//   (2) a page that leaves the browser's own line on its links, never gives the line back, or gives it to the pointer and not to the keyboard;
//   (3) a page whose links inside a sentence are no bolder than the words around them;
//   (4) a Library page that is neither read here nor dressed by library/piece_header.js.
// It reads rules, not pixels: `npm run a11y` measures the color of each word against its ground.
//
// Not read: CPL Pathways, which has its own pass, and COBI, whose views convert one at a time.
//
// Run from repo root: `npm test` (or `node tests/public_links_rest_plain.test.js`).
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [];
const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail });

const PAGES = {
  "library/index.html": "the CPL Library",
  "library/adopt/index.html": "the Credential Catalog",
  "library/adopt/evidence/index.html": "a request's evidence, the page a college opens",
  "library/cpl-opportunity/index.html": "CPL Opportunity",
  "library/my-cpl-story/index.html": "My CPL Story",
  "library/cpl-innovation-showcase/index.html": "the Innovation Showcase",
  "fact-sheet/index.html": "the Fact Sheet",
  "funding-model/index.html": "the CPL Funding page",
  "funding-model/memo/index.html": "the funding memo",
  "kb-portal/index.html": "the KB portal",
  "sierra/index.html": "Sierra's page",
  "veteran-sprint-map/ca_cpl_map_selfcontained.html": "the veteran map",
  "prototype/skyview.html": "SkyView",
};
// Scripts a page writes into itself after it opens, so no tag names them.
const ALSO = { "library/index.html": ["library/piece_header.js"], "prototype/skyview.html": ["prototype/ccr_universe.js"] };
// A Library page that no list above holds and nothing dresses, and why.
const APART = {
  "library/cpl-innovation-showcase/cerritos-iron-steel/index.html": "a mock of CPL Pathways that no page links to; it changes with CPL Pathways",
};

// The lines that stay: the rule, the file that holds it (none: any page), and the reason.
const KEPT = [
  // A chosen or open word. The line is its mark, so color is never the only one.
  ['.cplh-theme button[aria-pressed="true"]', null, "the chosen theme, Light or Dark"],
  ['.cplh-word[aria-expanded="true"]', null, "the header's Links menu, open"],
  ['.cplh-links .word[aria-expanded="true"]', null, "the same menu on the Library and the Catalog"],
  [':not(.cplh-panel *)[aria-pressed=true]', null, "the chosen theme in the blue masthead (public_band.css, and the veteran map's copy of it), a gold line as in COBI's menu"],
  [':not(.cplh-panel *)[aria-expanded=true]', null, "Resource Links in the blue masthead, open"],
  [".save-menu[open] > summary", "fact-sheet/factsheet.css", "the Fact Sheet's Print or save in the blue masthead, open"],
  ['.word[aria-pressed="true"]', "library/adopt/index.html", "the Catalog's chosen view, sort or filter"],
  ['.cpo-word[aria-pressed="true"]', "library/cpl-opportunity/index.html", "the chosen list, sort or filter"],
  ['.s-theme-btn[aria-pressed="true"]', "sierra/sierra.css", "the chosen theme in Sierra's footer"],
  ['.s-about[aria-expanded="true"]', "sierra/sierra.css", "About Sierra, open"],
  ['.btn[aria-pressed="true"]', "veteran-sprint-map/ca_cpl_map_selfcontained.html", "the map's chosen region"],
  [".mlist li.shared .cd", "prototype/skyview.html", "a course number that names several courses, so it cannot be moved"],
  ['#edit-page-btn[aria-pressed="true"]', "funding-model/edit_page.js", "the team's Edit this page, on"],
  ['.pe-w[aria-pressed="true"]', "funding-model/edit_page.js", "the chosen word in the same editor"],
  ['.cplh-links .btn[aria-expanded="true"]', "funding-model/index.html", "the funding page's Resource Links, open"],
  ['.cplfund-repword[aria-expanded="true"]', "funding-model/index.html", "the report form's word, open"],
  // Not a link.
  [".cplfund-ftesrow", "cpl_funding.js", "a row of the FTES table; the line is the row's own"],
  [".cplfund-prio-title-input", "cpl_funding.js", "a field to type in"],
  [".cplfund-ed", "cpl_funding.js", "a field to type in"],
  [".cols", "library/cpl-innovation-showcase/index.html", "a count of colleges with a note under the pointer; it goes nowhere"],
  // Shared with COBI, which converts one view at a time. "lifted": the public page takes the line off in its own styles.
  [".sh-name", "library/story_hero.js", "the student's name, on a light ground in COBI and on the blue header here", "lifted"],
  [".cplfund-csmlink", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cf-maxbtn", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cf-howbtn", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cf-lpname", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-goalsup", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-howto-w", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-srclink", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-searchclear", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-sanity", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-repword", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-optbtn", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-textbtn", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-textbtn.primary", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-reqdel", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-optin-jump", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-card-eye", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-card-x", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-kindtoggle", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  ["button.rst", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  ["button.rst.primary", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cplfund-aud-link", "cpl_funding.js", "a word COBI's CPL Funding tab draws too", "lifted"],
  [".cpladp-chip", "adopt_panel.js", "the panel COBI and CPL Pathways draw too", "lifted"],
  [".cpl-mapchip", "map_links.js", "COBI's chips; a public page takes only the address from this script"],
  [".cpl-mapnear", "map_links.js", "the same script"],
  [".cobi-rsi-alt", "reviewer_signin.js", "the team's sign-in form, COBI's"],
  [".cobi-rsi-verify", "reviewer_signin.js", "the same form"],
  [".cobi-rsi-confirm-close", "reviewer_signin.js", "the same form"],
];

// A link inside a sentence, on each page that has one, and the words that stand for it below.
const SENTENCE = {
  "library/adopt/evidence/index.html": ".ev a", "library/adopt/index.html": ".panel p > a", "library/cpl-opportunity/index.html": ".cpo-notes a", "library/my-cpl-story/index.html": "footer a",
  "fact-sheet/index.html": "a", "funding-model/index.html": "p > a", "funding-model/memo/index.html": ".memo a", "kb-portal/index.html": ".markdown-body p a", "sierra/index.html": ".s-bubble a", "prototype/skyview.html": "p > a",
};
// A script a page loads for its words and never for its styles: the script draws into one place, and the page does not have it.
const UNDRAWN = {
  "funding-model/memo/index.html": { "cpl_funding.js": "cplFundingMount" }, // the memo's text and its Word file
};
// The name of a column that sorts its table: plain dark blue and never a line (Sam, 2026-12-16: "I don't want the link look on the headers, just plain dark
// blue text").
const HEADS = ["button.fs-sort"];
// The Showcase's links are boxes with a border, not words in a line, so one rule of theirs stands for the base rule.
const BOXES = { "library/cpl-innovation-showcase/index.html": ".links a" };

// ── The reader ──
// Every innermost block of a style text: its selector, its declarations and the @ rules around it.
function blocks(css) {
  const out = [], stack = [];
  let from = 0;
  css = css.replace(/\/\*[\s\S]*?\*\//g, " ");
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === "{") { if (stack.length) stack[stack.length - 1].outer = true; stack.push({ sel: css.slice(from, i).trim(), at: i + 1 }); from = i + 1; }
    else if (c === "}") { const b = stack.pop(); if (b && !b.outer) out.push({ sel: b.sel.replace(/\s+/g, " "), body: css.slice(b.at, i), around: stack.map((s) => s.sel) }); from = i + 1; }
    else if (c === ";" && (!stack.length || stack[stack.length - 1].outer)) from = i + 1;
  }
  return out;
}
// The style text a script holds: its strings, in order, joined as the script joins them.
function strings(js) {
  js = js.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ")
    // A pattern that holds a quote, as in replace(/"/g, …), would open a string that is not there.
    .replace(/(?<=[(,=:!&|?]\s*)\/(?![/*])(?:\\.|[^/\\\n])*["'`](?:\\.|[^/\\\n])*\/[gimsuy]*/g, " ");
  return (js.match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g) || []).map((s) => s.slice(1, -1).replace(/\\n/g, "\n").replace(/\\(.)/g, "$1")).join("");
}
// The parts of a selector list, split at the commas outside any brackets.
function parts(list) {
  const out = [];
  let depth = 0, cur = "";
  for (const c of list) {
    if (c === "(" || c === "[") depth++;
    if (c === ")" || c === "]") depth--;
    if (c === "," && !depth) { out.push(cur.trim()); cur = ""; } else cur += c;
  }
  return out.concat(cur.trim()).filter(Boolean);
}
// Each plain selector a list stands for: :is(a,b):is(:hover,:focus) is four of them.
function expand(sel) {
  return parts(sel).flatMap((one) => {
    const m = /:(?:is|where)\(/.exec(one);
    if (!m) return [one];
    let depth = 1, i = m.index + m[0].length;
    while (i < one.length && depth) { if (one[i] === "(") depth++; if (one[i] === ")") depth--; i++; }
    return parts(one.slice(m.index + m[0].length, i - 1)).flatMap((p) => expand(one.slice(0, m.index) + p + one.slice(i)));
  });
}
const bare = (sel) => { let s = sel, t; do { t = s; s = s.replace(/:not\([^()]*\)/g, ""); } while (s !== t); return s; };
const answering = (sel) => /:(hover|focus|focus-visible|focus-within|active)\b/.test(bare(sel));
const DRAWS = /(?:^|[;\s])(?:text-decoration(?:-line)?\s*:[^;]*\bunderline\b|border-bottom\s*:[^;]*\b(?:dotted|dashed)\b)/;
// A word to press with one border, under it: a line by another name.
const bordered = (body) => /(?:^|[;\s])cursor\s*:\s*pointer/.test(body) && /(?:^|[;\s])border\s*:\s*(?:0|none)\b/.test(body) && /(?:^|[;\s])border-bottom\s*:(?![^;]*transparent)[^;]*\bsolid\b/.test(body);
const resting = (rules) => rules.filter((r) => (DRAWS.test(r.body) || bordered(r.body)) && !r.around.some((a) => /^@media print\b/.test(a))).flatMap((r) => expand(r.sel).filter((s) => !answering(s)));
// The words whose line answers the pointer and never the keyboard. ".card:hover .go" has its twin in ".card:focus-visible .go", in ".card:has(a:focus-visible) .go" or in ".card .go:focus-visible".
const still = (sel) => sel.replace(/:has\([^()]*(?:\([^()]*\)[^()]*)*\)/g, "").replace(/:(?:hover|focus-visible|focus-within|focus)\b/g, "");
function pointerOnly(rules) {
  const on = rules.filter((r) => ON.test(r.body)).flatMap((r) => expand(r.sel)), keys = new Set(on.filter((s) => /:focus/.test(bare(s))).map(still));
  return [...new Set(on.filter((s) => /:hover\b/.test(bare(s)) && !keys.has(still(s))))];
}

const OFF = /(?:^|[;\s])text-decoration(?:-line)?\s*:\s*none\b/, ON = /(?:^|[;\s])text-decoration(?:-line)?\s*:[^;]*\bunderline\b/, BOLD = /(?:^|[;\s])font(?:-weight)?\s*:\s*(?:600|700|bold)\b/;

module.exports = { blocks, strings, expand, resting, pointerOnly };
if (require.main !== module) return;

// The reader catches what it must, and lets the rest be.
const caught = (css) => resting(blocks(css)).join(" | ");
const SAMPLES = [
  ["a line on a link", "a{color:blue;text-decoration:underline}", "a"],
  ["a line written the long way, inside a width rule", "@media (max-width:560px){.x{text-decoration-line:underline}}", ".x"],
  ["a dotted line", ".x{text-decoration:underline dotted 1px}", ".x"],
  ["a dotted border that stands in for a line", ".x{border-bottom:1px dotted var(--line)}", ".x"],
  ["the one resting word in a list that answers the pointer", ":is(a:hover,.x){text-decoration:underline}", ".x"],
  ["a line on everything the pointer is not on", "a:not(:hover){text-decoration:underline}", "a:not(:hover)"],
  ["a line that answers the pointer or the keyboard", ":is(a,.x):is(:hover,:focus-visible){text-decoration:underline}", ""],
  ["a line on paper", "@media print{a{text-decoration:underline}}", ""],
  ["a line taken off", "a{text-decoration:none;text-underline-offset:3px}", ""],
  ["a border under a word to press, where the other sides are off", ".x{border:0;border-bottom:1px solid var(--ink);cursor:pointer}", ".x"],
  ["a tab's clear border, kept for the chosen one", ".x{border:0;border-bottom:3px solid transparent;cursor:pointer}", ""],
  ["a rule between two boxes", ".x{border-bottom:1px solid var(--line)}", ""],
];
for (const [what, css, want] of SAMPLES) check("the reader, on " + what, caught(css) === want, "read: " + caught(css));
const LEFT_OUT = [
  ["a line for the pointer alone", ".x a{text-decoration:none}.x a:hover{text-decoration:underline}a:focus-visible{text-decoration:underline}", ".x a:hover"],
  ["a line for both", ".x:is(:hover,:focus-visible){text-decoration:underline}", ""],
  ["a card that lines its word, and the twin that looks inside it", ".c:hover .go,.c:has(h2 a:focus-visible) .go{text-decoration:underline}", ""],
];
for (const [what, css, want] of LEFT_OUT) check("the keyboard's reader, on " + what, pointerOnly(blocks(css)).join() === want, "read: " + pointerOnly(blocks(css)).join());
check("the reader is not thrown by a pattern that holds a quote", strings("s.replace(/\"/g, \"q\"); css = \".x{}\";") === "q.x{}");
check("the reader finds a line inside a script's strings", resting(blocks(strings("var CSS = '.x{color:red;' +\n  // Sam's words\n  'text-decoration:underline}';"))).join() === ".x");

// ── The pages ──
const plain = (sel) => bare(sel).replace(/^(?:html|body|:root) /, "").trim();
const says = (rules, what, sel) => rules.some((r) => what.test(r.body) && !r.around.some((a) => /print/.test(a)) && expand(r.sel).some((s) => plain(s) === sel));
const local = (doc, dir) => [...doc.querySelectorAll('link[rel="stylesheet"][href], script[src]')].map((e) => e.getAttribute("href") || e.getAttribute("src"))
  .filter((u) => !/^(?:https?:)?\/\//.test(u)).map((u) => path.posix.normalize(path.posix.join(dir, u.split(/[?#]/)[0]))).filter((f) => fs.existsSync(path.join(ROOT, f)));
const used = new Set();
for (const [file, name] of Object.entries(PAGES)) {
  const doc = new JSDOM(read(file)).window.document, texts = [...doc.querySelectorAll("style")].map((s) => [file, s.textContent]);
  const undrawn = UNDRAWN[file] || {};
  for (const [f, place] of Object.entries(undrawn)) check("(1) " + name + " has no place for " + f + " to draw in", read(f).includes(place) && !read(file).includes(place));
  for (const f of local(doc, path.dirname(file)).concat(ALSO[file] || []).filter((f) => !undrawn[f])) texts.push([f, /\.css$/.test(f) ? read(f) : strings(read(f))]);
  const rules = texts.flatMap(([, css]) => blocks(css)), left = new Set(), unlifted = [];
  for (const [f, css] of texts) for (const s of resting(blocks(css))) {
    const k = KEPT.find(([sel, where]) => s.endsWith(sel) && (!where || where === f));
    if (!k) { left.add(f + " " + s.slice(-90)); continue; }
    used.add(k);
    if (k[3] && !rules.some((r) => OFF.test(r.body) && expand(r.sel).some((x) => x !== k[0] && x.endsWith(k[0])))) unlifted.push(k[0]);
  }
  for (const e of doc.querySelectorAll('[style*="underline"]')) left.add("a style attribute on " + e.tagName.toLowerCase());
  for (const [f, css] of texts.filter(([f]) => /\.js$/.test(f))) if (/style="[^"]*text-decoration[^;"]*underline/.test(css)) left.add(f + " a style attribute");
  check("(1) " + name + " draws no line at rest outside the kept ones", !left.size, [...left].join(" · "));
  check("(1) " + name + " takes the line off what it shares with COBI", !unlifted.length, unlifted.join(" · "));
  const mute = pointerOnly(rules), off = rules.filter((r) => OFF.test(r.body)).flatMap((r) => expand(r.sel)).filter((s) => answering(s) && !HEADS.includes(bare(s).replace(/:(?:hover|focus-visible)$/, "")));
  check("(2) " + name + ": a line that answers the pointer answers the keyboard too", !mute.length, mute.join(" · "));
  check("(2) " + name + " never switches the line off under the pointer or at keyboard focus", !off.length, off.join(" · "));
  if (BOXES[file]) check("(2) " + name + ": every link is a box with no line", says(rules, OFF, BOXES[file]) && [...doc.querySelectorAll("a[href]")].every((a) => a.closest(".links")));
  else check("(2) " + name + " takes the browser's own line off a link, and gives it back under the pointer and at keyboard focus",
    says(rules, OFF, "a") && says(rules, ON, "a:hover") && says(rules, ON, "a:focus-visible"));
  if (SENTENCE[file]) check("(3) " + name + ": a link inside a sentence is bolder than the words around it", says(rules, BOLD, SENTENCE[file]), "no rule sets the weight of " + SENTENCE[file]);
}
const idle = KEPT.filter((k) => !used.has(k)).map((k) => k[0]);
check("(1) every line on the KEPT list is one a page still draws", !idle.length, "take off the list: " + idle.join(" · "));

// ── The Library's pieces ──
// A published piece's file is never edited: sierra/sidebar.js, which each one loads, brings in library/piece_header.js, and that script holds the rule
// for every piece with the public header row (tests/library_piece_header.test.js reads the rule itself).
const pages = [];
(function walk(dir) { for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) { if (e.isDirectory()) walk(dir + "/" + e.name); else if (/\.html$/.test(e.name)) pages.push(dir + "/" + e.name); } })("library");
const lost = pages.filter((f) => !PAGES[f] && !APART[f]).filter((f) => {
  const doc = new JSDOM(read(f)).window.document;
  return !(/^library\/[a-z0-9-]+\/index\.html$/.test(f) && doc.querySelector("header.cplh .cplh-in") && doc.querySelector('script[src$="sierra/sidebar.js"]') && !doc.querySelector(".cpl-band"));
});
check("(4) every other Library page is dressed by library/piece_header.js", pages.length > 10 && !lost.length, lost.join(" · "));
// A line drawn as a border is not the text's own line, so that script names the words that have one: the program map page's.
const CLEARED = { "library/cpl-pathways-partners-ppm-cvc-assist/index.html": [".chip", ".close"] };
const drawn = pages.filter((f) => !PAGES[f] && !APART[f]).flatMap((f) => [...new JSDOM(read(f)).window.document.querySelectorAll("style")].flatMap((s) => blocks(s.textContent)).filter((r) => bordered(r.body)).flatMap((r) => expand(r.sel)).filter((s) => !(CLEARED[f] || []).includes(s)).map((s) => f.split("/")[1] + " " + s));
check("(4) and clears the border of each word that has one for its line", !drawn.length && /\.chips > \.chip[^']*#barClose\)\{[^}]*border-bottom-color:transparent\}/.test(strings(read("library/piece_header.js"))), drawn.join(" · "));
check("(4) which takes the line off a piece's links", /:is\(a,button,summary\)/.test(read("library/piece_header.js")) && /\{text-decoration-line:none\}/.test(strings(read("library/piece_header.js"))));

let failed = 0;
for (const r of results) { if (!r.ok) failed++; console.log((r.ok ? "  ok   " : "  FAIL ") + r.name + (r.ok || !r.detail ? "" : "  -- " + r.detail)); }
console.log(`\npublic_links_rest_plain: ${results.length - failed}/${results.length} passed`);
if (failed) process.exit(1);
