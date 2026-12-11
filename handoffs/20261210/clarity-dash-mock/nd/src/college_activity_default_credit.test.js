// college_activity.js — the "Default military credit" column and the
// "No default credit set up: N colleges" filter chip above the College Activity
// table (dash source fix 2, Sam 2026-12-06; column and filter chip, Sam 2026-12-10).
// The inline chip that used to sit in the college cell moved into the column.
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
  <button type="button" id="caNoDefaultChip" aria-pressed="false"></button>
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

const dcOf = name => { const r = rowOf(name); const c = r && r.querySelector(".ca-default-credit-cell"); return c ? c.textContent.trim() : null; };
const filterChip = window.document.getElementById("caNoDefaultChip");

check("not set up with JST: column says Not set up yet", dcOf("Grossmont College") === "Not set up yet");
check("set up, BMS rows at 0 units: column says Not set up yet", dcOf("Los Angeles City College") === "Not set up yet");
check("set up with applied default credit (El Camino): column says Set up", dcOf("El Camino College") === "Set up");
check("unknown setup: column shows a dash", dcOf("Unknown College") === "—");
check("stale-row guard: flag without default_credit_units shows a dash", dcOf("Held College") === "—");
check("stale-row guard: no default-credit fields shows a dash", dcOf("Stale College") === "—");
check("no inline chip remains in the college cell", window.document.querySelectorAll("#collegeTableBody .ca-no-default-credit").length === 0);
check("every row has the same cell count", new Set(rows.map(tr => tr.querySelectorAll("td").length)).size === 1);
check("Not set up yet is muted", /var\(--text-muted\)/.test(rowOf("Grossmont College").querySelector(".ca-default-credit-cell").getAttribute("style")));
check("filter chip reads No default credit set up: 2 colleges", filterChip.textContent.trim() === "No default credit set up: 2 colleges");
check("filter chip starts unpressed", filterChip.getAttribute("aria-pressed") === "false");
filterChip.click();
check("click filters to the 2 flagged colleges", window.document.querySelectorAll("#collegeTableBody tr").length === 2);
check("click marks the chip pressed", filterChip.getAttribute("aria-pressed") === "true");
filterChip.click();
check("second click shows all 6 colleges again", window.document.querySelectorAll("#collegeTableBody tr").length === 6);
check("filter chip is a word only: no glyph or emoji", !/[^\x00-\x7F]/.test(filterChip.textContent));
check("every header has a resize grip", window.document.querySelectorAll("#collegeActivityTable thead th .ca-col-grip").length
  === window.document.querySelectorAll("#collegeActivityTable thead th").length);

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
