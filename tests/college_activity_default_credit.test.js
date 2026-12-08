// college_activity.js — the "No default credit set up" chip (dash source fix 2, Sam 2026-12-06).
//
// Guards: the chip draws only on a row whose no_default_credit is true AND whose
// default_credit_units is a number (the stale-row guard, still on after the KPI hold lifted 2026-12-07: the generator leaves both fields
// off a stale or missing map_dash_student_totals_daily row, and a row carrying the
// flag without the units must not show it either). A set-up college already
// carrying applied default credit (El Camino) arrives with no_default_credit false
// and shows nothing; an unknown-status college arrives false too. The chip is a
// word, never a glyph, and sits in the college cell, so the row keeps its cells.
//
// Run from repo root: `npm test` (or `node tests/college_activity_default_credit.test.js`).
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

const DATA = [
  rec({ college: "Grossmont College", jst: 895, default_credit_status: "not_set_up", default_credit_units: 0, no_default_credit: true }),
  rec({ college: "Los Angeles City College", jst: 259, default_credit_status: "set_up", default_credit_units: 0, no_default_credit: true }),
  rec({ college: "El Camino College", jst: 1200, default_credit_status: "set_up", default_credit_units: 0, no_default_credit: false }),
  rec({ college: "Unknown College", jst: 40, default_credit_status: "unknown", default_credit_units: 0, no_default_credit: false }),
  rec({ college: "Held College", jst: 50, no_default_credit: true }),            // flag without units: the hold
  rec({ college: "Stale College", jst: 60 }),                                   // no fields at all: the hold
];

const HTML = `<!DOCTYPE html><html><body>
  <table id="collegeActivityTable">
    <thead><tr>
      <th data-sort="tier">Tier</th><th data-sort="vstar">Star</th><th data-sort="college">College</th>
      <th data-sort="district">District</th><th data-sort="students">Students</th>
      <th id="caVetsJstHeader" data-sort="jst_rate">Vets / JST</th>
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

const dom = new JSDOM(HTML, { runScripts: "outside-only", url: "https://example.org/" });
const { window } = dom;
window.COLLEGE_ACTIVITY_DATA = DATA.map(d => Object.assign({}, d));
window.COLLEGE_DISCIPLINE_DETAIL = {};
window.COLLEGE_HAS_JST = true;
let threw = false;
try { window.eval(src); } catch (e) { threw = true; console.error("init threw:", e); }
check("init does not throw", !threw);

const rows = Array.from(window.document.querySelectorAll("#collegeTableBody tr"));
const rowOf = name => rows.find(tr => tr.textContent.includes(name));
const chipOf = name => { const r = rowOf(name); return r && r.querySelector(".ca-no-default-credit"); };

check("not set up with JST: chip shows", chipOf("Grossmont College"));
check("set up, BMS rows at 0 units: chip shows", chipOf("Los Angeles City College"));
check("set up with applied default credit (El Camino): no chip", rowOf("El Camino College") && !chipOf("El Camino College"));
check("unknown setup: no chip", rowOf("Unknown College") && !chipOf("Unknown College"));
check("KPI hold: flag without default_credit_units draws no chip", rowOf("Held College") && !chipOf("Held College"));
check("KPI hold: no default-credit fields draws no chip", rowOf("Stale College") && !chipOf("Stale College"));
check("the chip words are final (Sam, 2026-12-07)", /^No default credit set up$/.test((chipOf("Grossmont College") || {}).textContent || ""));
check("the chip sits in the college cell", chipOf("Grossmont College")
  && chipOf("Grossmont College").closest("td").textContent.startsWith("Grossmont College"));
check("a flagged row keeps the same cell count as a clean one",
  rowOf("Grossmont College").querySelectorAll("td").length === rowOf("El Camino College").querySelectorAll("td").length);
check("the chip uses tokens, not a raw hex", !/#[0-9a-fA-F]{3,6}/.test(chipOf("Grossmont College").getAttribute("style")));
check("the chip is 12px (0.75rem)", /font-size:0\.75rem/.test(chipOf("Grossmont College").getAttribute("style")));
check("the chip is a word only: no glyph or emoji", !/[^\x00-\x7F]/.test(chipOf("Grossmont College").textContent));
check("exactly two chips on the page", window.document.querySelectorAll(".ca-no-default-credit").length === 2);

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
