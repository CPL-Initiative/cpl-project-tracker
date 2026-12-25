// The Colleges and catalogs card's catalog data headline (Sam, 2026-12-06, 9:13 AM PT, relayed by COBIx: "pool every
// item statewide"), and the Programs card read from the same live census.
//
// WHAT THIS GUARDS:
//   (C1) ⭐ the card's headline is split (Sam, 2026-12-09, r-split-catalog-headline-sam-2026-12-09): "32,809 of 40,550
//        catalog items collected (81%): programs and program outcomes" (38,257 and 86% while the Dec 13 ruling set the
//        tail of 2,293 aside from the programs target; the owner's Dec 15 ruling counts progress against offered
//        programs, so the tail is back in the count), then the course outline items, from
//        kb/status/commons_data.json's catalog_coverage (built here by kb/_catalog_coverage.py over the frozen December
//        6 rows, tests/fixtures/catalog_coverage_2026-12-06.json, with 7 of Allan Hancock's gap set aside, college to
//        confirm, as a census with the set_aside block files them), never a typed-in figure;
//   (C2) the line under it reads the course outline items, the pooled figure, the four fields and the colleges with
//        a saved catalog read, and opens the drill-down;
//   (C3) ⭐ the drill-down opens in the bottom bar's Catalogs tab on the page: one row per college, weakest first (El
//        Camino College first), and a Statewide row; the rows sum back to the headline with no statewide-only line
//        (the typed COCI_ONLY = 713 is gone, #4478);
//   (C4) ⭐ the Programs card reads 17,982 (the live census) when the program-requirements headline's last day lags
//        at 17,906 (its December 3 day), and the headline's figure when the census is older; its target is the
//        headline's (the last day's active less its set_aside, none on December 3), so the date and what is left agree;
//   (C5) without a live catalog_coverage the figure reads TBA, never the older colleges-connected headline;
//   (C6) ⭐ the Offered denominator (the owner, 2026-12-15): a headline day carrying the census's gap as `tail` reads a
//        target of Active in COCI less the not-in-catalog set-aside, the tail left to collect and a computed share;
//        with the Dec 13 switch put back on the tail leaves the target; no share is typed into either file.
// Mutations that turn this red: typing a figure into the card (C1); restoring a statewide-only line (C3); reading the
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

const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"]
  .map((f) => fs.readFileSync(f, "utf8"));
const DATA_PATH = "kb/status/commons_data.json", PR_PATH = "kb/status/program-requirements.json";
const DATA = J(DATA_PATH), PR = J(PR_PATH);

/* The block the builder files, over the frozen rows: the same function, no network. */
const COV = JSON.parse(execFileSync("python3", ["-I", "-c", [
  "import json, sys", "sys.path.insert(0, 'kb')", "import _catalog_coverage as CC",
  "F = json.load(open('tests/fixtures/catalog_coverage_2026-12-06.json'))",
  "rows = [dict(zip(F['fields'], r)) for r in F['rows']]",
  "rows[0].update(gap=rows[0]['gap'] - 7, set_aside=7)",
  "print(json.dumps(CC.block(rows, F['connected'], F['colleges'], '2026-12-06T13:08:20Z', '2026-12-06 13:13Z')))"].join("\n")],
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
  const w = dom.window, store = {}; w.CPL_COMMONS_FRONT_PAGE = true;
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
  check("(C1) ⭐ the headline reads the catalog items: 32,809 of 40,550 (81%)", head === "32,809 of 40,550 catalog items collected (81%): programs and program outcomes", head);
  const sub = col && col.querySelector(".cmf-subline"), st = txt(sub);
  check("(C1) ⭐ the line under it reads the course outline items: 77,412 of 177,472 (44%)", /^Course outline items \(course SLOs and objectives\): 77,412 of 177,472 \(44%\); /.test(st), st);
  check("(C2) the pooled figure stays, small", /; all four pooled 110,221 of 218,022 \(51%\); /.test(st), st);
  check("(C2) the four fields, each less its set-aside, the programs field of offered programs (the owner, 2026-12-15)", /programs 17,982 of 20,275, program outcomes 14,827 of 20,275, course SLOs 41,868 of 88,736, course objectives 35,544 of 88,736/.test(st), st);
  check("(C2) and 118 of 118 colleges with a saved catalog read", /118 of 118 colleges with a saved catalog read$/.test(st), st);
  const subA = sub && sub.querySelector("a");
  check("(C2) the line opens the drill-down in the bar", !!subA && subA.getAttribute("href") === "#commons/bar/catalogs", subA && subA.getAttribute("href"));
  const meters = col ? Array.from(col.querySelectorAll(".cmf-meter")).map((m) => m.getAttribute("aria-label") || "") : [];
  check("(C1) a meter for each line carries its share in words", meters.some((m) => /32,809 of 40,550 catalog items collected, 81 percent/.test(m))
    && meters.some((m) => /77,412 of 177,472 course outline items collected, 44 percent/.test(m)), meters.join(" | "));

  /* (C4) the Programs card: the census leads when the headline lags */
  const pg = txt(card(x.d, "programs") && card(x.d, "programs").querySelector(".cmf-headline"));
  check("(C4) ⭐ the Programs card reads 17,982 while the headline lags at 17,906 (its target the headline's)", /^17,982 of 20,282 /.test(pg) && pg.indexOf("17,906") < 0, pg);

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
  // The typed COCI_ONLY = 713 was a line of its own: no row is marked coci-only, no cell reads that figure alone, and
  // the words never return. (A bare /713/ over the table matched a college's own count once the tail moved the sums.)
  const lone713 = Array.from(tbl.querySelectorAll("td, th")).filter((c) => /^[-−]?713$/.test(txt(c)));
  check("(C3) ⭐ no statewide-only line: each college carries its own set-aside", !coci && !lone713.length && !/COCI[- ]only/i.test(txt(tbl)), txt(coci));
  check("(C3) ⭐ the rows sum back to the headline", got === 110221 && need === 218022, got + " of " + need);
  check("(C3) the Statewide row reads the headline", !!total && txt(total.querySelector('td[data-field="all"]')) === "110,221 of 218,022 (51%)", txt(total));
  check("(C3) every header cell has a scope", Array.from(tbl.querySelectorAll("th")).every((t) => t.hasAttribute("scope")));
  check("(C3) the table scrolls in its own labeled region", !!tbl.querySelector('.cmf-cview-scroll[role="region"][aria-label]'));

  /* (C4) the other way: a census older than the headline's last day leaves the headline's figure */
  const old = clone(COV); old.census_at = "2026-12-02 06:00Z";
  const y = load("#commons", { [DATA_PATH]: dataWith(old), [PR_PATH]: lagging() });
  await y.M.boot(); await settle();
  const pg2 = txt(card(y.d, "programs").querySelector(".cmf-headline"));
  check("(C4) an older census leaves the headline's figure", /^17,906 of 20,282 /.test(pg2), pg2);

  /* (C5) no block: TBA, never the older colleges-connected headline (COBIx on #4267) */
  const z = load("#commons", { [DATA_PATH]: dataWith(null) });
  await z.M.boot(); await settle();
  const h3 = txt(card(z.d, "colleges").querySelector(".cmf-headline"));
  check("(C5) without the block the figure reads TBA, never the colleges connected",
    /^TBA catalog items collected \(the census is not live\)$/.test(h3) && !/colleges with a collected catalog/.test(h3), h3);

  /* (C6) the tail set aside (Sam, 2026-12-13, r-collect-tail-set-aside-sam-2026-12-13): a headline day that carries
     the census's gap as its tail puts the programs at their target, with the share computed and the tail named. */
  /* The rule is tested with its switch on, whatever the committed position: the switch went off on 2026-12-13 (S803n,
     a fixes-main change) because six page checks assume programs are left once the census wrote the tail; it goes
     back on with those checks reading a met target. */
  const PRG_SRC = fs.readFileSync("commons_program_records.js", "utf8");
  check("(C6) the committed switch is a plain true or false on one line", /^  var TAIL_SET_ASIDE = (true|false);$/m.test(PRG_SRC));
  const ON = SCRIPTS.map((s) => (s === PRG_SRC ? s.replace(/^  var TAIL_SET_ASIDE = (true|false);$/m, "  var TAIL_SET_ASIDE = true;") : s));
  const loadOn = (hash, files) => { const keep = SCRIPTS.slice(); SCRIPTS.splice(0, SCRIPTS.length, ...ON); try { return load(hash, files); } finally { SCRIPTS.splice(0, SCRIPTS.length, ...keep); } };
  const PRt = clone(PR), lastT = PRt.headline[PRt.headline.length - 1];
  /* The Dec 14 day as it stood: the census counted no duplicate in COCI until Dec 16, so the fixture carries none. */
  Object.assign(lastT, { active: 20282, complete: 15795, gaps_noted: 2234, set_aside: 163, duplicate_in_coci: 0, tail: 2090 });
  const xo = loadOn("#commons", { [DATA_PATH]: dataWith(COV), [PR_PATH]: PRt });
  const Rt = xo.w.CPL_PROGRAM_RECORDS.compute(PRt);
  check("(C6) with the Dec 13 switch put back on, the tail leaves the target: 18,029, nothing left",
    Rt.target === 18029 && Rt.left === 0 && Rt.tail === 2090, JSON.stringify([Rt.target, Rt.left, Rt.tail]));
  const xs = load("#commons", { [DATA_PATH]: dataWith(COV), [PR_PATH]: PRt });
  const Rs = xs.w.CPL_PROGRAM_RECORDS.compute(PRt);
  check("(C6) ⭐ as shipped the target is the offered programs: Active in COCI less the 163 not in catalog, 20,119, with 2,090 left, 89.6% collected",
    Rs.target === 20119 && Rs.left === 2090 && Rs.tail === 0 && Rs.notInCatalog === 163 && Rs.target + Rs.flagged.not_in_catalog === Rs.active
    && (Math.round(Rs.share * 1000) / 10).toFixed(1) === "89.6", JSON.stringify([Rs.target, Rs.left, Rs.tail, Rs.share]));
  const src = fs.readFileSync("commons_program_records.js", "utf8") + fs.readFileSync("commons_front.js", "utf8");
  check("(C6) ⭐ no share is typed in: neither file holds 88.9 or 89.6", !/88\.9|89\.6/.test(src));
  const v = xs;
  await v.M.boot(); await settle();
  const pageT = txt(v.d.body);
  check("(C6) ⭐ the page names each bucket: offered programs collected, not in catalog flagged, active in COCI",
    /Programs: 18,029 of 20,119 offered programs collected \(89\.6%\)\. Not in catalog: 163 flagged\. Active in COCI: 20,282\./.test(pageT),
    (pageT.match(/Programs: [^.]*\.[^.]*\.[^.]*\./) || [""])[0]);

  finish();
})().catch((e) => { console.error(e); process.exit(1); });
function finish() {
  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + String(why).slice(0, 300))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
}
