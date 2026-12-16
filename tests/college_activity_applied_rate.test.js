// college_activity.js — the Applied rate column and the Next step filter (Sam, 2026-12-16).
//
// Guards:
// - the rate is applied units over MAP's eligible units from the row's own fields; a row without them shows a
//   dash with "Not known" for a screen reader, never 0%;
// - a page built before that day gets the header drawn just before Trans. Rate and the filter drawn after the
//   discipline filter, and a data row, the totals row and the headers span the same number of columns;
// - the totals rate is applied over eligible for the rows shown, never a mean of rates;
// - the next step is one per college, in order: Upload JSTs, Create articulations and apply credit, Transcribe
//   credit, On track; the filter's counts come from the data, choosing one narrows the table and All clears it;
// - the header sorts in three clicks and a row with no rate sorts last both ways;
// - the export carries Eligible Units, Applied Rate % and Next step;
// - with no eligible units on any row (a page whose data predates the generator change) there is no column,
//   no filter and no extra cell.
const fs = require("fs");
const { JSDOM } = require("jsdom");
const src = fs.readFileSync("college_activity.js", "utf8");
const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }
function rec(o) {
  return Object.assign({ tier: "Advancing", college: "X", district: "D", students: 10, veterans: 0, working_adults: 0,
    apprentices: 0, eligible_units: 0, transcribed_units: 0, exhibits: 0, credit_recs: 0, disciplines: 0, savings: 0,
    year_impact: 0, trans_rate: 0, criteria_met: 0, last_activity_days: 1, vets: 100, jst: 100, vstar: true, jst_rate: 100 }, o);
}
const DATA = [
  rec({ college: "Upload College", vets: 100, jst: 40, vstar: false, map_eligible_units: 1000, map_applied_units: 900, trans_rate: 90 }),
  rec({ college: "Apply College", map_eligible_units: 1000, map_applied_units: 100, trans_rate: 0 }),
  rec({ college: "Apply Two College", map_eligible_units: 3000, map_applied_units: 300, trans_rate: 95 }),
  rec({ college: "Transcribe College", map_eligible_units: 1000, map_applied_units: 800, trans_rate: 10 }),
  rec({ college: "Track College", map_eligible_units: 1000, map_applied_units: 1000, trans_rate: 80 }),
  rec({ college: "Dash College", trans_rate: 50 }),
];
const page = `<!DOCTYPE html><html><body><div style="grid-column:1/-1;">
  <table id="collegeActivityTable"><thead><tr>
    <th data-sort="tier">Tier <span class="sort-indicator"></span></th><th data-sort="vstar">Star <span class="sort-indicator"></span></th>
    <th data-sort="college">College <span class="sort-indicator"></span></th><th data-sort="students">Students <span class="sort-indicator"></span></th>
    <th id="caVetsJstHeader" data-sort="jst_rate">Vets / JST <span class="sort-indicator"></span></th>
    <th data-sort="default_credit">Default military credit <span class="sort-indicator"></span></th>
    <th data-sort="working_adults">Working</th><th data-sort="apprentices">Apprentices</th><th data-sort="eligible_units">Applied units</th>
    <th data-sort="transcribed_units">Transcribed units</th><th data-sort="exhibits">Exhibits</th><th data-sort="credit_recs">Credit Recs</th>
    <th data-sort="disciplines">Disciplines</th><th data-sort="savings">Savings</th><th data-sort="year_impact">20-Yr Impact</th>
    <th style="text-align:center;">Trans. Rate</th><th>Criteria</th><th data-sort="last_activity_days">Last Activity</th>
  </tr></thead><tbody id="collegeTableBody"></tbody><tfoot id="collegeTotalsRow"></tfoot></table>
  <span id="caStarLegend"></span><input id="collegeSearchBox" /><select id="tierFilter"><option value="">all</option></select>
  <select id="caDistrictFilter"><option value="">all</option></select>
  <select id="caDisciplineFilter" style="padding:0.35rem 0.3rem;"><option value="">all</option></select>
  <button id="exportExcelBtn"></button><button id="caCustomReportBtn"></button></div></body></html>`;
function load(data) {
  const dom = new JSDOM(page, { runScripts: "outside-only", url: "https://example.org/" });
  const w = dom.window;
  w.COLLEGE_ACTIVITY_DATA = data; w.COLLEGE_DISCIPLINE_DETAIL = {}; w.COLLEGE_HAS_JST = true;
  w.eval(src);
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}
const span = el => Array.from(el.children).filter(c => c.style.display !== "none").reduce((n, c) => n + (c.colSpan || 1), 0);
const w = load(DATA), d = w.document;
const rows = () => Array.from(d.querySelectorAll("#collegeTableBody tr"));
const names = () => rows().map(r => r.children[2].textContent.trim());
const cell = name => rows().find(r => r.children[2].textContent.trim() === name).querySelector(".ca-applied-rate-cell");
const th = d.getElementById("caAppliedRateHeader");
const heads = Array.from(d.querySelectorAll("#collegeActivityTable thead th"));
check("an older page gets the Applied Rate header, just before Trans. Rate", th && heads[heads.indexOf(th) + 1].textContent.trim().indexOf("Trans. Rate") === 0
  && th.getAttribute("data-sort") === "applied_rate" && th.getAttribute("scope") === "col" && /eligible/.test(th.title));
check("headers, a data row and the totals row span the same columns", span(d.querySelector("thead tr")) === span(rows()[0])
  && span(rows()[0]) === span(d.querySelector("#collegeTotalsRow tr")), [span(d.querySelector("thead tr")), span(rows()[0]), span(d.querySelector("#collegeTotalsRow tr"))].join("/"));
check("the rate is applied over eligible units", /10%/.test(cell("Apply College").textContent) && /80%/.test(cell("Transcribe College").textContent)
  && /100%/.test(cell("Track College").textContent), cell("Apply College").textContent);
check("the hover gives the units and the next step in words", /100 applied of 1,000 eligible units\. Next step: Create articulations and apply credit\./.test(cell("Apply College").title), cell("Apply College").title);
check("a row with no eligible units shows a dash and Not known, never 0%", !/%/.test(cell("Dash College").textContent) && /Not known/.test(cell("Dash College").textContent)
  && cell("Dash College").querySelector("[aria-hidden=true]").textContent === "—");
check("the totals rate is applied over eligible for the rows shown, not a mean of rates", d.querySelector(".ca-applied-rate-total").textContent.trim() === "44%",
  d.querySelector(".ca-applied-rate-total").textContent);
const step = n => cell(n).getAttribute("data-step");
check("one next step per college, in order", step("Upload College") === "upload" && step("Apply College") === "apply" && step("Apply Two College") === "apply"
  && step("Transcribe College") === "transcribe" && step("Track College") === "on_track" && step("Dash College") === "unknown");
const sel = d.getElementById("caNextStepFilter");
const opts = sel ? Array.from(sel.options).map(o => o.textContent) : [];
check("the Next step filter is drawn after the discipline filter, with each step's count from the data",
  sel && sel.previousElementSibling && /caDisciplineFilter|caDefaultCreditFilter/.test(sel.previousElementSibling.id) && sel.getAttribute("aria-label") === "Filter by next step"
  && JSON.stringify(opts) === JSON.stringify(["All next steps", "Upload JSTs (1)", "Create articulations and apply credit (2)", "Transcribe credit (1)", "On track (1)", "Not known (1)"]), opts.join(" | "));
check("no filter is on at the start of a visit", sel.value === "" && rows().length === 6);
sel.value = "apply"; sel.dispatchEvent(new w.Event("change"));
check("choosing a step narrows the table and the totals follow", names().join() === "Apply College,Apply Two College" && d.querySelector(".ca-applied-rate-total").textContent.trim() === "10%", names().join());
sel.value = ""; sel.dispatchEvent(new w.Event("change"));
check("All next steps shows every college again", rows().length === 6);
const order0 = names().join();
th.click();
check("first click: highest rate first, the row with no rate last", names()[0] === "Track College" && names()[5] === "Dash College", names().join());
th.click();
check("second click: lowest rate first, the row with no rate still last", names()[0].indexOf("Apply") === 0 && names()[5] === "Dash College", names().join());
th.click();
check("third click: no sort, the data's own order", th.getAttribute("aria-sort") === "none", th.getAttribute("aria-sort") + " " + names().join() + " vs " + order0);
let csv = null; const RealBlob = w.Blob;
w.Blob = function (parts, o) { csv = parts.join(""); return new RealBlob(parts, o); };
w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {};
d.getElementById("exportExcelBtn").click();
const hdr = (csv || "").split("\n")[0];
check("the export carries Eligible Units, Applied Rate % and Next step", /Eligible Units,Applied Rate %,Next step/.test(hdr)
  && (csv || "").split("\n").some(l => /Apply College/.test(l) && /,1000,10,Create articulations and apply credit,/.test(l)), hdr);
const w2 = load(DATA.map(r => { const c = Object.assign({}, r); delete c.map_eligible_units; delete c.map_applied_units; return c; })), d2 = w2.document;
check("data with no eligible units: no column, no filter, no extra cell", !d2.getElementById("caAppliedRateHeader") && !d2.getElementById("caNextStepFilter")
  && !d2.querySelector(".ca-applied-rate-cell") && span(d2.querySelector("thead tr")) === span(d2.querySelector("#collegeTableBody tr")));
let pass = 0;
results.forEach(([n, ok, det]) => { if (ok) pass++; console.log((ok ? "  ok   " : "  FAIL ") + n + (ok || det == null ? "" : "  [" + det + "]")); });
console.log(pass + "/" + results.length + " assertions passed");
process.exit(pass === results.length ? 0 : 1);
