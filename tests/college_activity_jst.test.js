// college_activity.js — the Vets/JST column + Veteran Star (Session 88).
//
// Guards: with veteran_jst data present (window.COLLEGE_HAS_JST = true) the
// table renders a "Vets / JST" cell per row, the ★ column reflects the Veteran
// Star (JST ≥ 75% of Vets — NOT the legacy "met ≥1 criterion" star), the totals
// sum Vets+JST, and the export carries Vets/JST/Veteran Star. With the data
// absent the column header hides, no Vets/JST cell renders, and the ★ falls back
// to the criteria star (graceful degradation). The standalone "Veterans" column
// was dropped 2026-07-01 (Sam — it duplicated the Vets number).
//
// Run from repo root: `npm test` (or `node tests/college_activity_jst.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const src = fs.readFileSync("college_activity.js", "utf8");
const results = [];
function check(name, cond) { results.push([name, !!cond]); }

function rec(o) {
  return Object.assign({
    tier: "Advancing", college: "X", district: "D", students: 0, veterans: 0,
    working_adults: 0, apprentices: 0, eligible_units: 0, transcribed_units: 0,
    exhibits: 0, credit_recs: 0, disciplines: 0, savings: 0, year_impact: 0,
    trans_rate: 0, criteria_met: 0, last_activity_days: 1,
    vets: 0, jst: 0, vstar: false, jst_rate: 0,
  }, o);
}

// Star college (JST≥75% Vets), non-star (64%), and a no-data college that DOES
// meet a tier criterion (to prove the ★ no longer uses criteria when JST is on).
const DATA = [
  rec({ college: "Star College", students: 541, vets: 168, jst: 535, vstar: true, jst_rate: 318, criteria_met: 0 }),
  rec({ college: "Below College", students: 468, vets: 724, jst: 467, vstar: false, jst_rate: 64, criteria_met: 5 }),
  rec({ college: "NoData College", students: 100, vets: 0, jst: 0, vstar: false, jst_rate: 0, criteria_met: 3 }),
];

const HTML = `<!DOCTYPE html><html><body>
  <table id="collegeActivityTable">
    <thead><tr>
      <th data-sort="tier">Tier<span class="sort-indicator"></span></th>
      <th data-sort="vstar">★<span class="sort-indicator"></span></th>
      <th data-sort="college">College<span class="sort-indicator"></span></th>
      <th data-sort="district">District<span class="sort-indicator"></span></th>
      <th data-sort="students">Students<span class="sort-indicator"></span></th>
      <th id="caVetsJstHeader" data-sort="jst_rate">Vets / JST<span class="sort-indicator"></span></th>
      <th data-sort="working_adults">Working<span class="sort-indicator"></span></th>
    </tr></thead>
    <tbody id="collegeTableBody"></tbody>
    <tfoot><tr id="collegeTotalsRow"></tr></tfoot>
  </table>
  <span id="caStarLegend">Veteran Star</span>
  <input id="collegeSearchBox" />
  <select id="tierFilter"><option value="">all</option></select>
  <select id="caDistrictFilter"><option value="">all</option></select>
  <select id="caDisciplineFilter"><option value="">all</option></select>
  <button id="exportExcelBtn"></button><button id="exportCSVBtn"></button>
  <button id="exportJSONBtn"></button><button id="caCustomReportBtn"></button>
</body></html>`;

function run(hasJst) {
  const dom = new JSDOM(HTML, { runScripts: "outside-only", url: "https://example.org/" });
  const { window } = dom;
  window.COLLEGE_ACTIVITY_DATA = DATA.map(d => Object.assign({}, d));
  window.COLLEGE_DISCIPLINE_DETAIL = {};
  window.COLLEGE_HAS_JST = hasJst;
  let threw = false;
  try { window.eval(src); } catch (e) { threw = true; console.error("init threw:", e); }
  return { window, doc: window.document, threw };
}

let hasCellCount = 0, noneCellCount = 0;
// Columns a row spans, counting colspans. The fixture's totals row is a <tr>, so its cells sit right in it.
const colSpan = (tr) => Array.from(tr.children).reduce((n, c) => n + (parseInt(c.getAttribute("colspan"), 10) || 1), 0);
const totalsTr = (doc) => doc.querySelector("#collegeTotalsRow tr") || doc.getElementById("collegeTotalsRow");

// ── With JST data present ──
{
  const { doc, threw } = run(true);
  check("[has] init does not throw", !threw);
  const body = doc.getElementById("collegeTableBody");
  const totals = doc.getElementById("collegeTotalsRow");
  const txt = body.textContent;
  const starRow = Array.from(body.querySelectorAll("tr"))
    .find(tr => tr.textContent.includes("Star College"));
  const belowRow = Array.from(body.querySelectorAll("tr"))
    .find(tr => tr.textContent.includes("Below College"));
  const noDataRow = Array.from(body.querySelectorAll("tr"))
    .find(tr => tr.textContent.includes("NoData College"));

  check("[has] Vets/JST cell renders '168 / 535'", /168 \/ 535/.test(txt));
  check("[has] Vets/JST cell renders '724 / 467'", /724 \/ 467/.test(txt));
  // JST-as-%-of-Vets shown inline (Sam's diagnostic for the star-threshold).
  check("[has] star cell shows JST% '(318%)'", /318%/.test(starRow.innerHTML));
  check("[has] below-75% cell shows JST% '(64%)'", /64%/.test(belowRow.innerHTML));
  check("[has] no-data college Vets/JST renders an em dash", /—/.test(noDataRow.textContent));
  check("[has] star college shows the ⭐", /⭐/.test(starRow.innerHTML));
  check("[has] below-75% college shows NO ⭐", !/⭐/.test(belowRow.innerHTML));
  // criteria_met=3 but vstar=false → the ★ must NOT fall back to criteria here.
  check("[has] criteria-meeting no-data college shows NO ⭐ (JST drives the star)",
    !/⭐/.test(noDataRow.innerHTML));
  check("[has] Vets/JST header stays visible",
    doc.getElementById("caVetsJstHeader").style.display !== "none");
  check("[has] totals show Vets/JST sum (892 / 1,002)", /892 \/ 1,002/.test(totals.textContent));
  // Total JST% = round(1002/892*100) = 112%.
  check("[has] totals show the JST% '(112%)'", /112%/.test(totals.textContent));
  hasCellCount = starRow.querySelectorAll("td").length;
  // No District column (Sam, 2026-12-16); the fixture's header is the older page's and still carries one.
  check("[has] the District header is removed and no row carries a District cell",
    !doc.querySelector('th[data-sort="district"]') && !starRow.querySelector('td[title="D"]'));
  check("[has] the totals row spans as many columns as a data row", colSpan(totalsTr(doc)) === colSpan(starRow));
}

// ── With JST data absent → graceful fallback ──
{
  const { doc, threw } = run(false);
  check("[none] init does not throw", !threw);
  const body = doc.getElementById("collegeTableBody");
  const noDataRow = Array.from(body.querySelectorAll("tr"))
    .find(tr => tr.textContent.includes("NoData College"));
  check("[none] Vets/JST header hidden",
    doc.getElementById("caVetsJstHeader").style.display === "none");
  check("[none] no Vets/JST cell text ('168 / 535' gone)", !/168 \/ 535/.test(body.textContent));
  // Fallback star = criteria_met >= 1; NoData College (criteria_met=3) gets a ⭐.
  check("[none] star falls back to the criteria star", /⭐/.test(noDataRow.innerHTML));
  check("[none] legend restored to the criteria-star text",
    /≥1 criterion/.test(doc.getElementById("caStarLegend").textContent));
  noneCellCount = noDataRow.querySelectorAll("td").length;
  check("[none] the totals row spans as many columns as a data row", colSpan(totalsTr(doc)) === colSpan(noDataRow));
}

check("a body row has exactly one more cell with JST data than without",
  hasCellCount > 0 && hasCellCount === noneCellCount + 1);

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
