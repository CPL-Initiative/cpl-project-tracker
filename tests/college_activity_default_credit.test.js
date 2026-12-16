// college_activity.js — the "Default military credit" column and the
// "No default credit set up: N colleges" filter chip above the College Activity
// table (dash source fix 2, Sam 2026-12-06; column and filter chip, Sam 2026-12-10).
// The inline chip that used to sit in the college cell moved into the column.
//
// Guards (#4524, Sam approved 2026-12-10, dash only):
// - the column reads "Not set up yet" only on a row whose no_default_credit is true
//   AND whose default_credit_units is a number (the stale-row guard: the generator
//   leaves the fields off a stale or missing map_dash_student_totals_daily row, and a
//   flag without units must not draw); the default itself (Sam, 2026-12-16: "6u elective") for
//   default_credit_status set_up and not flagged, from the record's units by kind or its named rows,
//   whole in the title for a hover, and "Set up" only where the record carries no units;
//   a dash, with "Not known" for a screen reader, otherwise;
// - the inline chip in the college cell is gone, and every row keeps its cell count;
// - the totals row counts the "Not set up yet" colleges in the new column;
// - the filter chip is a button with aria-pressed whose words carry the count; the
//   first click narrows the table to those colleges, the second shows all again, and
//   it combines with the search box;
// - the first click on the column header sorts "Not set up yet" first;
// - the export carries the column in the same words (CSV here: the Excel library is not loaded);
// - every visible column gets a resize grip, and a hidden Vets / JST header gets no
//   col, so the cols after it stay aligned;
// - the template wires the chip, the header (scope="col") and a footnote that names
//   no college, and the generator's algo-panel marker still matches.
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
  rec({ college: "Unknown College", jst: 40, default_credit_status: "unknown", default_credit_units: 0, no_default_credit: false }),
  rec({ college: "Held College", jst: 50, no_default_credit: true }),            // flag without units: the hold
  rec({ college: "Stale College", jst: 60 }),                                   // no fields at all: the hold
];

const HTML = `<!DOCTYPE html><html><body>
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
const cellOf = name => { const r = rowOf(name); return r && r.querySelector(".ca-default-credit-cell"); };
// What a sighted reader sees: the cell's text minus the screen-reader-only words.
const dcOf = name => {
  const c = cellOf(name); if (!c) return null;
  const k = c.cloneNode(true); k.querySelectorAll(".ca-dc-sr").forEach(n => n.remove());
  return k.textContent.trim();
};
const bodyNames = () => Array.from(window.document.querySelectorAll("#collegeTableBody tr"))
  .map(tr => tr.children[2].textContent.trim());
const filterChip = window.document.getElementById("caNoDefaultChip");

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
  && cellOf("Markup College").getAttribute("title") === 'A <b>"x"</b> 1u' && dcOf("Markup College") === 'A <b>"x"</b> 1u');
check("the full text is on the cell's title for a hover, and the cell cuts a long one with an ellipsis",
  cellOf("Named College").getAttribute("title") === "HEAL 100 3u and PE 100 2u"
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
check("the column sits right after Vets / JST", rows[0].children[6].classList.contains("ca-default-credit-cell"));
const totalsCells = () => Array.from(window.document.querySelectorAll("#collegeTotalsRow td"));
check("the totals row counts the Not set up yet colleges in the column", totalsCells()[5].textContent.trim() === "2");
check("the new cells use tokens, not a raw hex", rows.every(tr => !/#[0-9a-fA-F]{3,6}\b/.test(tr.querySelector(".ca-default-credit-cell").getAttribute("style") || "")));
check("Not set up yet is muted", /var\(--text-muted\)/.test(rowOf("Grossmont College").querySelector(".ca-default-credit-cell").getAttribute("style")));
check("filter chip reads No default credit set up: 2 colleges", filterChip.textContent.trim() === "No default credit set up: 2 colleges");
check("filter chip starts unpressed", filterChip.getAttribute("aria-pressed") === "false");
const restWeight = filterChip.style.fontWeight;
filterChip.click();
check("click filters to the 2 flagged colleges",
  JSON.stringify(bodyNames().sort()) === JSON.stringify(["Grossmont College", "Los Angeles City College"]));
check("click marks the chip pressed", filterChip.getAttribute("aria-pressed") === "true");
check("pressed is shown by more than color (weight changes too)", filterChip.style.fontWeight !== restWeight);
check("the totals follow the filter: 2 colleges", totalsCells()[2].textContent.trim() === "2 colleges");
const search = window.document.getElementById("collegeSearchBox");
search.value = "grossmont"; search.dispatchEvent(new window.Event("input"));
check("the chip combines with the search box", JSON.stringify(bodyNames()) === JSON.stringify(["Grossmont College"]));
search.value = ""; search.dispatchEvent(new window.Event("input"));
check("clearing the search keeps the chip's filter", window.document.querySelectorAll("#collegeTableBody tr").length === 2);
filterChip.click();
check("second click shows all 13 colleges again", window.document.querySelectorAll("#collegeTableBody tr").length === 13);
check("second click marks the chip unpressed", filterChip.getAttribute("aria-pressed") === "false");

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
window.HTMLAnchorElement.prototype.click = function () {};
window.document.getElementById("exportExcelBtn").click();
const csvLines = (csv || "").split("\n");
const csvHdr = csvLines[0].split(",");
const dcCol = csvHdr.indexOf("Default military credit");
check("the export carries the column", dcCol > -1);
check("the export says it in words",
  csvLines.some(l => l.startsWith("Advancing,Grossmont College,") && l.split(",")[dcCol] === "Not set up yet")
  && csvLines.some(l => l.startsWith("Advancing,El Camino College,") && l.split(",")[dcCol] === "Set up")
  && csvLines.some(l => l.startsWith("Advancing,Elective College,") && l.split(",")[dcCol] === "6u elective")
  && csvLines.some(l => l.startsWith("Advancing,Named College,") && l.split(",")[dcCol] === "HEAL 100 3u and PE 100 2u")
  && csvLines.some(l => l.startsWith("Advancing,Three College,") && l.includes('"HEAL 100 3u, PE 100 2u and Area E 3u"')));
check("a page built before 2026-12-16 has its CSV and JSON buttons hidden",
  window.document.getElementById("exportCSVBtn").hidden && window.document.getElementById("exportJSONBtn").hidden);
check("filter chip is a word only: no glyph or emoji", !/[^\x00-\x7F]/.test(filterChip.textContent));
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
  const chip = t.getElementById("caNoDefaultChip");
  check("template: the chip is a button with aria-pressed", chip && chip.tagName === "BUTTON"
    && chip.getAttribute("type") === "button" && chip.getAttribute("aria-pressed") === "false");
  check("template: the chip sits above the table", chip
    && (chip.compareDocumentPosition(t.getElementById("collegeActivityTable")) & 4) !== 0);
  const ths = Array.from(t.querySelectorAll("#collegeActivityTable thead th"));
  const i = ths.findIndex(th => th.getAttribute("data-sort") === "default_credit");
  check("template: the header follows Vets / JST", i > 0 && ths[i - 1].id === "caVetsJstHeader");
  check("template: the header reads Default military credit with scope col",
    i > 0 && /^Default military credit/.test(ths[i].textContent.trim()) && ths[i].getAttribute("scope") === "col");
  check("template: the header uses tokens, not a raw hex", i > 0 && !/#[0-9a-fA-F]{3,6}\b/.test(ths[i].getAttribute("style")));
  const note = t.querySelector(".ca-default-credit-note");
  check("template: the footnote names no college and types no figure",
    note && !/College\b/.test(note.textContent) && !/\d/.test(note.textContent));
  check("template: the generator's algo-panel marker still matches",
    tpl.includes("      </div>\n\n    </div>"));
}

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
