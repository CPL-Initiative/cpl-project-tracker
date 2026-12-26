// Wave 3 item 11 (2026-12-23): the Exhibits tab's Review and Another look addresses land on the Commons Exhibits list
// through the router; the tab's other views keep theirs, and its own words go where the addresses go.
// Run from repo root: node tests/exhibits_review_moved_redirect.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

function land(hash) {
  const html = `<!doctype html><html><body>
    <nav class="cpl-tabs">
      <button class="cpl-tab" data-tab="dashboard">Dashboard</button>
      <button class="cpl-tab" data-tab="commons">CPL Commons</button>
      <button class="cpl-tab" data-tab="exhibits">Exhibits</button>
    </nav>
    <div class="cpl-tab-pane" data-tab="dashboard"></div>
    <div class="cpl-tab-pane" data-tab="commons"></div>
    <div class="cpl-tab-pane" data-tab="exhibits"></div>
  </body></html>`;
  const w = new JSDOM(html, { url: "https://example.org/index.html" + hash, runScripts: "outside-only" }).window;
  w.scrollTo = function () {};
  w.eval(fs.readFileSync("commons_addresses.js", "utf8"));   /* the table the router reads, loaded before it as in the HTML */
  w.eval(fs.readFileSync("tabs.js", "utf8"));
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}
function open(w, tab) { return w.document.querySelector('.cpl-tab-pane[data-tab="' + tab + '"]').classList.contains("active"); }

[["#exhibits/held", "titles"], ["#exhibits/conflict", "titles"], ["#exhibits/another-look", "look"], ["#exhibits/another-look/batch", "look"],
  ["#exhibits/renamed", "renamed"], ["#exhibits/renamed/unacknowledged", "renamed"], ["#exhibits/rename-batch", "rename"], ["#exhibits/list/noissuer", "noagency"]].forEach(function (p) {
  const w = land(p[0]);
  check(p[0] + " opens the Commons Exhibits list on " + p[1], w.location.hash === "#commons/lists/exhibits/" + p[1] && open(w, "commons"), w.location.hash);
});
["#exhibits/list", "#exhibits/credentials"].forEach(function (h) {
  const w = land(h);
  check(h + " opens the Exhibits list of College Collections (retirement item 12)", w.location.hash === "#commons/lists/exhibits" && open(w, "commons"), w.location.hash);
});
["#exhibits", "#exhibits/requests", "#exhibits/rules", "#exhibits/cpl-ai", "#exhibits/helder"].forEach(function (h) {
  const w = land(h);
  check(h + " stays on the Exhibits tab", w.location.hash === h && open(w, "exhibits"), w.location.hash);
});

// The tab itself: it opens on the List, and Renamed titles is what is left of Review.
const settle = async function () { for (let i = 0; i < 20; i++) await new Promise(function (r) { setTimeout(r, 0); }); };
const REVIEW = { schema: 1, written_at: "2026-12-23T12:00:00Z", sources: {}, tiles: { review_list: { unacknowledged: 0 } }, steps: {}, colleges: [],
  review_list: [{ title: "Arc and Gas Welding", kind: "brought back", words: "Renamed once and back in the reference." }],
  held: [{ raw: "a", step: "Proposed", why: "x", colleges: [], title: "T", issuer: "", from: "", ids: [], art: [], could: [], basis: "", same: false, trainers: [], exists: false }] };
const RELATED = { schema: 1, generated_at: "2026-12-23T12:00:00Z", issuers: [], titles: [], paths: {}, families: {}, pending: {}, waiting: [],
  batches: [{ id: "ase", label: "ASE", format: "<name>", rows: [{ current: "ASE A1: Engine Repair", proposed: "", kind_label: "More than one test", why: "", issuer: "", codes: [], locals: 1, adopted: 0, ids: [], paths: [], twins: [] }] }] };
async function tab(hash) {
  const w = new JSDOM('<!doctype html><html><head></head><body><div id="exhibits-root"></div></body></html>',
    { url: "https://example.org/" + hash, runScripts: "dangerously" }).window;
  w.fetch = function (url) {
    const u = String(url), body = /exhibits_review\.json/.test(u) ? REVIEW : /exhibits_related\.json/.test(u) ? RELATED : null;
    return Promise.resolve({ ok: !!body, status: body ? 200 : 404, json: function () { return Promise.resolve(body || {}); } });
  };
  w.CPL_SESSION = { get: function () { return null; }, isFresh: function () { return false; }, ensureFresh: function () { return Promise.resolve(null); },
    authHeaders: function () { return {}; }, viewAddress: function (t, fn) { w.__addr = fn; } };
  const s = w.document.createElement("script");
  s.textContent = fs.readFileSync("exhibits.js", "utf8");
  w.document.body.appendChild(s);
  w.CPL_EXHIBITS.boot();
  await settle();
  return w;
}
function word(w, re) { return Array.from(w.document.querySelectorAll("button")).filter(function (b) { return re.test(b.textContent); })[0]; }
(async function () {
  let w = await tab("#exhibits");
  const nav = w.document.querySelector(".exh-views");
  check("the tab opens on the List", w.CPL_EXHIBITS._state.view === "list" && /^List/.test(nav.querySelector("[aria-current=page]").textContent));
  check("the views name Renamed titles with its count, and no Review", /Renamed titles 1/.test(nav.textContent) && !/Review/.test(nav.textContent), nav.textContent);
  const link = Array.from(nav.querySelectorAll("a")).filter(function (x) { return /^Renamed titles/.test(x.textContent); })[0];
  check("Renamed titles opens the Commons list", link && link.getAttribute("href") === "#commons/lists/exhibits/renamed");

  /* Queue and Progress left the tab with step 12: AI Assist holds what they counted. */
  for (const v of ["queue", "queue/later", "progress"]) {
    w = await tab("#exhibits/" + v);
    check("#exhibits/" + v + " goes to the Commons list", w.location.hash === "#commons/lists/exhibits", w.location.hash);
  }

  const failed = results.filter(function (r) { return !r[1]; });
  results.forEach(function (r) { console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : " — " + r[2])); });
  console.log(failed.length ? failed.length + " failed" : results.length + "/" + results.length + " passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
