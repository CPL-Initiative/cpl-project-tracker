// The UI audit of 2026-12-16 on #commons and #exhibits/*, retracing exhibit-title curation. Guards:
//   (1) ⭐ an exhibit-title decision a person saved (a keep, a rename) marks the Exhibit titles card "Acted on this
//       <day>" though its title is no longer on the held list: the held read alone dropped every act the nightly build
//       had filed. The day is the Pacific one (a 7:16 PM PT save is that day, not the next UTC day). With no decision
//       rows, nothing marks the card from them.
//   (2) ⭐ #exhibits/list reads in Pacific time: "Reference built" and the re-analysis's request carry PT and no UTC
//       "Z" stamp; the re-analysis credits the nightly routine, never a session's working name (S821n); and the title
//       decisions saved after its request (the 7:15 AM PT keeps) say they are not in it.
//   (3) ⭐ while Jev's answers are not in the findings file, the re-analysis links the hunt row that says why, at its
//       own address (#commons/bar/sources/<row key>), and that address opens the Sources tab with the row marked.
//   (5) ⭐ an Exhibits address opened cold, with no Commons tab ever booted, carries Back to CPL Commons and Back to
//       Priority List: the links come from commons_back.js, which both HTMLs load on every page (and Pages publishes),
//       not from commons_front.js, which loads only with the Commons tab. Nothing is stored for them.
// Run from repo root: `npm test` (or `node tests/exhibits_ui_audit_followups.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle(n) { for (let i = 0; i < (n || 40); i++) await tick(); }

const BACK_SRC = fs.readFileSync("commons_back.js", "utf8");
const FRONT_SRC = fs.readFileSync("commons_front.js", "utf8");
const EXH_SRC = fs.readFileSync("exhibits.js", "utf8");
const JEV_KEY = "hunt-exhibits-reanalysis-jev-artifact-not-copied-test";
const HUNTS = { _what: "", _rule: "", totals: { frees: 1 }, rows: [
  { area: "programs", id: "hunt-programs-other", key: "hunt-programs-other", kind: "programs_item1_pin_untried", college: "Statewide", reason: "Another row.", owner: "COBI (Programs)", found_on: "2026-12-04", recheck_on: "2026-12-08" },
  { area: "exhibits", id: JEV_KEY, key: JEV_KEY, kind: "artifact_not_reached", college: "Statewide", source: "typesafe-smoke.yml run 1 on main (reanalysis=kb/exhibits_reanalysis/2026-12-16.json)",
    reason: "The run's artifact is not in the findings file.", owner: "The CPL queue (nightly)", found_on: "2026-12-16", recheck_on: "2026-12-17" }] };

// ── the Commons, as tests/commons_way_back.test.js loads it ──
const COMMONS_SCRIPTS = ["commons_back.js", "commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data_sharing.js",
  "commons_data_integrations.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const PANES = ["commons", "exhibits", "program-requirements", "coci-lookup"];
function paneBody() {
  return PANES.map((t) => '<div class="cpl-tab-pane" id="tab-' + t + '" data-tab="' + t + '"><div class="main-container"><div id="' + t + '-root">Loading</div></div></div>').join("");
}
function loadCommons(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM("<!doctype html><html><head></head><body>" + paneBody() + "</body></html>", { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.scrollTo = () => {};
  w.CPL_SESSION = { get: () => null, isFresh: () => true, authHeaders: (x) => Object.assign({ apikey: "anon-key" }, x || {}) };
  w.CPL_TABS = { loadScript: (src, name, cb) => cb() };
  const files = Object.assign({ "kb/status/cdc_integrations.json": { integrations: [] } }, opts.files || {});
  w.fetch = function (url) {
    url = String(url);
    const ok = (b) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(b))) });
    if (/rpc\//.test(url)) return ok([]);
    if (/rest\/v1\//.test(url)) {
      const u = decodeURIComponent(url);
      if (/field=in\.\(title_sweep_kept,unified_title_supersedes\)/.test(u)) return ok(opts.titleRows || []);
      return ok([]);
    }
    const path = url.split("?")[0];
    if (path in files) return ok(files[path]);
    if (/\.json$/.test(path) && fs.existsSync(path)) return ok(J(path));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  COMMONS_SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, store };
}
const cardLead = (x) => txt(x.d.querySelector('.cmf-card[data-key="exhibit"] .cmf-card-acted .cmf-acted-lead'));

// ── the Exhibits List, as tests/exhibits_list_spacing.test.js loads it ──
const CREDREF = { _generated_at: "2026-12-16T21:11:00Z", unified_titles: [
  { ut: "MS Excel 1", issuer: "Microsoft", students_served: 3, raw_variants: [{ r: "An Introduction to Microsoft Excel" }], articulations: [], potential_colleges: [], cpl_types: [], raw_count: 1 }] };
const RX = { request: "_EXHIBIT_REANALYSIS::2026-12-15T14:45:47.130Z-test", sent_at: "2026-12-15T14:45:47.130Z",
  run: "S821n, the CPL Queue routine (night run, the 07:12Z firing), 2026-12-16", method: "code checks", summary: { credentials: 57, no_cpl_type: 3 },
  for_sam: [], notes: [], findings: [], jev: { run: null, reading: "not yet run: the next firing copies the artifact here" } };
const KEEPS = [{ field: "title_sweep_kept", reviewed_at: "2026-12-15T15:15:34.229Z" }, { field: "title_sweep_kept", reviewed_at: "2026-12-15T15:15:31.651Z" }];
function loadExhibits(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="exhibits-root">Loading</div></body></html>', { url: "https://example.org/" + hash, runScripts: "dangerously" });
  const w = dom.window, asked = []; w.CPL_COMMONS_FRONT_PAGE = true;
  w.fetch = function (url) {
    url = String(url); asked.push(decodeURIComponent(url));
    const ok = (b) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(b))) });
    if (url.indexOf("kb/exhibits_reanalysis/latest.json") === 0) return ok(opts.rx || RX);
    if (url.indexOf("kb/status/collect_hunts.json") === 0) return ok(HUNTS);
    if (/rest\/v1\/kb_curation/.test(url) && /reviewed_at=gt\./.test(url) && /title_sweep_kept/.test(url)) return ok(opts.after || KEEPS);
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
  };
  w.CPL_SESSION = { ensureFresh: () => Promise.resolve(null), authHeaders: () => ({ apikey: "anon" }) };
  w.CPL_TABS = { loadScript: (s, name, cb) => {
    if (s === "credential_reference_data.js") w[name] = JSON.parse(JSON.stringify(CREDREF));
    if (s === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = fs.readFileSync("commons_list.js", "utf8"); w.document.body.appendChild(e); }
    setTimeout(cb, 0);
  } };
  const s = w.document.createElement("script"); s.textContent = EXH_SRC; w.document.body.appendChild(s);
  return { w, d: w.document, M: w.CPL_EXHIBITS, asked };
}

(async function () {
  // ── (1) the Acted on line from the exhibit-title decisions ──
  const held = new Set((J("kb/exhibits_review.json").held || []).map((h) => h.raw));
  const RAW_A = "UI audit local title A (never held)", RAW_B = "UI audit local title B (never held)", RAW_C = "UI audit local title C (never held)";
  check("(1) the fixture's titles are not on the held list (the case the held read could not see)", ![RAW_A, RAW_B, RAW_C].some((r) => held.has(r)));
  const rows = [
    { course_id: "_UNCLASSIFIED::" + RAW_A, field: "title_sweep_kept", value: "MS PowerPoint 1", reviewed_at: "2026-12-15T15:15:34.229Z" },
    { course_id: "_UNCLASSIFIED::" + RAW_B, field: "title_sweep_kept", value: "MS Excel 1", reviewed_at: "2026-12-15T15:15:31.651Z" },
    { course_id: "_UNCLASSIFIED::" + RAW_C, field: "unified_title_supersedes", value: "Wastewater Treatment I", reviewed_at: "2026-12-12T14:48:56.584Z" }];
  const c1 = loadCommons("#commons", { titleRows: rows });
  await c1.M.boot(); await settle(80);
  const F = c1.w.CPL_COMMONS_FRONT;
  const lead = cardLead(c1);
  check("(1) ⭐ the Exhibit titles card says Acted on this Dec 15, 2026 for the two keeps, by name",
    /^Acted on this Dec 15, 2026: /.test(lead) && lead.indexOf("kept “" + RAW_A + "” as MS PowerPoint 1") >= 0 && lead.indexOf("kept “" + RAW_B + "” as MS Excel 1") >= 0, lead);
  const acts = F.cardActs("exhibit");
  check("(1) the Dec 12 rename is an earlier act of its own", acts.some((a) => a.date === "2026-12-12" && a.what === "renamed “" + RAW_C + "”, replacing Wastewater Treatment I"), JSON.stringify(acts));
  check("(1) the read takes only the two person-written fields, Range-paged", /fields: \["title_sweep_kept", "unified_title_supersedes"\]/.test(FRONT_SRC)
    && /TITLE_ACTS\.page - 1/.test(FRONT_SRC) && !/TITLE_ACTS[^;]*method:/.test(FRONT_SRC));
  // a save late in the Pacific evening is that Pacific day, not the next UTC day
  const c2 = loadCommons("#commons", { titleRows: [{ course_id: "_UNCLASSIFIED::" + RAW_A, field: "title_sweep_kept", value: "MS PowerPoint 1", reviewed_at: "2026-12-16T03:16:30Z" }] });
  await c2.M.boot(); await settle(80);
  check("(1) ⭐ a save at 7:16 PM PT on Dec 15 (03:16 UTC Dec 16) reads Dec 15", c2.w.CPL_COMMONS_FRONT.cardActs("exhibit").some((a) => a.date === "2026-12-15"),
    JSON.stringify(c2.w.CPL_COMMONS_FRONT.cardActs("exhibit")));
  // with no decision rows, nothing marks the card from them
  const c3 = loadCommons("#commons", { titleRows: [] });
  await c3.M.boot(); await settle(80);
  check("(1) with no decision rows, no act names one", !c3.w.CPL_COMMONS_FRONT.cardActs("exhibit").some((a) => /^(kept|renamed) /.test(a.what)));

  // ── (2) #exhibits/list in Pacific time, crediting the routine ──
  const e1 = loadExhibits("#exhibits/list");
  await e1.M.boot(); await settle(40);
  const root = e1.d.getElementById("exhibits-root"), all = txt(root);
  check("(2) ⭐ Reference built reads Pacific time", /Reference built Dec 16, 2026, 1:11\sPM PT/.test(all), (all.match(/Reference built[^.]{0,40}/) || [""])[0]);
  check("(2) ⭐ no UTC stamp (HH:MMZ) anywhere on the view", !/\b\d\d:\d\dZ\b/.test(all), (all.match(/.{30}\d\d:\d\dZ.{10}/) || [""])[0]);
  const head = txt(e1.d.querySelector("#exh-l-rx .exh-l-rxhead"));
  check("(2) ⭐ the re-analysis names its request in Pacific time and credits the nightly routine, not S821n",
    /^The last re-analysis \(6:45\sAM PT on December 15 request, run by the nightly CPL queue routine on December 16\)/.test(head) && !/S821n/.test(all), head);
  const after = txt(e1.d.querySelector("#exh-l-rx .exh-l-rxafter"));
  check("(2) ⭐ the 7:15 AM PT keeps, saved after the request, say they are not in it",
    after === "Not in this re-analysis: 2 titles kept after its request, the latest at 7:15\u202fAM PT on December 15." || /^Not in this re-analysis: 2 titles kept after its request, the latest at 7:15\sAM PT on December 15\.$/.test(after), after);
  const q = e1.asked.filter((u) => /reviewed_at=gt\./.test(u) && /title_sweep_kept/.test(u))[0] || "";
  check("(2) the after-request read asks only for saves after the request", q.indexOf("reviewed_at=gt.2026-12-15T14:45:47.130Z") >= 0, q);

  // ── (3) the Jev hunt row, linked by its own address ──
  const link = e1.d.querySelector("#exh-l-rx .exh-l-rxjev a.exh-l-rxhunt");
  check("(3) ⭐ the re-analysis links the hunt row that says why Jev's answers are missing",
    link && link.getAttribute("href") === "#commons/bar/sources/" + JEV_KEY && /Jev's two questions: not in this file yet/.test(txt(link.parentNode)), link ? link.outerHTML : txt(e1.d.getElementById("exh-l-rx")));
  const e2 = loadExhibits("#exhibits/list", { rx: Object.assign({}, RX, { jev: { run: "typesafe-smoke.yml run 2" } }) });
  await e2.M.boot(); await settle(40);
  check("(3) once Jev's answers are in, no hunt read and no link", !e2.d.querySelector(".exh-l-rxjev") && !e2.asked.some((u) => /collect_hunts/.test(u)));
  const s1 = loadCommons("#commons/bar/sources/" + JEV_KEY, { files: { "kb/status/collect_hunts.json": HUNTS } });
  await s1.M.boot(); await settle(80);
  const tr = s1.d.querySelector('#cmf-cview-sources tr[data-hunt="' + JEV_KEY + '"]');
  check("(3) ⭐ the row's address opens the Sources tab with that row marked", tr && tr.getAttribute("aria-current") === "true" && tr.classList.contains("cmf-hunt-at")
    && !s1.d.getElementById("cmf-cview-sources").hasAttribute("hidden"), tr ? tr.outerHTML.slice(0, 200) : txt(s1.d.getElementById("cmf-cview-sources")).slice(0, 200));
  check("(3) a line above says so and offers every row", /Opened at one row, marked below: Statewide, artifact not reached, found Dec 16, 2026\./.test(txt(s1.d.querySelector("#cmf-cview-sources .cmf-hunt-at-line")))
    && !!s1.d.querySelector('#cmf-cview-sources .cmf-hunt-at-line a[href="#commons/bar/sources"]'));
  check("(3) the bar's panel rows take their content's height, so a table's scroll region never collapses to nothing",
    /"\.cmf-cview-panel \{[^"]*display:grid; grid-auto-rows:max-content;/.test(FRONT_SRC));
  check("(3) the address keeps the row", s1.w.location.hash === "#commons/bar/sources/" + JEV_KEY, s1.w.location.hash);
  check("(3) only that row is marked", s1.d.querySelectorAll("#cmf-cview-sources tr[aria-current]").length === 1);
  check("(3) the named row leads the table, so the narrow bar shows it without a scroll", s1.d.querySelector("#cmf-cview-sources tbody tr") === tr);

  // ── (5) the way back on a cold Exhibits address, with no Commons script but commons_back.js ──
  for (const hash of ["#exhibits/held", "#exhibits/list", "#coci-lookup/list/doubt"]) {
    const dom = new JSDOM("<!doctype html><html><head></head><body>" + paneBody() + "</body></html>", { url: "https://example.org/index.html" + hash, runScripts: "dangerously" });
    const w = dom.window, t = w.document.createElement("script"); w.CPL_COMMONS_FRONT_PAGE = true;
    t.textContent = BACK_SRC; w.document.body.appendChild(t);
    w.dispatchEvent(new w.CustomEvent("cpl-tab-activated", { detail: { tab: hash.slice(1).split("/")[0] } }));
    await settle(5);
    const tab = hash.slice(1).split("/")[0], links = Array.from(w.document.querySelectorAll("#tab-" + tab + " > #cpl-back-needs a")).map((a) => txt(a) + "=" + a.getAttribute("href"));
    check("(5) ⭐ " + hash + " opened cold carries Back to CPL Commons and Back to Priority List, with no Commons tab booted",
      links.join(" ") === "Back to CPL Commons=#commons Back to Priority List=#commons/lists/assist" && !w.CPL_COMMONS_FRONT, links.join(" "));
  }
  const html = fs.readFileSync("CPL_Dashboard.html", "utf8"), idx = fs.readFileSync("index.html", "utf8");
  const eager = (h) => { const i = h.indexOf('<script src="commons_back.js"></script>'); return i > 0 && i < h.indexOf('<script src="first_light_tab.js"></script>') + 400 && !/loadScript\('commons_back\.js'/.test(h); };
  check("(5) ⭐ both HTMLs load commons_back.js on every page, as a plain script tag", eager(html) && eager(idx));
  check("(5) Pages publishes it", /^publish commons_back\.js$/m.test(fs.readFileSync(".github/pages_allowlist.txt", "utf8")));
  check("(5) one source: commons_front.js holds no second copy of the way back", !/var ALSO_JOBS/.test(FRONT_SRC) && !/function watchBack/.test(FRONT_SRC) && /var ALSO_JOBS/.test(BACK_SRC));
  check("(5) nothing is stored for the links", !/localStorage|sessionStorage/.test(BACK_SRC));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  [" + r[2] + "]")));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
