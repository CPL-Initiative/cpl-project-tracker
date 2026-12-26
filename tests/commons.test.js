// The Commons tab (commons.js): how COBI loads it, where it sends each address, and what it reads.
//   - Rule 4 (both HTMLs identical) + the nav button / pane / mount / lazy boot, the nav group,
//     the daily workflow's build step and commit line, CI's builder test, the Pages allowlist.
//   - Wave 1 item 6: the earlier first view and the _DOCKET writer are retired. #commons/details, #commons/needs and
//     #commons/build become #commons and open College Collections, the one Commons view (Sam, 2026-12-25); a bookmarked
//     #commons/case/<id> opens the decision record for that case. #commons/details/decisions stays, and
//     tests/commons_needs_you.test.js (A) holds what it says. An old #commons/data link opens the Collect tables.
//   - The decisions waiting keep one order; a to-do marked done is read with the reviewer's own session and closes the
//     call of the project it names.
//   - A rebuild leaves an open course's panel alone; a file that cannot be read says so, in the record and over the lists.
//   - Tokens only in the injected CSS; no write path; American spelling.
//
// Run from repo root: `npm test` (or `node tests/commons.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const read = (f) => fs.readFileSync(f, "utf8"), J = (f) => JSON.parse(read(f));

// ───────────────────────────── Part A — static invariants ─────────────────────────────
const cpl = read("CPL_Dashboard.html");
check("Rule 4: CPL_Dashboard.html === index.html", cpl === read("index.html"));
check("nav has the CPL Commons button (Sam, Sheet 158 card 3, 2026-11-02)", /class="cpl-tab[^"]*" data-tab="commons"[^>]*>CPL Commons</.test(cpl));
check("pane #tab-commons exists", /id="tab-commons" data-tab="commons"/.test(cpl));
check("mount #commons-root exists", /id="commons-root"/.test(cpl));
check("boot wiring: onActivate('commons')", /onActivate\('commons'/.test(cpl));
check("boot wiring loads commons_progress.js before commons.js",
  /onActivate\('commons'[\s\S]{0,400}loadScript\('commons_progress\.js'[\s\S]{0,300}loadScript\('commons\.js', 'CPL_COMMONS'/.test(cpl));
check("nav_groups.js lists 'commons' beside program-requirements", /'program-requirements', 'commons'/.test(read("nav_groups.js")));
const wf = read(".github/workflows/daily-dashboard.yml").replace("run: bash scripts/daily_build.sh", "run: bash scripts/daily_build.sh\n" + read("scripts/daily_build.sh"));
check("daily workflow builds the Commons status", /python3 kb\/_build_commons_status\.py/.test(wf));
check("daily workflow commits kb/status/commons.json", /git add kb\/status\/commons\.json/.test(wf));
check("the build step runs before the copy to index.html", wf.indexOf("_build_commons_status.py") < wf.indexOf("cp CPL_Dashboard.html index.html"));
const proc = read(".github/workflows/cer-procedures.yml");
check("the nightly procedures run rebuilds the Commons status after the files it reads", /python3 kb\/_build_commons_status\.py/.test(proc)
  && proc.indexOf("_cer_procedures.py --classify") < proc.indexOf("_build_commons_status.py")
  && proc.indexOf("_sweep_exhibit_titles.py") < proc.indexOf("_build_commons_status.py"));
check("the nightly procedures run commits kb/status/commons.json", /git add kb\/status\/commons\.json/.test(proc));
check("CI runs the builder's test", /python3 tests\/commons_status_build_test\.py/.test(read(".github/workflows/js-tests.yml")));
check("the first status file is committed", fs.existsSync("kb/status/commons.json"));

const src = read("commons.js"), front = read("commons_jobs.js") + "\n" + read("commons_front.js");
check("commons.js carries no service key", src.indexOf("service_role") === -1);
check("commons.js reads kb/status/commons.json", /kb\/status\/commons\.json/.test(src));
/* Wave 1 item 6 retired the _DOCKET writer and its processor. No write path at all is the rule that outlives them. */
check("the tab, the jobs and the Collect bar hold no write path", !/method:\s*"(POST|PATCH|PUT|DELETE)"|\/rpc\//.test(src + front));
check("Wave 1b: the docket-process Edge Function and its workflow are gone",
  !fs.existsSync("chatbox/supabase/functions/docket-process/index.ts") && !fs.existsSync(".github/workflows/docket-process.yml"));
/* A module Pages withholds is a view that never opens on the live site. */
const loads = Array.from(new Set((src.match(/"commons_[a-z_]+\.js"/g) || []).map((f) => f.slice(1, -1)).concat("commons.js", "commons_progress.js")));
const published = read(".github/pages_allowlist.txt").split("\n"), withheld = loads.filter((f) => published.indexOf("publish " + f) < 0);
check("every module the tab loads is on the Pages allowlist", loads.indexOf("commons_front.js") >= 0 && loads.indexOf("commons_canonical_lists.js") >= 0 && !withheld.length, loads.length + " loaded, withheld: " + withheld.join(", "));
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
/* The record draws the lists now; Sam's recording of 2026-11-06 showed a long line in the retired Details lists push its cell past the card. */
check("the record is one column on any screen, and a long title wraps, never widens its card",
  /"\.cmn-rec-list \{[^"]*display:grid;(?![^"]*grid-template-columns)/.test(src) && /"\.cmn-rec-list li \{[^"]*min-width:0; overflow-wrap:anywhere;/.test(src));
check("American spelling in the source", !/\b(colour|behaviour|organisation|analyse|centre|cancelled|catalogue|whilst|amongst)\b/i.test(src + front));
check("quickstart.js names no retired Commons hash", !/#commons\/(details|case|needs|build)/.test(read("quickstart.js")));

// ───────────────────────────── Part B — the addresses and the reads ─────────────────────────────
const SCRIPTS = ["cpl_session.js", "team_phrase.js", "commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js",
  "commons_jobs.js", "commons_front.js", "commons_canonical_lists.js", "commons.js"].map(read);
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 60; i++) await tick(); }
/* The tab at an address, on the committed files: o.files puts one in place of another (null: missing), o.marks are the
   to-dos marked done, and o.reviewer signs a reviewer in through the real session keeper. */
async function open(hash, o) {
  o = o || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div class="main-container"><div id="commons-root" style="padding:28px;">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, calls = [], files = o.files || {};
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.fetch = function (url, init) {
    url = String(url); calls.push({ url: url, init: init || {} });
    const f = url.split("?")[0], body = /\/queue_todo_done\?/.test(url) ? o.marks || [] : /\/rest\/v1\//.test(url) ? [] : f in files ? files[f] : fs.existsSync(f) ? J(f) : null;
    return Promise.resolve({ ok: body !== null, status: body === null ? 404 : 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))) });
  };
  SCRIPTS.forEach((s) => { const el = w.document.createElement("script"); el.textContent = s; w.document.body.appendChild(el); });
  if (o.reviewer) w.CPL_SESSION.adopt({ access_token: TOKEN, refresh_token: "r", email: "reviewer@example.org" });
  const x = { w: w, d: w.document, M: w.CPL_COMMONS, root: w.document.getElementById("commons-root"), calls: calls };
  x.go = async (h) => { w.location.hash = h; await settle(); w.dispatchEvent(new w.CustomEvent("cpl-tab-activated", { detail: { tab: "commons" } })); await settle(); };
  /* The view a sign-in link opened here returns to. */
  x.back = () => { w.CPL_SESSION.stashReturnTab("commons"); return JSON.parse(w.localStorage.getItem("cpl_sb_return_tab")).tab; };
  await x.M.boot(); await settle();
  return x;
}
const TOKEN = [{ alg: "none" }, { email: "reviewer@example.org", exp: 4102444800 }].map((p) => Buffer.from(JSON.stringify(p)).toString("base64url")).concat("signature").join(".");
const call = (id) => ({ todo_id: id, title: "Call " + id });

(async function () {
  for (const old of ["details", "needs", "build"]) {
    const x = await open("#commons/" + old), L = x.w.CPL_CANONICAL_LISTS;
    check("⭐ a bookmarked #commons/" + old + " becomes #commons and opens College Collections on its first list", x.w.location.hash === "#commons"
      && /^College Collections/.test(txt(x.root.querySelector("h2"))) && L.opened().list === "subjects" && !x.d.getElementById("cmn-rec-h"), x.w.location.hash + " " + txt(x.root.querySelector("h2")));
    if (old === "details") {
      check("and a sign-in link opened there returns to that list", x.back() === "commons/lists/subjects", x.back());
      x.M.ensureCss(); x.M.ensureCss();
      check("the tab's tokens, font and CSS are added once, however often it draws", ["#cmn-tokens", "#cmn-font", "#cmn-css"].every((s) => x.d.querySelectorAll(s).length === 1));
    }
    x.w.close();
  }

  const rec = await open("#commons/details/decisions"), M = rec.M;
  check("#commons/details/decisions still draws the decision record", txt(rec.d.getElementById("cmn-rec-h")) === "Decision record");
  check("the decision record links to #commons, never to the retired details view",
    !rec.d.querySelector('a[href="#commons/details"]') && !!rec.d.querySelector('a[href="#commons"]'));
  check("signed out, the done marks are never asked for", !rec.calls.some((c) => /queue_todo_done/.test(c.url)));
  rec.w.close();

  const CASE = "2026-11-09-ccr-next-five", pinned = await open("#commons/case/" + CASE);
  check("a bookmarked #commons/case/<id> redirects to the decision record for that case",
    pinned.w.location.hash === "#commons/details/decisions/" + CASE && txt(pinned.d.getElementById("cmn-rec-h")) === "Decision record", pinned.w.location.hash);
  check("the redirected case reports the decision-record address, so a sign-in link returns to it", pinned.back() === "commons/details/decisions/" + CASE, pinned.back());
  pinned.w.close();
  const builder = read("kb/_build_commons_status.py");
  check("the builder source emits the decision-record address and no #commons/case/", !/#commons\/case\//.test(builder) && /#commons\/details\/decisions\//.test(builder));
  check("retiredCommonsTo keeps the decision record and sends the other retired hashes home",
    M.retiredCommonsTo(["details", "decisions"]) == null
    && M.retiredCommonsTo(["details"]) === "commons"
    && M.retiredCommonsTo(["needs"]) === "commons"
    && M.retiredCommonsTo(["build"]) === "commons"
    && M.retiredCommonsTo(["case", CASE]) === "commons/details/decisions/" + CASE);
  /* tests/old_addresses_land.test.js walks the address table through the router; this pins where the table sends these. */
  const lands = require("../commons_addresses.js").lands;
  check("⭐ an old #commons/data link opens the Collect tables, its view kept", lands("#commons/data") === "#collect" && lands("#commons/data/slos") === "#collect/slos", lands("#commons/data") + " " + lands("#commons/data/slos"));

  // the order of the decisions waiting: the record and the job list both read it
  const Q = (ids) => ({ Q: { calls: ids.map(call) } });
  const order = M.decisions({ rows: [{ key: "cr" }, { key: "exhibit" }, { key: "subjects" }] },
    { cr: Q(["c1", "cr-college-wording-rule"]), exhibit: Q(["e1"]), subjects: Q(["s1", "s2"]) }).open.map((d) => d.call.todo_id).join();
  check("⭐ the college wording rule leads the decisions waiting; the rest keep the references' order, then the run log's", order === "cr-college-wording-rule,s1,s2,e1,c1", order);

  // a to-do marked done: read as the reviewer, and closed by the project its mark names
  /* Program Requirements files a mark under its run log's project, program-requirements; the Commons' row for it is named requirements. */
  const LOG = "kb/status/program-requirements.json", mark = (id, reopen) => ({ project: "program-requirements", todo_id: id, note: "sent", reopen: reopen, by_email: "reviewer@example.org", at: "2026-11-19T20:00:00Z" });
  const done = await open("#commons/details/decisions", { reviewer: true, files: { [LOG]: Object.assign(J(LOG), { calls: ["r1", "r2", "r3"].map(call) }) },
    marks: [mark("r2", true), mark("r2", false), mark("r1", false), Object.assign(mark("r3", false), { project: "requirements" })] });
  const asked = done.calls.filter((c) => /\/queue_todo_done\?/.test(c.url));
  check("⭐ the done marks are read with the reviewer's own session", asked.length === 1 && !asked[0].init.method && asked[0].init.headers.Authorization === "Bearer " + TOKEN, JSON.stringify(asked.map((c) => c.init)));
  const said = (id) => txt(done.d.querySelector('#cmn-rec-done li[data-todo="' + id + '"]')), waits = (id) => !!done.d.querySelector('#cmn-rec-open li[data-todo="' + id + '"]');
  check("⭐ a mark closes the call of the project it names, and no other", J(LOG).project === "program-requirements" && /Marked done: sent/.test(said("r1")) && !waits("r1") && waits("r3") && !said("r3"), said("r1") + " | " + said("r3"));
  check("the newest mark wins: a to-do reopened since waits again", waits("r2") && !said("r2"), said("r2"));
  done.w.close();

  // a rebuild published newer files (again(), pressed as Refresh); tests/cc_one_view.test.js (R) holds the open bar's redraw
  const D = J("kb/status/commons_data.json"), c = await open("#commons"), H = c.w.CPL_HANDOVER, KEY = H.courseKey(H.coursesOf(D.blocked_hunt)[0]);
  await c.go("#commons/course/" + KEY);
  const panel = () => c.d.querySelector("#cho-panel .cho-box"), figures = () => c.calls.filter((r) => /commons_data\.json/.test(r.url)).length, box = panel(), before = figures();
  c.M.again(); await settle();
  check("⭐ a rebuild leaves an open course's panel as it is, since someone may be typing in it", !!box && before > 0 && panel() === box && figures() === before, KEY + " " + before + " " + figures());
  await c.go("#commons/bar/colleges");
  check("and the bar opened next draws from the new files", figures() > before && !!c.d.getElementById("cmf-cview-colleges"), before + " " + figures());
  c.w.close();

  // a file that cannot be read says so, never a zero and never a blank page
  const gone = { files: { "kb/status/commons.json": null } }, norec = await open("#commons/details/decisions", gone), nobar = await open("#commons/bar/programs", gone);
  check("⭐ the record says when its file cannot be read", /The decision record could not be read \(kb\/status\/commons\.json answered 404\)\. Reload the tab to try again\./.test(txt(norec.root)), txt(norec.root));
  check("⭐ so does the Collect bar, and the lists stay beneath it", /The Collect figures could not be read \(kb\/status\/commons\.json answered 404\)\. Reload the tab to try again\./.test(txt(nobar.d.getElementById("cmn-over")))
    && /^College Collections/.test(txt(nobar.root.querySelector("h2"))), txt(nobar.d.getElementById("cmn-over")));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "  [" + r[2] + "]")));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
