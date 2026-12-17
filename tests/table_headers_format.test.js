// The table format for the CPL Analytics cards (Sam, 2026-12-16; the header
// weight, 2026-12-16: "maybe no bold on headers").
//
// Guards:
// - three clicks a column: high to low, low to high, then no sort, where the
//   rows return to the order the page was built in (pinned rows stay last);
// - aria-sort follows the cycle and sits on one header at most; a small arrow
//   shows on the sorted column only, and none anywhere when unsorted;
// - a card with one header row (no student columns) sorts the same way;
// - a header is a <button> in a <th scope="col">, with a focus ring;
// - the header rules, in the script and in the generator: centered, normal
//   weight, no underline, the light blue strip, the darker top row of a double
//   header, thin --border lines, no heavy line, no raw hex, no gold;
// - numbers centered under their headers; the sort is never stored;
// - every cell stays on one line, cut with an ellipsis; a cut cell or header
//   shows its complete text on hover and loses it when it fits again;
// - every column, first and last included, resizes from its header's edge by
//   pointer and by arrow keys, and a resize survives a re-sort;
// - both pages define --table-head-top in the light palette and both dark ones.
// jsdom has no layout: the look itself is for the browser and `npm run a11y`.
//
// Run from repo root: `node tests/table_headers_format.test.js`.
const fs = require("fs");
const { JSDOM } = require("jsdom");

const TABLES = fs.readFileSync("cpl_analytics_tables.js", "utf8");
const GEN = fs.readFileSync("excel_to_dashboard.py", "utf8");
const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }

const DOUBLE = `
<div class="exhibit-card exhibit-card-t7" id="double"><div class="exhibit-card-body"><table class="exhibit-table"><thead>
<tr class="t7-groups"><th class="t7-grp" colspan="1"></th><th class="t7-grp" colspan="2" scope="colgroup">Applied</th><th class="t7-grp" colspan="1" scope="colgroup">Articulations</th></tr>
<tr class="t7-cols"><th scope="col" class="exhibit-th-name">CPL Type</th><th scope="col" class="exhibit-th-num">Students</th><th scope="col" class="exhibit-th-num">Units</th><th scope="col" class="exhibit-th-num">Credit Recs</th></tr>
</thead><tbody>
<tr><td class="exhibit-cell-name">Military</td><td class="exhibit-cell-num">300</td><td class="exhibit-cell-num">900</td><td class="exhibit-cell-num">40</td></tr>
<tr><td class="exhibit-cell-name">Credit By Exam</td><td class="exhibit-cell-num">100</td><td class="exhibit-cell-num">1,200</td><td class="exhibit-cell-num">90</td></tr>
<tr><td class="exhibit-cell-name">Portfolio Review</td><td class="exhibit-cell-num">200</td><td class="exhibit-cell-num">50</td><td class="exhibit-cell-num">70</td></tr>
<tr class="t7-extra-row"><td class="exhibit-cell-name">More than one type</td><td class="exhibit-cell-num">5,000</td><td class="exhibit-cell-num">9,000</td><td class="exhibit-cell-num">—</td></tr>
<tr class="exhibit-total-row"><td>Total</td><td class="exhibit-cell-num">5,600</td><td class="exhibit-cell-num">11,150</td><td class="exhibit-cell-num">200</td></tr>
</tbody></table></div></div>`;
const SINGLE = `
<div id="exhibitAnalysisSection"><div class="exhibit-card" id="single"><div class="exhibit-card-body"><table class="exhibit-table"><thead>
<tr><th scope="col" class="exhibit-th-name">Mode</th><th scope="col" class="exhibit-th-num">Credit Recs</th></tr>
</thead><tbody>
<tr><td class="exhibit-cell-name">B</td><td class="exhibit-cell-num">2</td></tr>
<tr><td class="exhibit-cell-name">C</td><td class="exhibit-cell-num">3</td></tr>
<tr><td class="exhibit-cell-name">A</td><td class="exhibit-cell-num">1</td></tr>
<tr class="exhibit-total-row"><td>Total</td><td class="exhibit-cell-num">6</td></tr>
</tbody></table></div></div></div>`;

const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body>${DOUBLE}${SINGLE}</body></html>`, { runScripts: "outside-only" });
const w = dom.window, d = w.document;
w.eval(TABLES);
w.CPL_T7_TABLES.init();
const names = (id) => [...d.querySelectorAll("#" + id + " tbody tr")].map((r) => r.cells[0].textContent.trim());
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const BUILT = ["Military", "Credit By Exam", "Portfolio Review", "More than one type", "Total"];

// ── the three-click cycle ──
const ths = [...d.querySelectorAll("#double tr.t7-cols th")];
const btn = (i) => ths[i].querySelector("button.t7-sort");
const arrows = (id) => [...d.querySelectorAll("#" + id + " .t7-dir")];
check("unsorted at the start: no aria-sort and no arrow anywhere",
  !d.querySelector("#double th[aria-sort]") && arrows("double").length === 0 && same(names("double"), BUILT));
btn(1).click();
check("first click: high to low", ths[1].getAttribute("aria-sort") === "descending"
  && same(names("double"), ["Military", "Portfolio Review", "Credit By Exam", "More than one type", "Total"]), names("double").join("|"));
check("the arrow is on the sorted column only, pointing down, hidden from a screen reader",
  arrows("double").length === 1 && ths[1].querySelector(".t7-dir").textContent === "\u25BC"
  && ths[1].querySelector(".t7-dir").getAttribute("aria-hidden") === "true");
btn(1).click();
check("second click: low to high", ths[1].getAttribute("aria-sort") === "ascending"
  && same(names("double"), ["Credit By Exam", "Portfolio Review", "Military", "More than one type", "Total"]), names("double").join("|"));
check("the arrow points up, still one", arrows("double").length === 1 && ths[1].querySelector(".t7-dir").textContent === "\u25B2");
btn(1).click();
check("third click: no sort, the rows return to their built order",
  !ths[1].hasAttribute("aria-sort") && same(names("double"), BUILT), names("double").join("|"));
check("no arrow anywhere when unsorted, and no header carries aria-sort",
  arrows("double").length === 0 && !d.querySelector("#double th[aria-sort]"));
check("the header's word is unchanged after a full cycle", btn(1).textContent === "Students");
btn(1).click(); btn(2).click();
check("moving to another column starts it high to low and clears the first",
  ths[2].getAttribute("aria-sort") === "descending" && !ths[1].hasAttribute("aria-sort")
  && d.querySelectorAll("#double th[aria-sort]").length === 1 && arrows("double").length === 1
  && ths[2].querySelector(".t7-dir") && names("double")[0] === "Credit By Exam");
btn(2).click(); btn(2).click();
check("and its third click restores the built order too", same(names("double"), BUILT) && arrows("double").length === 0);
{
  const l0 = btn(2).getAttribute("aria-label"); btn(2).click();
  const l1 = btn(2).getAttribute("aria-label"); btn(2).click();
  const l2 = btn(2).getAttribute("aria-label"); btn(2).click();
  check("the button says what the next click does",
    /high to low$/.test(l0) && /low to high$/.test(l1) && /^Clear the sort/.test(l2), [l0, l1, l2].join("|"));
}

// ── a card with one header row ──
const sth = [...d.querySelectorAll("#single thead th")];
check("a one-row header gets sort buttons too", sth.every((th) => th.querySelector("button.t7-sort")));
sth[0].querySelector("button").click();
check("one-row header: first click high to low, a text column too, total pinned", same(names("single"), ["C", "B", "A", "Total"]) && sth[0].getAttribute("aria-sort") === "descending");
sth[0].querySelector("button").click();
check("one-row header: second click low to high", same(names("single"), ["A", "B", "C", "Total"]) && sth[0].getAttribute("aria-sort") === "ascending");
sth[0].querySelector("button").click();
check("one-row header: third click, built order", same(names("single"), ["B", "C", "A", "Total"]) && !d.querySelector("#single th[aria-sort]") && arrows("single").length === 0);

// ── one line a cell, the complete text on hover ──
{
  const cssNow = d.getElementById("cpl-t7-tables-css").textContent;
  check("every cell and header stays on one line, cut with an ellipsis",
    cssNow.indexOf("table.exhibit-table.t7-on td, table.exhibit-table.t7-on th { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }") >= 0);
  check("a long header word is cut inside its button too",
    /button\.t7-sort \{[^}]*max-width: 100%;[^}]*overflow: hidden; text-overflow: ellipsis; white-space: nowrap;/.test(cssNow));
  const size = (el, sw, cw) => {
    Object.defineProperty(el, "scrollWidth", { configurable: true, get: () => sw });
    Object.defineProperty(el, "clientWidth", { configurable: true, get: () => cw });
  };
  const over = (el) => el.dispatchEvent(new w.MouseEvent("mouseover", { bubbles: true }));
  const row = d.querySelector("#double tbody tr");
  const cell = row.cells[2];
  size(cell, 80, 80); over(cell);
  check("a cell that fits gets no title", !cell.hasAttribute("title"));
  size(cell, 140, 80); over(cell);
  check("a cut cell, in any column, shows its complete text on hover", cell.title === cell.textContent.trim() && cell.title.length > 0, cell.title);
  size(cell, 80, 80); over(cell);
  check("widened so it fits again, the cell drops its title", !cell.hasAttribute("title"));
  const last = ths[ths.length - 1], lb = last.querySelector("button.t7-sort");
  size(lb, 120, 60); over(lb);
  check("a cut header shows its complete words on hover", last.title === "Credit Recs", last.title);
  size(lb, 60, 60); over(lb);
  check("a header that fits again drops its title", !last.hasAttribute("title"));
  const nameCell = row.cells[0];
  const kept = nameCell.title; size(nameCell, 10, 10); over(nameCell);
  check("the name column keeps the title it always had", kept === nameCell.textContent.trim() && nameCell.title === kept);
}

// ── every column resizes, and a resize survives a sort ──
{
  const cssNow = d.getElementById("cpl-t7-tables-css").textContent;
  check("the pointer changes over the column line", /\.t7-grip \{[^}]*cursor: col-resize;/.test(cssNow));
  // The resize cue is the header's right line, slightly thicker in the gentle
  // gray: the cell's 1px line plus 1px on the grip, 2px on the last column.
  const gripRule = (cssNow.match(/\.t7-on \.t7-grip \{[^}]*\}/) || [""])[0];
  check("the resize cue is the header's right line, 2px in the gentle gray",
    /border-right: 1px solid var\(--border\);/.test(gripRule) && /\ntable\.exhibit-table\.t7-on th \{[^}]*border: 1px solid var\(--border\);/.test("\n" + cssNow)
    && cssNow.indexOf("table.exhibit-table.t7-on th:last-child .t7-grip { border-right-width: 2px; }") >= 0, gripRule);
  check("the grip carries no other mark: no fill, no glyph, no darker line",
    !/background|content:|border-strong|[3-9]px solid/.test(gripRule) && !/\.t7-grip:(hover|before|after)/.test(cssNow)
    && [...d.querySelectorAll(".t7-grip")].every((g) => g.textContent === ""));
  for (const id of ["double", "single"]) {
    const tbl = d.querySelector("#" + id + " table");
    const heads = id === "double" ? ths : sth;
    const cols = [...tbl.querySelectorAll("colgroup col")];
    check(`${id}: a col and a focusable grip for every column, first and last included`,
      cols.length === heads.length && heads.every((th) => { const g = th.querySelector(".t7-grip"); return g && g.tabIndex === 0 && g.getAttribute("role") === "separator"; }));
    const grew = heads.map((th, i) => {
      const g = th.querySelector(".t7-grip"), w0 = parseInt(cols[i].style.width, 10);
      g.dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      const w1 = parseInt(cols[i].style.width, 10);
      g.dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
      g.dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
      const w2 = parseInt(cols[i].style.width, 10);
      return w1 === w0 + 16 && w2 === w0 - 16 && g.getAttribute("aria-valuenow") === String(w2);
    });
    check(`${id}: every column widens and narrows from the arrow keys`, grew.every(Boolean), grew.join(","));
    const dragged = heads.map((th, i) => {
      const g = th.querySelector(".t7-grip"), w0 = parseInt(cols[i].style.width, 10);
      const ev = (type, x) => { const e = new w.Event(type, { bubbles: true, cancelable: true }); e.clientX = x; return e; };
      g.dispatchEvent(ev("pointerdown", 100));
      d.dispatchEvent(ev("pointermove", 130));
      d.dispatchEvent(ev("pointerup", 130));
      d.dispatchEvent(ev("pointermove", 400));
      return parseInt(cols[i].style.width, 10) === w0 + 30;
    });
    check(`${id}: every column resizes by dragging its header's edge, and stops on release`, dragged.every(Boolean), dragged.join(","));
  }
  const cols = [...d.querySelectorAll("#double colgroup col")];
  const before = cols.map((c) => c.style.width).join(",");
  btn(1).click(); btn(1).click(); btn(1).click();
  check("a resize survives a sort, a re-sort and the return to the built order",
    cols.map((c) => c.style.width).join(",") === before && same(names("double"), BUILT)
    && d.querySelectorAll("#double colgroup col").length === cols.length);
}

// ── the control ──
check("every column header is a <button> in a <th scope=col>",
  [...ths, ...sth].every((th) => th.getAttribute("scope") === "col" && th.querySelector("button.t7-sort").type === "button"));
check("group headers are not buttons", !d.querySelector("#double tr.t7-groups button"));
check("the sort is never stored", !/localStorage|sessionStorage|document\.cookie/.test(TABLES));

// ── the header rules, in the script's CSS and in the generator's ──
const css = d.getElementById("cpl-t7-tables-css").textContent;
const rule = (src, sel) => {
  const j = ("\n" + src).indexOf("\n" + sel + " {");
  return j < 0 ? "" : src.slice(j, src.indexOf("}", j) + 1);
};
const T = "table.exhibit-table.t7-on";
const a = GEN.indexOf("\n.exhibit-total-row td {"), b = GEN.indexOf("\n.exhibit-cell-name {");
const genFamily = (a > 0 && b > a ? GEN.slice(a, b) : "").replace(/\/\*[\s\S]*?\*\//g, "");
const jsTh = rule(css, T + " th"), jsBtn = rule(css, T + " button.t7-sort"), jsTop = rule(css, T + " tr.t7-groups th");
const genTh = rule(genFamily, ".exhibit-table th"), genTop = rule(genFamily, ".exhibit-table tr.t7-groups th");
check("the rules were found", jsTh && jsBtn && jsTop && genTh && genTop && genFamily.length > 800);
for (const [where, th, top] of [["script", jsTh, jsTop], ["generator", genTh, genTop]]) {
  check(`${where}: header cells are centered`, /text-align: center;/.test(th));
  check(`${where}: headers are normal weight`, /font-weight: 400;/.test(th) && !/font-weight: (bold|[5-9]00)/.test(th + top));
  check(`${where}: headers are plain dark blue on the light blue strip`,
    /background: var\(--lib-head-bg\);/.test(th) && /color: var\(--seal-blue-text\);/.test(th));
  check(`${where}: the top row of a double header sits on the darker blue`, /background: var\(--table-head-top/.test(top));
  check(`${where}: header lines are the thin gray, no heavy line`,
    /border: 1px solid var\(--border\);/.test(th) && !/border-strong|2px/.test(th + top));
}
check("script: the sort button carries no underline and no bold",
  /text-decoration: none;/.test(jsBtn) && /font-weight: 400;/.test(jsBtn) && /color: inherit;/.test(jsBtn));
check("no rule in the script underlines or bolds a header", !/underline/.test(css) && !/font-weight: (bold|[5-9]00)/.test(css));
check("the generator's header rules carry no underline", !/underline/.test(genTh + genTop));
check("the sort button keeps a focus ring", /button\.t7-sort:focus-visible[^{]*\{ outline: 2px solid var\(--cobalt\)/.test(css));
check("numbers sit centered under their headers, in both",
  css.indexOf(T + " td.exhibit-cell-num, " + T + " td.exhibit-cell-pct { text-align: center; }") >= 0
  && /\.exhibit-table td\.exhibit-cell-num,\s*\.exhibit-table td\.exhibit-cell-pct \{ text-align: center; \}/.test(genFamily));
check("the name column stays left", /td:first-child \{ text-align: left; \}/.test(css) && !/\.exhibit-cell-name \{[^}]*text-align: (center|right)/.test(GEN));
check("row lines and the total row's line are the thin gray",
  /\.exhibit-table td \{[^}]*border-bottom: 1px solid var\(--border\);/.test(genFamily)
  && /\.exhibit-total-row td \{[^}]*border-top: 1px solid var\(--border\);/.test(genFamily)
  && /tr\.exhibit-total-row td \{[^}]*border-top: 1px solid var\(--border\);/.test(css));
check("the total row keeps its light blue band", /\.exhibit-total-row td \{\s*background: var\(--lib-head-bg\);/.test(genFamily));
check("the table family holds no gold, in the script or the generator",
  !/mustard|gold|227,\s*179,\s*65/.test(css) && !/mustard|gold|227,\s*179,\s*65/.test(genFamily),
  ((css + genFamily).match(/[^\n]*(mustard|gold)[^\n]*/) || [""])[0].trim());
check("the script's CSS and the generator's table rules hold no raw hex or rgba",
  !/#[0-9a-fA-F]{3,8}\b/.test(css) && !/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(genFamily));
check("gold words inside the adoption table's cells read blue",
  ["sw-recs-toggle", "sw-show-more", "sw-rec-course"].every((c) => new RegExp("\\." + c + " \\{[^}]*color:var\\(--seal-blue-text\\)").test(GEN))
  && /\.sw-also-entered > summary:hover \{\s*color: var\(--seal-blue-text\);/.test(GEN));

// ── the token, in both pages, light and dark (Rule 4) ──
for (const f of ["CPL_Dashboard.html", "index.html"]) {
  const h = fs.readFileSync(f, "utf8");
  const defs = h.match(/^\s*--table-head-top:\s*#[0-9A-Fa-f]{6};/gm) || [];
  const vals = defs.map((x) => x.replace(/\s/g, ""));
  check(`${f}: --table-head-top is set once for light and in both dark palettes`,
    defs.length === 3 && vals[1] === vals[2] && vals[0] !== vals[1], String(defs.length));
}

let fails = 0;
for (const [name, ok, detail] of results) {
  if (!ok) fails++;
  console.log((ok ? "PASS  " : "FAIL  ") + name + (!ok && detail ? "  [" + detail + "]" : ""));
}
console.log(`\n${results.length - fails}/${results.length} assertions passed`);
process.exit(fails ? 1 : 0);
