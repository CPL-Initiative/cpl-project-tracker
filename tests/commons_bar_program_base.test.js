// The Collect detail view's per-college programs figure names its base (COBIx's blocker 4 on #4102; spec 4.1: a segment must
// not show two bases unlabeled; d-data-collection-two-bases-s648: each figure carries its base).
//
// WHAT THIS GUARDS:
//   (P1) ⭐ the Programs tab's by-college programs column names its base in its header ("live read"), and every cell either draws
//        the live read's Active programs and Active programs with a complete record for that college (data-base live)
//        or says its own base in the cell ("gap census, as of <day>" or "catalog read, as of <day>");
//   (P2) ⭐ the figures are computed from kb/status/commons_data.json's live block, never typed in: Norco College reads
//        its live records.active_passing of programs.active;
//   (P3) ⭐ a college the live count does not hold falls back to the gap census and says so, with the census day;
//   (P4) the Programs-tab college line names its base, so the statewide headline above it and the college line never
//        read as one base.
// Mutations that turn this red: going back to census_programs/census_passing for every row (P2); dropping the label
// from a census cell (P3); renaming the column "Programs passing" again (P1).
// Run from repo root: `node tests/commons_bar_program_base.test.js`.
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));
const fmt = (n) => Number(n).toLocaleString("en-US");

const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"]
  .map((f) => fs.readFileSync(f, "utf8"));
const DATA = J("kb/status/commons_data.json");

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
  return { w, d: w.document, M: w.CPL_COMMONS, F: w.CPL_COMMONS_FRONT };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }

(async function () {
  const live = DATA.live || {}, LC = live.basis === "live" && live.state === "read" ? live.colleges || {} : {};
  const bySlug = {};
  (DATA.colleges || []).forEach((c) => { bySlug[c.name] = c; });
  const nameOf = (tr) => txt(tr.querySelector("th"));

  /* (P1) and (P2): the whole Programs tab (the Colleges tab draws College Data Collection's own rows since Sam's 2026-12-04 ruling) */
  const x = load("#commons/bar/programs");
  await x.M.boot(); await settle();
  const SL = (c) => x.w.CPL_COMMONS_DATA.slugOf(c);
  const panel = x.d.getElementById("cmf-cview-programs");
  const heads = Array.from(panel.querySelectorAll("thead th")).map(txt);
  check("(P1) ⭐ the column header names its base", heads.indexOf(x.F.BAR_PROG_COL) >= 0 && /live read/.test(x.F.BAR_PROG_COL) && heads.indexOf("Programs passing") < 0, heads.join(" | "));
  const rows = Array.from(panel.querySelectorAll("tbody tr[data-college]"));
  check("(P1) the tab draws a row per college", rows.length === (DATA.colleges || []).length, rows.length);
  const off = [];
  let liveRows = 0;
  rows.forEach((tr) => {
    const td = tr.querySelectorAll("td")[0], c = bySlug[nameOf(tr)], base = td.getAttribute("data-base"), t = txt(td);
    if (t === "TBA") return;
    if (base === "live") {
      const r = c && LC[String(c.id)];
      liveRows++;
      if (!r || t !== fmt(r.records.active_passing) + " of " + fmt(r.programs.active)) off.push(tr.getAttribute("data-college") + ": " + t);
    } else if (!/\((gap census|catalog read), as of [A-Z][a-z]{2} \d{1,2}\)$/.test(t)) off.push(tr.getAttribute("data-college") + ": " + t);
  });
  check("(P1) ⭐ every cell is the column's live base, or carries its own base and day", off.length === 0, off.slice(0, 5).join("; "));
  check("(P2) the live base is used where the live count holds the college", liveRows === rows.filter((tr) => { const c = bySlug[nameOf(tr)]; return c && LC[String(c.id)]; }).length, liveRows);
  const norco = (DATA.colleges || []).filter((c) => /^Norco/.test(c.name))[0], nr = norco && LC[String(norco.id)];
  if (nr) {
    const td = panel.querySelector('tr[data-college="' + SL(norco) + '"] td:nth-of-type(1)');
    check("(P2) ⭐ Norco College reads the live read's Active complete of programs active in COCI", txt(td) === fmt(nr.records.active_passing) + " of " + fmt(nr.programs.active), txt(td));
  }

  /* (P3): a college the live count does not hold falls back to the census, labeled */
  const pick = (DATA.colleges || []).filter((c) => c.census_programs != null)[0];
  const D2 = clone(DATA);
  delete D2.live.colleges[String(pick.id)];
  const y = load("#commons/bar/programs", { "kb/status/commons_data.json": D2 });
  await y.M.boot(); await settle();
  const cell = y.d.querySelector('#cmf-cview-programs tr[data-college="' + SL(pick) + '"] td:nth-of-type(1)');
  check("(P3) ⭐ a college the live count misses reads the gap census with its base and day",
    cell && cell.getAttribute("data-base") === "census" && txt(cell).indexOf(fmt(pick.census_passing) + " of " + fmt(pick.census_programs) + " (gap census, as of ") === 0, txt(cell));

  /* (P4): the Programs-tab college line */
  const z = load("#commons/bar/programs/college/" + SL(norco));
  await z.M.boot(); await settle();
  const line = txt(z.d.querySelector("#cmf-cview-programs .cmf-cview-college-line"));
  check("(P4) ⭐ the Programs-tab college line names its base", /\(live read, [A-Z][a-z]{2} \d{1,2}\)/.test(line) && line.indexOf(fmt(nr.records.active_passing) + " of " + fmt(nr.programs.active) + " programs active in COCI complete") >= 0, line);

  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + String(why).slice(0, 300))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
