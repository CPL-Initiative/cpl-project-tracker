// tests/funding_nc_p2_how_to_meet.test.js
//
// HOW TO MEET IT ON PRIORITY 2 (NC) (Sam, 2026-12-15, on the Funding Dashboard's college drill-in: "for nc priority
// 2 can you add a How to meet it button like the other priorities that lists this in a readable format"; the intro
// revised the same day to "demonstrated by"). What fails without it:
//   N1  the Priority 2 (NC) row carries no How to meet it word, on the COBI tab or the public page;
//   N2  the word does not open the How to meet it dialog, or the passage is not Sam's: the intro verbatim, then an
//       ordered list of exactly three items, each verbatim;
//   N3  the credit rows lose How to maximize funding on the public page;
//   N4  the passage's three ways get a second copy in cpl_funding.js (the attestation form reads the same source);
//   N5  the unchecked Noncredit Priority 2 attestation item loses its How to meet it on the public page;
//   N6  Escape does not return focus to the word.
//
// Run from repo root: `node tests/funding_nc_p2_how_to_meet.test.js`.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const H = require("./lib/cpl_funding_harness.js");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [];
function check(name, ok) { results.push([name, !!ok]); }

const INTRO = "Confirm commitment of Noncredit to Credit CPL transition support completed within the funding period, " +
  "demonstrated by one or more of the following:";
const ITEMS = [
  "Develop a noncredit CPL course to include CPL exploration and/or CPL documentation to transition students to for-credit pathways or from credit to noncredit certificate programs;",
  "Adopt a college and career exploration counseling course to include CPL exploration and/or CPL documentation; or",
  "Designate a noncredit counselor or noncredit transition staff member to work directly with the CPL Lead to develop and/or facilitate CPL petitions and requests."];

const OUTCOMES = { ncLane: "outcomes", ncOutcomes: { "1": [
  { key: "exh", title: "Exhibits built or adopted", share: 0.5, goals: ["A"], unit_word: "exhibits", metric: "Exhibits", metric_src: "nc_exh",
    target_rule: { kind: "pct_floor_cap", of: "nc_cdcp", pct: 0.05, floor: 2, cap: 10 } },
  { key: "course", label: "Priority 2", title: "Noncredit to Credit CPL Transition Support", share: 0.5, goals: ["A"], unit_word: "commitments",
    metric: "Transition support", metric_src: "nc_transition", target_rule: { kind: "fixed", n: 1 } }] } };
const PERF = { as_of: "2026-12-15", suppress_below: 10,
  statewide: { pa_u: 10, nc_exh: 5, nc_cdcp: 196, nc_transition: 0 },
  colleges: { "Mt San Antonio": { pa_u: 100, nc_exh: 5, nc_cdcp: 196, nc_transition: 0 } },
  feeders: {}, unmatched: {}, vet_star: {}, origination: { in_scope: {} } };
const COLLEGE = "Mt San Antonio";

function configure(T, w) {
  const shared = T._getShared();
  T._setShared(Object.assign({}, shared, JSON.parse(JSON.stringify(OUTCOMES)),
    { participationDeadline: "2099-11-01", simpleViewLive: true, pool: Object.assign({}, shared.pool, { nc_portion_pct: 15 }) }));
  T._setElig({ coordOk: true, coord: {}, ncLead: {}, ncTransOk: true, ncTrans: [], ncAttestOk: true, ncP2: {}, ncAttest: {} });
  T.render();
}
function teamTab() {
  const { window } = H.freshDom();
  window.CPL_FUNDING_PERF = JSON.parse(JSON.stringify(PERF));
  H.boot(window);
  configure(window.CPL_FUNDING_TAB, window);
  return { w: window, doc: window.document, T: window.CPL_FUNDING_TAB };
}
function publicPage() {
  const dom = new JSDOM(read("funding-model/index.html"), { runScripts: "outside-only", url: "https://example.org/funding-model/", pretendToBeVisual: true });
  const w = dom.window;
  w.CPL_FUNDING_NO_REMOTE = true;
  w.scrollTo = function () {}; w.scrollBy = function () {};
  w.Element.prototype.scrollIntoView = function () {};
  w.CPL_FUNDING_PERF = JSON.parse(JSON.stringify(PERF));
  ["cpl_funding_data.js", "funding_model_payload.js", "cpl_funding.js"].forEach((f) => w.eval(read(f)));
  const T = w.CPL_FUNDING_TAB;
  Array.from(w.document.querySelectorAll("script:not([src])")).forEach((s) => w.eval(s.textContent));
  configure(T, w);
  return { w, doc: w.document, T };
}
const click = (w, el) => el && el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
function openCollege(w, doc) {
  const tr = Array.from(doc.querySelectorAll("#cplFundTable tr[data-id]")).filter((r) => /San Antonio/.test(r.textContent))[0];
  if (!tr) return null;
  click(w, tr.querySelector("button.cf-chev") || tr.querySelector(".cplfund-caret") || tr);
  return H.drillOf(doc, Array.from(doc.querySelectorAll("#cplFundTable tr[data-id]")).filter((r) => /San Antonio/.test(r.textContent))[0]);
}
function p2Row(drill) {
  return drill.rows.filter((r) => r.classList.contains("cplfund-ncoutrow") && /Transition Support/.test(r.textContent))[0];
}
function dialogChecks(tag, w, doc, btn) {
  click(w, btn);
  const dlg = doc.getElementById("cplFundHowTo");
  const body = dlg && dlg.querySelector(".cplfund-howto-body");
  const paras = body ? Array.from(body.querySelectorAll("p")).map((p) => p.textContent.trim()) : [];
  const lis = body ? Array.from(body.querySelectorAll("ol > li")).map((li) => li.textContent.trim()) : [];
  check(tag + ": the word opens the How to meet it dialog, its heading naming Noncredit Priority 2",
    !!dlg && dlg.hasAttribute("open") && /Noncredit Priority 2/.test(dlg.querySelector("h2").textContent));
  check(tag + ": the intro sentence is Sam's, verbatim (" + paras[0] + ")", paras[0] === INTRO);
  check(tag + ": an ordered list of exactly three items, each verbatim",
    body && body.querySelectorAll("ol").length === 1 && lis.length === 3 && lis.every((t, i) => t === ITEMS[i]));
  dlg.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  check(tag + ": Escape closes it and returns focus to the word", !dlg.hasAttribute("open") && doc.activeElement === btn);
}

const turn = () => new Promise((r) => setTimeout(r, 0));
(async function main() {
  const open = [];
  {
    const { w, doc } = teamTab(); open.push(w);
    const drill = openCollege(w, doc);
    const row = drill && p2Row(drill);
    const btn = row && row.querySelector("button.cf-howbtn");
    check("N1a: the COBI tab's Priority 2 (NC) row carries Explanation of NC Priority 2 on its label cell",
      !!btn && btn.textContent === "Explanation of NC Priority 2" && btn.closest("td").classList.contains("cf-subname"));
    check("N1b: ... and only that row of the drill-in", !!drill && drill.rows.filter((r) => r.querySelector(".cf-howbtn")).length === 1);
    if (btn) dialogChecks("N2 (COBI tab)", w, doc, btn);
  }
  {
    const { w, doc } = publicPage(); open.push(w);
    const drill = openCollege(w, doc);
    const row = drill && p2Row(drill);
    const btn = row && row.querySelector("button.cf-howbtn");
    check("N1c: the public page's Priority 2 (NC) row carries Explanation of NC Priority 2", !!btn && btn.textContent === "Explanation of NC Priority 2");
    const mx = row && Array.from(row.querySelectorAll(".cf-maxbtn")).filter((b) => !b.classList.contains("cf-whybtn"))[0];
    check("N1d: ... and How to maximize funding, as the credit rows do (Sam, 2026-12-17)",
      !!mx && mx.textContent === "How to maximize funding");
    const cr = drill ? drill.rows.filter((r) => /\(CR\)/.test(r.textContent)) : [];
    check("N3: the credit rows still carry How to maximize funding (" + cr.length + ")", cr.length > 0 &&
      cr.every((r) => { const b = r.querySelector(".cf-maxbtn"); return b && b.textContent === "How to maximize funding"; }));
    const item = drill && Array.from(drill.detail[0] ? drill.detail[0].querySelectorAll(".cf-item") : [])
      .filter((s) => /Noncredit Priority 2 attestation/.test(s.textContent))[0];
    const ib = item && item.querySelector('[data-condhowto="nc_p2"]');
    check("N5: the unchecked Noncredit Priority 2 attestation item carries How to meet it on the public page",
      !!ib && ib.textContent === "How to meet it");
    if (btn) dialogChecks("N2 (public page)", w, doc, btn);
  }
  // N4: one source for the three ways.
  {
    const src = read("cpl_funding.js");
    const n = src.split("Designate a noncredit counselor").length - 1;
    check("N4: sentence 3's words appear once in cpl_funding.js (" + n + ")", n === 1);
    check("N4b: the attestation form's examples read the same source", /examples: NC_P2_WAYS\.map/.test(src));
  }
  await turn();
  open.forEach((w) => w.close());
  await turn();
  let pass = 0;
  for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
})();
