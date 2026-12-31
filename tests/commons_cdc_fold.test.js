// College Data Collection in the Collect bar (Sam, December 4, 2026, 7:30 AM PT, verbatim: "Fold the College Data
// Collection page's best metric cards into the CPL Commons cards wherever they fit a card's mission. Show its college
// list rows in the Commons bottom bar, and keep its ETA widgets but start them collapsed when the bar opens. Collect
// stays a column beside Curate and Connect, and any click that opens a new view opens it in a side or bottom bar on the
// page." cpl_memory d-cdc-fold-into-commons-sam-2026-12-04). The Commons cards that carried the folded figures retired
// with the old front page (College Collections, step 8); the bar's rows, figures and addresses stand.
//
// WHAT THIS GUARDS:
//   (F1) ⭐ the figures above the bar's college list are commons_data.js's own tiles() values from
//        kb/status/commons_data.json (never typed in), with the ones the old Commons cards carried;
//   (F2) ⭐ a figure opens what it counts, in the bar: a confidence level its colleges, #commons/bar/colleges/collected
//        the collected colleges, and the More tab's word the API checklist; the page never changes;
//   (F3) ⭐ the bar's Colleges tab draws College Data Collection's own rows (commons_data.js listSection: the same
//        columns, sort words, search and the row that opens in place), never a copy;
//   (F4) ⭐ a college's panel opens as a sidebar beside the view (the Commons tab gives up its width), with its address
//        #commons/bar/colleges/college/<slug>; Close gives the width back;
//   (F5) ⭐ the ETA widgets start collapsed (aria-expanded="false", hidden) each time the bar opens;
//   (F6) ⭐ an old #collect address opens the same view in the bar: #collect, a filter, a view, a college, the hunts;
//   (F7) nothing the bar picks is stored, and a new open remembers no search.
// Mutations that turn this red: a typed figure in the bar (F1); drawing the old simple table in the Colleges tab (F3);
// opening the ETA expanded (F5); leaving #collect on the old page (F6).
// Run from repo root: `node tests/commons_cdc_fold.test.js`.
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));

const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_eta_clock.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"]
  .map((f) => fs.readFileSync(f, "utf8"));
const DATA = J("kb/status/commons_data.json");

const NOW = Date.now();
function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {};
  w.__store = store;
  /* One clock for the page and for the test's own tiles() (S878n, 2026-12-25): a capture's age is read to the
     millisecond, so a college that turned 30 days old between the draw and the compare failed (F1) on main
     (run 51773566781: 88 recent, 27 stale drawn; 87 and 28 computed a moment later). */
  const RealDate = w.Date;
  w.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } };
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  Object.defineProperty(w, "innerWidth", { value: 1400, configurable: true });
  Object.defineProperty(w, "innerHeight", { value: 1000, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.CPL_SESSION = { get: () => null, isFresh: () => true, ensureFresh: () => Promise.resolve(null), authHeaders: (x) => Object.assign({}, x || {}) };
  w.fetch = function (url) {
    url = String(url).split("?")[0];
    const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(clone(body)) });
    if (/rest\/v1|rpc\//.test(url)) return ok([]);
    if (fs.existsSync(url) && fs.statSync(url).isFile()) return ok(J(url));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, F: w.CPL_COMMONS_FRONT, X: w.CPL_COMMONS_DATA };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 60; i++) await tick(); }
async function open(hash) { const x = load(hash); await x.M.boot(); await settle(); return x; }
/* Another address on the page already drawn, as the tab router says it. */
async function go(x, hash) { x.w.location.hash = hash; x.w.dispatchEvent(new x.w.CustomEvent("cpl-tab-activated", { detail: { tab: "commons" } })); await settle(); }

(async function () {
  const x = await open("#commons/bar/colleges");
  const y = x.d, X = x.X, F = x.F, path0 = x.w.location.pathname;
  const CM = X.model(DATA), T = X.tiles(CM).filter(Boolean);
  const list = () => Array.from(y.querySelectorAll("#cmf-cview-colleges table.cdd-table tbody tr[data-id]"));
  const onTab = (k) => y.getElementById("cmf-cview-tab-" + k).getAttribute("aria-selected") === "true";

  /* (F1) */
  const shown = {};
  y.querySelectorAll("#cmf-cview-colleges .cdd-tiles .cdd-tile").forEach((t) => { shown[txt(t.querySelector(".cdd-l"))] = txt(t.querySelector(".cdd-v")); });
  const value = (t) => (t.v === "TBA" || t.tba ? "TBA" : t.parts ? t.parts.map((q) => Number(q[1]).toLocaleString("en-US") + " " + (q[2] || q[0])).join(" ") : t.v);
  const kept = T.filter((t) => t.l !== "Programs active in COCI complete"), off = kept.filter((t) => shown[t.l] !== value(t));
  check("(F1) ⭐ each figure in the bar is commons_data.js's own tile value", kept.length > 9 && !off.length, off.map((t) => t.l + ": " + shown[t.l] + " vs " + value(t)).join("; "));
  check("(F1) the page and the test read one clock, so no capture changes age between the draw and the compare", x.w.Date.now() === NOW && new x.w.Date().getTime() === NOW, String(x.w.Date.now()));
  const act = T.filter((t) => t.l === "Programs active in COCI complete")[0], phead = txt(y.querySelector("#cmf-cview-programs .cmf-headline"));
  check("(F1) programs active in COCI complete is drawn once, in the Programs tab's headline", !!act && !(act.l in shown) && phead.indexOf("; " + act.v.split(" of ")[0] + " complete") > 0 && / complete$/.test(phead), (act && act.v) + " | " + phead);
  check("(F1) ⭐ the figures no card's mission fits stay in the bar", ["Confidence", "Overall completeness", "Read cost per passing program"].every((l) => l in shown), Object.keys(shown).join(" | "));
  check("(F1) ⭐ and the seven the old Commons cards carried stand in it, now that those cards are gone", ["Collected", "Program requirements passing", "Programs still to pass", "Collection freshness", "Student learning outcome (SLO) read waiting", "APIs connected"].every((l) => l in shown)
    && Object.keys(shown).some((l) => /^Colleges with collected student learning outcomes/.test(l)), Object.keys(shown).join(" | "));

  /* (F3) */
  let rows = list();
  check("(F3) ⭐ the Colleges tab draws a College Data Collection row per college", rows.length === DATA.colleges.length, rows.length);
  const heads = Array.from(y.querySelectorAll("#cmf-cview-colleges table.cdd-table thead th")).map(txt);
  check("(F3) ⭐ the same columns, each a sort word", X.COLUMNS.every((c) => heads.some((h) => h.indexOf(c.label) === 0)) && y.querySelectorAll("#cmf-cview-colleges button.cdd-sort").length >= 7, heads.join(" | "));
  check("(F3) its search and its aria-labelled scrolling region come with it", !!y.querySelector("#cmf-cview-colleges #cdd-q") && !!y.querySelector('#cmf-cview-colleges .cdd-wrap[role="region"][aria-label="Colleges"]'));
  const first = rows[0], id = first.getAttribute("data-id");
  first.querySelector("button.cdd-name").click(); await settle();
  check("(F3) ⭐ a college's name opens its row in place", first.querySelector("button.cdd-name").getAttribute("aria-expanded") === "true" || !!y.querySelector('#cmf-cview-colleges button.cdd-name[data-expand="' + id + '"][aria-expanded="true"]'));
  check("(F3) the old simple table is gone from the Colleges tab", !y.querySelector('#cmf-cview-colleges [aria-label="Colleges, their catalogs and course outlines"]'));

  /* (F4) */
  const po = y.querySelector('#cmf-cview-colleges [data-panel-open="' + id + '"]');
  if (po) { po.click(); await settle(); }
  const panel = y.getElementById("cdd-panel"), pane = y.getElementById("tab-commons");
  const c0 = DATA.colleges.filter((c) => String(c.id) === id)[0];
  check("(F4) ⭐ a college's panel opens as a sidebar beside the view, the Commons tab giving up its width",
    !!panel && !panel.hasAttribute("hidden") && panel.classList.contains("cdd-panel-beside") && pane.classList.contains("cmf-cdd-beside") && /px$/.test(pane.style.getPropertyValue("--cmf-cdd-pw")), pane.className);
  check("(F4) ⭐ its address is #commons/bar/colleges/college/<slug>, on this page", x.w.location.hash === "#commons/bar/colleges/college/" + X.slugOf(c0) && x.w.location.pathname === path0, x.w.location.hash);
  y.getElementById("cdd-panel-close").click(); await settle();
  check("(F4) Close gives the width back and the address returns to the list", !pane.classList.contains("cmf-cdd-beside") && !pane.style.getPropertyValue("--cmf-cdd-pw") && x.w.location.hash === "#commons/bar/colleges", x.w.location.hash);

  /* (F5) */
  const tog = () => y.getElementById("cdd-eta-toggle"), fold = () => y.getElementById("cdd-eta-fold");
  check("(F5) ⭐ the ETA widgets start collapsed when the bar opens", !!tog() && tog().getAttribute("aria-expanded") === "false" && fold().hasAttribute("hidden") && fold().querySelector(".eta"));
  tog().click();
  check("(F5) one word opens them", tog().getAttribute("aria-expanded") === "true" && !fold().hasAttribute("hidden"));
  y.querySelector("#cdd-q").value = "zzz"; y.querySelector("#cdd-q").dispatchEvent(new x.w.Event("input"));
  const none = list().length;
  y.getElementById("cmf-cview-toggle").click(); await settle();
  await go(x, "#commons/bar/colleges");
  check("(F5) ⭐ closed and opened again, the ETA widgets start collapsed again", tog().getAttribute("aria-expanded") === "false" && fold().hasAttribute("hidden"));
  check("(F7) a new open of the bar remembers no search", none === 0 && y.querySelector("#cdd-q").value === "" && list().length === DATA.colleges.length, none + " then " + list().length);

  /* (F2) */
  /* The level that counts the fewest colleges, so the filter shows on the list. */
  const level = ["strong", "partial", "limited"].filter((k) => X.listFor(CM, k).length).sort((a, b) => X.listFor(CM, a).length - X.listFor(CM, b).length)[0], nLevel = X.listFor(CM, level).length;
  const word = y.querySelector('#cmf-cview-colleges [data-tile="Confidence"] button[data-filter="' + level + '"]');
  if (word) { word.click(); await settle(); }
  rows = list();
  check("(F2) a confidence level in the bar opens the colleges it counts", !!word && rows.length === nLevel && x.w.location.hash === "#commons/bar/colleges/" + level && onTab("colleges"), x.w.location.hash + " " + rows.length + "/" + nLevel);
  if (word) { y.querySelector('#cmf-cview-colleges [data-tile="Confidence"] button[data-filter="' + level + '"]').click(); await settle(); }
  check("(F2) ⭐ pressed again it lets go: every college, no figure in use, #commons/bar/colleges", list().length === DATA.colleges.length && x.w.location.hash === "#commons/bar/colleges"
    && !y.querySelector('#cmf-cview-colleges .cdd-tiles [aria-pressed="true"]'), x.w.location.hash + " " + list().length);
  await go(x, "#commons/bar/colleges/collected");
  const nColl = X.listFor(CM, "collected").length;
  rows = list();
  check("(F2) ⭐ Collected opens the Colleges tab, filtered to the colleges it counts, on this page",
    x.w.location.hash === "#commons/bar/colleges/collected" && x.w.location.pathname === path0 && rows.length === nColl && X._state.filter === "collected" && onTab("colleges"),
    x.w.location.hash + " " + rows.length + "/" + nColl + " " + X._state.filter);
  y.getElementById("cmf-cview-tab-more").click(); await settle();
  const api = y.querySelector('#cmf-cview-more a[href="#commons/bar/more/apis"]');
  if (api) { api.click(); await settle(); }
  check("(F2) ⭐ the More tab's word opens the API checklist in the bar",
    !!api && x.w.location.hash === "#commons/bar/more/apis" && onTab("more") && !!y.querySelector('#cmf-cview-more [aria-label="The API checklist"]') && x.w.location.pathname === path0, x.w.location.hash);

  /* (F6) */
  const slug = X.slugOf(DATA.colleges[0]);
  const cases = [["#collect", "#commons/bar/colleges", "colleges"], ["#collect/catalogs_stuck", "#commons/bar/colleges/catalogs_stuck", "colleges"],
    ["#collect/apis", "#commons/bar/more/apis", "more"], ["#collect/hunts", "#commons/bar/sources", "sources"],
    ["#collect/college/" + slug, "#commons/bar/colleges/college/" + slug, "colleges"]];
  for (const [from, to, tab] of cases) {
    const z = await open(from);
    check("(F6) ⭐ " + from + " opens the same view in the bar", z.w.location.hash === to && !!z.d.getElementById("cmf-cview")
      && z.d.getElementById("cmf-cview-tab-" + tab).getAttribute("aria-selected") === "true" && !z.d.querySelector(".cdd-trail"), z.w.location.hash);
    if (/college\//.test(from)) check("(F6) the college's address opens its panel beside the view", !!z.d.getElementById("cdd-panel") && !z.d.getElementById("cdd-panel").hasAttribute("hidden"));
    if (/catalogs_stuck/.test(from)) check("(F6) the filter's rows are the ones it counts", z.d.querySelectorAll("#cmf-cview-colleges table.cdd-table tbody tr[data-id]").length === X.listFor(CM, "catalogs_stuck").length);
  }

  /* (F7) */
  check("(F7) nothing the bar picked is stored", !/cdd|bar|cview|eta/i.test(Object.keys(x.w.__store).join()), Object.keys(x.w.__store).join());

  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + String(why).slice(0, 300))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
