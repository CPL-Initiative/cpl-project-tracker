// My CPL Funding follows the model (SkyRivet, S306, 2026-09-30; drawn on the funding page since 2026-10-21).
//
// Sam: "make sure the My College, My CPL Funding block (screenshot) is updated upon funding refresh." The funding box read
// the module fresh on every paint, but the strategies nested under it came from the page's own copy of the config, read once
// at load, and from the scenario chosen then. After a publish the box showed Scenario 2's funding and dropped every
// strategy, because Scenario 1's list no longer lined up. Since January 1, 2027 the block keeps no copy: fundingPanel()
// reads the module's own scenario each time the funding page draws it. Guarded with the REAL funding module and the REAL
// renderer in one window, as the funding page runs them:
//
//   (a) a publish reaches the block: the priorities, their funding and their strategies all come from the newly published
//       scenario;
//   (b) the block holds no copy of the config of its own, and its file asks for none;
//   (c) it points at the table beside it, and there is one renderer.
//
// Run from repo root: `npm test` (or `node tests/college_briefing_funding_sync.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }

const dom = new JSDOM('<!doctype html><html><head></head><body>' +
  '<div id="tab-implementation-funding"><div><h2>x</h2><span id="cplFundTitleLink"></span></div><div id="cplFundingMount"></div></div>' +
  '<div id="panel"></div></body></html>',
  { url: "https://example.org/", runScripts: "dangerously" });
const w = dom.window;
w.scrollTo = function () {};
w.CPL_FUNDING_NO_REMOTE = true;
w.fetch = function () { return new Promise(function () {}); };
function run(f) { const s = w.document.createElement("script"); s.textContent = fs.readFileSync(f, "utf8"); w.document.body.appendChild(s); }
["college_short_names.js", "cpl_funding_data.js", "cpl_funding_performance.js", "cpl_funding.js", "team_phrase.js", "college_briefing.js"].forEach(run);
const T = w.CPL_FUNDING_TAB, B = w.CPL_COLLEGE_BRIEFING;

// Two scenarios in Sam's two shapes: Scenario 1 funds three measured
// priorities, Scenario 2 two, each with its own strategies.
function scen(shares, removed) {
  return { years: ["2026-27", "2027-28"], mirrorYears: true, prioRemoved: removed, disbursement: "frontload", priorityOrder: [0, 2, 1],
    yearPriorities: { "1": {
      "0": { goals: ["A"], share: shares[0], title: "Access", factor: 0.5, metric: "Applied CPL", metric_src: "pa_u", strategies: ["Access step " + shares[0]] },
      "1": { share: shares[1], title: "Completion with Transcription", factor: 0.5, metric: "Transcribed", metric_src: "p3_u" },
      "2": { goals: ["B"], share: shares[2], title: "Completion", factor: 0.5, metric: "Transcribed with counselor", metric_src: "ptc_u", strategies: ["Completion step " + shares[2]] },
      "3": { goals: ["C"], share: shares[3], factor: 0.5, strategies: ["Career step"] } } } };
}
function cfg(pub) {
  return { projects: { "cpl-implementation": { label: "CPL", area: "cpl", published: pub,
    scenarios: { "Scenario 1": scen([0.33, 0.33, 0.34, 0.33], [1]), "Scenario 2": scen([0.5, 0.33, 0.5, 0], [1, 3]) } } } };
}
T.boot();
T._setConfig(cfg("Scenario 1"));
T.render();

const KEY = w.CPL_FUNDING.colleges[0].college;   // a roster college, read not typed
const host = w.document.getElementById("panel");
const text = () => host.textContent.replace(/\s+/g, " ");
const block = () => { B.fundingPanel(host, KEY); return (/Priority outcomes(.*?)Progress toward each priority goal/.exec(text()) || [])[1] || ""; };
const money = (v) => "$" + Math.round(v).toLocaleString("en-US");

const s1 = block();
check("setup: Scenario 1 shows three funded priorities, each with its step",
  /Access/.test(s1) && /Completion/.test(s1) && /Career attainment/.test(s1) && /Access step 0\.33/.test(s1) && /Career step/.test(s1));

// (a) publish Scenario 2 — the way loadShared adopts a new row
T._setConfig(cfg("Scenario 2"));
T.render();
const s2 = block();
const p2 = T._prios(KEY, "1");
check("(a) a publish reaches the block: two priorities, Career attainment gone",
  !/Career attainment/.test(s2) && p2.length === 2 && /Access/.test(s2) && /Completion/.test(s2));
check("(a) the funding is the new scenario's, read from the model",
  s2.indexOf(money(p2[0].cap)) >= 0 && s2.indexOf(money(p2[1].cap)) >= 0);
check("(a) ⭐ and the strategies follow it (they were dropped before 2026-09-30)",
  /Access step 0\.5/.test(s2) && /Completion step 0\.5/.test(s2) && !/Access step 0\.33/.test(s2));

// (b) no copy of its own
const src = fs.readFileSync("college_briefing.js", "utf8").replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
check("(b) ⭐ the scenario is asked of the module as the block is drawn, and the file reads no config table",
  /M\._scenario\(\)/.test(src) && !/cpl_funding_config/.test(src));

// (c) one renderer, beside the table
const pt = (B.fundingPanel(host, KEY), text());
check("(c) the max award is the model's own, and the implementation funding is named",
  /2026–2028 College Implementation Funding/.test(pt) && pt.indexOf(money(T._alloc(KEY).total)) >= 0);
check("(c) it points at the table beside it, not at the tab", /same procedure for every institution under All Institutions\./.test(pt) && !/Implementation Funding tab shows/.test(pt));
check("(c) one renderer: the funding page's panel is the block's one caller", (src.match(/fundingBlockHtml\(\{/g) || []).length === 1);
const M = w.CPL_FUNDING_TAB;
w.CPL_FUNDING_TAB = undefined;
check("(c) ⭐ without the module it says the funding has not loaded, and prints no dollar", B.fundingPanel(host, KEY) === false && /CPL funding has not loaded yet\./.test(text()) && !/\$/.test(text()));
w.CPL_FUNDING_TAB = M;

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
