// Sierra hardening (#4439): the exact-match origin allowlist and the durable daily quota.
//
// WHY. The function compared the incoming Origin loosely and listed "null" and three localhost origins; Sam dropped
// the localhost origins from production on 2026-12-09 (5:31 AM PT). The only limiter was per-minute and in memory, so
// a cold start reset it and nothing capped a day's spend; Sam set the daily caps the same morning (600 statewide, 150
// per IP hash). This file lifts the real helpers out of index.ts with tests/lib/lift_ts.js and calls them, then pins
// where the quota sits in the handler, the migration's grants, the widgets' daily message, the health probe's
// "up, capped" reading. The reference doc is pinned in the Python proof (a jsdom test may not read docs/: the docs-only
// skip in js-tests.yml). The SQL behavior is proved against Postgres in
// tests/sierra_chat_quota_sql_proof.py.
//
// Run from repo root: `npm test` (or `node tests/sierra_origin_and_quota.test.js`).
const fs = require("fs");
const { stripTypes } = require("./lib/lift_ts.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
async function block(label, fn) {
  try { await fn(); } catch (e) { check(label + " — driver threw: " + (e && e.message), false); }
}

const FN = fs.readFileSync("chatbox/supabase/functions/cpl-chat/index.ts", "utf8");
const MIG = fs.readFileSync("kb/migrations/2026-12-09_sierra_chat_quota_and_privacy.sql", "utf8");
const RET = fs.readFileSync("kb/migrations/2026-12-09_sierra_chat_retention.sql", "utf8");
const PROBE = fs.readFileSync("chatbox/health_check.sh", "utf8");
const WIDGETS = { "cpl_chat.js": fs.readFileSync("cpl_chat.js", "utf8"), "sierra/sierra.js": fs.readFileSync("sierra/sierra.js", "utf8") };

function slice(src, a, b) {
  const i = src.indexOf(a), j = src.indexOf(b, i + 1);
  if (i < 0 || j < 0) throw new Error("lift markers not found: " + a.slice(0, 40) + " / " + b.slice(0, 40));
  return src.slice(i, j);
}

function lift(env) {
  const set = slice(FN, "const ALLOWED_ORIGINS = new Set([", "const MATCH_THRESHOLD");
  const helpers = slice(FN, "const DAILY_IP_LIMIT", "// ⚠ DECLARED HERE, ABOVE the college-detection");
  const Deno = { env: { get: (k) => (env || {})[k] } };
  return new Function("Deno", stripTypes(set + "\n" + helpers) +
    "\nreturn { ALLOWED_ORIGINS, isAllowedOrigin, corsHeaders, ipDigest, secondsUntilUtcMidnight, takeDailyQuota, " +
    "QUOTA_MESSAGE, DAILY_IP_LIMIT, DAILY_GLOBAL_LIMIT };")(Deno);
}

(async function main() {
  let H;
  await block("lift", async () => { H = lift({ CPL_CHAT_QUOTA_SALT: "test-salt" }); });
  if (!H) return finish();

  await block("(1) origins", async () => {
    check("(1) the allowlist holds exactly the two production origins",
      JSON.stringify([...H.ALLOWED_ORIGINS].sort()) === JSON.stringify(["https://cpl-initiative.github.io", "https://map.rccd.edu"]));
    for (const o of ["https://map.rccd.edu", "https://cpl-initiative.github.io"]) {
      check("(1) allowed: " + o, H.isAllowedOrigin(o));
      const h = H.corsHeaders(o);
      check("(1) an allowed origin is echoed: " + o, h["Access-Control-Allow-Origin"] === o);
      check("(1) Vary: Origin on an allowed origin: " + o, h["Vary"] === "Origin");
    }
    const refused = [
      "null", "", "garbage", "https://map.rccd.edu:8443", "http://map.rccd.edu", "https://MAP.rccd.edu",
      "https://map.rccd.edu/", "https://map.rccd.edu/path", "https://user@map.rccd.edu",
      "https://map.rccd.edu.example.com", "https://cpl-initiative.github.io.evil.test", "https://evil.test",
      "http://localhost", "http://localhost:3000", "http://localhost:8000", "http://127.0.0.1",
      "file://", "https://cpl-initiative.github.io ",
    ];
    for (const o of refused) {
      check("(1) refused: " + JSON.stringify(o), !H.isAllowedOrigin(o));
      const h = H.corsHeaders(o);
      check("(1) a refused origin gets no allow-origin key: " + JSON.stringify(o), !("Access-Control-Allow-Origin" in h));
      check("(1) Vary: Origin on a refused origin: " + JSON.stringify(o), h["Vary"] === "Origin");
    }
    check("(1) the preflight's method and header lists are kept",
      /POST, OPTIONS/.test(H.corsHeaders("https://evil.test")["Access-Control-Allow-Methods"] || "")
      && /x-team-pass/.test(H.corsHeaders("https://evil.test")["Access-Control-Allow-Headers"] || ""));
  });

  await block("(2) Retry-After", async () => {
    const day = Date.UTC(2026, 11, 9);
    check("(2) Retry-After is the seconds to UTC midnight", H.secondsUntilUtcMidnight(day + 3600e3) === 23 * 3600);
    check("(2) Retry-After never drops below 60 s", H.secondsUntilUtcMidnight(day + 86400e3 - 1000) === 60);
    check("(2) Retry-After never exceeds one day", H.secondsUntilUtcMidnight(day) <= 86400);
  });

  await block("(3) defaults and env", async () => {
    check("(3) Sam's defaults: 150 per IP, 600 statewide", H.DAILY_IP_LIMIT === 150 && H.DAILY_GLOBAL_LIMIT === 600);
    const E = lift({ CPL_CHAT_DAILY_IP_LIMIT: "5", CPL_CHAT_DAILY_GLOBAL_LIMIT: "50" });
    check("(3) the secrets override the defaults", E.DAILY_IP_LIMIT === 5 && E.DAILY_GLOBAL_LIMIT === 50);
  });

  await block("(4) takeDailyQuota", async () => {
    const ip = "203.0.113.77";
    let seen = null;
    const sb = (answer) => ({ rpc: async (name, args) => { seen = { name, args }; return answer; } });
    check("(4) 'ok' passes", (await H.takeDailyQuota(sb({ data: "ok", error: null }), ip)) === "ok");
    check("(4) the RPC is chat_quota_take", seen && seen.name === "chat_quota_take");
    check("(4) the raw IP never reaches the database", seen && !JSON.stringify(seen.args).includes(ip));
    check("(4) the IP is sent as a 32-hex digest", seen && /^[0-9a-f]{32}$/.test(seen.args.p_ip_hash));
    check("(4) the limits are sent", seen && seen.args.p_ip_limit === 150 && seen.args.p_global_limit === 600);
    const d1 = await H.ipDigest(ip, "2026-12-09"), d2 = await H.ipDigest(ip, "2026-12-10");
    const unsalted = await lift({}).ipDigest(ip, "2026-12-09");
    check("(4) the digest changes by day and by salt", d1 !== d2 && d1 !== unsalted);
    check("(4) 'ip' refuses", (await H.takeDailyQuota(sb({ data: "ip", error: null }), ip)) === "ip");
    check("(4) 'global' refuses", (await H.takeDailyQuota(sb({ data: "global", error: null }), ip)) === "global");
    const quiet = console.error; console.error = () => {};
    try {
      check("(4) a database error fails open", (await H.takeDailyQuota(sb({ data: null, error: { message: "x" } }), ip)) === "ok");
      check("(4) a thrown error fails open",
        (await H.takeDailyQuota({ rpc: async () => { throw new Error("down"); } }, ip)) === "ok");
    } finally { console.error = quiet; }
    check("(4) an unknown answer reads as ok", (await H.takeDailyQuota(sb({ data: "maybe", error: null }), ip)) === "ok");
    check("(4) each refusal has its own message", /today/.test(H.QUOTA_MESSAGE.ip) && /today/.test(H.QUOTA_MESSAGE.global)
      && H.QUOTA_MESSAGE.ip !== H.QUOTA_MESSAGE.global);
  });

  await block("(5) handler placement", async () => {
    const viewerAt = FN.indexOf("libraryRows, teamGuidance, creditData, statewideCatalog, viewer] = await");
    const quotaAt = FN.indexOf("const quota = await takeDailyQuota(sb, ip);");
    const modelAt = FN.indexOf("// 4. Call the model");
    check("(5) the quota runs after the viewer is known", viewerAt > 0 && quotaAt > viewerAt);
    check("(5) the quota runs before the model call", quotaAt > 0 && modelAt > quotaAt);
    check("(5) the quota counts public visitors only",
      /if \(viewer\.kind === "public"\) \{\s*const quota = await takeDailyQuota\(sb, ip\);/.test(FN));
    check("(5) a refusal answers 429 with code daily_<scope> and Retry-After",
      /status: 429,[\s\S]{0,200}Retry-After": String\(secondsUntilUtcMidnight\(Date\.now\(\)\)\)/.test(FN)
      && /code: "daily_" \+ quota/.test(FN));
    const set = slice(FN, "const ALLOWED_ORIGINS = new Set([", "]);");
    check("(5) no 'null' or localhost entry is left in the allowlist",
      !/"null"|localhost|127\.0\.0\.1/.test(set) && (FN.match(/const ALLOWED_ORIGINS\b/g) || []).length === 1);
  });

  await block("(6) migration grants", async () => {
    check("(6) chat_quota has RLS on", /alter table public\.chat_quota enable row level security/.test(MIG));
    check("(6) chat_quota is revoked from public, anon, authenticated",
      /revoke all on public\.chat_quota from public, anon, authenticated/.test(MIG));
    check("(6) chat_quota is granted to service_role", /on public\.chat_quota to service_role/.test(MIG));
    for (const f of ["chat_quota_take(date, text, integer, integer)", "sierra_redact_pii(text)",
      "chat_interactions_redact()", "sierra_feedback_redact()"]) {
      const esc = f.replace(/[()]/g, "\\$&");
      check("(6) " + f + " is revoked from public, anon, authenticated",
        new RegExp("revoke all on function public\\." + esc + " from public, anon, authenticated").test(MIG));
      check("(6) " + f + " is granted to service_role",
        new RegExp("grant execute on function public\\." + esc + " to service_role").test(MIG));
      check("(6) " + f + " is granted to no API role but service_role",
        !new RegExp("grant execute on function public\\." + esc + " to [^;]*\\b(anon|authenticated|public)\\b").test(MIG));
    }
    check("(6) both tables carry the redaction trigger",
      /create trigger chat_interactions_redact[\s\S]{0,120}on public\.chat_interactions/.test(MIG)
      && /create trigger sierra_feedback_redact[\s\S]{0,120}on public\.sierra_feedback/.test(MIG));
    check("(6) retention is 90 days and deletes chat_interactions only",
      /interval '90 days'/.test(RET) && !/delete from public\.sierra_feedback/.test(RET));
  });

  await block("(7) widgets and probe", async () => {
    for (const [name, src] of Object.entries(WIDGETS)) {
      check("(7) " + name + " shows the server's words for a daily 429",
        /\/\^daily_\/\.test\(eb\.code \|\| ''\) && eb\.error\) says = eb\.error/.test(src));
    }
    check("(7) the health probe reads a daily cap as up, capped",
      /daily_\(global\|ip\)[\s\S]{0,200}emit up "Sierra is up and capped/.test(PROBE));
    check("(7) the probe still treats any other error body as down",
      /emit down "cpl-chat returned an error body/.test(PROBE));
  });

  finish();
})();

function finish() {
  const failed = results.filter((r) => !r[1]);
  results.forEach(([name, ok, why]) =>
    console.log((ok ? "  ok  " : "  FAIL ") + name + (ok || !why ? "" : "\n        " + why)));
  console.log("\nsierra_origin_and_quota.test.js: " + (results.length - failed.length) + "/" + results.length + " checks passed");
  if (failed.length || !results.length) process.exit(1);
}
