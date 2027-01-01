// The CPL Commons Refresh button (commons_refresh.js, drawn in College Collections' masthead by
// commons_canonical_lists.js; COBIx's seven-PR note, item 2, 2026-12-06).
//
// WHAT THIS GUARDS (each a way the button could mislead the person pressing it, or reach past its brief):
//   (1) ⭐ signed out, the button runs the live overlays, says to sign in as a reviewer, and sends NO request to the
//       proxy (one that could only be refused);
//   (2) ⭐ signed in, the overlays run first, then the proxy is asked whether a rebuild is running, then the POST carries
//       exactly {workflow:"commons-data-main.yml"} under the reviewer's bearer: no team phrase, no secret;
//   (3) ⭐ a rebuild already running (the status read, or the POST's already_running answer) starts no second run;
//   (4) ⭐ the old worker (405 on GET /trigger/status, 400 unknown-workflow, a dispatch answer that names no workflow)
//       shows a plain message and never "Rebuilding"; the old worker is never POSTed to;
//   (5) "last rebuilt" is the newest of the four stamps (commons_data.json, commons.json and exhibits_review.json
//       written_at, priority_items.json generated_at), in Pacific time;
//   (6) after the run completes, the public files are read past every cache (?v= and no-store), then each plain URL is
//       read with cache "reload", and only then does the page draw again; a failed run says so;
//   (7) College Collections draws the button as a word in its masthead, with a polite status line. A press reads the
//       Priority List and the open list again where they stand; every other list reads again when it is next opened. A
//       finished rebuild moves the figures and the Collect bar and leaves the open list alone, so what a person is
//       typing stays; every read after it goes past the caches.
//
// Run from repo root: `npm test` (or `node tests/commons_refresh.test.js`).
const fs = require("fs"), path = require("path");
const { JSDOM } = require("jsdom");
const CC = require("../scripts/cc_link_map.js"), ROOT = path.resolve(__dirname, "..");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const REFRESH = fs.readFileSync("commons_refresh.js", "utf8");
const PROXY = "https://cpl-proxy.slee-548.workers.dev";
const STAMP_FILES = { "kb/status/commons_data.json": "written_at", "kb/status/commons.json": "written_at",
  "kb/exhibits_review.json": "written_at", "kb/status/priority_items.json": "generated_at" };

function jsonRes(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => (body === undefined ? Promise.reject(new Error("no body")) : Promise.resolve(JSON.parse(JSON.stringify(body)))) });
}

// A page with only commons_refresh.js, a fake proxy and fake public files.
function harness(opts) {
  opts = opts || {};
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://example.org/index.html", runScripts: "dangerously" });
  const w = dom.window;
  w.CPL_API = require("../cpl_api.js");   // the page loads it first
  if (opts.session) {
    w.CPL_SESSION = { get: () => opts.session, isFresh: () => opts.fresh !== false, ensureFresh: () => Promise.resolve(opts.session) };
  }
  const t = w.document.createElement("script"); t.textContent = REFRESH; w.document.body.appendChild(t);
  const R = w.CPL_COMMONS_REFRESH;
  const log = [];
  const stamps = Object.assign({ "kb/status/commons_data.json": "2026-12-06T16:40:00Z", "kb/status/commons.json": "2026-12-06T16:40:00Z",
    "kb/exhibits_review.json": "2026-12-06T16:40:00Z", "kb/status/priority_items.json": "2026-12-06T16:40:00Z" }, opts.stamps || {});
  const S = { log, stamps, statusQueue: (opts.status || []).slice(), post: opts.post, published: opts.published || null, polls: 0 };
  let clock = Date.parse("2026-12-06T23:00:00Z");
  const ctx = {
    fetch: (url, init) => {
      url = String(url); init = init || {};
      log.push({ url, init });
      if (url.indexOf(PROXY) === 0) {
        if (/\/trigger\/status\?/.test(url)) {
          S.polls += 1;
          const next = S.statusQueue.length > 1 ? S.statusQueue.shift() : S.statusQueue[0];
          if (!next) return jsonRes(599, {});
          if (next.publish && S.published) Object.assign(S.stamps, S.published);
          return jsonRes(next.code || 200, next.body);
        }
        if (/\/trigger$/.test(url)) return S.post ? jsonRes(S.post.code || 200, S.post.body) : jsonRes(599, {});
        return jsonRes(404, {});
      }
      const plain = url.split("?")[0];
      if (STAMP_FILES[plain]) { const o = {}; o[STAMP_FILES[plain]] = S.stamps[plain]; return jsonRes(200, o); }
      return jsonRes(404, {});
    },
    setTimeout: (fn, ms) => { clock += ms || 0; setTimeout(fn, 0); },
    now: () => clock,
    overlays: () => { log.push({ url: "overlays" }); return Promise.resolve(true); },
    onRebuilt: () => { log.push({ url: "redraw" }); return null; },
    say: (s) => { log.push({ url: "say", text: s }); }
  };
  return { w, R, S, ctx, log };
}
// College Collections on the real page, over the committed files, with a fake proxy; a wait of a second or more takes none.
// `during` runs while the rebuild runs; the files published after it carry the stamp NEXT.
const FILE = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const COMMITTED = Object.keys(STAMP_FILES).map((f) => FILE(f)[STAMP_FILES[f]]).sort((a, b) => Date.parse(b) - Date.parse(a))[0];
const NEXT = new Date(Date.parse(COMMITTED) + 3600000).toISOString();
async function masthead(hash, o) {
  const P = CC.page(ROOT, "all"), w = P.w, file = w.fetch, later = w.setTimeout, log = [], X = { asked: 0, published: false };
  w.setTimeout = (fn, ms) => later.call(w, fn, ms >= 1000 ? 0 : ms);
  if (!o.phrase) w.localStorage.removeItem("cpl_team_pass");
  if (o.session) w.CPL_SESSION = { get: () => o.session, isFresh: () => true, ensureFresh: () => Promise.resolve(o.session), authHeaders: (h) => Object.assign({}, h) };
  w.fetch = function (url, init) {
    url = String(url); log.push({ url, init: init || {} });
    if (url === PROXY + "/trigger") return jsonRes(200, { success: true, workflow: "commons-data-main.yml", since: NEXT });
    if (url.indexOf(PROXY) === 0) {
      X.asked += 1;
      if (X.asked < 2) return jsonRes(200, { active: null, latest: null });
      return Promise.resolve(o.during()).then(() => { X.published = true; return jsonRes(200, DONE(NEXT)); });
    }
    if (X.published && url.indexOf("kb/status/priority_items.json") === 0) return jsonRes(200, Object.assign(FILE("kb/status/priority_items.json"), { generated_at: NEXT }));
    return file.apply(w, arguments);
  };
  CC.go(P, hash); await CC.settle(120);
  const $ = (q) => P.d.querySelector(q);
  return { w, d: P.d, $, log, line: () => txt($("#ccol-stamp")), box: () => $("#commons-root input[type=search]"),
    press: async (q) => { $(q).focus(); $(q).click(); await CC.settle(120); },
    type: async (t) => { const b = $("#commons-root input[type=search]"); b.value = t; b.dispatchEvent(new w.Event("input", { bubbles: true })); await CC.settle(40); },
    since: async (go) => { const n = log.length; await go(); return log.slice(n).map((c) => c.url); } };
}
const proxyCalls = (log) => log.filter((c) => c.url.indexOf(PROXY) === 0);
const said = (log) => log.filter((c) => c.url === "say").map((c) => c.text).join(" | ");
const SESSION = { access_token: "aaa.bbb.ccc", email: "r@example.org" };
const DONE = (created) => ({ active: null, latest: { id: 9, status: "completed", conclusion: "success", created_at: created } });

(async function () {
  // (5) the newest of four stamps
  {
    const { R } = harness();
    check("newest() picks the latest of the four, whatever its order", R.newest(["2026-12-06T16:40:23Z", "2026-12-06T22:30:42Z", null, "2026-12-06T22:30:35Z"]) === "2026-12-06T22:30:42Z");
    check("newest() with no parseable stamp is null", R.newest([null, "", "not a date"]) === null);
    check("the four stamps are the four the spec names", R.STAMPS.map((s) => s.join(":")).join(",") === "kb/status/commons_data.json:written_at,kb/status/commons.json:written_at,kb/exhibits_review.json:written_at,kb/status/priority_items.json:generated_at");
    check("Pacific time, labeled PT", R.pt("2026-12-06T22:30:42Z") === "Dec 6, 2:30 PM PT");
  }
  {
    const h = harness({ stamps: { "kb/status/priority_items.json": "2026-12-06T22:30:42Z", "kb/status/commons_data.json": "2026-12-06T22:30:35Z" } });
    const d = h.w.document, btn = d.createElement("button"), line = d.createElement("p");
    line.innerHTML = '<span data-refresh-stamp></span> <span data-refresh-msg></span>';
    await h.R.mount(btn, line, h.ctx);
    check("⭐ mount shows last rebuilt from the newest stamp (priority_items.json generated_at here)", txt(line.querySelector("[data-refresh-stamp]")) === "Last rebuilt Dec 6, 2:30 PM PT.");
    check("mount sends nothing to the proxy", proxyCalls(h.log).length === 0);
  }

  // (1) signed out
  {
    const h = harness();
    const out = await h.R.run(h.ctx);
    check("⭐ signed out: the outcome is signed-out", out === "signed-out");
    check("⭐ signed out: the overlays ran", h.log.some((c) => c.url === "overlays"));
    check("⭐ signed out: no request reaches the proxy", proxyCalls(h.log).length === 0);
    check("⭐ signed out: it says to sign in as a reviewer to rebuild the daily figures", /Sign in as a reviewer to rebuild the daily figures\./.test(h.R.STATE.note));
    check("signed out: never says rebuilding", !/Rebuilding/.test(said(h.log)));
  }
  {
    const h = harness({ session: SESSION, fresh: false });
    const out = await h.R.run(h.ctx);
    check("a lapsed session is signed out: no proxy request", out === "signed-out" && proxyCalls(h.log).length === 0);
  }

  // (2) + (6) signed in, a fresh rebuild
  {
    const h = harness({ session: SESSION,
      status: [{ body: { active: null, latest: { id: 1, status: "completed", conclusion: "success", created_at: "2026-12-06T13:37:00Z" } } },
        { body: { active: { id: 2, status: "in_progress", created_at: "2026-12-06T23:00:01Z" }, latest: { id: 2, status: "in_progress", created_at: "2026-12-06T23:00:01Z" } } },
        { publish: true, body: DONE("2026-12-06T23:00:01Z") }],
      post: { body: { success: true, workflow: "commons-data-main.yml", since: "2026-12-06T23:00:00Z" } },
      published: { "kb/status/commons_data.json": "2026-12-06T23:04:00Z", "kb/status/priority_items.json": "2026-12-06T23:04:05Z" } });
    h.R.STATE.newest = "2026-12-06T16:40:00Z";
    const out = await h.R.run(h.ctx);
    const P = proxyCalls(h.log), first = h.log.findIndex((c) => c.url.indexOf(PROXY) === 0), ov = h.log.findIndex((c) => c.url === "overlays");
    check("⭐ signed in: the overlays run before any proxy request", ov >= 0 && first > ov);
    check("signed in: it asks the status route before posting", P[0].init.method === "GET" && /\/trigger\/status\?workflow=commons-data-main\.yml$/.test(P[0].url));
    const posts = P.filter((c) => c.init.method === "POST");
    check("⭐ signed in: exactly one POST, to /trigger, with body {workflow:\"commons-data-main.yml\"}", posts.length === 1 && /\/trigger$/.test(posts[0].url) && posts[0].init.body === JSON.stringify({ workflow: "commons-data-main.yml" }));
    check("⭐ the POST carries the reviewer's bearer and no team phrase or secret", posts[0].init.headers.Authorization === "Bearer aaa.bbb.ccc" && !posts[0].init.headers["x-team-pass"] && !/secret/.test(posts[0].init.body));
    check("every status poll carries the reviewer's bearer", P.filter((c) => c.init.method === "GET").every((c) => c.init.headers.Authorization === "Bearer aaa.bbb.ccc"));
    check("it says rebuilding while the run goes", /Rebuilding the daily figures, started .*: about 20 minutes\./.test(said(h.log)));
    check("⭐ the outcome is done once the run completes and newer files publish", out === "done");
    const busted = h.log.filter((c) => /\?v=/.test(c.url));
    check("⭐ cache-bust: the four files are read with ?v= and no-store after the run", ["kb/status/commons_data.json", "kb/status/commons.json", "kb/exhibits_review.json", "kb/status/priority_items.json"].every((f) => busted.some((c) => c.url.indexOf(f + "?v=") === 0 && c.init.cache === "no-store")));
    const redraw = h.log.findIndex((c) => c.url === "redraw");
    const reloads = h.log.filter((c, i) => c.init && c.init.cache === "reload" && !/\?/.test(c.url) && i < redraw);
    check("⭐ cache-bust: each plain URL is read with cache reload before the page draws again", redraw > 0 && reloads.length === 4);
    check("the busted read comes only after the run completed", h.log.findIndex((c) => /\?v=/.test(c.url)) > h.log.map((c) => /\/trigger\/status/.test(c.url)).lastIndexOf(true));
    check("last rebuilt moves to the newest published stamp", h.R.STATE.newest === "2026-12-06T23:04:05Z");
  }

  // (3) already running
  {
    const h = harness({ session: SESSION,
      status: [{ body: { active: { id: 5, status: "in_progress", created_at: "2026-12-06T22:58:00Z" }, latest: { id: 5, status: "in_progress", created_at: "2026-12-06T22:58:00Z" } } },
        { publish: true, body: DONE("2026-12-06T22:58:00Z") }],
      published: { "kb/status/commons.json": "2026-12-06T23:02:00Z" } });
    h.R.STATE.newest = "2026-12-06T16:40:00Z";
    const out = await h.R.run(h.ctx);
    check("⭐ a run already going (status read): no POST, so no second run", proxyCalls(h.log).every((c) => c.init.method !== "POST"));
    check("already going: it says so and still shows the result", /A rebuild started .*\. New figures show here when it finishes\./.test(said(h.log)) && !/Rebuilding/.test(said(h.log)) && out === "done");
  }
  {
    const h = harness({ session: SESSION,
      status: [{ body: { active: null, latest: null } }, { publish: true, body: DONE("2026-12-06T22:59:00Z") }],
      post: { body: { success: true, already_running: true, workflow: "commons-data-main.yml", run: { id: 6, created_at: "2026-12-06T22:59:00Z" }, since: "2026-12-06T22:59:00Z" } },
      published: { "kb/status/commons.json": "2026-12-06T23:02:00Z" } });
    h.R.STATE.newest = "2026-12-06T16:40:00Z";
    await h.R.run(h.ctx);
    check("⭐ the POST's already_running answer: one POST only, and the page names the run already going, never a second one", proxyCalls(h.log).filter((c) => c.init.method === "POST").length === 1 && /A rebuild started .*\. New figures show here when it finishes\./.test(said(h.log)) && !/Rebuilding/.test(said(h.log)));
  }

  // (4) the old worker
  {
    const h = harness({ session: SESSION, status: [{ code: 405, body: undefined }], post: { body: { success: true, message: "Pipeline triggered successfully." } } });
    const out = await h.R.run(h.ctx);
    check("⭐ old worker (405 on the status route): no POST is sent, so the full dashboard never starts", out === "old-proxy" && proxyCalls(h.log).every((c) => c.init.method !== "POST"));
    check("⭐ old worker: a plain message, never rebuilding", /cannot start a rebuild yet\. The daily figures rebuild on schedule\./.test(h.R.STATE.note) && !/Rebuilding/.test(said(h.log)));
  }
  {
    const h = harness({ session: SESSION, status: [{ body: { active: null, latest: null } }], post: { code: 400, body: { error: "Unknown workflow", code: "unknown-workflow" } } });
    const out = await h.R.run(h.ctx);
    check("an unknown-workflow 400: the plain message, never rebuilding", out === "old-proxy" && /cannot start a rebuild yet/.test(h.R.STATE.note) && !/Rebuilding/.test(said(h.log)));
  }
  {
    const h = harness({ session: SESSION, status: [{ body: { active: null, latest: null } }], post: { body: { success: true, message: "Pipeline triggered successfully." } } });
    const out = await h.R.run(h.ctx);
    check("⭐ a success that names no workflow is never shown as a rebuild", out === "wrong-run" && !/Rebuilding/.test(said(h.log)) && /The rebuild was not confirmed\./.test(h.R.STATE.note));
  }
  {
    const h = harness({ session: SESSION, status: [{ code: 403, body: { error: "Sign in as a reviewer", code: "reviewer-only" } }] });
    const out = await h.R.run(h.ctx);
    check("a sign-in the worker refuses: says it is not on the reviewer list, sends no POST", out === "not-reviewer" && proxyCalls(h.log).every((c) => c.init.method !== "POST") && /not on the reviewer list/.test(h.R.STATE.note));
  }
  {
    const h = harness({ session: SESSION,
      status: [{ body: { active: null, latest: null } }, { body: { active: null, latest: { id: 7, status: "completed", conclusion: "failure", created_at: "2026-12-06T23:00:02Z" } } }],
      post: { body: { success: true, workflow: "commons-data-main.yml", since: "2026-12-06T23:00:00Z" } } });
    const out = await h.R.run(h.ctx);
    check("a failed run says so, reads no busted files and draws nothing again", out === "failed" && /The rebuild failed\. The daily figures did not change\./.test(h.R.STATE.note) && !h.log.some((c) => /\?v=/.test(c.url)) && !h.log.some((c) => c.url === "redraw"));
  }

  // (7) in College Collections' masthead, signed out
  {
    const p = await masthead("#commons", {}), b = p.$("#ccol-refresh"), line = p.$("#ccol-stamp"), css = Array.from(p.d.querySelectorAll("style")).map((e) => e.textContent).join("\n");
    check("⭐ the masthead draws Refresh as a word that is a button, between Arrange lists and AI Assist", b && b.tagName === "BUTTON" && b.classList.contains("ccol-word") && txt(b) === "Refresh"
      && b.previousElementSibling === p.$("#ccol-arrange") && b.nextElementSibling === p.$("#ccol-ai-open"));
    check("the word is a 24px target, and the polite status line describes it", /\.ccol-word\{[^}]*min-height:24px/.test(css) && line.getAttribute("role") === "status" && line.getAttribute("aria-live") === "polite" && b.getAttribute("aria-describedby") === line.id);
    check("no glyph on the control", /^[A-Za-z ]+$/.test(txt(b)));
    check("⭐ the masthead shows no rebuilt date, and its line stays empty until Refresh has something to say (Sam, 2026-12-26: take off the last rebuilt date label)", p.line() === "" && !/Last rebuilt/.test(p.$(".ccol-head").textContent), p.line());
    const read = await p.since(() => p.press("#ccol-refresh"));
    check("⭐ signed out, a press reads the Priority List again, sends nothing to the proxy, and says to sign in as a reviewer", read.some((u) => /^kb\/status\/priority_items\.json/.test(u))
      && !proxyCalls(p.log).length && /Live figures read at .* PT\. Sign in as a reviewer to rebuild the daily figures\.$/.test(p.line()));
    check("the lists are still drawn after a press, and the button is free again", p.d.querySelectorAll("#commons-root .ccol-tab").length >= 13 && p.$("#ccol-refresh") === b && !b.disabled);
    check("the keyboard waits on the line, since the button is off while it works", p.d.activeElement === p.$("#ccol-stamp"));
    const get = p.w.fetch;
    p.w.fetch = function (u) { if (/priority_items/.test(String(u))) p.$("#ccol-arrange").focus(); return get.apply(p.w, arguments); };   // while it reads
    await p.press("#ccol-refresh");
    check("⭐ a person who moved on while it read keeps the focus", p.d.activeElement === p.$("#ccol-arrange") && !b.disabled);
    p.w.close();
  }
  // signed in with the team phrase alone: the lists read, and a rebuild still asks for a reviewer
  {
    const p = await masthead("#commons/lists/exhibits", { phrase: true }), SKILLS = /^library\/adopt\/credential_skills\.json/, TITLES = /^kb\/unified_titles\.json/;
    await p.press("#ccol-tab-skills"); await p.press("#ccol-tab-exhibits");
    const kept = await p.since(() => p.press("#ccol-tab-skills"));
    await p.press("#ccol-tab-exhibits"); await p.type("nurs");
    const read = await p.since(() => p.press("#ccol-refresh"));
    check("⭐ a press reads the open list again where it stands: the words in its box stay", read.some((u) => TITLES.test(u)) && !read.some((u) => SKILLS.test(u)) && p.$("#ccol-tab-exhibits").hasAttribute("aria-current") && p.box().value === "nurs");
    const next = await p.since(() => p.press("#ccol-tab-skills"));
    check("every other list reads again when it is next opened, and only after a press", !kept.some((u) => SKILLS.test(u)) && next.some((u) => SKILLS.test(u)));
    p.w.close();
  }
  // a reviewer: the rebuild runs, and a person types in the open list meanwhile
  {
    let p, box, bar;
    p = await masthead("#commons/lists/exhibits", { phrase: true, session: SESSION, during: async () => { await p.type("nurs"); box = p.box(); bar = p.$("#cmf-cview"); } });
    CC.go(p, "#commons/bar/colleges"); await CC.settle(120);
    const read = await p.since(() => p.press("#ccol-refresh"));
    check("⭐ a finished rebuild says so", p.line() === "Rebuilt. These are the new figures.", p.line());
    check("⭐ it leaves the open list alone: what a person was typing stays in the same box", !!box && p.box() === box && box.value === "nurs");
    check("⭐ the Priority List's figures are read past the caches", read.some((u) => /^kb\/status\/priority_items\.json\?r=\d+$/.test(u)));
    check("the Collect bar over the lists draws again from fresh files", !!bar && !!p.$("#cmf-cview") && p.$("#cmf-cview") !== bar);
    const other = await p.since(() => p.press("#ccol-tab-skills")), again = await p.since(() => p.press("#ccol-tab-exhibits"));
    check("⭐ every list opened after it, the one that was open too, is read past the caches", other.some((u) => /^library\/adopt\/credential_skills\.json\?r=\d+$/.test(u)) && again.some((u) => /^kb\/unified_titles\.json\?r=\d+$/.test(u)));
    p.w.CPL_COMMONS_ASE = { FILES: { related: "kb/exhibits_related.json?v=2" }, titles: () => [] };   // an address that already has a "?"
    const third = await p.since(() => p.press("#ccol-tab-credentials"));
    check("⭐ an address that already has a ? takes the stamp after an &", third.some((u) => /^kb\/exhibits_related\.json\?v=2&r=\d+$/.test(u)));
    p.w.close();
  }

  let failed = 0;
  for (const [name, ok] of results) { console.log((ok ? "PASS " : "FAIL ") + name); if (!ok) failed++; }
  console.log("\n" + (results.length - failed) + "/" + results.length + " passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
