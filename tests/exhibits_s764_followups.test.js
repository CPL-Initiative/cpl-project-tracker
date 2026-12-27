// Both ways back on the Exhibits tab, from Sam's Commons review of 2026-12-02 (S764, relayed by COBIx).
//
// WHAT THIS GUARDS:
//   (3) ⭐ #exhibits and its views carry Back to CPL Commons and Back to Priority List; College Data Collection opens over
//        College Collections, so it carries neither.
//        Turns red when: ALSO_JOBS leaves commons_back.js placeBack, or Exhibits leaves it.
// His other two follow-ups, one held list and a save that reads as the review, left with the tab's Queue, Progress and List
// (retirement item 12). College Collections' Exhibits list holds the titles that wait and what settles one
// (tests/canonical_lists_exhibits.test.js).
//
// Run from repo root: `npm test` (or `node tests/exhibits_s764_followups.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle(n) { for (let i = 0; i < (n || 40); i++) await tick(); }

const REVIEW = { schema: 1, written_at: "2026-12-02T05:03:55Z", sources: {}, tiles: { names: { n: 0, of: 0, waiting: 0 }, aligned: { n: 0, of: 0 }, saved_not_folded: 0 }, colleges: [], held: [] };

// ── the Commons tab, as tests/commons_way_back.test.js loads it ──
const PANES = ["commons", "exhibits"];
const COMMONS_SCRIPTS = ["commons_back.js", "commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data_sharing.js", "commons_data_integrations.js",
  "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
function loadCommons(hash) {
  const files = {};
  ["kb/status/commons.json", "kb/status/program-requirements.json", "kb/status/commons_data.json", "kb/reference/industry_credential_skills.json",
    "kb/status/held_subject_codes.json", "kb/status/local_subject_titles.json"].forEach((f) => { files[f] = J(f); });
  ["exhibit", "cr", "course", "subjects"].forEach((k) => { files["kb/status/" + k + ".json"] = J("kb/status/" + k + ".json"); });
  files["kb/status/cdc_integrations.json"] = { integrations: [] };
  files["kb/exhibits_review.json"] = REVIEW;
  const body = '<a class="skip-link" href="#main">Skip to the content</a>' + PANES.map((t) => '<div class="cpl-tab-pane" id="tab-' + t + '" data-tab="' + t + '"><div class="main-container"><div id="' + t + '-root">Loading</div></div></div>').join("");
  const dom = new JSDOM("<!doctype html><html><head></head><body>" + body + "</body></html>", { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {};
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.scrollTo = () => {};
  w.CPL_SESSION = { get: () => null, isFresh: () => true, authHeaders: (x) => Object.assign({ apikey: "anon-key" }, x || {}) };
  w.fetch = function (url) {
    url = String(url);
    const ok = (o) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(o))) });
    if (/rpc\/commons_handover_summary/.test(url)) return ok([]);
    if (/rest\/v1\//.test(url)) return ok([]);
    const hit = files[url.split("?")[0]];
    return hit ? ok(hit) : Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  COMMONS_SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS };
}

(async function () {
  // ── (3) both ways back ──
  for (const hash of ["#exhibits", "#exhibits/requests", "#exhibits/cpl-ai"]) {
    const z = loadCommons(hash);
    await z.M.boot(); await settle();
    z.w.dispatchEvent(new z.w.CustomEvent("cpl-tab-activated", { detail: { tab: "exhibits" } })); await settle();
    const nav = z.d.querySelector("#tab-exhibits > #cpl-back-needs");
    const links = nav ? Array.from(nav.querySelectorAll("a")).map((l) => txt(l) + "=" + l.getAttribute("href")) : [];
    check("(3) ⭐ " + hash + " carries Back to CPL Commons, then Back to Priority List",
      links.join(" ") === "Back to CPL Commons=#commons Back to Priority List=#commons/lists/assist" && z.d.querySelectorAll("#cpl-back-needs").length === 1, links.join(" "));
  }
  const cd = loadCommons("#collect");
  await cd.M.boot(); await settle();
  const cdl = Array.from(cd.d.querySelectorAll("#tab-commons > #cpl-back-needs a")).map(txt);
  check("(3) College Data Collection opens over College Collections, so it carries no way back", cdl.length === 0, cdl.join("|"));

  let pass = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "  ok  " : "  FAIL ") + name + (ok || why === undefined ? "" : "  — " + why)); if (ok) pass++; }
  console.log("\nexhibits_s764_followups.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
