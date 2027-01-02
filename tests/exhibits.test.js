// The Exhibits tab (exhibits.js): Rules, Requests and the CPL-AI recommendations.
//   - Rule 4 (both HTMLs identical) + the nav button / pane / mount / lazy boot, the nav group, both workflows' build
//     step and commit line, CI's builder test, the Commons row's link.
//   - The fields a person's save lands in stay named to Governance and resolved by the overlay sync, and the students
//     read stays reviewer-only, though the List that used them left on 2026-12-27 (their editor is College
//     Collections': tests/cc_title_editor.test.js).
//   - The tab opens on Rules: bare, with a word that names no view, and again on each new visit. Its views row holds its
//     own three views, then the links to the exhibit titles in College Collections and to Exhibit Adoption.
//   - Tokens only in the injected CSS; blue words with no line at rest; no glyphs; American spelling.
//
// The old List and its side panel are guarded against in tests/old_exhibits_list_gone.test.js.
//
// Run from repo root: `npm test` (or `node tests/exhibits.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").trim(); }

// ───────────────────────────── Part A — static invariants ─────────────────────────────
const cpl = fs.readFileSync("CPL_Dashboard.html", "utf8");
const idx = fs.readFileSync("index.html", "utf8");
check("Rule 4: CPL_Dashboard.html === index.html", cpl === idx);
check("nav has the Exhibits button beside CPL Commons (the button renamed 2026-11-02)", /data-tab="commons">CPL Commons<\/button>\s*<button class="cpl-tab" data-tab="exhibits">Exhibits</.test(cpl));
check("pane #tab-exhibits and mount #exhibits-root exist", /id="tab-exhibits" data-tab="exhibits"/.test(cpl) && /id="exhibits-root"/.test(cpl));
check("boot wiring: onActivate('exhibits') loads exhibits.js", /onActivate\('exhibits'[\s\S]{0,300}loadScript\('exhibits\.js', 'CPL_EXHIBITS'/.test(cpl));
const groupsSrc = fs.readFileSync("nav_groups.js", "utf8");
check("nav_groups.js lists 'exhibits' after the Commons", /'commons', 'exhibits'/.test(groupsSrc));
// The daily's build commands live in scripts/daily_build.sh, run by its one build step (S641): read in place.
const daily = fs.readFileSync(".github/workflows/daily-dashboard.yml", "utf8").replace("run: bash scripts/daily_build.sh", "run: bash scripts/daily_build.sh\n" + fs.readFileSync("scripts/daily_build.sh", "utf8"));
const proc = fs.readFileSync(".github/workflows/cer-procedures.yml", "utf8");
check("the daily run builds and commits the review files", /python3 kb\/_build_exhibits_review\.py/.test(daily)
  && /git add kb\/exhibits_review\.json kb\/exhibits_review_courses\.json kb\/exhibits_adoption\.json/.test(daily));
check("the daily build runs after the suggestions it reads", daily.indexOf("_suggest_unclassified.py") < daily.indexOf("_build_exhibits_review.py"));
check("the nightly procedures run rebuilds and commits them", /python3 kb\/_build_exhibits_review\.py/.test(proc)
  && /git add kb\/exhibits_review\.json kb\/exhibits_review_courses\.json kb\/exhibits_adoption\.json/.test(proc)
  && proc.indexOf("_cer_procedures.py --classify") < proc.indexOf("_build_exhibits_review.py"));
check("CI runs the builder's test", /python3 tests\/exhibits_review_build_test\.py/.test(fs.readFileSync(".github/workflows/js-tests.yml", "utf8")));
check("the Commons row links Open Exhibits, at the Exhibits list of College Collections", /tab = "#commons\/lists\/exhibits"[^]*"href": tab, "text": "Open Exhibits"/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8")));
check("the Commons row's home is the Exhibits list of College Collections", /tab = "#commons\/lists\/exhibits"/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8"))
  && /\("exhibit", "Common Exhibit Reference", "#commons\/lists\/exhibits", row_exhibit\)/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8")));
check("the students function is migrated, reviewer-gated and closed to anon",
  (function () {
    const sql = fs.readFileSync("kb/migrations/2026-10-31_exhibit_title_students.sql", "utf8");
    return /is_allowed_reviewer\(\)/.test(sql) && /revoke all on function public\.exhibit_title_students\(text\[\], text\[\]\) from public, anon, authenticated/.test(sql)
      && /c\.n >= 10/.test(sql) && /c\.n between 1 and 9/.test(sql);
  })());
check("the governance map names the read and the tab", (function () {
  const g = JSON.parse(fs.readFileSync("kb/governance_surface_map.json", "utf8"));
  return g.mapped["tab:exhibits"] === "DR-07" && /k|ten|1 to 9/.test(g.dismissed["rpc:exhibit_title_students"] || "");
})());

const src = fs.readFileSync("exhibits.js", "utf8");
check("exhibits.js carries no service key", src.indexOf("service_role") === -1);
check("the governance map names the training sites field", (function () {
  const g = JSON.parse(fs.readFileSync("kb/governance_surface_map.json", "utf8"));
  return g.mapped["field:kb_curation.training_sites_override"] === "DR-07";
})());
check("the overlay sync reads the field and resolves it", /"training_sites_override"/.test(fs.readFileSync("kb/_apply_credential_review.py", "utf8"))
  && /def resolve_sites/.test(fs.readFileSync("kb/_apply_credential_review.py", "utf8")));
check("CI runs the sites test", /python3 tests\/credential_review_sites_test\.py/.test(fs.readFileSync(".github/workflows/js-tests.yml", "utf8")));
const cssStart = src.indexOf("var CSS = [");
const cssBlock = src.slice(cssStart, src.indexOf("].join(", cssStart));
check("the injected CSS names no raw hex color", !/#[0-9a-fA-F]{3,8}\b/.test(cssBlock));
check("the injected CSS uses First Light tokens", /var\(--link-text\)/.test(cssBlock) && /var\(--seal-blue-text\)/.test(cssBlock) && /var\(--surface\)/.test(cssBlock));
check("⭐ a word that acts is blue and 24px tall, with no fill and no line at rest; the line comes under the pointer and on focus (Sam, 2026-12-27)",
  /button\.exh-w \{ all:unset;[^}]*min-height:24px; color:var\(--link-text\); text-decoration:none;/.test(cssBlock)
  && /\.exh-wrap a \{ color:var\(--link-text\); text-decoration:none;/.test(cssBlock)
  && /\.exh-wrap a:is\(:hover, :focus-visible\), button\.exh-w:is\(:hover, :focus-visible\) \{ text-decoration:underline; \}/.test(cssBlock));
check("a focus ring is drawn", /:focus-visible[^{]*\{ outline:2px solid var\(--seal-blue\)/.test(cssBlock));
check("reduced motion is honored", /prefers-reduced-motion: reduce/.test(cssBlock));
check("American spelling in the source", !/\b(colour|behaviour|organisation|analyse|centre|cancelled|catalogue|whilst|amongst)\b/i.test(src));

// ───────────────────────────── Part B — the tab in jsdom ─────────────────────────────
const REVIEW = { schema: 1, written_at: "2026-12-27T08:00:00Z", sources: {}, tiles: { names: { n: 1, of: 2, waiting: 1 }, aligned: { n: 0, of: 0 } }, steps: {}, colleges: [], held: [],
  review_list: [{ title: "Arc and Gas Welding", kind: "brought back", words: "Renamed once and back in the reference." }] };
function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="exhibits-root" style="border:1px dashed;padding:28px;">Loading</div></body></html>',
    { url: "https://example.org/" + hash, runScripts: "dangerously" });
  const w = dom.window, loads = [];
  w.fetch = function (url) {
    const ok = String(url) === "kb/exhibits_review.json";
    return Promise.resolve({ ok: ok, status: ok ? 200 : 404, json: function () { return Promise.resolve(ok ? JSON.parse(JSON.stringify(REVIEW)) : {}); } });
  };
  w.CPL_SESSION = { ensureFresh: function () { return Promise.resolve(null); }, authHeaders: function () { return { apikey: "anon-key" }; } };
  w.CPL_TABS = { loadScript: function (f, name, cb) { loads.push(f); setTimeout(cb, 0); } };
  const s = w.document.createElement("script"); s.textContent = src; w.document.body.appendChild(s);
  return { w: w, d: w.document, M: w.CPL_EXHIBITS, root: w.document.getElementById("exhibits-root"), loads: loads };
}
function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
async function settle() { for (let i = 0; i < 8; i++) await tick(); }
function open(d) { return txt(d.querySelector('.exh-views [aria-current="page"]')); }

(async function () {
  let t = load("#exhibits");
  await t.M.boot(); await settle();
  const row = Array.from(t.d.querySelectorAll(".exh-views > *")).map(function (e) { return txt(e) + (e.getAttribute("href") ? " -> " + e.getAttribute("href") : ""); });
  check("⭐ the views row: Rules, Requests and CPL-AI, then the ways out to the exhibit titles and the college matrix", row.join(" | ")
    === "Rules | Requests | CPL-AI recommendations | The exhibit titles, in College Collections -> #commons/lists/exhibits | Renamed titles 1 -> #commons/lists/exhibits/renamed | The college matrix, in Exhibit Adoption -> #exhibit-adoption", row.join(" | "));
  check("the pane's loading placeholder leaves with the first draw", !t.root.hasAttribute("style"));
  check("the CSS is injected once", (t.M.render(), t.d.querySelectorAll("#exh-css").length === 1));
  check("no emoji or pictograph on the tab", !/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(txt(t.root)));
  const at = {};
  for (const h of ["#exhibits", "#exhibits/nowhere", "#exhibits/constructor", "#exhibits/rules", "#exhibits/requests", "#exhibits/cpl-ai"]) {
    t = load(h); await t.M.boot(); await settle();
    at[h] = open(t.d);
  }
  check("⭐ a bare address and a word that names no view open Rules; each view opens from its own", JSON.stringify(at) === JSON.stringify({ "#exhibits": "Rules", "#exhibits/nowhere": "Rules", "#exhibits/constructor": "Rules",
    "#exhibits/rules": "Rules", "#exhibits/requests": "Requests", "#exhibits/cpl-ai": "CPL-AI recommendations" }), JSON.stringify(at));
  t.w.location.hash = "#exhibits";
  t.w.dispatchEvent(new t.w.CustomEvent("cpl-tab-activated", { detail: { tab: "exhibits" } })); await settle();
  check("a new visit reads its address and starts on Rules, never on the last view (Sam, 2026-10-21)", open(t.d) === "Rules", open(t.d));
  check("Exhibits lifts the page's 1400px cap in its own CSS (Sam, 2026-11-21)", /#tab-exhibits \.main-container \{ max-width:none;/.test(src));

  const failed = results.filter(function (r) { return !r[1]; });
  results.forEach(function (r) { console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "\n     " + r[2])); });
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
