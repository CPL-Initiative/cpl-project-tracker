// The college list stays put while the model redraws (Sam, 2026-10-15, call 7:
// "the black box").
//
// Sam saw a college list turn into a black box in Chrome. SkyMeridian measured the
// cause (cpl_memory my-college-list-replaced-by-model-redraws-2026-10-15): every
// funding-model update replaced the list, so one the reader had open vanished; the
// funding page's Step 1 list (#cplFundOnePick) was replaced five times while the page
// loaded. Guarded here with the REAL modules, by element identity (===), which is what
// a reader's open list needs: model updates keep the same Step 1 list, and a choice made
// on it patches its value and the line under it in place, with one change handler
// however many redraws ran. (My College's own list retired with that tab, January 1,
// 2027; the one on a college's page in CPL Pathways is one node for the visit, held by
// tests/cpl_pathways_college.test.js and tests/cpl_pathways_occupations.test.js.)
//
// Run from repo root: `npm test` (or `node tests/college_list_stays_put.test.js`).
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

// ── (a) the explainer's Step 1 list ──────────────────────────────────────
{
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="cplFundStep1Mount"></div><div id="cplFundingMount"></div></body></html>',
    { url: "https://example.org/funding-model/", runScripts: "dangerously" });
  const w = dom.window;
  w.scrollTo = function () {};
  w.Element.prototype.scrollIntoView = function () {};
  w.CPL_FUNDING_NO_REMOTE = true;
  // My Institution is hidden on the public page (Sam, 2026-10-27); its code is kept, and this
  // suite keeps it honest with the switch on (cpl_funding.js oneViewOn).
  w.CPL_FUNDING_ONE_VIEW = true;
  w.CPL_FUNDING_PUBLIC = true;
  w.CPL_FUNDING_EMBED = "college";
  w.fetch = function () { return new Promise(function () {}); };
  const run = (f) => { const s = w.document.createElement("script"); s.textContent = read(f); w.document.body.appendChild(s); };
  ["college_short_names.js", "cpl_funding_data.js", "cpl_funding.js"].forEach(run);
  const T = w.CPL_FUNDING_TAB, doc = w.document;
  T.boot();
  T.render();
  const first = doc.getElementById("cplFundOnePick");
  check("setup: the explainer paints its Step 1 list in its own mount", !!first &&
    doc.getElementById("cplFundStep1Mount").contains(first) && first.options.length > 100);
  for (let i = 0; i < 6; i++) T.render();
  check("(a1) six model updates keep the SAME list element", doc.getElementById("cplFundOnePick") === first);

  let chosen = 0;
  doc.addEventListener("cplfund:onechoice", function () { chosen++; });
  const KEY = w.CPL_FUNDING.colleges[0].college;
  first.value = KEY;
  first.dispatchEvent(new w.Event("change"));
  const line = () => doc.querySelector("#cplFundStep1Mount .cplfund-step1-s").textContent;
  check("(a2) a choice is made on the same list, and the line under it names the college",
    doc.getElementById("cplFundOnePick") === first && first.value === KEY && /^Showing /.test(line()));
  check("(a3) one change handler, however many redraws ran (the list is never re-wired by stacking)",
    chosen === 1);
  T.render(); T.render();
  check("(a4) redraws after the choice keep the list and its value", doc.getElementById("cplFundOnePick") === first &&
    first.value === KEY);
  doc.getElementById("cplFundOneClear").click();
  check("(a5) Choose another institution clears it in place", doc.getElementById("cplFundOnePick") === first &&
    first.value === "" && line() === "" && !doc.getElementById("cplFundOneClear"));
}

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
