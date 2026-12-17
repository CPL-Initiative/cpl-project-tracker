// college_activity.js — stars four and five and the star tables (Sam, 2026-12-16; S825).
//
// Guards:
// - star four is four of five doors open at the cut scores; the license door is not measured yet, so its count never
//   opens a door, and a college that would need it reads "Not measured", never "Not yet";
// - star five is star four plus credit transcribed through two or more doors and 100+ units;
// - the star column counts the three goals plus four and five, so a college can show five stars;
// - a college with no star_doors row (no MAP student records) says so instead of reading 0;
// - the rules table names each star's cut score and how many colleges earn it today;
// - the college table lists every college with "N of 5";
// - without any star_doors data, stars four and five read "Not measured" and the column keeps three.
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
const cells = {};
d.querySelectorAll("#collegeTableBody tr").forEach(tr => {
  const name = Array.from(tr.cells).map(c => c.textContent.trim()).find(t => /College$/.test(t));
  const c = tr.querySelector(".ca-goal-stars-cell");
  if (name && c) cells[name] = c;
});
check("five stars for Five College", cells["Five College"] && cells["Five College"].dataset.goals === "5", cells["Five College"] && cells["Five College"].dataset.goals);
check("four stars for Four College (no transcribed second door)", cells["Four College"] && cells["Four College"].dataset.goals === "4");
check("license count never opens a door: Unread College is not measured, not met", cells["Unread College"] && cells["Unread College"].dataset.goals === "3"
  && /Star four not measured/.test(cells["Unread College"].title), cells["Unread College"] && cells["Unread College"].title);
check("Two Doors College reads not yet", /Star four not yet/.test(cells["Two Doors College"].title));
check("No Records College says no MAP student records", /no MAP student records/.test(cells["No Records College"].title));
const sec = d.getElementById("caStarTables");
check("star tables render", !!sec);
const today = n => (sec.querySelector('.ca-star-today[data-star="' + n + '"]') || {}).textContent;
check("star four: 3 met, 2 not measured", today(4) === "3 (2 not measured)", today(4));
check("star five: 1 met, the no-records college not measured", /^1 \(3 not measured\)/.test(today(5)), today(5));
const rows = Array.from(sec.querySelectorAll(".ca-star-colleges tbody tr")).map(tr => tr.textContent);
check("every college listed", rows.length === DATA.length, rows.length);
check("sorted by stars, Five College first with 5 of 5", /Five College5 of 5/.test(rows[0]), rows[0]);
check("no-records college says so", rows.some(t => /No Records College.*No MAP student records/.test(t)));
const eo = Array.from(sec.querySelectorAll(".ca-star-colleges tbody tr")).find(tr => /Exhibits Only College/.test(tr.textContent));
const eoCells = eo ? Array.from(eo.cells).map(c => c.textContent) : [];
check("no_records: star four still reads from the exhibit doors", eoCells[5] === "Met", eoCells);
check("no_records: star five says no MAP student records, never Not yet", eoCells[6] === "No MAP student records", eoCells);
check("no_records: units by door say no MAP student records, never 0", eoCells[8] === "No MAP student records", eoCells);
check("no_records: the hover says so and shows no 0 units", /star five: no MAP student records/.test(cells["Exhibits Only College"].title)
  && !/0 units/.test(cells["Exhibits Only College"].title), cells["Exhibits Only College"] && cells["Exhibits Only College"].title);
check("no_records: four stars (three goals plus star four)", cells["Exhibits Only College"].dataset.goals === "4");
check("headers carry scope", Array.from(sec.querySelectorAll("th")).every(th => th.getAttribute("scope")));
check("star tables sit after the legend row", d.getElementById("caStarLegend").parentElement.nextElementSibling === sec);

const w2 = load(DATA.map(r => { const c = Object.assign({}, r); delete c.star_doors; return c; }));
const sec2 = w2.document.getElementById("caStarTables");
check("no door data: star four reads not measured", (sec2.querySelector('.ca-star-today[data-star="4"]') || {}).textContent === "Not measured");
check("no door data: the column tops out at three", Array.from(w2.document.querySelectorAll(".ca-goal-stars-cell")).every(c => +c.dataset.goals <= 3));

let fail = 0;
for (const [n, ok, det] of results) { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "  -> " + det)); if (!ok) fail++; }
if (fail) { console.error(fail + " failed"); process.exit(1); }
