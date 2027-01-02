// No page tells a visitor that a person confirmed or checked a program record, or who read it (Sam, 2026-12-30: "we
// moved away from defining confirmed programs as human curated and somehow confirmed. Now we are using a confidence
// score and multiple measures. seems like we don't need this view and there may be other remnants of it out there").
// CPL Pathways has its own tests; this one holds the other three pages: Program Requirements, a college's drafts for
// review, and the MAP team's queue.
//
// The record under test is the one that would bring the old words back: `checked` is true and `checked_by` holds a name.
// The stand-in database hands that name over on every read, asked for or not, so only the page decides what is drawn.
//   (1) a visitor, and a person whose sign-in is not a reviewer's, see none of the old words and no name anywhere: on
//       Progress, on a call that names the record, on the List (its filters, its drawer, its panel), side by side, or at
//       the retired filter's old address. Spoken names (aria-label, title) count as seen;
//   (2) they see the record's confidence in its place, on the open record;
//   (3) a signed-in reviewer still reads who read the record and the day, and still has Your reading;
//   (4) a college's drafts, on its page in CPL Pathways, and the MAP team's queue name the program and say nothing of a reading;
//   (5) no text in their files holds the old words, on a path these renders reach or not.
// Run from repo root: `npm test` (or `node tests/no_confirmed_by_a_person.test.js`). CPL_PAGES_DIR reads the three pages
// from another folder, which is how this test was shown to fail on the pages as they were before.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const PAGES = process.env.CPL_PAGES_DIR || ".";
const page = (f) => fs.readFileSync(path.join(PAGES, f), "utf8");
const lib = (f) => fs.readFileSync(f, "utf8");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 30; i++) await tick(); }

const NAME = "Dana Reader";
const OLD = [/confirmed by/i, /a person confirmed/i, /checked by/i, /checked record/i, /person.s reading/i, /read against the catalog/i, new RegExp(NAME)];
function found(text) { return OLD.filter((re) => re.test(text)).map(String); }

const REC = {
  college: "Cerritos College", control_number: "42158", program_title: "Field Ironworkers", award: "A.S. Degree",
  catalog_year: "2026-2027", source_url: "https://catalog.example/ironworkers", measure: "units", total_min: 34, total_max: 34,
  checked: true, checked_by: NAME, checked_at: "2026-10-04T17:22:45Z", requirements_fp: "fp-1", idx_fp: "fp-1",
  idx_display_arithmetic: "equal", idx_display_reviewer: "ok", idx_display_here: 1,
  checks: { coverage: true, invented: true, arithmetic: "equal", placed: 1, listed: 1, reviewer: { by: NAME, verdict: "ok" } },
  record: { program: { measure: "units", outcomes: ["Reads plans"] },
    blocks: [{ name: "Core", rule: "all", courses: [{ code: "IWAP 40", units: 4, alternatives: [] }] }] },
  display: { build: "b1", built: "2026-10-04", map: { status: "read" }, counts: { here: 1, courses: 1 }, figure: {}, gaps: [],
    checks: { checked: true, coverage: { listed: 1, placed: 1 }, reviewer: "ok", additions: 0, arithmetic: "equal", confidence_bar: { value: 88 } },
    courses: { "IWAP 40": { title: "Orientation" } } }
};
const COCI = {
  _source: "coci_program_export (COCI program export, 2026-06-17)", colleges: ["CERRITOS"], awards: ["A.S. Degree"], statuses: ["Active"],
  rows: [[0, "42158", "Field Ironworkers", "0956.50", "48.0508", 0, 0, "34"]]
};
const QUEUE = { schema: 1, written_at: "2026-12-30T18:00:00Z", session: 881, decider: "a ruling", unchecked: [], changes: [],
  calls: [{ title: "Read one record", text: "Open it below.", records: [{ college: REC.college, control_number: REC.control_number }] }] };
const COMMONS = { schema: 1, rows: [{ key: "requirements", title: "Common Programs", issues: [],
  pair: [{ n: 1, of: 1, words: "complete at 1 college", open: "#program-requirements/list" }] }] };

// A row's asked columns, by name or by path, and the reader's name whether asked for or not.
function picked(row, select) {
  const o = {};
  select.split(",").forEach((item) => {
    const m = /^(?:(\w+):)?(.+)$/.exec(item), parts = m[2].split(/->>?/);
    let v = row;
    parts.forEach((k) => { v = v == null ? null : v[k]; });
    o[m[1] || parts[parts.length - 1]] = v === undefined ? null : JSON.parse(JSON.stringify(v));
  });
  o.checked_by = NAME;
  return o;
}
/* who: "visitor" (no sign-in), "signed in" (a sign-in the reviewers' tables refuse) or "reviewer". */
function requirements(who, hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="program-requirements-root"></div></body></html>',
    { url: "https://example.org/" + (hash || "#program-requirements"), runScripts: "dangerously" });
  const w = dom.window;
  const put = (s) => { const e = w.document.createElement("script"); e.textContent = s; w.document.head.appendChild(e); };
  const answer = (status, body, n) => Promise.resolve({ ok: status < 300, status: status,
    headers: { get: (k) => (/content-range/i.test(k) && Array.isArray(body) ? (body.length ? "0-" + (body.length - 1) : "*") + "/" + (n == null ? body.length : n) : null) },
    json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) });
  w.fetch = function (url, init) {
    url = String(url);
    const own = /Bearer tok/.test(((init && init.headers) || {}).Authorization || "");
    if (own && who !== "reviewer") return answer(403, { code: "42501", message: "permission denied" });
    if (/program_requirement_records\?/.test(url)) {
      const q = new URL(url).searchParams;
      return answer(200, q.get("display") === "is.null" ? [] : [picked(REC, q.get("select"))]);
    }
    if (/program_record_verdicts\?/.test(url)) return answer(200, []);
    if (/program_source_registry\?/.test(url)) return answer(200, [{ college: REC.college, college_id: 1, catalog_url: "https://catalog.example/", catalog_year: "2026-2027", procedure: null }]);
    if (/coci_college_programs\?/.test(url)) return answer(200, [{ college: REC.college, control_number: REC.control_number }]);
    if (/kb\/status\/commons\.json/.test(url)) return answer(200, COMMONS);
    if (/kb\/status\//.test(url)) return answer(200, QUEUE);
    if (/\/rest\/v1\//.test(url)) return answer(200, []);
    return answer(404, null);
  };
  if (who !== "visitor") {
    const s = { email: "someone@example.edu", access_token: "tok" };
    w.CPL_SESSION = { get: () => s, isFresh: () => true, ensureFresh: () => Promise.resolve(s),
      authHeaders: (x) => Object.assign({ apikey: "anon", Authorization: "Bearer tok" }, x || {}) };
  }
  w.CPL_TABS = { loadScript: function (src, name, cb) {
    if (!w[name]) { if (src === "coci_programs_data.js") w.CPL_COCI_PROGRAMS = JSON.parse(JSON.stringify(COCI)); else if (/^commons/.test(src)) put(lib(src)); }
    setTimeout(cb, 0);
  } };
  put(lib("commons_progress.js"));
  put(page("program_requirements.js"));
  const M = w.CPL_PROGRAM_REQUIREMENTS;
  M.activate();
  /* Everything a person could read or hear on the page: the text, and each spoken or hovered name. */
  const all = () => w.document.body.textContent + " | " + Array.from(w.document.body.querySelectorAll("[aria-label],[title],[placeholder]"))
    .map((n) => [n.getAttribute("aria-label"), n.getAttribute("title"), n.getAttribute("placeholder")].filter(Boolean).join(" | ")).join(" | ");
  return { w: w, d: w.document, M: M, all: all, loaded: async () => { await settle(); await M._idle(); await settle(); } };
}
const button = (root, re) => Array.from(root.querySelectorAll("button")).find((b) => re.test((b.textContent || "").trim()));
async function views(who) {
  const out = {}, t = requirements(who);
  await t.loaded();
  t.M._render(); await settle();
  t.d.querySelectorAll("details").forEach((x) => { x.open = true; });
  out.Progress = t.all();
  const l = requirements(who, "#program-requirements/list");
  await l.loaded();
  out["the List"] = l.all();
  const rec = Array.from(l.d.querySelectorAll(".prl-table tbody button.prl-open")).find((b) => /^Record:/.test(b.getAttribute("aria-label") || ""));
  if (rec) { rec.click(); await settle(); }
  out["the List's drawer"] = rec ? l.all() : "";
  const title = l.d.querySelector(".prl-table tbody td.prl-title button.prl-open");
  if (title) { title.click(); await l.loaded(); }
  const panel = l.d.getElementById("prl-panel");
  if (panel) panel.querySelectorAll("details").forEach((x) => { x.open = true; });
  out["the List's panel"] = panel ? l.all() : "";
  const full = (l.M._state.records || [])[0];
  l.M.openSplit(full); await settle();
  const split = l.d.querySelector(".prh-split");
  out["side by side"] = split ? l.all() : "";
  const old = requirements(who, "#program-requirements/list/checked");
  await old.loaded();
  out["the retired filter's address"] = old.d.querySelector(".prl-table tbody tr") ? old.all() : "";
  return { text: out, full: full, panel: panel, split: split };
}

(async function () {
  // ── (1) and (2) Program Requirements ──
  for (const who of ["visitor", "signed in"]) {
    const v = await views(who), as = who === "visitor" ? "a visitor" : "a person signed in, no reviewer";
    check("(1) " + as + ": the record under test was read by a person, by name", v.full && v.full.checked === true && v.full.checked_by === NAME && !v.full._light, JSON.stringify(v.full && [v.full.checked, v.full.checked_by, v.full._light]));
    Object.keys(v.text).forEach((where) => {
      const hits = found(v.text[where]);
      check("(1) ⭐ " + as + " reads no confirmed or checked by a person, and no name: " + where, v.text[where].length > 200 && !hits.length,
        v.text[where].length + " characters; found " + hits.join(", "));
    });
    [["the List's panel", v.panel], ["side by side", v.split]].forEach(([where, node]) => {
      const bar = node && node.querySelector('.prh-conf [role="img"]');
      check("(2) ⭐ " + as + " reads the record's confidence, first among its checks: " + where, !!bar && bar.getAttribute("aria-label") === "confidence 88 of 100"
        && node.querySelector("dl.prh-checks dt").textContent === "Confidence", node && (node.querySelector("dl.prh-checks") || node).textContent.slice(0, 200));
      check("(1) " + as + " gets no line about a reading: " + where, !!node && !node.querySelector(".prh-state") && !node.querySelector(".prh-verdict"), node && node.textContent.slice(0, 200));
    });
  }

  // ── (3) a signed-in reviewer ──
  const r = await views("reviewer");
  [["the List's panel", r.panel], ["side by side", r.split]].forEach(([where, node]) => {
    const line = node && node.querySelector(".prh-state");
    check("(3) ⭐ a reviewer reads who read the record, and the day: " + where, !!line && line.textContent === "Read by " + NAME + ", Oct 4", line && line.textContent);
    const box = node && node.querySelector(".prh-verdict");
    check("(3) ⭐ and keeps Your reading, Confirm and Needs a fix: " + where, !!box && /Your reading counts in the record's confidence\./.test(box.textContent) && !!button(box, /^Confirm$/) && !!button(box, /^Needs a fix$/), box && box.textContent);
  });
  const still = Object.keys(r.text).filter((k) => /confirmed by|a person confirmed|checked by|checked record/i.test(r.text[k]));
  check("(3) a reviewer reads none of the old words either", !still.length, still.join(", "));

  // ── (4) a college's own page and the MAP team's queue ──
  const items = [{ college: REC.college, program_title: REC.program_title, control_number: "42158", award: "A.S. Degree", catalog_year: "2026-2027", loaded_at: "2026-10-04T17:22:45Z",
    checked: true, checked_by: NAME, n: 1, kind: "Catalog and state file differ", text: "The catalog prints IWAP 40; the state's Program Course File does not list it." }];
  const mc = await require("./cpl_pathways_views_page.js").open({ hash: "#cpl-pathways/college/" + encodeURIComponent(REC.college) + "/mine", staff: { items } });
  await settle(); await mc.settle();
  const figure = [...mc.root.querySelectorAll(".cplpm-fig")].find((b) => /item in 1 program/.test(b.textContent));
  if (figure) { figure.click(); await mc.settle(); }
  const own = mc.w.document.querySelector("#cplpw-panel:not([hidden])"), mine = own ? own.textContent.replace(/\s+/g, " ") : "";
  check("(4) ⭐ a college's page names the program, and says nothing of who read its record", /Field Ironworkers/.test(mine) && /A\.S\. degree/.test(mine) && /42158/.test(mine) && /2026-2027/.test(mine) && !found(mine).length, mine + " " + found(mine));

  const mq = new JSDOM('<!doctype html><html><head></head><body><div id="map-queue-root"></div></body></html>', { url: "https://example.org/", runScripts: "dangerously" }).window;
  mq.localStorage.setItem("cpl_team_pass", "p");
  mq.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(items) });
  mq.eval(lib("team_phrase.js"));
  mq.eval(page("map_team_queue.js"));
  const Q = mq.CPL_MAP_QUEUE, root = mq.document.getElementById("map-queue-root");
  Q._state.items = Q._buildQueue({ collegeItems: items }, "2026-12-30T18:00:00Z");
  Q.render(root);
  const line = root.querySelector("details[data-mtq-college]");
  if (line) { line.open = true; line.dispatchEvent(new mq.Event("toggle")); await settle(); }
  const seen = line ? line.textContent : "";
  check("(4) ⭐ the MAP team's queue names the program, and says nothing of who read its record", /Field Ironworkers \(A\.S\. Degree, control number 42158, 2026-2027 catalog\)/.test(seen) && !found(seen).length, seen + " " + found(seen));

  // ── (5) the text the renders above may not reach ──
  ["program_requirements.js", "college_briefing.js", "cpl_pathways_mine.js", "map_team_queue.js"].forEach((f) => {
    const code = page(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
    const hit = /.*(Confirmed by|A person confirmed|a person confirmed|Checked by|"checked record"|Confirmed by a person|confirmed by a person|Person's reading).*/.exec(code);
    check("(5) no text in " + f + " says a person confirmed or checked a record", !hit, hit && hit[0].trim().slice(0, 200));
  });

  let pass = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "\n     " + why)); if (ok) pass++; });
  console.log("\n" + pass + "/" + results.length + " passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { results.forEach(([n, ok]) => console.log((ok ? "PASS " : "FAIL ") + n)); console.error(e); process.exit(1); });
