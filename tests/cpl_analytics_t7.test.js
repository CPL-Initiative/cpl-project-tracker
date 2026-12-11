// cpl_analytics_tables.js and path_chart.js — the student-first CPL Analytics
// tables and the one combined Path to 2030 chart (t7, Sam approved 2026-12-10).
//
// Guards:
// - every column header of a t7 card becomes a sort <button>, with aria-sort on
//   its <th>; sorting keeps the extra rows and the total row pinned last, reads
//   "<10" as a number just under 10 and a dash as the lowest, and walks the
//   six-column "Not on file yet" span;
// - every column gets a resize grip (role separator, keyboard arrows) and a
//   <col>, under table-layout fixed; init runs once;
// - the CSS is injected once and holds no raw hex;
// - path_chart.js replaces the two canvases with one chart built only from
//   window.CPL_PATH_D: both Total paths and both goal lines are drawn, the plan
//   toggle is two buttons with aria-pressed and switches the track lines and the
//   year-by-year rows, "Show the numbers" and "Calculation and source" open on
//   click (aria-expanded), and the header figures come from the series;
// - no "looks like an error" footnote: the generator fixes the series, the chart
//   only draws them;
// - without the series, the canvases stay.
// jsdom has no layout, so widths and the look are for the browser and `npm run a11y`.
//
// Run from repo root: `npm test` (or `node tests/cpl_analytics_t7.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const TABLES = fs.readFileSync("cpl_analytics_tables.js", "utf8");
const CHART = fs.readFileSync("path_chart.js", "utf8");
const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function block(label, fn) {
  try { fn(); } catch (e) { check(label + " — threw: " + (e && e.message), false); }
}

const CARD = `
<div class="exhibit-card exhibit-card-t7" id="exhibit-by-cpl-type"><div class="exhibit-card-body"><table class="exhibit-table"><thead>
<tr class="t7-groups"><th class="t7-grp" colspan="1"></th><th class="t7-grp" colspan="3">Applied</th><th class="t7-grp" colspan="3">Transcribed</th><th class="t7-grp" colspan="2">Articulations</th></tr>
<tr class="t7-cols"><th class="exhibit-th-name">CPL Type</th><th class="exhibit-th-num">Students</th><th>Units</th><th>Per student</th><th>Students</th><th>Units</th><th>Per student</th><th>Credit Recs</th><th>Share</th></tr>
</thead><tbody>
<tr><td class="exhibit-cell-name">Military</td><td>29,539</td><td>154,773</td><td>5.2</td><td>2,756</td><td>16,259</td><td>5.9</td><td>164</td><td>0.9%</td></tr>
<tr><td class="exhibit-cell-name">Other</td><td>&lt;10</td><td>—</td><td>—</td><td>&lt;10</td><td>—</td><td>—</td><td>104</td><td>0.6%</td></tr>
<tr><td class="exhibit-cell-name">Portfolio Review</td><td>580</td><td>14,482</td><td>25.0</td><td>122</td><td>1,554</td><td>12.7</td><td>473</td><td>2.7%</td></tr>
<tr><td class="exhibit-cell-name">Credit By Exam</td><td>—</td><td>—</td><td>—</td><td>13,046</td><td>50,046</td><td>3.8</td><td>2,537</td><td>14.2%</td></tr>
<tr class="t7-extra-row"><td class="exhibit-cell-name">More than one type</td><td>1,428</td><td>23,190</td><td>16.2</td><td>1,331</td><td>22,021</td><td>16.5</td><td>—</td><td>—</td></tr>
<tr class="exhibit-total-row"><td>Total</td><td>51,186</td><td>314,793</td><td>6.1</td><td>20,653</td><td>119,785</td><td>5.8</td><td>17,814</td><td>100%</td></tr>
</tbody></table></div></div>
<div class="exhibit-card exhibit-card-t7" id="exhibit-top-50"><div class="exhibit-card-body"><table class="exhibit-table"><thead>
<tr class="t7-groups"><th colspan="2"></th><th colspan="3">Applied</th><th colspan="3">Transcribed</th><th colspan="1">Articulations</th></tr>
<tr class="t7-cols"><th>#</th><th class="exhibit-th-name">Exhibit Title</th><th>Students</th><th>Units</th><th>Per student</th><th>Students</th><th>Units</th><th>Per student</th><th>Credit Recs</th></tr>
</thead><tbody>
<tr><td>1</td><td class="exhibit-cell-name">AP Biology</td><td class="t7-nof" colspan="6">Not on file yet: exhibit is not on the student record</td><td>160</td></tr>
<tr><td>2</td><td class="exhibit-cell-name">AP Calculus</td><td class="t7-nof" colspan="6">Not on file yet: exhibit is not on the student record</td><td>300</td></tr>
</tbody></table></div></div>`;

function names(doc, id) {
  return [...doc.querySelectorAll("#" + id + " tbody tr")].map(r => r.cells[0].textContent.trim());
}

block("tables", () => {
  const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body>${CARD}</body></html>`, { runScripts: "outside-only" });
  const w = dom.window, d = w.document;
  w.eval(TABLES);
  w.CPL_T7_TABLES.init();   // jsdom's readyState can still read "loading" here
  const ths = d.querySelectorAll("#exhibit-by-cpl-type tr.t7-cols th");
  check("every header is a sort button", [...ths].every(th => th.querySelector("button.t7-sort")));
  check("every header has a resize grip a keyboard reaches",
    [...ths].every(th => { const g = th.querySelector(".t7-grip"); return g && g.getAttribute("role") === "separator" && g.tabIndex === 0; }));
  check("every header is scope col", [...ths].every(th => th.getAttribute("scope") === "col"));
  const tbl = d.querySelector("#exhibit-by-cpl-type table");
  check("a col per column, layout fixed", tbl.querySelectorAll("colgroup col").length === ths.length && tbl.style.tableLayout === "fixed");
  const css = d.getElementById("cpl-t7-tables-css");
  check("the CSS is injected once", d.querySelectorAll("#cpl-t7-tables-css").length === 1);
  check("the CSS holds no raw hex", css && !/#[0-9a-fA-F]{3,8}\b/.test(css.textContent));
  w.CPL_T7_TABLES.init();
  check("init twice adds nothing", d.querySelectorAll("#exhibit-by-cpl-type button.t7-sort").length === ths.length
    && d.querySelectorAll("#cpl-t7-tables-css").length === 1);

  const sApplied = ths[1].querySelector("button");
  sApplied.click();
  check("first click sorts high to low and says so", ths[1].getAttribute("aria-sort") === "descending");
  check("high to low: numbers first, <10 next, a dash last; extra and total pinned",
    JSON.stringify(names(d, "exhibit-by-cpl-type")) === JSON.stringify(["Military", "Portfolio Review", "Other", "Credit By Exam", "More than one type", "Total"]));
  sApplied.click();
  check("second click sorts low to high", ths[1].getAttribute("aria-sort") === "ascending"
    && JSON.stringify(names(d, "exhibit-by-cpl-type")) === JSON.stringify(["Credit By Exam", "Other", "Portfolio Review", "Military", "More than one type", "Total"]));
  ths[0].querySelector("button").click();
  check("a text column sorts as words, and only one header carries aria-sort",
    names(d, "exhibit-by-cpl-type")[0] === "Portfolio Review" && d.querySelectorAll("#exhibit-by-cpl-type th[aria-sort]").length === 1);
  const k = w.CPL_T7_TABLES.sortKey;
  check("sortKey: <10 sits just under 10, a dash lowest, 12.5% a number", k("<10").n === 9.5 && k("—").n === -Infinity && k("12.5%").n === 12.5);

  const t50 = d.querySelectorAll("#exhibit-top-50 tr.t7-cols th");
  t50[8].querySelector("button").click();
  check("sorting walks the six-column Not on file yet span", names(d, "exhibit-top-50")[0] === "2");
  const col = d.querySelectorAll("#exhibit-by-cpl-type col")[2];
  const before = parseInt(col.style.width, 10);
  ths[2].querySelector(".t7-grip").dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  check("the arrow key widens the column", parseInt(col.style.width, 10) === before + 16);
  // npm run a11y, 2026-12-11: a focusable separator needs aria-valuenow (axe
  // aria-required-attr), and each sort word is a 24px target (WCAG 2.5.8).
  const grip = ths[2].querySelector(".t7-grip");
  check("each grip carries its column's width as aria-valuenow, kept current",
    grip.getAttribute("aria-valuenow") === String(before + 16)
    && [...d.querySelectorAll(".t7-grip")].every(g => /^\d+$/.test(g.getAttribute("aria-valuenow") || ""))
    && grip.getAttribute("aria-valuemin") === "48" && grip.getAttribute("aria-valuemax") === "1200");
  const t7css = d.getElementById("cpl-t7-tables-css").textContent;
  check("a sort word is at least 24px tall and wide", /button\.t7-sort \{[^}]*min-height: 24px; min-width: 24px;/.test(t7css));
});

const D = {
  goal: { total: [[2024, 17625], [2025, 38000], [2026, 62820], [2027, 80454], [2028, 127805], [2029, 180155], [2030, 230006]],
    military: [[2024, 8248], [2025, 18500], [2026, 34061], [2030, 70000]],
    workforce: [[2024, 9181], [2025, 19200], [2026, 28883], [2030, 160000]],
    apprentice: [[2024, 196], [2025, 300], [2026, 970], [2030, 1000]], target: 250000 },
  stretch: { total: [[2024, 17625], [2025, 38000], [2026, 62820], [2027, 145954], [2028, 246305], [2029, 364655], [2030, 460006]],
    military: [[2024, 8248], [2025, 18500], [2026, 34061], [2030, 100000]],
    workforce: [[2024, 9181], [2025, 19200], [2026, 28883], [2030, 360000]],
    apprentice: [[2024, 196], [2025, 300], [2026, 970], [2030, 2000]], target: 500000 },
  currentYear: 2026,
};
const MOUNT = `<div id="wrap"><div style="margin:2rem 0"><h2>CPL Workplan Progress — Path to 2030</h2><div><div><canvas id="goalChart"></canvas></div><div><canvas id="stretchChart"></canvas></div></div></div></div>`;

block("chart", () => {
  const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body>${MOUNT}</body></html>`, { runScripts: "outside-only" });
  const w = dom.window, d = w.document;
  w.CPL_PATH_D = D;
  w.eval(CHART);
  if (!d.getElementById("cplPathChart")) w.CPL_PATH_CHART.init();
  const el = d.getElementById("cplPathChart");
  check("one chart replaces the two canvases", el && !d.getElementById("goalChart") && !d.getElementById("stretchChart"));
  const txt = el.textContent;
  check("both Total paths are labeled at their ends", /Goal path 230K/.test(txt) && /Stretch path 460K/.test(txt));
  check("both goal lines come from the series' targets", /Goal 250K/.test(txt) && /Stretch 500K/.test(txt));
  check("header figures: today, since last year, needed each year for each plan",
    /62,820students today/.test(txt) && /\+24,820since 2025/.test(txt) && /46,795needed each year for the goal/.test(txt) && /109,295needed each year for the stretch/.test(txt));
  check("the change since last year carries the up class", el.querySelector("b.cpl-path-up").textContent === "+24,820");
  const plan = [...el.querySelectorAll(".cpl-path-plan button")];
  check("the plan toggle is two buttons, Goal pressed", plan.length === 2 && plan[0].getAttribute("aria-pressed") === "true" && plan[1].getAttribute("aria-pressed") === "false");
  check("goal plan: goal track lines", /Workforce 160K/.test(el.querySelector(".cpl-path-svg").textContent));
  plan[1].click();
  check("stretch plan: the stretch track lines, and the buttons say so",
    /Workforce 360K/.test(el.querySelector(".cpl-path-svg").textContent) && plan[1].getAttribute("aria-pressed") === "true" && plan[0].getAttribute("aria-pressed") === "false");
  check("both Total paths stay with either plan", /Goal path 230K/.test(el.textContent) && /Stretch path 460K/.test(el.textContent));
  const shown = [...el.querySelectorAll("#cplPathVals tr.cpl-path-plan-row")].filter(r => !r.classList.contains("cpl-path-hide")).map(r => r.getAttribute("data-plan"));
  check("the year-by-year track rows follow the plan", shown.length === 3 && shown.every(p => p === "stretch"));
  check("the year-by-year table carries both Total paths", /Goal path, total/.test(el.querySelector("#cplPathVals").textContent) && /Stretch path, total/.test(el.querySelector("#cplPathVals").textContent));
  const [nums, calc] = el.querySelectorAll("[data-open]");
  check("Show the numbers and Calculation and source are words that open on click",
    nums.textContent === "Show the numbers" && calc.textContent === "Calculation and source");
  nums.click(); calc.click();
  check("they open and say so", d.getElementById("cplPathVals").classList.contains("open") && nums.getAttribute("aria-expanded") === "true"
    && d.getElementById("cplPathCalc").classList.contains("open") && calc.getAttribute("aria-expanded") === "true");
  const tot = el.querySelector('.cpl-path-legend button[data-k="total"]');
  tot.click();
  check("a legend button hides a line and says so", tot.getAttribute("aria-pressed") === "false" && !/Goal path/.test(el.querySelector(".cpl-path-svg").textContent));
  check("no error footnote", !/error|look like|looks like/i.test(el.querySelector(".cpl-path-notes").textContent));
  const css = d.getElementById("cpl-path-chart-css");
  check("the chart CSS holds no raw hex", css && !/#[0-9a-fA-F]{3,8}\b/.test(css.textContent));
  check("the SVG strokes and fills are tokens", !/#[0-9a-fA-F]{6}/.test(el.querySelector(".cpl-path-svg").innerHTML));
  check("init again draws nothing new", w.CPL_PATH_CHART.init() === null && d.querySelectorAll("#cplPathChart").length === 1);
  check("figures(): needed each year is the target less today, over the years left",
    w.CPL_PATH_CHART.figures(D).needGoal === Math.round((250000 - 62820) / 4));
});

block("chart without series", () => {
  const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body>${MOUNT}</body></html>`, { runScripts: "outside-only" });
  dom.window.eval(CHART);
  dom.window.CPL_PATH_CHART.init();
  check("without the series the canvases stay", !!dom.window.document.getElementById("goalChart") && !dom.window.document.getElementById("cplPathChart"));
});

// The generator side (tests/cpl_analytics_t7_test.py) runs here, so `npm test` executes it.
block("python checks", () => {
  const run = require("child_process").spawnSync("python3", ["tests/cpl_analytics_t7_test.py"], { encoding: "utf8" });
  const py = (run.stdout || "").split("\n").map(l => /^(PASS|FAIL)  (.*)$/.exec(l)).filter(Boolean);
  py.forEach(m => check("py: " + m[2], m[1] === "PASS"));
  check("py: the python checks ran and exited clean", run.status === 0 && py.length > 0);
  if (run.status !== 0) console.log((run.stderr || "").slice(-2000));
});

let fails = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS  " : "FAIL  ") + n); if (!ok) fails++; }
console.log(`\n${results.length - fails}/${results.length} assertions passed`);
process.exit(fails ? 1 : 0);
