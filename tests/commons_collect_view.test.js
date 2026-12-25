// The Collect cards and the Collect detail view (Sam, December 3, 2026, 6:58 AM PT, correcting the reading of his
// Dec 2, 3:30 PM PT ruling: he did not ask to move Collect into a bottom bar; he meant that a click that opens a new
// view opens it in a side or bottom bar on the page). #4102 built the misreading; this guards its supersession.
//
// WHAT THIS GUARDS:
//   (V1) ⭐ the Collect group heading and its three cards (Colleges and catalogs, Programs, Courses data) render, with
//        their Collect, Curate and Connect marks and the "Collect: n of 3 cards need action" line;
//   (V2) ⭐ nothing of a sticky Collect bar is on the page: no .cmf-cbar, and no Collect detail view until a click;
//   (V3) ⭐ a Collect card's count opens a bottom bar on the page with that tab's table, the address moves to
//        #commons/bar/<tab> and location.pathname never changes;
//   (V4) a College Data Collection link on a Collect card opens the view too, at its tab; the card's title still folds;
//   (V5) ⭐ the view keeps the six tabs, the college picker, the grip's bounds (50vh, 160px, 92vh) and Close, which
//        takes it off the page and returns the address to #commons;
//   (V6) every Priority List job points at a card on the page, and the goals sit on the cards again;
//   (V7) a reload on #commons/bar/<tab>/college/<slug> opens the view there; nothing is stored.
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
const DATA = J("kb/status/commons_data.json");

function load(hash, o) {
  o = o || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || "#commons"), runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}; w.CPL_COMMONS_FRONT_PAGE = true;
  w.__store = store;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  if (o.width) Object.defineProperty(w, "innerWidth", { value: o.width, configurable: true });
  Object.defineProperty(w, "innerHeight", { value: o.height || 1000, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.CPL_SESSION = { get: () => null, isFresh: () => true, ensureFresh: () => Promise.resolve(null), authHeaders: (x) => Object.assign({}, x || {}) };
  w.fetch = function (url) {
    url = String(url).split("?")[0];
    const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(clone(body)) });
    if (/rest\/v1|rpc\//.test(url)) return ok([]);
    if (o.files && url in o.files) return ok(o.files[url]);
    if (fs.existsSync(url) && fs.statSync(url).isFile()) return ok(J(url));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, F: w.CPL_COMMONS_FRONT };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
function key(w, el, k) { el.dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true })); }

(async function () {
  let x = load("#commons");
  await x.M.boot(); await settle();
  const d = x.d, F = x.F, path0 = x.w.location.pathname;

  /* (V1) */
  const grp = d.querySelector('.cmf-group[data-group="collect"]');
  const keys = grp ? Array.from(grp.querySelectorAll(".cmf-card[data-key]")).map((c) => c.getAttribute("data-key")) : [];
  check("(V1) ⭐ a Collect group heading holds the three Collect cards", !!grp && txt(grp.querySelector(".cmf-group-h")) === "Collect" && keys.join() === "colleges,programs,courses-data", keys.join());
  check("(V1) ⭐ each Collect card carries its three pillar marks", keys.length === 3 && keys.every((k) => {
    const m = grp.querySelector('.cmf-cardmarks[data-card-marks="' + k + '"]');
    return m && (m.querySelectorAll(".cmf-mark[data-pillar]").length === 3 || !!m.querySelector(".cmf-mark-none")); }));
  /* Every open job counts, "COBI is working on" included, as drawMarks() reads JOBS.all: a card whose only open jobs
     sit in that section still needs action (Sam, 2026-12-07, 11:13 AM PT, relayed by COBIx on #4313). */
  const jobs = F.droplist.JOBS.all.map((it) => it.key);
  const need = keys.filter((k) => jobs.some((j) => F.JOB_CARD[j] === k)).length;
  check("(V1) ⭐ a Collect card whose open jobs are all under COBI is working on still counts as needing action, never Nothing waits on you",
    keys.filter((k) => F.droplist.JOBS.all.some((it) => F.JOB_CARD[it.key] === k)).every((k) => !grp.querySelector('.cmf-cardmarks[data-card-marks="' + k + '"] .cmf-mark-none')),
    F.droplist.JOBS.cobi.map((it) => it.key).join());
  check("(V1) ⭐ the Collect line counts its cards with open jobs", txt(grp.querySelector(".cmf-group-total")) === "Collect: " + need + " of 3 cards need action", txt(grp.querySelector(".cmf-group-total")));
  check("(V1) the KEYS list holds the three again", ["colleges", "programs", "courses-data"].every((k) => F.KEYS.indexOf(k) >= 0));

  /* (V2) */
  check("(V2) ⭐ no .cmf-cbar and no sticky Collect bar on the page", !d.querySelector(".cmf-cbar, #cmf-cbar"));
  check("(V2) ⭐ no Collect detail view until a click", !d.getElementById("cmf-cview") && x.w.location.hash === "#commons");

  /* (V3) */
  const fig = d.querySelector('.cmf-card[data-key="colleges"] .cmf-headline a.cmf-big-link');
  check("(V3) the Colleges and catalogs figure is a link to its tab", !!fig && fig.getAttribute("href") === "#commons/bar/catalogs");
  if (!fig) return finish();   /* main before this fix: no Collect card, so nothing below can run */
  fig.click();
  let v = d.getElementById("cmf-cview"), main = d.querySelector(".cmf-page > .cmf-main");
  check("(V3) ⭐ a click on a Collect card's count opens a bottom bar on the page, last in the page's column",
    !!v && v.classList.contains("cmf-sbbar-bottom") && main.lastElementChild === v && v.getAttribute("data-open") === "true");
  check("(V3) ⭐ it shows that tab's table", d.getElementById("cmf-cview-tab-catalogs").getAttribute("aria-selected") === "true"
    && !d.getElementById("cmf-cview-catalogs").hasAttribute("hidden") && d.querySelectorAll("#cmf-cview-catalogs table tbody tr").length > 0);
  check("(V3) ⭐ the address moves to #commons/bar/catalogs and the page never changes", x.w.location.hash === "#commons/bar/catalogs" && x.w.location.pathname === path0, x.w.location.href);
  d.querySelector('.cmf-card[data-key="programs"] .cmf-headline a.cmf-big-link').click();
  check("(V3) the Programs figure moves the view to the Programs table, with the base its column names",
    d.getElementById("cmf-cview-tab-programs").getAttribute("aria-selected") === "true" && txt(d.querySelector("#cmf-cview-programs thead")).indexOf(F.BAR_PROG_COL) >= 0
      && d.querySelectorAll("#cmf-cview").length === 1 && x.w.location.pathname === path0);

  /* (V4) */
  const cdcLink = Array.from(d.querySelectorAll('.cmf-card[data-key="colleges"] a[href^="#collect"]')).filter((l) => !l.hasAttribute("data-onpage"))[0];
  if (cdcLink) { cdcLink.click(); }
  check("(V4) a College Data Collection link on a Collect card opens the view, never another page", !cdcLink || (!!d.getElementById("cmf-cview") && /^#commons\/bar\//.test(x.w.location.hash) && x.w.location.pathname === path0), cdcLink && cdcLink.getAttribute("href") + " -> " + x.w.location.hash);
  const tl = d.querySelector('.cmf-card[data-key="programs"] .cmf-card-tl');
  check("(V4) the card's title still folds the page to it (its own address)", !!tl && tl.getAttribute("href") === "#commons/card/programs");

  /* (V5) */
  const tabs = Array.from(d.querySelectorAll("#cmf-cview [role='tab']")).map((t) => t.getAttribute("data-tab"));
  check("(V5) ⭐ six tabs: Colleges, Catalogs, Programs, Outlines, Sources, More", tabs.join() === "colleges,catalogs,programs,outlines,sources,more", tabs.join());
  d.getElementById("cmf-cview-tab-sources").click();
  check("(V5) a tab press moves the address", x.w.location.hash === "#commons/bar/sources");
  key(x.w, d.getElementById("cmf-cview-tab-sources"), "ArrowRight");
  check("(V5) the arrow keys move between tabs", x.w.location.hash === "#commons/bar/more" && d.activeElement === d.getElementById("cmf-cview-tab-more"));
  d.getElementById("cmf-cview-toggle").click();
  check("(V5) ⭐ Close takes the view off the page and the address returns to #commons", !d.getElementById("cmf-cview") && x.w.location.hash === "#commons");
  const r = load("#commons/bar/catalogs", { height: 1000 });
  await r.M.boot(); await settle();
  const grip = r.d.getElementById("cmf-cview-grip"), rb = r.d.getElementById("cmf-cview");
  check("(V5) ⭐ open, the view is 50vh tall", rb && rb.style.height === "500px" && grip.getAttribute("aria-valuenow") === "500", rb && rb.style.height);
  for (let i = 0; i < 30; i++) key(r.w, grip, "ArrowUp");
  check("(V5) ⭐ it stops at 92vh", rb.style.height === "920px");
  for (let i = 0; i < 40; i++) key(r.w, grip, "ArrowDown");
  check("(V5) ⭐ it stops at 160px", rb.style.height === "160px");
  check("(V5) the grip is a keyboard-reachable separator with a name", grip.getAttribute("role") === "separator" && grip.getAttribute("tabindex") === "0" && /Resize/.test(grip.getAttribute("aria-label")));

  /* (V6) */
  const cardKeys = new Set(Array.from(d.querySelectorAll(".cmf-card[data-key]")).map((c) => c.getAttribute("data-key")));
  const dangling = Object.keys(F.JOB_CARD).filter((j) => !cardKeys.has(F.JOB_CARD[j]));
  check("(V6) ⭐ every Priority List job points at a card on the page", !dangling.length, dangling.map((j) => j + ">" + F.JOB_CARD[j]).join());
  check("(V6) the goals sit on the cards again, word for word", ["colleges", "programs", "courses-data"].every((k) => GOALS.cards[k]
    && txt(d.querySelector('.cmf-card[data-key="' + k + '"] .cmf-goal-l')) === "100% means: " + GOALS.cards[k].goal) && !GOALS.bar);
  check("(V6) ⭐ the terms hand-over sits on the Courses data card", !!d.querySelector('#courses-data .cmf-check[data-ref="terms"]'));

  /* (V7) */
  const slug = (DATA.colleges[0] && (DATA.colleges[0].slug || "")) || "";
  const z = load("#commons/bar/outlines/college/" + encodeURIComponent(r.d.querySelector("#cmf-cview-pick option:nth-child(2)").value));
  await z.M.boot(); await settle();
  const picked = z.d.getElementById("cmf-cview-pick");
  check("(V7) a reload on #commons/bar/outlines/college/<slug> opens there, the college picked, one table row",
    !!picked && picked.value !== "" && z.d.getElementById("cmf-cview-tab-outlines").getAttribute("aria-selected") === "true"
      && z.d.querySelectorAll("#cmf-cview-outlines tbody tr").length === 1, z.w.location.hash);
  /* (V8) The links COBIx found leaving the page (#4126 follow-up): the per-college line opens that college's row in
     the Colleges tab, and "More collection detail" and the Colleges method send to the More tab. */
  const line = z.d.querySelector(".cmf-cview-college-line a");
  check("(V8) ⭐ the per-college line opens that college in the Colleges tab, never another page",
    !!line && /^#commons\/bar\/colleges\/college\//.test(line.getAttribute("href")) && !line.hasAttribute("data-leave"), line && line.getAttribute("href"));
  const leaving = Array.from(z.d.querySelectorAll('#cmf-cview-more a, .cmf-line a, .cmf-card[data-key="colleges"] .cmf-method a'))
    .filter((l) => /^#collect(\/integrations)?$/.test(l.getAttribute("href") || ""));
  check("(V8) ⭐ More collection detail and the Colleges method send to the More tab", !leaving.length, leaving.map((l) => l.getAttribute("href")).join());

  const pv = picked && picked.value;
  z.d.getElementById("cmf-cview-toggle").click();
  check("(V7) the pick leaves with the view and nothing is stored", JSON.stringify(z.w.__store).indexOf(pv) < 0 && !/bar|cview/i.test(Object.keys(z.w.__store).join()) && z.w.location.hash === "#commons");

  finish();
})().catch((e) => { console.error(e); process.exit(1); });
function finish() {
  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + String(why).slice(0, 300))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
}
