// cloudflare-worker-proxy.js: /trigger and the drafting path answer only a credential
// Postgres recognizes (COBIx round 1 items 1 and 2, 2026-11-05).
//
// Failure modes guarded:
//   1. an anonymous POST to the drafting path spends the Anthropic key (the open proxy);
//   2. an anonymous POST to /trigger dispatches the daily workflow (the published secret);
//   3. the reader's credential leaks onward to api.anthropic.com or api.github.com;
//   4. the preflight stops naming Authorization / x-team-pass, so the browser never sends them;
//   5. the daily workflow's own GET /scrape?secret= stops working;
//   6. /trigger dispatches a workflow a request names (COBIx's seven-PR note, item 2, 2026-12-06): no body stays
//      daily-dashboard.yml, {workflow:"commons-data-main.yml"} dispatches only that, any other name is refused;
//   7. the Commons rebuild opens to the team phrase or the console secret (reviewer JWT only), or starts a second
//      run while one is queued or in progress; GET /trigger/status reads for a reviewer only.
//
// The worker is an ES module; it is loaded here with a fake global fetch that plays
// Supabase (the two RPCs), GitHub (the dispatch) and Anthropic (the model).
// Run from repo root: `npm test` (or `node tests/worker_credential.test.js`).
const path = require("path");

const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2dXdobmJ1YWhydHB0b2twcWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NzI0ODEsImV4cCI6MjA5MTE0ODQ4MX0.p0q-93iTM0GkF2z8_q7Vvl1tsX9SFGMM-W7Wdx7WfmM";
const ORIGIN = "https://cpl-initiative.github.io";
const ENV = { ANTHROPIC_API_KEY: "sk-ant-test", SCRAPE_SECRET: "worker-only-value", GITHUB_TOKEN: "ghp_test" };
const REVIEWER_JWT = "aaa.bbb.ccc";
const PHRASE = "right-phrase";

const calls = [];
// The fake GitHub's run lists, by status filter ("all" is the unfiltered list, newest first).
const RUNS = { queued: [], in_progress: [], all: [], fail: false };
globalThis.fetch = async function (url, init) {
  init = init || {};
  const h = {};
  for (const k of Object.keys(init.headers || {})) h[k.toLowerCase()] = init.headers[k];
  calls.push({ url: String(url), init, h });
  if (/\/rest\/v1\/rpc\/team_pass_ok$/.test(url)) {
    return new Response(JSON.stringify(h["x-team-pass"] === PHRASE), { status: 200 });
  }
  if (/\/rest\/v1\/rpc\/is_allowed_reviewer$/.test(url)) {
    return new Response(JSON.stringify(h.authorization === "Bearer " + REVIEWER_JWT), { status: 200 });
  }
  if (/api\.github\.com\/.*\/actions\/workflows\/[^/]+\/runs\?/.test(url)) {
    if (RUNS.fail) return new Response("nope", { status: 500 });
    const st = (/[?&]status=([a-z_]+)/.exec(url) || [])[1] || "all";
    return new Response(JSON.stringify({ workflow_runs: RUNS[st] || [] }), { status: 200 });
  }
  if (/api\.github\.com\/.*\/dispatches$/.test(url)) return new Response(null, { status: 204 });
  if (/api\.anthropic\.com\/v1\/messages$/.test(url)) {
    return new Response(JSON.stringify({ content: [{ type: "text", text: "ok" }], model: "m" }), { status: 200 });
  }
  if (/cpldashboardcccco/.test(url)) {
    return new Response(JSON.stringify([{ Sorder: 1, Students: 1, Units: 1, Savings: 1 }]), { status: 200 });
  }
  return new Response("unexpected " + url, { status: 599 });
};

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function req(pathname, opts) {
  opts = opts || {};
  const headers = Object.assign({ Origin: ORIGIN, "Content-Type": "application/json" }, opts.headers || {});
  return new Request("https://cpl-proxy.slee-548.workers.dev" + pathname, {
    method: opts.method || "POST", headers, body: opts.method === "GET" || opts.method === "OPTIONS" ? undefined : (opts.body || "{}"),
  });
}
function reset() { calls.length = 0; }
const hit = (re) => calls.filter((c) => re.test(c.url));

(async () => {
  const worker = (await import(path.resolve("cloudflare-worker-proxy.js"))).default;

  // ── /trigger ──
  reset();
  let r = await worker.fetch(req("/trigger"), ENV);
  check("trigger: no credential → 403", r.status === 403);
  check("trigger: no credential → no dispatch", hit(/dispatches/).length === 0);
  check("trigger: the 403 names the sentence the button shows", /team phrase/.test((await r.json()).error));

  reset();
  r = await worker.fetch(req("/trigger", { body: JSON.stringify({ secret: "CPL_SCRAPE_2026" }) }), ENV);
  check("trigger: a published-style secret that is not the worker's → 403, no dispatch", r.status === 403 && hit(/dispatches/).length === 0);

  reset();
  r = await worker.fetch(req("/trigger", { headers: { "x-team-pass": PHRASE } }), ENV);
  let d = await r.json();
  check("trigger: team phrase → dispatch with the PAT", d.success === true && hit(/dispatches/).length === 1 && hit(/dispatches/)[0].h.authorization === "Bearer ghp_test");
  check("trigger: phrase verified by rpc/team_pass_ok under the anon key", hit(/team_pass_ok/).length === 1 && hit(/team_pass_ok/)[0].h.authorization === "Bearer " + ANON && hit(/team_pass_ok/)[0].h.apikey === ANON);
  check("trigger: phrase never reaches GitHub", !hit(/dispatches/)[0].h["x-team-pass"]);

  reset();
  r = await worker.fetch(req("/trigger", { headers: { "x-team-pass": "wrong" } }), ENV);
  check("trigger: wrong phrase → 403, no dispatch", r.status === 403 && hit(/dispatches/).length === 0);

  reset();
  r = await worker.fetch(req("/trigger", { headers: { Authorization: "Bearer " + REVIEWER_JWT } }), ENV);
  d = await r.json();
  check("trigger: reviewer bearer → dispatch", d.success === true && hit(/dispatches/).length === 1);
  check("trigger: bearer verified by rpc/is_allowed_reviewer with that bearer", hit(/is_allowed_reviewer/).length === 1 && hit(/is_allowed_reviewer/)[0].h.authorization === "Bearer " + REVIEWER_JWT);

  reset();
  r = await worker.fetch(req("/trigger", { headers: { Authorization: "Bearer " + ANON } }), ENV);
  check("trigger: the anon key as bearer is no credential (no reviewer RPC, 403)", r.status === 403 && hit(/is_allowed_reviewer/).length === 0);

  reset();
  r = await worker.fetch(req("/trigger", { body: JSON.stringify({ secret: ENV.SCRAPE_SECRET }) }), ENV);
  check("trigger: the worker's own secret in the body still opens it (console curl)", (await r.json()).success === true);

  reset();
  r = await worker.fetch(req("/trigger", { headers: { Origin: "https://evil.example" } }), ENV);
  check("trigger: foreign origin → 403 before any RPC", r.status === 403 && calls.length === 0);

  // ── drafting path ──
  reset();
  r = await worker.fetch(req("/", { body: JSON.stringify({ model: "m", messages: [] }) }), ENV);
  d = await r.json();
  check("draft: no credential → 401 in Anthropic's error shape", r.status === 401 && d.error && typeof d.error.message === "string");
  check("draft: no credential → the key is never spent", hit(/anthropic/).length === 0);

  reset();
  r = await worker.fetch(req("/", { headers: { "x-team-pass": PHRASE }, body: JSON.stringify({ model: "m", messages: [] }) }), ENV);
  check("draft: team phrase → forwarded with x-api-key", r.status === 200 && hit(/anthropic/).length === 1 && hit(/anthropic/)[0].h["x-api-key"] === "sk-ant-test");
  check("draft: the phrase never reaches Anthropic", !hit(/anthropic/)[0].h["x-team-pass"] && !hit(/anthropic/)[0].h.authorization);

  reset();
  r = await worker.fetch(req("/", { headers: { Authorization: "Bearer " + REVIEWER_JWT }, body: JSON.stringify({ model: "m", messages: [] }) }), ENV);
  check("draft: reviewer bearer → forwarded, bearer not forwarded", r.status === 200 && hit(/anthropic/).length === 1 && !hit(/anthropic/)[0].h.authorization);

  // ── preflight ──
  r = await worker.fetch(req("/", { method: "OPTIONS" }), ENV);
  const allow = r.headers.get("Access-Control-Allow-Headers") || "";
  check("preflight names Authorization and x-team-pass", /Authorization/.test(allow) && /x-team-pass/.test(allow));

  // ── /scrape (the daily workflow) ──
  reset();
  r = await worker.fetch(new Request("https://cpl-proxy.slee-548.workers.dev/scrape?secret=" + ENV.SCRAPE_SECRET, { method: "GET" }), ENV);
  check("scrape: the workflow's secret still passes the gate without a credential (the fixture is not a full API row, so the status is the parser's, not 403)", r.status !== 403 && hit(/cpldashboardcccco/).length === 1);
  reset();
  r = await worker.fetch(new Request("https://cpl-proxy.slee-548.workers.dev/scrape?secret=nope", { method: "GET" }), ENV);
  check("scrape: wrong secret → 403", r.status === 403);
  reset();
  r = await worker.fetch(new Request("https://cpl-proxy.slee-548.workers.dev/scrape", { method: "GET", headers: { "x-scrape-secret": ENV.SCRAPE_SECRET } }), ENV);
  check("scrape: the secret in the x-scrape-secret header passes the gate (S601)", r.status !== 403 && hit(/cpldashboardcccco/).length === 1);
  reset();
  r = await worker.fetch(new Request("https://cpl-proxy.slee-548.workers.dev/scrape", { method: "GET", headers: { "x-scrape-secret": "nope" } }), ENV);
  check("scrape: a wrong secret in the header → 403, no upstream call", r.status === 403 && hit(/cpldashboardcccco/).length === 0);
  reset();
  r = await worker.fetch(new Request("https://cpl-proxy.slee-548.workers.dev/scrape", { method: "GET" }), ENV);
  check("scrape: no secret at all → 403", r.status === 403);

  // ── /trigger's workflow allowlist and the Commons rebuild (COBIx's seven-PR note, item 2) ──
  const BEARER = { Authorization: "Bearer " + REVIEWER_JWT };
  const COMMONS = JSON.stringify({ workflow: "commons-data-main.yml" });
  const dispatchedTo = () => hit(/dispatches$/).map((c) => (/workflows\/([^/]+)\/dispatches$/.exec(c.url) || [])[1]);

  reset();
  r = await worker.fetch(req("/trigger", { headers: BEARER, body: "" }), ENV);
  d = await r.json();
  check("allowlist: no body → daily-dashboard.yml (the dashboard button is unchanged)", d.success === true && dispatchedTo().join() === "daily-dashboard.yml");
  check("allowlist: the daily path lists no runs first", hit(/\/runs\?/).length === 0);

  reset();
  r = await worker.fetch(req("/trigger", { headers: BEARER, body: "{}" }), ENV);
  check("allowlist: {} → daily-dashboard.yml", (await r.json()).success === true && dispatchedTo().join() === "daily-dashboard.yml");

  reset();
  r = await worker.fetch(req("/trigger", { headers: BEARER, body: COMMONS }), ENV);
  d = await r.json();
  check("allowlist: {workflow:commons-data-main.yml} → commons-data-main.yml, never daily-dashboard.yml", d.success === true && dispatchedTo().join() === "commons-data-main.yml");
  check("allowlist: the answer names the workflow it dispatched and when", d.workflow === "commons-data-main.yml" && !isNaN(Date.parse(d.since)) && !d.already_running);
  check("allowlist: the dispatch is on main", JSON.parse(hit(/dispatches$/)[0].init.body).ref === "main");
  check("allowlist: the reviewer bearer never reaches GitHub", hit(/api\.github\.com/).every((c) => c.h.authorization === "Bearer ghp_test"));

  for (const bad of ["evil.yml", "../daily-dashboard.yml", "Commons-Data-Main.yml", "supabase-migrate.yml", 42, ["commons-data-main.yml"], { a: 1 }]) {
    reset();
    r = await worker.fetch(req("/trigger", { headers: BEARER, body: JSON.stringify({ workflow: bad }) }), ENV);
    d = await r.json();
    check("allowlist: workflow " + JSON.stringify(bad) + " → 400 unknown-workflow, no dispatch, no RPC", r.status === 400 && d.code === "unknown-workflow" && hit(/dispatches|\/runs\?/).length === 0 && hit(/rpc/).length === 0);
  }

  reset();
  r = await worker.fetch(req("/trigger", { body: COMMONS }), ENV);
  d = await r.json();
  check("commons: no credential → 403 reviewer-only, no dispatch", r.status === 403 && d.code === "reviewer-only" && hit(/api\.github\.com/).length === 0);
  reset();
  r = await worker.fetch(req("/trigger", { headers: { "x-team-pass": PHRASE }, body: COMMONS }), ENV);
  check("commons: the team phrase alone → 403, no dispatch (reviewer JWT only)", r.status === 403 && hit(/api\.github\.com/).length === 0);
  reset();
  r = await worker.fetch(req("/trigger", { body: JSON.stringify({ workflow: "commons-data-main.yml", secret: ENV.SCRAPE_SECRET }) }), ENV);
  check("commons: the worker's console secret → 403, no dispatch", r.status === 403 && hit(/api\.github\.com/).length === 0);
  reset();
  r = await worker.fetch(req("/trigger", { headers: { Authorization: "Bearer not.a.reviewer" }, body: COMMONS }), ENV);
  check("commons: a JWT is_allowed_reviewer refuses → 403, no dispatch", r.status === 403 && hit(/is_allowed_reviewer/).length === 1 && hit(/api\.github\.com/).length === 0);

  reset();
  RUNS.in_progress = [{ id: 77, status: "in_progress", created_at: "2026-12-06T20:00:00Z", event: "schedule", html_url: "https://github.com/x/runs/77" }];
  r = await worker.fetch(req("/trigger", { headers: BEARER, body: COMMONS }), ENV);
  d = await r.json();
  check("already running (in progress): answers already_running with the run, starts no second", d.already_running === true && d.run.id === 77 && d.since === "2026-12-06T20:00:00Z" && hit(/dispatches$/).length === 0);
  check("already running: it listed that workflow's runs on main", hit(/\/runs\?/).length > 0 && hit(/\/runs\?/).every((c) => /workflows\/commons-data-main\.yml\/runs\?branch=main/.test(c.url)));
  RUNS.in_progress = [];
  reset();
  RUNS.queued = [{ id: 78, status: "queued", created_at: "2026-12-06T21:00:00Z" }];
  r = await worker.fetch(req("/trigger", { headers: BEARER, body: COMMONS }), ENV);
  d = await r.json();
  check("already running (queued): no second run", d.already_running === true && d.run.id === 78 && hit(/dispatches$/).length === 0);
  RUNS.queued = [];
  reset();
  RUNS.fail = true;
  r = await worker.fetch(req("/trigger", { headers: BEARER, body: COMMONS }), ENV);
  check("a run list GitHub will not answer → 502, no dispatch (never a blind second run)", r.status === 502 && hit(/dispatches$/).length === 0);
  RUNS.fail = false;

  // ── GET /trigger/status ──
  const status = (q, headers) => worker.fetch(new Request("https://cpl-proxy.slee-548.workers.dev/trigger/status" + q, { method: "GET", headers: Object.assign({ Origin: ORIGIN }, headers || {}) }), ENV);
  reset();
  r = await status("?workflow=commons-data-main.yml");
  check("status: no credential → 403, no GitHub read", r.status === 403 && hit(/api\.github\.com/).length === 0);
  reset();
  r = await status("?workflow=commons-data-main.yml", { "x-team-pass": PHRASE });
  check("status: the team phrase alone → 403", r.status === 403 && hit(/api\.github\.com/).length === 0);
  reset();
  r = await status("?workflow=evil.yml", BEARER);
  check("status: an unlisted workflow → 400", r.status === 400 && hit(/api\.github\.com/).length === 0);
  reset();
  RUNS.all = [{ id: 90, status: "completed", conclusion: "success", created_at: "2026-12-06T22:00:00Z", event: "workflow_dispatch" }];
  r = await status("?workflow=commons-data-main.yml", BEARER);
  d = await r.json();
  check("status: a reviewer reads the newest run and no active one", r.status === 200 && d.active === null && d.latest.id === 90 && d.latest.conclusion === "success" && hit(/dispatches$/).length === 0);
  RUNS.all = [];
  r = await worker.fetch(req("/trigger/status", { method: "OPTIONS" }), ENV);
  check("status: the preflight answers with Authorization allowed", r.status === 204 && /Authorization/.test(r.headers.get("Access-Control-Allow-Headers") || ""));

  let failed = 0;
  for (const [name, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + name); if (!ok) failed++; }
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
