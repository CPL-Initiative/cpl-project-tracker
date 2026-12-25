// The Collect bar's Programs tab splits "Not complete yet" into its three groups (Sam, 2026-12-14, relayed in S811:
// unblock the programs "Not complete yet" wherever possible; COBIx's Dec 14 report, ask 6).
//
// WHAT THIS GUARDS:
//   (N1) ⭐ the Programs by college table has the three columns Still to pass, Collected with a gap and Set aside, in
//        that order, and no single "Not complete yet" column;
//   (N2) ⭐ each cell is the college's own census figure from commons_data.json (census_gap, census_collected,
//        census_set_aside), never typed in: Allan Hancock College reads 49, 29 and 5 on the fixture;
//   (N3) a college whose census row is not live (the three fields null) reads TBA in all three cells, never 0;
//   (N4) the line above the table says what each group means in plain words and names the census day;
//   (N5) Refresh's rebuild draws the split again from the newer file: a second boot on changed figures shows them.
// Mutations that turn this red: one "Not complete yet" column again (N1); a cell reading Active less complete (N2);
// a null drawn as 0 (N3); dropping the census day (N4).
// Run from repo root: `node tests/commons_bar_not_done_split.test.js`.
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));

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

/* The fixture: the committed file, every college given the three fields (as the builder writes them from the live
   census), Allan Hancock with the report's own figures, and one college with its census row not live. */
function fixture(hancock) {
  const D = clone(DATA);
  D.census_live = Object.assign({}, D.census_live || {}, { at: "2026-12-14T16:15:00Z" });
  let i = 0, offName = null;
  (D.colleges || []).forEach((c) => {
    if (/^Allan Hancock/.test(c.name)) { Object.assign(c, { census_gap: hancock[0], census_collected: hancock[1], census_set_aside: hancock[2] }); return; }
    if (c.harvested && offName == null && !/^Allan Hancock/.test(c.name)) { offName = c.name; Object.assign(c, { census_gap: null, census_collected: null, census_set_aside: null }); return; }
    Object.assign(c, { census_gap: 1 + (i % 3), census_collected: 2, census_set_aside: i++ % 2 });
  });
  return { D, offName };
}

(async function () {
  const { D, offName } = fixture([49, 29, 5]);
  const x = load("#commons/bar/programs", { "kb/status/commons_data.json": D });
  await x.M.boot(); await settle();
  const SL = (c) => x.w.CPL_COMMONS_DATA.slugOf(c);
  const panel = x.d.getElementById("cmf-cview-programs");
  const heads = panel ? Array.from(panel.querySelectorAll("thead th")).map(txt) : [];
  const at = heads.indexOf("Still to pass");
  check("(N1) ⭐ three columns in order, and no single Not complete yet column",
    at > 0 && heads[at + 1] === "Collected with a gap" && heads[at + 2] === "Set aside" && heads.indexOf("Not complete yet") < 0
      && JSON.stringify(x.F.BAR_NOT_DONE) === JSON.stringify(["Still to pass", "Collected with a gap", "Set aside"]), heads.join(" | "));

  const hancock = (D.colleges || []).filter((c) => /^Allan Hancock/.test(c.name))[0];
  const row = (c) => panel && panel.querySelector('tr[data-college="' + SL(c) + '"]');
  const cells = (c) => { const r = row(c); return r ? ["still", "collected", "aside"].map((k) => txt(r.querySelector('td[data-notdone="' + k + '"]'))) : []; };
  check("(N2) ⭐ Allan Hancock reads its census figures 49, 29 and 5", JSON.stringify(cells(hancock)) === JSON.stringify(["49", "29", "5"]), cells(hancock).join(", "));
  const off = [];
  (D.colleges || []).forEach((c) => {
    if (c.census_gap == null || !row(c)) return;
    const want = [c.census_gap, c.census_collected, c.census_set_aside].map((n) => Number(n).toLocaleString("en-US"));
    if (JSON.stringify(cells(c)) !== JSON.stringify(want)) off.push(c.name + ": " + cells(c).join("/") + " vs " + want.join("/"));
  });
  check("(N2) every college's three cells are its own census fields", off.length === 0, off.slice(0, 4).join("; "));

  const offCollege = (D.colleges || []).filter((c) => c.name === offName)[0];
  check("(N3) a college whose census row is not live reads TBA, never 0",
    offCollege && JSON.stringify(cells(offCollege)) === JSON.stringify(["TBA", "TBA", "TBA"]), offCollege && cells(offCollege).join(", "));

  const line = txt(panel && panel.querySelector(".cmf-notdone-h"));
  check("(N4) the line says what each group means and names the census day",
    /Still to pass has no collected record yet/.test(line) && /Collected with a gap has a record with its gap noted/.test(line)
      && /Set aside is active in the state's curriculum inventory/.test(line) && /nightly gap census of Dec 14\./.test(line), line);
  check("(N4) plain words: no glyph in the line", !/[←-⇿☀-➿\u{1F300}-\u{1FAFF}]/u.test(line), line);

  /* (N5) Refresh's second half boots again on the newer file; the split follows it. */
  const next = fixture([12, 70, 1]).D;
  const files = { "kb/status/commons_data.json": next };
  const y = load("#commons/bar/programs", files);
  await y.M.boot(); await settle();
  await y.M.boot(); await settle();
  const r2 = y.d.querySelector('#cmf-cview-programs tr[data-college="' + SL(hancock) + '"]');
  const c2 = r2 ? ["still", "collected", "aside"].map((k) => txt(r2.querySelector('td[data-notdone="' + k + '"]'))) : [];
  check("(N5) a second boot (Refresh's rebuild) draws the newer figures", JSON.stringify(c2) === JSON.stringify(["12", "70", "1"]), c2.join(", "));

  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + String(why).slice(0, 300))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
