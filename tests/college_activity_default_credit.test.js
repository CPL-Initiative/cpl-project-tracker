// college_activity.js — the "Default military credit" column and the default credit
// filter of the College Activity table (dash source fix 2, Sam 2026-12-06; column,
// Sam 2026-12-10; the standing as a combination, the dropdown, no District column,
// no chips and the blue title, Sam 2026-12-16).
//
// The page here is one built BEFORE 2026-12-16: it still carries #caNoDefaultChip in
// its own row, a District header, a gold title with no id and no default credit
// select. The script has to put all of that right when it starts, because the live
// page keeps its old markup until the next dashboard run.
//
// Guards:
// - the column reads "Not set up yet" only on a row whose no_default_credit is true
//   AND whose default_credit_units is a number (the stale-row guard); the default
//   itself for default_credit_status set_up and not flagged, whole in the title for
//   a hover, and "Set up" only where the record carries no units; a dash, with
//   "Not known" for a screen reader, otherwise;
// - the standing is the combination of kinds with units: "Course only" is the one
//   standing that meets Veteran Sprint Goal 2, and a default that mixes course with
//   area or elective is NOT course only and its hover never says Goal 2 is met;
// - no chip id is left after load, nor the row that held the chip;
// - no District header or cell, and the totals row spans as many columns as a data
//   row, counting colspans; the export still carries District;
// - the dropdown sits right after the discipline filter, drawn like it, with "All
//   default credit" first and one option per combination the data holds, each with
//   its count, course only first; choosing one narrows the table, All clears it,
//   it combines with the search box, and nothing is stored;
// - the totals row counts course only, other defaults and not set up yet, from the
//   rows shown;
// - the first click on the column header sorts "Not set up yet" first;
// - the export carries the column and the standing in the same words (CSV here: the
//   Excel library is not loaded), and the file name carries the chosen option;
// - the title is seal blue;
// - every visible column gets a resize grip, and a hidden Vets / JST header gets no
//   col, so the cols after it stay aligned;
// - the template has the select, no chips, no District header, the header
//   (scope="col") and a footnote that names no college, and the generator's
//   algo-panel marker still matches.
// jsdom has no layout, so contrast, the no-jump scroll and the column widths are
// for `npm run a11y` and the browser.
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
  rec({ college: "Kinds College", jst: 300, default_credit_status: "set_up", default_credit_units: 900, no_default_credit: false,
        default_spec_units: 4, default_spec_area: 3, default_spec_course: 1 }),
  rec({ college: "Elective College", jst: 200, default_credit_status: "set_up", default_credit_units: 600, no_default_credit: false,
        default_spec_units: 6, default_spec_elective: 6 }),
  rec({ college: "Named College", jst: 100, default_credit_status: "set_up", default_credit_units: 500, no_default_credit: false,
        default_spec_units: 5, default_spec_course: 5,
        default_credit_detail: [{ name: "HEAL 100", units: 3, kind: "course" }, { name: "PE 100", units: 2, kind: "course" }] }),
  rec({ college: "Three College", jst: 90, default_credit_status: "set_up", default_credit_units: 500, no_default_credit: false,
        default_spec_units: 8, default_credit_detail: [{ name: "HEAL 100", units: 3, kind: "course" },
          { name: "PE 100", units: 2, kind: "course" }, { name: "Area E", units: 3, kind: "area" }] }),
  rec({ college: "Twice College", jst: 80, default_credit_status: "set_up", default_credit_units: 500, no_default_credit: false,
        default_spec_units: 5, default_credit_detail: [{ name: "Fitness & Wellness", units: 1, kind: "course" },
          { name: "Fitness & Wellness", units: 1, kind: "course" }, { name: null, units: 3, kind: "area" }] }),
  rec({ college: "Untitled College", jst: 70, default_credit_status: "set_up", default_credit_units: 500, no_default_credit: false,
        default_spec_units: 6, default_spec_elective: 6, default_credit_detail: [{ name: null, units: 6, kind: "elective" }] }),
  rec({ college: "Markup College", jst: 60, default_credit_status: "set_up", default_credit_units: 500, no_default_credit: false,
        default_spec_units: 1, default_credit_detail: [{ name: 'A <b>"x"</b>', units: 1, kind: "course" }] }),
  rec({ college: "Area College", jst: 45, default_credit_status: "set_up", default_credit_units: 500, no_default_credit: false,
        default_spec_units: 3, default_spec_area: 3 }),
  rec({ college: "Both College", jst: 44, default_credit_status: "set_up", default_credit_units: 500, no_default_credit: false,
        default_spec_units: 6, default_spec_area: 3, default_spec_elective: 3 }),
  rec({ college: "Full College", jst: 43, default_credit_status: "set_up", default_credit_units: 500, no_default_credit: false,
        default_spec_units: 7, default_spec_course: 3, default_spec_area: 2, default_spec_elective: 2 }),
  rec({ college: "Unknown College", jst: 40, default_credit_status: "unknown", default_credit_units: 0, no_default_credit: false }),
  rec({ college: "Held College", jst: 50, no_default_credit: true }),            // flag without units: the hold
  rec({ college: "Stale College", jst: 60 }),                                   // no fields at all: the hold
];

const HTML = `<!DOCTYPE html><html><body>
 <div style="grid-column:1/-1;">
  <div><span style="color:var(--mustard-text);">
    College Activity
  </span><span>As of today</span></div>
  <table id="collegeActivityTable">
    <thead><tr>
      <th data-sort="tier">Tier <span class="sort-indicator"></span></th>
      <th data-sort="vstar">Star <span class="sort-indicator"></span></th>
      <th data-sort="college">College <span class="sort-indicator"></span></th>
      <th data-sort="district">District <span class="sort-indicator"></span></th>
      <th data-sort="students">Students <span class="sort-indicator"></span></th>
      <th id="caVetsJstHeader" data-sort="jst_rate">Vets / JST <span class="sort-indicator"></span></th>
      <th data-sort="default_credit">Default military credit <span class="sort-indicator"></span></th>
    </tr></thead>
    <tbody id="collegeTableBody"></tbody>
    <tfoot><tr id="collegeTotalsRow"></tr></tfoot>
  </table>
  <span id="caStarLegend">Veteran Star</span>
  <input id="collegeSearchBox" />
  <select id="tierFilter"><option value="">all</option></select>
  <select id="caDistrictFilter"><option value="">all</option></select>
  <select id="caDisciplineFilter" style="padding:0.35rem 0.3rem;font-size:0.68rem;border:1px solid var(--border);"><option value="">all</option></select>
  <div id="oldChipRow" style="margin:0 0 0.5rem 0;">
    <!-- Default military credit filter chip (Sam 2026-12-10) -->
    <button type="button" id="caNoDefaultChip" class="ca-no-default-filter" aria-pressed="false">No default credit set up</button>
  </div>
  <button id="exportExcelBtn"></button><button id="exportCSVBtn"></button>
  <button id="exportJSONBtn"></button><button id="caCustomReportBtn"></button>
  <div class="ca-default-credit-note">The words above the table show only the colleges at that standing.</div>
 </div>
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
const cellOf = name => { const r = rowOf(name); return r && r.querySelector(".ca-default-credit-cell"); };
// What a sighted reader sees: the cell's text minus the screen-reader-only words.
const dcOf = name => {
  const c = cellOf(name); if (!c) return null;
  const k = c.cloneNode(true); k.querySelectorAll(".ca-dc-sr").forEach(n => n.remove());
  // On a row with a default, the standing sits above it in its own span: the default is what dcOf reads.
  if (k.querySelector(".ca-dc-default")) k.querySelectorAll(".ca-dc-standing").forEach(n => n.remove());
  return k.textContent.trim();
};
const bodyNames = () => Array.from(window.document.querySelectorAll("#collegeTableBody tr"))
  .map(tr => tr.children[2].textContent.trim());
const CHIP_IDS = ["caNoDefaultChip", "caStandingCourseChip", "caStandingAreaChip", "caStandingLabel", "caNoDefaultClear"];
const sel = window.document.getElementById("caDefaultCreditFilter");
const choose = v => { sel.value = v; sel.dispatchEvent(new window.Event("change")); };
const colSpan = tr => Array.from(tr.children).reduce((n, c) => n + (parseInt(c.getAttribute("colspan"), 10) || 1), 0);
// The standing a sighted reader sees on the row, in words (Sam, 2026-12-16).
const standingOf = name => { const c = cellOf(name); const s = c && c.querySelector(".ca-dc-standing"); return s ? s.textContent.trim() : null; };

check("not set up with JST: column says Not set up yet", dcOf("Grossmont College") === "Not set up yet");
check("set up, BMS rows at 0 units: column says Not set up yet", dcOf("Los Angeles City College") === "Not set up yet");
check("set up with applied default credit (El Camino): column says Set up", dcOf("El Camino College") === "Set up");
check("units by kind: the column shows the default, 3u area, 1u course", dcOf("Kinds College") === "3u area, 1u course");
check("an elective default reads 6u elective", dcOf("Elective College") === "6u elective");
check("MAP's titles: HEAL 100 3u and PE 100 2u", dcOf("Named College") === "HEAL 100 3u and PE 100 2u");
check("three titled rows read a, b and c", dcOf("Three College") === "HEAL 100 3u, PE 100 2u and Area E 3u");
check("the same title and units twice is one phrase, and a row with no title keeps its kind",
  dcOf("Twice College") === "Fitness & Wellness 2 × 1u and 3u area");
check("fallback: detail with no title on any row shows the unit text (6u elective)", dcOf("Untitled College") === "6u elective");
check("fallback: no detail at all shows the unit text", dcOf("Elective College") === "6u elective");
check("a title is escaped in the cell and the hover", cellOf("Markup College").querySelector("b") === null
  && cellOf("Markup College").getAttribute("title").endsWith('Default: A <b>"x"</b> 1u') && dcOf("Markup College") === 'A <b>"x"</b> 1u');
check("the full text is on the cell's title for a hover, and the cell cuts a long one with an ellipsis",
  cellOf("Named College").getAttribute("title") === "Course only: the default gives course credit and nothing else. Veteran Sprint Goal 2 is met. Default: HEAL 100 3u and PE 100 2u"
  && /text-overflow:\s*ellipsis/.test(cellOf("Named College").getAttribute("style")));
check("unknown setup: column shows a dash", dcOf("Unknown College") === "—");
check("the dash is hidden from a screen reader, which hears Not known instead",
  cellOf("Unknown College").querySelector('[aria-hidden="true"]').textContent === "—"
  && cellOf("Unknown College").querySelector(".ca-dc-sr").textContent === "Not known");
check("the screen-reader words are never position:absolute (it escapes the table's scroll box on a phone)",
  !/position\s*:\s*(absolute|fixed)/.test(cellOf("Unknown College").innerHTML));
check("stale-row guard: flag without default_credit_units shows a dash", dcOf("Held College") === "—");
check("stale-row guard: no default-credit fields shows a dash", dcOf("Stale College") === "—");
check("no inline chip remains in the college cell", window.document.querySelectorAll("#collegeTableBody .ca-no-default-credit").length === 0);
check("every row has the same cell count", new Set(rows.map(tr => tr.querySelectorAll("td").length)).size === 1);
check("the column sits right after Vets / JST", rows[0].children[5].classList.contains("ca-default-credit-cell"));
const totalsCells = () => Array.from(window.document.querySelectorAll("#collegeTotalsRow td"));
const totalWords = () => window.document.querySelector("#collegeTotalsRow .ca-default-credit-total").innerHTML.replace(/<br>/g, ", ");
check("the totals row counts course only, other defaults and not set up yet, from the rows shown",
  totalWords() === "2 course only, 8 other defaults, 2 not set up yet" && totalsCells()[4].classList.contains("ca-default-credit-total"));

// No District column (Sam, 2026-12-16: "hide the district column to save space and since we can pick a district
// from the filter").
const headRow = window.document.querySelector("#collegeActivityTable thead tr");
check("the District header on an older page is removed, and no header reads District",
  !window.document.querySelector('#collegeActivityTable th[data-sort="district"]')
  && Array.from(headRow.children).every(th => !/District/.test(th.textContent)));
check("no row has a District cell", rows.every(tr => !/^D$/.test(tr.children[3].textContent.trim()) && !tr.querySelector('td[title="D"]')));
check("the totals row spans as many columns as a data row, counting colspans",
  colSpan(window.document.querySelector("#collegeTotalsRow tr") || window.document.getElementById("collegeTotalsRow")) === colSpan(rows[0]) && colSpan(rows[0]) === 18);
check("the leading columns line up under the headers that are left: Tier, Star, College, Students, Vets / JST, Default",
  Array.from(headRow.children).map(th => th.getAttribute("data-sort")).join(",") === "tier,vstar,college,students,jst_rate,default_credit");
check("the District filter stays", !!window.document.getElementById("caDistrictFilter"));

// No chips (Sam, 2026-12-16: "filter is still showing up for no default credit with no way to clear it.
// shouldn't be there").
check("no chip id is left after load, though the page's markup carried #caNoDefaultChip",
  /id="caNoDefaultChip"/.test(HTML) && CHIP_IDS.every(id => !window.document.getElementById(id)));
check("the row that held the chip is gone with it", !window.document.getElementById("oldChipRow"));
check("nothing on the page reads No default credit set up, and no standing word is a button",
  !/No default credit set up/.test(window.document.body.textContent)
  && !window.document.querySelector(".ca-standing-filter, .ca-no-default-filter, [aria-pressed]"));

// The title (Sam, 2026-12-16: "make the title co blue").
const titleSpan = Array.from(window.document.querySelectorAll("span")).find(sp => sp.textContent.trim() === "College Activity");
check("the title on an older page, gold and with no id, is set to seal blue",
  titleSpan.style.color === "var(--seal-blue-text)" && !/mustard/.test(titleSpan.getAttribute("style")));
check("no other span is recolored", Array.from(window.document.querySelectorAll("span"))
  .filter(sp => sp !== titleSpan && sp.textContent.trim() === "As of today").every(sp => !sp.style.color));

// The standing (Sam, 2026-12-16: "whether a college offers only course credit for default or some combination
// (which is the old style, even if the combo includes course with area or elective").
check("a default with course units and nothing else stands at Course only",
  standingOf("Named College") === "Course only" && standingOf("Markup College") === "Course only"
  && cellOf("Named College").getAttribute("data-standing") === "course");
check("course with area is NOT course only: it stands at Course and area",
  standingOf("Kinds College") === "Course and area" && cellOf("Kinds College").getAttribute("data-standing") === "course_area");
check("the kinds on the named rows alone still make the combination",
  standingOf("Three College") === "Course and area" && standingOf("Twice College") === "Course and area");
check("course, area and elective together read Course, area and elective",
  standingOf("Full College") === "Course, area and elective" && cellOf("Full College").getAttribute("data-standing") === "course_area_elective");
check("no course units: Area only, Elective only, Area and elective",
  standingOf("Area College") === "Area only" && standingOf("Elective College") === "Elective only"
  && standingOf("Untitled College") === "Elective only" && standingOf("Both College") === "Area and elective"
  && cellOf("Both College").getAttribute("data-standing") === "area_elective");
check("no default stands at Not set up yet", standingOf("Grossmont College") === "Not set up yet"
  && cellOf("Los Angeles City College").getAttribute("data-standing") === "not");
check("a stale or unknown row never stands at Not set up yet, and a default with no units by kind has no standing",
  ["Held College", "Stale College", "Unknown College", "El Camino College"].every(n =>
    standingOf(n) === null && cellOf(n).getAttribute("data-standing") === "unknown"));
check("the standing is words set apart by weight, with no color of its own and no glyph",
  /font-weight:\s*600/.test(cellOf("Named College").querySelector(".ca-dc-standing").getAttribute("style"))
  && !/var\(--(hunter|crimson|mustard|green|red|gold)/.test(cellOf("Named College").innerHTML)
  && !/[^\x00-\x7F]/.test(standingOf("Named College")));
check("only the course only hover says Goal 2 is met",
  /Goal 2 is met/.test(cellOf("Named College").getAttribute("title"))
  && rows.filter(tr => tr.querySelector(".ca-default-credit-cell").getAttribute("data-standing") !== "course")
    .every(tr => !/Goal 2 is met|Goal 2 met/.test(tr.querySelector(".ca-default-credit-cell").getAttribute("title") || "")));
check("a combination's hover says it is the old style and that Goal 2 asks for course credit only",
  ["Kinds College", "Three College", "Full College"].every(n => /old style, a combination/.test(cellOf(n).getAttribute("title"))
    && /Goal 2 asks for course credit only/.test(cellOf(n).getAttribute("title"))));
check("a default with no course says so in its hover",
  /gives no course credit/.test(cellOf("Elective College").getAttribute("title")) && /gives no course credit/.test(cellOf("Both College").getAttribute("title")));
check("the column's hover and the footnote on an older page take today's words",
  /Course only meets Veteran Sprint Goal 2/.test(window.document.querySelector('th[data-sort="default_credit"]').title)
  && /"All default credit" shows all colleges again/.test(window.document.querySelector(".ca-default-credit-note").textContent)
  && !/words above the table/.test(window.document.querySelector(".ca-default-credit-note").textContent));

// The dropdown (Sam, 2026-12-16: "just use a drop down filter ... one of them needs to be course only").
const optText = () => Array.from(sel.options).map(o => o.textContent);
check("a page with no default credit select gets one, right after the discipline filter, drawn like it",
  sel && sel.tagName === "SELECT" && sel.getAttribute("aria-label") === "Filter by default credit"
  && window.document.getElementById("caDisciplineFilter").nextElementSibling === sel
  && sel.style.cssText !== "" && sel.style.cssText === window.document.getElementById("caDisciplineFilter").style.cssText
  && !/#[0-9a-fA-F]{3,6}\b/.test(sel.getAttribute("style")));
check("All default credit is first, then one option per combination the data holds, each with its count, course only first",
  JSON.stringify(optText()) === JSON.stringify(["All default credit", "Course only: Goal 2 met (2)", "Course and area (3)",
    "Course, area and elective (1)", "Area only (1)", "Elective only (2)", "Area and elective (1)", "Not set up yet (2)", "Not known (4)"]));
check("the counts add up to every college, and a combination no college has gets no option",
  optText().slice(1).reduce((n, t) => n + parseInt(t.match(/\((\d+)\)$/)[1], 10), 0) === DATA.length
  && !optText().some(t => /^Course and elective/.test(t)));
check("the option words carry no glyph", optText().every(t => !/[^\x00-\x7F]/.test(t)));
check("a visit starts on All, and nothing is stored", sel.value === "" && sel.options[0].value === ""
  && !/localStorage|sessionStorage/.test(src));
choose("course");
check("Course only narrows the table to the 2 colleges that met Goal 2, and leaves out course with area",
  JSON.stringify(bodyNames().sort()) === JSON.stringify(["Markup College", "Named College"]));
check("the totals follow the filter", totalWords() === "2 course only, 0 other defaults, 0 not set up yet"
  && window.document.querySelector("#collegeTotalsRow .ca-total-colleges").textContent.trim() === "2 colleges");
choose("course_area");
check("another option replaces the first", JSON.stringify(bodyNames().sort()) === JSON.stringify(["Kinds College", "Three College", "Twice College"])
  && totalWords() === "0 course only, 3 other defaults, 0 not set up yet");
choose("unknown");
check("Not known shows the dashes and the default with no units by kind",
  JSON.stringify(bodyNames().sort()) === JSON.stringify(["El Camino College", "Held College", "Stale College", "Unknown College"]));
choose("not");
check("Not set up yet shows the 2 flagged colleges",
  JSON.stringify(bodyNames().sort()) === JSON.stringify(["Grossmont College", "Los Angeles City College"]));
const search = window.document.getElementById("collegeSearchBox");
search.value = "grossmont"; search.dispatchEvent(new window.Event("input"));
check("the dropdown combines with the search box", JSON.stringify(bodyNames()) === JSON.stringify(["Grossmont College"]));
search.value = ""; search.dispatchEvent(new window.Event("input"));
check("clearing the search keeps the dropdown's choice", bodyNames().length === 2 && sel.value === "not");
choose("");
check("All default credit clears the filter: all 16 colleges again", bodyNames().length === DATA.length && DATA.length === 16);
check("the new cells use tokens, not a raw hex", rows.every(tr => !/#[0-9a-fA-F]{3,6}\b/.test(tr.querySelector(".ca-default-credit-cell").getAttribute("style") || "")));
check("Not set up yet is muted", /var\(--text-muted\)/.test(rowOf("Grossmont College").querySelector(".ca-default-credit-cell").getAttribute("style")));
window.document.querySelector('#collegeActivityTable th[data-sort="default_credit"]').click();
const sorted = bodyNames();
check("first header click sorts Not set up yet first, then the defaults by units, then the dashes",
  ["Grossmont College", "Los Angeles City College"].includes(sorted[0])
  && ["Grossmont College", "Los Angeles City College"].includes(sorted[1])
  && sorted[2] === "Three College" && sorted.indexOf("Kinds College") < sorted.indexOf("El Camino College")
  && sorted.indexOf("El Camino College") < sorted.indexOf("Unknown College"));

let csv = null;
window.URL.createObjectURL = () => "blob:x"; window.URL.revokeObjectURL = () => {};
const RealBlob = window.Blob;
window.Blob = function (parts, opts) { csv = parts.join(""); return new RealBlob(parts, opts); };
let dlName = null;
window.HTMLAnchorElement.prototype.click = function () { dlName = this.download; };
window.document.getElementById("exportExcelBtn").click();
const csvLines = (csv || "").split("\n");
const csvHdr = csvLines[0].split(",");
const dcCol = csvHdr.indexOf("Default military credit");
check("the export carries the column", dcCol > -1);
const stCol = csvHdr.indexOf("Default credit standing");
check("the export carries Default credit standing right beside Default military credit", stCol === dcCol + 1);
const stOf = name => { const l = csvLines.find(x => x.startsWith("Advancing," + name + ",")); return l ? l.split(",")[stCol] : null; };
check("the export says each standing in words, and Not known where there is none",
  stOf("Grossmont College") === "Not set up yet" && stOf("Elective College") === "Elective only"
  && stOf("Named College") === "Course only" && stOf("Area College") === "Area only"
  // A default with a comma in it is quoted, so these two are read by the words that follow the quote.
  && csvLines.some(l => l.startsWith("Advancing,Kinds College,") && l.includes('"3u area, 1u course",Course and area,'))
  && csvLines.some(l => l.startsWith("Advancing,Both College,") && l.includes('"3u area, 3u elective",Area and elective,'))
  && stOf("El Camino College") === "Not known" && stOf("Stale College") === "Not known");
check("the export still carries District, though the table does not", csvHdr.indexOf("District") === 2
  && csvLines.slice(1).every(l => l.split(",")[2] === "D"));
check("with no filter the file is All_Colleges", dlName === "College_Activity_All_Colleges.csv");
choose("course_area");
window.document.getElementById("exportExcelBtn").click();
check("the file name carries the chosen option, and the file holds only those colleges",
  dlName === "College_Activity_Course_and_area.csv" && csv.split("\n").length === 4);
choose("course");
window.document.getElementById("exportExcelBtn").click();
check("course only exports as Course_only", dlName === "College_Activity_Course_only.csv" && csv.split("\n").length === 3);
choose("");
check("the export says it in words",
  csvLines.some(l => l.startsWith("Advancing,Grossmont College,") && l.split(",")[dcCol] === "Not set up yet")
  && csvLines.some(l => l.startsWith("Advancing,El Camino College,") && l.split(",")[dcCol] === "Set up")
  && csvLines.some(l => l.startsWith("Advancing,Elective College,") && l.split(",")[dcCol] === "6u elective")
  && csvLines.some(l => l.startsWith("Advancing,Named College,") && l.split(",")[dcCol] === "HEAL 100 3u and PE 100 2u")
  && csvLines.some(l => l.startsWith("Advancing,Three College,") && l.includes('"HEAL 100 3u, PE 100 2u and Area E 3u"')));
check("a page built before 2026-12-16 has its CSV and JSON buttons hidden",
  window.document.getElementById("exportCSVBtn").hidden && window.document.getElementById("exportJSONBtn").hidden);
check("a page built before 2026-12-16 has its Custom Report button drawn as an underlined word too",
  /text-decoration:\s*underline/.test(window.document.getElementById("caCustomReportBtn").getAttribute("style"))
  && !/gradient/.test(window.document.getElementById("caCustomReportBtn").getAttribute("style")));
check("the totals row is the dash tables' blue strip, not the mustard tint",
  /totalsRow\.innerHTML = `<tr style="background:var\(--lib-head-bg\);">/.test(src) && !/201,\s*168,\s*76/.test(src)
  && !/mustard|GOLD/.test(window.document.getElementById("collegeTotalsRow").innerHTML));
check("every visible header has a resize grip", window.document.querySelectorAll("#collegeActivityTable thead th .ca-col-grip").length
  === window.document.querySelectorAll("#collegeActivityTable thead th").length);


// Before veteran_jst.json is published the Vets / JST header is hidden and its
// cells are not drawn: it must get no col, or every width after it lands one off.
{
  const d2 = new JSDOM(HTML, { runScripts: "outside-only", url: "https://example.org/" });
  d2.window.COLLEGE_ACTIVITY_DATA = DATA.map(d => Object.assign({}, d));
  d2.window.COLLEGE_DISCIPLINE_DETAIL = {};
  d2.window.COLLEGE_HAS_JST = false;
  let t2 = false;
  try { d2.window.eval(src); } catch (e) { t2 = true; console.error("no-JST init threw:", e); }
  const doc2 = d2.window.document;
  const ths2 = doc2.querySelectorAll("#collegeActivityTable thead th");
  check("no JST data: init does not throw", !t2);
  check("no JST data: one col per visible header, none for the hidden one",
    doc2.querySelectorAll("#collegeActivityTable colgroup col").length === ths2.length - 1);
  check("no JST data: the hidden header gets no grip", !doc2.querySelector("#caVetsJstHeader .ca-col-grip"));
}

// The template the generator reads (excel_to_dashboard.py, render_college_activity_card).
{
  const tpl = fs.readFileSync("college_activity_template.html", "utf8");
  const t = new JSDOM(tpl).window.document;
  check("template: no chip, no standing word and no Clear filter", CHIP_IDS.every(id => !t.getElementById(id))
    && !/caNoDefault|caStanding|ca-standing-filter|aria-pressed/.test(tpl));
  const tsel = t.getElementById("caDefaultCreditFilter");
  const tdisc = t.getElementById("caDisciplineFilter");
  check("template: the default credit select follows the discipline filter, labelled, drawn like it",
    tsel && tsel.tagName === "SELECT" && tsel.getAttribute("aria-label") === "Filter by default credit"
    && tdisc.nextElementSibling === tsel
    && tsel.getAttribute("style").replace(/\s+/g, "") === tdisc.getAttribute("style").replace(/\s+/g, ""));
  check("template: its one option is All default credit; the script writes the rest from the data",
    tsel.options.length === 1 && tsel.options[0].value === "" && tsel.options[0].textContent === "All default credit");
  check("template: no District header, and the District filter stays",
    !t.querySelector('#collegeActivityTable th[data-sort="district"]') && !!t.getElementById("caDistrictFilter"));
  check("template: the title has its id and reads seal blue", t.getElementById("caTitle")
    && t.getElementById("caTitle").textContent.trim() === "College Activity"
    && /color:var\(--seal-blue-text\)/.test(t.getElementById("caTitle").getAttribute("style")));
  const ths = Array.from(t.querySelectorAll("#collegeActivityTable thead th"));
  const i = ths.findIndex(th => th.getAttribute("data-sort") === "default_credit");
  check("template: the header follows Vets / JST", i > 0 && ths[i - 1].id === "caVetsJstHeader");
  check("template: the header reads Default military credit with scope col",
    i > 0 && /^Default military credit/.test(ths[i].textContent.trim()) && ths[i].getAttribute("scope") === "col");
  check("template: the header uses tokens, not a raw hex", i > 0 && !/#[0-9a-fA-F]{3,6}\b/.test(ths[i].getAttribute("style")));
  // Sam, 2026-12-16: "remove the yellow/mustard accent bar and align the Export Excel, filter, and action
  // chips/buttons with the other dash tables".
  check("template: no gold gradient, no raw hex and no pill anywhere in the card", !/linear-gradient|#[0-9a-fA-F]{6}\b|999px/.test(tpl));
  check("template: the title and every column head read seal blue, not mustard",
    /font-weight:bold;color:var\(--seal-blue-text\);">\s*College Activity/.test(tpl)
    && ths.every(th => /color:var\(--seal-blue-text\)/.test(th.getAttribute("style"))));
  check("template: mustard is left only on the Leading tier tag and the 31 to 90 day legend dot",
    (tpl.match(/var\(--(mustard|gold)[a-z-]*\)/g) || []).length === 3);
  const ctl = ["exportExcelBtn", "caCustomReportBtn"].map(id => t.getElementById(id));
  check("template: Export Excel and Custom Report are the dash tables' underlined words",
    ctl.every(b => b && b.tagName === "BUTTON" && b.classList.contains("analytics-export-btn")
      && !/background|border|font-size/.test(b.getAttribute("style") || "")));
  const note = t.querySelector(".ca-default-credit-note");
  check("template: the footnote names no college and types no figure",
    note && !/College\b/.test(note.textContent) && !/\d/.test(note.textContent));
  check("template: the footnote and the column's hover are the words the script writes on an older page",
    src.includes("'" + note.textContent.trim() + "'") && src.includes("'" + ths[i].getAttribute("title") + "'"));
  check("template: the footnote says course only meets the goal and a combination is the old style",
    /"Course only" means the default gives course credit and nothing else/.test(note.textContent)
    && /A combination, such as "Course and area", is the old style/.test(note.textContent));
  check("template: the generator's algo-panel marker still matches",
    tpl.includes("      </div>\n\n    </div>"));
}

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
