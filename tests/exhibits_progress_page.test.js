// The shared progress page (commons_page.js), as Program Requirements and the COCI lookup draw it.
//
// Sam locked the CPL Commons mock on 2026-11-02 (S552): a progress line, Needs attention with an action each, and the three questions, every
// count over one denominator. The Exhibits tab drew it first and gave the page up on 2026-12-26 (College Collections retirement, item 12), so
// what is guarded here is the renderer alone: its spec in, the page out; a count the reads could not supply says "Could not be read", never a
// zero (the S343 rule); a zero-count item leaves Needs attention; controls are words; tokens only.
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
/* The text a reader sees, a space between an element's parts, whitespace folded. */
function txt(el) {
  if (!el) return "";
  const parts = [], walk = el.ownerDocument.createTreeWalker(el, 4);
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").replace(/ ([.,:])/g, "$1").trim();
}

const pageSrc = fs.readFileSync("commons_page.js", "utf8");
const src = fs.readFileSync("exhibits.js", "utf8");

// ───────────────────────────── static ─────────────────────────────
const cssBlock = pageSrc.slice(pageSrc.indexOf("function css(p)"), pageSrc.indexOf("function ensureCss"));
check("the shared renderer names no raw hex color", !/#[0-9a-fA-F]{3,8}\b/.test(cssBlock));
check("controls are underlined words, 24px tall", /button\." \+ p \+ "w \{ all:unset; cursor:pointer; min-height:24px;[^}]*text-decoration:underline/.test(cssBlock));
check("the three groups fold to one column on a narrow window", /@media \(max-width: 980px\) \{ " \+ s \+ "groups \{ grid-template-columns:minmax\(0, 1fr\); \} \}/.test(cssBlock));
check("the Commons card for the reference opens the Exhibits list of College Collections",
  /tab = "#commons\/lists\/exhibits"[^]*"links": \[\{"href": tab, "text": "Open Exhibits"\}\]/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8")));
check("no figure is copied into the host", !/\b(2,?457|5,?493|2,?644|2,?639|1,?605)\b/.test(src.slice(src.indexOf("function progressSpec"), src.indexOf("function renderProgress"))));

// ───────────────────────────── the shared renderer alone ─────────────────────────────
(function () {
  const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", { runScripts: "dangerously" });
  const w = dom.window, d = w.document;
  const s = d.createElement("script"); s.textContent = pageSrc; d.body.appendChild(s);
  let went = 0;
  const node = w.CPL_COMMONS_PAGE.render({
    label: "Common Test Reference", lede: "A test.", read: "Figures read today.", status: "In progress",
    links: [{ words: "How it is kept", go: function () { went++; } }],
    progress: { n: 25, of: 100, words: "things done", recently: "Recently: a thing.", calls: "No decisions wait on a ruling." },
    attention: { items: [{ n: 3, words: "things to fix.", action: { words: "Fix them", go: function () { went += 10; } } },
      { n: 0, words: "things that need nothing." }, { n: null, words: "things whose read failed." }], next: "Do the next thing." },
    groups: [{ q: "Q1?", rows: [{ label: "Has a name", n: 40 }, { label: "Unread", n: null }] }, { q: "Q2?", rows: [{ label: "Two", n: 2 }] },
      { q: "Q3?", rows: [{ label: "Three", n: 3 }] }],
    of: 50, ofWords: "things in the reference", foot: "Staging."
  });
  d.body.appendChild(node);
  check("renderer: the headline sits over its one denominator", /25 of 100 things done/.test(txt(d.querySelector("[aria-label=Progress]"))));
  check("renderer: the bar names its share in words", !!d.querySelector('[aria-label=Progress] [role=img][aria-label="25 percent done"]'));
  const att = d.getElementById("cpg-attention");
  check("renderer: Needs attention is a named region with a heading", att && att.getAttribute("aria-labelledby") === "cpg-att-h" && txt(d.getElementById("cpg-att-h")) === "Needs attention");
  check("renderer: an item with a count shows it and its action", /3 things to fix\./.test(txt(att)) && !!Array.from(att.querySelectorAll("button")).find(function (b) { return txt(b) === "Fix them"; }));
  check("renderer: a zero-count item leaves the list", !/need nothing/.test(txt(att)));
  check("renderer: an unread count says Could not be read, never a zero", /Could not be read things whose read failed/.test(txt(att)));
  check("renderer: the team's next step closes Needs attention", /Next for the team: Do the next thing\./.test(txt(att)));
  Array.from(att.querySelectorAll("button")).find(function (b) { return txt(b) === "Fix them"; }).click();
  check("renderer: an action's word acts", went === 10);
  const groups = d.querySelectorAll(".cpg-groups > section");
  check("renderer: three question groups, each a named region", groups.length === 3 && groups[0].getAttribute("aria-labelledby") === "cpg-q-0");
  check("renderer: every row counts over the one denominator", /Has a name 40 of 50/.test(txt(groups[0])) && /Two 2 of 50/.test(txt(groups[1])));
  check("renderer: a row whose count was not read says so", /Unread Could not be read/.test(txt(groups[0])));
  check("renderer: the foot names the denominator", /Each count is of the 50 things in the reference\. Staging\./.test(txt(node)));
  check("renderer: the status is a word beside the lede", /In progress A test\. Figures read today\./.test(txt(node.querySelector(".cpg-lede"))));
  check("renderer: an accessible name starts with the visible label",
    Array.from(node.querySelectorAll("[aria-label]")).filter(function (e) { return e.tagName === "BUTTON" || e.tagName === "A"; })
      .every(function (e) { return e.getAttribute("aria-label").indexOf(txt(e)) === 0; }));
  check("renderer: its styles go in once", d.querySelectorAll("#cpl-commons-page-css").length === 1);
})();

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} checks passed`);
process.exit(pass === results.length ? 0 : 1);
