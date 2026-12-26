// Three faults the Collect bar carried over College Collections, found while the old front page was taken out (2026-12-25).
//
// WHAT THIS GUARDS:
//   (1) a counting change keeps its asterisk when an earlier one has left the 30-day chart. On December 28 the chart opens on
//       November 29, the second of two rule days; read as the first, its 1,182 programs drew as programs collected that day;
//   (2) a catalog address from the data is a link only when it is a web address: a course's panel and the blocked outlines
//       list opened whatever the file held;
//   (3) a college whose catalog has no wall waits on no fix: the scout writes "none", and 11 colleges read "a none blocks our
//       reader at the catalog".
// The words of the hunt rows (no internal name, no person, no UTC time) are cleaned where the file is built:
// tests/collect_hunts_test.py (9).
// Run from repo root: node tests/commons_collect_bar_faults.test.js
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, ".."), B = require(path.join(ROOT, "scripts/build_priority_items.js"));
const results = [], check = (n, c, seen) => results.push([n, !!c, seen]);
const J = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8")), clone = (o) => JSON.parse(JSON.stringify(o));
const txt = (e) => ((e && e.textContent) || "").replace(/\s+/g, " ").trim(), after = (day, n) => new Date(Date.parse(day + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"].map((f) => fs.readFileSync(path.join(ROOT, f), "utf8"));

/* The bar over the page, signed out, over the committed files and any put in their place. */
async function open(hash, files) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}, ok = (b) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(clone(b)) });
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {}; w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.CPL_SESSION = { get: () => null, isFresh: () => true, ensureFresh: () => Promise.resolve(null), authHeaders: (x) => Object.assign({}, x || {}) };
  w.fetch = (url) => { const p = String(url).split("?")[0], f = path.join(ROOT, p);
    if (/rest\/v1|rpc\//.test(p)) return ok([]);
    if (files && files[p]) return ok(files[p]);
    return !/^[a-z]+:/.test(p) && fs.existsSync(f) && fs.statSync(f).isFile() ? ok(JSON.parse(fs.readFileSync(f, "utf8"))) : Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) }); };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  await w.CPL_COMMONS.boot(); for (let i = 0; i < 90; i++) await new Promise((r) => setTimeout(r, 0));
  return { w, d: w.document };
}

(async () => {
  /* (1) the counting change, on the day before the first rule day leaves the chart and on the day it has left. */
  const PR = J("kb/status/program-requirements.json"), RULE = PR.headline.filter((r) => r.counting_change).map((r) => r.day);
  check("the file marks two counting changes a day apart", RULE.length >= 2 && RULE[1] === after(RULE[0], 1), RULE);
  async function chart(last) {
    const H = clone(PR.headline.filter((r) => r.day <= last));
    while (H[H.length - 1].day < last) H.push(Object.assign(clone(H[H.length - 1]), { day: after(H[H.length - 1].day, 1) }));
    const p = await B.loadPage({ files: { "kb/status/program-requirements.json": Object.assign({}, PR, { headline: H }) } }), P = clone(p.F.phaseOne(p.M));
    p.w.close(); return P.daily.collect;
  }
  const both = await chart(after(RULE[1], 28)), one = await chart(after(RULE[1], 29)), at = (D) => D.filter((d) => d.day === RULE[1])[0];
  check("the chart opens on the first rule day, then on the second", both[0].day === RULE[0] && one[0].day === RULE[1], [both[0].day, one[0].day]);
  check("\u2b50 the second change keeps its count and its words once the first has left the chart", at(both).n > 0 && !!at(both).change && at(one).n === at(both).n && at(one).change === at(both).change, [at(both), at(one)]);
  const most = (D) => Math.max.apply(null, D.filter((d) => !d.change && d.n != null).map((d) => d.n));
  check("\u2b50 so no plain day reads as the change's programs", most(one) === most(both) && most(one) < at(one).n, [most(both), most(one)]);

  /* (2) a catalog address that is no web address. */
  const hunt = J("tests/fixtures/commons_hunt_open.json"), C = hunt.colleges.filter((c) => c.hunted && !c.filed && (c.still_taught || []).length);
  C[0].catalog_url = "javascript:alert(1)"; C[1].catalog_url = "http://catalog.example.edu/";
  const files = { "kb/status/commons_data.json": Object.assign(J("kb/status/commons_data.json"), { blocked_hunt: hunt }) };
  const scripted = (x) => Array.from(x.d.querySelectorAll("a[href]")).filter((a) => /^\s*javascript:/i.test(a.getAttribute("href"))).length, cat = (x) => Array.from(x.d.querySelectorAll("#cho-panel a")).filter((a) => /^Open this college's catalog/.test(txt(a)));
  const odd = await open("#commons/course/" + C[0].still_taught[0].control_number, files);
  check("\u2b50 a course's panel links no address that is not a web address", !!odd.d.querySelector("#cho-panel") && !scripted(odd) && !cat(odd).length); odd.w.close();
  const web = await open("#commons/course/" + C[1].still_taught[0].control_number, files);
  check("and links a web address, http too", cat(web).length === 1 && cat(web)[0].getAttribute("href") === "http://catalog.example.edu/", txt(web.d.querySelector("#cho-panel")).slice(0, 120)); web.w.close();
  const list = await open("#commons/bar/more/outlines-blocked", files), outs = Array.from(list.d.querySelectorAll(".cdd-todo-out")).map((a) => a.getAttribute("href"));
  check("\u2b50 the blocked outlines list links the web address and reads TBA for the other", !scripted(list) && outs.includes("http://catalog.example.edu/") && txt(list.d.querySelector("#cdd-blocked")).includes(C[0].college + ". Its catalog, in a new tab: TBA"), outs); list.w.close();

  /* (3) the fix a catalog waits on. */
  const data = J("kb/status/commons_data.json"), pick = data.colleges.filter((c) => c.harvested !== false && c.scout).slice(0, 2);
  pick[0].scout.challenge = "none"; pick[1].scout.challenge = "bot_check";
  const tab = await open("#commons/bar/catalogs", { "kb/status/commons_data.json": data }), X = tab.w.CPL_COMMONS_DATA, CM = X.model(clone(data));
  const fix = (name) => X.stuckFix(CM.colleges.filter((c) => c.name === name)[0], "catalogs"), said = CM.colleges.map((c) => X.stuckFix(c, "catalogs")).filter(Boolean);
  check("\u2b50 a catalog with no wall waits on nothing", fix(pick[0].name) === "" && !said.some((s) => /\bnone\b/.test(s)), said.filter((s) => /none/.test(s)).slice(0, 2));
  check("one behind a wall names it", fix(pick[1].name) === "a bot check blocks our reader at the catalog", fix(pick[1].name));
  check("no row of the Catalogs tab reads it either", !/a none blocks/.test(txt(tab.d.getElementById("cmf-cview-catalogs"))) && tab.d.querySelectorAll("#cmf-cview-catalogs tr[data-college]").length > 100); tab.w.close();

  let bad = 0;
  results.forEach((q) => { console.log((q[1] ? "PASS " : "FAIL ") + q[0] + (q[1] || q[2] == null ? "" : "  [" + JSON.stringify(q[2]).slice(0, 320) + "]")); if (!q[1]) bad++; });
  console.log(results.length - bad + "/" + results.length + " passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
