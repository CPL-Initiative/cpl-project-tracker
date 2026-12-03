// The Collect bar (Sam, December 2, 2026, 3:30 PM PT: "integrate cdc into the commons better...as a bottom bar and
// delete the redundant cards that sit on it"; COBIx's spec). Collect is one bar at the foot of the CPL Commons page,
// sticky and collapsed to one line by default; its three cards (Colleges and catalogs, Programs, Courses data) are gone.
//
// WHAT THIS GUARDS (each a way the bar would break the ruling or the house rules):
//   (B1) ⭐ the three cards are absent from the card grid, and no Collect group is drawn empty;
//   (B2) ⭐ the bar exists, sits last in the page's column, and is collapsed to one line on arrival;
//   (B3) ⭐ the head counts are computed: "Collect: n of 3 lines need action" is the lines with an open Priority List
//        job, the Sources segment is the hunt rows in kb/status/collect_hunts.json, the Outlines segment's "nothing
//        loaded" is the colleges the live count holds with no SLO and no objective, and the "as of" is the data file's
//        written time in PT;
//   (B4) ⭐ the six tabs, and the address: #commons/bar/<tab>[/college/<slug>] opens the bar there, a tab press
//        moves the address, Close returns it to #commons, and an old #commons/card/<key> lands on its tab;
//   (B5) ⭐ the resize bounds: 50vh by default, 160px at the least, 92vh at the most, by the arrow keys on the grip;
//   (B6) ⭐ under 900px the collapsed bar is one button, and that button opens it;
//   (B7) ⭐ no card key is dangling: every JOB_CARD value is a card on the page or a bar line, every bar line the
//        goals file names is a tab, and the terms job's on-page target sits on the Outlines tab;
//   (B8) the goals moved word for word: the bar's tabs draw "100% means: " with the file's words;
//   (B9) a college pick filters the tabs and leaves with the bar (nothing is stored).
// Mutations that turn this red: drawing a Programs card again (B1); opening the bar by default (B2); typing the 225 in
// (B3); dropping a tab or the address (B4); changing BAR_H's bounds (B5); deleting the narrow rule (B6); pointing a job
// at "colleges" again (B7).
// Run from repo root: `node tests/commons_collect_bar.test.js`.
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));

const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_front.js", "commons.js"]
  .map((f) => fs.readFileSync(f, "utf8"));
const GOALS = J("kb/reference/commons_card_goals.json");
const HUNTS = J("kb/status/collect_hunts.json");
const DATA = J("kb/status/commons_data.json");

function load(hash, o) {
  o = o || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || "#commons"), runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {};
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
  const d = x.d, F = x.F;

  /* (B1) */
  const keys = Array.from(d.querySelectorAll(".cmf-card[data-key]")).map((c) => c.getAttribute("data-key"));
  check("(B1) ⭐ the Colleges and catalogs, Programs and Courses data cards are gone", ["colleges", "programs", "courses-data"].every((k) => keys.indexOf(k) < 0) && !d.getElementById("courses-data"), keys.join());
  check("(B1) no card reads those titles", !Array.from(d.querySelectorAll(".cmf-card .cmf-card-t")).some((h) => /^(Colleges and catalogs|Programs|Courses data)$/.test(txt(h))));
  check("(B1) no empty Collect group in the grid", !d.querySelector('.cmf-group[data-group="collect"]'));
  check("(B1) the KEYS list holds none of the three", ["colleges", "programs", "courses-data"].every((k) => F.KEYS.indexOf(k) < 0));

  /* (B2) */
  const bar = d.getElementById("cmf-cbar"), main = d.querySelector(".cmf-page > .cmf-main");
  check("(B2) ⭐ the bar is on the page, the last thing in the page's column", !!bar && main.lastElementChild === bar);
  check("(B2) ⭐ collapsed by default: its body and grip hidden, Open says so, the address stays #commons",
    bar.getAttribute("data-open") === "false" && d.getElementById("cmf-cbar-body").hasAttribute("hidden") && d.getElementById("cmf-cbar-grip").hasAttribute("hidden")
      && d.getElementById("cmf-cbar-toggle").getAttribute("aria-expanded") === "false" && x.w.location.hash === "#commons");
  check("(B2) its CSS is sticky at the bottom", /\.cmf-cbar \{ position:sticky; bottom:0;/.test(fs.readFileSync("commons_front.js", "utf8")));

  /* (B3) */
  const need = F.barNeeds();
  const jobs = Array.from(d.querySelectorAll("#cmf-jobs-list > li[data-job]")).map((li) => li.getAttribute("data-job"));
  const want = ["catalogs", "programs", "outlines"].filter((k) => jobs.some((j) => F.JOB_CARD[j] === "bar/" + k));
  check("(B3) ⭐ the head counts the lines with an open Priority List job", need.slice().sort().join() === want.sort().join() && txt(d.getElementById("cmf-cbar-h")) === "Collect: " + need.length + " of 3 lines need action",
    txt(d.getElementById("cmf-cbar-h")) + " vs " + want.join());
  const seg = (k) => txt(d.querySelector('.cmf-cbar-seg[data-tab="' + k + '"]'));
  check("(B3) ⭐ Sources is the hunt rows file's own count", seg("sources").indexOf("Sources: " + HUNTS.rows.length.toLocaleString("en-US") + " hunt rows") === 0, seg("sources"));
  const LC = DATA.live && DATA.live.colleges;
  const nothing = DATA.colleges.filter((c) => { const r = LC && LC[String(c.id)], o2 = r && r.outcomes; return !!r && !(o2 && (o2.slo_courses_on_active || o2.objective_courses_on_active)); }).length;
  check("(B3) ⭐ Outlines carries the nothing-loaded count, computed", new RegExp(", " + nothing.toLocaleString("en-US") + " nothing loaded").test(seg("outlines")), seg("outlines") + " want " + nothing);
  check("(B3) Credentials reads not measured yet", /Credentials: not measured yet/.test(txt(d.querySelector(".cmf-cbar-segs"))));
  const ms = Date.parse(DATA.written_at), pt = new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" });
  check("(B3) ⭐ the as-of is the data's written time, in PT", txt(d.querySelector(".cmf-cbar-asof")).indexOf(pt + " PT") > 0, txt(d.querySelector(".cmf-cbar-asof")));
  const fewer = clone(HUNTS); fewer.rows = fewer.rows.slice(0, 3);
  const y = load("#commons", { files: { "kb/status/collect_hunts.json": fewer } });
  await y.M.boot(); await settle();
  check("(B3) ⭐ three hunt rows in the file read 3 on the bar", txt(y.d.querySelector('.cmf-cbar-seg[data-tab="sources"]')).indexOf("Sources: 3 hunt rows") === 0);

  /* (B4) */
  const tabs = Array.from(d.querySelectorAll("#cmf-cbar [role='tab']")).map((t) => t.getAttribute("data-tab"));
  check("(B4) ⭐ six tabs: Colleges, Catalogs, Programs, Outlines, Sources, More", tabs.join() === "colleges,catalogs,programs,outlines,sources,more", tabs.join());
  d.querySelector('.cmf-cbar-seg[data-tab="programs"]').click();
  check("(B4) ⭐ a segment opens the bar at its tab and the address follows", bar.getAttribute("data-open") === "true" && x.w.location.hash === "#commons/bar/programs"
    && d.getElementById("cmf-cbar-tab-programs").getAttribute("aria-selected") === "true" && !d.getElementById("cmf-cbar-programs").hasAttribute("hidden") && d.getElementById("cmf-cbar-catalogs").hasAttribute("hidden"), x.w.location.hash);
  d.getElementById("cmf-cbar-tab-sources").click();
  check("(B4) a tab press moves the address", x.w.location.hash === "#commons/bar/sources");
  key(x.w, d.getElementById("cmf-cbar-tab-sources"), "ArrowRight");
  check("(B4) the arrow keys move between tabs", x.w.location.hash === "#commons/bar/more" && d.activeElement === d.getElementById("cmf-cbar-tab-more"));
  d.getElementById("cmf-cbar-toggle").click();
  check("(B4) ⭐ Close collapses it and the address returns to #commons", bar.getAttribute("data-open") === "false" && x.w.location.hash === "#commons");
  const slug = d.querySelector("#cmf-cbar-pick option:nth-child(2)").value;
  const z = load("#commons/bar/outlines/college/" + slug);
  await z.M.boot(); await settle();
  check("(B4) ⭐ a reload on #commons/bar/outlines/college/<slug> opens there, the college picked",
    z.d.getElementById("cmf-cbar").getAttribute("data-open") === "true" && z.d.getElementById("cmf-cbar-tab-outlines").getAttribute("aria-selected") === "true"
      && z.d.getElementById("cmf-cbar-pick").value === slug && z.w.location.hash === "#commons/bar/outlines/college/" + slug, z.w.location.hash);
  check("(B4) the view reports the bar's address for a sign-in link", z.F.barAddress() === "commons/bar/outlines/college/" + slug);
  const old = load("#commons/card/programs");
  await old.M.boot(); await settle();
  check("(B4) ⭐ an old #commons/card/programs link lands on the Programs tab", old.d.getElementById("cmf-cbar").getAttribute("data-open") === "true" && old.w.location.hash === "#commons/bar/programs", old.w.location.hash);

  /* (B5) */
  const r = load("#commons/bar/catalogs", { height: 1000 });
  await r.M.boot(); await settle();
  const grip = r.d.getElementById("cmf-cbar-grip"), rb = r.d.getElementById("cmf-cbar");
  check("(B5) ⭐ open, the bar is 50vh tall", rb.style.height === "500px" && grip.getAttribute("aria-valuenow") === "500", rb.style.height);
  key(r.w, grip, "ArrowUp");
  check("(B5) ArrowUp on the grip grows it by 40px", rb.style.height === "540px");
  for (let i = 0; i < 30; i++) key(r.w, grip, "ArrowUp");
  check("(B5) ⭐ it stops at 92vh", rb.style.height === "920px" && grip.getAttribute("aria-valuemax") === "920", rb.style.height);
  for (let i = 0; i < 40; i++) key(r.w, grip, "ArrowDown");
  check("(B5) ⭐ it stops at 160px", rb.style.height === "160px" && grip.getAttribute("aria-valuemin") === "160", rb.style.height);
  check("(B5) the grip is a keyboard-reachable separator with a name", grip.getAttribute("role") === "separator" && grip.getAttribute("tabindex") === "0" && /Resize/.test(grip.getAttribute("aria-label")));

  /* (B6) */
  const n = load("#commons", { width: 800 });
  await n.M.boot(); await settle();
  const nb = n.d.getElementById("cmf-cbar"), one = n.d.getElementById("cmf-cbar-one");
  check("(B6) ⭐ under 900px the bar is narrow and its one button carries the head line", nb.classList.contains("cmf-cbar-narrow") && txt(one) === txt(n.d.getElementById("cmf-cbar-h")));
  check("(B6) the narrow rule hides all but the one button while collapsed", /\.cmf-cbar-narrow:not\(\[data-open='true'\]\) \.cmf-cbar-head > :not\(\.cmf-cbar-one\) \{ display:none; \}/.test(fs.readFileSync("commons_front.js", "utf8")));
  one.click();
  check("(B6) ⭐ the one button opens the bar", nb.getAttribute("data-open") === "true" && n.w.location.hash === "#commons/bar/colleges");
  check("(B6) at 1280px the bar is not narrow", !bar.classList.contains("cmf-cbar-narrow"));

  /* (B7) */
  const live = new Set(keys.concat(F.BAR_LINES.map((k) => "bar/" + k), ["bar/sources"]));
  const dangling = Object.keys(F.JOB_CARD).filter((j) => !live.has(F.JOB_CARD[j]));
  check("(B7) ⭐ no Priority List job points at a card that is gone", !dangling.length, dangling.map((j) => j + ">" + F.JOB_CARD[j]).join());
  check("(B7) every bar line the goals file names is a tab", Object.keys(GOALS.bar).every((k) => tabs.indexOf(k) >= 0) && !["colleges", "programs", "courses-data"].some((k) => k in GOALS.cards));
  check("(B7) ⭐ the terms hand-over sits on the Outlines tab", !!d.querySelector('#cmf-cbar-outlines .cmf-check[data-ref="terms"]') && !!d.querySelector("#cmf-cbar-outlines #cmf-need-terms"));
  check("(B7) the catalog checks sit on the Catalogs tab", !!d.querySelector('#cmf-cbar-catalogs .cmf-check[data-ref="cdc-catalogs"]') && !!d.querySelector('#cmf-cbar-outlines .cmf-check[data-ref="cdc-outlines"]'));
  check("(B7) no link on the page points at a card that is gone", !d.querySelector('a[href="#courses-data"], a[href^="#commons/card/colleges"], a[href^="#commons/card/programs"], a[href^="#commons/card/courses-data"]'));

  /* (B8) */
  const goalsOk = Object.keys(GOALS.bar).every((k) => txt(d.querySelector('#cmf-cbar-' + k + ' .cmf-goal-l')) === "100% means: " + GOALS.bar[k].goal);
  check("(B8) ⭐ each bar line draws its goal, word for word", goalsOk);
  check("(B8) one measure line per line the file names", Object.keys(GOALS.bar).every((k) => d.querySelectorAll('#cmf-cbar-' + k + ' .cmf-goal-sub').length === GOALS.bar[k].lines.length));

  /* (B9) */
  const pick = z.d.getElementById("cmf-cbar-colleges");
  check("(B9) a picked college narrows the Colleges tab to its row", pick.querySelectorAll("tbody tr").length === 1 && pick.querySelector('tbody tr[data-college="' + slug + '"]'));
  z.d.getElementById("cmf-cbar-toggle").click();
  check("(B9) the pick leaves with the bar and nothing is stored", z.d.getElementById("cmf-cbar-pick").value === "" && JSON.stringify(z.w.__store).indexOf(slug) < 0 && !/bar/i.test(Object.keys(z.w.__store).join()) && z.w.location.hash === "#commons");

  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + String(why).slice(0, 300))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
