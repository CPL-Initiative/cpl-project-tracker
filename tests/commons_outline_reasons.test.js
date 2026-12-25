// The Commons Outlines tab says WHY a college has nothing loaded (Sam, 2026-12-10, S792).
//
// The bottom bar's Outlines tab leads with the colleges that have no SLOs and no objectives loaded. Each one now says
// why, from the builder's cor_needed.outline_reads (kb/_outline_read_state.py): "read filed, not loaded" (its reads are
// on main and no load receipt names them), "read on a branch, not merged" (the read is only on a claude/* branch), or
// its COR still needed group. Sierra, San Mateo and Palo Verde read "partial". The failure mode guarded: a not-loaded
// college listed with no reason.
//
//   (R1) ⭐ every college on the Nothing loaded list carries a reason after its name
//   (R2) ⭐ a read filed on main and not loaded says "read filed ..., not loaded"
//   (R3) ⭐ a read only on a branch says "read on a branch, not merged"
//   (R4) ⭐ a partial college says "partial" on the list and in its table row
//   (R5) a college the block does not name says its reason is TBA, never a bare name
//   (R6) the committed data, when it carries the block, names a reason for every listed college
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
  return { w, d: w.document, M: w.CPL_COMMONS };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }

/* The colleges the live count holds with nothing loaded, as the card computes them. */
function nothingOf(D) {
  const L = D.live && D.live.basis === "live" && D.live.state === "read" && D.live.colleges;
  if (!L) return [];
  return D.colleges.filter((c) => { const r = L[String(c.id)], o = r && r.outcomes; return !!r && !(o && (o.slo_courses_on_active || o.objective_courses_on_active)); });
}

(async function () {
  const base = nothingOf(DATA);
  if (base.length < 4) { check("the committed data holds four colleges with nothing loaded to test with", false, base.length); return finish(); }
  const [filed, branch, part, bare] = base;
  const D = clone(DATA);
  D.cor_needed = D.cor_needed || {};
  const reads = {};
  base.forEach((c) => { reads[c.slug] = { why: "group", words: "No COR source found yet", name: c.name }; });
  reads[filed.slug] = { why: "read_filed", words: "read filed December 10, 2026, not loaded", name: filed.name };
  reads[branch.slug] = { why: "read_on_branch", words: "read on a branch, not merged (claude/test, December 10, 2026)", name: branch.name };
  reads[part.slug] = { why: "group", words: "No COR source found yet", name: part.name, partial: { words: "partial: its pages cover about half", basis: "named" } };
  delete reads[bare.slug];
  D.cor_needed.outline_reads = { colleges: reads };

  const x = load("#commons/bar/outlines", { "kb/status/commons_data.json": D });
  await x.M.boot(); await settle();
  const box = x.d.querySelector(".cmf-cview-nothing");
  const items = box ? Array.from(box.querySelectorAll("li")) : [];
  const byName = (n) => items.find((li) => txt(li.querySelector("a")) === n);
  check("(R1) ⭐ every college on the Nothing loaded list carries a reason after its name",
    items.length === base.length && items.every((li) => { const t = txt(li), n = txt(li.querySelector("a")); return t.length > n.length + 3 && t.indexOf(n + ": ") === 0; }),
    items.map(txt).filter((t) => t.indexOf(": ") < 0).join(" | ") || items.length + " of " + base.length);
  check("(R2) ⭐ a read filed on main and not loaded says so", /: read filed December 10, 2026, not loaded\.$/.test(txt(byName(filed.name))) && byName(filed.name).getAttribute("data-nothing-why") === "read_filed", txt(byName(filed.name)));
  check("(R3) ⭐ a read only on a branch says read on a branch, not merged", /: read on a branch, not merged \(/.test(txt(byName(branch.name))) && byName(branch.name).getAttribute("data-nothing-why") === "read_on_branch", txt(byName(branch.name)));
  const rowOf = (n) => { const r = Array.from(x.d.querySelectorAll("#cmf-cview-outlines tr[data-college]")).find((t) => txt(t.querySelector("th")) === n); return r && r.querySelector("td"); };
  const row = rowOf(part.name);
  check("(R4) ⭐ a partial college says partial on the list and in its table row",
    /; partial: its pages cover about half\.$/.test(txt(byName(part.name))) && byName(part.name).getAttribute("data-partial") === "yes" && /partial: its pages cover about half/.test(txt(row)), txt(byName(part.name)) + " / " + txt(row));
  check("(R5) a college the block does not name says its reason is TBA", /: reason TBA/.test(txt(byName(bare.name))) && byName(bare.name).getAttribute("data-nothing-why") === "unknown", txt(byName(bare.name)));
  const frow = rowOf(filed.name);
  check("(R4) the table row names the reason beside nothing loaded", /nothing loaded: read filed December 10, 2026, not loaded/.test(txt(frow)), txt(frow));

  /* (R6) The committed data: CI builds kb/status/commons_data.json from the PR tree before the tests. */
  const real = DATA.cor_needed && DATA.cor_needed.outline_reads && DATA.cor_needed.outline_reads.colleges;
  if (real) {
    const y = load("#commons/bar/outlines");
    await y.M.boot(); await settle();
    const li = Array.from(y.d.querySelectorAll(".cmf-cview-nothing li"));
    check("(R6) the committed data names a reason for every listed college", li.length && li.every((l) => l.getAttribute("data-nothing-why") !== "unknown"),
      li.filter((l) => l.getAttribute("data-nothing-why") === "unknown").map(txt).join(" | "));
    const want = ["sierra", "college_of_san_mateo", "palo_verde"].filter((s) => base.some((c) => c.slug === s));
    check("(R6) Sierra, San Mateo and Palo Verde read partial when they are listed", want.every((s) => {
      const c = base.find((b) => b.slug === s), l = li.find((e) => txt(e.querySelector("a")) === c.name);
      return l && l.getAttribute("data-partial") === "yes" && /partial: /.test(txt(l)); }), want.join());
  }
  finish();
})().catch((e) => { console.error(e); process.exit(1); });
function finish() {
  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + String(why).slice(0, 300))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
}
