// The Catalog Commons List engine's table header (Sam, 2026-12-16, S823: centered, the light blue band, plain dark
// blue words, no bold, gentle gray lines, three-click sort; built S826).
// Guards:
//   (1) a press cycles a column three ways: its first direction, the other, then no sort, which is the List's own
//       order (the first column, A to Z), as Clear the sort sets it;
//   (2) one small arrow on the sorted column, drawn by CSS from data-d so a header's text stays "<name>, A to Z";
//   (3) a quiet List (the Library, Sam's mock of 2026-12-11) keeps its two-press header and no arrow;
//   (4) the CSS: centered, --lib-head-bg, --seal-blue-text, weight 400, --border lines, scoped to a List that is not
//       quiet;
//   (5) on a touch screen a narrow column's words lie above its resize handle, so a press on Courses sorts, and a strip
//       under the words stays the handle's (2026-12-27: 24 headings on CPL Pathways' lists dragged instead of sorting).
// Run from repo root: `node tests/commons_list_headers.test.js`.
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").trim().replace(/\s+/g, " "); }
const LIST_SRC = fs.readFileSync("commons_list.js", "utf8");
const ROWS = [{ ut: "Bravo", n: 2 }, { ut: "Alpha", n: 3 }, { ut: "Charlie", n: 1 }];

function boot(extra) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="mount"></div></body></html>', { runScripts: "outside-only", pretendToBeVisual: true });
  const w = dom.window, d = w.document;
  w.eval(LIST_SRC);
  const state = {};
  let api = null;
  function render() { const m = d.getElementById("mount"); m.innerHTML = ""; api.render(m); }
  api = w.CPL_COMMONS_LIST.create(Object.assign({
    state: () => state, rows: () => ROWS, render: render,
    cols: () => [{ h: "Name", w: 40, v: (r) => r.ut }, { h: "Count", w: 20, n: true, v: (r) => r.n }]
  }, extra || {}));
  render();
  return { w, d };
}
const titles = (d) => Array.from(d.querySelectorAll(".cl-table tbody td.cl-title")).map(txt);
const head = (d, i) => Array.from(d.querySelectorAll(".cl-table thead tr:first-child th")).filter((th) => th.querySelector(".cl-sort"))[i];
const btn = (d, i) => head(d, i).querySelector(".cl-sort");

(async function () {
  const a = boot();
  check("(1) the List opens on its own order, the first column A to Z", titles(a.d).join() === "Alpha,Bravo,Charlie", titles(a.d).join());
  btn(a.d, 1).click();
  check("(1) first press on Count: its first direction (low to high)", titles(a.d).join() === "Charlie,Bravo,Alpha"
    && head(a.d, 1).getAttribute("aria-sort") === "ascending", titles(a.d).join());
  check("(2) the header reads its name and direction, and the arrow is drawn from data-d",
    txt(head(a.d, 1)).indexOf("Count, low to high") === 0 && head(a.d, 1).querySelector(".cl-dir").getAttribute("data-d") === "\u25B2"
    && head(a.d, 1).querySelector(".cl-dir").textContent === "" && head(a.d, 1).querySelector(".cl-dir").getAttribute("aria-hidden") === "true", txt(head(a.d, 1)));
  check("(2) one arrow on the page", a.d.querySelectorAll(".cl-table .cl-dir").length === 1);
  btn(a.d, 1).click();
  check("(1) second press: the other direction", titles(a.d).join() === "Alpha,Bravo,Charlie" && head(a.d, 1).getAttribute("aria-sort") === "descending"
    && head(a.d, 1).querySelector(".cl-dir").getAttribute("data-d") === "\u25BC", titles(a.d).join());
  btn(a.d, 1).click();
  check("(1) third press: no sort, the List's own order", head(a.d, 1).getAttribute("aria-sort") === "none"
    && head(a.d, 0).getAttribute("aria-sort") === "ascending" && titles(a.d).join() === "Alpha,Bravo,Charlie", titles(a.d).join());
  check("(4) a List that is not quiet marks its headers", Array.from(a.d.querySelectorAll(".cl-table thead tr:first-child th")).filter((th) => th.querySelector(".cl-sort")).every((th) => th.classList.contains("cl-hd")));
  const css = Array.from(a.d.querySelectorAll("style")).map((s) => s.textContent).join("\n");
  check("(4) the header: centered, the light blue band, dark blue words at normal weight, gray lines",
    css.indexOf(".cl-table th.cl-hd{text-align:center;background:var(--lib-head-bg);color:var(--seal-blue-text);font-weight:400;border-left:1px solid var(--border);border-right:1px solid var(--border)}") >= 0);
  check("(4) the header word is plain", css.indexOf(".cl-table th.cl-hd .cl-sort{font-weight:400;color:inherit;text-align:center;text-decoration:none}") >= 0);
  check("(2) the arrow comes from data-d", css.indexOf(".cl-dir::after{content:attr(data-d)}") >= 0);

  // (5) the browser's own layout decides where they meet, so this reads the two rules that settle it.
  const touch = (css.match(/@media \(pointer:coarse\)\{((?:[^{}]*\{[^{}]*\})+)\}/) || [])[1] || "";
  const rule = (sel) => (touch.split("}").find((r) => r.split("{")[0].trim() === sel) || "").split("{")[1] || "";
  const depth = (t) => Number((/z-index:(\d+)/.exec(t) || [])[1] || 0);
  const grip = (css.match(/\n?\.cl-grip\{([^}]*)\}/) || [])[1] || "";
  check("(5) touch: the heading's words lie above the handle", /position:relative/.test(rule(".cl-table thead .cl-sort")) && depth(grip) > 0
    && depth(rule(".cl-table thead .cl-sort")) > depth(grip), touch);
  check("(5) touch: the handle keeps a finger's strip under them, with its mark in it",
    Number((/padding-bottom:(\d+)px/.exec(rule(".cl-table thead th")) || [])[1]) >= 24 && /width:32px/.test(rule(".cl-grip"))
    && /top:auto;bottom:\d+px/.test(rule(".cl-grip::after")), touch);

  const q = boot({ quiet: true });
  btn(q.d, 1).click(); btn(q.d, 1).click(); btn(q.d, 1).click();
  check("(3) a quiet List keeps its two-press header: a third press flips again", head(q.d, 1).getAttribute("aria-sort") === "ascending", head(q.d, 1).getAttribute("aria-sort"));
  check("(3) a quiet List shows no arrow and no header class", !q.d.querySelector(".cl-dir") && !q.d.querySelector("th.cl-hd"));

  let fail = 0;
  results.forEach(([n, ok, why]) => { if (!ok) fail++; console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "  <- " + why)); });
  console.log(fail ? fail + " failed" : "all " + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
