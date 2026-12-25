// The Commons tab (commons.js) — every common reference's dash on one page.
//   - Rule 4 (both HTMLs identical) + the nav button / pane / mount / lazy boot, the nav group,
//     the daily workflow's build step and commit line, CI's builder test.
//   - Wave 1 item 6: the earlier first view and the _DOCKET writer are retired. #commons/details,
//     #commons/needs, #commons/build redirect to the front page; a bookmarked #commons/case/<id>
//     redirects to the decision record. #commons/details/decisions stays.
//   - Tokens only in the injected CSS; no glyphs in the rendered text; American spelling.
//
// Run from repo root: `npm test` (or `node tests/commons.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function txt(el) { return (el && el.textContent || "").trim(); }

// ───────────────────────────── Part A — static invariants ─────────────────────────────
const cpl = fs.readFileSync("CPL_Dashboard.html", "utf8");
const idx = fs.readFileSync("index.html", "utf8");
check("Rule 4: CPL_Dashboard.html === index.html", cpl === idx);
check("nav has the CPL Commons button (Sam, Sheet 158 card 3, 2026-11-02)", /class="cpl-tab[^"]*" data-tab="commons"[^>]*>CPL Commons</.test(cpl));
check("pane #tab-commons exists", /id="tab-commons" data-tab="commons"/.test(cpl));
check("mount #commons-root exists", /id="commons-root"/.test(cpl));
check("boot wiring: onActivate('commons')", /onActivate\('commons'/.test(cpl));
check("boot wiring loads commons_progress.js before commons.js",
  /onActivate\('commons'[\s\S]{0,400}loadScript\('commons_progress\.js'[\s\S]{0,300}loadScript\('commons\.js', 'CPL_COMMONS'/.test(cpl));
const groupsSrc = fs.readFileSync("nav_groups.js", "utf8");
check("nav_groups.js lists 'commons' beside program-requirements", /'program-requirements', 'commons'/.test(groupsSrc));
const wf = fs.readFileSync(".github/workflows/daily-dashboard.yml", "utf8").replace("run: bash scripts/daily_build.sh", "run: bash scripts/daily_build.sh\n" + fs.readFileSync("scripts/daily_build.sh", "utf8"));
check("daily workflow builds the Commons status", /python3 kb\/_build_commons_status\.py/.test(wf));
check("daily workflow commits kb/status/commons.json", /git add kb\/status\/commons\.json/.test(wf));
check("the build step runs before the copy to index.html", wf.indexOf("_build_commons_status.py") < wf.indexOf("cp CPL_Dashboard.html index.html"));
const proc = fs.readFileSync(".github/workflows/cer-procedures.yml", "utf8");
check("the nightly procedures run rebuilds the Commons status after the files it reads", /python3 kb\/_build_commons_status\.py/.test(proc)
  && proc.indexOf("_cer_procedures.py --classify") < proc.indexOf("_build_commons_status.py")
  && proc.indexOf("_sweep_exhibit_titles.py") < proc.indexOf("_build_commons_status.py"));
check("the nightly procedures run commits kb/status/commons.json", /git add kb\/status\/commons\.json/.test(proc));
const ci = fs.readFileSync(".github/workflows/js-tests.yml", "utf8");
check("CI runs the builder's test", /python3 tests\/commons_status_build_test\.py/.test(ci));
check("the first status file is committed", fs.existsSync("kb/status/commons.json"));

const src = fs.readFileSync("commons.js", "utf8");
check("commons.js exposes CPL_COMMONS.boot and render", /window\.CPL_COMMONS\s*=\s*\{\s*boot: boot, render: render/.test(src));
check("commons.js carries no service key", src.indexOf("service_role") === -1);
check("commons.js reads kb/status/commons.json", /kb\/status\/commons\.json/.test(src));
check("Wave 1 item 6: commons.js holds no _DOCKET writer", !/_DOCKET::/.test(src) && !/docket_ruling/.test(src) && !/function saveRuling/.test(src));
check("Wave 1 item 6: commons.js does not post to docket-process", !/docket-process/.test(src) && !/function runProcessor/.test(src));
check("Wave 1b: the docket-process Edge Function and its workflow are gone",
  !fs.existsSync("chatbox/supabase/functions/docket-process/index.ts") && !fs.existsSync(".github/workflows/docket-process.yml"));
const cssBlock = src.slice(src.indexOf("var CSS = ["), src.indexOf("].join("));
check("the injected CSS names no raw hex color", !/#[0-9a-fA-F]{3,8}\b/.test(cssBlock));
check("the injected CSS uses the tab's tokens", /var\(--cmn-link\)/.test(cssBlock) && /var\(--cmn-line\)/.test(cssBlock) && !/var\(--cobalt\)/.test(cssBlock));
const tokensBlock = src.slice(src.indexOf("var TOKENS = ["), src.indexOf("].join(", src.indexOf("var TOKENS = [")));
check("Malone's palette lives only in the tab's token block, scoped to #tab-commons", /#tab-commons \{ --cmn-page:#F5FAFF;/.test(tokensBlock) && /--cmn-sans:Inter/.test(tokensBlock));
check("dark mode maps every role onto a First Light dark token and invents no color",
  /:root\[data-theme=\\?"dark\\?"\] #tab-commons \{[^}]*--cmn-surface:var\(--surface\)[^}]*--cmn-heading:var\(--text-strong\)/.test(tokensBlock)
  && !/data-theme=\\?"dark\\?"\] #tab-commons \{[^}]*#[0-9a-fA-F]{3,8}\b/.test(tokensBlock) && /prefers-color-scheme: dark/.test(tokensBlock));
check("the word controls are 24px tall, underlined, with no fill", /button\.cmn-word \{ all:unset;[^}]*min-height:24px;[^}]*text-decoration:underline/.test(cssBlock));
check("a focus ring is drawn", /:focus-visible \{ outline:2px solid var\(--cmn-accent\)/.test(cssBlock));
check("single column below 560px", /@media \(max-width: 560px\) \{ \.cmn-cells \{ grid-template-columns:minmax\(0, 1fr\)/.test(cssBlock));
check("American spelling in the source", !/\b(colour|behaviour|organisation|analyse|centre|cancelled|catalogue|whilst|amongst)\b/i.test(src));
check("quickstart.js names no retired Commons hash", !/#commons\/(details|case|needs|build)/.test(fs.readFileSync("quickstart.js", "utf8")));

// ───────────────────────────── Part B — redirects and the kept record ─────────────────────────────
const COMMONS = fs.readFileSync("commons_progress.js", "utf8");
const FRONT = fs.readFileSync("commons_jobs.js", "utf8") + "\n" + fs.readFileSync("commons_front.js", "utf8");
const PRG = fs.readFileSync("commons_program_records.js", "utf8");
const NOW = new Date("2026-10-19T00:00:00Z");
const STATUS = JSON.parse(fs.readFileSync("kb/status/commons.json", "utf8"));
const PR_LOG = JSON.parse(fs.readFileSync("kb/status/program-requirements.json", "utf8"));

function responder(map) {
  return function (url) {
    url = String(url).split("?")[0];
    const hit = map[url];
    if (hit === undefined) return Promise.resolve({ ok: false, status: 404, json: function () { return Promise.reject(new Error("404")); } });
    return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(JSON.parse(JSON.stringify(hit))); } });
  };
}
function files() {
  const out = { "kb/status/commons.json": STATUS, "kb/status/program-requirements.json": PR_LOG };
  ["kb/status/commons_data.json", "kb/status/exhibit.json", "kb/status/cr.json", "kb/status/course.json", "kb/status/subjects.json",
    "kb/status/local_subject_titles.json", "kb/status/held_subject_codes.json", "kb/status/commons_history.json",
    "kb/reference/industry_credential_skills.json", "kb/exhibits_review.json"].forEach(function (f) {
    if (fs.existsSync(f)) out[f] = JSON.parse(fs.readFileSync(f, "utf8"));
  });
  return out;
}
function load(opts) {
  opts = opts || {};
  const hash = opts.hash == null ? "#commons" : opts.hash;
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div id="commons-root" style="padding:28px;">Loading</div></div></body></html>',
    { url: "https://example.org/" + hash, runScripts: "dangerously" });
  const w = dom.window; w.CPL_COMMONS_FRONT_PAGE = true;
  w.fetch = opts.fetch || responder(files());
  if (opts.session) {
    const bag = () => { const o = {}; return { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }; };
    Object.defineProperty(w, "localStorage", { value: bag(), configurable: true });
    Object.defineProperty(w, "sessionStorage", { value: bag(), configurable: true });
    w.eval(fs.readFileSync("cpl_session.js", "utf8"));
  }
  [COMMONS, PRG, FRONT, src].forEach(function (s) { const el = w.document.createElement("script"); el.textContent = s; w.document.body.appendChild(el); });
  return { w: w, d: w.document, M: w.CPL_COMMONS, root: w.document.getElementById("commons-root") };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 80; i++) await tick(); }
async function waitFor(x, sel) {
  for (let i = 0; i < 80; i++) {
    if (x.d.querySelector(sel)) return x.d.querySelector(sel);
    await tick();
  }
  return x.d.querySelector(sel);
}

(async function () {
  const t = load({ hash: "#commons" });
  check("commons.js evaluates and registers CPL_COMMONS", t.M && typeof t.M.boot === "function");
  await t.M.boot(); await waitFor(t, "#cmf-h");
  check("the bare #commons draws the CPL Commons front page", txt(t.d.querySelector("#cmf-h")) === "CPL Commons");
  check("the earlier first view does not draw on the front page", !t.d.querySelector("#cmn-queue-h") && !t.d.querySelector(".cmn-card"));
  check("the tab's tokens and font are added once", t.d.querySelectorAll("#cmn-tokens").length === 1 && t.d.querySelectorAll("#cmn-font").length === 1);

  const details = load({ hash: "#commons/details", session: true });
  await details.M.boot(); await waitFor(details, "#cmf-h");
  check("a bookmarked #commons/details redirects to the front page", details.w.location.hash === "#commons"
    && txt(details.d.querySelector("#cmf-h")) === "CPL Commons" && !details.d.querySelector("#cmn-queue-h"));
  details.w.CPL_SESSION.stashReturnTab("commons");
  check("the redirected details bookmark reports commons", (JSON.parse(details.w.localStorage.getItem("cpl_sb_return_tab")) || {}).tab === "commons");

  const needs = load({ hash: "#commons/needs" });
  await needs.M.boot(); await waitFor(needs, "#cmf-h");
  check("a bookmarked #commons/needs redirects to the front page", needs.w.location.hash === "#commons" && txt(needs.d.querySelector("#cmf-h")) === "CPL Commons");

  const build = load({ hash: "#commons/build" });
  await build.M.boot(); await waitFor(build, "#cmf-h");
  check("a bookmarked #commons/build redirects to the front page", build.w.location.hash === "#commons" && txt(build.d.querySelector("#cmf-h")) === "CPL Commons");

  const rec = load({ hash: "#commons/details/decisions" });
  await rec.M.boot(); await waitFor(rec, "#cmn-rec-h");
  check("#commons/details/decisions still draws the decision record", txt(rec.d.getElementById("cmn-rec-h")) === "Decision record");
  check("the decision record no longer links to the retired details view",
    !rec.d.querySelector('a[href="#commons/details"]') && !!rec.d.querySelector('a[href="#commons"]'));

  const CASE = "2026-11-09-ccr-next-five";
  const pinned = load({ hash: "#commons/case/" + CASE });
  await pinned.M.boot(); await waitFor(pinned, "#cmn-rec-h");
  check("a bookmarked #commons/case/<id> redirects to the decision record for that case",
    pinned.w.location.hash === "#commons/details/decisions/" + CASE && txt(pinned.d.getElementById("cmn-rec-h")) === "Decision record"
    && !pinned.d.querySelector("[data-case]"));
  check("the redirected case reports the decision-record address",
    /RECORD\.id \? "commons\/details\/decisions\/" \+ RECORD\.id : "commons\/details\/decisions"/.test(src)
    && !/BATCH\.pin/.test(src));
  check("the builder source emits the decision-record address and no #commons/case/",
    !/#commons\/case\//.test(fs.readFileSync("kb/_build_commons_status.py", "utf8"))
    && /#commons\/details\/decisions\//.test(fs.readFileSync("kb/_build_commons_status.py", "utf8")));
  check("retiredCommonsTo keeps the decision record and sends the other retired hashes home",
    t.M.retiredCommonsTo(["details", "decisions"]) == null
    && t.M.retiredCommonsTo(["details"]) === "commons"
    && t.M.retiredCommonsTo(["needs"]) === "commons"
    && t.M.retiredCommonsTo(["build"]) === "commons"
    && t.M.retiredCommonsTo(["case", CASE]) === "commons/details/decisions/" + CASE);

  const M = t.M;
  check("machineState: no stamp is Could not be read", M.machineState({}, NOW).key === "unread" && M.machineState(null, NOW).word === "Could not be read");
  check("machineState: inside 1.5 cadences is current, past it stale", M.machineState({ at: "2026-10-18T00:00:00Z", every_hours: 24 }, NOW).key === "ok" && M.machineState({ at: "2026-10-17T11:00:00Z", every_hours: 24 }, NOW).key === "stale");
  check("machineState: no cadence reads on dispatch", M.machineState({ at: "2026-09-01T00:00:00Z", every_hours: null }, NOW).word === "on dispatch");
  check("sessionState: within a week current, past it stale, none is no run log, an error Could not be read",
    M.sessionState({ written_at: "2026-10-13T00:00:00Z" }, null, NOW).key === "ok" && M.sessionState({ written_at: "2026-10-01T00:00:00Z" }, null, NOW).key === "stale"
    && M.sessionState(null, null, NOW).word === "no run log" && M.sessionState(null, "x answered 404", NOW).word === "Could not be read");
  check("cadenceWords: daily, weekly, every 12 hours, on dispatch", M.cadenceWords(24) === "daily" && M.cadenceWords(168) === "weekly" && M.cadenceWords(12) === "every 12 hours" && M.cadenceWords(null) === "on dispatch");
  check("the CSS is injected once", t.d.querySelectorAll("#cmn-css").length === 1);
  check("Details lists are one shrinking column: a completed sheet's line cuts, never widens the cell",
    /"\.cmn-done \{[^"]*grid-template-columns:minmax\(0, 1fr\)/.test(src) && /"\.cmn-cell \{ grid-template-columns:minmax\(0, 1fr\); \}"/.test(src)
    && /"\.cmn-done li, \.cmn-done details, \.cmn-done summary \{ min-width:0; \}"/.test(src)
    && /"\.cmn-done-line \{[^"]*white-space:nowrap; text-overflow:ellipsis/.test(src));

  const failed = results.filter(function (r) { return !r[1]; });
  results.forEach(function (r) { console.log((r[1] ? "PASS " : "FAIL ") + r[0]); });
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
