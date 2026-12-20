// A long verbatim Library piece is read a part at a time at its own headings (Sam, Open Asks Sheet 201 card 2,
// 2026-12-12; cpl_memory sam-sheet-201-library-split-long-verbatim-2026-12-12; Library item 13).
//
// Sierra's budget stays 34,000 characters. A page past it with h2 or h3 headings is split at those headings into
// parts of whole sections, words unchanged, and the page opens with a contents list that links each heading. A page
// with no headings is never cut: the card keeps today's shorten message. Guards:
//   P. the card's sierraParts (library.js) and cpl-chat's libraryParts give one answer; each part is at most
//      34,000; the parts joined are the page's reading text, word for word; a page with no headings is one part;
//   C. the drafter's withContents (library-revise-draft/contents.mjs) adds a list whose links match the headings in
//      order, changes no word Sierra reads, and leaves a short or heading-less page as it was;
//   K. the card's check: a long page with headings passes with its part count and asks for the contents list until
//      it is there; a section past the budget by itself is named; a long page with no headings keeps the shorten line;
//   S. Sierra's block: a question reads the part that names it, whole, after the contents; a long page with no
//      headings is cut as before.
// Run: node tests/library_split_long_verbatim.test.js
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { liftBlock } = require("./lib/lift_ts");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const words = (t) => String(t).split(/\s+/).filter(Boolean).join(" ");

const SRC = fs.readFileSync("library.js", "utf8");
const CHAT = fs.readFileSync("chatbox/supabase/functions/cpl-chat/index.ts", "utf8");

function loadCard() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/#library/cards", runScripts: "dangerously" });
  const w = dom.window;
  w.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]), text: () => Promise.resolve("[]") });
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return w.CPL_LIBRARY;
}

// A verbatim guide of eight sections, about 11,000 characters each: 90,000 in all, well past the budget.
function para(seed, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push("<p>Step " + seed + "." + i + ": the coordinator opens the exhibit, reads the credit recommendation &amp; records the decision for course " + seed + i + ".</p>");
  return out.join("\n");
}
const SECTIONS = ["Before you begin", "Open the exhibit", "Read the recommendation", "Name the course", "Faculty review",
  "Record the decision", "Tell the student", "After the term"];
function guide(withHeadings) {
  const body = SECTIONS.map((h, i) => (withHeadings ? (i % 3 === 2 ? "<h3>" + h + "</h3>" : "<h2>" + h + "</h2>") : "<p>" + h + "</p>") +
    "\n" + para(i + 1, 80) + (i === 5 ? "\n<p>Los Angeles Regional Adult Education Consortium keeps its own log of each decision.</p>" : "")).join("\n");
  return '<!doctype html><html lang="en"><head><title>Guide</title><style>p{color:#000}</style></head><body>' +
    '<header class="cplh"><a href="#">CPL Initiative</a></header><main><h1>New Exhibit Module Training Guide</h1>\n' +
    '<p>Kept word for word from the source document.</p>\n' + body + "\n</main><footer><p>Version 1</p></footer></body></html>";
}

(async function () {
  const M = loadCard();
  const L = liftBlock(CHAT, "// ── LIBRARY BLOCK START", "// ── LIBRARY BLOCK END",
    ["libraryParts", "libraryPartRead", "buildLibraryContext", "libraryPageFull", "LIBRARY_TEXT_MAX", "LIBRARY_TEXT_TOTAL"]);
  const T = await import(path.resolve("chatbox/supabase/functions/library-revise-draft/sierra_text.mjs"));
  const C = await import(path.resolve("chatbox/supabase/functions/library-revise-draft/contents.mjs"));

  const long = guide(true), flat = guide(false);
  // A reference past U+10FFFF (COBIx on #4756): every reader takes it as nothing and none throws.
  const BAD = "<main><h2>One</h2><p>a&#99999999;b&#x110000;c&#x1F600;</p></main>";
  const AE = await import(path.resolve("chatbox/supabase/functions/library-revise-draft/apply_edits.mjs"));
  const safe = (f) => { try { return f(); } catch (e) { return "THREW " + e; } };
  check("R: ⭐ a reference past U+10FFFF reads as nothing in the card, Sierra and the edit check (a javascript: address behind one is still counted)",
    /abc\u{1F600}/u.test(safe(() => M._sierraText(BAD))) && /abc\u{1F600}/u.test(safe(() => JSON.stringify(M._sierraParts(BAD))).replace(/\\u\{?1f600\}?/gi, "\u{1F600}")) &&
    /abc\u{1F600}/u.test(safe(() => L.libraryPageFull(BAD))) && /abc\u{1F600}/u.test(safe(() => JSON.stringify(L.libraryParts(BAD)))) &&
    safe(() => AE.riskCounts('<a href="&#x110000;javascript:x()">y</a>')["a javascript:, data: or vbscript: address"]) === 1,
    [safe(() => M._sierraText(BAD)), safe(() => L.libraryPageFull(BAD)), safe(() => JSON.stringify(AE.riskCounts('<a href="&#x110000;javascript:x()">y</a>')))].join(" | "));

  const whole = M._sierraText(long);

  // ── P. the split ─────────────────────────────────────────────────────────
  check("P: the budget stays 34,000 in the card, the drafter and Sierra",
    /var SIERRA_MAX = 34000;/.test(SRC) && T.SIERRA_MAX === 34000 && L.LIBRARY_TEXT_MAX === 34000);
  check("P: the guide runs past the budget", whole.length > 2 * 34000, String(whole.length));
  const sp = M._sierraParts(long);
  check("P: ⭐ each part is at most 34,000 characters", sp.parts.length >= 3 && sp.parts.every((p) => p.text.length <= 34000),
    sp.parts.map((p) => p.text.length).join());
  check("P: ⭐ the parts joined are the page's reading text, word for word",
    sp.parts.map((p) => p.text).join("\n") === whole);
  check("P: every heading is listed once, in order, with its level",
    sp.headings.map((h) => h.text).join("|") === SECTIONS.join("|") &&
    sp.headings.every((h, i) => h.level === (i % 3 === 2 ? 3 : 2)));
  check("P: each part starts at a heading after the opening, so no section is cut",
    sp.parts.slice(1).every((p) => SECTIONS.indexOf(p.start) >= 0 && p.text.indexOf(p.start) === 0));
  const cp = L.libraryParts(long);
  check("P: ⭐ Sierra splits the page the same way (cpl-chat's libraryParts)", JSON.stringify(cp) === JSON.stringify(sp));
  const real = fs.readFileSync("library/ell-iet-cpl-starting-points/index.html", "utf8");
  const rp = M._sierraParts(real, 8000);
  check("P: on a real page, the parts joined carry its words unchanged",
    rp.parts.length > 1 && words(rp.parts.map((p) => p.text).join("\n")) === words(M._sierraText(real)) &&
    JSON.stringify(L.libraryParts(real, 8000)) === JSON.stringify(rp), String(rp.parts.length));
  const fp = M._sierraParts(flat);
  check("P: ⭐ a page with no headings is one part, the whole text", fp.headings.length === 0 && fp.parts.length === 1 && fp.parts[0].text === M._sierraText(flat));

  let numbered_n = 0;
  // ── C. the contents list ─────────────────────────────────────────────────
  const withList = C.withContents(long);
  const doc = new JSDOM(withList).window.document;
  const links = Array.from(doc.querySelectorAll("nav.cpl-contents a")).map((a) => a.getAttribute("href").slice(1));
  // The main headings only (Sam, 2026-12-14): the h2s are listed, in order; each h3 still carries an id.
  const heads = Array.from(doc.querySelectorAll("main h2")).filter((h) => !h.closest("nav"));
  const mains = SECTIONS.filter((x, i) => i % 3 !== 2);
  check("P/C: ⭐ the contents list matches the main (h2) headings, in order", links.length === mains.length &&
    heads.map((h) => h.id).join() === links.join() && heads.map((h) => h.textContent).join("|") === mains.join("|") &&
    Array.from(doc.querySelectorAll("main h3")).every((h) => h.id));
  const ul = doc.querySelector("nav.cpl-contents ul.cpl-contents-list");
  check("C: ⭐ the list sits at the top, right after the h1: unnumbered, no style attribute, no h3 entries",
    /<\/h1>\s*<nav class="cpl-contents"/.test(withList) && ul && !doc.querySelector("nav.cpl-contents ol") &&
    !doc.querySelector("nav.cpl-contents [style]") && !doc.querySelector("nav.cpl-contents li.cpl-contents-sub") &&
    doc.querySelector("nav.cpl-contents").getAttribute("aria-labelledby") === "cpl-contents-h");
  // The two columns and the regular weight are the starter's CSS, so every new piece's frame carries them.
  const starterCss = fs.readFileSync("library/noncredit-to-credit-how-noncredit-learning-can-result-in-cre-mw53clp5/index.html", "utf8");
  check("C: ⭐ the starter's CSS sets the list in two columns that fold on a narrow screen, unnumbered, in regular weight",
    /nav\.cpl-contents ul\{columns:2 14em;[^}]*list-style:none[^}]*\}/.test(starterCss) && /nav\.cpl-contents a\{[^}]*font-weight:400/.test(starterCss));
  check("C: ⭐ no word Sierra reads changes", T.readingText(withList) === T.readingText(long));
  check("C: run again, it keeps one list", C.withContents(withList) === withList);
  // A heading that opens with a digit (COBIx on #5126): its id opens with a letter, so the publisher takes the list.
  const numbered = long.replace(/<h2>([^<]*)<\/h2>/g, (all, t) => "<h2>" + (++numbered_n) + ". " + t + "</h2>");
  const nDoc = new JSDOM(C.withContents(numbered)).window.document;
  const nLinks = Array.from(nDoc.querySelectorAll("nav.cpl-contents a")).map((a) => a.getAttribute("href"));
  const nHeads = Array.from(nDoc.querySelectorAll("main h2")).filter((h) => !h.closest("nav"));
  check("C: ⭐ a heading that opens with a digit gets an id that opens with a letter, and its link is one the publisher takes",
    numbered_n > 1 && nLinks.length === numbered_n && nLinks.every((h) => /^#[A-Za-z][A-Za-z0-9_-]*$/.test(h)) &&
    nHeads.every((h, i) => "#" + h.id === nLinks[i] && /^h-\d/.test(h.id)) && new Set(nLinks).size === nLinks.length &&
    T.readingText(C.withContents(numbered)) === T.readingText(numbered), nLinks.slice(0, 3).join(" "));
  check("C: a page with no headings, or within the budget, comes back as it was",
    C.withContents(flat) === flat && C.withContents("<main><h1>a</h1><h2>b</h2><p>c</p><h2>d</h2></main>") === "<main><h1>a</h1><h2>b</h2><p>c</p><h2>d</h2></main>");
  check("C: the drafter adds the list on both paths and tells the model to keep verbatim words",
    (fs.readFileSync("chatbox/supabase/functions/library-revise-draft/index.ts", "utf8").match(/= withContents\(/g) || []).length === 2 &&
    /words stay as written, keep every word/.test(fs.readFileSync("chatbox/supabase/functions/library-revise-draft/index.ts", "utf8")));

  // ── K. the card's check ──────────────────────────────────────────────────
  const run = (html) => { const w = new JSDOM(html).window; return M._checkDoc(w.document, w, html); };
  const k1 = run(long);
  check("K: ⭐ a long page with headings passes Sierra's count by parts", k1.pass.some((x) => /^Sierra reads it in \d+ parts at its own headings, every word/.test(x)) &&
    !k1.fix.some((x) => /skips the middle/.test(x)), JSON.stringify(k1));
  check("K: and asks for the contents list while it is missing", k1.fix.some((x) => /^Add a contents list at the top that links each main heading/.test(x)));
  const k2 = run(withList);
  check("K: with the list, it passes", k2.pass.indexOf("a contents list links each main heading") >= 0 && !k2.fix.some((x) => /contents list/.test(x)), JSON.stringify(k2.fix));
  // One main heading and several h3s: withContents builds no list, so the check asks for none (COBIx on #4786).
  const oneH2 = long.replace(/<h2>/g, "<h3>").replace(/<\/h2>/g, "</h3>").replace("<h3>", "<h2>").replace("</h3>", "</h2>");
  const k1b = run(oneH2);
  check("K: ⭐ a long page with one main heading is not asked for a contents list, and the drafter builds none",
    (oneH2.match(/<h2>/g) || []).length === 1 && !k1b.fix.some((x) => /contents list/.test(x)) && C.withContents(oneH2) === oneH2, JSON.stringify(k1b.fix));
  const k3 = run(flat);
  check("K: ⭐ a long page with no headings keeps today's shorten message", k3.fix.some((x) => /past 34,000 she skips the middle of the page\. Shorten repeated wording/.test(x)));
  const huge = guide(true).replace("<h2>Faculty review</h2>", "<h2>Faculty review</h2>\n" + para(99, 400));
  const k4 = run(huge);
  check("K: a section past the budget by itself is named", k4.fix.some((x) => /the section “Faculty review” runs [\d,]+ characters by itself, past 34,000\. Add a heading inside it/.test(x)), JSON.stringify(k4.fix));

  // ── S. Sierra's block ────────────────────────────────────────────────────
  const URL = "https://cpl-initiative.github.io/cpl-project-tracker/library/new-exhibit-module-guide/";
  const piece = [{ title: "New Exhibit Module Training Guide", kind: "guide", url: URL, summary: "How to enter an exhibit." }];
  const texts = new Map([[URL, L.libraryPageFull(withList)]]);
  const splits = new Map([[URL, L.libraryParts(withList)]]);
  const q = "How does the Los Angeles Regional Adult Education Consortium log decisions?";
  const ctx = L.buildLibraryContext(piece, texts, null, q, splits);
  const pick = sp.parts.findIndex((p) => /Los Angeles Regional Adult Education Consortium/.test(p.text));
  check("S: ⭐ the question reads the part that names it, whole, after the contents",
    ctx.indexOf(sp.parts[pick].text) > 0 && /Contents, the piece's own headings/.test(ctx) && ctx.indexOf("Record the decision (shown)") > 0 &&
    ctx.indexOf(sp.parts[0].text.slice(0, 2000)) < 0, String(pick));
  const ctx0 = L.buildLibraryContext(piece, texts, null, "Tell me about the guide", splits);
  check("S: a question naming no part reads the first, with every heading listed", ctx0.indexOf(sp.parts[0].text) > 0 &&
    SECTIONS.every((h) => ctx0.indexOf("- " + h) >= 0));
  const flatCtx = L.buildLibraryContext(piece, new Map([[URL, L.libraryPageFull(flat)]]), null, q, new Map([[URL, L.libraryParts(flat)]]));
  check("S: a long page with no headings is cut as before", /What the piece says, from its published page/.test(flatCtx) && !/Contents, the piece/.test(flatCtx));
  check("S: the handler keeps each page's parts and passes them to the block",
    /libraryPartsCache\.set\(p\.url, libraryParts\(html\)\)/.test(CHAT) && /trimmedQuery, libraryPartsCache\);/.test(CHAT));

  finish();
})().catch((e) => { check("the test ran — " + (e && e.stack || e), false); finish(); });

function finish() {
  let failed = 0;
  for (const [name, ok, why] of results) {
    console.log((ok ? "PASS  " : "FAIL  ") + name + (ok || !why ? "" : "\n      " + String(why).slice(0, 400)));
    if (!ok) failed++;
  }
  console.log("\nlibrary_split_long_verbatim.test.js: " + (results.length - failed) + "/" + results.length + " checks passed");
  process.exit(failed ? 1 : 0);
}
