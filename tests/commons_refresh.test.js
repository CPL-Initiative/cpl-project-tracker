// The CPL Commons Refresh button (commons_refresh.js, drawn by commons_front.js; COBIx's seven-PR note, item 2,
// 2026-12-06).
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
//   (7) the front page draws the button as an underlined word (a <button>, cmn-word, 44px) beside Expand all, with a
//       polite status line, and a click there runs the page's own live reads before anything else.
//
// Run from repo root: `npm test` (or `node tests/commons_refresh.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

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
  const w = dom.window; w.CPL_COMMONS_FRONT_PAGE = true;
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
    check("⭐ signed out: it says to sign in as a reviewer to rebuild the committed figures", /Sign in as a reviewer to rebuild the committed figures\./.test(h.R.STATE.note));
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
    check("it says rebuilding while the run goes", /Rebuilding the committed figures on GitHub, started/.test(said(h.log)));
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
    check("already going: it says so and still shows the result", /already running/.test(said(h.log)) && out === "done");
  }
  {
    const h = harness({ session: SESSION,
      status: [{ body: { active: null, latest: null } }, { publish: true, body: DONE("2026-12-06T22:59:00Z") }],
      post: { body: { success: true, already_running: true, workflow: "commons-data-main.yml", run: { id: 6, created_at: "2026-12-06T22:59:00Z" }, since: "2026-12-06T22:59:00Z" } },
      published: { "kb/status/commons.json": "2026-12-06T23:02:00Z" } });
    h.R.STATE.newest = "2026-12-06T16:40:00Z";
    await h.R.run(h.ctx);
    check("⭐ the POST's already_running answer: one POST only, and the page says no second run was started", proxyCalls(h.log).filter((c) => c.init.method === "POST").length === 1 && /no second run was started/.test(said(h.log)));
  }

  // (4) the old worker
  {
    const h = harness({ session: SESSION, status: [{ code: 405, body: undefined }], post: { body: { success: true, message: "Pipeline triggered successfully." } } });
    const out = await h.R.run(h.ctx);
    check("⭐ old worker (405 on the status route): no POST is sent, so the full dashboard never starts", out === "old-proxy" && proxyCalls(h.log).every((c) => c.init.method !== "POST"));
    check("⭐ old worker: a plain message, never rebuilding", /needs the updated COBI proxy, which is not deployed yet/.test(h.R.STATE.note) && !/Rebuilding/.test(said(h.log)));
  }
  {
    const h = harness({ session: SESSION, status: [{ body: { active: null, latest: null } }], post: { code: 400, body: { error: "Unknown workflow", code: "unknown-workflow" } } });
    const out = await h.R.run(h.ctx);
    check("an unknown-workflow 400: the plain message, never rebuilding", out === "old-proxy" && /not deployed yet/.test(h.R.STATE.note) && !/Rebuilding/.test(said(h.log)));
  }
  {
    const h = harness({ session: SESSION, status: [{ body: { active: null, latest: null } }], post: { body: { success: true, message: "Pipeline triggered successfully." } } });
    const out = await h.R.run(h.ctx);
    check("⭐ a success that names no workflow is never shown as a rebuild", out === "wrong-run" && !/Rebuilding/.test(said(h.log)) && /did not confirm the Commons rebuild/.test(h.R.STATE.note));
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
    check("a failed run says so, reads no busted files and draws nothing again", out === "failed" && /without success \(failure\)/.test(h.R.STATE.note) && !h.log.some((c) => /\?v=/.test(c.url)) && !h.log.some((c) => c.url === "redraw"));
  }

  // (7) on the front page
  {
    const PROGRESS = fs.readFileSync("commons_progress.js", "utf8"), COMMONS = fs.readFileSync("commons.js", "utf8"),
      SRC = fs.readFileSync("commons_jobs.js", "utf8") + "\n" + fs.readFileSync("commons_front.js", "utf8"), PRG = fs.readFileSync("commons_program_records.js", "utf8");
    const FILES = {
      "kb/status/commons.json": JSON.parse(fs.readFileSync("kb/status/commons.json", "utf8")),
      "kb/status/program-requirements.json": JSON.parse(fs.readFileSync("kb/status/program-requirements.json", "utf8")),
      "kb/status/commons_data.json": JSON.parse(fs.readFileSync("kb/status/commons_data.json", "utf8")),
      "kb/reference/industry_credential_skills.json": JSON.parse(fs.readFileSync("kb/reference/industry_credential_skills.json", "utf8"))
    };
    const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div id="commons-root">Loading</div></div></body></html>',
      { url: "https://example.org/index.html#commons", runScripts: "dangerously" });
    const w = dom.window, log = []; w.CPL_COMMONS_FRONT_PAGE = true;
    const o = {};
    Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }, configurable: true });
    w.Element.prototype.scrollIntoView = function () {};
    w.fetch = function (url, init) {
      url = String(url); log.push({ url, init: init || {} });
      const hit = FILES[url.split("?")[0]];
      if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) });
    };
    [PROGRESS, PRG, REFRESH, SRC, COMMONS].forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
    await w.CPL_COMMONS.boot();
    for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 0));
    const d = w.document, b = d.getElementById("cmf-refresh"), all = d.getElementById("cmf-all");
    check("⭐ the header draws Refresh as a <button> underlined word beside Expand all", b && b.tagName === "BUTTON" && b.classList.contains("cmn-word") && txt(b) === "Refresh" && b.parentNode === all.parentNode
      && (b.compareDocumentPosition(all) & w.Node.DOCUMENT_POSITION_FOLLOWING));
    check("the button is a 44px target and its line is a polite status", /\.cmf button\.cmf-refresh \{[^}]*min-height:44px; min-width:44px/.test(SRC) && d.getElementById("cmf-refresh-line").getAttribute("aria-live") === "polite");
    check("no glyph on the control", /^[A-Za-z ]+$/.test(txt(b)));
    check("the stamp line reads last rebuilt from the committed commons.json and commons_data.json", /^Last rebuilt [A-Z][a-z]{2} \d{1,2}, \d{1,2}:\d{2} [AP]M PT\.$/.test(txt(d.querySelector("[data-refresh-stamp]"))));
    log.length = 0;
    b.click();
    for (let i = 0; i < 60; i++) await new Promise((r) => setTimeout(r, 0));
    check("⭐ a click on the page runs its own live reads (the rulings file and the held titles' review file are read again)", log.some((c) => /^kb\/exhibits_review\.json/.test(c.url)) && log.some((c) => /^kb\/[^?]*rulings[^?]*\.json/.test(c.url) || /ruled/i.test(c.url)));
    check("⭐ signed out on the page: nothing goes to the proxy, and the line says to sign in as a reviewer", !log.some((c) => c.url.indexOf(PROXY) === 0) && /Sign in as a reviewer to rebuild the committed figures/.test(txt(d.getElementById("cmf-refresh-line"))));
    check("the cards are still drawn after the redraw", d.querySelectorAll(".cmf-card").length === 10 && !b.disabled);
  }

  let failed = 0;
  for (const [name, ok] of results) { console.log((ok ? "PASS " : "FAIL ") + name); if (!ok) failed++; }
  console.log("\n" + (results.length - failed) + "/" + results.length + " passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
