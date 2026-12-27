// A small harness for a kept Commons List (the Programs List, #program-requirements/list), used by the suites that guard
// the shared engine (arrival fold, panel resize, top fold). It booted the CSR List until that left, then the Exhibits List
// until December 27, 2026. Not a test file itself.
const fs = require("fs");
const { JSDOM } = require("jsdom");

function txt(n) { return (n && n.textContent || "").replace(/\s+/g, " ").trim(); }

const COCI = { _source: "COCI program export, 2026-06-17", colleges: ["L.A. VALLEY", "CERRITOS"], awards: ["A.A. Degree", "A.S. Degree"], statuses: ["Active"],
  rows: [[0, "10001", "Welding Technology", "0956.50", "48.0508", 1, 0, "18.00-24.00", 0, 1], [1, "10003", "Nursing", "1230.10", "51.3801", 0, 0, "", 0, 1],
    [0, "10002", "Accounting, \"Basic\"", "0502.00", "52.0301", 0, 0, "60.00-60.00", 0, 1]] };
const LIVE = { "10001": "Los Angeles Valley College", "10002": "Los Angeles Valley College", "10003": "Cerritos College" };
const RECORDS = [["Los Angeles Valley College", "10001", "Welding Technology", "equal"], ["Cerritos College", "10003", "Nursing", "unequal"]].map((r) => ({
  college: r[0], control_number: r[1], program_title: r[2], checked: false, checks: { coverage: true, invented: true, arithmetic: r[3] }, display: {}, _light: true }));

function boot(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="program-requirements-root"></div></body></html>',
    { runScripts: "dangerously", pretendToBeVisual: true, url: "https://localhost/" + (opts.hash || "#program-requirements/list") });
  const w = dom.window, d = w.document;
  Object.keys(opts.local || {}).forEach((k) => w.localStorage.setItem(k, opts.local[k]));
  w.fetch = (url) => /kb\/status\/commons\.json/.test(String(url)) ? Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) }) : new Promise(() => {});
  w.matchMedia = w.matchMedia || function () { return { matches: false, addListener() {}, removeListener() {} }; };
  w.HTMLElement.prototype.scrollIntoView = function () {};
  const run = (file) => { const e = d.createElement("script"); e.textContent = fs.readFileSync(file, "utf8"); d.body.appendChild(e); };
  w.CPL_TABS = { loadScript: function (s, name, cb) {
    if (s === "commons_list.js" || s === "commons_page.js") run(s);
    if (s === "coci_programs_data.js") w[name] = JSON.parse(JSON.stringify(COCI));
    setTimeout(cb, 0);
  } };
  run("commons_progress.js"); run("program_requirements.js");
  return {
    w: w, d: d, list: () => w.CPL_PROGRAM_REQUIREMENTS._listApi(),
    boot: async function () {
      const M = w.CPL_PROGRAM_REQUIREMENTS, S = M._state;
      M.activate();
      S.registry = []; S.records = JSON.parse(JSON.stringify(RECORDS)); S.error = null; S.loading = false;
      S.progress = { active: 3, activeKeys: {}, activeCollege: Object.assign({}, LIVE), errors: {}, readAt: new Date() };
      M._render();
      await settle(); await settle();
    },
    panel: async function (title) {
      const b = Array.from(d.querySelectorAll("button")).find((x) => txt(x) === title);
      if (!b) return null;
      b.click(); await settle(); await settle();
      return d.getElementById("prl-panel");
    }
  };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 15; i++) await tick(); }
function report(results) {
  let pass = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "\n     " + why)); if (ok) pass++; });
  console.log("\n" + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length && results.length > 0 ? 0 : 1);
}
module.exports = { boot, txt, settle, report };
