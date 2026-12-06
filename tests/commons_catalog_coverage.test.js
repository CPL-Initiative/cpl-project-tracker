// The Colleges and catalogs card's catalog data headline (Sam, 2026-12-06, 9:13 AM PT, relayed by COBIx: "pool every
// item statewide"), and the Programs card read from the same live census.
//
// WHAT THIS GUARDS:
//   (C1) ⭐ the card's headline reads "110,221 of 217,323 catalog data items collected (51%)" from kb/status/
//        commons_data.json's catalog_coverage (built here by kb/_catalog_coverage.py over the frozen December 6 rows,
//        tests/fixtures/catalog_coverage_2026-12-06.json), never a typed-in figure;
//   (C2) the line under it names the four fields and "118 of 118 colleges connected", and opens the drill-down;
//   (C3) ⭐ the drill-down opens in the bottom bar's Catalogs tab on the page: one row per college, weakest first (El
//        Camino College first), the statewide COCI-only line, and a Statewide row; the rows sum back to the headline;
//   (C4) ⭐ the Programs card reads 17,982 (the live census) when the program-requirements headline's last day lags
//        at 17,906 (its December 3 day), and the headline's figure when the census is older;
//   (C5) without a live catalog_coverage the figure reads TBA, never the older colleges-connected headline.
// Mutations that turn this red: typing a figure into the card (C1); dropping the COCI-only line (C3); reading the
// Programs card from the headline alone (C4).
// Run from repo root: `node tests/commons_catalog_coverage.test.js`.
const fs = require("fs");
const { execFileSync } = require("child_process");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));
const num = (s) => Number(String(s).replace(/,/g, ""));

const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_front.js", "commons.js"]
  .map((f) => fs.readFileSync(f, "utf8"));
const DATA_PATH = "kb/status/commons_data.json", PR_PATH = "kb/status/program-requirements.json";
const DATA = J(DATA_PATH), PR = J(PR_PATH);

/* The block the builder files, over the frozen rows: the same function, no network. */
const COV = JSON.parse(execFileSync("python3", ["-I", "-c", [
  "import json, sys", "sys.path.insert(0, 'kb')", "import _catalog_coverage as CC",
  "F = json.load(open('tests/fixtures/catalog_coverage_2026-12-06.json'))",
  "rows = [dict(zip(F['fields'], r)) for r in F['rows']]",
  "print(json.dumps(CC.block(rows, F['coci_only'], F['connected'], F['colleges'], '2026-12-06T13:08:20Z', '2026-12-06 13:13Z')))"].join("\n")],
  { encoding: "utf8" }));

/* The Commons data with the block, and the college rows the frozen day names (so each row's slug resolves). */
function dataWith(cov) {
  const d = clone(DATA);
  if (cov) d.catalog_coverage = cov; else delete d.catalog_coverage;
  return d;
}
/* The program headline lagging at its December 3 day (15,758 complete + 2,148 gaps noted = 17,906). */
function lagging() {
  const p = clone(PR);
  p.headline = p.headline.filter((r) => r.day <= "2026-12-03");
  return p;
}

function load(hash, files) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {};
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  Object.defineProperty(w, "innerHeight", { value: 1000, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.CPL_SESSION = { get: () => null, isFresh: () => true, ensureFresh: () => Promise.resolve(null), authHeaders: (x) => Object.assign({}, x || {}) };
  w.fetch = function (url) {
    url = String(url).split("?")[0];
    const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(clone(body)) });
    if (/rest\/v1|rpc\//.test(url)) return ok([]);
    if (files && url in files) return ok(files[url]);
    if (fs.existsSync(url) && fs.statSync(url).isFile()) return ok(J(url));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
const card = (d, k) => d.querySelector('.cmf-card[data-key="' + k + '"]');

(async function () {
  /* (C1) and (C2) */
  let x = load("#commons", { [DATA_PATH]: dataWith(COV), [PR_PATH]: lagging() });
  await x.M.boot(); await settle();
  const col = card(x.d, "colleges");
  const head = txt(col && col.querySelector(".cmf-headline"));
  check("(C1) ⭐ the headline reads 110,221 of 217,323 catalog data items collected (51%)", head === "110,221 of 217,323 catalog data items collected (51%)", head);
  const sub = col && col.querySelector(".cmf-subline"), st = txt(sub);
  check("(C2) the line under it names the four fields", /^Programs 17,982 of 19,569, program outcomes 14,827 of 20,282, course SLOs 41,868 of 88,736, course objectives 35,544 of 88,736/.test(st), st);
  check("(C2) and 118 of 118 colleges connected", /118 of 118 colleges connected$/.test(st), st);
  const subA = sub && sub.querySelector("a");
  check("(C2) the line opens the drill-down in the bar", !!subA && subA.getAttribute("href") === "#commons/bar/catalogs", subA && subA.getAttribute("href"));
  const meter = col && col.querySelector(".cmf-meter");
  check("(C1) a meter carries the share in words", !!meter && /110,221 of 217,323 catalog data items collected, 51 percent/.test(meter.getAttribute("aria-label")), meter && meter.getAttribute("aria-label"));

  /* (C4) the Programs card: the census leads when the headline lags */
  const pg = txt(card(x.d, "programs") && card(x.d, "programs").querySelector(".cmf-headline"));
  check("(C4) ⭐ the Programs card reads 17,982 while the headline lags at 17,906", /^17,982 of 19,569 /.test(pg) && pg.indexOf("17,906") < 0, pg);

  /* (C3) the drill-down, in the bottom bar on the page */
  const path0 = x.w.location.pathname;
  const fig = col.querySelector("a.cmf-big-link");
  check("(C3) the headline figure opens the Catalogs tab", !!fig && fig.getAttribute("href") === "#commons/bar/catalogs", fig && fig.getAttribute("href"));
  fig.click(); await settle();
  const tbl = x.d.querySelector("#cmf-cview-catalogs .cmf-coverage");
  check("(C3) ⭐ the drill-down opens in the bar on the same page", !!tbl && x.w.location.pathname === path0 && /^#commons\/bar\/catalogs/.test(x.w.location.hash), x.w.location.hash);
  const rows = tbl ? Array.from(tbl.querySelectorAll("tbody tr")) : [];
  const colleges = rows.filter((r) => !/^(coci-only|statewide)$/.test(r.getAttribute("data-coverage")));
  check("(C3) one row per college", colleges.length === COV.colleges.length && colleges.length === 118, colleges.length);
  const names = colleges.slice(0, 5).map((r) => txt(r.querySelector("th")));
  check("(C3) ⭐ weakest first: the five weakest colleges", names.join("|") === "El Camino College|Hartnell College|College of San Mateo|Victor Valley College|Taft College", names.join("|"));
  const all = (r) => txt(r.querySelector('td[data-field="all"]')).match(/^([\d,]+) of ([\d,]+)/);
  let got = 0, need = 0;
  colleges.forEach((r) => { const m = all(r); if (m) { got += num(m[1]); need += num(m[2]); } });
  const coci = rows.filter((r) => r.getAttribute("data-coverage") === "coci-only")[0], total = rows.filter((r) => r.getAttribute("data-coverage") === "statewide")[0];
  check("(C3) ⭐ the COCI-only line is there, statewide only", !!coci && /less 713 needed/.test(txt(coci)), txt(coci));
  check("(C3) ⭐ the rows sum back to the headline", got === 110221 && need - 713 === 217323, got + " of " + need);
  check("(C3) the Statewide row reads the headline", !!total && txt(total.querySelector('td[data-field="all"]')) === "110,221 of 217,323 (51%)", txt(total));
  check("(C3) every header cell has a scope", Array.from(tbl.querySelectorAll("th")).every((t) => t.hasAttribute("scope")));
  check("(C3) the table scrolls in its own labeled region", !!tbl.querySelector('.cmf-cview-scroll[role="region"][aria-label]'));

  /* (C4) the other way: a census older than the headline's last day leaves the headline's figure */
  const old = clone(COV); old.census_at = "2026-12-02 06:00Z";
  const y = load("#commons", { [DATA_PATH]: dataWith(old), [PR_PATH]: lagging() });
  await y.M.boot(); await settle();
  const pg2 = txt(card(y.d, "programs").querySelector(".cmf-headline"));
  check("(C4) an older census leaves the headline's figure", /^17,906 of 19,569 /.test(pg2), pg2);

  /* (C5) no block: TBA, never the older colleges-connected headline (COBIx on #4267) */
  const z = load("#commons", { [DATA_PATH]: dataWith(null) });
  await z.M.boot(); await settle();
  const h3 = txt(card(z.d, "colleges").querySelector(".cmf-headline"));
  check("(C5) without the block the figure reads TBA, never the colleges connected",
    /^TBA catalog data items collected \(the census is not live\)$/.test(h3) && !/colleges with a collected catalog/.test(h3), h3);

  finish();
})().catch((e) => { console.error(e); process.exit(1); });
function finish() {
  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + String(why).slice(0, 300))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
}
