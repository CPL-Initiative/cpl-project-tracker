// stories-sync-now: the Edge Function the stories manager posts to after a save (S815, 2026-12-15).
//
// Sam, 2026-12-15, in session: "make sure that's all wired up so when a change is made on the cpl story manager, it's
// shown on the pages that use it." The function dispatches .github/workflows/stories-sync.yml on main with mode=on.
// The page half is tests/cpl_stories_sync_now.test.js.
//
// This file RUNS the function: it strips the TypeScript from index.ts, gives it a fake Deno (env and serve) and a fake
// fetch (PostgREST's two caller checks and GitHub's Actions API), and calls the handler with real Request objects.
//
// Guards the failure modes:
//   A. ⭐ no credentials, the anon key alone, a wrong phrase and a bearer that is not a reviewer each answer 401 and
//      call GitHub not at all;
//   B. ⭐ a good phrase and a reviewer each dispatch exactly once, to stories-sync.yml on main with mode=on;
//   C. ⭐ a body naming another workflow, ref or mode changes nothing;
//   D. ⭐ a run queued, pending or waiting answers already and dispatches nothing; a run in progress does not block;
//   E. ⭐ a dispatch under two minutes old answers 429 too_soon with the seconds left; an older one does not block;
//   F. no token answers 503 not_configured; STORIES_DISPATCH_TOKEN, then LIBRARY_DISPATCH_TOKEN, then WORKPLAN_DISPATCH_TOKEN; a refused token
//      and an unread queue dispatch nothing; OPTIONS allows x-team-pass; GET is refused;
//   G. the source: one workflow literal, one dispatch call, the body never read, no shared import, and the concurrency
//      group stories-sync named by no other workflow (so group_queue's busy_behind check does not apply);
//   H. the deploy list names it, the governance map rules on it, and the workflow still takes mode=on on dispatch.
//
// Run: node tests/stories_sync_now.test.js
const fs = require("fs");
const { stripTypes } = require("./lib/lift_ts.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const FN_PATH = "chatbox/supabase/functions/stories-sync-now/index.ts";
const FN = fs.readFileSync(FN_PATH, "utf8");
const ANON = "anon.key.jwt";
const URL0 = "https://proj.supabase.co";
const GH = "https://api.github.com/repos/CPL-Initiative/cpl-project-tracker";

// The two signatures lift_ts does not strip (a parameter typed Request, a return typed Response), then lift_ts.
function plainJs(src) {
  return stripTypes(src.replace(/\((\w+):\s*Request\)/g, "($1)").replace(/\)\s*:\s*Response\s*\{/g, ") {"));
}

// opts.env: the function's environment; opts.runs: status -> runs listed under it; opts.lastDispatch: the newest
// workflow_dispatch run; opts.fail: a GitHub path fragment -> the status it answers.
function boot(opts) {
  opts = opts || {};
  const env = Object.assign({ SUPABASE_URL: URL0, SUPABASE_ANON_KEY: ANON, WORKPLAN_DISPATCH_TOKEN: "wp-token" }, opts.env || {});
  (opts.unset || []).forEach((k) => { delete env[k]; });
  const calls = [];
  let handler = null;
  const Deno = { env: { get: (k) => env[k] }, serve: (h) => { handler = h; } };
  const json = (status, body) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
  const fetch = function (url, init) {
    url = String(url); init = init || {};
    const h = init.headers || {};
    calls.push({ url, method: init.method || "GET", headers: h, body: init.body });
    if (url === URL0 + "/rest/v1/rpc/team_pass_ok") return json(200, h["x-team-pass"] === "good-phrase" && h.Authorization === "Bearer " + ANON && h.apikey === ANON);
    if (url === URL0 + "/rest/v1/rpc/is_allowed_reviewer") return json(200, h.Authorization === "Bearer aa.bb.cc" && h.apikey === ANON);
    if (url.indexOf(GH) === 0) {
      for (const k of Object.keys(opts.fail || {})) if (url.indexOf(k) >= 0) return json(opts.fail[k], { message: "no" });
      const p = url.slice(GH.length);
      if (/\/dispatches$/.test(p)) return Promise.resolve(new Response(null, { status: opts.dispatchStatus || 204 }));
      const st = /[?&]status=([a-z_]+)/.exec(p);
      if (st) { const r = (opts.runs || {})[st[1]] || []; return json(200, { total_count: r.length, workflow_runs: r.slice(0, 1) }); }
      if (/[?&]event=workflow_dispatch/.test(p)) { const r = opts.lastDispatch ? [opts.lastDispatch] : []; return json(200, { total_count: r.length, workflow_runs: r }); }
      return json(404, { message: "unknown path " + p });
    }
    return json(404, { message: "unknown " + url });
  };
  new Function("Deno", "fetch", plainJs(FN))(Deno, fetch);
  return { handler, calls };
}
async function call(opts, req) {
  const b = boot(opts);
  if (!b.handler) throw new Error("Deno.serve was never called");
  const res = await b.handler(req);
  let body = null;
  try { body = await res.clone().json(); } catch (e) { body = null; }
  const gh = b.calls.filter((c) => c.url.indexOf(GH) === 0);
  const dispatches = gh.filter((c) => /\/dispatches$/.test(c.url));
  return { res, body, calls: b.calls, gh, dispatches };
}
function post(headers, body) {
  return new Request("https://proj.supabase.co/functions/v1/stories-sync-now", {
    method: "POST", headers: Object.assign({ origin: "https://cpl-initiative.github.io", apikey: ANON }, headers || {}), body: body });
}
const PHRASE = { authorization: "Bearer " + ANON, "x-team-pass": "good-phrase" };
const REVIEWER = { authorization: "Bearer aa.bb.cc" };
const ago = (ms) => new Date(Date.now() - ms).toISOString();
function oneDispatch(r) {
  if (r.dispatches.length !== 1) return false;
  const d = r.dispatches[0], b = JSON.parse(d.body);
  return d.method === "POST" && d.url === GH + "/actions/workflows/stories-sync.yml/dispatches" && d.headers.Authorization === "Bearer wp-token"
    && JSON.stringify(b) === JSON.stringify({ ref: "main", inputs: { mode: "on" } });
}

(async function () {
  let lifted = false;
  try { boot(); lifted = true; } catch (e) { check("the function lifts into Node: " + e.message, false); }
  check("the function lifts into Node and registers one handler", lifted && !!boot().handler);

  // ── A. who may start it ──
  {
    const r = await call({}, new Request("https://proj.supabase.co/functions/v1/stories-sync-now", { method: "POST" }));
    check("A ⭐ no credentials: 401 not_allowed, and GitHub is never called", r.res.status === 401 && r.body.reason === "not_allowed" && r.gh.length === 0, r.res.status + " " + r.gh.length);
  }
  {
    const r = await call({}, post({ authorization: "Bearer " + ANON }));
    check("A ⭐ the anon key alone: 401, and GitHub is never called", r.res.status === 401 && r.gh.length === 0, r.res.status + " " + r.gh.length);
    check("A the anon key is never put to the reviewer check", !r.calls.some((c) => /is_allowed_reviewer/.test(c.url)));
  }
  {
    const r = await call({}, post({ authorization: "Bearer " + ANON, "x-team-pass": "wrong-phrase" }));
    check("A ⭐ a wrong phrase: 401, and GitHub is never called", r.res.status === 401 && r.gh.length === 0, r.res.status + " " + r.gh.length);
    check("A the phrase is checked by team_pass_ok, as the caller, with the anon key",
      r.calls.some((c) => /rpc\/team_pass_ok$/.test(c.url) && c.headers["x-team-pass"] === "wrong-phrase" && c.headers.Authorization === "Bearer " + ANON));
  }
  {
    const r = await call({}, post({ authorization: "Bearer not.a.reviewer" }));
    check("A a bearer that is not on the reviewer list: 401, and GitHub is never called", r.res.status === 401 && r.gh.length === 0);
  }
  {
    const r = await call({ env: { SUPABASE_ANON_KEY: "" } }, post(PHRASE));
    check("A without its own anon key the function admits no one", r.res.status === 401 && r.gh.length === 0);
  }
  // ── B. the two callers dispatch exactly once ──
  {
    const r = await call({}, post(PHRASE));
    check("B ⭐ a good phrase dispatches exactly once, to stories-sync.yml on main with mode=on", r.res.status === 200 && oneDispatch(r), JSON.stringify(r.dispatches.map((d) => [d.url, d.body])));
    check("B it answers dispatched, by the team", r.body && r.body.ok === true && r.body.queued === true && r.body.already === false && r.body.by === "team", JSON.stringify(r.body));
    check("B the CORS answer names the page's origin", r.res.headers.get("access-control-allow-origin") === "https://cpl-initiative.github.io");
  }
  {
    const r = await call({}, post(REVIEWER));
    check("B ⭐ a reviewer dispatches exactly once, to stories-sync.yml on main with mode=on", r.res.status === 200 && oneDispatch(r) && r.body.by === "reviewer", JSON.stringify(r.body));
  }
  // ── C. the body changes nothing ──
  {
    const evil = JSON.stringify({ workflow: "daily-dashboard.yml", ref: "claude/x", inputs: { mode: "preview" }, mode: "preview" });
    const r = await call({}, post(Object.assign({ "Content-Type": "application/json" }, PHRASE), evil));
    check("C ⭐ a body naming another workflow, ref or mode changes nothing", r.res.status === 200 && oneDispatch(r), JSON.stringify(r.dispatches.map((d) => [d.url, d.body])));
    check("C no GitHub call names anything from the body", !r.gh.some((c) => /daily-dashboard|claude\/x|preview/.test(c.url + (c.body || ""))));
  }
  // ── D. a run already waiting; a run in progress ──
  for (const st of ["queued", "pending", "waiting"]) {
    const runs = {}; runs[st] = [{ id: 7, html_url: "https://github.com/run/7", head_branch: "main" }];
    const r = await call({ runs }, post(PHRASE));
    check("D ⭐ a run " + st + ": already, and no dispatch", r.res.status === 200 && r.body.already === true && r.body.queued === true && r.dispatches.length === 0 && r.body.run_url === "https://github.com/run/7", JSON.stringify(r.body));
  }
  {
    const r = await call({ runs: { in_progress: [{ id: 8, html_url: "https://github.com/run/8" }] }, lastDispatch: { id: 8, created_at: ago(5 * 60000), html_url: "https://github.com/run/8" } }, post(PHRASE));
    check("D ⭐ a run in progress (it may have read the table before this save) does not block: one dispatch", r.res.status === 200 && r.body.already === false && oneDispatch(r), JSON.stringify(r.body));
    check("D the waiting check reads only stories-sync.yml runs on main",
      r.gh.filter((c) => /status=/.test(c.url)).every((c) => c.url.indexOf(GH + "/actions/workflows/stories-sync.yml/runs?branch=main&") === 0)
      && ["queued", "pending", "waiting"].every((s) => r.gh.some((c) => c.url.indexOf("status=" + s) > 0)) && !r.gh.some((c) => /status=in_progress/.test(c.url)));
  }
  // ── E. the two-minute hold ──
  {
    const r = await call({ lastDispatch: { id: 9, created_at: ago(30000), html_url: "https://github.com/run/9" } }, post(PHRASE));
    const s = r.body && r.body.retry_after_s;
    check("E ⭐ a dispatch 30 seconds old: 429 too_soon with about 90 seconds left, and no dispatch",
      r.res.status === 429 && r.body.reason === "too_soon" && s >= 89 && s <= 91 && r.dispatches.length === 0, JSON.stringify(r.body));
  }
  {
    const r = await call({ lastDispatch: { id: 9, created_at: ago(2 * 60000 + 5000) } }, post(PHRASE));
    check("E a dispatch over two minutes old does not hold", r.res.status === 200 && oneDispatch(r));
  }
  // ── F. the key, refusals, CORS ──
  {
    const r = await call({ unset: ["WORKPLAN_DISPATCH_TOKEN"] }, post(PHRASE));
    check("F ⭐ no token: 503 not_configured, and GitHub is never called", r.res.status === 503 && r.body.reason === "not_configured" && r.gh.length === 0, JSON.stringify(r.body));
  }
  {
    const r = await call({ env: { STORIES_DISPATCH_TOKEN: "st-token" } }, post(PHRASE));
    check("F STORIES_DISPATCH_TOKEN is used when set", r.dispatches.length === 1 && r.dispatches[0].headers.Authorization === "Bearer st-token" && r.gh.every((c) => c.headers.Authorization === "Bearer st-token"));
  }
  {
    const r = await call({ unset: ["WORKPLAN_DISPATCH_TOKEN"], env: { LIBRARY_DISPATCH_TOKEN: "lib-token" } }, post(PHRASE));
    check("F ⭐ LIBRARY_DISPATCH_TOKEN alone dispatches (S838: the Dec 15-18 presses all answered 503 without it)",
      r.res.status === 200 && r.dispatches.length === 1 && r.gh.every((c) => c.headers.Authorization === "Bearer lib-token"), JSON.stringify(r.body));
  }
  {
    const r = await call({ env: { LIBRARY_DISPATCH_TOKEN: "lib-token" } }, post(PHRASE));
    check("F LIBRARY_DISPATCH_TOKEN wins over WORKPLAN_DISPATCH_TOKEN", r.dispatches.length === 1 && r.gh.every((c) => c.headers.Authorization === "Bearer lib-token"));
  }
  {
    const r = await call({ fail: { "status=queued": 403 } }, post(PHRASE));
    check("F a refused token: 503 token_refused, and no dispatch", r.res.status === 503 && r.body.reason === "token_refused" && r.dispatches.length === 0);
  }
  {
    const r = await call({ fail: { "status=pending": 500 } }, post(PHRASE));
    check("F a queue it cannot read: 502 queue_unread, and no dispatch", r.res.status === 502 && r.body.reason === "queue_unread" && r.dispatches.length === 0);
  }
  {
    const r = await call({ dispatchStatus: 422 }, post(PHRASE));
    check("F a refused dispatch: 502 dispatch_failed", r.res.status === 502 && r.body.reason === "dispatch_failed" && r.body.status === 422);
  }
  {
    const r = await call({}, new Request("https://proj.supabase.co/functions/v1/stories-sync-now", { method: "OPTIONS", headers: { origin: "https://cpl-initiative.github.io" } }));
    const allow = String(r.res.headers.get("access-control-allow-headers") || "");
    check("F OPTIONS: 204, allowing x-team-pass, authorization and apikey, with no call made",
      r.res.status === 204 && /x-team-pass/.test(allow) && /authorization/.test(allow) && /apikey/.test(allow) && r.calls.length === 0, allow);
    const g = await call({}, new Request("https://proj.supabase.co/functions/v1/stories-sync-now", { method: "GET", headers: PHRASE }));
    check("F GET: 405, with no call made", g.res.status === 405 && g.calls.length === 0);
  }
  // ── G. the source ──
  {
    const serve = FN.slice(FN.indexOf("Deno.serve("));
    const ymls = (FN.replace(/^\s*\/\/.*$/gm, "").match(/"[A-Za-z0-9_.-]+\.ya?ml"/g) || []).map((x) => x.slice(1, -1));
    check("G ⭐ the one workflow literal is stories-sync.yml, and the only dispatch call names it",
      ymls.length === 1 && ymls[0] === "stories-sync.yml" && /const WORKFLOW = "stories-sync\.yml";/.test(FN)
      && (FN.match(/\/dispatches"/g) || []).length === 1 && /gh\("\/actions\/workflows\/" \+ WORKFLOW \+ "\/dispatches"/.test(FN), ymls.join(","));
    check("G ⭐ the ref and the input are fixed: main and mode=on", /const REF = "main";/.test(FN) && /const MODE = "on";/.test(FN) && /body: JSON\.stringify\(\{ ref: REF, inputs: \{ mode: MODE \} \}\)/.test(FN));
    check("G ⭐ it takes nothing from the caller (the request body and query are never read)", !/req\.(json|text|formData|body|arrayBuffer|blob)\b/.test(FN) && !/searchParams|new URL\(req/.test(FN));
    check("G the caller check runs before the key is read or GitHub is called",
      0 < serve.indexOf("await callerMayEdit(req)") && serve.indexOf("await callerMayEdit(req)") < serve.indexOf("DISPATCH_TOKEN") && serve.indexOf("await callerMayEdit(req)") < serve.indexOf("gh("));
    check("G it reads no table and writes nothing (its only PostgREST calls are the two caller checks)",
      (FN.match(/\/rest\/v1\//g) || []).length === 1 && /rpc\("team_pass_ok"/.test(FN) && /rpc\("is_allowed_reviewer"/.test(FN) && !/rest\/v1\/[a-z_]+\?/.test(FN));
    check("G it imports nothing (no shared module to deploy beside it)", !/^\s*import\s/m.test(FN));
    // Decision 5: the concurrency group is stories-sync's alone, so a dispatch can only replace a stories-sync run.
    const wfDir = ".github/workflows", inGroup = [];
    fs.readdirSync(wfDir).filter((f) => /\.ya?ml$/.test(f)).forEach(function (f) {
      if (/^\s*group:\s*['"]?stories-sync['"]?\s*$/m.test(fs.readFileSync(wfDir + "/" + f, "utf8"))) inGroup.push(f);
    });
    check("G ⭐ concurrency group stories-sync is named by stories-sync.yml alone (group_queue's busy_behind check does not apply)",
      inGroup.length === 1 && inGroup[0] === "stories-sync.yml" && /stories-sync, which no other workflow names/.test(FN), inGroup.join(","));
  }
  // ── H. the deploy, the governance map, the workflow ──
  {
    const DEPLOY = fs.readFileSync(".github/workflows/cpl-chat-deploy.yml", "utf8");
    check("H cpl-chat-deploy.yml can deploy it (its choice list is the allowlist), with verify_jwt off",
      /options:[\s\S]*- stories-sync-now\n/.test(DEPLOY) && /--no-verify-jwt/.test(DEPLOY) && /AND stories-sync-now/.test(DEPLOY));
    const GOV = JSON.parse(fs.readFileSync("kb/governance_surface_map.json", "utf8"));
    const g = (GOV.dismissed || {})["function:stories-sync-now"] || (GOV.mapped || {})["function:stories-sync-now"];
    check("H the governance surface map rules on it beside library-publish-now, with Sam's words and no new power",
      !!g && /it's shown on the pages that use it/.test(g) && /Reads no table and writes nothing/.test(g) && /no new publishing power/.test(g)
      && /team phrase/.test(g) && /reviewer/.test(g) && !!(GOV.dismissed || {})["function:library-publish-now"] === !!(GOV.dismissed || {})["function:stories-sync-now"], g);
    const WF = fs.readFileSync(".github/workflows/stories-sync.yml", "utf8");
    // The order of the two choices is not this test's business: #4852 made on the default and listed it first.
    const OPTS = (WF.match(/mode:[\s\S]*?options: \[([^\]]*)\]/) || [])[1] || "";
    const CHOICES = OPTS.split(",").map(function (o) { return o.trim().replace(/^["']|["']$/g, ""); }).sort().join(",");
    check("H the workflow still runs on dispatch with a mode input that takes on, and keeps its hourly schedule",
      /workflow_dispatch:/.test(WF) && CHOICES === "on,preview" && /cron: '23 \* \* \* \*'/.test(WF) && /inputs\.mode == 'on'/.test(WF), OPTS);
  }
})().catch(function (e) { check("driver threw: " + (e && e.stack), false); }).then(function () {
  let failed = 0;
  results.forEach(function (r) { if (!r[1]) failed++; console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "\n       " + r[2])); });
  console.log("\nstories_sync_now.test.js: " + (results.length - failed) + "/" + results.length + " checks passed");
  process.exit(failed ? 1 : 0);
});
