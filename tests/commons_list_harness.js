// A small harness for a kept Commons List (the Exhibits List), used by the suites that once booted the CSR List
// to guard the shared engine (arrival fold, panel resize, top fold). Not a test file itself.
const fs = require("fs");
const { JSDOM } = require("jsdom");

function txt(n) { return (n && n.textContent || "").replace(/\s+/g, " ").trim(); }

const CREDREF = { _generated_at: "2026-11-01T05:19:00+00:00", unified_titles: [
  { ut: "Welding Level 1", issuer: "AWS", cpl_types: ["Industry Certification"], disc_modal: "Welding", top_modal: "0956.50",
    curated_by: "reviewer", curated_at: "2026-10-01", conf_title: 0.9, raw_count: 3,
    articulations: [{ cid: "WELD M1001", sys: "M-ID", local: [{ colleges: ["Norco College"] }] }] },
  { ut: "Apiary Basics", issuer: "", cpl_types: [], disc_modal: "", raw_count: 1, articulations: [] }
] };

function boot(opts) {
  opts = opts || {};
  const hash = opts.hash || "#exhibits/list";
  const intro = opts.intro || "";
  const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body>${intro}<div id="exhibits-root">Loading</div></body></html>`,
    { runScripts: "dangerously", pretendToBeVisual: true, url: "https://localhost/" + hash });
  const w = dom.window;
  Object.keys(opts.local || {}).forEach((k) => w.localStorage.setItem(k, opts.local[k]));
  w.fetch = function (url) {
    url = String(url);
    const ok = function (o) { return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(JSON.parse(JSON.stringify(o))); } }); };
    if (url === "kb/exhibits_review.json") return ok({ schema: 1, written_at: "2026-11-01T05:22:00Z", sources: {}, tiles: {}, steps: {}, colleges: [], held: [] });
    if (url === "kb/exhibits_adoption.json") return ok({ schema: 1, cip_sectors: {}, colleges: [], credentials: {} });
    if (url === "kb/cred_rename_dryrun/collisions.json") return ok({ collisions: [] });
    if (/kb_curation/.test(url)) return ok([]);
    if (/commons\.json/.test(url)) return Promise.resolve({ ok: false, status: 404, json: function () { return Promise.resolve({}); } });
    return Promise.resolve({ ok: false, status: 404, json: function () { return Promise.resolve({}); } });
  };
  w.matchMedia = w.matchMedia || function () { return { matches: false, addListener() {}, removeListener() {} }; };
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.CPL_TABS = { loadScript: function (s, name, cb) {
    if (s === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = fs.readFileSync("commons_list.js", "utf8"); w.document.body.appendChild(e); }
    if (s === "credential_reference_data.js") w[name] = JSON.parse(JSON.stringify(CREDREF));
    setTimeout(cb, 0);
  } };
  const s = w.document.createElement("script"); s.textContent = fs.readFileSync("exhibits.js", "utf8"); w.document.body.appendChild(s);
  const d = w.document;
  const api = {
    w: w, d: d, M: function () { return w.CPL_EXHIBITS; },
    boot: async function () { if (w.CPL_EXHIBITS && w.CPL_EXHIBITS.boot) await w.CPL_EXHIBITS.boot(); await settle(); await settle(); },
    panel: async function (title) {
      const b = Array.from(d.querySelectorAll("button")).find((x) => txt(x) === title);
      if (!b) return null;
      b.click(); await settle(); await settle();
      return d.getElementById("exh-l-panel") || d.querySelector(".exh-l-panel") || d.getElementById("csl-panel") || d.querySelector(".csl-panel");
    }
  };
  return api;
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
