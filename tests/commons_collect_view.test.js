// The Collect bar over College Collections: where it stands, its six tabs, its size, its addresses and what its links open
// (Sam, December 3, 2026, 6:58 AM PT, correcting the reading of his Dec 2, 3:30 PM PT ruling: he did not ask to move
// Collect into a bottom bar; he meant that a click that opens a new view opens it in a side or bottom bar on the page).
// The Collect cards whose counts opened it retired with the old front page (College Collections, step 8).
// tests/cc_one_view.test.js holds the real lists beneath it, and where Close, browser Back and the focus go.
//
// WHAT THIS GUARDS:
//   (V1) the model still knows the three Collect cards, whose goals and jobs the tabs and the Priority List read;
//   (V2) ⭐ nothing of the bar is on the page until an address or a press names it;
//   (V3) ⭐ #commons/bar/<tab> opens it after the lists, at that tab's table; a tab press moves the address and the
//        table, and location.pathname never changes;
//   (V4) ⭐ an old #collect link pressed in the bar opens in the bar, at the view it names;
//   (V5) ⭐ the six tabs, the arrow keys, the grip's bounds (50vh, 160px, 92vh) and Close, which takes the bar off the
//        page and gives the lists their address back;
//   (V6) ⭐ every Priority List job names a card the model knows, and each tab says what 100 percent means, word for word;
//   (V7) a reload on #commons/bar/<tab>/college/<slug> opens the bar there; nothing is stored;
//   (V8) ⭐ the per-college line and "More collection detail" stay in the bar (#4126).
// Run from repo root: `node tests/commons_collect_view.test.js`.
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));

const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"]
  .map((f) => fs.readFileSync(f, "utf8"));
const GOALS = J("kb/reference/commons_card_goals.json");
/* The outline hunt open, as a fixture, so the view (V4) opens always names the Collect hunt list by its old address. */
const DATA = J("kb/status/commons_data.json");
DATA.blocked_hunt = J("tests/fixtures/commons_hunt_open.json");

function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {};
  w.__store = store;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  Object.defineProperty(w, "innerHeight", { value: 1000, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.CPL_SESSION = { get: () => null, isFresh: () => true, ensureFresh: () => Promise.resolve(null), authHeaders: (x) => Object.assign({}, x || {}) };
  w.fetch = function (url) {
    url = String(url).split("?")[0];
    const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(clone(body)) });
    if (/rest\/v1|rpc\//.test(url)) return ok([]);
    if (url === "kb/status/commons_data.json") return ok(DATA);
    if (fs.existsSync(url) && fs.statSync(url).isFile()) return ok(J(url));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, F: w.CPL_COMMONS_FRONT };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
/* Another address on the page already drawn, as the tab router says it. */
async function go(x, hash) { x.w.location.hash = hash; x.w.dispatchEvent(new x.w.CustomEvent("cpl-tab-activated", { detail: { tab: "commons" } })); await settle(); }
function key(w, el, k) { el.dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true })); }

(async function () {
  const x = load("#commons");
  await x.M.boot(); await settle();
  const d = x.d, F = x.F, path0 = x.w.location.pathname;

  /* (V1) */
  check("(V1) the KEYS list holds the three Collect cards", ["colleges", "programs", "courses-data"].every((k) => F.KEYS.indexOf(k) >= 0), F.KEYS.join());

  /* (V2) */
  check("(V2) ⭐ no Collect bar until an address or a press names one", !d.getElementById("cmf-cview") && x.w.location.hash === "#commons", x.w.location.hash);

  /* (V3) */
  await go(x, "#commons/bar/catalogs");
  const v = d.getElementById("cmf-cview"), root = d.getElementById("commons-root");
  check("(V3) ⭐ its address opens a bottom bar on the page, after the lists",
    !!v && v.classList.contains("cmf-sbbar-bottom") && v.parentNode.id === "cmn-over" && v.getAttribute("data-open") === "true"
      && !!(root.compareDocumentPosition(v) & x.w.Node.DOCUMENT_POSITION_FOLLOWING) && !root.contains(v), v && v.parentNode && v.parentNode.outerHTML.slice(0, 160));
  if (!v) return finish();   /* no bar, so nothing below can run */
  check("(V3) ⭐ it shows that tab's table", d.getElementById("cmf-cview-tab-catalogs").getAttribute("aria-selected") === "true"
    && !d.getElementById("cmf-cview-catalogs").hasAttribute("hidden") && d.querySelectorAll("#cmf-cview-catalogs table tbody tr").length > 0);
  d.getElementById("cmf-cview-tab-programs").click();
  check("(V3) ⭐ a tab press moves the address to #commons/bar/programs and the page never changes", x.w.location.hash === "#commons/bar/programs" && x.w.location.pathname === path0, x.w.location.href);
  check("(V3) the Programs tab shows the Programs table, with the base its column names, in the one bar",
    d.getElementById("cmf-cview-tab-programs").getAttribute("aria-selected") === "true" && !d.getElementById("cmf-cview-programs").hasAttribute("hidden")
      && d.getElementById("cmf-cview-catalogs").hasAttribute("hidden") && txt(d.querySelector("#cmf-cview-programs thead")).indexOf(F.BAR_PROG_COL) >= 0
      && d.querySelectorAll("#cmf-cview").length === 1);

  /* (V4) COR still needed names the Collect hunt list by its old address. */
  await go(x, "#commons/bar/more/outlines-blocked");
  const old = Array.from(d.querySelectorAll('#cmf-cview-more a[href^="#collect"]')).filter((l) => !l.hasAttribute("data-onpage"))[0];
  if (old) { old.click(); await settle(); }
  check("(V4) ⭐ an old Collect link pressed in the bar opens in the bar, at the view it names, never another page",
    !!old && old.getAttribute("href") === "#collect/hunts" && x.w.location.hash === "#commons/bar/sources" && x.w.location.pathname === path0
      && !!d.getElementById("cmf-cview") && d.getElementById("cmf-cview-tab-sources").getAttribute("aria-selected") === "true",
    (old ? old.getAttribute("href") : "no old link in the view") + " -> " + x.w.location.hash);

  /* (V5) */
  const tabs = Array.from(d.querySelectorAll("#cmf-cview [role='tab']")).map((t) => t.getAttribute("data-tab"));
  check("(V5) ⭐ six tabs: Colleges, Catalogs, Programs, Outlines, Sources, More", tabs.join() === "colleges,catalogs,programs,outlines,sources,more", tabs.join());
  d.getElementById("cmf-cview-tab-outlines").click();
  check("(V5) a tab press moves the address", x.w.location.hash === "#commons/bar/outlines", x.w.location.hash);
  d.getElementById("cmf-cview-tab-sources").click();
  key(x.w, d.getElementById("cmf-cview-tab-sources"), "ArrowRight");
  check("(V5) the arrow keys move between tabs", x.w.location.hash === "#commons/bar/more" && d.activeElement === d.getElementById("cmf-cview-tab-more"));
  d.getElementById("cmf-cview-toggle").click();
  check("(V5) ⭐ Close takes the bar off the page and gives the lists their address back", !d.getElementById("cmf-cview") && x.w.location.hash === "#commons/lists", x.w.location.hash);
  const r = load("#commons/bar/catalogs");
  await r.M.boot(); await settle();
  const grip = r.d.getElementById("cmf-cview-grip"), rb = r.d.getElementById("cmf-cview");
  check("(V5) ⭐ open, the bar is 50vh tall", rb && rb.style.height === "500px" && grip.getAttribute("aria-valuenow") === "500", rb && rb.style.height);
  for (let i = 0; i < 30; i++) key(r.w, grip, "ArrowUp");
  check("(V5) ⭐ it stops at 92vh", rb.style.height === "920px", rb.style.height);
  for (let i = 0; i < 40; i++) key(r.w, grip, "ArrowDown");
  check("(V5) ⭐ it stops at 160px", rb.style.height === "160px", rb.style.height);
  check("(V5) the grip is a keyboard-reachable separator with a name", grip.getAttribute("role") === "separator" && grip.getAttribute("tabindex") === "0" && /Resize/.test(grip.getAttribute("aria-label")));

  /* (V6) The goals file holds one goal a card, and a tab reads its card's: no second copy for the bar. */
  const dangling = Object.keys(F.JOB_CARD).filter((j) => F.KEYS.indexOf(F.JOB_CARD[j]) < 0);
  check("(V6) ⭐ every Priority List job points at a card the model knows", Object.keys(F.JOB_CARD).length > 15 && !dangling.length, dangling.map((j) => j + ">" + F.JOB_CARD[j]).join());
  const TAB_CARD = { catalogs: "colleges", programs: "programs", outlines: "courses-data", sources: "colleges" };
  const goalOff = Object.keys(TAB_CARD).filter((t) => txt(r.d.querySelector("#cmf-cview-" + t + " .cmf-bargoal")) !== "100% means: " + GOALS.cards[TAB_CARD[t]].goal);
  check("(V6) each tab says what 100 percent means, word for word from the goals file", !goalOff.length && !GOALS.bar, goalOff.join());
  check("(V6) ⭐ the terms hand-over is the Courses data card's", F.jobCard({ key: "terms" }) === "courses-data", F.jobCard({ key: "terms" }));

  /* (V7) */
  const slug = r.d.querySelector("#cmf-cview-pick option:nth-child(2)").value, AT = "#commons/bar/outlines/college/" + encodeURIComponent(slug);
  const z = load(AT);
  await z.M.boot(); await settle();
  const picked = z.d.getElementById("cmf-cview-pick");
  check("(V7) a reload on #commons/bar/outlines/college/<slug> opens there, the college picked, one table row",
    slug !== "" && !!picked && picked.value === slug && z.d.getElementById("cmf-cview-tab-outlines").getAttribute("aria-selected") === "true"
      && z.d.querySelectorAll("#cmf-cview-outlines tbody tr").length === 1, z.w.location.hash);
  /* (V8) The links COBIx found leaving the page (#4126 follow-up): the per-college line opens that college's row in
     the Colleges tab, and "More collection detail" names the bar's own views. */
  const line = z.d.querySelector("#cmf-cview-outlines .cmf-cview-college-line a");
  check("(V8) ⭐ the per-college line opens that college in the Colleges tab, never another page",
    !!line && line.getAttribute("href") === "#commons/bar/colleges/college/" + encodeURIComponent(slug) && !line.hasAttribute("data-leave"), line && line.getAttribute("href"));
  await go(z, "#commons/bar/more");
  const more = Array.from(z.d.querySelectorAll("#cmf-cview-more a")).map((l) => l.getAttribute("href") || "");
  const leaving = Array.from(z.d.querySelectorAll("#cmf-cview a")).map((l) => l.getAttribute("href") || "").filter((h) => /^#collect(\/integrations)?$/.test(h));
  check("(V8) ⭐ More collection detail names the bar's own tabs and views, and nothing in the bar goes to the old page",
    /^\d+-college list$/.test(txt(z.d.querySelector("#cmf-cview-more .cmf-line a"))) && ["#commons/bar/colleges", "#commons/bar/more/slos", "#commons/bar/more/dictionary", "#commons/bar/more/apis"].every((h) => more.indexOf(h) >= 0)
      && !leaving.length, more.join(" ") + " | leaving: " + leaving.join());

  await go(z, AT);
  const was = z.d.getElementById("cmf-cview-pick").value;
  z.d.getElementById("cmf-cview-toggle").click();
  await go(z, "#commons/bar/outlines");
  check("(V7) the pick leaves with the bar and nothing is stored", was === slug && z.d.getElementById("cmf-cview-pick").value === ""
    && JSON.stringify(z.w.__store).indexOf(slug) < 0 && !/bar|cview/i.test(Object.keys(z.w.__store).join()), was + " then " + z.d.getElementById("cmf-cview-pick").value + "; " + JSON.stringify(z.w.__store).slice(0, 200));

  finish();
})().catch((e) => { console.error(e); process.exit(1); });
function finish() {
  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + String(why).slice(0, 300))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
}
