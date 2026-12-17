// college_activity.js — the approved table header on College Activity (Sam, 2026-12-16, S823; built S826).
// The harness is tests/college_activity_star_doors.test.js's.
//
// Guards:
// - the injected rules give the main table and both star tables the approved header: centered, the light blue
//   band, dark blue words at normal weight, thin --border lines, no gold, no raw hex;
// - each college's stars sorts in three clicks a column: high to low, low to high, then the built order;
// - aria-sort sits on the sorted header only, one small arrow shows there and is hidden from a screen reader;
// - each header is a <button> in its <th scope="col">, and its label says what the next click does.
// jsdom has no layout: the look itself is for the browser and `npm run a11y`.
const fs = require("fs");
const { JSDOM } = require("jsdom");
const src = fs.readFileSync("college_activity.js", "utf8");
const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }
const COURSE = { default_credit_units: 3, default_credit_status: "set_up", no_default_credit: false, default_spec_units: 3, default_spec_course: 3 };
function rec(o) {
  return Object.assign({ tier: "Advancing", college: "X", district: "D", students: 10, veterans: 0, working_adults: 0,
    apprentices: 0, eligible_units: 0, transcribed_units: 0, exhibits: 0, credit_recs: 0, disciplines: 0, savings: 0,
    year_impact: 0, trans_rate: 0, criteria_met: 0, last_activity_days: 1, vets: 100, jst: 100, vstar: true, jst_rate: 100,
    map_eligible_units: 1000, map_applied_units: 500, map_transcribed_units: 300 }, COURSE, o);
}
const doors = (c, l, n, i, a, tx, u) => ({ star_doors: { clep: c, license: l, nc_hs: n, ic: i, appr: a, tx: tx || {}, tx_units: u || 0 } });
const DATA = [
  rec(Object.assign({ college: "Five College" }, doors(25, 9, 6, 30, 12, { clep: 40, ic: 80 }, 120))),
  rec(Object.assign({ college: "Four College" }, doors(25, 0, 6, 30, 12, { clep: 40 }, 40))),
  rec(Object.assign({ college: "Unread College" }, doors(25, 9, 6, 30, 2, {}, 0))),
  rec(Object.assign({ college: "Two Doors College" }, doors(1, 9, 1, 30, 12))),
  rec({ college: "No Records College" }),
  // COBIx on #4966: the function returns a row for a college with exhibits and no MAP student rows (no college_id,
  // 0 units); the generator carries no_records.
  rec(Object.assign({ college: "Exhibits Only College" }, doors(25, 9, 6, 30, 12, {}, 0))),
];
DATA[DATA.length - 1].star_doors.no_records = true;
const page = `<!DOCTYPE html><html><body><div class="card">
  <div role="region"><table id="collegeActivityTable"><thead><tr>
    <th data-sort="tier">Tier</th><th data-sort="vstar">Star</th><th data-sort="college">College</th><th data-sort="students">Students</th>
    <th id="caVetsJstHeader" data-sort="jst_rate">Vets / JST</th><th data-sort="default_credit">Default military credit</th>
  </tr></thead><tbody id="collegeTableBody"></tbody><tfoot id="collegeTotalsRow"></tfoot></table></div>
  <div><span id="caStarLegend">Veteran Star</span></div><input id="collegeSearchBox" /><select id="tierFilter"><option value="">all</option></select>
  <select id="caDistrictFilter"><option value="">all</option></select><select id="caDisciplineFilter"><option value="">all</option></select>
  <button id="exportExcelBtn"></button><button id="caCustomReportBtn"></button></div></body></html>`;
function load(data) {
  const dom = new JSDOM(page, { runScripts: "outside-only", url: "https://example.org/" });
  const w = dom.window;
  w.COLLEGE_ACTIVITY_DATA = data; w.COLLEGE_DISCIPLINE_DETAIL = {}; w.COLLEGE_HAS_JST = true;
  w.eval(src);
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}
const w = load(DATA);
const d = w.document;
const css = (d.getElementById("ca-card-css") || {}).textContent || "";
check("the header rules are injected", /#collegeActivityTable thead th,\.ca-star-rules thead th,\.ca-star-colleges thead th\{text-align:center !important;/.test(css));
check("light blue band, dark blue words, normal weight",
  /background:var\(--lib-head-bg\);color:var\(--seal-blue-text\) !important;font-weight:400 !important;/.test(css));
check("gentle gray lines from --border", /border:1px solid var\(--border\)/.test(css));
check("no raw hex and no gold in the header rules", !/#[0-9a-fA-F]{3,6}\b/.test(css) && !/gold/i.test(css));
const sec = d.getElementById("caStarTables");
const rulesTh = Array.from(sec.querySelectorAll(".ca-star-rules thead th"));
check("the rules table's headers are centered, dark blue, normal weight",
  rulesTh.length === 5 && rulesTh.every(th => /text-align:center/.test(th.getAttribute("style")) && /font-weight:400/.test(th.getAttribute("style"))
    && /--seal-blue-text/.test(th.getAttribute("style"))));
const table = sec.querySelector("table.ca-star-colleges");
const ths = Array.from(table.tHead.rows[0].cells);
const names = () => Array.from(table.tBodies[0].rows).map(r => r.cells[0].textContent.trim());
const BUILT = names();
const btn = i => ths[i].querySelector("button.ca-sort");
check("every header is a button in a th with scope", ths.every(th => th.getAttribute("scope") === "col" && btn(ths.indexOf(th))));
check("unsorted at the start: no aria-sort, no arrow", !table.querySelector("th[aria-sort]") && !table.querySelector(".ca-dir"));
btn(0).click();
check("first click: high to low (a word column too)", ths[0].getAttribute("aria-sort") === "descending"
  && names()[0] === "Unread College", names().join("|"));
check("one arrow, on the sorted column, hidden from a screen reader",
  table.querySelectorAll(".ca-dir").length === 1 && ths[0].querySelector(".ca-dir").getAttribute("aria-hidden") === "true"
  && ths[0].querySelector(".ca-dir").textContent === "\u25BC");
btn(0).click();
check("second click: low to high", ths[0].getAttribute("aria-sort") === "ascending" && names()[0] === "Exhibits Only College", names().join("|"));
btn(0).click();
check("third click: the built order, no arrow, no aria-sort",
  JSON.stringify(names()) === JSON.stringify(BUILT) && !table.querySelector("th[aria-sort]") && !table.querySelector(".ca-dir"));
const units = ths.length - 1;
btn(units).click();
check("a number column sorts as numbers, high first", names()[0] === "Five College", names().join("|"));
btn(1).click();
check("moving to another column clears the first", table.querySelectorAll("th[aria-sort]").length === 1 && ths[1].getAttribute("aria-sort") === "descending");
{
  const l0 = btn(2).getAttribute("aria-label"); btn(2).click();
  const l1 = btn(2).getAttribute("aria-label"); btn(2).click();
  const l2 = btn(2).getAttribute("aria-label");
  check("the label says what the next click does", /high to low$/.test(l0) && /low to high$/.test(l1) && /^Clear the sort/.test(l2), [l0, l1, l2].join("|"));
}
check("the header word is unchanged", btn(0).querySelector(".ca-word").textContent === "College");

let fail = 0;
for (const [n, ok, det] of results) { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "  -> " + det)); if (!ok) fail++; }
if (fail) { console.error(fail + " failed"); process.exit(1); }
