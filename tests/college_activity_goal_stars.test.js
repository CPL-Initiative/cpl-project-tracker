// college_activity.js — the goal stars (2026-12-16): one star per Veteran Sprint goal a college has met.
//
// Guards:
// - the star column draws 0 to 3 of the column's own star mark, one per goal met, and each cell says in words
//   (title and aria-label) what is met, what is not yet and where the college is now;
// - Goal 3 is transcribed over MAP's eligible units against the bar; 24.6% is not 25%; a row without the units
//   reads "Not measured" and its stars count only what is measured;
// - Goal 2 is the page's own "Course only" standing, so a course-and-area default earns no star;
// - a page built before that day gets the Goals met filter made by the script, with counts from the data;
//   a pick narrows the table, the first option clears it, and a visit starts with no pick;
// - the star header sorts by the number of goals met, in three clicks;
// - the totals row's hover counts the colleges at three, two and one;
// - the legend and the header's hover explain the three goals;
// - the export carries Goals met, one column per goal and Credit delivered %;
// - without JST data the column keeps its older star: no goal cell, no filter, no goal columns.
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
const COURSE = { default_credit_units: 3, default_credit_status: "set_up", no_default_credit: false, default_spec_units: 3, default_spec_course: 3 };
const COMBO = { default_credit_units: 6, default_credit_status: "set_up", no_default_credit: false, default_spec_units: 6, default_spec_course: 3, default_spec_area: 3 };
const NOT = { default_credit_units: 0, default_credit_status: "none", no_default_credit: true };
const units = (t, e) => ({ map_eligible_units: e || 1000, map_applied_units: 500, map_transcribed_units: t });
const DATA = [
  rec(Object.assign({ college: "Zero College", vets: 100, jst: 40, jst_rate: 40, vstar: false }, NOT, units(0))),
  rec(Object.assign({ college: "Two College" }, COURSE, units(70))),
  rec(Object.assign({ college: "Three College" }, COURSE, units(300))),
  rec(Object.assign({ college: "One College" }, COMBO, units(100))),
  rec(Object.assign({ college: "Near College" }, COMBO, units(246))),
  rec(Object.assign({ college: "Unread College" }, COURSE)),
];
const page = `<!DOCTYPE html><html><body><div style="grid-column:1/-1;">
  <table id="collegeActivityTable"><thead><tr>
    <th data-sort="tier">Tier <span class="sort-indicator"></span></th><th data-sort="vstar" title="Veteran Star">Star <span class="sort-indicator"></span></th>
    <th data-sort="college">College <span class="sort-indicator"></span></th><th data-sort="students">Students <span class="sort-indicator"></span></th>
    <th id="caVetsJstHeader" data-sort="jst_rate">Vets / JST <span class="sort-indicator"></span></th>
    <th data-sort="default_credit">Default military credit <span class="sort-indicator"></span></th>
    <th data-sort="working_adults">Working</th><th data-sort="apprentices">Apprentices</th><th data-sort="eligible_units">Applied units</th>
    <th data-sort="transcribed_units">Transcribed units</th><th data-sort="exhibits">Exhibits</th><th data-sort="credit_recs">Credit Recs</th>
    <th data-sort="disciplines">Disciplines</th><th data-sort="savings">Savings</th><th data-sort="year_impact">20-Yr Impact</th>
    <th style="text-align:center;">Trans. Rate</th><th>Criteria</th><th data-sort="last_activity_days">Last Activity</th>
  </tr></thead><tbody id="collegeTableBody"></tbody><tfoot id="collegeTotalsRow"></tfoot></table>
  <span id="caStarLegend">Veteran Star</span><input id="collegeSearchBox" /><select id="tierFilter"><option value="">all</option></select>
  <select id="caDistrictFilter"><option value="">all</option></select>
  <select id="caDisciplineFilter" style="padding:0.35rem 0.3rem;"><option value="">all</option></select>
  <button id="exportExcelBtn"></button><button id="caCustomReportBtn"></button></div></body></html>`;
function load(data, hasJst) {
  const dom = new JSDOM(page, { runScripts: "outside-only", url: "https://example.org/" });
  const w = dom.window;
  w.COLLEGE_ACTIVITY_DATA = data; w.COLLEGE_DISCIPLINE_DETAIL = {}; w.COLLEGE_HAS_JST = hasJst !== false;
  w.eval(src);
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}
const span = el => Array.from(el.children).filter(c => c.style.display !== "none").reduce((n, c) => n + (c.colSpan || 1), 0);
const w = load(DATA), d = w.document;
const rows = () => Array.from(d.querySelectorAll("#collegeTableBody tr"));
const names = () => rows().map(r => r.children[2].textContent.trim());
const cell = name => rows().find(r => r.children[2].textContent.trim() === name).querySelector(".ca-goal-stars-cell");
const stars = name => cell(name).querySelectorAll('.ca-goal-stars [aria-hidden="true"]').length;
const STAR = String.fromCodePoint(11088);

check("one star per goal met: 0, 1, 2 and 3", stars("Zero College") === 0 && stars("One College") === 1 && stars("Two College") === 2 && stars("Three College") === 3,
  ["Zero College", "One College", "Two College", "Three College"].map(stars).join("/"));
check("the mark is the column's own star and nothing else", cell("Three College").textContent === STAR + STAR + STAR && cell("Zero College").textContent === "");
check("the star cell is the second cell and the row still spans the headers", rows()[0].children[1].classList.contains("ca-goal-stars-cell")
  && span(d.querySelector("thead tr")) === span(rows()[0]) && span(rows()[0]) === span(d.querySelector("#collegeTotalsRow tr")));
const two = cell("Two College");
check("two goals in words, with where Goal 3 stands now",
  two.title === "2 of 3 Veteran Sprint goals met: JSTs uploaded; course credit only. Not yet: credit delivered 25% or more (now 7%)." , two.title);
check("the words are on the title and on an aria-label", two.querySelector(".ca-goal-stars").getAttribute("aria-label") === two.title
  && two.querySelector(".ca-goal-stars").getAttribute("role") === "img" && two.getAttribute("data-goals") === "2");
check("three goals in words", cell("Three College").title === "3 of 3 Veteran Sprint goals met: JSTs uploaded; course credit only; credit delivered 25% or more.", cell("Three College").title);
check("no goals in words, each with where the college is now", cell("Zero College").title
  === "0 of 3 Veteran Sprint goals met. Not yet: JSTs uploaded for 75% of reported veterans (now 40%); course credit only as the default for basic training (now not set up yet); credit delivered 25% or more (now 0%).",
  cell("Zero College").title);
check("a cell with no star still carries its words for a screen reader", cell("Zero College").querySelector(".ca-goal-stars").getAttribute("aria-label") === cell("Zero College").title);
check("a course-and-area default earns no Goal 2 star", stars("One College") === 1 && /Not yet: course credit only as the default for basic training \(now course and area\)/.test(cell("One College").title), cell("One College").title);
check("24.6% delivered is under the bar and reads 24%, never 25%", stars("Near College") === 1 && /credit delivered 25% or more \(now 24%\)/.test(cell("Near College").title), cell("Near College").title);
check("no MAP units: Goal 3 is not measured, and the stars count what is measured", stars("Unread College") === 2
  && cell("Unread College").title === "2 of 3 Veteran Sprint goals met: JSTs uploaded; course credit only. Not measured: credit delivered 25% or more.", cell("Unread College").title);

const sel = d.getElementById("caGoalsFilter");
const opts = sel ? Array.from(sel.options).map(o => o.textContent) : [];
check("an older page gets the Goals met filter, after the Next step filter", sel && sel.tagName === "SELECT" && sel.previousElementSibling.id === "caNextStepFilter"
  && sel.getAttribute("aria-label") === "Filter by Veteran Sprint goals met");
check("the options carry counts from the data", JSON.stringify(opts) === JSON.stringify(["Goals met: all colleges", "All three goals (1)", "Two goals (2)", "One goal (2)", "No goals yet (1)",
  "Goal 1 met: JSTs uploaded for 75% of reported veterans (5)", "Goal 2 met: course credit only as the default for basic training (3)", "Goal 3 met: credit delivered 25% or more (1)"]), opts.join(" | "));
check("a visit starts with no pick", sel.value === "" && rows().length === 6);
const pick = v => { sel.value = v; sel.dispatchEvent(new w.Event("change")); };
pick("n2");
check("Two goals narrows the table", names().slice().sort().join() === "Two College,Unread College", names().join());
pick("delivered");
check("Goal 3 met shows only the colleges at the bar", names().join() === "Three College", names().join());
pick("n0");
check("No goals yet", names().join() === "Zero College", names().join());
pick("");
check("the first option shows every college again", rows().length === 6);
check("nothing is stored for the next visit", w.localStorage.length === 0 && w.sessionStorage.length === 0);

const th = d.querySelector('th[data-sort="vstar"]');
th.click();
const counts = () => rows().map(r => r.querySelector(".ca-goal-stars-cell").getAttribute("data-goals")).join("");
check("first click on the star header: most goals first", counts() === "322110" && th.getAttribute("aria-sort") === "descending", counts());
th.click();
check("second click: fewest goals first", counts() === "011223" && th.getAttribute("aria-sort") === "ascending", counts());
th.click();
check("third click: no sort, the data's own order", th.getAttribute("aria-sort") === "none" && names()[0] === "Zero College" && names()[5] === "Unread College", names().join());

const tot = d.querySelector(".ca-goal-stars-total");
check("the totals row's hover counts the colleges at three, two and one", tot && tot.title === "1 at three goals, 2 at two, 2 at one, for the colleges shown", tot && tot.title);
pick("jst");
check("the totals hover follows the filter", d.querySelector(".ca-goal-stars-total").title === "1 at three goals, 2 at two, 2 at one, for the colleges shown" && rows().length === 5);
pick("");
const legend = d.getElementById("caStarLegend").textContent;
check("the legend explains the three stars in plain words", /^One star for each Veteran Sprint goal a college has met\. Goal 1: JSTs uploaded for 75% of reported veterans\. Goal 2: course credit only as the default for basic training\. Goal 3: credit delivered 25% or more\./.test(legend)
  && /transcribed, out of the units MAP counts its students as eligible for/.test(legend), legend);
check("the star header's hover names the three goals", /Goal 1: .*Goal 2: .*Goal 3: /.test(th.title) && th.getAttribute("scope") === "col", th.title);
const m = src.match(/const GOAL_DELIVERED_BAR = (\d+);/);
check("the Goal 3 bar is one named constant, and the words are built from it", m && m[1] === "25" && !/'credit delivered 25%/.test(src));
check("no internal name is rendered and no raw hex is added", !/Sky|COBIx/.test(legend + th.title + opts.join("")) && !/#[0-9a-fA-F]{6}\b/.test(src.slice(src.indexOf("GOAL_JST_BAR"), src.indexOf("GOAL_FILTER_LABEL"))));

let csv = null; const RealBlob = w.Blob;
w.Blob = function (parts, o) { csv = parts.join(""); return new RealBlob(parts, o); };
w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {};
d.getElementById("exportExcelBtn").click();
const lines = (csv || "").split("\n"), hdr = lines[0].split(",");
const col = (name, h) => { const l = lines.find(x => x.indexOf(name) >= 0).split(","); return l[hdr.indexOf(h)]; };
check("the export carries the goal columns", /Goals met,Goal 1 JSTs uploaded,Goal 2 course credit only,Goal 3 credit delivered,Credit delivered %/.test(lines[0]), lines[0]);
check("the export's values: count, Yes or blank, and the percent", col("Two College", "Goals met") === "2" && col("Two College", "Goal 1 JSTs uploaded") === "Yes"
  && col("Two College", "Goal 2 course credit only") === "Yes" && col("Two College", "Goal 3 credit delivered") === "" && col("Two College", "Credit delivered %") === "7"
  && col("Three College", "Goal 3 credit delivered") === "Yes" && col("Near College", "Credit delivered %") === "24.6"
  && col("Unread College", "Credit delivered %") === "" && col("Zero College", "Goals met") === "0");

// Data from before the generator change: no transcribed units on any row.
const w2 = load(DATA.map(r => { const c = Object.assign({}, r); delete c.map_transcribed_units; return c; })), d2 = w2.document;
const c2 = Array.from(d2.querySelectorAll(".ca-goal-stars-cell"));
check("data with no transcribed units: Goal 3 not measured everywhere, no college at three", c2.length === 6 && c2.every(c => /Not measured: credit delivered 25% or more\./.test(c.title))
  && c2.every(c => c.getAttribute("data-goals") !== "3") && /All three goals \(0\)/.test(d2.getElementById("caGoalsFilter").textContent));

// Without JST data the column keeps its older star.
const w3 = load(DATA.map(r => Object.assign({}, r, { criteria_met: r.college === "Three College" ? 2 : 0 })), false), d3 = w3.document;
const r3 = Array.from(d3.querySelectorAll("#collegeTableBody tr"));
const three3 = r3.find(r => /Three College/.test(r.textContent));
check("no JST data: the older star, no goal cell, no Goals met filter", !d3.querySelector(".ca-goal-stars-cell") && !d3.getElementById("caGoalsFilter")
  && r3.filter(r => r.textContent.indexOf(STAR) >= 0).length === 1 && /MAP Star College/.test(three3.innerHTML)
  && /MAP Star College/.test(d3.getElementById("caStarLegend").textContent));

let pass = 0;
results.forEach(([n, ok, det]) => { if (ok) pass++; console.log((ok ? "  ok   " : "  FAIL ") + n + (ok || det == null ? "" : "  [" + det + "]")); });
console.log(pass + "/" + results.length + " assertions passed");
process.exit(pass === results.length ? 0 : 1);
