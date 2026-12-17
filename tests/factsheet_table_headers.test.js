// fact-sheet/factsheet_dash.js and factsheet.css — the approved table header on the Fact Sheet's sortable tables
// (Sam, 2026-12-16, S823; built S826).
//
// Guards:
// - three clicks a column: high to low, low to high, then no sort, where the rows return to the order the page
//   built them in (the pinned rows and the total stay last);
// - aria-sort sits on the sorted header only, and the arrow shows there alone;
// - the button's label says what the next click does;
// - the CSS: centered, the light blue band, dark blue words at normal weight, gentle gray lines, no gold, in print too.
// jsdom has no layout: the look itself is for the browser and `npm run a11y -- fact-sheet fact-sheet-dark`.
const fs = require("fs");
const { JSDOM } = require("jsdom");
const src = fs.readFileSync("fact-sheet/factsheet_dash.js", "utf8");
const css = fs.readFileSync("fact-sheet/factsheet.css", "utf8");
const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }

const head = (w) => '<th scope="col"><button type="button" class="fs-sort" data-col="' + w + '">' + w + ' <span class="fs-sort-arrow" hidden></span></button></th>';
const page = `<!DOCTYPE html><html><body><div><table class="data fs-sortable" data-sort-col="1" data-sort-dir="-1">
<thead><tr>${head("College")}${head("Students")}</tr></thead><tbody>
<tr><th scope="row">Bravo</th><td class="num">20</td></tr>
<tr><th scope="row">Alpha</th><td class="num">30</td></tr>
<tr><th scope="row">Charlie</th><td class="num">10</td></tr>
<tr class="fs-pin-last"><th scope="row">More than one</th><td class="num">99</td></tr>
<tr class="total"><th scope="row">Total</th><td class="num">159</td></tr>
</tbody></table></div></body></html>`;
const dom = new JSDOM(page, { runScripts: "outside-only", url: "https://example.org/" });
const w = dom.window, d = w.document;
w.scrollTo = () => {};
w.eval(src);
if (d.readyState === "loading") d.dispatchEvent(new w.Event("DOMContentLoaded"));
const table = d.querySelector("table");
const ths = Array.from(table.tHead.rows[0].cells);
const names = () => Array.from(table.tBodies[0].rows).map((r) => r.cells[0].textContent.trim());
const arrows = () => Array.from(d.querySelectorAll(".fs-sort-arrow")).filter((a) => !a.hidden).length;
const BUILT = ["Bravo", "Alpha", "Charlie", "More than one", "Total"];

check("the page opens on its own sort, Students high to low", names().join() === "Alpha,Bravo,Charlie,More than one,Total"
  && ths[1].getAttribute("aria-sort") === "descending" && !ths[0].hasAttribute("aria-sort"), names().join());
ths[1].querySelector("button").click();
check("a second click on the sorted column: low to high", names()[0] === "Charlie" && ths[1].getAttribute("aria-sort") === "ascending");
check("its label says the next click clears the sort", /clear the sort\.$/.test(ths[1].querySelector("button").getAttribute("aria-label")));
ths[1].querySelector("button").click();
check("the third click: no sort, the built order, pinned rows and the total last", names().join() === BUILT.join(), names().join());
check("no header carries aria-sort and no arrow shows", !d.querySelector("th[aria-sort]") && arrows() === 0);
ths[0].querySelector("button").click();
check("a new column starts high to low (a word column too)", names().join() === "Charlie,Bravo,Alpha,More than one,Total"
  && ths[0].getAttribute("aria-sort") === "descending" && arrows() === 1, names().join());
check("an unsorted column's label offers high to low", /sort high to low\.$/.test(ths[1].querySelector("button").getAttribute("aria-label")));

const rule = (sel) => { const i = css.indexOf(sel); return i < 0 ? "" : css.slice(i, css.indexOf("}", i)); };
const th = rule("table.data.fs-sortable thead th { background: var(--head-wash);");
check("the header band: --head-wash, dark blue words, normal weight, centered",
  /color: var\(--seal-blue-text\)/.test(th) && /font-weight: 400/.test(th) && /text-align: center/.test(th));
check("gentle gray lines between headers", /border-left: 1px solid var\(--border\)/.test(th));
const btn = rule("button.fs-sort {");
check("the header word is plain: normal weight, the header's own color", /font-weight: 400/.test(btn) && /color: inherit/.test(btn));
check("print keeps the plain header too", !/button\.fs-sort \{ color: var\(--cobalt\); font-weight: 700; \}/.test(css));

let fail = 0;
for (const [n, ok, det] of results) { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "  -> " + det)); if (!ok) fail++; }
if (fail) { console.error(fail + " failed"); process.exit(1); }
