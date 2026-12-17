// college_report_generator.js — the 2026-12-17 refresh (asked in session: region pickers, Clear all, the Currently
// Filtered fix, current format, Generate on top, more for colleges to work on, a Library copy).
//
// Guards:
// - a Strong Workforce region and an ASCCC area each pick exactly their colleges in one choice, matched across
//   accents ("Canada College" finds "Cañada College"), and the count line names the group;
// - Clear all clears; a hand pick clears the group;
// - "the colleges the table shows" is offered only when the table is filtered (it used to pick every college);
// - Generate report is a filled button at the top and the bottom; every other control is a word; Close is a word;
//   the window's CSS holds no raw hex and the window no emoji;
// - a college with no MAP students reads "no MAP students yet", never "— students";
// - recsFor follows CPL Pathways' rule (a match course here, another college gives credit, a statewide or CPL-AI
//   reason, never one this college already grants); oppsFor reads P1 rows and the summary;
// - the prompt carries the opportunities and the title follows the group;
// - the Library hand-off is read once by library.js.
const fs = require("fs");
const { JSDOM } = require("jsdom");
const writerSrc = fs.readFileSync("cpl_writer.js", "utf8");
const src = fs.readFileSync("college_report_generator.js", "utf8");
const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }

const ROWS = [
  { college: "Los Angeles City College", tier: "Leading", students: 900, vstar: true },
  { college: "Pasadena City College", tier: "Advancing", students: 300, vstar: false },
  { college: "Canada College", tier: "Advancing", students: 50, vstar: false },
  { college: "College of Marin", tier: "Inactive", students: null, vstar: false },
];
const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>",
  { url: "https://cpl-initiative.github.io/cpl-project-tracker/", runScripts: "dangerously" });
const w = dom.window, d = w.document;
w.CPL_SWP_REGIONS = { regions: {
  LA: { name: "Los Angeles", colleges: ["Los Angeles City College", "Pasadena City College", "Glendale Community College"] },
  Bay: { name: "Bay Area", colleges: ["Cañada College", "College of Marin"] } } };
w.CCC_COLLEGE_LOOKUP = {
  "Los Angeles City College": { ascccArea: "C" }, "Pasadena City College": { ascccArea: "C" },
  "Cañada College": { ascccArea: "B" }, "College of Marin": { ascccArea: "B" } };
w.COLLEGE_ACTIVITY_DATA = ROWS;
[writerSrc, src].forEach(function (s) { const el = d.createElement("script"); el.textContent = s; d.body.appendChild(el); });
const CR = w.CPL_COLLEGE_REPORT;
w._caAllData = ROWS; w._caFilteredData = ROWS;
CR.open();
const modal = d.getElementById("collegeReportModal");
check("the window opens", modal && modal.style.display === "block");
const picked = () => Array.from(d.querySelectorAll(".crpt-college-cb")).filter(c => c.checked).map(c => decodeURIComponent(c.dataset.college)).sort();
function choose(id, label) {
  const sel = d.getElementById(id);
  const opt = Array.from(sel.options).find(o => o.textContent.indexOf(label) === 0);
  sel.value = opt ? opt.value : "";
  sel.dispatchEvent(new w.Event("change", { bubbles: true }));
}
choose("collegeReportSwp", "Bay Area");
check("a region picks exactly its colleges, across accents", JSON.stringify(picked()) === JSON.stringify(["Canada College", "College of Marin"]), picked());
check("the count names the region", /2 colleges picked: Bay Area/.test(d.getElementById("collegeReportCount").textContent), d.getElementById("collegeReportCount").textContent);
choose("collegeReportAsccc", "ASCCC Area C");
check("an ASCCC area replaces the picks", JSON.stringify(picked()) === JSON.stringify(["Los Angeles City College", "Pasadena City College"]), picked());
check("picking an area resets the region list", d.getElementById("collegeReportSwp").value === "");
const cb = d.querySelector('.crpt-college-cb[data-college="' + encodeURIComponent("College of Marin") + '"]');
cb.checked = true; cb.dispatchEvent(new w.Event("change", { bubbles: true }));
check("a hand pick drops the group name", /^3 colleges picked\.$/.test(d.getElementById("collegeReportCount").textContent));
d.querySelector('.crpt-sel-btn[data-action="none"]').click();
check("Clear all clears", picked().length === 0 && /No colleges picked/.test(d.getElementById("collegeReportCount").textContent));
check("Clear all is named so", d.querySelector('.crpt-sel-btn[data-action="none"]').textContent === "Clear all");
check("no table-filter pick when the table shows every college", !d.querySelector('.crpt-sel-btn[data-action="filtered"]'));
d.querySelector('.crpt-sel-btn[data-action="stars"]').click();
check("Veteran Sprint star colleges", JSON.stringify(picked()) === JSON.stringify(["Los Angeles City College"]), picked());
const gos = d.querySelectorAll("[data-crpt-go]");
check("Generate report at the top and the bottom", gos.length === 2 && gos[0].textContent === "Generate report"
  && modal.querySelector(".crpt-body").firstElementChild.nextElementSibling === gos[0]);
check("Close is a word", d.getElementById("collegeReportModalClose").textContent === "Close");
check("no raw hex in the window's CSS", !/#[0-9a-fA-F]{3,6}\b/.test(d.getElementById("crpt-css").textContent));
check("no emoji in the window", !/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(modal.textContent));
check("a college with no students says so", /no MAP students yet/.test(modal.textContent) && !/— students/.test(modal.textContent));
check("the window is a labelled dialog", !!modal.querySelector('[role="dialog"][aria-labelledby="collegeReportTitle"]'));
const search = d.getElementById("collegeReportSearch");
search.value = "pasa"; search.dispatchEvent(new w.Event("input"));
const shown = Array.from(d.querySelectorAll(".crpt-row[data-name]")).filter(r => r.style.display !== "none");
check("search narrows the list", shown.length === 1 && /Pasadena/.test(shown[0].textContent));

// A filtered table offers its set.
const dom2 = new JSDOM("<!doctype html><html><head></head><body></body></html>", { url: "https://example.org/", runScripts: "dangerously" });
const w2 = dom2.window;
w2.CPL_SWP_REGIONS = w.CPL_SWP_REGIONS; w2.CCC_COLLEGE_LOOKUP = w.CCC_COLLEGE_LOOKUP;
[writerSrc, src].forEach(function (s) { const el = w2.document.createElement("script"); el.textContent = s; w2.document.body.appendChild(el); });
w2._caAllData = ROWS; w2._caFilteredData = ROWS.slice(0, 2);
w2.CPL_COLLEGE_REPORT.open();
const fb = w2.document.querySelector('.crpt-sel-btn[data-action="filtered"]');
check("a filtered table offers exactly its colleges", fb && /The 2 colleges/.test(fb.textContent));

// recsFor and oppsFor
const D = { colleges: [["Los Angeles City College"], ["Pasadena City College"], ["Cañada College"]], credentials: [
  { t: "ASE A1", i: "ASE", sw: ["x"], a: [[1, 3, "AUTO 1"]], c: [[0, "AUTO 10"]] },          // recommended
  { t: "No Reason", a: [[1, 3]], c: [[0, "X 1"]] },                                       // no sw or ai
  { t: "Already Here", sw: ["x"], a: [[0, 3]], c: [[0, "Y 1"]] },                          // this college grants
  { t: "No Grantor", ai: true, a: [], c: [[0, "Z 1"]] },                                    // nobody grants
  { t: "CompTIA A+", ai: true, a: [[1, 3], [2, 3]], c: [[0, "CIS 5"]] } ] };
const recs = CR.recsFor(D, "Los Angeles City College");
check("recsFor keeps only adoptable recommended credentials", recs && recs.map(r => r.title).join("|") === "CompTIA A+|ASE A1" || recs.map(r => r.title).join("|") === "ASE A1|CompTIA A+", recs && recs.map(r => r.title));
check("recsFor matches across accents", CR.recsFor(D, "Canada College") !== null);
const R = { meta: { source_generated_at: "2026-09-30T01:49:40" }, colleges: { "Pasadena City College": {
  summary: { adopt_now: 12, build: 3, already: 1 },
  rows: [{ priority: "P1", occupation: "Welders", exhibits: ["AWS D1.1"], courses: ["WELD 1"], cpl_types: ["Industry Certification"] },
         { priority: "P2", occupation: "Not this one" }] } } };
const o = CR.oppsFor(R, "Pasadena City College");
check("oppsFor reads the summary and P1 rows", o && o.adoptNow === 12 && o.top.length === 1 && o.top[0].occupation === "Welders" && o.asOf === "2026-09-30", o);

const sel = { colleges: [ROWS[1]], audience: CR.AUDIENCES[0], group: null };
const extra = { byCollege: { "Pasadena City College": { opps: o, recs: recs } }, notes: ["The Credential Catalog did not load."] };
const prompt = CR.buildPrompt(sel, { statewide: { count: 4 }, tiers: {} }, extra);
check("the prompt carries the adopt-now occupations", /12 occupations/.test(prompt) && /Welders: exhibit AWS D1.1 \(its course WELD 1\)/.test(prompt));
check("the prompt carries recommended credentials", /ASE A1 \(ASE\): 1 college gives credit; matching course AUTO 10/.test(prompt));
check("the prompt names what did not load", /Sources not available[\s\S]*Credential Catalog did not load/.test(prompt));
check("the prompt asks for the Credit Ready to Adopt section", /Credit Ready to Adopt/.test(prompt) && /Could Adopt or Request Adopt/.test(prompt));
check("no star glyph in the prompt", prompt.indexOf("\u2B50") === -1);
check("titles: one college", CR.reportTitle(sel) === "Pasadena City College CPL Update");
check("titles: a region", CR.reportTitle({ colleges: ROWS, group: "Los Angeles" }) === "Los Angeles Region CPL Update");
check("titles: an ASCCC area", CR.reportTitle({ colleges: ROWS, group: "ASCCC Area C" }) === "ASCCC Area C CPL Update");
check("titles: every college", CR.reportTitle({ colleges: ROWS, group: "every college" }) === "Statewide CPL Update");

// The Library reads the hand-off once.
const lib = fs.readFileSync("library.js", "utf8");
check("library.js takes the hand-off and clears it", /window\.CPL_LIBRARY_HANDOFF = null/.test(lib) && /takeHandoff: takeHandoff/.test(lib));

let fail = 0;
for (const [n, ok, det] of results) { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "  -> " + JSON.stringify(det))); if (!ok) fail++; }
console.log((results.length - fail) + "/" + results.length + " passed");
if (fail) process.exit(1);
