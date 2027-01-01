import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY")!;

/* EXACT-MATCH ORIGIN ALLOWLIST (#4439). An origin is allowed only when it parses as scheme://host[:port] and equals an
 * entry below character for character (isAllowedOrigin). Sam, 2026-12-09 5:31 AM PT: the localhost entries are dropped
 * from production. There is no prefix test and no "null" entry; no named surface sends "null" (the iframe guide uses
 * allow-same-origin, the health probe sends the github.io origin). CORS constrains browsers only: a script that sends
 * no Origin header is not stopped by it, so the durable daily quota below is the spend control. */
const ALLOWED_ORIGINS = new Set([
  "https://map.rccd.edu",
  "https://cpl-initiative.github.io",
]);

const MATCH_THRESHOLD = 0.5;
const MATCH_COUNT = 5;
/* 8,192 by Sam's ruling on the 2026-09-11 decision sheet ("Two Calls on Sierra",
 * item 2): "Let's make it high for now so folks playing around with it always get
 * a complete answer." A ceiling, not a spend: an answer costs what it uses, and
 * the log's `stop_reason` names any turn that reaches it. It was 2,048 from launch
 * until then; Sonnet 5's tokenizer counts ~27% more tokens for the same text, so
 * 2,048 had come to hold about 6,000 characters, and one answer in nine on v64 sat
 * within a fifth of it. With thinking OFF (item 1, same sheet) nothing but the
 * answer itself reaches this ceiling. */
const MAX_TOKENS = 8192;

/* ── WHICH MODEL ANSWERS (2026-09-10) ─────────────────────────────────────────
 *
 * ⭐ SONNET 5, and the temporary Haiku window is CLOSED. Sam, 2026-08-25, hours
 * after Sierra went down on an exhausted Anthropic credit balance for the THIRD
 * time: "set Sierra to run on Haiku 4.5 rather than Opus or Sonnet… a temporary
 * fix until we can get our corporate billing released." It was Sonnet 4.6, never
 * Opus. He set the revert condition himself on 2026-08-30 — "revert immediately
 * if it disappoints, else when corporate billing lands" — and the corporate
 * account landed 2026-09-10. This is that revert.
 *
 * ⚠ IT DID NOT COME BACK CHEAPER. This block claimed it did, reasoning that the
 * cached stable prefix would cover the 2x step from Haiku 4.5's $1/$5 to Sonnet 5's
 * $2/$10. MEASURED 2026-09-11 from function_logs, split at the deploy, cache working:
 *
 *                 requests   input tokens   cached   blended $/MTok in
 *     Haiku 4.5        48        760,274      0.0%        $1.00
 *     Sonnet 5         23        554,161     18.6%        $1.72
 *
 * Sonnet 5 costs 1.72x Haiku 4.5 per input token — 2.00x with no cache, so the
 * cache recovers 28% of the step and does not close it. THE PREFIX IS NOT THE BILL:
 * 4,476 cached tokens against a 24,093-token average request is 19%, and the other
 * 81% is retrieval, different every request by design and never cached. Reasoning
 * about the prefix as though it were the input is the error — it is a fifth of it.
 *
 * ⭐ THE ABSOLUTE NUMBERS ARE SMALL, AND THAT IS THE POINT. Those 23 requests cost
 * $1.21 all in. At this volume the bill is a rounding error either way, so choose on
 * ANSWER QUALITY and let price break a tie. Against the Sonnet 4.6 this endpoint ran
 * before 2026-08-25, Sonnet 5 IS a cut: $2/$10 against $3/$15.
 *
 * ⚠ NOTHING HERE KNOWS WHICH ACCOUNT PAYS. Line 6 reads a Supabase secret NAMED
 * `ANTHROPIC_API_KEY`; which Console key that VALUE is, no code and no log on this
 * side can see. A Console figure therefore corroborates these numbers only once
 * someone has confirmed the key filter matches the value in that secret — the two
 * `ANTHROPIC_API_KEY` names are different namespaces and matching them is not
 * evidence. I compared against the wrong key once already (2026-09-11, caught by
 * Sam); the table above does not depend on it, because function_logs are Sierra's
 * own requests whatever key authenticates them. To check where the spend lands,
 * filter the Console by key and look for traffic in this endpoint's window.
 *
 * ⭐ THE 81% IS RETRIEVAL, AND WHETHER IT HAS A LEVER IS UNMEASURED. I first wrote
 * here that it was conversation history re-paid every turn, and that a breakpoint on
 * the last history message would fix it. WRONG, and the code three thousand lines
 * down says so: history is capped at the last 6 turns and 2,000 chars each (~3,000
 * tokens at the absolute ceiling), and THE PRODUCTION WIDGET OMITS `history`
 * ENTIRELY — single-turn, so in production it is zero. History cannot be 81% of
 * anything here.
 *
 * So `uncached_input` running 3,536 to 48,271 is the RETRIEVAL block sizing itself to
 * the question, not a conversation accumulating. Whether any of it repeats enough to
 * cache is an open question and not one to guess at a third time: break the input down
 * IN THE LOG LINE (prefix / retrieval / history / question) and read it off. Until
 * then the honest statement is that 81% of the spend is retrieval and nobody has
 * looked at its composition.
 *
 * ⭐ CHANGING MODEL NEEDS NO DEPLOY. Set the `CPL_CHAT_MODEL` secret on the
 * Supabase project and it wins over the default below; unset it to come back
 * here. The default is now Sonnet 5 so an unset secret is the INTENDED state
 * rather than an accident — that is the whole point of the default, and it is
 * why the default moved rather than the secret being set and forgotten. To go
 * back to Haiku in a hurry, set the secret; no code change, no deploy.
 *
 * ⭐ THE ROUTE TIME LIMIT NEEDS NO DEPLOY EITHER (2026-09-18). Every retrieval
 * read runs under a client-side limit, 5,000 ms by default; the
 * `CPL_ROUTE_TIMEOUT_MS` secret overrides it and `0` disables it. The block
 * above ROUTE_TIMEOUT_MS says what it covers and how a cut reads in the logs.
 *
 * ⚠ THE PRICE CUT IS REAL BUT IT IS NOT THE WHOLE BILL. Haiku 4.5 is $1/$5 per
 * MTok against Sonnet 4.6's $3/$15 — 3× both directions. This endpoint is
 * INPUT-dominated (MAX_TOKENS caps every answer at 8,192), so the saving lands
 * where the spend is.
 *
 * ⛔ PROMPT CACHING IS OFF ON THIS MODEL, AND THAT WAS NOT NOTICED FOR WEEKS.
 * The line above used to read "Haiku's minimum cacheable prefix is 2,048 tokens
 * — DOUBLE Sonnet's 1,024 … so it clears the higher bar with room." Both halves
 * were wrong for the model actually configured. THE FLOOR IS PER-MODEL, NOT PER
 * FAMILY: Haiku 4.5 is 4,096 (2,048 is Haiku 3.5), Sonnet 5 and Sonnet 4.6 are
 * 1,024, Opus 5 is 512 — and within one family Opus ranges 512 to 4,096 across
 * versions, so no family-keyed number can be right.
 *
 * The `stable` block is 4,476 tokens — MEASURED, see below — clearing Sonnet 5's
 * 1,024 floor with room. A cache read costs ~0.1x base input, so on this
 * INPUT-DOMINATED endpoint the repeated prefix is CHEAPER on Sonnet 5 than the
 * uncached prefix was on Haiku 4.5. ⚠ TRUE OF THE PREFIX AND ONLY THE PREFIX — it
 * is 19% of an average request, so this does NOT make the endpoint cheaper; see the
 * measured table at the top. That was the projection on 2026-09-10; the log lines
 * below are the measurement, and they cost more than they saved.
 *
 * ⚠ THE MEASUREMENT BROKE THE ESTIMATE'S ARITHMETIC (2026-09-11). This block read
 * "~3,234 tokens (12,938 chars / 4), BELOW Haiku 4.5's 4,096 floor, so the
 * breakpoint caches nothing." The live figure is 4,476 — chars/4 ran 28% LOW — and
 * 4,476 is ABOVE 4,096, so "the prefix is under the floor" does NOT survive as the
 * explanation. What the `function_logs` DO establish: 12 consecutive `⚠ NEITHER`
 * on Haiku 4.5, the last 13 seconds before the v63 deploy finished, then
 * write=4476 six seconds after it and read=4476 on every request through the
 * 5-minute TTL — and that deploy changed no cache code, only MODEL. The prediction
 * held; the mechanism is unconfirmed. NEVER reason from chars/4 near a floor: the
 * decisive evidence is the log line at the `message_start` handler, which is
 * exactly why it is there. tests/sierra_model_choice.test.js keys the floor to the
 * exact model id and FAILS CLOSED on an id it does not know.
 *
 * ⚠ CONTEXT IS 1M, AND NOTHING HERE NEEDS IT. The largest caller is
 * the GR area sweep at a 40,000-CHARACTER cap (~10K tokens) on top of a system
 * prompt in the single-digit thousands. This line named 200K
 * through the Haiku 4.5 window — 200K was that model's ceiling, and it stopped
 * being true the moment the model changed. ⚠ A MODEL SWITCH CARRIES STALE FACTS
 * WITH IT: the context window, the cache floor and the per-token price are all
 * properties of the MODEL, and every one of them was written down here as though
 * it were a property of this endpoint. Re-read this block whenever MODEL moves.
 *
 * ⛔ THINKING IS ON BY DEFAULT ON SONNET 5, AND IT IS BILLED AGAINST max_tokens
 * (2026-09-11). The one property of a model switch no price table shows: on
 * Sonnet 5 (and Opus 5) a request with NO `thinking` field runs ADAPTIVE
 * thinking; on Haiku 4.5 and Sonnet 4.6 the same request runs none. Thinking
 * tokens are output tokens under the same `max_tokens` cap, so for two hours
 * after the 2026-09-10 deploy a quarter of answers came back blank — the model
 * reasoned through the whole 2,048-token budget and never reached the text —
 * while HTTP 200, the cache line and the error log all read healthy. The
 * request body sends `thinking: { type: "disabled" }` explicitly now; see the
 * note beside it. ⭐ SAM RULED IT STAYS OFF (decision sheet "Two Calls on
 * Sierra", item 1, 2026-09-11): "Let's keep it off but test for better options
 * if they exist. Currently, it's giving fantastic answers!" Turning it ON is a
 * product decision (latency before the first word, output spend, answer style),
 * never a default to inherit: if it is ever tried, use `{ type: "adaptive" }`
 * with `output_config.effort` on the PREVIEW slug first (cpl-chat-preview-ab.yml),
 * and MAX_TOKENS must hold the thinking as well as the answer.
 * ⚠ IF MODEL EVER MOVES TO FABLE OR MYTHOS, `disabled` IS REJECTED WITH A 400
 * (thinking is always on there): the field must go and MAX_TOKENS must grow, or
 * every request fails. tests/sierra_model_choice.test.js keys the thinking
 * default to the exact model id, like the cache floor, and fails closed.
 * ⚠ AND THE TOKENIZER CHANGED. Sonnet 5 counts ~30% more tokens for the same
 * text than Sonnet 4.6 / Haiku 4.5, which is most of why the cached prefix
 * measured 4,476 tokens against the 3,234 that chars/4 predicted (the same
 * breakpoint read 3,027 on Sonnet 4.6 on 2026-08-23), and why 2,048 output
 * tokens had come to hold roughly 6,000 characters of answer rather than 8,000
 * — the reason MAX_TOKENS moved to 8,192 (see its own note).
 *
 * ⚠ WHAT TO WATCH. The most demanding thing on this endpoint is not a student
 * question — it is the GR area sweep, which asks for a legal instrument
 * determination across sixteen rows returned as strict JSON and nothing else.
 * If quality slips anywhere first, it will slip there. */
const MODEL = Deno.env.get("CPL_CHAT_MODEL") || "claude-sonnet-5";

// ── EVERY RETRIEVAL READ HAS ITS OWN TIME LIMIT (2026-09-18, S275) ─────────────
// The retrieval routes run together in one Promise.all and the answer waits for
// the slowest. Until now the only limit was the database's: the authenticator
// role's 8 s statement_timeout, which every PostgREST call inherits. So one slow
// route — search_college_programs under two concurrent smoke suites, five times
// in the 24 hours to 2026-09-18 — held the whole answer for eight seconds
// before failing safe. The one-pass rewrite of that route (S273) is the fix;
// this is the backstop: a client-side limit on every READ the function makes
// through supabase-js, applied in ONE place (the client's fetch) rather than
// at each of the fourteen call sites, so a route added later is covered on the
// day it lands.
//
// What it covers: every GET, and every POST to /rest/v1/rpc/ (a PostgREST
// function call). What it leaves alone: table writes (the interaction log, a
// feedback row) — a write that is cut leaves nothing behind, and a slow write
// holds no answer, so it keeps the database's own limit. The vector search
// runs through the same client and is covered too; it already turned a
// database timeout into a 500, and it still does, sooner.
//
// A cut request surfaces as an error the route already handles (supabase-js
// returns `{ error: { message: "AbortError: …" } }` rather than throwing), so
// every route fails safe exactly as it does on a statement timeout, and the
// function logs carry one line per cut: `route time limit: 5000 ms cut POST
// /rest/v1/rpc/search_college_programs after 5003 ms`. Read them after every
// A/B and deploy; a cut is a route to fix, never a setting to raise blindly.
//
// ⭐ THE VALUE NEEDS NO DEPLOY: the `CPL_ROUTE_TIMEOUT_MS` secret overrides the
// committed default (5,000 ms — twice the slowest route measured after the
// one-pass rewrite, 2.6 s, and well under the database's 8 s); `0` disables the
// limit. Pure helpers below are lifted by tests/sierra_route_time_limit.test.js.
const ROUTE_TIMEOUT_MS = routeTimeoutMs(Deno.env.get("CPL_ROUTE_TIMEOUT_MS"));

// Route time limit — pure helpers (lifted by the test; no Deno reference here)
function routeTimeoutMs(raw: string | undefined | null): number {
  if (raw === undefined || raw === null || String(raw).trim() === "") return 5000;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 5000;
  return Math.floor(n);   // 0 disables the limit
}
function routeLimitApplies(url: string, method: string): boolean {
  const m = String(method || "GET").toUpperCase();
  if (m === "GET" || m === "HEAD") return true;
  return m === "POST" && /\/rest\/v1\/rpc\//.test(String(url || ""));
}
function routePath(url: string): string {
  try { return new URL(url).pathname; } catch { return String(url); }
}
// The fetch supabase-js is handed. `limitMs` and `doFetch` are parameters so the
// test can prove the cut with a fake fetch that never answers.
function fetchWithRouteLimit(input: any, init: any, limitMs: number, doFetch: any): Promise<any> {
  const url = typeof input === "string" ? input : (input && input.href) ? input.href : (input && input.url) || "";
  const method = (init && init.method) || (input && input.method) || "GET";
  if (!(limitMs > 0) || !routeLimitApplies(url, method)) return doFetch(input, init);
  const timeout = AbortSignal.timeout(limitMs);
  const signal = init && init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  const started = Date.now();
  return doFetch(input, { ...(init || {}), signal }).catch((e: any) => {
    if (timeout.aborted) {
      console.error(`route time limit: ${limitMs} ms cut ${String(method).toUpperCase()} ${routePath(url)} after ${Date.now() - started} ms`);
      // An AbortError, for supabase-js never tries one again. A TimeoutError from a signal that is not the request's own it does,
      // up to three times, 1, 2 and 4 s apart (postgrest-js fetchWithRetry), so one table read held a question 27 s (2026-12-29).
      throw new DOMException(`the read was cut after ${limitMs} ms`, "AbortError");
    }
    throw e;
  });
}
// End of the route time limit helpers

// ── TIMING LOG (2026-10-03, S319) ─────────────────────────────────────────────
// Sam, 2026-10-03: "add the timing log after the deploy and let's see how best
// to use Jev as we continue to expand Sierra's knowledgebase and capability."
// chat_interactions held the question, the answer and the output tokens, and no
// time at all, so "where does a visitor's wait go?" had no measured answer. Each
// turn now files `timings`: the phases from request to last word, every database
// read with its own duration, and the size of the prompt the model read. It is
// telemetry: nothing reads it to shape an answer.
//
// The phases, each in ms, measured from the request's arrival:
//   embed_ms       the question embedding and the geography read (run together)
//   retrieval_ms   the parallel retrieval routes, as long as the slowest of them
//   prep_ms        the follow-on reads (program course lists, prospective credit)
//                  and building the prompt
//   model_wait_ms  request sent to the model until its first word
//   writing_ms     first word to last
// `reads` lists every PostgREST call in completion order; the retrieval routes
// run concurrently, so their durations overlap and never sum to a phase.
// Pure helpers below are lifted by tests/sierra_timing_log.test.js.
const TIMING_READS_KEPT = 40;
function newTimings(startMs: number): any {
  return { start: startMs, marks: {}, reads: [] };
}
// The FIRST mark of a name wins, so the first word is marked once however many
// text frames follow it.
function markTiming(t: any, name: string, atMs: number): void {
  if (!t || !t.marks || Object.prototype.hasOwnProperty.call(t.marks, name)) return;
  t.marks[name] = Math.max(0, Math.round(atMs - t.start));
}
function readLabel(url: string): string {
  const p = routePath(url);
  const m = p.match(/\/rest\/v1\/(.+)$/);
  return m ? m[1] : p;
}
function recordRead(t: any, url: string, ms: number, ok: boolean): void {
  if (!t || !Array.isArray(t.reads) || t.reads.length >= TIMING_READS_KEPT) return;
  t.reads.push({ p: readLabel(url), ms: Math.max(0, Math.round(ms)), ok: !!ok });
}
// A DATABASE THAT DOES NOT ANSWER ENDS THE QUESTION SOON (2026-12-29). It stopped for an hour that day, and each question
// waited out every read in turn while the page said that she was thinking (Sam: "sierra seems to be stuck processing").
// Once four reads got no answer and none has got one, no further read is sent (a refusal such as 404 is an answer). And the reads before the model stop at 25 s:
// of 80 timed answers nine in ten were done by 15, and her page waits 45 for the first word. A table write is never refused.
const SILENT_AFTER = 4, READS_BUDGET_MS = 25000;
function databaseSilent(t: any): boolean {
  return !!t && !t.heard && t.unheard > 0;
}
// The daily count is an RPC that writes: it counts the question before its answer is paid for (see takeDailyQuota). It is always sent,
// however long the reads took and whatever they got back, and it keeps its own time limit.
const DAILY_COUNT_CALL = /\/rpc\/chat_quota_take(?:[?#]|$)/;
function readRefused(t: any, url: string, method: string, nowMs: number): string {
  if (!t || !routeLimitApplies(url, method) || DAILY_COUNT_CALL.test(String(url || ""))) return "";
  if (databaseSilent(t) && t.unheard >= SILENT_AFTER) return `${t.unheard} reads got no answer and none got one`;
  if (!Object.prototype.hasOwnProperty.call(t.marks || {}, "model_sent") && nowMs - t.start > READS_BUDGET_MS) return `the reads passed ${READS_BUDGET_MS} ms`;
  return "";
}
// Wraps the route-limited fetch, so every read keeps its time limit and gains a
// duration. A read that throws (a cut, a network failure) is recorded as not ok
// and the error is rethrown unchanged.
function timedFetch(input: any, init: any, t: any, doFetch: any, now: any): Promise<any> {
  const url = typeof input === "string" ? input : (input && input.href) ? input.href : (input && input.url) || "";
  const started = now();
  const why = readRefused(t, url, (init && init.method) || (input && input.method) || "GET", started);
  if (why) {
    recordRead(t, url, 0, false);
    return Promise.reject(new DOMException(`not sent: ${why}`, "AbortError"));
  }
  return doFetch(input, init).then(
    (res: any) => {
      recordRead(t, url, now() - started, !!(res && res.ok));
      if (t && res && (res.ok || res.status < 500)) t.heard = true; else if (t) t.unheard = (t.unheard || 0) + 1;
      return res;
    },
    (e: any) => { recordRead(t, url, now() - started, false); if (t) t.unheard = (t.unheard || 0) + 1; throw e; },
  );
}
function timingsRow(t: any, endMs: number, extra: any): any {
  const m = (t && t.marks) || {};
  const at = (k: string) => (typeof m[k] === "number" ? m[k] : null);
  const span = (a: number | null, b: number | null) => (a === null || b === null ? null : Math.max(0, b - a));
  const start = t && typeof t.start === "number" ? t.start : endMs;
  const total = Math.max(0, Math.round(endMs - start));
  const embedded = at("embedded"), retrieved = at("retrieved"), sent = at("model_sent"), first = at("first_text");
  const reads = (t && Array.isArray(t.reads)) ? t.reads : [];
  return {
    v: 1,
    total_ms: total,
    first_text_ms: first,
    embed_ms: embedded,
    retrieval_ms: span(embedded, retrieved),
    prep_ms: span(retrieved, sent),
    model_wait_ms: span(sent, first),
    writing_ms: span(first, first === null ? null : total),
    reads,
    slowest_read: reads.reduce((a: any, r: any) => (!a || r.ms > a.ms ? r : a), null),
    ...(extra || {}),
  };
}
// End of the timing log helpers
const routeLimitedFetch = (input: any, init?: any) => fetchWithRouteLimit(input, init, ROUTE_TIMEOUT_MS, fetch);
const RATE_LIMIT_PER_MIN = 20;

const rateLimits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimits.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= RATE_LIMIT_PER_MIN) return false;
  entry.count++;
  return true;
}

/* ── DURABLE DAILY QUOTA (Postgres: chat_quota_take, kb/migrations/2026-12-09_sierra_chat_quota_and_privacy.sql) ──
 * The per-minute limiter above lives in one isolate and resets on a cold start. This one is counted in the database:
 * a per-IP daily limit and a statewide daily limit, both in turns, per UTC day. A turn costs about $0.05 (measured:
 * 23 requests, $1.21, 2026-09-11), so the statewide limit is a dollar cap within a factor of two. Sam ruled the
 * defaults on 2026-12-09 (5:31 AM PT): 600 turns a day statewide, 150 per IP hash. The CPL_CHAT_DAILY_IP_LIMIT and
 * CPL_CHAT_DAILY_GLOBAL_LIMIT secrets change them without a deploy. Public visitors only: a reviewer or team-phrase
 * holder is identified server-side (viewer.kind) and is not counted. The IP reaches the database only as a salted,
 * per-day SHA-256 digest. Fails OPEN on a database error (logged): the same outage would stop the answer anyway, and
 * the per-minute limiter still stands. */
const DAILY_IP_LIMIT = Number(Deno.env.get("CPL_CHAT_DAILY_IP_LIMIT")) || 150;
const DAILY_GLOBAL_LIMIT = Number(Deno.env.get("CPL_CHAT_DAILY_GLOBAL_LIMIT")) || 600;

async function ipDigest(ip: string, day: string): Promise<string> {
  const salt = Deno.env.get("CPL_CHAT_QUOTA_SALT") || "";
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + "|" + day + "|" + ip));
  return Array.from(new Uint8Array(buf)).slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function secondsUntilUtcMidnight(nowMs: number): number {
  const d = new Date(nowMs);
  const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
  return Math.max(60, Math.ceil((next - nowMs) / 1000));
}

async function takeDailyQuota(sb: any, ip: string): Promise<"ok" | "ip" | "global"> {
  try {
    const day = new Date().toISOString().slice(0, 10);
    const { data, error } = await sb.rpc("chat_quota_take", {
      p_day: day, p_ip_hash: await ipDigest(ip, day),
      p_ip_limit: DAILY_IP_LIMIT, p_global_limit: DAILY_GLOBAL_LIMIT,
    });
    if (error) { console.error("cpl-chat: chat_quota_take failed, failing open:", error.message); return "ok"; }
    return data === "ip" || data === "global" ? data : "ok";
  } catch (e) {
    console.error("cpl-chat: chat_quota_take threw, failing open:", e);
    return "ok";
  }
}

const QUOTA_MESSAGE: Record<string, string> = {
  ip: "You have asked Sierra a lot of questions today. Please come back tomorrow, or write to map@rccd.edu and the CPL team will help.",
  global: "Sierra has reached her limit of questions for today. Please come back tomorrow, or write to map@rccd.edu and the CPL team will help.",
};

function isAllowedOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    // A real Origin header is exactly scheme://host[:port]; re-serializing must give the same string back.
    return (u.protocol === "https:" || u.protocol === "http:")
      && origin === u.protocol + "//" + u.host
      && ALLOWED_ORIGINS.has(origin);
  } catch {
    return false;   // "null", "", anything that does not parse
  }
}

function corsHeaders(origin: string): Record<string, string> {
  const allowed = isAllowedOrigin(origin);
  return {
    ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    // x-team-pass (v66): the shared team phrase a COBI reader may hold, so the
    // function can ask team_pass_ok() who is asking. A preflight that does not
    // list it drops the header silently and every phrase holder reads as public.
    "Access-Control-Allow-Headers": "Content-Type, Authorization, x-client-info, apikey, x-team-pass",
  };
}

// ⚠ DECLARED HERE, ABOVE the college-detection block, ON PURPOSE. Node tests
// lift that block out of this Deno file with tests/lib/lift_ts.js, whose
// stripper removes type ANNOTATIONS but not a `type X = {...}` DECLARATION —
// so a type alias inside the lifted range is a SyntaxError that takes the whole
// lift down (measured: sierra_candidate_census.test.js fell to 9/13, four
// checks lost to a thrown driver rather than to any failure). lift_ts.js says
// the fix is to move the block boundary, never to widen the regex. So keep new
// type aliases ABOVE the college-detection block, as this one is.
//
// ⚠ AND DO NOT QUOTE THE LIFT MARKERS IN A COMMENT. The first draft of this
// note quoted both marker strings verbatim; liftBlock() resolves them with
// indexOf(), so the start marker matched INSIDE this comment and the lift began
// mid-sentence — "Missing initializer in const declaration", which names nothing
// that is actually wrong. A marker is load-bearing text, not prose.
type DistrictHit = {
  district: string;
  code: string | null;
  members: string[];
  missing: string[];
};

// ── College name detection ─────────────────────────────────────
const COLLEGE_ALIASES: Record<string, string> = {
  "ccsf": "City College of San Francisco",
  "mt sac": "Mt. San Antonio College",
  "mt. sac": "Mt. San Antonio College",
  "rcc": "Riverside City College",
  "lacc": "Los Angeles City College",
  "elac": "East Los Angeles College",
  "lattc": "Los Angeles Trade-Technical College",
  "lavc": "Los Angeles Valley College",
  "lahc": "Los Angeles Harbor College",
  "lamc": "Los Angeles Mission College",
  "lapc": "Los Angeles Pierce College",
  "lasw": "Los Angeles Southwest College",
  "wlac": "West Los Angeles College",
  "west la": "West Los Angeles College",
  "west los angeles": "West Los Angeles College",
  "sbvc": "San Bernardino Valley College",
  "crafton": "Crafton Hills College",
  "mvc": "Moreno Valley College",
  "moreno valley": "Moreno Valley College",
  "norco": "Norco College",
  "sdcc": "San Diego City College",
  "sdmc": "San Diego Mesa College",
  "sdmr": "San Diego Miramar College",
  "miramar": "San Diego Miramar College",
  // The two continuing-education colleges go by their initials, and no word of
  // an initialism appears in the college's name, so the name match below finds
  // nothing ("Does NOCE teach…", Sam, 2026-10-07). SDCE is SDCCE's name before
  // 2024. The profile with the catalog data is the "College of" spelling.
  "sdcce": "San Diego College of Continuing Education",
  "sdce": "San Diego College of Continuing Education",
  "palomar": "Palomar College",
  "miracosta": "MiraCosta College",
  "grossmont": "Grossmont College",
  "cuyamaca": "Cuyamaca College",
  "swc": "Southwestern College",
  "imperial valley": "Imperial Valley College",
  "chaffey": "Chaffey College",
  "citrus": "Citrus College",
  "pasadena city": "Pasadena City College",
  "pcc": "Pasadena City College",
  "glendale": "Glendale Community College",
  "long beach": "Long Beach City College",
  "lbcc": "Long Beach City College",
  "el camino": "El Camino College",
  "compton": "Compton College",
  "cerritos": "Cerritos College",
  "rio hondo": "Rio Hondo College",
  "mt san jacinto": "Mt. San Jacinto College",
  "msjc": "Mt. San Jacinto College",
  "coc": "College of the Canyons",
  "college of the canyons": "College of the Canyons",
  "avc": "Antelope Valley College",
  "antelope valley": "Antelope Valley College",
  "victor valley": "Victor Valley College",
  "barstow": "Barstow Community College",
  "cerro coso": "Cerro Coso Community College",
  "bakersfield": "Bakersfield College",
  "porterville": "Porterville College",
  "taft": "Taft College",
  "fresno city": "Fresno City College",
  "reedley": "Reedley College",
  "clovis": "Clovis Community College",
  "modesto": "Modesto Junior College",
  "mjc": "Modesto Junior College",
  "merced": "Merced College",
  "cabrillo": "Cabrillo College",
  "hartnell": "Hartnell College",
  "monterey peninsula": "Monterey Peninsula College",
  "mpc": "Monterey Peninsula College",
  "gavilan": "Gavilan College",
  "de anza": "De Anza College",
  "foothill": "Foothill College",
  "west valley": "West Valley College",
  "mission": "Mission College",
  "san jose city": "San Jose City College",
  "evergreen valley": "Evergreen Valley College",
  "ohlone": "Ohlone College",
  "chabot": "Chabot College",
  "las positas": "Las Positas College",
  "diablo valley": "Diablo Valley College",
  "dvc": "Diablo Valley College",
  "contra costa": "Contra Costa College",
  "los medanos": "Los Medanos College",
  "solano": "Solano Community College",
  "napa valley": "Napa Valley College",
  "santa rosa": "Santa Rosa Junior College",
  "srjc": "Santa Rosa Junior College",
  "college of marin": "College of Marin",
  "skyline": "Skyline College",
  "canada": "Cañada College",
  "cañada": "Cañada College",
  "san mateo": "College of San Mateo",
  "city college sf": "City College of San Francisco",
  "sacramento city": "Sacramento City College",
  "cosumnes river": "Cosumnes River College",
  "american river": "American River College",
  "arc": "American River College",
  "sierra college": "Sierra College",
  "butte": "Butte College",
  "shasta": "Shasta College",
  "college of the redwoods": "College of the Redwoods",
  "allan hancock": "Allan Hancock College",
  "santa barbara": "Santa Barbara City College",
  "sbcc": "Santa Barbara City College",
  "ventura": "Ventura College",
  "oxnard": "Oxnard College",
  "moorpark": "Moorpark College",
  "cuesta": "Cuesta College",
  "san luis obispo": "Cuesta College",
  "coastline": "Coastline Community College",
  "golden west": "Golden West College",
  "orange coast": "Orange Coast College",
  "occ": "Orange Coast College",
  "irvine valley": "Irvine Valley College",
  "ivc": "Irvine Valley College",
  "saddleback": "Saddleback College",
  "santiago canyon": "Santiago Canyon College",
  "santa ana": "Santa Ana College",
  "fullerton": "Fullerton College",
  "cypress": "Cypress College",
  "noce": "North Orange Continuing Education",
  "riverside city": "Riverside City College",
  "riverside": "Riverside City College",
  "palo verde": "Palo Verde College",
  "madera": "Madera College",
  "columbia": "Columbia College",
  "college of the desert": "College of the Desert",
  "cod": "College of the Desert",
  "lassen": "Lassen College",
  "pierce": "Los Angeles Pierce College",
  "santa monica": "Santa Monica College",
  "smc": "Santa Monica College",
};

/* How many name-match candidates may travel together.
 *
 * 12, because the largest real multi-college district in California is LACCD's
 * NINE and this must not truncate it. Used in BOTH places a candidate list is
 * bounded — the per-word query and the tie list — so the two can no longer
 * disagree. They did: the query was raised 3 -> 12 and the tie list kept 3,
 * which is the whole of the 2026-08-21 "Three LACCD colleges" defect.
 *
 * ⚠ Raising this is NOT what makes the answer honest — the `_match` stamp is.
 * A bigger cap on an undisclosed list just moves the false claim from three to
 * nine. See the tie block below. */
const CANDIDATE_MAX = 12;

/* ── District membership — authoritative, not inferred from names ──────────
 *
 * ⭐ THE COMMENT BELOW USED TO SAY Sierra "has no district dimension at ALL
 * (verified 2026-08-21: zero columns named district in the whole public
 * schema)". That was true when it was written and FALSE THE SAME DAY: PR #1278
 * landed `district`, `mis_district_code`, `mis_college_code` and `district_type`
 * on `map_colleges` a few hours later — 118 of 128 rows, 73 districts. The
 * capability arrived and the consumer never changed, which is the same shape as
 * every other defect this file has carried.
 *
 * WHY IT MATTERS MORE THAN THE CAVEAT IT RETIRES. Name-matching finds LACCD's
 * nine only because all nine are called "Los Angeles". Measured across the
 * roster, four multi-college districts have **zero** colleges named after them:
 *
 *     Los Rios      → American River · Cosumnes River · Folsom Lake · Sacramento City
 *     Peralta       → Berkeley City · College of Alameda · Laney · Merritt
 *     State Center  → Clovis · Fresno City · Madera · Reedley
 *     Kern          → Bakersfield · Cerro Coso · Porterville
 *
 * For those, a name match returns NOTHING and the honest caveat was the only
 * possible answer. This makes them answerable.
 *
 * ⚠ THE ROSTER IS ONLY SAFE TO CALL COMPLETE BECAUSE THE JOIN WAS MEASURED:
 * all 116 district colleges in `map_colleges` have an exact-name row in
 * `chatbox_college_profiles` (0 missing, 2026-08-21). A PARTIAL roster
 * presented as complete would be worse than the caveat — it is the census
 * defect again with better provenance. `rosterComplete` carries that fact to
 * the context builder rather than assuming it. */

// "Los Angeles Community College District" → ["los angeles", "laccd"].
// Deriving the acronym beats maintaining a list of 73 of them by hand.
function districtKeys(name: string): string[] {
  const words = name.split(/\s+/).filter(Boolean);
  const acronym = words.map((w) => w[0]).join("").toLowerCase();
  const stem = name.toLowerCase()
    .replace(/\s*community college district\s*$/, "")
    .replace(/\s*county\s*$/, "")
    .replace(/\s*district\s*$/, "")
    .trim();
  // ⚠ ALWAYS two slots, in this order, empty string for "not usable". The first
  // draft filtered short keys out of the array, so a district with a 2-letter
  // stem would have shifted the acronym into the stem slot at the call site —
  // silently applying the stem's stricter gate to an acronym. Callers test each
  // slot for truthiness instead.
  return [stem.length >= 3 ? stem : "", acronym.length >= 3 ? acronym : ""];
}

async function resolveDistrict(query: string, sb: any): Promise<DistrictHit | null> {
  const q = " " + query.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() + " ";

  /* ⚠ CHEAP GATE BEFORE THE ROUND TRIP. This function is reached from the
   * college-detection path, which runs on ORDINARY one-college questions too,
   * and Sierra's whole-turn budget is 1.7-5.0s. Reading all of map_colleges to
   * discover that the question was never about a district would tax every
   * college question to serve a rare one.
   *
   * The gate is deliberately loose — it only has to be cheaper than the read and
   * never miss a real district question; `resolveDistrict` still does the real
   * matching below. The acronym shape is the non-obvious half: nearly every
   * California district acronym ends in CCD (LACCD, RCCD, SDCCD, PCCD, KCCD,
   * LRCCD), so that suffix catches the bare-acronym question that carries no
   * other district word. */
  if (!/\bdistricts?\b/.test(q) &&
      !/\b(colleges|campuses)\b/.test(q) &&
      !/\b[a-z]{1,6}ccd\b/.test(q)) return null;

  try {
    const { data, error } = await sb
      .from("map_colleges")
      .select("college_name,district,mis_district_code,entity_kind")
      .not("district", "is", null);
    if (error || !data || !data.length) return null;

    const byDistrict = new Map<string, { code: string | null; names: string[] }>();
    for (const r of data) {
      // Test orgs are MAP's own sandbox rows and must never reach an answer.
      if ((r.entity_kind || "college") !== "college") continue;
      const d = String(r.district || "").trim();
      if (!d) continue;
      // No `!` non-null assertions anywhere in this block: tests/lib/lift_ts.js
      // strips type annotations, not TS operators, and a stray `!` is a
      // SyntaxError that kills the whole lift.
      let bucket = byDistrict.get(d);
      if (!bucket) { bucket = { code: r.mis_district_code || null, names: [] }; byDistrict.set(d, bucket); }
      bucket.names.push(String(r.college_name));
    }

    /* ⚠ INTENT IS REQUIRED, or this route eats ordinary college questions.
     * The stem of "Los Angeles Community College District" is "los angeles",
     * which is also a substring of a question about Los Angeles City College —
     * so a bare stem match would answer a one-college question with a
     * nine-college roster. An acronym is unambiguous on its own; a stem needs
     * the word "district" or a plural cue standing with it. */
    const hasDistrictWord = /\bdistricts?\b/.test(q);
    const hasPlural = /\b(colleges|campuses|member colleges|its colleges)\b/.test(q);
    // Longest key wins, so "West Valley-Mission" cannot be beaten by "Mission".
    // Untyped on purpose: lift_ts.js strips PRIMITIVE annotations, so an
    // object-literal annotation is left half-eaten (`{ name; keyLen }`) and the
    // lift dies on it. Shape is { name, keyLen }.
    let best = null;
    for (const [name] of byDistrict) {
      const [stem, acronym] = districtKeys(name);
      const hits: string[] = [];
      if (acronym && q.includes(" " + acronym + " ")) hits.push(acronym);
      if (stem && q.includes(" " + stem + " ") && (hasDistrictWord || hasPlural)) hits.push(stem);
      for (const k of hits) {
        if (!best || k.length > best.keyLen) best = { name, keyLen: k.length };
      }
    }
    if (!best) return null;

    const entry = byDistrict.get(best.name);
    if (!entry) return null;
    // A single-college district is not a district question — let the normal
    // college route answer it, which gives a far richer profile.
    if (entry.names.length < 2) return null;

    const { data: profs } = await sb
      .from("chatbox_college_profiles")
      .select("college")
      .in("college", entry.names);
    const have = new Set((profs || []).map((p: any) => String(p.college)));
    return {
      district: best.name,
      code: entry.code,
      members: entry.names.slice().sort((a, b) => a.localeCompare(b)),
      missing: entry.names.filter((n) => !have.has(n)).sort(),
    };
  } catch {
    return null;
  }
}

async function detectAndFetchCollegeProfile(
  query: string,
  sb: any
): Promise<any | null> {
  const q = query.toLowerCase();

  /* 0. A district question is answered from the district roster, never from a
   * name match. This runs FIRST because the name matcher would otherwise
   * resolve "…Los Angeles Community College District…" to a single college on
   * a strict multi-word win, and answer a nine-college question with one. */
  const dist = await resolveDistrict(query, sb);
  if (dist && dist.members.length > 1) {
    const { data } = await sb
      .from("chatbox_college_profiles")
      .select("*")
      .in("college", dist.members);
    if (data && data.length > 1) {
      // ⚠ Alphabetical, not by size. Sam, 2026-08-21: ranking a district's own
      // colleges by units invites the inter-college rivalry the answer is
      // trying to defuse, and the order carries into the model's table.
      const rows = data.slice().sort((a: any, b: any) =>
        String(a.college).localeCompare(String(b.college)));
      const stamp = {
        district: dist.district,
        code: dist.code,
        shown: rows.length,
        total: dist.members.length,
        missing: dist.missing,
      };
      return rows.map((r: any) => ({ ...r, _district: stamp }));
    }
  }

  /* 1. Check alias map first — as whole words, the way resolveDistrict reads.
   *
   * ⚠ A SUBSTRING TEST HERE NAMED THE WRONG COLLEGE. It was `q.includes(alias)`,
   * and a short alias sits inside ordinary words: Sam's 2026-10-07 follow-up
   * "You have the noncredit courses in COCI…" resolved to College of the Canyons
   * ("coc"), and Sierra read Canyons' program lists for a NOCE question.
   * Measured over 7,504 logged questions: 13 hit an alias only inside a longer
   * word, and all 13 resolved wrong — "coding" to College of the Desert ("cod"),
   * "search" and "research" to American River ("arc"), "NOCCD" to Orange Coast
   * ("occ"), and an Allan Hancock question to Canyons ("hancock" holds "coc",
   * and "coc" comes first in the map). A question that names an alias as a word
   * matches exactly as before. */
  const qWords = " " + q.replace(/[^a-z0-9]+/g, " ").trim() + " ";
  for (const [alias, fullName] of Object.entries(COLLEGE_ALIASES)) {
    if (qWords.includes(" " + alias.replace(/[^a-z0-9]+/g, " ").trim() + " ")) {
      const { data } = await sb
        .from("chatbox_college_profiles")
        .select("*")
        .eq("college", fullName)
        .single();
      if (data) return data;
    }
  }

  // 2. Try fuzzy match against database — ilike search.
  // Punctuation is stripped first: the ilike pattern is `%word%`, so a trailing
  // mark made the whole lookup miss ("Tell me about Cerritos." searched
  // `%cerritos.%` and found nothing). A possessive goes the same way: "City
  // College of San Francisco's applied units" searched `%francisco's%`, matched
  // nothing, and left "city" tied across a dozen colleges, so Sierra answered
  // with the statewide split (Sam, sheet 14 card 1, 2026-10-01).
  const words = q.split(/\s+/)
    .map((w: string) => w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "").replace(/['’]s$/, ""))
    .filter((w: string) => w.length >= 4 && ![
    "what", "does", "have", "about", "their", "they", "credit",
    "college", "community", "many", "much", "with", "from",
    "that", "this", "there", "here", "where", "when", "which",
    "could", "would", "should", "will", "been", "being",
    "your", "some", "more", "most", "other", "than", "then",
    "fire", "firefighter", "real", "estate", "nurse", "nursing",
    "emt", "paramedic", "welding", "cosmetology", "police",
    "officer", "post", "apprentice", "military", "veteran",
  ].includes(w));

  // WHY THIS IS POOLED AND SCORED, NOT FIRST-MATCH-WINS (2026-08-07, smoke mode 7):
  // "Does Los Angeles Harbor College give credit for NCCER carpentry?" used to
  // resolve to the WRONG SHAPE — an ambiguous 3-college array — because the loop
  // hit "angeles" (9 colleges) FIRST and returned on it, never reaching "harbor",
  // which matches exactly ONE college. Worse, `.limit(3)` with no ORDER BY is
  // non-deterministic: two identical calls returned {East LA, LA City, LA Harbor}
  // and {LA Mission, LA Southwest, West LA}. So the question found its home
  // college only when LA Harbor happened to fall inside an arbitrary window.
  // With no home college resolved, askedGeo is null and NOTHING downstream can
  // rank by proximity — which is how a college ~50 miles away came to outrank
  // five adjacent ones. Fix the detection and the geography follows.
  //
  // Now: ask for every candidate word at once (ordered => deterministic), pool
  // the candidates, and score each college by how many of the query's words its
  // name contains. A strict winner wins outright; a lone single-word match is the
  // fallback; a genuine tie still returns an ARRAY so the caller's topic-hit
  // disambiguation (the West-LA real-estate path) keeps working.
  const matchSets = await Promise.all(words.map(async (word: string) => {
    const { data } = await sb
      .from("chatbox_college_profiles")
      .select("college")   // names only — the full row is fetched once, for the winner
      .ilike("college", `%${word}%`)
      .order("college")    // determinism: an arbitrary LIMIT window is what hid LA Harbor
      .limit(CANDIDATE_MAX); // "angeles" alone matches 9; a limit of 3 truncated the answer
    return (data || []).map((r: any) => r.college);
  }));

  const pool = [...new Set(matchSets.flat())];
  if (pool.length === 0) return null;

  const fetchProfiles = async (names: string[]) => {
    const { data } = await sb.from("chatbox_college_profiles").select("*").in("college", names);
    return data || [];
  };
  const one = async (name: string) => (await fetchProfiles([name]))[0] || null;

  const score = (name: string) =>
    words.filter((w: string) => name.toLowerCase().includes(w)).length;
  const scored = pool.map((c) => ({ college: c, n: score(c) })).sort((a, b) => b.n - a.n);

  // A strict multi-word winner ("los ANGELES HARBOR college" = angeles + harbor)
  // beats every single-word match. This is the whole point of the rewrite.
  if (scored[0].n >= 2 && (scored.length === 1 || scored[1].n < scored[0].n)) {
    const hit = await one(scored[0].college);
    if (hit) return hit;
  }

  // Otherwise the previous contract: the first query word that resolves to
  // exactly one college wins.
  for (const names of matchSets) {
    if (names.length === 1) {
      const hit = await one(names[0]);
      if (hit) return hit;
    }
  }

  /* Still ambiguous — hand the caller the tied candidates (an ARRAY), as before.
   *
   * ⭐ THIS IS A CANDIDATE LIST, NOT A ROSTER, AND IT USED TO BE READ AS ONE.
   * Sam, 2026-08-21, asked "What should Los Angeles Community College District
   * do to help its colleges award more CPL?" and Sierra opened with **"Three
   * LACCD colleges appear in the MAP platform data"** — naming three and
   * closing, in the same answer, with "across all nine LACCD colleges". All
   * NINE are in map_colleges AND all nine are in chatbox_college_profiles;
   * nothing was missing. The three were this line's `.slice(0, 3)`.
   *
   * ⚠ AND THE LESSON WAS ALREADY LEARNED 34 LINES ABOVE. The per-word query
   * carries the comment `"angeles" alone matches 9; a limit of 3 truncated the
   * answer` — someone hit this exact bug, on these exact nine colleges, raised
   * that limit to 12, and left the identical 3-cap here. Fixing one truncation
   * and leaving its twin is why LA Harbor came back and the other six did not.
   *
   * TWO changes, and the second matters more than the first:
   *   · the cap rises to CANDIDATE_MAX (12, matching the query limit above), so
   *     the largest real multi-college district fits; and
   *   · every returned row is STAMPED `_match`, so buildCollegeContext can say
   *     what this list IS. Raising the cap alone would only have moved the
   *     false claim from three to nine — still a name match presented as MAP's
   *     contents, and still wrong, because Sierra has no district dimension at
   *     ALL (verified 2026-08-21: zero columns named district in the whole
   *     public schema, zero occurrences of "district" in this file).
   *
   * The repo already had the rule and it was not applied here — from the
   * alignment work: "peer_total ships as a COLUMN ('showing 9 of 261') — a
   * capped list must never read as a census."
   *
   * ⚠ The stamp goes on EACH ROW, not on the array. withLiveContacts() does
   * `profile.map(attach)` and buildCollegeContext() does `profiles.map(...)`,
   * and a property hung on the array itself is dropped by the first of those.
   * `attach` spreads the row, so a per-row field survives both. */
  const tiedAll = scored.filter((s) => s.n === scored[0].n).map((s) => s.college);
  const tied = tiedAll.slice(0, CANDIDATE_MAX);
  const rows = await fetchProfiles(tied);
  if (rows.length === 1) return rows[0];
  if (rows.length > 1) {
    const stamp = { shown: rows.length, total: tiedAll.length, words: words.slice(0, 8) };
    return rows.map((r: any) => ({ ...r, _match: stamp }));
  }

  return null;
}

// ── Topic synonym expansion ───────────────────────────────────
// Maps career/credential keywords to related search terms including discipline names.
// This bridges the gap between what users ask ("firefighter CPL") and how exhibits
// are titled in the MAP system ("FIT Academy", "Paramedic License", etc.)
const TOPIC_SYNONYMS: Record<string, string[]> = {
  firefighter: ["fire", "firefight", "emt", "paramedic", "emergency", "protective", "fit", "nfpa", "sft", "wildland"],
  firefighting: ["fire", "firefight", "emt", "paramedic", "emergency", "protective", "fit", "nfpa", "sft"],
  fire: ["firefight", "protective", "fit", "nfpa", "sft", "wildland"],
  emt: ["emergency", "paramedic", "medical", "technician"],
  paramedic: ["emergency", "medical", "emt"],
  police: ["post", "officer", "enforcement", "protective", "corrections", "criminal"],
  officer: ["post", "police", "enforcement", "protective"],
  corrections: ["criminal", "justice", "protective", "post"],
  security: ["homeland", "hls", "protective", "transportation"],
  homeland: ["security", "hls", "protective"],
  welding: ["weld", "welder", "fabrication", "smaw", "fcaw"],
  nursing: ["nurse", "lvn", "lpn", "cna", "health", "clinical"],
  nurse: ["nursing", "lvn", "lpn", "cna", "health", "clinical"],
  // ⚠️ CALIFORNIA SAYS LVN. This table carried `lpn` — the term used in other
  // states — and had no `lvn` key at all, so "How do I become an LVN?" expanded
  // to NOTHING: extractTopicKeywords gives ["become","lvn"], no key resolved,
  // and nearestSynonymKey("lvn") returned null so even the fuzzy last resort
  // missed. Measured on the program catalog, the query reached 28 of the 53
  // colleges its title surface can find.
  //
  // THE VALUES ARE PHRASES ON PURPOSE, and single tokens were measured and
  // rejected. "vocational" pulls in vocational education and vocational ESL
  // (82 colleges against a 56 ideal). "practical" is worse in a subtler way:
  // it is 9 characters, so it takes the stemmed prefix path, `practical:*`
  // becomes `'practic':*`, and that matches Architectural PRACTICE, Teaching
  // PRACTICES and PRACTICUM in Machine Shorthand — 30 of the 36 title rows it
  // added were not nursing at all. Same family of defect as the `aed` → `'a':*`
  // failure that search_exhibits_by_topic_v2's header records: a prefix match on
  // a stem, not a match on the word.
  //
  // The phrases hit it exactly. Measured against the ground truth (program
  // titles matching /\mlvn\M|vocational nurs/): 53 title colleges, 44 code
  // colleges, 56 in union, and ZERO non-nursing title rows. search_college_programs
  // routes any whitespace-bearing term through phraseto_tsquery.
  lvn: ["practical nursing", "vocational nursing"],
  // ⚠️ CNA HAD NO KEY (2026-09-18, S273). `nursing` and `nurse` carry "cna" as a
  // VALUE, so a nursing question reached CNA rows, but "cna" itself resolved to
  // nothing — nearestSynonymKey guards tokens under 6 characters — and the
  // catalog routes matched only titles that spell out "CNA". Measured on the
  // Orange County program export: "ESL for CNA and Caregiving" and the HHA
  // course matched; "Certified Nurse Assistant" (Golden West, Saddleback) and
  // "Nursing Assistant" (Santa Ana) did not. Phrases, for the reason lvn is:
  // "assistant" alone is Medical Assisting, Dental Assistant and Administrative
  // Assistant. `'nurs' <-> 'assist'` matches "Nurse Assistant", "Nursing
  // Assistant" and "Certified Nursing Assistant (CNA)" under the english
  // stemmer (verified live).
  cna: ["nurse assistant", "certified nurse assistant"],
  automotive: ["auto", "ase", "mechanic", "vehicle", "engine"],
  mechanic: ["automotive", "ase", "engine", "vehicle"],
  apprentice: ["apprenticeship", "journeyperson", "ibew"],
  electrician: ["electrical", "ibew", "apprentice", "wiring"],
  dental: ["dentist", "hygiene", "rdh"],
  aviation: ["faa", "flight", "aircraft", "airframe", "powerplant", "pilot"],
  cyber: ["cybersecurity", "comptia", "network", "ethical"],
  // Construction trades — the NCCER family (Boys & Girls Club case). Kept tight;
  // generic words ("building", "trades") over-matched fire/other departments, and
  // relevance ranking (top_title weighted) surfaces the real discipline anyway.
  construction: ["carpentry", "carpenter", "nccer"],
  carpentry: ["construction", "carpenter", "woodworking", "nccer"],
  carpenter: ["carpentry", "construction", "nccer"],
  plumbing: ["construction", "pipefitting", "plumber"],
  plumber: ["plumbing", "pipefitting"],
  nccer: ["construction", "carpentry", "welding", "electrician", "plumbing"],
  hvac: ["refrigeration", "environmental", "heating"],
  osha: ["occupational"],
  // CPR / First-Aid family (Session 93 — the CPR retrieval miss, 2026-07-01):
  // exhibit titles drift across "CPR", "First Aid", "AED", "BLS", "Lifesaving",
  // "Resuscitation" — bridge them so any one term finds the whole family.
  cpr: ["aed", "bls", "aid", "lifesaving", "resuscitation", "heartsaver"],
  aed: ["cpr", "aid", "lifesaving"],
  bls: ["cpr", "aed", "resuscitation"],
  lifesaving: ["cpr", "aed", "aid"],
  resuscitation: ["cpr", "bls", "aed"],
  // Reached via the bigram pass ("first aid" → "firstaid"). Deliberately NOT a
  // bare `aid` key: "financial aid" is a far commoner phrase in this domain and
  // must never expand into the CPR family.
  firstaid: ["cpr", "aed", "bls", "lifesaving", "heartsaver"],
  // The expanded name. NOTE the asymmetry that makes this necessary: exhibit
  // titles overwhelmingly say "CPR", so someone asking for "cardiopulmonary
  // resuscitation" — the correct full term — matched almost nothing. Reached
  // directly, or via the bigram pass for "cardio pulmonary", or via the fuzzy
  // pass for misspellings ("cardiopulminary").
  cardiopulmonary: ["cpr", "aed", "bls", "resuscitation", "lifesaving"],
  defibrillation: ["aed", "cpr", "bls"],
  defibrillator: ["aed", "cpr", "bls"],
};

// ── Topic keyword extraction ──────────────────────────────────
const TOPIC_STOP_WORDS = new Set([
  "what", "where", "which", "when", "how", "does", "have", "about",
  "their", "they", "credit", "college", "community", "many", "much",
  "with", "from", "that", "this", "there", "here", "could", "would",
  "should", "will", "been", "being", "your", "some", "more", "most",
  "other", "than", "then", "prior", "learning", "can", "get", "for",
  "the", "and", "are", "was", "were", "has", "had", "not", "but",
  "all", "any", "who", "its", "you", "into", "also", "just", "very",
  "offer", "offers", "give", "gives", "provide", "provides",
  "opportunities", "opportunity", "available", "tell",
  // Meta/continuation words that poisoned retrieval (Session 93, the CPR miss):
  // they matched exhibits lexically ("check" → "Truck-Check") and — worse — a
  // turn like "Do any of these already exist in MAP?" read as a NEW topic
  // ("already exist map") instead of folding the conversation's real subject.
  // With these stopped, that turn has no topic words of its own → the v18
  // refinement fold kicks in and carries the prior topic into retrieval.
  "think", "check", "checking", "checked", "again", "already",
  "exist", "exists", "existing", "colleges", "map",
  // Domain META-words: they describe the ASK ("give CPL for a CPR cert"), not
  // the TOPIC. Left in, they retrieve on themselves — "cert" alone matched 445
  // of 2,397 exhibits (18.6%) and buried the 12 real CPR rows under the
  // 200-row cap, which is half of why "which colleges give CPL for CPR"
  // answered with 2 colleges instead of 5 (2026-08-06). The v2 RPC's
  // document-frequency filter is the safety net for meta-words nobody
  // anticipated; this list is the cheap first pass for the ones we know.
  "cert", "certs", "certificate", "certification", "certifications",
  "cpl", "ccc", "cccs", "articulation", "articulated",
  // "HOW DO I BECOME A ..." is one of the most common student phrasings, and
  // `become` was a live search term in every one of them. Measured 2026-09-17
  // on the program catalog: the LVN question returned "BECOMING a Social Media
  // Influencer" — `become` stems to 'becom' and prefix-matches it. It was the
  // only non-nursing row in 118, and it came from the question's shape rather
  // than its subject. The DF filter cannot catch this class: `become` is rare
  // enough to pass a frequency test and still says nothing about the topic,
  // which is exactly the division of labor this list's header describes.
  // extractTopicKeywords does not stem, so each surface form is needed.
  "become", "becomes", "becoming",
  // ASK-SHAPE WORDS (2026-09-18, S273). Sam's test question — "I have a cna cert
  // and I want to go to a college in orange county. What CNA courses at the
  // colleges match LVN courses so I can ask for credit?" — extracted [cna, want,
  // orange, county, cna, courses, match, lvn, courses, ask]. Three of the ten
  // named the topic. The rest reached every route as live terms: "courses"
  // matched "Courses in ESL", "Golf Course", "UC 7 Course Pattern" and "Regular
  // Basic Course: Police Academy" in the program export, and the credential
  // probes — built from the FIRST four keywords — were spent on "cna want",
  // "want orange", "orange county" and "county cna", so "lvn" was never asked
  // and the one CNA-to-LVN precedent in MAP (Chaffey, NURVN 414) never reached
  // the model. The county itself is stripped earlier, by resolveAskedPlace;
  // these are the words that describe the ASK. Contraction stems ("don" from
  // "don't") are here because the tokenizer splits on the apostrophe.
  "want", "wants", "wanted", "ask", "asking", "asked", "request", "requests",
  "requested", "match", "matches", "matching", "course", "courses", "program",
  "programs", "yet", "don", "didn", "doesn", "isn", "aren", "wasn", "weren",
  "won", "wouldn", "couldn", "shouldn", "haven", "hasn", "hadn",
  // MORE ASK-SHAPE WORDS, AND THE TEAM'S OWN DATA WORDS (2026-10-07). Sam asked
  // "Does NOCE teach any noncredit courses designed to help students get IT
  // certs like CompTIA, Google, Microsoft or others?" With NOCE resolved, its
  // program search ranked three ECE "Teacher" programs ("teach") ahead of the
  // Google IT Support Professional Pre-Apprenticeship, and the course block
  // shows three lists, so the one program that answered him lost its courses.
  // Without these words the search returns that program alone, all five CIST
  // courses. "teach" sits in 365 logged questions. His follow-up, "You have the
  // noncredit courses in COCI and the MIS program and course dataset. Check
  // again and let me know", read as a new topic on coci, mis, dataset, let and
  // know, so it never folded the NOCE question back in. "help" stays a topic
  // word: help desk is an IT job.
  "teach", "teaches", "taught", "designed", "students", "others", "like",
  "coci", "mis", "dataset", "datasets", "let", "know",
]);

function extractTopicKeywords(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !TOPIC_STOP_WORDS.has(w));
}

// Words that mark a follow-up as NARROWING (a place/region/proximity filter, or a
// "show me all" continuation) rather than introducing a NEW topic. Used only to
// decide whether to fold the prior conversation's topic into the retrieval text —
// a turn whose only keywords are these has no topic of its own, so the real
// subject (e.g. "real estate license", asked turns ago) must be folded in.
const REFINE_NOISE = new Set([
  // place / region / proximity
  "north", "south", "east", "west", "northern", "southern", "eastern", "western",
  "california", "socal", "norcal", "bay", "area", "areas", "region", "regional",
  "county", "local", "locally", "near", "nearby", "around", "home", "here", "there",
  "live", "living", "city", "town", "inland", "empire", "coast", "coastal", "valley",
  // list / continuation meta
  "show", "see", "list", "option", "options", "all", "more", "them", "both",
  "everything", "please", "thanks", "thank", "want", "like", "would", "could",
  "tell", "give", "one", "ones",
]);

/**
 * Candidate lookup keys for a token, singular first-cousin included.
 *
 * TOPIC_SYNONYMS is keyed on singular forms ("firefighter", "nurse"), but
 * people ask in the plural — "what CPL is available for firefighters?" — and
 * the lookup was exact-match, so the ENTIRE synonym bridge was lost on the
 * commoner phrasing (2026-08-06: "firefighter" expanded to 11 terms,
 * "firefighters" to 1; "nurse" to 6, "nurses" to 1). Postgres' stemmer papers
 * over part of this at match time, but the cross-vocabulary bridge — the whole
 * point of the table, e.g. firefighter→nfpa/sft/wildland — never fired.
 */
function synonymKeys(kw: string): string[] {
  const keys = [kw];
  if (kw.endsWith("ies") && kw.length > 4) keys.push(kw.slice(0, -3) + "y");
  if (kw.endsWith("es") && kw.length > 3) keys.push(kw.slice(0, -2));
  if (kw.endsWith("s") && kw.length > 3) keys.push(kw.slice(0, -1));
  return keys;
}

/** Padded character trigrams, the pg_trgm way (so behaviour matches the DB). */
function trigrams(s: string): Set<string> {
  const padded = `  ${s} `;
  const out = new Set<string>();
  for (let i = 0; i < padded.length - 2; i++) out.add(padded.slice(i, i + 3));
  return out;
}

/** Jaccard overlap of trigram sets — 1.0 identical, ~0 unrelated. */
function trigramSimilarity(a: string, b: string): number {
  const A = trigrams(a);
  const B = trigrams(b);
  let shared = 0;
  for (const t of A) if (B.has(t)) shared++;
  const union = A.size + B.size - shared;
  return union === 0 ? 0 : shared / union;
}

/**
 * Closest synonym KEY to a token, for misspellings (Sam, 2026-08-06:
 * "cardiopulminary resuscitation ... like my misspellings :)").
 *
 * Deliberately fuzzy-matches the KEY, not the corpus. Fuzzy-matching titles
 * would not help here at all: the exhibits say "CPR", so no amount of string
 * distance connects them to "cardiopulminary". Correcting the token to
 * `cardiopulmonary` first, then expanding through the table, is what bridges it.
 *
 * Guards: >=6 chars (short tokens are mostly acronyms, where one character of
 * distance is a DIFFERENT credential — CNA/CAN, EMT/EMR), and a 0.55 floor,
 * which admits "cardiopulminary"→cardiopulmonary while rejecting near-miss
 * pairs like "welding"/"welder" that are already distinct keys.
 */
const FUZZY_MIN_LEN = 6;
const FUZZY_FLOOR = 0.55;
function nearestSynonymKey(token: string): string | null {
  if (token.length < FUZZY_MIN_LEN) return null;
  if (TOPIC_SYNONYMS[token]) return token;
  let best: string | null = null;
  let bestScore = FUZZY_FLOOR;
  for (const key of Object.keys(TOPIC_SYNONYMS)) {
    if (key.length < FUZZY_MIN_LEN) continue;
    const score = trigramSimilarity(token, key);
    if (score > bestScore) {
      bestScore = score;
      best = key;
    }
  }
  return best;
}

/** Expand topic keywords with synonyms to catch related exhibits */
function expandWithSynonyms(keywords: string[]): string[] {
  const expanded = new Set(keywords);

  const addFamily = (key: string): boolean => {
    const syns = TOPIC_SYNONYMS[key];
    if (!syns) return false;
    expanded.add(key);
    for (const s of syns) expanded.add(s);
    return true;
  };

  // BIGRAMS FIRST (2026-08-06, Sam's phrasings). extractTopicKeywords splits on
  // whitespace and strips punctuation, so the two-word and hyphenated spellings
  // of a one-word credential family lost the bridge: "fire fighter" and
  // "fire-fighter" resolved only through the loose "fire" key (missing
  // emt/paramedic/emergency), and "life saving" / "first aid" expanded to
  // nothing at all — the latter being the exact family behind the CPR question
  // that started this. Joining adjacent tokens recovers them.
  for (let i = 0; i < keywords.length - 1; i++) {
    const joined = keywords[i] + keywords[i + 1];
    for (const key of synonymKeys(joined)) {
      if (addFamily(key)) break;
    }
  }

  for (const kw of keywords) {
    // First key that resolves wins — we want "firefighters" to pick up the
    // "firefighter" family, not to also drag in whatever "firefighte" might
    // one day match. Stop at the first hit.
    let hit = false;
    for (const key of synonymKeys(kw)) {
      if (addFamily(key)) { hit = true; break; }
    }
    // FUZZY LAST RESORT: only for tokens no exact/singular form could resolve,
    // so a correctly-spelled query never pays for it and can never be dragged
    // sideways into a neighbouring family by string distance.
    if (!hit) {
      const near = nearestSynonymKey(kw);
      if (near) addFamily(near);
    }
  }

  // Same courtesy for two-word spellings of a misspelt term
  // ("cardio pulminary" → cardiopulmonary).
  for (let i = 0; i < keywords.length - 1; i++) {
    const joined = keywords[i] + keywords[i + 1];
    if (TOPIC_SYNONYMS[joined]) continue;
    const near = nearestSynonymKey(joined);
    if (near) addFamily(near);
  }
  return [...expanded];
}

// A term carrying whitespace is a PHRASE, meant for a route that can express one
// (search_college_programs, via phraseto_tsquery). The `k + ":*"` builders below
// cannot: `to_tsquery('english', 'lvn:* | practical nursing:*')` is a hard
// syntax error (42601, verified against the live database), which would make the
// whole call return null rather than drop the one term. Any builder that
// concatenates terms into a tsquery string filters them out through this.
const singleTokenTerms = (terms: string[]): string[] =>
  terms.filter((t) => !/\s/.test(t.trim()));

// THE OFFERINGS BUILDER CAN EXPRESS A PHRASE (2026-09-18, S273). `a:* <-> b:*`
// is valid tsquery syntax — verified live: to_tsquery('english', 'vocational:*
// <-> nursing:*') parses to 'vocat':* <-> 'nurs':* and matches "Licensed
// Vocational Nursing" and "Transition to Vocational Nursing", not "Vocational
// ESL" and not "Nursing: Vocational/Practical" (adjacency is directional).
// Until this, the offerings route dropped every phrase through singleTokenTerms,
// so an LVN question reached the Vocational Nursing TOP (44 colleges) only where
// a course title happened to spell "LVN" — the RN bridges — and no LVN course
// list ever reached the model. Each phrase is parenthesized so the OR-join
// cannot rebind it. singleTokenTerms stays for the v1 exhibit fallback.
const tsQueryFromTerms = (terms: Array<string>): string =>
  terms.map((t) => t.trim()).filter(Boolean).map((t) =>
    /\s/.test(t)
      ? "(" + t.split(/\s+/).map((w) => `${w}:*`).join(" <-> ") + ")"
      : `${t}:*`).join(" | ");

// ── Topic-based exhibit search ─────────────────────────────────
async function searchExhibitsByTopic(
  query: string,
  sb: any,
  collegeFilter: string | null = null
): Promise<any[] | null> {
  const rawKeywords = extractTopicKeywords(query);
  if (rawKeywords.length === 0) return null;

  // Expand keywords with synonyms (firefighter → fire, emt, paramedic, protective, etc.)
  const keywords = expandWithSynonyms(rawKeywords);

  // Strategy 1 (v28a, 2026-08-06): hand the RAW TERMS to search_exhibits_by_topic_v2
  // and let the database sanitise them next to the corpus it measures against.
  //
  // We used to build the tsquery here — `keywords.map(k => k + ":*").join(" | ")`
  // — and that string was the bug. Parsed with the 'english' config, the Snowball
  // stemmer reads the "-ed" in "aed" as a past-tense suffix and strips it, so
  // `aed:*` became `'a':*`: a prefix match on the letter "a". OR'd against every
  // other term, that one token matched most of the corpus, and the genuine CPR
  // rows were pushed out by the 200-row cap. "Which colleges give CPL for a CPR
  // cert?" answered with 2 colleges when the corpus held 5.
  //
  // v2 routes short/acronym terms to an UNSTEMMED 'simple' vector, drops terms
  // whose document frequency exceeds 15% of the corpus, and normalises "/" so
  // "First Aid/CPR/AED" stops tokenising as one file-path token. v1 is left in
  // place untouched as the fallback below — rollback is deleting this block.
  const { data: v2Results, error: v2Error } = await sb
    .rpc("search_exhibits_by_topic_v2", {
      search_terms: keywords,
      college_filter: collegeFilter,
      result_limit: 200,
    });

  if (!v2Error && v2Results && v2Results.length > 0) {
    return v2Results;
  }

  // Strategy 1b: v1 fallback — only reached if v2 is missing (not yet migrated)
  // or errored. Carries the original stemmer defect, so it is a safety net for
  // availability, not a co-equal path.
  const tsQuery = singleTokenTerms(keywords).map((k) => `${k}:*`).join(" | ");

  const { data: ftsResults, error: ftsError } = await sb
    .rpc("search_exhibits_by_topic", {
      search_query: tsQuery,
      college_filter: collegeFilter,
      result_limit: 200,
    });

  if (!ftsError && ftsResults && ftsResults.length > 0) {
    return ftsResults;
  }

  // Strategy 2: Fallback to ILIKE on individual keywords (searches both exhibit_title AND discipline)
  const titleClauses = keywords.slice(0, 3).map((k) => `exhibit_title.ilike.%${k}%`);
  const disciplineClauses = keywords.slice(0, 3).map((k) => `discipline.ilike.%${k}%`);
  const ilikeClauses = [...titleClauses, ...disciplineClauses];

  let ilikeQuery = sb
    .from("chatbox_exhibits")
    .select(`
      college,
      exhibit_title,
      exhibit_id,
      cpl_type,
      collaborative_type,
      rec_count,
      sample_courses,
      sample_credit_recs,
      discipline
    `)
    .or(ilikeClauses.join(","))
    .limit(200);

  if (collegeFilter) {
    ilikeQuery = ilikeQuery.eq("college", collegeFilter);
  }

  const { data: ilikeResults } = await ilikeQuery;

  if (ilikeResults && ilikeResults.length > 0) {
    // Join landing page URLs manually
    const colleges = [...new Set(ilikeResults.map((r: any) => r.college))];
    const { data: profiles } = await sb
      .from("chatbox_college_profiles")
      .select("college, landing_page_url")
      .in("college", colleges);

    const urlMap = new Map(
      (profiles || []).map((p: any) => [p.college, p.landing_page_url])
    );

    return ilikeResults.map((r: any) => ({
      ...r,
      landing_page_url: urlMap.get(r.college) || null,
      discipline: r.discipline || null,
    }));
  }

  return null;
}

// ── College OFFERINGS search (the COURSE CATALOG — what colleges TEACH) ─────────
// Distinct from searchExhibitsByTopic (the earned-EXHIBIT set). This answers
// "does college X teach discipline Y?" and "which colleges teach it?" — the basis
// for an adoption recommendation when a college teaches a discipline but hasn't
// articulated the credential yet (e.g. NCCER carpentry). Reads coci_college_offerings
// via search_college_offerings (rollup by college x TOP program, + region/county).
async function searchCollegeOfferings(query: string, sb: any, anchor: any | null = null): Promise<any[] | null> {
  const rawKeywords = extractTopicKeywords(query);
  if (rawKeywords.length === 0) return null;
  const keywords = expandWithSynonyms(rawKeywords);
  const tsQuery = tsQueryFromTerms(keywords);
  const { data, error } = await sb.rpc("search_college_offerings", {
    search_query: tsQuery,
    college_filter: null,
    result_limit: 150, // generous — a noisy multi-keyword query must not truncate a
                       // relevant college out (the Q1 El-Camino false-negative)
    // A PLACE named in the question orders the rows nearest it INSIDE the RPC
    // (2026-09-18), so the limit above cannot cut the local colleges out.
    anchor_county: anchor?.county ?? null,
    anchor_region: anchor?.region ?? null,
  });
  if (error || !data || data.length === 0) return null;
  return data;
}

// ── College PROGRAMS search (the AWARDS a college confers) ─────────────────────
// The third of Sierra's three views of a college, and the one she was missing
// entirely until 2026-09-17: chatbox_exhibits is what a college has ARTICULATED,
// coci_college_offerings is what it TEACHES (a course rollup), and this is what
// it AWARDS. She declined a real student question about LVN programs while
// coci_college_programs sat unread at 22,335 rows over 118 colleges.
//
// A course rollup cannot answer it. "Does anyone teach nursing courses" and
// "which colleges confer an LVN certificate" are different questions, and only
// the second is what a student choosing a college is asking.
//
// RAW TERMS, not a caller-built tsquery — the reason is in
// searchExhibitsByTopic's header: `aed:*` parsed as 'english' becomes `'a':*`.
// "LVN" is that same class, three letters with no stem, and here it is the
// headline query rather than an edge case.
//
// ⚠️ MEASURED, and it is the whole design: by program title the LVN question
// finds 53 colleges, by either code 44, and the union is 56 — 12 colleges only
// the title finds, 3 only a code finds. So the RPC matches BOTH surfaces and
// reports `matched_via` per row. Never gate on a code.
//
// Returns null when the RPC is absent, which is the state until the migration in
// chatbox/supabase_search_college_programs.sql is applied. That is deliberate:
// an unmigrated database costs Sierra this one section and nothing else.
async function searchCollegePrograms(query: string, sb: any, anchor: any | null = null): Promise<any[] | null> {
  const asked = extractTopicKeywords(query);
  if (asked.length === 0) return null;
  // Every college here is in California, so the word names no program, and it filled 61 of an LVN question's 150 rows with
  // "California …" titles (S880, 2026-12-30). Alone it stays, or the search would have nothing to look for.
  const named = asked.filter((w) => w !== "california");
  const keywords = expandWithSynonyms(named.length ? named : asked);
  const { data, error } = await sb.rpc("search_college_programs", {
    search_terms: keywords,
    college_filter: null,
    result_limit: PROGRAM_ROW_LIMIT,   // set beside countPrograms, which reads a full page as one that may be cut
    // A PLACE named in the question orders the rows nearest it INSIDE the RPC
    // (2026-09-18), so the limit above cannot cut the local colleges out.
    anchor_county: anchor?.county ?? null,
    anchor_region: anchor?.region ?? null,
  });
  if (error) {
    console.error("search_college_programs unavailable:", error.message);
    return null;
  }
  if (!data || data.length === 0) return null;
  return data;
}

// Fetch region/county for EVERY college in one read (~120 rows) so BOTH lists —
// the earned-exhibit list and the course-catalog list — can rank by proximity.
// This replaces a single-row lookup that only the offerings path could use:
// search_exhibits_by_topic returns no geography at all, so without this map the
// exhibit list has nothing to sort on except volume. Cheap enough to fetch on
// every question, and it doubles as the fallback when an offerings row's own
// region/county is null.
async function fetchCollegeGeoMap(sb: any): Promise<Map<string, any>> {
  const { data } = await sb.from("college_geo").select("college, region, county");
  const m = new Map<string, any>();
  for (const r of data || []) {
    m.set(r.college, {
      college: r.college, region: r.region || null, county: r.county || null,
      point: collegePoint(r.college),   // campus coordinates (v70) — null for an online college
    });
  }
  return m;
}

// ── Credit disposition (v36) — what colleges have ACTED on ─────────────────────
// Until now Sierra could say what credit EXISTS and never what a college has
// DONE with it. These are the published, suppression-applied aggregates
// (`adr-student-detail-aggregate-disclosure-control`): k=10 applied at WRITE
// time, thin cells carrying `suppressed=true` with their measures nulled. The
// reviewer-only student grain (`map_student_credit`) is never read here.
//
// ⚠️ This function runs on the SERVICE ROLE key, so RLS does not constrain it —
// the gate on these tables (`is_allowed_reviewer() OR team_pass_ok()`) stops the
// widget's anon key reading PostgREST directly, and does nothing about this code
// path. Per-college disclosure through Sierra is therefore a deliberate decision
// (Sam, 2026-08-09), not a side effect of RLS.
//
// Totals are rolled up HERE from the same four objects `college_goal2.js` reads,
// rather than hardcoded in prompt text, so Sierra and the 🎓 Course Credit tab
// cannot drift apart. Note this means the sums are POST-suppression and land
// slightly under the pre-suppression figures quoted in the project docs, because
// suppressed cells carry NULL measures — the tab has the same property, and the
// published number is the sourceable one. `sierra_credit_disposition.test.js`
// asserts no headline figure is ever pasted in here, so do not write one into
// this comment either.
// One adopting college: the NAME (the answer) and its CPL landing page (the
// route to acting on it). url is null when the college has no page on file —
// never a guess, and never a reason to omit the college.
//
// DECLARED HERE, ABOVE THE LIFTED REGION, deliberately. tests/lib/lift_ts.js
// evaluates index.ts lines ~716-1589 as plain JS after stripping type
// ANNOTATIONS; it does not strip type DECLARATIONS, so a `type X = ...` inside
// that span is a SyntaxError that reads as "Unexpected identifier" rather than
// as anything about the signature that changed. lift_ts's own guidance is to
// fix the block boundaries rather than widen its regexes — and `interface
// CreditStatus` below is the existing instance of that convention.
type AdopterRef = { name: string; url: string | null };

interface CreditStatus {
  asOf: string | null;
  collegesWithData: number;
  statewide: {
    students: number; dormant: number; ready: number;
    applied: number; transcribed: number; transcribedPct: number | null;
  };
  goal2: { dest: string; students: number; rows: number }[];
  college: {
    name: string; suppressed: boolean; students: number | null;
    dormant: number | null; ready: number | null;
    applied: number | null; transcribed: number | null;
    goal2: { dest: string; students: number | null; rows: number | null; suppressed: boolean }[];
  } | null;
  collegeAsked: string | null;
  collegeHasNoRow: boolean;
}

// Split fetch from shape: the four tables do not depend on which college was
// detected, so they ride in the main Promise.all (no extra round-trip), and the
// per-college pick happens afterwards once detection has resolved. It also
// leaves `shapeCreditStatus` a pure function — testable without a database,
// which is where the roll-up and suppression logic actually live.
async function fetchCreditData(sb: any): Promise<any | null> {
  try {
    const [summaryRes, collegesRes, goal2Res, loadRes, statewideRes, bucketRes] = await Promise.all([
      sb.from("map_college_credit_summary").select(
        "college_id,students,suppressed,dormant_credits,articulated_waiting,applied_credits,transcribed_credits,"
        + "applied_in_plan,transcribed_student_view,withheld"),
      sb.from("map_colleges").select("college_id,college_name,entity_kind"),
      sb.from("map_college_goal2").select("college_id,dest,students,rows_n,suppressed"),
      sb.from("map_data_loads").select("loaded_at").order("loaded_at", { ascending: false }).limit(1),
      // REAL statewide totals and the military / non-military split (sheet
      // 2026-09-30-sierra-credit-source items 2, 4 and 6). Enrichment: a failed
      // read leaves the older published-cell roll-up in place, never a zero.
      sb.from("map_college_credit_statewide").select("*").limit(1),
      sb.from("map_college_credit_bucket").select(
        "scope,college_id,bucket,dormant_credits,articulated_waiting,students_applied,applied_in_plan,"
        + "students_transcribed,transcribed,apprenticeship_in_plan,withheld"),
    ]);
    if (!summaryRes.data || summaryRes.data.length === 0) return null;
    return {
      summary: summaryRes.data,
      colleges: collegesRes.data || [],
      goal2: goal2Res.data || [],
      load: loadRes.data || [],
      statewide: (statewideRes && statewideRes.data && statewideRes.data[0]) || null,
      buckets: (bucketRes && bucketRes.data) || [],
    };
  } catch (e) {
    console.error("fetchCreditData failed:", e);
    return null;  // a failed read is NOT "no credit anywhere" — the context is omitted
  }
}

// WHERE ONE COLLEGE'S APPLIED AND TRANSCRIBED CREDIT COMES FROM (2026-09-30).
// Sam asked for the exhibits and credit recommendations behind Chaffey's
// applied units and Sierra had none: she answered from the list of what the
// college has ARTICULATED and counted exhibits, which says nothing about units.
// map_college_exhibit_credit carries, per exhibit, the units applied on the
// plan and transcribed, suppressed at write time (10 students a cell, every
// withheld remainder under a real total at least two cells and 10 students).
// Read for ONE college, after detection, never the whole table.
async function fetchCollegeCreditSources(sb: any, collegeId: number | null): Promise<any[] | null> {
  if (collegeId == null) return null;
  try {
    const { data, error } = await sb.from("map_college_exhibit_credit")
      .select("exhibit_id,is_rollup,exhibits_in_rollup,exhibits_in_rollup_transcribed,title,cpl_type,bucket,"
        + "students_applied,applied_in_plan,students_transcribed,transcribed,credit_recs,withheld")
      .eq("college_id", collegeId);
    if (error) { console.error("fetchCollegeCreditSources:", error.message); return null; }
    return data || [];
  } catch (e) {
    console.error("fetchCollegeCreditSources failed:", e);
    return null;   // a failed read is NOT "no sources" — the block is omitted
  }
}

// Returns a CreditStatus (see the interface above); typed `any` at the
// boundary so tests/lib/lift_ts.js can lift this block into Node.
function shapeCreditStatus(
  raw: any | null,
  collegeName: string | null,
  rosterNames: any = null
): any {
  if (!raw) return null;
  {
    const summary: any[] = raw.summary || [];
    const collegeRows: any[] = raw.colleges || [];
    const goal2Rows: any[] = raw.goal2 || [];
    const loadRows: any[] = raw.load || [];
    if (summary.length === 0) return null;

    // `map_colleges` carries 8 MAP test fixtures ("CabTest College", "NORCO
    // College - Syllabus Manager", …). None has credit data, but leaving them in
    // the lookup lets Sierra discuss a test fixture as if it were an institution.
    const nameById = new Map<number, string>();
    const idByName = new Map<string, number>();
    for (const c of collegeRows) {
      if (c.is_test === true || c.entity_kind === "test") continue;
      nameById.set(c.college_id, c.college_name);
      idByName.set(String(c.college_name).trim().toLowerCase(), c.college_id);
    }

    // Statewide roll-up. Suppressed cells carry NULL measures; skipping them is
    // what makes the published total lower than the true one, by design.
    const st: any = { students: 0, dormant: 0, ready: 0, applied: 0, transcribed: 0, transcribedPct: null };
    for (const r of summary) {
      st.students += Number(r.students) || 0;
      st.dormant += Number(r.dormant_credits) || 0;
      st.ready += Number(r.articulated_waiting) || 0;
      st.applied += Number(r.applied_credits) || 0;
      st.transcribed += Number(r.transcribed_credits) || 0;
    }
    st.transcribedPct = st.applied > 0 ? Math.round((st.transcribed / st.applied) * 1000) / 10 : null;
    // Applied on the CPL plan and transcribed from the student view. MAP's
    // Applied Credits column (`applied` above) also counts articulated credit
    // still at Needs Action, so it carries `ready` inside it; the plan figure
    // is the one to lead with (Sam, 2026-08-19: publish both, name the gap).
    let appliedInPlan = 0, transcribedSV = 0, anyPlan = false;
    for (const r of summary) {
      if (r.applied_in_plan != null) { appliedInPlan += Number(r.applied_in_plan) || 0; anyPlan = true; }
      if (r.transcribed_student_view != null) transcribedSV += Number(r.transcribed_student_view) || 0;
    }
    st.appliedInPlan = anyPlan ? appliedInPlan : null;
    st.transcribedSV = anyPlan ? transcribedSV : null;
    st.real = false;
    st.collegesWithheld = null;
    // ⭐ REAL TOTALS WHERE PUBLISHED (Sam, 2026-09-30: "I want Sierra to total
    // for everyone using real numbers"). map_college_credit_statewide sums every
    // college, withheld ones included; each figure is NULL only where its
    // remainder would be a single college or fewer than 10 students.
    const sw = raw.statewide;
    if (sw) {
      const n = (v: any) => (v == null ? null : Number(v));
      st.students = n(sw.students) ?? st.students;
      st.dormant = n(sw.dormant_credits);
      st.ready = n(sw.articulated_waiting);
      st.applied = n(sw.applied_credits);
      st.transcribed = n(sw.transcribed_credits);
      st.appliedInPlan = n(sw.applied_in_plan);
      st.transcribedSV = n(sw.transcribed_student_view);
      st.real = true;
      st.collegesWithheld = sw.colleges_withheld || null;
      st.transcribedPct = st.appliedInPlan > 0 && st.transcribedSV != null
        ? Math.round((st.transcribedSV / st.appliedInPlan) * 1000) / 10 : null;
    }
    // The military / non-military split, statewide and per college.
    const bucketRows: any[] = Array.isArray(raw.buckets) ? raw.buckets : [];
    const shapeBucket = (b: any) => ({
      bucket: b.bucket,
      withheld: Array.isArray(b.withheld) ? b.withheld : [],
      dormant: b.dormant_credits != null ? Number(b.dormant_credits) : null,
      ready: b.articulated_waiting != null ? Number(b.articulated_waiting) : null,
      appliedInPlan: b.applied_in_plan != null ? Number(b.applied_in_plan) : null,
      studentsApplied: b.students_applied ?? null,
      transcribed: b.transcribed != null ? Number(b.transcribed) : null,
      studentsTranscribed: b.students_transcribed ?? null,
      apprenticeship: b.apprenticeship_in_plan != null ? Number(b.apprenticeship_in_plan) : null,
    });
    st.buckets = bucketRows.filter((b: any) => b.scope === "statewide").map(shapeBucket);

    const g2map = new Map<string, { dest: string; students: number; rows: number }>();
    for (const g of goal2Rows) {
      const e = g2map.get(g.dest) || { dest: g.dest, students: 0, rows: 0 };
      e.students += Number(g.students) || 0;
      e.rows += Number(g.rows_n) || 0;
      g2map.set(g.dest, e);
    }

    // The named college, if one was detected AND it resolves. A college with no
    // row is a KNOWN gap (111 of 128 entities have credit data) and is reported
    // as such — never silently omitted, which would read as "zero".
    let college: any = null;
    let collegeHasNoRow = false;
    if (collegeName) {
      const cid = idByName.get(collegeName.trim().toLowerCase());
      const row = cid != null ? summary.find((r: any) => r.college_id === cid) : null;
      if (row) {
        college = {
          id: row.college_id,
          name: nameById.get(row.college_id) || collegeName,
          suppressed: !!row.suppressed,
          students: row.students ?? null,
          dormant: row.dormant_credits != null ? Number(row.dormant_credits) : null,
          ready: row.articulated_waiting != null ? Number(row.articulated_waiting) : null,
          applied: row.applied_credits != null ? Number(row.applied_credits) : null,
          transcribed: row.transcribed_credits != null ? Number(row.transcribed_credits) : null,
          appliedInPlan: row.applied_in_plan != null ? Number(row.applied_in_plan) : null,
          transcribedSV: row.transcribed_student_view != null ? Number(row.transcribed_student_view) : null,
          // A NULL figure on a published row is WITHHELD (fewer than 10
          // students behind it), never zero; this names which.
          withheld: Array.isArray(row.withheld) ? row.withheld : [],
          buckets: bucketRows.filter((b: any) => b.scope === "college" && b.college_id === row.college_id).map(shapeBucket),
          goal2: goal2Rows
            .filter((g: any) => g.college_id === cid)
            .map((g: any) => ({
              dest: g.dest,
              students: g.students ?? null,
              rows: g.rows_n ?? null,
              suppressed: !!g.suppressed,
            })),
        };
      } else {
        collegeHasNoRow = true;
      }
    }

    /* ── LIVE FIGURES FOR EVERY COLLEGE IN A MULTI-COLLEGE SCOPE ──────────────
     *
     * ⚠ THIS EXISTS BECAUSE A DISTRICT ANSWER HAD NO LIVE PER-COLLEGE SOURCE AT
     * ALL. `singleProfile` is null whenever the profile lookup returns an ARRAY,
     * so a district question reached shapeCreditStatus with collegeName = null,
     * `college` stayed null, and the only per-college numbers left in the whole
     * context were the ones on chatbox_college_profiles.credit_distribution —
     * a snapshot whose updated_at is 2026-06-25 21:59:58. Sam, 2026-08-24, on
     * RCCD: Moreno Valley rendered as 0 students / 0 applied / 0 transcribed
     * when the live table says 2,887 / 14,029 / 12,861 — and it is the LARGEST
     * of the three colleges.
     *
     * Measured across the 103 colleges that join: the snapshot understates
     * transcribed units by 61% and students by 40%, and shows a false zero for
     * transcribed at 17 colleges and for students at 6.
     *
     * ⚠ A FALSE ZERO IS THE WORST ANSWER SIERRA GIVES — it reads as an inactive
     * college, it closes the conversation, and nobody files feedback about a
     * door they were told was not there. So the roster rows come from the SAME
     * live table the single-college block uses: one source, so the two shapes
     * cannot disagree.
     *
     * ⚠ SUPPRESSION IS CARRIED, NOT DROPPED. A suppressed row keeps its NULL
     * measures and says why; rendering it as zero would leak the opposite of
     * what k-anonymity protects. A college with NO row is named as absent,
     * never as empty — "not in this dataset" and "zero" are different claims. */
    let roster: any[] = [];
    if (Array.isArray(rosterNames) && rosterNames.length > 1) {
      roster = rosterNames.map((nm: string) => {
        const cid = idByName.get(String(nm).trim().toLowerCase());
        const row = cid != null ? summary.find((r: any) => r.college_id === cid) : null;
        if (!row) return { name: nm, hasRow: false };
        return {
          name: nameById.get(row.college_id) || nm,
          hasRow: true,
          suppressed: !!row.suppressed,
          students: row.students ?? null,
          dormant: row.dormant_credits != null ? Number(row.dormant_credits) : null,
          ready: row.articulated_waiting != null ? Number(row.articulated_waiting) : null,
          applied: row.applied_credits != null ? Number(row.applied_credits) : null,
          transcribed: row.transcribed_credits != null ? Number(row.transcribed_credits) : null,
          appliedInPlan: row.applied_in_plan != null ? Number(row.applied_in_plan) : null,
          transcribedSV: row.transcribed_student_view != null ? Number(row.transcribed_student_view) : null,
          withheld: Array.isArray(row.withheld) ? row.withheld : [],
        };
      });
    }

    return {
      asOf: loadRows[0]?.loaded_at ? String(loadRows[0].loaded_at).slice(0, 10) : null,
      collegesWithData: summary.length,
      statewide: st,
      goal2: Array.from(g2map.values()).sort((a, b) => b.rows - a.rows),
      college,
      collegeAsked: collegeName,
      collegeHasNoRow,
      roster,
    };
  }
}

function fmtN(n: any): string {
  if (n == null) return "not published";
  return Math.round(n).toLocaleString("en-US");
}

/**
 * Route CRED-STD — the ASCCC statewide credit recommendation for a credential.
 *
 * Sierra's only credential source used to be chatbox_exhibits: the RAW freehand
 * titles colleges typed into MAP. Asked "what colleges articulate POST?" it
 * matched the literal string and found 20 colleges; the curated canonical record
 * folds 16 variants — including "Peace Officer Standardized Training Academy",
 * which contains no "POST" — and knows 32 adopters. chatbox_credentials is that
 * record, and search_statewide_recommendations() is its CRED-STD lens.
 *
 * TWO-WORD PAIRS ARE ESSENTIAL, not a nicety. Credential names are overwhelmingly
 * multi-word ("peace officer", "real estate", "medical assistant") and the single
 * tokens are useless on their own — "peace" and "officer" separately match
 * nothing a person meant. We probe pairs FIRST for that reason.
 */
// PHRASE SYNONYMS RIDE ALONG AS PROBES (2026-09-18, S273). The curated names use
// the long form — "Acute Care Nursing Assistant", "Licensed Vocational Nurse
// (LVN) License" — and a student writes "cna" and "lvn". The synonym families
// bridge the two, and a PHRASE from a family is precise where a single-token
// synonym ("health", "clinical") would drag in neighbors. Measured live:
// search_credentials_any('cna') returns the CNA certification and Cisco's CCNA;
// ('nursing assistant') returns Acute Care Nursing Assistant — the one
// CNA-to-LVN precedent in MAP (Chaffey, 6 units in NURVN 414 Vocational Nursing
// Foundations) — which the raw probes never asked for.
function phraseSynonymProbes(kws: Array<string>): Array<string> {
  return expandWithSynonyms(kws).filter((t) => /\s/.test(t));
}

// A SUBSTRING INSIDE A WORD IS NOT A MATCH ON THE WORD (2026-09-18, S274).
// search_statewide_recommendations and search_credentials_any match tier 3 by
// `title LIKE '%needle%'` and tier 4 by the same test on a college-entered
// variant, so "cna" matched Cisco Certified Network Associate (CCNA) at tier 3
// — the "cna" inside "ccna". And because a statewide hit used to switch the
// local route off, that one false friend hid the CNA credentials, the LVN
// license credentials and the only CNA-to-LVN precedent in MAP (Chaffey, 6
// units in NURVN 414) on Sam's Orange County question. Same family as
// `practical:*` becoming 'practic':* (methodology-a-prefix-match-on-a-stem-is-
// not-a-match-on-the-word). A substring hit is kept only when the probe appears
// as a WHOLE WORD in the text that matched: the title at tier 3, the matching
// variant at tier 4. Exact hits (tiers 1–2) and fuzzy tiers are untouched, and
// a tier-4 row that does not say which variant matched cannot be judged, so it
// is kept — dropping it would re-create the false zero this route exists to end.
function isFalseFriend(asked: string, row: any): boolean {
  const tier = Number(row?.match_tier);
  if (tier !== 3 && tier !== 4) return false;
  if (tier === 4 && !row.matched_via) return false;
  const hay = String(tier === 3 ? row.unified_title || "" : row.matched_via || "");
  const needle = String(asked || "").trim().toLowerCase();
  if (!needle) return false;
  const esc = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return !new RegExp("(^|[^a-z0-9])" + esc + "($|[^a-z0-9])", "i").test(hay);
}

async function fetchStatewideRecommendations(query: string, sb: any): Promise<any[] | null> {
  const kws = extractTopicKeywords(query);
  if (kws.length === 0) return null;

  // Adjacent pairs first (longest, most specific), then singles. Capped so a
  // rambling question cannot fan out into a dozen round-trips.
  const probes: string[] = [];
  for (let i = 0; i < kws.length - 1 && probes.length < 4; i++) {
    if (kws[i] !== kws[i + 1]) probes.push(`${kws[i]} ${kws[i + 1]}`);
  }
  for (const k of kws.slice(0, 4)) if (!probes.includes(k)) probes.push(k);
  for (const p of phraseSynonymProbes(kws)) if (!probes.includes(p)) probes.push(p);

  const byTitle = new Map<string, any>();
  for (const asked of probes.slice(0, 10)) {
    const { data, error } = await sb.rpc("search_statewide_recommendations", {
      asked, result_limit: 4,
    });
    if (error || !data) continue;
    for (const r of data) {
      if (isFalseFriend(asked, r)) continue;
      const prev = byTitle.get(r.unified_title);
      // Keep the STRONGEST evidence across probes: a pair matching at tier 3
      // beats a single token matching at tier 4 for the same credential.
      if (!prev || r.match_tier < prev.match_tier) byTitle.set(r.unified_title, { ...r, asked });
    }
  }
  if (byTitle.size === 0) return null;
  return [...byTitle.values()]
    .sort((a, b) => a.match_tier - b.match_tier || b.n_adopters - a.n_adopters)
    .slice(0, 5);
}

/**
 * The honest fallback. Zero statewide hits is a RESULT, not a failure: it means
 * ASCCC has not adopted a statewide recommendation for that credential. Saying
 * whether the credential exists LOCALLY is what turns "I don't know" into
 * something useful — and it is what stops the model reaching for a neighbouring
 * credential to avoid an empty answer.
 */
async function fetchAnyCredentials(query: string, sb: any): Promise<any[] | null> {
  const kws = extractTopicKeywords(query);
  if (kws.length === 0) return null;
  // WIDENED to 4/4/8 to match the statewide route (2026-08-13). At 3/3/6 this —
  // the ONLY route that reaches LOCAL credentials — had the narrowest probe
  // budget of the three, and dropped content tokens past the third keyword.
  // Measured on Sam's question, "I have a journey worker license as Iron and
  // Steel worker": keywords are [journey, worker, license, iron, steel, worker],
  // so the probes were [journey worker, worker license, license iron, journey,
  // worker, license] and "iron" was NEVER asked — while search_credentials_any
  // ('iron') returns 25 rows. The subject of the sentence fell off the end.
  const probes: string[] = [];
  for (let i = 0; i < kws.length - 1 && probes.length < 4; i++) {
    if (kws[i] !== kws[i + 1]) probes.push(`${kws[i]} ${kws[i + 1]}`);
  }
  for (const k of kws.slice(0, 4)) if (!probes.includes(k)) probes.push(k);
  for (const p of phraseSynonymProbes(kws)) if (!probes.includes(p)) probes.push(p);

  const byTitle = new Map<string, any>();
  for (const asked of probes.slice(0, 10)) {
    const { data, error } = await sb.rpc("search_credentials_any", { asked, result_limit: 3 });
    if (error || !data) continue;
    for (const r of data) {
      if (isFalseFriend(asked, r)) continue;
      const prev = byTitle.get(r.unified_title);
      if (!prev || r.match_tier < prev.match_tier) byTitle.set(r.unified_title, r);
    }
  }
  if (byTitle.size === 0) return null;
  // AN ARTICULATED CREDENTIAL OUTRANKS A CATALOG ENTRY NOBODY HAS ADOPTED,
  // whatever the match tier (2026-09-18, S274): an adopter is the precedent a
  // student can point to at a college that has not granted it. Measured on the
  // Orange County probes: Acute Care Nursing Assistant — the one CNA-to-LVN
  // precedent in MAP (Chaffey, 6 units in NURVN 414) — matched at tier 4 behind
  // four tier-3 hits and a cap of four, so the v69 candidate told the student
  // no college had articulated it. Adopted first, then tier, then adopters;
  // six kept, not four. The statewide route keeps its own order: every row it
  // returns is a published standard whether or not anyone has adopted it yet.
  return [...byTitle.values()]
    .sort((a, b) => ((b.n_adopters > 0 ? 1 : 0) - (a.n_adopters > 0 ? 1 : 0))
      || a.match_tier - b.match_tier || b.n_adopters - a.n_adopters)
    .slice(0, 6);
}

/**
 * Route COLLEGE-CRED — "what CPL can I get HERE?", answered from the CURATED
 * credential names rather than the raw titles colleges typed into MAP.
 *
 * THE FALSE ABSENCE THIS EXISTS TO END. Sam asked twice, once AFTER v42:
 * "I have a journey worker license as Iron and Steel worker. What CPL can I get
 * here?" — and was told there was nothing. Cerritos has THIRTEEN ironworker
 * credentials. The raw corpus calls them "FIW Orientation" and "IW- Mixed Base",
 * which contain no substring of "iron", so the college-scoped topic route
 * returned 0 and there was no other college-scoped route to fall back to.
 *
 * The curated layer knew the whole time: ten are named "Ironworker
 * Apprenticeship — …" and three more carry the issuer "Field Ironworkers
 * Local 416". A topic search over RAW titles and a topic search over CURATED
 * names are different questions, and the raw one must never be the only one
 * asked of a named college.
 */
async function fetchCollegeCredentials(
  query: string,
  college: string | null,
  sb: any,
): Promise<any[] | null> {
  if (!college) return null;
  const kws = extractTopicKeywords(query);
  if (kws.length === 0) return null;
  const probes: string[] = [];
  for (let i = 0; i < kws.length - 1 && probes.length < 4; i++) {
    if (kws[i] !== kws[i + 1]) probes.push(`${kws[i]} ${kws[i + 1]}`);
  }
  for (const k of kws.slice(0, 4)) if (!probes.includes(k)) probes.push(k);
  for (const p of phraseSynonymProbes(kws)) if (!probes.includes(p)) probes.push(p);

  const byTitle = new Map<string, any>();
  for (const asked of probes.slice(0, 10)) {
    const { data, error } = await sb.rpc("search_college_credentials", {
      asked, college, result_limit: 8,
    });
    if (error || !data) continue;
    for (const r of data) {
      if (isFalseFriend(asked, r)) continue;
      const prev = byTitle.get(r.unified_title);
      if (!prev || r.match_tier < prev.match_tier) byTitle.set(r.unified_title, r);
    }
  }
  if (byTitle.size === 0) return null;
  return [...byTitle.values()]
    .sort((a, b) => a.match_tier - b.match_tier ||
      a.unified_title.localeCompare(b.unified_title))
    .slice(0, 10);
}

// `recs` (v45) is the batched credit-recommendation map. OPTIONAL, and the
// credential names must render without it — see the caller, where this section is
// appended outside the enrichment try/catch on purpose.
//
// WHY THE LINES WERE ADDED (Sam, 2026-08-13, sierra_feedback 7e76cdeb).
// He asked the ironworker question a THIRD time, after v44 had already ended the
// false zero, and rated it DOWN with a different complaint than before:
// "You should have provided a list of courses I could get credit for and the
// industry certificates or licenses needed". He was right — this section listed
// credential NAMES and nothing else, so a student was told Cerritos awards CPL
// for "Ironworker Apprenticeship — General Rigging" and never learned that it is
// worth IWAP 40.09, 2 hours. The recommendations were already in
// chatbox_credential_recs; every one of the ironworker credentials carries a
// line. This route simply never asked for them, while the statewide, volume and
// adoption routes all did.
function buildCollegeCredentialContext(
  rows: any[] | null, college: string, recs?: Map<string, any> | null,
): string {
  if (!rows || rows.length === 0) return "";
  let out = `\n\n--- ${college.toUpperCase()} ALREADY AWARDS CPL FOR THESE (curated credential names) ---\n`;
  out += `These are ${college}'s OWN articulated credentials matching the question, read from the `
      + `curated catalogue rather than the freehand titles the college typed into MAP. State them `
      + `as established fact — this college awards credit for these today.\n`;
  out += `ANSWER WITH BOTH HALVES: name the CREDENTIAL (the certificate, licence or apprenticeship `
      + `stage the person needs to hold) AND the COURSES it converts into, with units, exactly as `
      + `listed beneath it. A visitor who is told only that "the college awards CPL for this" still `
      + `does not know what they would get. Where a credential below has no course lines, say the `
      + `college awards credit for it and that the specific course award is set at review — never `
      + `invent a course, and never drop the credential for lacking one.\n`;
  for (const r of rows) {
    out += `- ${r.unified_title}`;
    if (r.issuer) out += ` (issued by ${r.issuer})`;
    if (r.statewide) out += ` [statewide standard]`;
    out += `\n`;
    // Tier 5+ means the TITLE did not match — the issuer or the search text did.
    // Saying so keeps the model from claiming the college named it this way.
    if (r.match_tier >= 5) {
      out += `    (matched through the awarding body, not the credential's own title)\n`;
    }
    // Same renderer as every other credential route — deliberately not a local
    // variant, so the statewide/local distinction, the C-ID handling and the
    // repeated-C-ID note cannot drift between routes.
    if (recs) out += renderRecLines(recs.get(r.unified_title), "    ");
  }
  out += `⚠ The raw exhibit titles for these may be ABBREVIATED beyond recognition — Cerritos's `
      + `ironworker exhibits are literally recorded as "FIW Orientation" and "IW- Mixed Base". So a `
      + `topic search that finds nothing is NOT evidence the college lacks that CPL, and you must `
      + `never say a college has none of something when this section lists it.\n`;
  return out;
}

/**
 * Route CRED-VOLUME — how many students actually hold credit for a credential.
 *
 * This is the route that was missing when Sierra was asked "how many students
 * statewide are eligible for credit for a CompTIA cert, and for which certs?"
 * It answered that no statewide recommendation had been adopted (MAP holds TEN
 * for CompTIA) and then listed certs from general world knowledge. The listed
 * certs happened to be right, which is the most dangerous kind of wrong.
 *
 * Retrieval was never the problem — the credential lookup returns CompTIA
 * correctly. The gap was the one Sierra named honestly: no student numbers.
 *
 * Reuses the CRED-STD probe shape (pairs first, then singles) because credential
 * names are overwhelmingly multi-word.
 */
async function fetchCredentialVolume(query: string, sb: any): Promise<any[] | null> {
  const kws = extractTopicKeywords(query);
  if (kws.length === 0) return null;
  const probes: string[] = [];
  for (let i = 0; i < kws.length - 1 && probes.length < 4; i++) {
    if (kws[i] !== kws[i + 1]) probes.push(`${kws[i]} ${kws[i + 1]}`);
  }
  for (const k of kws.slice(0, 4)) if (!probes.includes(k)) probes.push(k);
  for (const p of phraseSynonymProbes(kws)) if (!probes.includes(p)) probes.push(p);

  const byTitle = new Map<string, any>();
  for (const asked of probes.slice(0, 10)) {
    const { data, error } = await sb.rpc("search_credential_volume", { asked, result_limit: 6 });
    if (error || !data) continue;
    for (const r of data) {
      if (isFalseFriend(asked, r)) continue;
      const prev = byTitle.get(r.unified_title);
      if (!prev || r.match_tier < prev.match_tier) byTitle.set(r.unified_title, r);
    }
  }
  if (byTitle.size === 0) return null;
  // Rank by students because the question is "how many" — but keep rows with no
  // student data, since "21 colleges adopted it and none has student data yet"
  // is a real answer to "which certs?".
  return [...byTitle.values()]
    .sort((a, b) => a.match_tier - b.match_tier ||
      (b.students ?? -1) - (a.students ?? -1) || b.colleges_adopted - a.colleges_adopted)
    .slice(0, 8);
}

/** Route COLLEGE-ADOPT — "what could MY college pick up that peers already run?" */
async function fetchAdoptionOpportunities(college: string | null, sb: any): Promise<any[] | null> {
  if (!college) return null;
  const { data, error } = await sb.rpc("college_adoption_opportunities", {
    college, result_limit: 8,
  });
  if (error || !data || data.length === 0) return null;
  return data;
}

// ── MAP LINKS BLOCK START (S494; lifted by tests/sierra_map_links.test.js) ────────
// The MAP link beside a credential a college could adopt. Sam, 2026-10-26: "the same
// MAP link on every public surface that suggests an adoption"; Open Asks Sheet 134
// (2026-10-27): card 1 "builder" (each link names the college MAP records as the
// exhibit's owner), card 2 "build" (COBI first, tracker #2488; Sierra second, here).
// The index is the tracker's kb/reference/map_cpl_opportunities_verified.json, written
// by kb/_verify_map_exhibit_links.py: by_title (common title to the exhibit IDs MAP
// lists) and found (ID to its builder). One link per building college, its first ID,
// at most MAP_LINKS_MAX, opening MAP's CPL Opportunities page searched for that ID
// (?Exhibit=, Malone, 2026-10-26), where Request Quick Adopt sits. The same rule as
// the tracker's map_links.js, so a COBI panel and Sierra name the same colleges.
const MAP_OPPORTUNITIES_PAGE = "https://cpldashboardcccco.azurewebsites.net/insights/exhibit-courses";
// The exhibit's own Non-Military card (Pedro, 2026-10-28); COBI's map_links.js carries the same.
const MAP_OPPORTUNITIES_VIEW = "&View=Non-Military";
const MAP_LINKS_MAX = 6;

function mapAdoptLinks(idx: any, title: string): any[] {
  if (!idx || !idx.by_title || !idx.found || !title) return [];
  const ids: Array<string> = idx.by_title[title] || [];
  const seen = new Set();
  const out: any[] = [];
  for (const id of ids) {
    const rec = idx.found[String(id).toUpperCase()];
    if (!rec) continue;
    const who = rec.college || String(id);
    if (seen.has(who)) continue;
    seen.add(who);
    out.push({ college: rec.college || "", id: String(id),
      url: MAP_OPPORTUNITIES_PAGE + "?Exhibit=" + encodeURIComponent(String(id)) + MAP_OPPORTUNITIES_VIEW });
  }
  return out;
}

// One context line under a credential, or "" when MAP lists no exhibit of it.
function mapLinksLine(idx: any, title: string, indent = "    "): string {
  const links = mapAdoptLinks(idx, title);
  if (links.length === 0) return "";
  const shown = links.slice(0, MAP_LINKS_MAX)
    .map((l: any) => (l.college || "MAP") + " built " + l.id + ", " + l.url);
  const more = links.length - shown.length;
  return indent + "Request Quick Adopt in MAP, from the exhibit each college built: " + shown.join("; ")
    + (more > 0 ? "; and " + more + " more college" + (more === 1 ? "" : "s") : "") + "\n";
}
// ── MAP LINKS BLOCK END ───────────────────────────────────────────────────────────

// ── PARTLY APPROVED BLOCK START (S881; lifted by tests/sierra_partly_approved.test.js) ──
// A credential the named college already gives CPL for, line by line: what it has approved,
// and the MAP link for each recommended course it has not. Sam, 2026-10-30, on one of her
// answers: "Would have been perfect if it gave the request quick adopt links for courses not
// yet approved". Until this, a link stood only beside a credential the college had not
// adopted at all.
//
// Approved is MAP's own articulated credit line at that college: a row of
// chatbox_peer_articulations (every line, with its course) or the college's own
// chatbox_exhibits row. The two sides compare as credit recommendations, never as course
// titles, and the hours are left out of the comparison: 3 hours and 4 hours in one course
// are one recommendation (Sam, 2026-09-27: units never split an identity).
//
// chatbox_exhibits keeps five credit lines a row, so a longer row is CUT. A cut row never
// proves a line absent: at the named college the credential is left out unless the full list in
// chatbox_peer_articulations is as long; at another college that list finds the line.
const PARTLY_MAX_CREDENTIALS = 3;
const PARTLY_MAX_TITLES = 12;
const PARTLY_MAX_OWN = 6;
const PARTLY_MAX_CHARS = 7000;
const PARTLY_MAX_URL = 3500;
const EXHIBIT_SAMPLE = 5; // chatbox/sync_chatbox_exhibits.py SAMPLE

// "3 hours in Fire Behavior & Combustion" and "4.5 hours in Fire Behavior and Combustion" are one line.
function creditLineKey(s: any): string {
  const roman: Record<string, string> = { i: "1", ii: "2", iii: "3", iv: "4" };
  return String(s || "").toLowerCase().replace(/&/g, " and ")
    .replace(/^\s*[\d.]+(\s*[-\u2013]\s*[\d.]+)?\s*(semester |quarter )?(hours?|units?)\s+(in|of)\s+/, "")
    .replace(/[^a-z0-9+#]+/g, " ").trim()
    .replace(/ (i|ii|iii|iv)$/, (_m: any, r: any) => " " + roman[r]);
}

function exhibitNameKey(s: any): string {
  return String(s || "").trim().toLowerCase();
}

function exhibitRowKeys(row: any): any {
  return new Set((row.sample_credit_recs || []).map((c: any) => creditLineKey(c)).filter(Boolean));
}

function exhibitRowCut(row: any): boolean {
  const n = (row.sample_credit_recs || []).length;
  return n >= EXHIBIT_SAMPLE && Number(row.rec_count || 0) > n;
}

// The college's approved lines on one credential: line key -> { credit, courses }.
function approvedLines(peers: any[], own: any[]): any {
  const out = new Map();
  const add = (credit: any, course: string) => {
    const k = creditLineKey(credit);
    if (!k) return;
    if (!out.has(k)) out.set(k, { credit: String(credit).trim(), courses: [] });
    const e = out.get(k);
    if (course && !e.courses.includes(course)) e.courses.push(course);
  };
  const onFile = new Set();
  for (const r of own) for (const c of r.courses || []) onFile.add(creditKey(c));
  for (const p of peers) {
    const code = `${p.subject || ""} ${p.course_number || ""}`.trim();
    // group_wide: the source names the courses of several colleges together, so a course is this
    // college's only when its own exhibit row carries it.
    const named = code && (p.attribution !== "group_wide" || onFile.has(creditKey(code)));
    add(p.credit_rec, named ? code + (p.course_title ? " " + p.course_title : "") : "");
  }
  for (const r of own) {
    for (const c of r.sample_credit_recs || []) {
      const have = out.get(creditLineKey(c));
      add(c, !have && (r.courses || []).length === 1 ? String(r.courses[0]).trim() : "");
    }
  }
  return out;
}

// The one link for a line: of the exhibits that hold it, statewide ones first where the line is
// statewide, then the one most colleges use. mapAdoptLinks decides what may be linked, so an
// exhibit MAP was not found to list gets none; the college's own exhibit never stands.
function adoptLinkForLine(idx: any, college: string, key: string, statewide: boolean, rows: any[], more: any[]): any {
  const by = new Map();
  for (const r of rows) {
    if (!r.exhibit_id || r.college === college) continue;
    let holds = exhibitRowKeys(r).has(key);
    if (!holds && exhibitRowCut(r)) {
      // The full list of that college's lines names no exhibit, so it speaks only for a college
      // with one exhibit of the credential.
      holds = rows.filter((x: any) => x.college === r.college).length === 1
        && more.some((p: any) => p.college === r.college && creditLineKey(p.credit_rec) === key);
    }
    if (!holds) continue;
    const e = by.get(r.exhibit_id) || { id: r.exhibit_id, n: 0, ccc: false };
    e.n += 1;
    if (r.collaborative_type === "CCC") e.ccc = true;
    by.set(r.exhibit_id, e);
  }
  const ids = [...by.values()].sort((a: any, b: any) =>
    (statewide ? Number(b.ccc) - Number(a.ccc) : 0) || b.n - a.n || (a.id < b.id ? -1 : 1)).map((e: any) => e.id);
  const links = mapAdoptLinks({ found: idx && idx.found, by_title: { line: ids } }, "line");
  return links.find((l: any) => l.college && l.college !== college) || null;
}

// One credential at the named college; null when the college approved none of it or all of it,
// or when its record holds more lines than the two reads returned.
// d = { title, rec, peers (the college's), own (its exhibit rows), rows (every college's), more,
// unread (a limit left some college's exhibits or lines out, so "none was found" is not known) }.
function shapePartlyApproved(d: any, college: string, idx: any): any {
  const approved = approvedLines(d.peers || [], d.own || []);
  if (approved.size === 0 || !d.rec || !Array.isArray(d.rec.recs)) return null;
  const statewide = d.rec.rec_kind === "statewide_authoritative";
  const own = d.own || [];
  if (own.some((r: any) => exhibitRowCut(r))
    && (d.peers || []).length < own.reduce((n: number, r: any) => n + Number(r.rec_count || 0), 0)) return null;
  const used = new Set();
  const lines = d.rec.recs.map((x: any) => {
    const key = creditLineKey(x.credit || x.title);
    const hit = approved.get(key);
    if (hit) used.add(key);
    return {
      label: (x.cid ? `C-ID ${x.cid}, ` : "") + (x.credit || x.title), colleges: x.colleges || null,
      approved: !!hit, courses: hit ? hit.courses : [],
      link: hit ? null : adoptLinkForLine(idx, college, key, statewide, d.rows || [], d.more || []),
      // A college with two cut exhibits of it: its full list holds the line, and names neither.
      unread: !!d.unread || (d.rows || []).some((r: any) => r.college !== college && exhibitRowCut(r)
        && d.rows.filter((x: any) => x.college === r.college).length > 1
        && (d.more || []).some((p: any) => p.college === r.college && creditLineKey(p.credit_rec) === key)),
    };
  });
  if (lines.every((l: any) => l.approved)) return null;
  const ownWording = [...approved.entries()].filter((e: any) => !used.has(e[0])).map((e: any) => e[1]);
  return { title: d.title, statewide, lines, ownWording };
}

function renderPartlyApproved(s: any, college: string): string {
  const named = (c: any) => (c.length ? `, as ${c.slice(0, 3).join("; ")}` : "");
  let out = `\n${s.title} (${s.statewide ? "statewide recommendations" : "no statewide set; the most common local recommendations"}):\n`;
  for (const l of s.lines) {
    const label = l.label + (l.colleges ? ` (${l.colleges} ${l.colleges === 1 ? "college gives" : "colleges give"} this)` : "");
    if (l.approved) out += `  - APPROVED: ${label}${named(l.courses)}\n`;
    else if (l.link) out += `  - NOT YET APPROVED: ${label}. Request Quick Adopt in MAP: ${l.link.college} built ${l.link.id}, ${l.link.url}\n`;
    else if (l.unread) out += `  - NOT YET APPROVED: ${label}. No link was read: not every college's exhibit of this credential was read.\n`;
    else out += `  - NOT YET APPROVED: ${label}. No other college's exhibit with a MAP link was found for this line; no link.\n`;
  }
  if (s.ownWording.length > 0) {
    const more = s.ownWording.length - PARTLY_MAX_OWN;
    out += `  ${college} also approved, in its own wording: `
      + s.ownWording.slice(0, PARTLY_MAX_OWN).map((o: any) => o.credit + named(o.courses)).join(" | ")
      + (more > 0 ? ` | and ${more} more` : "") + "\n";
  }
  return out;
}

// forCollege is fromCollege()'s answer: what a college has yet to approve is for its own people
// (Sam, 2026-12-30), and a student requests credit, never an adoption. Anyone else gets "".
function buildPartlyApprovedContext(shaped: any, college: string | null, forCollege: boolean): string {
  if (!forCollege || !college || !Array.isArray(shaped) || shaped.length === 0) return "";
  let body = "";
  for (const s of shaped) {
    const one = renderPartlyApproved(s, college);
    if (body && body.length + one.length > PARTLY_MAX_CHARS) continue;
    body += one;
  }
  return `\n\n--- APPROVED AND NOT YET APPROVED AT ${college.toUpperCase()}, LINE BY LINE ---\n`
    + `${college} already gives CPL for part of each credential below, by MAP's articulated credit lines.\n` + body
    + `HOW TO USE THIS: when you name one of these credentials, say what ${college} has approved, then list each line not yet `
    + `approved with its link, as a markdown link named for the building college, for example `
    + `[Request Quick Adopt: Saddleback College's exhibit](URL). Use only the URL on that line. An approved line gets no `
    + `link; where a line has none, say only what it says: none was found, or none was read. Request Quick Adopt needs no MAP sign-in and asks `
    + `${college}'s CPL initiator to adopt the exhibit; the college's faculty decide. "Not yet approved" means MAP holds no `
    + `such line at ${college} today, never that the college declined it. Credit approved in the college's own wording may `
    + `already cover a line; say so where the two read alike.\n`;
}
// ── PARTLY APPROVED BLOCK END ─────────────────────────────────────────────────────

/**
 * The rows behind the block above, for a reader at the named college. Lookups on exact
 * keys, all in tables Sierra already reads; `titles` are the credentials the routes
 * matched, the one the question names first. Any failed read returns null and the block is
 * left out: a line is never called "not yet approved" on a read that did not come back.
 */
async function fetchPartlyApproved(college: string, titles: string[], recs: any, idx: any, sb: any): Promise<any> {
  const asked = [...new Set(titles.filter((t: any) => t && recs && recs.has(t)))].slice(0, PARTLY_MAX_TITLES);
  if (!college || !idx || !idx.found || asked.length === 0) return null;
  const peerCols = "unified_title,credit_rec,college,subject,course_number,course_title,attribution";
  const exhibitCols = "college,exhibit_title,exhibit_id,collaborative_type,rec_count,sample_credit_recs,courses";
  const [peers, creds, own] = await Promise.all([
    sb.from("chatbox_peer_articulations").select(peerCols).eq("college", college).in("unified_title", asked).limit(1000),
    sb.from("chatbox_credentials").select("unified_title,raw_variants").in("unified_title", asked),
    sb.from("chatbox_exhibits").select(exhibitCols).eq("college", college).limit(1000),
  ]);
  const bad = [peers, creds, own].find((r: any) => r.error || !r.data);
  if (bad || peers.data.length >= 1000 || own.data.length >= 1000) {
    console.error("partly approved, first read unavailable:", bad && bad.error && bad.error.message);
    return null;
  }
  const names = new Map();
  for (const c of creds.data) names.set(c.unified_title, [...new Set([c.unified_title, ...(c.raw_variants || [])].filter(Boolean))]);
  const held = [];
  for (const title of asked) {
    const keys = new Set((names.get(title) || [title]).map((n: any) => exhibitNameKey(n)));
    const d = {
      title, rec: recs.get(title), keys,
      peers: peers.data.filter((p: any) => p.unified_title === title),
      own: own.data.filter((r: any) => keys.has(exhibitNameKey(r.exhibit_title))),
    };
    // Shaped with no exhibits yet: null when the college approved none of it or all of it.
    if (shapePartlyApproved(d, college, idx)) held.push(d);
    if (held.length === PARTLY_MAX_CREDENTIALS) break;
  }
  if (held.length === 0) return null;
  // A name with a double quote breaks PostgREST's in-list (4 of MAP's exhibit titles); it is left out,
  // and its credential is marked unread.
  const wanted = [...new Set(held.flatMap((d: any) => names.get(d.title) || [d.title]))].filter((n: any) => !String(n).includes('"'));
  // In parts of PARTLY_MAX_URL: one AP exam goes by 56 names, and a request line has a limit.
  const parts: any[] = [[]];
  let size = 0;
  for (const n of wanted) {
    const add = encodeURIComponent(String(n)).length + 7;
    if (size + add > PARTLY_MAX_URL && parts[parts.length - 1].length > 0) { parts.push([]); size = 0; }
    parts[parts.length - 1].push(n);
    size += add;
  }
  const reads = await Promise.all(parts.map((p: any) =>
    sb.from("chatbox_exhibits").select(exhibitCols).in("exhibit_title", p).limit(1000)));
  const lost = reads.find((r: any) => r.error || !r.data);
  if (lost) {
    console.error("partly approved, exhibits unavailable:", lost.error && lost.error.message);
    return null;
  }
  const exhibits = reads.flatMap((r: any) => r.data);
  const full = reads.some((r: any) => r.data.length >= 1000);
  const withRows = held.map((d: any) => ({ ...d, rows: exhibits.filter((r: any) => d.keys.has(exhibitNameKey(r.exhibit_title))),
    unread: full || (names.get(d.title) || [d.title]).some((n: any) => String(n).includes('"')) }));
  let shaped = withRows.map((d: any) => shapePartlyApproved(d, college, idx));
  // A line with no link, and a cut row that may hold it: read that college's full list once.
  const short = withRows.filter((_d: any, i: number) => shaped[i].lines.some((l: any) => !l.approved && !l.link));
  const cutOf = (d: any) => d.rows.filter((r: any) => r.college !== college && exhibitRowCut(r)).map((r: any) => r.college);
  const cutAt = [...new Set(short.flatMap((d: any) => cutOf(d)))];
  if (cutAt.length > 0) {
    const more = await sb.from("chatbox_peer_articulations").select(peerCols)
      .in("unified_title", short.map((d: any) => d.title)).in("college", cutAt.slice(0, 40)).limit(1000);
    if (more.error || !more.data) {
      console.error("partly approved, peer lines unavailable:", more.error && more.error.message);
      return null;
    }
    const past = cutAt.slice(40);
    shaped = withRows.map((d: any) => shapePartlyApproved({
      ...d, more: more.data.filter((p: any) => p.unified_title === d.title),
      unread: d.unread || more.data.length >= 1000 || cutOf(d).some((c: any) => past.includes(c)),
    }, college, idx));
  }
  return shaped;
}

/**
 * THE FULL CREDIT-RECOMMENDATION SET — chatbox_credential_recs, 2,205 rows.
 *
 * Until this existed, every credential route printed `ccc_rec`: ONE string,
 * the modal credit recommendation across a credential's articulation rows. For
 * POST Basic Academy that is "3 hours in Criminal Investigation", so Sierra
 * named ONE course when the statewide set is TEN lines. The Fact Sheet has
 * carried all ten publicly the whole time — a publish gap, never a build gap.
 *
 * Batched deliberately: the titles come from whatever route already matched, so
 * there is exactly one round-trip no matter how many routes fired, and no
 * second matcher that could drift from the first and attach recommendations to
 * a credential Sierra did not name.
 */
async function fetchCredentialRecs(titles: string[], sb: any): Promise<Map<string, any>> {
  const out = new Map<string, any>();
  const uniq = [...new Set(titles.filter(Boolean))];
  if (uniq.length === 0) return out;
  const { data, error } = await sb.rpc("credential_recs_for_titles", { titles: uniq });
  if (error || !data) return out;
  for (const r of data) out.set(r.unified_title, r);
  return out;
}

// How many adopter names to print before summarising. A capped list must never
// read as a census, so past this we print the count alongside (see ADOPTER_CAP
// handling in buildCredentialContext).
const ADOPTER_CAP = 12;

/**
 * The adopter NAMES — the half Sierra never had (v47).
 *
 * THE FAILURE THIS ENDS. Sam, 2026-08-14, as a civic leader: "Our teens earned
 * an AWS D1.1 welding certificate with a practical test. Where can they get
 * college credit for it?" Sierra named Victor Valley and Orange Coast and told
 * him to go ASK whether they had adopted it. Bakersfield, Barstow, Orange Coast
 * and Santa Ana have all articulated AWS D1.1 SMAW — she never listed them, and
 * Victor Valley is not an adopter at all: it merely teaches welding.
 *
 * She was not disobeying. Every credential RPC reduces the array to a count —
 * `cardinality(c.adopter_colleges)::integer` — so the prompt said "Colleges that
 * have ADOPTED it: 4" and the four names did not exist anywhere in her context.
 * A team-guidance rule telling her to list them (written 13:33, tested 14:49)
 * could not be obeyed. **The data was curated, present and nightly-synced; the
 * consumer simply never read it** — the same shape as the statewide flag and
 * the `ccc_rec` retrieval gate before it.
 *
 * Keyed on titles ALREADY matched, so this is a lookup and not a second matcher
 * that can drift from the first — the reason it is a batched exact-key select
 * rather than another search RPC. Fails soft: no names is the status quo ante,
 * which is degraded but never wrong.
 */
async function fetchCredentialAdopters(titles: string[], sb: any): Promise<Map<string, AdopterRef[]>> {
  const out = new Map<string, AdopterRef[]>();
  const uniq = [...new Set(titles.filter(Boolean))];
  if (uniq.length === 0) return out;
  try {
    const { data, error } = await sb
      .from("chatbox_credentials")
      .select("unified_title, adopter_colleges")
      .in("unified_title", uniq);
    if (error || !data) return out;

    // NAMES FIRST, with url deliberately null. The landing pages below are
    // enrichment ON TOP of a complete answer — populating the map here means a
    // failure of the URL lookup degrades links, and can never DROP an adopter.
    // Same discipline as the credit-rec lines in #1165: a credential with no
    // line is still NAMED, because dropping it re-creates the false zero.
    const names = new Set<string>();
    for (const r of data) {
      if (Array.isArray(r.adopter_colleges) && r.adopter_colleges.length > 0) {
        out.set(r.unified_title, r.adopter_colleges.map((n: string) => ({ name: n, url: null })));
        for (const n of r.adopter_colleges) names.add(n);
      }
    }

    // Landing pages, batched over the union of adopters — one round trip for the
    // whole answer, not one per credential. Exact-key: measured 2026-08-14, all
    // 86 distinct adopter names match chatbox_college_profiles.college exactly
    // (both derive from the same MAP pipeline), and all 86 carry a URL. A name
    // that ever drifts simply resolves to null, which renders as "no landing
    // page on file" — the fail-safe the STATEWIDE_RULE already mandates
    // ("name the college without a link rather than guessing one").
    if (names.size > 0) {
      try {
        const { data: profs } = await sb
          .from("chatbox_college_profiles")
          .select("college, landing_page_url")
          .in("college", [...names]);
        const urls = new Map<string, string | null>(
          (profs || []).map((p: any) => [p.college, p.landing_page_url || null]),
        );
        for (const refs of out.values()) {
          for (const ref of refs) ref.url = urls.get(ref.name) || null;
        }
      } catch { /* names survive without their links — see above */ }
    }
  } catch { /* enrichment only — see doc comment */ }
  return out;
}

/**
 * Route ALIGN — "which of MY courses should I articulate against this, and how
 * did other colleges do it?"
 *
 * Sam, 2026-08-13: "I would want her to recommend the most aligned Cerritos
 * welding courses to be articulated so the faculty don't have to guess, and
 * have a link or access to the other college articulations for this same
 * welding certificate."
 *
 * One RPC returns BOTH signals, discriminated by row_kind, because they answer
 * different questions and neither is sufficient alone. Only fires when a
 * credential AND a college are both in play — "which of my courses" is
 * meaningless without a subject.
 */
async function fetchAlignment(
  credential: string | null,
  college: string | null,
  sb: any,
): Promise<any[] | null> {
  if (!credential || !college) return null;
  const { data, error } = await sb.rpc("credential_alignment_for_college", {
    credential, college, per_rec: 3,
  });
  if (error || !data || data.length === 0) return null;
  return data;
}

/**
 * THE PROPOSAL AND THE EVIDENCE, NEVER MERGED.
 *
 * `peer` rows are FACT — a college really did articulate that course against
 * that recommendation. `candidate` rows are a PROPOSAL computed from title
 * similarity, and title similarity is systematically blind to the broader-course
 * pattern (Santa Ana articulated `WELD 240 Structural Welding SMAW` against an
 * FCAW recommendation). Printing them in one list would let the model present a
 * guess with the authority of a precedent.
 *
 * `attribution: group_wide` means the source repeated ONE college list across
 * every course in the articulation, so we know which colleges articulated and
 * which courses were used but not which used which. Those are phrased as a
 * group, never as an attribution — sending a welding instructor to a peer that
 * never taught that course is the same failure as inventing an articulation.
 */
function buildAlignmentContext(rows: any[] | null, credential: string, college: string): string {
  if (!rows || rows.length === 0) return "";
  // No non-null assertions here: the test harness lifts this function out of the
  // .ts and strips type annotations, and `!` is indistinguishable from the JS
  // operator to a regex stripper. Reading the entry into a local is clearer
  // anyway.
  const byRec = new Map<string, { peers: any[]; cands: any[]; recCourse: string }>();
  for (const r of rows) {
    const k = r.credit_rec || "";
    let g = byRec.get(k);
    if (!g) {
      g = { peers: [], cands: [], recCourse: r.rec_course || k };
      byRec.set(k, g);
    }
    (r.row_kind === "peer" ? g.peers : g.cands).push(r);
  }

  let out = `\n\n--- ARTICULATING ${credential.toUpperCase()} AT ${college.toUpperCase()} ---\n`;
  out += `For each credit recommendation: ${college}'s own closest-matching courses, and how `
      + `other colleges articulated the SAME recommendation.\n`;

  for (const [rec, g] of byRec) {
    out += `\nRECOMMENDATION: ${rec}\n`;

    if (g.cands.length > 0) {
      // THE LADDER, and each rung is a different STRENGTH of evidence — say
      // which one a row came from. A C-ID match means the statewide course
      // identity already establishes the equivalence; a title match is strong
      // but lexical; "closest available" is a judgement call and must read as
      // one. Sam, 2026-08-13: C-ID first, then titles, then most aligned as a
      // last resort, qualified as our best judgement from the data we hold.
      const kind = g.cands[0]?.match_kind || "aligned";
      if (kind === "c_id") {
        out += `  ${college} ALREADY TEACHES A COURSE CARRYING THIS RECOMMENDATION'S C-ID `
            + `— the strongest match there is, because C-ID is the statewide course-identity `
            + `standard and the equivalence is therefore already established:\n`;
      } else if (kind === "title") {
        out += `  ${college}'s matching course by TITLE (no C-ID on either side to confirm it, `
            + `so faculty confirm the content):\n`;
      } else {
        out += `  No C-ID or title match at ${college}. CLOSEST AVAILABLE by wording — `
            + `these are a best judgement from the data we hold, not a determination, `
            + `and faculty should expect to reject some:\n`;
      }
      for (const c of g.cands) {
        out += `    - ${c.subject} ${c.course_number} — ${c.course_title}`;
        if (c.units != null) out += ` (${c.units} units)`;
        if (c.match_kind === "c_id" && c.course_cid) out += ` [C-ID ${c.course_cid}]`;
        out += `\n`;
        if (c.cid_title_divergent) {
          out += `      ⚠ The C-ID agrees but the NAMES do not. Say so plainly and let faculty `
              + `judge it — do NOT quietly drop the row and do NOT assert the courses are `
              + `equivalent. In this credential's data one C-ID is known to appear on two `
              + `different recommendation lines, which is an open question MAP has not settled.\n`;
        }
      }
    } else {
      // Sam, 2026-08-13: "when there is no match it would be helpful to show the
      // closest match you could find... unless if obviously wrong."
      //
      // The closest TRUE thing is the peer list below, not a nearest-by-wording
      // course. A recommendation reaches this branch only when NO course at this
      // college shares even one subject word with it — the scorer already returns
      // the best content match whenever one exists — so anything named here would
      // be a spelling coincidence. Measured: proposing one gave "Introduction to
      // Automotive Electrical" for POST's "Introduction to Policing".
      out += `  No ${college} course shares subject-matter wording with this recommendation. `
          + `Say that plainly and do NOT reach for the nearest-sounding course — a wrong `
          + `suggestion here costs more than an honest gap. Point instead at the peer courses `
          + `below as the concrete thing to look for: this college may well teach the same `
          + `content under a different name, and the peers show what that content is called `
          + `elsewhere.\n`;
    }

    if (g.peers.length > 0) {
      const exact = g.peers.filter((p) => p.attribution !== "group_wide");
      const group = g.peers.filter((p) => p.attribution === "group_wide");
      if (exact.length > 0) {
        // NEVER let a capped list read as a complete one. The RPC bounds peers
        // per recommendation (POST x Cerritos returned 3,807 peer rows before it
        // did, burying the candidates), and `peer_total` is what it actually
        // holds. Stating "9 of 261" is the difference between a sample and a
        // census — the silent-cap failure this repo keeps rediscovering.
        const shown = exact.length + group.length;
        const total = g.peers[0] && g.peers[0].peer_total;
        out += `  Colleges that ALREADY articulate this recommendation, and the course each used`;
        if (total && total > shown) {
          out += ` — showing ${shown} of ${total} articulated course entries, so say "for example" `
              + `or "among others" and never present this as the full list`;
        }
        out += `:\n`;
        for (const p of exact) {
          out += `    - ${p.college_name}: ${p.subject} ${p.course_number} — ${p.course_title}\n`;
        }
      }
      if (group.length > 0) {
        const cols = [...new Set(group.map((p) => p.college_name))];
        const courses = [...new Set(group.map((p) => `${p.subject} ${p.course_number} — ${p.course_title}`))];
        out += `  Also articulated by ${cols.join(", ")} using courses such as `
            + `${courses.join("; ")} — our source does not record which college used which, `
            + `so name them as a group and do NOT pair a college to a course here.\n`;
      }
    } else {
      out += `  No college has articulated this recommendation yet — this college would be first.\n`;
    }
  }
  return out;
}

/**
 * Render one credential's recommendation lines.
 *
 * LEAD WITH THE LIST, NEVER A COUNT. POST carries AJ 110 on two different lines
 * ("Intro to Administration of Justice" and "Physical Training and Health
 * Education"), so it has 10 lines, 9 of them carrying a C-ID, but only 8
 * DISTINCT C-IDs. Any single number is therefore contestable and a bare count
 * invites the model to state the one that happens to be wrong. Sam's ruling on
 * the repeat: "AJ 110 may be C-ID and it is Elective" — it is FLAGGED, never
 * auto-resolved, because resolving it is a curriculum judgement and not ours.
 *
 * Two row shapes, one per rec_kind:
 *   statewide_authoritative — {cid, title, units, credit}, from the Fact Sheet
 *                             builder, so Sierra cannot drift from the public
 *                             document.
 *   local_modal             — {cid, credit, colleges, example_course}, the most
 *                             common local awards with the college count behind
 *                             each, which is what makes them weighable.
 */
function renderRecLines(rec: any, indent = "  "): string {
  if (!rec || !Array.isArray(rec.recs) || rec.recs.length === 0) return "";
  const statewide = rec.rec_kind === "statewide_authoritative";
  let out = "";

  if (statewide) {
    out += `${indent}STATEWIDE CREDIT RECOMMENDATIONS — the full set, ${rec.n_recs} line(s). `
        + `LIST THESE; do not summarise them as a number:\n`;
  } else {
    out += `${indent}CREDIT RECOMMENDATIONS AT ADOPTING COLLEGES — no statewide set exists for this `
        + `credential, so these are the most common LOCAL awards (${rec.n_recs} line(s)), with the `
        + `number of colleges behind each:\n`;
  }

  for (const line of rec.recs) {
    const label = line.title || line.credit || "(unnamed)";
    out += `${indent}  • `;
    out += line.cid ? `C-ID ${line.cid} — ` : (statewide ? `(no C-ID, elective) — ` : "");
    out += label;
    if (line.units) out += ` — ${line.units} unit(s)`;
    if (line.title && line.credit && line.credit !== line.title) out += ` [${line.credit}]`;
    if (line.colleges) out += ` — ${line.colleges} college(s) award this`;
    if (line.example_course) out += ` (e.g. ${line.example_course})`;
    out += `\n`;
  }

  if (statewide && Array.isArray(rec.cid_repeats) && rec.cid_repeats.length > 0) {
    out += `${indent}NOTE — ${rec.cid_repeats.join(", ")} appears on more than one line above. `
        + `That is why the counts differ: ${rec.n_recs} recommendation lines, ${rec.n_cid_lines} `
        + `carrying a C-ID, ${rec.n_cid_recs} DISTINCT C-IDs. Report the lines exactly as listed and `
        + `mention the repeat if you give a count at all. Do NOT silently merge the lines or pick one `
        + `count as the true one — whether that repeat is an error is a curriculum question MAP has `
        + `not settled.\n`;
  }
  return out;
}

/**
 * THE FLOOR TRAVELS WITH THE NUMBER. Only ~4% of student rows can be named at
 * all (the exhibit corpus covers 59 of MAP's 123 colleges), so every count here
 * is a floor. Emitting `students` without `colleges_adopted` would let the model
 * state a floor as a system total — the same failure as reading "not in this
 * dataset" as zero. So the two are printed on the same line, always.
 */
function buildVolumeContext(
  vol: any[] | null,
  adopt: any[] | null,
  college: string | null,
  recs?: Map<string, any>,
  mapIdx?: any,
): string {
  if ((!vol || vol.length === 0) && (!adopt || adopt.length === 0)) return "";
  let out = `\n\n--- STUDENT VOLUME BY CREDENTIAL (measured from MAP student records) ---\n`;

  if (vol && vol.length > 0) {
    for (const r of vol) {
      out += `- ${r.unified_title}`;
      if (r.statewide) out += ` [statewide recommendation]`;
      out += `\n`;
      if (r.students != null) {
        out += `  Students with this credit: AT LEAST ${r.students}, across ${r.colleges_with_student_data} college(s)\n`;
        if (r.potential_units != null) {
          out += `  Units: ${r.potential_units} recommended`;
          if (r.applied_units != null) out += `, ${r.applied_units} already applied to a record`;
          out += `\n`;
        }
        if (r.rows_needs_action) out += `  Recommendations still at "Needs Action": ${r.rows_needs_action}\n`;
      } else if (r.students_suppressed) {
        out += `  Students with this credit: FEWER THAN 10 — report it exactly that way, never an exact number and never an estimate.\n`;
      } else {
        out += `  No student records carry this credential yet.\n`;
      }
      out += `  Colleges that have ADOPTED it: ${r.colleges_adopted}`
          + ` (we can see student data at ${r.colleges_with_student_data} of them)\n`;
    }
    out += `\nHOW TO STATE THESE: the student counts are FLOORS, not totals. We can name a credential `
        + `for only about 4% of student records, because the exhibit corpus covers 59 of MAP's 123 `
        + `colleges. Always give the count WITH its coverage — "at least N students across X colleges; `
        + `Y colleges have adopted it, so the real figure is higher." A college we cannot see is a `
        + `BLIND SPOT, never a zero.\n`;
  }

  if (adopt && adopt.length > 0) {
    const who = college ? college.toUpperCase() : "THIS COLLEGE";
    // TWO BANDS, TWO DIFFERENT CLAIMS — never merge them into one list. Saying
    // "N peers already articulate it" about a credential with zero adopters
    // fabricates a route, which is the failure the catalogue loader guards
    // against by keeping adopter_colleges and potential_colleges disjoint.
    const peerBand = adopt.filter((r) => r.band !== "ready_to_adopt");
    const readyBand = adopt.filter((r) => r.band === "ready_to_adopt");
    // Called only when the index came back, so a caller with no index (and a test
    // bundle without the MAP LINKS block) never reaches mapLinksLine.
    const mapLine = (t: string) => (mapIdx ? mapLinksLine(mapIdx, t) : "");
    let mapLinked = false;

    if (peerBand.length > 0) {
      out += `\nWHAT ${who} COULD ADOPT — already running at peer colleges `
          + `(peers teach the course and have articulated it; this college has not):\n`;
      for (const r of peerBand) {
        out += `- ${r.unified_title}`;
        if (r.statewide) out += ` [statewide standard — adoptable as-is]`;
        out += ` — ${r.peers_already_adopted} peer college(s) already articulate it\n`;
        const lines = renderRecLines(recs?.get(r.unified_title), "    ");
        if (lines) out += lines;
        else if (r.ccc_rec) out += `    Statewide recommendation: ${r.ccc_rec}\n`;
        const ml = mapLine(r.unified_title);
        if (ml) { out += ml; mapLinked = true; }
      }
    }

    if (readyBand.length > 0) {
      out += `\nREADY TO ADOPT — statewide standards NO college has taken up yet:\n`;
      for (const r of readyBand) {
        out += `- ${r.unified_title}`;
        if (r.issuer) out += ` (issued by ${r.issuer})`;
        out += `\n`;
        const lines = renderRecLines(recs?.get(r.unified_title), "    ");
        if (lines) out += lines;
        const ml = mapLine(r.unified_title);
        if (ml) { out += ml; mapLinked = true; }
      }
      out += `These are NOT a lesser tier and their zero adopter count is NOT a quality signal. `
          + `MAP creates statewide exhibits ahead of demand so the credit is ready when a student `
          + `arrives, which means ${who} would be the FIRST to offer them — the credit is already `
          + `defined, so adopting is a local curriculum decision rather than a negotiation. `
          + `Present them as concrete openings, and never imply they were passed over.\n`;
    }

    out += `These are concrete, checkable opportunities — name them specifically rather than `
        + `describing the category.\n`;
    if (mapLinked) {
      out += `MAP LINKS: a "Request Quick Adopt in MAP" line names each college that built an `
          + `exhibit of the credential and the MAP page searched for that exhibit. There, Request Quick Adopt `
          + `needs no MAP sign-in and asks ${college || "the college"}'s CPL initiator to adopt the exhibit; `
          + `Quick Adopt needs a MAP sign-in and starts the approval queue. When you name a credential `
          + `that carries the line, give its links as markdown links named for the building college, `
          + `for example [Saddleback College's exhibit](URL), and say who uses them. Use only the URLs `
          + `on those lines; a credential with no line gets no MAP link.\n`;
    }
  }
  return out;
}

/**
 * Render the adopter names for one credential, or the bare count if we have no
 * names. NAMES FIRST, because "4 colleges have adopted it" is unusable to a
 * person deciding where to send their kid, while four names with landing pages
 * is the answer. Capped at ADOPTER_CAP and the total always shipped alongside,
 * so a truncated list can never read as the whole set.
 */
// `Array<AdopterRef>` rather than `AdopterRef[]` ON PURPOSE — do not "tidy" it.
// This function sits inside the region tests/lib/lift_ts.js evaluates as plain
// JS, and its stripper removes `: Array<...>` (Array is in its generic list)
// but NOT a bare `: SomeCustomType[]`. Widening that stripper to accept any
// identifier is unsafe — it would also eat the `:` in ordinary object literals
// like `{ college: name }` — which is exactly why it allowlists instead.
function renderAdopters(n: number, refs?: Array<AdopterRef>, indent = "  ", local = false): string {
  if (!refs || refs.length === 0) {
    // No names available — say the count, and say plainly that the names are
    // missing rather than letting the model infer they do not exist.
    return `${indent}Colleges that have ADOPTED it: ${n}`
         + ` (names unavailable for this credential — do NOT guess which colleges they are)\n`;
  }
  const shown = refs.slice(0, ADOPTER_CAP);
  const suffix = refs.length > shown.length
    ? ` — showing ${shown.length} of ${refs.length}`
    : ``;
  // ONE PER LINE, name and URL paired. STATEWIDE_RULE asks for a
  // "college | credit | CPL landing page" table; a comma-joined name list gives
  // the model no URL to put in the third column, so it correctly left the cell
  // empty rather than guessing. The pairing has to be unambiguous per row.
  let out = `${indent}Colleges that have ADOPTED it (${refs.length})${suffix}:\n`;
  for (const a of shown) {
    out += `${indent}  - ${a.name}`
        + (a.url
            ? ` — CPL landing page: ${a.url}\n`
            : ` — no CPL landing page on file; name this college WITHOUT a link\n`);
  }
  out += `${indent}^ These colleges have ALREADY articulated this credential. Name them when asked `
       + `where credit can be obtained, even if you do not know where the person is — let them `
       + `decide what is near, and link each college's CPL landing page where one is given above.\n`;
  // The anti-ownership guard is a STATEWIDE claim and must not be pasted onto a
  // local articulation, which genuinely does belong to the college that built it.
  out += local
    ? `${indent}  This is a LOCAL articulation: the credit exists at these colleges specifically. `
      + `Do NOT describe it as a statewide standard other colleges can adopt as-is.\n`
    : `${indent}  They are NOT the owners of the standard; they are the colleges `
      + `that have taken it up so far.\n`;
  return out;
}

function buildCredentialContext(
  statewide: any[] | null,
  any_: any[] | null,
  recs?: Map<string, any>,
  adopters?: Map<string, AdopterRef[]>,
): string {
  if ((!statewide || statewide.length === 0) && (!any_ || any_.length === 0)) return "";
  let out = `\n\n--- CANONICAL CREDENTIAL RECORD (curated names, not the freehand titles colleges typed) ---\n`;

  if (statewide && statewide.length > 0) {
    out += `STATEWIDE credit recommendations (ASCCC Pathways to Credit) matching this question:\n`;
    for (const r of statewide) {
      out += `- ${r.unified_title}`;
      if (r.issuer) out += ` (issued by ${r.issuer})`;
      out += `\n`;
      const full = recs?.get(r.unified_title);
      const lines = renderRecLines(full);
      if (lines) {
        out += lines;
      } else if (r.ccc_rec) {
        // Fallback only. ccc_rec is the modal single line across a credential's
        // articulations — a summary of the record, not the record.
        out += `  Statewide recommendation: ${r.ccc_rec}\n`;
      }
      // ZERO ADOPTERS IS A SHELF ITEM, NOT AN ABSENCE. These credentials were
      // unreachable until 2026-08-13: ccc_rec is derived from adoptions, so a
      // never-adopted exhibit had none, and the CRED-STD gate required one.
      if (r.n_adopters === 0) {
        out += `  Colleges that have ADOPTED it: NONE YET. MAP publishes statewide exhibits `
            + `BEFORE any college takes them up, deliberately, so the credit is ready when a `
            + `student arrives. Present this as an open opportunity — a standard any college can `
            + `adopt as-is — NEVER as the credential being unavailable, unsupported or a dead end.\n`;
      } else {
        out += renderAdopters(r.n_adopters, adopters?.get(r.unified_title));
      }
      if (r.matched_via && r.matched_via !== r.unified_title) {
        out += `  (matched on the college-entered variant "${r.matched_via}")\n`;
      }
    }
    out += `A statewide recommendation is a system-wide standard. Any college can adopt it; `
        + `the adopter count is how many already have, NOT a limit on where it is available.\n`;
  } else {
    out += `NO STATEWIDE RECOMMENDATION matches this question. Say that plainly — do NOT `
        + `substitute a different credential that happens to look similar.\n`;
  }

  if (any_ && any_.length > 0) {
    const locals = any_.filter((r) => !r.statewide);
    if (locals.length > 0) {
      out += `\nIn the credential catalogue but NOT adopted statewide (local articulations only):\n`;
      for (const r of locals) {
        out += `- ${r.unified_title} — ${r.n_adopters} college(s) articulate it locally\n`;
        // The LOCAL branch printed a bare count and no names at all — so a
        // question like "where can my teen get credit for AWS D1.1?" silently
        // dropped Lemoore and Riverside while naming the statewide four. For a
        // local credential the adopters ARE where the credit exists, so the
        // names matter at least as much here. Same batch, already fetched.
        if (r.n_adopters > 0) {
          out += renderAdopters(r.n_adopters, adopters?.get(r.unified_title), "    ", true);
        }
        out += renderRecLines(recs?.get(r.unified_title), "    ");
      }
    }
  }
  return out;
}

function buildCreditContext(cs: any): string {
  if (!cs) return "";
  const s = cs.statewide;
  let out = `\n\n--- CPL CREDIT DISPOSITION (what colleges have ACTED on${cs.asOf ? `, as of ${cs.asOf}` : ""}) ---\n`;
  out += s.real
    ? `Statewide, across ${cs.collegesWithData} colleges with credit data (REAL totals: they include colleges whose own figure shows <10):\n`
    : `Statewide, across ${cs.collegesWithData} colleges with credit data:\n`;
  out += `- Credit recommended but not yet acted on ("Needs Action"): ${fmtN(s.dormant)} units\n`;
  out += `- Of that, ALREADY ARTICULATED and simply waiting on a decision: ${fmtN(s.ready)} units\n`;
  if (s.appliedInPlan != null) {
    out += `- Applied to students' CPL plans: ${fmtN(s.appliedInPlan)} units; transcribed: ${fmtN(s.transcribedSV)} units`;
    out += s.transcribedPct != null ? ` (${s.transcribedPct}%)\n` : `\n`;
    out += `- (MAP's Applied Credits column reads ${fmtN(s.applied)} units because it also counts the articulated credit still waiting at Needs Action. Lead with the plan figure; never add the waiting figure to it.)\n`;
  } else {
    out += `- Applied to a student record: ${fmtN(s.applied)} units; of those, transcribed: ${fmtN(s.transcribed)} units`;
    out += s.transcribedPct != null ? ` (${s.transcribedPct}%)\n` : `\n`;
  }
  out += `- CPL students represented: ${fmtN(s.students)}\n`;
  if (Array.isArray(s.buckets) && s.buckets.length > 0) {
    out += `Statewide by bucket:\n` + renderBuckets(s.buckets, "");
  }
  if (cs.goal2.length > 0) {
    const tot = cs.goal2.reduce((a: number, g: any) => a + g.rows, 0);
    out += `Where awarded credit LANDS (Sprint goal 2): `
      + cs.goal2.map((g: any) => `${g.dest} ${tot > 0 ? Math.round((g.rows / tot) * 1000) / 10 : 0}%`).join(" · ") + `\n`;
  }

  if (cs.college) {
    const c = cs.college;
    const w = c.withheld;
    out += `\nAt ${c.name} specifically:\n`;
    if (c.suppressed) {
      out += `- Fewer than 10 CPL students — the breakdown is withheld to protect their privacy. Confirm that CPL activity exists there, give no figures, and do not estimate.\n`;
    } else {
      out += `- CPL students: ${fmtN(c.students)}\n`;
      out += `- Credit recommended, not yet acted on: ${fmtW(c.dormant, "dormant_credits", w)} units\n`;
      out += `- Of that, ALREADY ARTICULATED and waiting on a decision: ${fmtW(c.ready, "articulated_waiting", w)} units\n`;
      if (c.appliedInPlan != null || (Array.isArray(w) && w.indexOf("applied_in_plan") !== -1)) {
        out += `- Applied to students' CPL plans: ${fmtW(c.appliedInPlan, "applied_in_plan", w)} units; transcribed: ${fmtW(c.transcribedSV, "transcribed_student_view", w)} units\n`;
        out += `- (MAP's Applied Credits column reads ${fmtW(c.applied, "applied_credits", w)} units for this college because it also counts the articulated credit still waiting at Needs Action. Lead with the plan figure; the waiting figure sits inside MAP's column, so never present the two as separate pools.)\n`;
      } else {
        out += `- Applied: ${fmtW(c.applied, "applied_credits", w)} units; transcribed: ${fmtW(c.transcribed, "transcribed_credits", w)} units\n`;
      }
      if (Array.isArray(c.buckets) && c.buckets.length > 0) {
        out += `- By bucket:\n` + renderBuckets(c.buckets, "  ");
      }
      const g2 = c.goal2.filter((g: any) => !g.suppressed && g.rows != null);
      if (g2.length > 0) {
        out += `- Awarded credit lands as: ${g2.map((g: any) => `${g.dest} (${fmtN(g.rows)} awards)`).join(" · ")}\n`;
      }
      if (Array.isArray(cs.sources) && cs.sources.length > 0) {
        out += renderCreditSources(c.name, cs.sources, c.appliedInPlan, c.transcribedSV);
      }
    }
  } else if (cs.collegeHasNoRow && cs.collegeAsked) {
    out += `\nNOTE: there is no credit-disposition data for ${cs.collegeAsked} in this dataset `
      + `(it covers ${cs.collegesWithData} institutions). Say so plainly rather than implying zero — `
      + `"zero credit awarded" and "not in this dataset" are completely different statements.\n`;
  }

  /* Per-college LIVE figures for a district or other multi-college scope. These
   * are the ONLY per-college numbers in the context — the stale
   * credit_distribution line was removed from the profile block — so a table
   * built from them cannot silently be two months old. */
  if (Array.isArray(cs.roster) && cs.roster.length > 1) {
    out += `\nPER-COLLEGE FIGURES FOR THE COLLEGES NAMED ABOVE `
      + `(from the same live table as everything else in this section`
      + (cs.asOf ? `, as of ${cs.asOf}` : ``) + `).\n`
      + `⚠ USE THESE NUMBERS AND NO OTHERS for any per-college table or claim. `
      + `Do not carry a figure over from anywhere else in this prompt.\n`;
    for (const r of cs.roster) {
      if (!r.hasRow) {
        out += `- ${r.name}: NOT in the credit dataset. Say that; do NOT write 0 — `
          + `"not in this dataset" and "zero" are different statements.\n`;
      } else if (r.suppressed) {
        out += `- ${r.name}: fewer than 10 CPL students, so the figures are withheld to protect `
          + `their privacy. Confirm activity exists; give no numbers and do not estimate.\n`;
      } else {
        const rw = r.withheld;
        out += `- ${r.name}: ${fmtN(r.students)} CPL students · `
          + `${fmtW(r.dormant, "dormant_credits", rw)} units recommended but not yet acted on · `
          + `${fmtW(r.ready, "articulated_waiting", rw)} of those already articulated and waiting on a decision · `
          + (r.appliedInPlan != null || (Array.isArray(rw) && rw.indexOf("applied_in_plan") !== -1)
            ? `${fmtW(r.appliedInPlan, "applied_in_plan", rw)} units applied on CPL plans · ${fmtW(r.transcribedSV, "transcribed_student_view", rw)} units transcribed\n`
            : `${fmtW(r.applied, "applied_credits", rw)} units applied · ${fmtW(r.transcribed, "transcribed_credits", rw)} units transcribed\n`);
      }
    }
  }
  return out;
}

// The helpers below are hoisted into buildCreditContext above; they sit AFTER
// it so every test that lifts from `function buildCreditContext(` carries them.
// A figure the published tables withhold (fewer than 10 students behind it)
// is NULL and named in the row's `withheld` list. Sam, 2026-09-30: "when the
// totals (at any level) are below 10, to show \"<10\"". A NULL the list does
// not name is simply not published.
function fmtW(n: any, key: string, withheld: any): string {
  if (n != null) return fmtN(n);
  return Array.isArray(withheld) && withheld.indexOf(key) !== -1
    ? "<10 students (withheld)" : "not published";
}

// The military / non-military split for one scope, in one line per bucket.
// ⚠ SEPARATING THE BUCKETS NEVER DISCOUNTS EITHER (Sam, 2026-08-13).
function renderBuckets(buckets: any, indent: string): string {
  if (!Array.isArray(buckets) || buckets.length === 0) return "";
  const order = ["non_military", "military"];
  let out = "";
  for (const key of order) {
    const b = buckets.find((x: any) => x.bucket === key);
    if (!b) continue;
    const label = key === "military" ? "Military (JST / ACE, basic military service)" : "Non-military (exams, industry certifications, portfolio and other CPL)";
    out += `${indent}- ${label}: applied on the CPL plan ${fmtW(b.appliedInPlan, "applied_in_plan", b.withheld)} units`
      + (b.studentsApplied != null ? ` (${fmtN(b.studentsApplied)} students)` : "")
      + `; transcribed ${fmtW(b.transcribed, "transcribed", b.withheld)} units`
      + `; articulated and waiting ${fmtW(b.ready, "articulated_waiting", b.withheld)} units`
      + `; recommended, not yet acted on ${fmtW(b.dormant, "dormant_credits", b.withheld)} units`
      + (key === "non_military" && b.apprenticeship != null ? `; of the applied, apprenticeship ${fmtN(b.apprenticeship)} units` : "")
      + `\n`;
  }
  return out;
}

// WHERE ONE COLLEGE'S CREDIT COMES FROM, from map_college_exhibit_credit.
// Pure: rows in, text out. Totals by CPL type are summed over the PUBLISHED
// exhibit rows only; the "<10 each" roll-up lines carry the rest, by bucket.
function renderCreditSources(name: string, rows: any, appliedTotal: any, transcribedTotal: any): string {
  if (!Array.isArray(rows) || rows.length === 0) return "";
  const ex = rows.filter((r: any) => !r.is_rollup);
  const roll = rows.filter((r: any) => r.is_rollup);
  const byType = new Map<string, { applied: number; transcribed: number; exhibits: number }>();
  for (const r of ex) {
    const t = r.cpl_type || "Other";
    const e = byType.get(t) || { applied: 0, transcribed: 0, exhibits: 0 };
    if (r.applied_in_plan != null) e.applied += Number(r.applied_in_plan) || 0;
    if (r.transcribed != null) e.transcribed += Number(r.transcribed) || 0;
    if (r.applied_in_plan != null || r.transcribed != null) e.exhibits += 1;
    byType.set(t, e);
  }
  let out = `\nWHERE ${name.toUpperCase()}'S APPLIED AND TRANSCRIBED CREDIT COMES FROM `
    + `(exhibits and credit recommendations; every figure here is backed by 10 or more students):\n`;
  if (appliedTotal != null) out += `- Total applied on the CPL plan: ${fmtN(appliedTotal)} units`
    + (transcribedTotal != null ? `; total transcribed: ${fmtN(transcribedTotal)} units` : "") + `\n`;
  const types = Array.from(byType.entries()).filter(([, v]) => v.applied > 0 || v.transcribed > 0)
    .sort((a, b) => b[1].applied - a[1].applied);
  if (types.length > 0) {
    out += `- By CPL type, across exhibits shown one by one: `
      + types.map(([t, v]) => `${t} ${fmtN(v.applied)} applied / ${fmtN(v.transcribed)} transcribed (${v.exhibits} exhibit${v.exhibits === 1 ? "" : "s"})`).join("; ") + `\n`;
  }
  for (const r of roll) {
    const scope = r.bucket === "military" ? "military" : r.bucket === "non_military" ? "non-military" : "all CPL types";
    const parts: string[] = [];
    if ((r.exhibits_in_rollup || 0) > 0) parts.push(`${r.exhibits_in_rollup} exhibits, ${fmtW(r.applied_in_plan, "applied_in_plan", r.withheld)} units applied together`);
    if ((r.exhibits_in_rollup_transcribed || 0) > 0) parts.push(`${r.exhibits_in_rollup_transcribed} exhibits, ${fmtW(r.transcribed, "transcribed", r.withheld)} units transcribed together`);
    if (parts.length) out += `- Exhibits with fewer than 10 students each (${scope}): ${parts.join("; ")}\n`;
  }
  const top = ex.filter((r: any) => r.applied_in_plan != null && Number(r.applied_in_plan) > 0)
    .sort((a: any, b: any) => Number(b.applied_in_plan) - Number(a.applied_in_plan)).slice(0, 12);
  if (top.length > 0) {
    out += `Leading exhibits by units applied:\n`;
    for (const r of top) {
      out += `- ${r.title} (${r.cpl_type}): ${fmtN(r.applied_in_plan)} units applied, ${fmtN(r.students_applied)} students`
        + `; transcribed ${fmtW(r.transcribed, "transcribed", r.withheld)}`;
      const crs = Array.isArray(r.credit_recs) ? r.credit_recs : [];
      if (crs.length > 0) {
        out += `. Credit recommendations: ` + crs.slice(0, 4).map((c: any) =>
          c.applied_in_plan != null ? `${c.cr} (${fmtN(c.applied_in_plan)} units)` : `${c.cr}`).join("; ")
          + (crs.length > 4 ? `; and ${crs.length - 4} more` : "");
      }
      out += `\n`;
    }
  }
  const topT = ex.filter((r: any) => r.transcribed != null && Number(r.transcribed) > 0)
    .sort((a: any, b: any) => Number(b.transcribed) - Number(a.transcribed)).slice(0, 8);
  if (topT.length > 0) {
    out += `Leading exhibits by units transcribed:\n`;
    for (const r of topT) {
      out += `- ${r.title} (${r.cpl_type}): ${fmtN(r.transcribed)} units transcribed, ${fmtN(r.students_transcribed)} students\n`;
    }
  }
  return out;
}

// ── Place anchor: a county or region named in the question (2026-09-18) ──────
// ⚠ A PLACE IS AN ANCHOR, NOT A COLLEGE (S273). Sam's test question on v67 —
// "I have a cna cert and I want to go to a college in orange county. What CNA
// courses at the colleges match LVN courses so I can ask for credit?" — went
// three ways wrong at once, and all three came from the same gap:
//   · "orange" ilike-matched Orange Coast College and North Orange Continuing
//     Education, so the answer was about two colleges nobody had asked about;
//   · askedGeo comes only from a RESOLVED college, so the county anchored
//     nothing and both catalog lists fell back to volume order — the seven LVN
//     programs she named were in Sacramento, Butte, Humboldt, Madera, Siskiyou
//     and Los Angeles counties;
//   · "orange" and "county" went to every keyword route as live terms.
// college_geo already holds a county and a region for every college. This
// recognizes one named in the question, anchors on it, and STRIPS it from the
// text the college matcher and the keyword routes see. A named college still
// wins: its own geography is the anchor, and a college name never carries the
// word "county" (which is why a county needs that word beside it — "Riverside"
// alone is a college). Regions match as bare phrases of two or more words, and
// never one that is part of a college name ("Los Angeles" is in nine).
const PLACE_ALIASES: Record<string, string> = {
  "la county": "Los Angeles", "l.a. county": "Los Angeles", "oc": "Orange",
};
// A SUB-REGION IS A PLACE TOO (2026-09-18, S277). Measured failure: a visitor
// wrote "I have a cna cert and live in the San Gabriel Valley … compare typical
// CNA courses to LVN". resolveAskedPlace matched nothing — the text carries no
// "<county> county", no alias, and no bare REGION name ("Los Angeles" is skipped
// because nine colleges contain it) — so askedGeo was null, both catalog RPCs
// fell back to volume order, and Sierra offered Los Medanos College (Contra
// Costa, ~370 mi) as "one of the nearer matches I can confirm" while telling the
// visitor the catalog data showed no San Gabriel Valley college teaching an LVN
// entry program. The catalog holds FIVE, with 87 course rows between them:
// Pasadena City (NURS 102/125 Fundamentals of Vocational Nursing, 28 rows),
// Citrus (VNRS 150 Fundamentals of Nursing, 20), Glendale (NS 110, 19),
// Mt. San Antonio (VOC VN101, 12) and Rio Hondo (VN 61, 8). The answer then
// named Pasadena and Rio Hondo itself, from the model's own knowledge, and said
// "my data doesn't confirm their course lists here" — the data held 28 rows and
// 8. A false zero is the worst answer she gives: it closes the conversation, and
// nobody files feedback about a door they were told wasn't there.
//
// A county is too coarse to be the whole instrument here — Los Angeles County
// runs from Lancaster to Long Beach — so a sub-region carries its OWN anchor
// colleges: the band still comes from the county (every LA college ranks above
// every non-LA one), and the centroid of the named campuses orders WITHIN the
// band, which is what puts Pasadena and Citrus above Antelope Valley.
//
// Only names a student would actually type, and only where the name points at
// one place: "South Bay" is omitted because it is Torrance to a Los Angeles
// student and San Jose to a Bay Area one, and a confidently wrong anchor is
// worse than none. Every college named here is asserted to exist in
// college_geo by tests/sierra_place_anchor.test.js — a typo would silently
// shrink a sub-region.
const SUBREGIONS: Array<{ names: string[]; label: string; county: string; colleges: string[] }> = [
  { names: ["san gabriel valley", "sgv"], label: "the San Gabriel Valley", county: "Los Angeles",
    colleges: ["Pasadena City College", "Citrus College", "Mt. San Antonio College", "Rio Hondo College",
               "East Los Angeles College", "Glendale Community College"] },
  { names: ["san fernando valley"], label: "the San Fernando Valley", county: "Los Angeles",
    colleges: ["Los Angeles Valley College", "Los Angeles Mission College", "Los Angeles Pierce College",
               "College of the Canyons"] },
  { names: ["santa clarita valley"], label: "the Santa Clarita Valley", county: "Los Angeles",
    colleges: ["College of the Canyons"] },
  { names: ["antelope valley"], label: "the Antelope Valley", county: "Los Angeles",
    colleges: ["Antelope Valley College"] },
  { names: ["gateway cities"], label: "the Gateway Cities", county: "Los Angeles",
    colleges: ["Cerritos College", "Compton College", "Long Beach City College", "Rio Hondo College"] },
  { names: ["westside", "west side of los angeles"], label: "the Westside", county: "Los Angeles",
    colleges: ["Santa Monica College", "West Los Angeles College"] },
  { names: ["high desert", "victor valley"], label: "the High Desert", county: "San Bernardino",
    colleges: ["Victor Valley College", "Barstow Community College", "Copper Mountain College"] },
  { names: ["coachella valley"], label: "the Coachella Valley", county: "Riverside",
    colleges: ["College of the Desert"] },
  { names: ["north county san diego", "north san diego county"], label: "North County San Diego",
    county: "San Diego", colleges: ["MiraCosta College", "Palomar College"] },
  { names: ["silicon valley"], label: "Silicon Valley", county: "Santa Clara",
    colleges: ["De Anza College", "Foothill College", "Mission College", "San Jose City College",
               "West Valley College", "Evergreen Valley College"] },
  { names: ["east bay"], label: "the East Bay", county: "Alameda",
    colleges: ["Berkeley City College", "Chabot College", "College of Alameda", "Laney College",
               "Las Positas College", "Merritt College", "Ohlone College", "Contra Costa College",
               "Diablo Valley College", "Los Medanos College"] },
  { names: ["north bay"], label: "the North Bay", county: "Sonoma",
    colleges: ["Santa Rosa Junior College", "College of Marin", "Napa Valley College",
               "Solano Community College"] },
  { names: ["the peninsula", "san francisco peninsula"], label: "the Peninsula", county: "San Mateo",
    colleges: ["Cañada College", "College of San Mateo", "Skyline College"] },
];
// Region names a visitor uses that college_geo does not spell that way. A bare
// region name already matches as a phrase (resolveAskedPlace), so these are only
// the synonyms — never a name that is also part of a college's name.
const REGION_ALIASES: Record<string, string> = {
  "central valley": "San Joaquin Valley",
  "sf bay area": "Bay Area",
  "san francisco bay area": "Bay Area",
};

function resolveAskedPlace(text: string, geoMap: Map<string, any> | null): any | null {
  if (!text || !geoMap || geoMap.size === 0) return null;
  const regionOf = new Map<string, string>();
  const regions = new Set<string>();
  for (const g of geoMap.values()) {
    if (g && g.county && g.region && !regionOf.has(g.county)) regionOf.set(g.county, g.region);
    if (g && g.region) regions.add(g.region);
  }
  const collegeNames: Array<string> = [];
  for (const name of geoMap.keys()) collegeNames.push(String(name).toLowerCase());
  const esc = (s: string) => s.toLowerCase()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  let best: any = null;
  const consider = (county: any, region: any, pattern: string) => {
    const m = new RegExp("\\b" + pattern + "\\b", "i").exec(text);
    if (m && (!best || m[0].length > best.match.length)) {
      best = { county, region, match: m[0], index: m.index };
    }
  };

  // A SUB-REGION WINS OVER THE COUNTY THAT CONTAINS IT — it is the more specific
  // statement of where the visitor is, and its own campuses are the anchor.
  // Longest match inside this pass, so "north san diego county" beats a bare
  // county read of the same words.
  let sub: any = null;
  for (const sr of SUBREGIONS) {
    const here = sr.colleges.filter((c) => geoMap.has(c));
    if (here.length === 0) continue;
    for (const name of sr.names) {
      const m = new RegExp("\\b" + esc(name) + "\\b", "i").exec(text);
      if (m && (!sub || m[0].length > sub.match.length)) {
        sub = { county: sr.county, region: regionOf.get(sr.county) || null, label: sr.label,
                colleges: here, match: m[0], index: m.index };
      }
    }
  }
  if (sub) {
    const stripped = (text.slice(0, sub.index) + " " + text.slice(sub.index + sub.match.length))
      .replace(/\s{2,}/g, " ").trim();
    return { county: sub.county, region: sub.region, label: sub.label, colleges: sub.colleges, stripped };
  }
  for (const [alias, region] of Object.entries(REGION_ALIASES)) {
    if (regions.has(region)) consider(null, region, esc(alias));
  }
  for (const [county, region] of regionOf) consider(county, region, esc(county) + "\\s+county");
  for (const [alias, county] of Object.entries(PLACE_ALIASES)) {
    if (regionOf.has(county)) consider(county, regionOf.get(county) || null, esc(alias));
  }
  if (!best) {
    for (const region of regions) {
      if (!/\s/.test(region)) continue;
      const low = region.toLowerCase();
      if (collegeNames.some((n) => n.includes(low))) continue;
      consider(null, region, esc(region));
    }
  }
  if (!best) return null;
  const stripped = (text.slice(0, best.index) + " " + text.slice(best.index + best.match.length))
    .replace(/\s{2,}/g, " ").trim();
  return {
    county: best.county,
    region: best.region,
    label: best.county ? `${best.county} County` : best.region,
    stripped,
  };
}

// The block the model reads where a college profile would have been: which
// colleges ARE in the place, and what to do when none of them has the thing.
function buildPlaceContext(place: any | null, geoMap: Map<string, any> | null): string {
  if (!place || !geoMap) return "";
  const named: Set<string> | null = place.colleges && place.colleges.length
    ? new Set<string>(place.colleges) : null;
  const here: Array<string> = [];
  for (const [college, g] of geoMap) {
    if (!g) continue;
    if (named ? named.has(college) : (place.county ? g.county === place.county : g.region === place.region)) here.push(college);
  }
  here.sort();
  let s = `\n\n--- THE VISITOR'S PLACE: ${place.label}`;
  if (place.county && place.region && place.region !== place.label) s += ` (${place.region} region)`;
  s += ` ---\n`;
  s += `The visitor named a PLACE, not a college. Treat it as home: every ranked list below is ordered nearest this place first.\n`;
  s += here.length
    ? `Community colleges in ${place.label} (${here.length}): ${here.join("; ")}.\n`
    : `No community college in the geography table sits in ${place.label}; rank by the nearest region instead.\n`;
  if (named && place.county) {
    s += `${place.label} is part of ${place.county} County, and the rest of that county is still close: the ranked lists below carry those colleges next, with their distance. Never read the ${here.length} above as the only colleges within reach.\n`;
  }
  s += `When colleges in ${place.label} teach the program asked about, they lead. When none of them does, the catalog sections say the catalog lists none: the nearest college that teaches it leads, its course first (LEAD WITH THE ANSWER), with its county and distance so the visitor can judge the trip; then say what the catalog shows (never that no college in ${place.label} has it) and name the related programs it does list there. A college in ${place.label} that teaches only the credential the visitor already holds never leads. Never present a college outside ${place.label} as if it were local, and never guess at a college's catalog: name only courses and programs that appear in the context.\n`;
  return s;
}

// Proximity band for ranking: same county (3) > same region (2) > a NEIGHBORING
// region (1) > elsewhere (0). Returns 0 for every college when no home college
// or place is known, which leaves the pre-existing volume ordering untouched.
//
// THE NEIGHBOR BAND (2026-09-18, S274). college_geo carries ten regions and no
// notion of adjacency, so once a place's own county and region were exhausted
// every remaining college tied at 0 and VOLUME decided: an Orange County LVN
// question — a county with NO Vocational Nursing entry program in COCI, and a
// region of one county — listed Sacramento, Butte and Humboldt ahead of Long
// Beach, Rio Hondo and Chaffey. A static map of which regions border which is
// the smallest instrument that fixes it. It is geography, not policy: each
// region names the regions it shares a border with, and the test asserts the
// map is symmetric. "Statewide / Online" (Calbright) is nobody's neighbor and
// everybody's option; the lists still carry it on volume.
const REGION_NEIGHBORS: Record<string, string[]> = {
  "Orange County": ["Los Angeles", "Inland Empire", "San Diego – Imperial"],
  "Los Angeles": ["Orange County", "Inland Empire", "Central Coast", "San Joaquin Valley"],
  "Inland Empire": ["Orange County", "Los Angeles", "San Diego – Imperial", "San Joaquin Valley"],
  "San Diego – Imperial": ["Orange County", "Inland Empire"],
  "Central Coast": ["Los Angeles", "San Joaquin Valley", "Bay Area"],
  "San Joaquin Valley": ["Central Coast", "Bay Area", "Greater Sacramento", "Los Angeles", "Inland Empire"],
  "Bay Area": ["Central Coast", "San Joaquin Valley", "Greater Sacramento", "Far North"],
  "Greater Sacramento": ["Bay Area", "San Joaquin Valley", "Far North"],
  "Far North": ["Greater Sacramento", "Bay Area"],
};
function regionsNeighbor(a: string | null, b: string | null): boolean {
  if (!a || !b || a === b) return false;
  return (REGION_NEIGHBORS[a] || []).includes(b);
}
function proximityBand(geo: any | null, askedGeo: any | null): number {
  if (!askedGeo || !geo) return 0;
  if (askedGeo.county && geo.county && geo.county === askedGeo.county) return 3;
  if (askedGeo.region && geo.region && geo.region === askedGeo.region) return 2;
  if (regionsNeighbor(askedGeo.region || null, geo.region || null)) return 1;
  return 0;
}

// IN THE PLACE (2026-10-01, S311). The four catalog sections said "In the San
// Gabriel Valley: 20 college(s)" because each counted the place by its band, and
// a sub-region's band is its whole county (Los Angeles). Sierra then wrote
// "taught at 20 San Gabriel Valley colleges". A sub-region carries its own
// campuses (resolveAskedPlace), and those are what "in" it means; a county or a
// region keeps the band test. The lists still rank the county first, so the
// sub-region is still not a fence: only the count and its label change.
function inAskedPlace(college: string, band: number, askedGeo: any | null): boolean {
  if (!askedGeo) return false;
  if (Array.isArray(askedGeo.colleges) && askedGeo.colleges.length) return askedGeo.colleges.includes(college);
  return band >= (askedGeo.county ? 3 : 2);
}

// ── "NEAREST" NEEDS A DISTANCE (2026-09-18, S275) ────────────────────────────
// The bands say which colleges are IN the place the visitor named (county,
// region, a neighboring region) and nothing about how far the rest are: inside
// a band the order fell to volume, so an Orange County LVN question led with
// Pasadena and Southwestern (the largest programs in the neighboring regions)
// ahead of Long Beach City and Rio Hondo, twenty-five miles away. A campus
// coordinate per college gives "nearest" a distance. It orders WITHIN a band —
// the bands still come first, because a place the visitor named is a fact the
// lists must honor before geometry — and it falls back to volume whenever
// either side has no point, so a fixture or a table row without coordinates
// behaves exactly as before.
//
// The anchor point is the named college's campus, or for a place the mean of
// the campuses inside it (placePoint) — a county's colleges cluster where its
// people live, which is what a student means by "in Orange County". Distances
// are great-circle (haversine), rendered to the model in miles, rounded (to the
// mile under ten, to five miles above), and labeled "about", because the
// coordinates are campus points to three decimals: entered 2026-09-18 from the
// colleges' public campus locations, approximate to about a mile, never
// authoritative — the sandbox cannot reach IPEDS to verify them, and a session
// that can should. Online colleges (Calbright) have no point and no distance.
//
// Keys are the college_geo names (the COCI full names). A college missing here
// sorts by volume inside its band, never errors. tests/sierra_prospective_credit
// .test.js block 8 asserts full coverage of chatbox/college_geo.json, the
// California bounding box, and the Orange County picks. ⚠ Types here are
// Array<number>, never a tuple type: tests/lib/lift_ts.js strips the former.
const COLLEGE_POINTS: Record<string, Array<number>> = {
  "Allan Hancock College": [34.941, -120.420], "American River College": [38.649, -121.348],
  "Antelope Valley College": [34.664, -118.170], "Bakersfield College": [35.410, -118.965],
  "Barstow Community College": [34.902, -117.055], "Berkeley City College": [37.870, -122.271],
  "Butte College": [39.589, -121.659], "Cabrillo College": [36.991, -121.926],
  "Cañada College": [37.449, -122.267], "Cerritos College": [33.885, -118.096],
  "Cerro Coso Community College": [35.630, -117.660], "Chabot College": [37.645, -122.105],
  "Chaffey College": [34.144, -117.582], "Citrus College": [34.130, -117.890],
  "City College of San Francisco": [37.726, -122.451], "Clovis Community College": [36.835, -119.698],
  "Coalinga College": [36.140, -120.364], "Coastline Community College": [33.715, -117.944],
  "College of Alameda": [37.786, -122.287], "College of Marin": [37.950, -122.546],
  "College of San Mateo": [37.535, -122.336], "College of the Canyons": [34.404, -118.565],
  "College of the Desert": [33.735, -116.377], "College of the Redwoods": [40.698, -124.192],
  "College of the Sequoias": [36.325, -119.301], "College of the Siskiyous": [41.419, -122.386],
  "Columbia College": [38.029, -120.396], "Compton College": [33.887, -118.207],
  "Contra Costa College": [37.970, -122.335], "Copper Mountain College": [34.116, -116.310],
  "Cosumnes River College": [38.472, -121.431], "Crafton Hills College": [34.046, -117.076],
  "Cuesta College": [35.320, -120.736], "Cuyamaca College": [32.735, -116.930],
  "Cypress College": [33.831, -118.033], "De Anza College": [37.319, -122.045],
  "Diablo Valley College": [37.971, -122.072], "East Los Angeles College": [34.044, -118.151],
  "El Camino College": [33.887, -118.331], "Evergreen Valley College": [37.306, -121.776],
  "Feather River College": [39.938, -120.928], "Folsom Lake College": [38.664, -121.138],
  "Foothill College": [37.362, -122.129], "Fresno City College": [36.765, -119.806],
  "Fullerton College": [33.876, -117.920], "Gavilan College": [36.986, -121.590],
  "Glendale Community College": [34.166, -118.236], "Golden West College": [33.720, -118.011],
  "Grossmont College": [32.815, -117.005], "Hartnell College": [36.681, -121.661],
  "Imperial Valley College": [32.829, -115.502], "Irvine Valley College": [33.685, -117.781],
  "Lake Tahoe Community College": [38.925, -119.968], "Laney College": [37.796, -122.260],
  "Las Positas College": [37.691, -121.794], "Lassen College": [40.427, -120.639],
  "Lemoore College": [36.312, -119.796], "Long Beach City College": [33.832, -118.137],
  "Los Angeles City College": [34.088, -118.292], "Los Angeles Harbor College": [33.785, -118.287],
  "Los Angeles Mission College": [34.290, -118.425], "Los Angeles Pierce College": [34.184, -118.575],
  "Los Angeles Southwest College": [33.925, -118.300], "Los Angeles Trade Technical College": [34.030, -118.270],
  "Los Angeles Valley College": [34.180, -118.415], "Los Medanos College": [38.004, -121.893],
  "Madera College": [36.986, -120.056], "Mendocino College": [39.144, -123.202],
  "Merced College": [37.331, -120.475], "Merritt College": [37.787, -122.166],
  "MiraCosta College": [33.191, -117.301], "Mission College": [37.391, -121.979],
  "Modesto Junior College": [37.646, -121.005], "Monterey Peninsula College": [36.591, -121.887],
  "Moorpark College": [34.290, -118.855], "Moreno Valley College": [33.911, -117.204],
  "Mt. San Antonio College": [34.048, -117.847], "Mt. San Jacinto College": [33.801, -116.985],
  "Napa Valley College": [38.270, -122.270], "Norco College": [33.921, -117.560],
  "North Orange Continuing Education": [33.850, -117.946], "North Orange Continuing Education Credit": [33.850, -117.946],
  "Ohlone College": [37.530, -121.917], "Orange Coast College": [33.670, -117.911],
  "Oxnard College": [34.169, -119.174], "Palo Verde College": [33.613, -114.605],
  "Palomar College": [33.150, -117.186], "Pasadena City College": [34.145, -118.121],
  "Porterville College": [36.059, -119.020], "Reedley College": [36.607, -119.445],
  "Rio Hondo College": [33.990, -118.030], "Riverside City College": [33.970, -117.385],
  "Sacramento City College": [38.541, -121.500], "Saddleback College": [33.586, -117.661],
  "San Bernardino Valley College": [34.085, -117.315], "San Diego City College": [32.720, -117.155],
  "San Diego College of Continuing Education": [32.701, -117.100], "San Diego College of Continuing Education Credit": [32.701, -117.100],
  "San Diego Mesa College": [32.805, -117.171], "San Diego Miramar College": [32.895, -117.131],
  "San Joaquin Delta College": [37.975, -121.316], "San Jose City College": [37.314, -121.930],
  "Santa Ana College": [33.756, -117.891], "Santa Barbara City College": [34.406, -119.698],
  "Santa Monica College": [34.016, -118.471], "Santa Rosa Junior College": [38.455, -122.719],
  "Santiago Canyon College": [33.811, -117.787], "Shasta College": [40.605, -122.306],
  "Sierra College": [38.791, -121.230], "Skyline College": [37.630, -122.466],
  "Solano Community College": [38.234, -122.127], "Southwestern College": [32.640, -117.010],
  "Taft College": [35.145, -119.454], "Ventura College": [34.276, -119.256],
  "Victor Valley College": [34.488, -117.315], "West Los Angeles College": [33.999, -118.395],
  "West Valley College": [37.264, -122.011], "Woodland Community College": [38.680, -121.740],
  "Yuba College": [39.127, -121.560],
};
function collegePoint(college: string | null): Array<number> | null {
  return (college && COLLEGE_POINTS[college]) || null;
}
function haversineKm(a: Array<number>, b: Array<number>): number {
  const R = 6371.0, toRad = (d: number) => d * Math.PI / 180;
  const dLat = toRad(b[0] - a[0]), dLon = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// The anchor point of a PLACE: the mean of the campuses inside it (county when
// the place is a county, else region). Null when nothing inside it has a point.
function placePoint(place: any | null, geoMap: Map<string, any> | null): Array<number> | null {
  if (!place || !geoMap || (!place.county && !place.region)) return null;
  // A sub-region anchors on the campuses it names, never on its whole county:
  // Los Angeles County runs from Lancaster to Long Beach, and its centroid puts
  // the San Gabriel Valley's own colleges no closer than anyone else's.
  const named: Set<string> | null = place.colleges && place.colleges.length
    ? new Set<string>(place.colleges) : null;
  let lat = 0, lon = 0, n = 0;
  for (const [college, g] of geoMap) {
    if (!g) continue;
    if (named ? named.has(college) : (place.county ? g.county === place.county : g.region === place.region)) {
      const p = collegePoint(college);
      if (!p) continue;
      lat += p[0]; lon += p[1]; n++;
    }
  }
  return n > 0 ? [lat / n, lon / n] : null;
}
// Kilometers from the anchor to a college's campus, or null when either side has
// no point — and null means "unknown", never "far": cmpKm sorts it last.
function proximityKm(college: string | null, askedGeo: any | null): number | null {
  const anchor = askedGeo && askedGeo.point ? askedGeo.point : null;
  const p = collegePoint(college);
  return anchor && p ? haversineKm(anchor, p) : null;
}
function cmpKm(a: number | null, b: number | null): number {
  const an = a === null || a === undefined, bn = b === null || b === undefined;
  if (an || bn) return an && bn ? 0 : an ? 1 : -1;
  return a - b;
}
// "about 15 miles from the center of Orange County" / "about 12 miles from Long
// Beach City College" — what the model can quote, or "" when nothing is known.
function distanceText(college: string | null, askedGeo: any | null): string {
  const km = proximityKm(college, askedGeo);
  if (km === null || !askedGeo) return "";
  const from = askedGeo.college ? askedGeo.college : (askedGeo.label ? `the center of ${askedGeo.label}` : "");
  if (!from || askedGeo.college === college) return "";
  const mi = km * 0.621371;
  const shown = mi < 10 ? Math.max(1, Math.round(mi)) : Math.round(mi / 5) * 5;
  return `about ${shown} mile${shown === 1 ? "" : "s"} from ${from}`;
}

// "Riverside County, Inland Empire" — the label that lets the model actually say
// "nearby" instead of guessing from a college name. A distance, when known, rides
// inside the same parentheses so every heading parser keeps working.
function geoLabel(geo: any | null, distance: string = ""): string {
  const parts = [geo && geo.county && geo.county + " County", geo && geo.region, distance].filter(Boolean);
  return parts.length ? ` (${parts.join(", ")})` : "";
}

// ── One college under the course list's two spellings (S343) ────────────────────
// The course list spells two continuing-education colleges twice: "North Orange
// Continuing Education" and "North Orange Continuing Education Credit", and San
// Diego College of Continuing Education the same (chatbox/build_program_courses.py,
// same_college). The Credit rows repeat the college's own courses (NOCE's BMGR 455,
// BUSN 218 and OTEC 100 sit under both names), so a "<college> Credit" row folds
// into its college, one row per TOP program, the larger count kept. Unfolded, the
// S342 A/B answer read the duplicate as a second college "about 1 mile away". A
// Credit name whose base is no college in the rows or in college_geo (Calbright
// College Credit, its only name) stays as it is. Pure.
const CREDIT_SPELLING = " Credit";
function foldCreditSpelling(rows: any[] | null, geoMap: Map<string, any> | null = null): any[] {
  if (!rows || rows.length === 0) return rows || [];
  const names = new Set(rows.map((o: any) => o && o.college));
  const home = (c: string) => {
    if (!c || !c.endsWith(CREDIT_SPELLING)) return c;
    const base = c.slice(0, -CREDIT_SPELLING.length);
    return names.has(base) || (geoMap && geoMap.has(base)) ? base : c;
  };
  const byKey = new Map<string, any>();
  for (const o of rows) {
    if (!o) continue;
    const college = home(o.college);
    const row = college === o.college ? o : { ...o, college };
    const key = college + "|" + (o.top_code || o.top_title || "");
    const prev = byKey.get(key);
    if (!prev || (row.course_count || 0) > (prev.course_count || 0)) byKey.set(key, row);
  }
  return [...byKey.values()];
}

// ── Build offerings context (what colleges TEACH — the adoption basis) ──────────
function buildOfferingsContext(
  offerings: any[],
  askedCollege: string | null,
  askedGeo: any | null,
  coreKeywords: string[] = [],
  geoMap: Map<string, any> | null = null,
): string {
  if (!offerings || offerings.length === 0) return "";
  offerings = foldCreditSpelling(offerings, geoMap);

  // A row is a CORE-discipline match when a query keyword appears in its TOP-program
  // title (the clean discipline label), vs a tangential titles-blob-only match — so
  // "Construction Crafts Technology" counts, "Architecture" (which merely mentions
  // construction in course text) does not. Used to decide whether a college really
  // teaches the discipline vs just has a related program.
  const isCore = (o: any) => {
    const t = (o.top_title || "").toLowerCase();
    return coreKeywords.some((k) => k.length >= 4 && t.includes(k));
  };

  // Group by college; sum course counts across matching TOP programs.
  const byCollege = new Map<string, { rows: any[]; courses: number; core: boolean; region: string | null; county: string | null }>();
  for (const o of offerings) {
    const fb = geoMap?.get(o.college) || null;
    const g = byCollege.get(o.college) || {
      rows: [], courses: 0, core: false,
      region: o.region || fb?.region || null,
      county: o.county || fb?.county || null,
    };
    g.rows.push(o);
    g.courses += o.course_count || 0;
    if (isCore(o)) g.core = true;
    byCollege.set(o.college, g);
  }

  // Rank: colleges that teach the CORE discipline first, then proximity to the
  // asked college (same county > same region), then how much they teach.
  //
  // The bands are spread far enough apart to be strictly lexicographic
  // (core > county > region > volume). They used to be 200/100/40 against a
  // volume term of `min(courses, 39)` — so a college in another region with 39+
  // courses scored 239 and a same-region college with none scored 240. One point
  // apart is not an ordering, it is a coin flip, and volume won it often enough
  // to matter. Volume is now only ever a tie-breaker WITHIN a proximity band —
  // and since v70 the distance from the anchor comes before it there, so two
  // colleges in the same band sort nearest first and volume decides only when
  // neither has a point (cmpKm sorts an unknown distance last, never first).
  const rank = (g: any) => (g.core ? 1000 : 0) + proximityBand(g, askedGeo) * 100;
  const volume = (g: any) => Math.min(g.courses, 39);

  const askedRaw = askedCollege ? byCollege.get(askedCollege) : null;
  // Only treat the asked college as "teaches this" when it has a CORE match.
  const asked = askedRaw && askedRaw.core ? askedRaw : null;
  const others = [...byCollege.entries()]
    .filter(([c]) => c !== askedCollege)
    .sort((a, b) => (rank(b[1]) - rank(a[1]))
      || cmpKm(proximityKm(a[0], askedGeo), proximityKm(b[0], askedGeo))
      || (volume(b[1]) - volume(a[1])));

  const fmtCollege = (college: string, g: any) => {
    let s = `\n## ${college}${geoLabel(g, distanceText(college, askedGeo))}`;
    s += ` — teaches ${g.courses} course(s) in this area:\n`;
    for (const o of g.rows.slice(0, 4)) {
      s += `  - ${o.top_title || o.top_code} (${o.course_count} course(s)`;
      if (o.cid_count > 0) s += `, ${o.cid_count} with a C-ID`;
      s += `)`;
      const samples = (o.sample_courses || []).slice(0, 3)
        .map((c: any) => `${c.code} ${c.title}`.trim()).filter(Boolean);
      if (samples.length) s += `: ${samples.join("; ")}`;
      s += `\n`;
    }
    return s;
  };

  let ctx = "\n\n--- Course Catalog: WHICH COLLEGES TEACH THIS (college catalog data — what a college teaches, NOT whether it has a CPL articulation yet) ---\n";
  ctx += `${byCollege.size} college(s) shown below currently teach course(s) in this area (TOP matches — NOT an exhaustive list; more colleges may teach it).\n`;

  if (askedCollege) {
    if (asked) {
      ctx += `\n### ${askedCollege} DOES teach this discipline — strong candidate to ADOPT a CPL articulation:`;
      ctx += fmtCollege(askedCollege, asked);
    } else if (askedRaw) {
      ctx += `\n### ${askedCollege} teaches only RELATED programs (not the core discipline) — mention these lightly, then point to the nearest colleges that teach the core discipline (below):`;
      ctx += fmtCollege(askedCollege, askedRaw);
    } else {
      ctx += `\n### ${askedCollege} does NOT appear to teach courses in this area in the current catalog data — point to the nearest colleges that do (below).\n`;
    }
  }

  // A PLACE anchor with no college in it is a fact the model must be TOLD, not
  // left to infer from a list ordered nearest-first (2026-09-18): the header
  // says the list is not exhaustive, so without this line the model hedges
  // ("my data only surfaced two") instead of saying what the catalog shows.
  if (askedGeo && askedGeo.label && !askedCollege) {
    const here = others.filter(([c, g]) => inAskedPlace(c, proximityBand(g, askedGeo), askedGeo));
    ctx += here.length
      ? `\n### In ${askedGeo.label}: ${here.length} college(s) teach in this area — they are listed first below.\n`
      : `\n### The current catalog data lists no college in ${askedGeo.label} teaching courses matching this. Say what the catalog data shows — never that no college in ${askedGeo.label} has or teaches it — name any related programs the program catalog section lists there, then offer the nearest colleges below (county and distance shown) as the realistic route, with the standing caveat that teaching is not a guarantee of credit.\n`;
  }
  if (others.length) {
    ctx += `\n### ${askedCollege ? "Other colleges" : "Colleges"} that teach this (nearest first when a home college is known):\n`;
    for (const [college, g] of others.slice(0, 10)) ctx += fmtCollege(college, g);
    if (others.length > 10) ctx += `\n  ... and ${others.length - 10} more college(s) teach in this area.\n`;
  }
  return ctx;
}

// ── How many colleges have the program asked about (S880, 2026-12-30) ─────────
// Asked which colleges offer an LVN program, Sierra answered "roughly 65 colleges". The block had counted every college with
// a row: bridges for people who hold the license, programs approved and not yet running, rows that matched another word of
// the question. A rule in words did not hold her number, so it is worked out here, from the rows, and closes the block. A
// program counts when its own title carries every word asked, never by a synonym the search added.
// The rows searchCollegePrograms asks for, and the most the API returns. At 150 a wide subject showed part of the state: 14 of the 52
// colleges with an electrical program, 29 of the 33 with a paramedic one. A full page still counts as a cut one.
const PROGRAM_ROW_LIMIT = 1000;
const PROGRAM_STATUS: Record<string, string> = { "Approved": "approved, not yet active", "Active - Teachout Only": "being taught out" };
// Words of a question that name no program, beyond REFINE_NOISE, PROGRAM_ASK_WORDS and CREDENTIAL_NOISE.
const PROGRAM_FILL_WORDS = new Set([
  "study", "studies", "studying", "learn", "find", "look", "looking", "start", "attend", "enroll", "apply", "earn", "train", "help",
  "cost", "costs", "best", "good", "free", "long", "close", "every", "high", "school", "schools", "finish", "finished", "bachelor",
  "bachelors", "transfer", "career", "careers", "job", "jobs", "number", "total", "count", "statewide", "currently", "language",
  "permit", "veteran", "veterans", "military",
]);
// Two letters that name no program. Any other pair does ("PT assistant", "UX design"), and the topic words lose it.
const PROGRAM_PAIRS = new Set("of in to an is it at on by as or if do my me we us so no up be am he go hi ok id im ii vs yr mi la sf sd oc ca uc cc ge aa ba bs mt st el de ve re ll pm".split(" "));
// One spelling for "Cyber Security" and "Cybersecurity", "Child Care" and "Childcare", "Fire Fighter" and "Firefighter".
const PROGRAM_COMPOUND = /\b(auto|child|cyber|day|fire|health)[- ](body|care|fighter|security)/gi;

// A path from one credential to the next: "LVN to RN", "LVN-RN", "Career Ladder for LVN's", "Nursing, Registered (30 Unit
// Option)". "Transition to College Success" names no credential and is none.
const BRIDGE_PATH = /\b(?:lvn|vn|lpn)-(?:rn|adn|bsn)\b|\b(?:lvn|vn|lpn|lpt|cna|emt|nurse|paramedic|technician|assistant)\)?(?:\s+[a-z]+){0,3}[\s-]+(?:to|become)[\s-]+(?:become |be )?(?:an? )?(?:rn|adn|bsn|lvn|registered|licensed|nurs|paramedic)/i;
const BRIDGE_WORD = /\b(?:bridges?|ladders?|mobility|transitions?|step[- ]up|30[- ]units?)\b/i;
function isBridge(text: any): boolean {
  const t = String(text || "");
  return BRIDGE_PATH.test(t) || (BRIDGE_WORD.test(t) && /\b(?:lvn|vn|lpn|rn|nurs|paramedic)/i.test(t));
}

// What the question asks for: the words a program's title can carry, and whether it asks for the bridge itself. The topic
// words also lose the "learning" of machine learning; and a practical nurse is an LVN.
function askedProgram(text: string, college: string | null): any {
  const bridge = isBridge(text);
  const lost = (text.toLowerCase().match(/\b(?=\d?[a-z])[a-z\d]{2}\b|(?<=\bmachine )learning\b/g) || [])
    .filter((w: any) => !PROGRAM_PAIRS.has(w) && !(bridge && w === "rn")).concat(/\bIT\b/.test(text) ? ["it"] : []);
  const said = text.replace(PROGRAM_COMPOUND, "$1$2").replace(/\bpractical nurses?\b/gi, "practical nursing");
  const words = programTerms(extractTopicKeywords(said), college || "").filter((w: any) =>
    !PROGRAM_FILL_WORDS.has(w) && !REFINE_NOISE.has(w) && !(bridge && (w === "step" || BRIDGE_WORD.test(w)))
    && (!CREDENTIAL_NOISE.has(w) || (w === "training" && /\b(?:athletic|personal) training\b/i.test(text))));
  return { words: [...new Set([...lost, ...words])], bridge };
}

// One form for a word's endings: Pharmacy Technician and Pharmacy Technology, Paramedicine, therapist and therapy, carpenter and
// carpentry. stemToken joins welder and welding, and keeps nursing apart from nursery, physics from physical.
function programForms(word: string): string[] {
  const w = word.replace(/ie$/, "y").replace(/^tech(?:nician|nology|nologist)$/, "tech").replace(/^paramedic(?:al|ine)$/, "paramedic")
    .replace(/^carpentry$/, "carpenter");
  return [w, stemToken(w).replace(/(?:y|ist)$/, "")];
}
// The test a title passes when it carries every word asked, or its short name (CREDENTIAL_SHORT). "Pre-Nursing" prepares for
// the program and is not the program.
function titleTest(words: string[]): any {
  const asked = credentialNames(credentialWords(words.join(" "))), left = [...asked.all].filter((w: any) => !asked.spelled.has(w));
  const short = left.filter((w: any) => CREDENTIAL_SHORT[w]), plain = left.filter((w: any) => !CREDENTIAL_SHORT[w]).map((w: any) => programForms(w));
  return (title: any) => {
    const whole = String(title || "").replace(PROGRAM_COMPOUND, "$1$2"), t = words.includes("pre") ? whole : whole.replace(/\bpre[- ]\w+/gi, " ");
    const have = new Set(credentialWords(t).flatMap((w: any) => programForms(w)));
    return words.length > 0 && plain.every((forms: any) => forms.some((f: any) => have.has(f))) && short.every((k: any) => namesCredential(t, k));
  };
}

// The asked words that name a county or region of these colleges. A place is no part of a program's name, and a title can carry one:
// "welding in Los Angeles" came to one college, by its "Los Angeles City Structural Welding License" (S880, 2026-12-30).
function placeWords(programs: any[], asked: string[]): string[] {
  return [...new Set(programs.flatMap((r: any) => [r.county, r.region]))].flatMap((name: any) => {
    const parts = String(name || "").toLowerCase().match(/[a-z]{3,}/g) || [];
    return parts.every((w: any) => asked.includes(w)) ? parts : [];
  });
}

// The words the count goes by; none when the titles here cannot settle which program is asked for.
function countedWords(programs: any[], asked: string[]): string[] {
  if (!asked.length || asked.length > 12) return [];
  const at = (words: any) => { const says = titleTest(words); return new Set(programs.filter((r: any) => says(r.program_title)).map((r: any) => r.college)).size; };
  // One credential among them names the program by itself ("evening LVN"), unless another word names a second one.
  const names = credentialNames(credentialWords(asked.join(" "))), short = Object.keys(CREDENTIAL_SHORT).filter((k: any) => names.all.has(k));
  const main = short.length === 1 ? asked.filter((w: any) => credentialWords(w).every((x: any) => x === short[0] || names.spelled.has(x))) : asked;
  const words = asked.every((w: any) => main.includes(w) || at([w]) * 3 < at(main)) ? main : asked, n = at(words);
  // The search takes a short word ("ECE", "auto") and a trade's person ("welder") as they stand. Without a synonym the titles
  // that say it another way ("Early Childhood Education") are missing.
  const found = words.some((w: any) => (w.length > 4 && !/(?:er|or|ist|ician)s?$/.test(w)) || expandWithSynonyms([w]).length > 1);
  // And the words stand together: "welding or HVAC" leaves titles that carry one without the other.
  return found && n > 0 && n * 3 >= Math.min(...words.map((w: any) => at([w]))) ? words : [];
}

// Each college once, at the best it holds: 0 the program asked for, active · 1 only a bridge (asked for the bridge: only the
// program without one) · 2 only a program approved · 3 only one being taught out · 4 the same field by code alone · 5 none, a title
// with a word of the question that the count leaves out ("LVN or phlebotomy") · 6 none. When the words settle no program there is no
// count, and the group is the number of asked words that the title lacks.
function countPrograms(programs: any[], ask: any | null, placed: boolean): any {
  const asked = ask ? ask.words : [], places = placeWords(programs, asked);
  const words = countedWords(programs, asked.filter((w: any) => !places.includes(w))), says = titleTest(words), best = new Map<string, number>();
  const left = asked.filter((w: any) => !words.includes(w)), also = left.filter((w: any) => !places.includes(w)).map((w: any) => titleTest([w]));
  const rows = programs.map((r: any) => {
    const live = !r.status || r.status === "Active";
    const lacks = also.filter((test: any) => !test(r.program_title)).length;
    const k = !words.length ? lacks : says(r.program_title) ? (live ? (isBridge(r.program_title) === ask.bridge ? 0 : 1) : r.status === "Approved" ? 2 : 3)
      : live && r.program_title && (says(r.top_title) || says(r.cip_title)) ? 4 : lacks < also.length ? 5 : 6;
    best.set(r.college, Math.min(k, best.get(r.college) ?? k));
    return [r.college, r.program_title, k];
  });
  const own = (colleges: any[]) => colleges.filter((c: any) => best.get(c) === 0).length;
  const all = [...best.keys()], total = words.length ? own(all) : 0, least = (known: any) => (known ? "" : "at least ");
  // Every match is here unless the limit cut the rows, or a title the search did not bring says the ask another way: a compound
  // in two words, a bridge by the credential it leads to ("Nursing VN to RN").
  const cut = programs.length >= PROGRAM_ROW_LIMIT, unseen = !!(ask && ask.bridge) || words.some((w: any) => /.(?:body|care|security)$/.test(w));
  const sure = !cut && !unseen;
  const program = `active ${ask && ask.bridge ? "bridge " : ""}program`;
  const tell = (colleges: any[], known: any) => {
    const part = (k: any) => {
      const at = colleges.filter((c: any) => best.get(c) === k), one = at.length === 1, titles = new Map<string, number>();
      if (!at.length) return "";
      if (k === 0) return `${least(known)}${at.length} college${one ? " has" : "s have"} an ${program} of ${one ? "its" : "their"} own`;
      for (const [c, t, j] of rows) if (j === k && at.includes(c)) titles.set(t, (titles.get(t) || 0) + 1);
      const such = `such as "${[...titles].sort((a: any, b: any) => b[1] - a[1])[0][0]}"`;
      return `${at.length} ${known ? (one ? "has" : "have") : (one ? "shows" : "show")} only ${["",
        ask.bridge ? "the program without a bridge" : `a bridge ${such}, for people who already hold the license`,
        `a program ${PROGRAM_STATUS["Approved"]}`, `a program ${PROGRAM_STATUS["Active - Teachout Only"]}`, `a program in the same field under another name, ${such}`][k]}`;
    };
    return { own: part(0), rest: [1, 2, 3, 4].map(part).filter(Boolean).join("; ") };
  };
  // Cut rows say little of the state when a place's rows came first, or when few of their colleges have the program: "pharmacy
  // technology" brings 10 of its 16. The search orders by rank, then by college, and a title with two words of the ask, or a credential's
  // name, ranks above the rest: such a few are all here unless the last run of colleges, the one the limit cut, holds one more.
  let run = rows.length - 1;
  while (run > 0 && rows[run - 1][0] <= rows[run][0]) run--;
  const few = total * 3 < all.length && ((words.length < 2 && !CREDENTIAL_SHORT[words[0]]) || rows.slice(run).some((r: any) => r[2] < 4));
  const statewide = total > 0 && !(cut && (placed || few)), t = statewide ? tell(all, sure) : null;
  const name = words.map((w: any) => (CREDENTIAL_SHORT[w] ? w.toUpperCase() : w)).join(" ");
  return {
    known: words.length > 0,
    kinds: rows.map((r: any) => r[2]),   // each program's own group, in the order they came
    best: (college: any) => best.get(college),
    inPlace: (colleges: any[], cutThere: any) => {
      if (!total) return "";
      const p = tell(colleges, !unseen && !(cut && cutThere));
      return `${p.own || `the catalog data lists no college with an ${program} of its own`}${p.rest ? `; ${p.rest}` : ""}. The colleges there are listed first below`;
    },
    more: (colleges: any[]) => statewide ? `${own(colleges) ? least(sure) + own(colleges) : "none"} more with an ${program} of their own` : "more",
    verdict: t
      ? `\nSTATEWIDE COUNT, ${sure ? "every match included" : "some matches may be missing"}: ${t.own} (by title, any form of "${name}", any award${left.length ? `; not checked: "${left.join('", "')}"` : ""}).${t.rest ? ` Apart from them: ${t.rest}. Never add the groups together.` : ""} The only statewide number of colleges to give for this program is ${least(sure)}${total}.\n`
      : `\nNO STATEWIDE COUNT: these rows do not settle how many colleges have the program asked for. Give no statewide number from this section.\n`,
  };
}

// ── Build programs context (what colleges AWARD) ──────────────────────────────
// Ranked on the same askedGeo anchor as the offerings list, so a student gets
// nearest-first in both sections rather than two differently-sorted lists.
//
// ⚠️ THE SPLIT THAT MATTERS IS `matched_via`, NOT THE RANKING. A program whose
// TITLE names what was asked is the thing; a program matched only by its CODE is
// in the same field and may be for somebody else entirely. The LVN case is the
// worked example: "LVN to RN" is coded Registered Nursing in both taxonomies, so
// a code-matched row can be a BRIDGE FOR PEOPLE WHO ALREADY HOLD the credential
// the asker wants to earn. Collapsing the two would have Sierra answer an
// aspiring LVN with a program that requires an LVN license to enter.
// The title can say LVN too: two of the ten colleges printed as awarding an LVN program had only a bridge (S880, 2026-12-30). So a
// bridge stands under its own line, and a college with a program of its own comes before one without.
function buildProgramsContext(
  programs: any[],
  askedCollege: string | null,
  askedGeo: any | null,
  geoMap: Map<string, any> | null = null,
  ask: any | null = null,
): string {
  if (!programs || programs.length === 0) return "";

  const placed = !!(askedGeo && askedGeo.label && !askedCollege), count = countPrograms(programs, ask, placed);

  // The line a program is printed under. AWARDS THIS never holds a bridge, unless the question asks for the bridge itself.
  const bridge = !!(ask && ask.bridge);
  const LINES = [
    "AWARDS THIS (the program name says so)",
    bridge ? "THE PROGRAM WITHOUT A BRIDGE" : "A BRIDGE, for people who already hold the license",
    "A PROGRAM APPROVED, NOT YET ACTIVE",
    "A PROGRAM BEING TAUGHT OUT",
    "SAME FIELD BY CODE ONLY — verify this is the right program before offering it",
    "OTHER TITLES — read each one before calling it the program asked for",
  ];
  const byCollege = new Map<string, { lines: any; region: string | null; county: string | null }>();
  [...programs.keys()].sort((a: any, b: any) => count.kinds[a] - count.kinds[b]).forEach((i: any) => {
    const r = programs[i], k = count.kinds[i], bridged = isBridge(r.program_title), fb = geoMap?.get(r.college) || null;
    const g = byCollege.get(r.college) || {
      lines: [[], [], [], [], [], [], []],   // the last one is not printed
      region: r.region || fb?.region || null,
      county: r.county || fb?.county || null,
    };
    // Where the titles settle which program is asked for, the count's groups decide. Elsewhere 'title' and 'title+code' mean the
    // program's own name carries the ask.
    let line = r.college === askedCollege ? Math.min(k, 5) : k;
    if (!count.known) line = r.matched_via === "code" ? 4 : bridged && !bridge ? 1 : 0;
    else if (k > 0 && k < 4 && bridged !== bridge) line = 1;
    g.lines[line].push(r);
    byCollege.set(r.college, g);
  });

  // The place first, then the college's group: its own program, only a bridge, only one approved, and so on. Then (v70) the distance
  // from the anchor, then how many programs match. With no program settled, how many match says nothing, and the search's order stays.
  const rank = (college: any, g: any) => proximityBand(g, askedGeo) * 100 - count.best(college);
  const volume = (g: any) => count.known ? g.lines.slice(0, 6).flat().length : 0;

  const fmtProgram = (r: any) => {
    let s = `  - ${r.program_title}`;
    if (r.award) s += ` — ${r.award}`;
    const codes = [];
    if (r.top_title) codes.push(`TOP ${r.top_code} ${r.top_title}`);
    if (r.cip_title) codes.push(`CIP ${r.cip_code} ${r.cip_title}`);
    if (codes.length) s += ` [${codes.join("; ")}]`;
    if (r.status && r.status !== "Active") s += ` (${PROGRAM_STATUS[r.status] || `status ${r.status}`})`;
    return s + `\n`;
  };

  // The college asked about shows each kind it has. Another one shows its own programs, or, with none, what it has instead.
  const fmtCollege = (college: string, g: any, asked: boolean) => {
    const held = g.lines.map((rows: any) => rows.length > 0), only = held.slice(0, 4).filter(Boolean).length === 1;
    let s = `\n## ${college}${geoLabel(g, distanceText(college, askedGeo))}\n`;
    LINES.forEach((head: any, i: any) => {
      const rows = g.lines[i], better = i > 0 && i < 5 && held.slice(0, i < 4 ? 1 : 4).includes(true);
      const most = asked ? (i ? 3 : 6) : better ? 0 : i || askedCollege ? 2 : 4;
      if (!rows.length || !most) return;
      s += `  ${only && i > 0 && i < 4 ? "ONLY " : ""}${head}:\n`;
      for (const r of rows.slice(0, most)) s += fmtProgram(r);
      if (rows.length > most) s += `  ... and ${rows.length - most} more.\n`;
    });
    return s;
  };

  const askedRaw = askedCollege ? byCollege.get(askedCollege) : null;
  // A college with no such title is no match, in the asked place or out of it.
  const others = [...byCollege.entries()]
    .filter(([c]) => c !== askedCollege && (!count.known || count.best(c) < 6))
    .sort((a, b) => (rank(b[0], b[1]) - rank(a[0], a[1]))
      || cmpKm(proximityKm(a[0], askedGeo), proximityKm(b[0], askedGeo))
      || (volume(b[1]) - volume(a[1])));

  let ctx = "\n\n--- Program Catalog: WHICH COLLEGES AWARD THIS (program catalog data — the degrees and certificates a college confers, NOT a CPL articulation) ---\n";

  if (askedCollege) {
    if (askedRaw) ctx += `\n### ${askedCollege} — what it awards in this area:` + fmtCollege(askedCollege, askedRaw, true);
    else ctx += `\n### ${askedCollege} has no matching program in the current program catalog data — say you are not certain from the data at hand rather than that it has none.\n`;
  }
  // Same fact, same reason as the offerings builder: a county with no matching
  // program is an ANSWER, and the model must not soften it into "not certain".
  if (askedGeo && askedGeo.label && !askedCollege) {
    const here = others.filter(([c, g]) => inAskedPlace(c, proximityBand(g, askedGeo), askedGeo)).map(([c]) => c);
    // The search puts the place's rows first, so its limit cut them only when the last row is still one of them.
    const last = proximityBand(byCollege.get(programs[programs.length - 1].college), askedGeo);
    ctx += here.length
      ? `\n### In ${askedGeo.label}: ${count.inPlace(here, last >= (askedGeo.county ? 3 : 2)) || `the colleges with a related program are listed first below. Read each title and award before calling any of them the program asked for (a bridge such as "LVN to RN" is for people who already hold the license)`}. When another section says the catalog lists no college in ${askedGeo.label} for the entry program, these are the related programs it does list there — name them.\n`
      : `\n### The current program catalog data lists no college in ${askedGeo.label} with a matching program. Say what the catalog data shows — never that no college in ${askedGeo.label} offers it — then name the nearest colleges below that award it, with their county and distance.\n`;
  }
  if (others.length) {
    ctx += `\n### ${askedCollege ? "Other colleges" : "Colleges"} with a matching program (nearest first when a home college is known):\n`;
    for (const [college, g] of others.slice(0, 10)) ctx += fmtCollege(college, g, false);
    if (others.length > 10) ctx += `\n  ... and ${count.more(others.slice(10).map(([c]) => c))}.\n`;
  }
  return ctx + count.verdict;
}

// ── The courses a program lists, at the one college asked (S318, 2026-10-02) ──
// Sam: "Goal is to be able to list the courses in particular programs at a
// given college." Until this, the only course list Sierra could give for a
// program was every course at the college sharing the program's TOP code.
// Measured against the CO's Program Course File over 19,883 active programs:
// that proxy finds a median 33% of a program's courses, and a median 44% of
// what it returns is in the program. Mt. San Antonio's LVN-to-RN A.S. lists
// 27 courses; the proxy found the 7 NURS courses and none of the anatomy,
// physiology, microbiology, English or psychology the program lists.
//
// One RPC, college_program_courses (chatbox/supabase_college_program_courses.sql),
// runs search_college_programs narrowed to the asked college and returns each
// matching program with the courses it lists in coci_program_courses.
//
// WHAT THE BLOCK MAY SAY. The source carries no required/elective flag, so a
// course is one the program LISTS: never "required", and never a unit total
// (honors twins and alternatives are listed together). A program whose list is
// absent from the catalog data is said to be absent from the data, never to
// have no courses. And a program whose key is not loaded yet (list_size null)
// renders nothing about courses at all.
//
// THE ONE EXCEPTION, A CHECKED RECORD (S326; Sam, open-asks sheet 29 card 4,
// 2026-10-04: "yes"). The program requirements harvest reads a program's rules
// from its college's catalog: required courses, choose blocks, option groups
// and the program total. Where that record passed all four checks (coverage, no
// invented course, unit arithmetic, a person's reading against the catalog), it
// sits in program_requirement_records (chatbox/supabase_program_requirement_records.sql,
// public read of checked rows only), and the program renders as CATALOG
// REQUIREMENTS: Sierra may say required, name each choice in the catalog's own
// words and give the total the catalog prints, naming the catalog and its year.
// Every other program keeps "lists".
const PROGRAM_COURSES_AS_OF = "July 2026";
const PROGRAM_COURSES_LISTED = 3;      // programs shown with their lists
const PROGRAM_COURSES_PER_LIST = 40;   // course lines per program

// The question asks about a program's courses. Never fires on a bare program
// question ("does Cerritos have welding?"), which the program block answers.
const PROGRAM_COURSE_ASK = /\b(courses?|class(?:es)?|curriculum|coursework|requirements?|required|units?)\b|\bwhat (?:do|would|will) i (?:need to |have to )?take\b/i;
// Or whether a credential counts toward a program (Sam, 2026-12-29, on "can i get credit for my emt for a paramedic program
// at moreno valley?"): only the program's own list can answer that. "Certificate" counts as the program after "toward" alone,
// since "credit for a welding certificate" names what the visitor holds.
const PROGRAM_CREDIT_ASK = /\b(?:credit|counts?|apply|applies)\b[^.?!]*\b(?:(?:for|into|to|towards?)\b[^.?!]*\b(?:programs?|degrees?|majors?)|towards?\b[^.?!]*\bcertificates?)\b/i;
// "How do I apply to the nursing program?" asks about admission.
const APPLY_TO_ENTER = /\b(?:i|we|you|they|to|students?|people)\s+(?:also\s+|still\s+)?apply\s+(?:to|for|into)\b/i;
function asksProgramCourses(q: string): boolean {
  const t = q || "";
  if (PROGRAM_COURSE_ASK.test(t)) return true;
  return PROGRAM_CREDIT_ASK.test(APPLY_TO_ENTER.test(t) ? t.replace(/\bapply\b/gi, "") : t);
}

// Words about the question, never the program's name. Inside one college the
// matcher weighs every term it is handed, so these would only blur its order.
const PROGRAM_ASK_WORDS = new Set([
  "course", "courses", "class", "classes", "curriculum", "coursework", "requirement",
  "requirements", "required", "unit", "units", "list", "need", "take", "program", "programs",
  "degree", "degrees", "certificate", "certificates", "cert", "certs", "associate", "award",
]);

// The program terms: the topic keywords minus ask words and minus the words of
// the college's own name ("Cerritos", "Santa", "Ana"), before synonyms.
function programTerms(keywords: string[], college: string): string[] {
  const own = new Set(String(college || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  return (keywords || []).filter((k) => !PROGRAM_ASK_WORDS.has(k) && !own.has(k));
}

// How many of the visitor's terms a title carries, each as a word (or phrase)
// starting at a word boundary. Ranks the RPC's candidates; the RPC's own order
// breaks ties.
function titleCoverage(title: string, terms: string[]): number {
  const t = " " + String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() + " ";
  let n = 0;
  for (const raw of terms || []) {
    const term = String(raw || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (term.length >= 3 && t.includes(" " + term)) n++;
  }
  return n;
}

function fmtUnits(u: any): string {
  const n = Number(u);
  if (u === null || u === undefined || u === "" || !isFinite(n)) return "";
  const s = Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
  return ` (${s} unit${n === 1 ? "" : "s"})`;
}

// An amount in the record's own measure: "3 units", "4-5 units", "136 hours".
function fmtAmount(min: any, max: any, measure: string): string {
  const lo = Number(min);
  if (min === null || min === undefined || min === "" || !isFinite(lo)) return "";
  const f = (n: number) => Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
  const hiN = Number(max);
  const hi = (max === null || max === undefined || max === "" || !isFinite(hiN) || hiN === lo) ? "" : `-${f(hiN)}`;
  const unit = measure === "hours" ? "hour" : "unit";
  return `${f(lo)}${hi} ${unit}${lo === 1 && !hi ? "" : "s"}`;
}

// "ANAT 10A", "anat10a" and "ANAT-10A" are one course.
function courseKey(code: any): string {
  return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

// One record, as the lines the model reads. The block names are the catalog's
// own words ("List A (Select one course for 4-5 units)"), so they lead; the
// rule after them says what the record holds. Titles come from the program's
// list in the state's catalog data, joined by course number.
// THE ROEP DISPLAY FACTS (S327, 2026-10-04). Sam, of CPL Pathways and Sierra: "make
// sure she's wired to understand all the included data and considerations".
// kb/_build_roep_display.py writes each checked program's facts once, to
// program_requirement_records.display (read here) and to cpl_pathways_roep_data.js
// (the page), under one build stamp. Sierra quotes them and never computes her own:
// a second computation is a second answer, and the page and she would disagree.
// A course carries CPL in three kinds; only the first is credit a learner can
// request at this college today.
function cplNote(d: any): string {
  if (!d) return "";
  const parts: string[] = [];
  if (d.here) {
    const names: string[] = (d.here.credentials || []).slice(0, 3);
    const more = (d.here.credentials_n || 0) - names.length;
    parts.push(`CPL here: ${names.join("; ")}${more > 0 ? ` and ${more} more` : ""}`);
  }
  if (d.adopt) {
    const leads = (d.adopt.credentials || []).slice(0, 2).map((a: any) => {
      const at: string[] = (a.colleges || []).slice(0, 3);
      const more = (a.colleges || []).length - at.length;
      return `${a.credential} at ${at.join(", ")}${more > 0 ? ` and ${more} more` : ""}`;
    });
    if (leads.length) parts.push(`could adopt: ${leads.join("; ")}`);
  }
  for (const c of (d.consider || []).slice(0, 2)) {
    parts.push(`for consideration: ${c.credential} (its statewide credit recommendation names C-ID ${c.cid})`);
  }
  return parts.length ? ` [${parts.join(" | ")}]` : "";
}

const MAP_STATUS_LINE: Record<string, string> = {
  none: "no term-by-term program map found on the college's site",
  refused: "the college's program map host refused the harvest's reader, so the map is not read",
  not_read: "the college links a program map the harvest has not read yet",
  open: "the college's map pages answer; the harvest has not read this program's map yet",
  // S340: the display build carries a read map's terms (display.map.terms); the page
  // places each course in its term. Deploy before a display build with a read map lands.
  read: "the harvest has read the college's term-by-term map for this program",
};

// A visitor from a college: the audience they chose, or their own words ("I'm a counselor at Citrus", "I teach welding at
// Cerritos College", "our catalog"). The notes on what a college has yet to match are for them alone (Sam, 2026-12-30: "I
// don't think we want the students viewing all the notes on what does and doesn't match up...but we do want the citrus folks
// to see it"). Anyone else's lists never carry one, so there is nothing for Sierra to let slip.
const COLLEGE_AUDIENCES = new Set(["faculty", "administrator"]);
const COLLEGE_ROLE = "counselor|faculty|instructor|professor|articulation officer|dean|cpl coordinator|curriculum (?:chair|specialist)|"
  + "department chair|registrar|evaluator|administrator|vice president|college (?:staff|employee)";
function fromCollege(audience: string | null, words: string, college?: string | null): boolean {
  if (audience && COLLEGE_AUDIENCES.has(audience)) return true;
  const w = String(words || "").replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ");
  // One to three words may stand between ("the CPL coordinator", "a full-time welding instructor"), never another person ("a
  // student and my counselor").
  const role = new RegExp(`\\b(?:i am|i'm|we are|we're|as) (?:(?:an?|the|your) )?(?:(?!(?:and|with|for|to|at|my|who|whose|student)\\b)[\\w-]+ ){0,3}(?:${COLLEGE_ROLE})\\b`, "i");
  if (role.test(w) || /\bour (?:(?:own|college's|current|online) )?(?:catalog|curriculum|program course file|articulations?|department|faculty)\b/i.test(w)) return true;
  const short = String(college || "").replace(/ (?:community |city )?college$/i, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\bi (?:work|teach|counsel|advise)\\b (?:(?!(?:and|but|while|so|or)\\b)[\\w.'-]+ ){0,6}(?:college|district${short ? "|" + short : ""})\\b`, "i").test(w);
}

function displayLines(d: any, college: string, measure: string, total: string, forCollege = false): string {
  if (!d || !d.figure) return "";
  const f = d.figure;
  const upTo = fmtAmount(f.up_to, null, measure) || `0 ${measure}`;
  let out = "";
  if (!f.up_to) out += `  CPL figure: no course in this program carries CPL ${college} has articulated yet.\n`;
  else if (total) out += `  CPL figure: up to ${upTo} of the ${total} the catalog prints can be met through CPL ${college} has articulated, taking the CPL course in every choice.\n`;
  else out += `  CPL figure: ${upTo} of this program's courses carry CPL ${college} has articulated; the catalog prints no ${f.degree ? "major " : ""}total to measure against.\n`;
  // The figure along a read map (Sam, open-asks sheet 47 card 9): the build follows the map's
  // picks. Until a map is read, the figure stays TBA.
  if (f.path != null) {
    const along = fmtAmount(f.path, null, measure) || `0 ${measure}`;
    out += `  Figure along the college's map: ${along}${total ? ` of the ${total} the catalog prints` : ""} can be met through CPL ${college} has articulated, taking the course the map names inside a choice and the CPL course where the map leaves a choice open.\n`;
  } else out += `  Recommended-path figure: TBA. ${f.path_why || "No pathway map has been read for this program."}\n`;
  const m = d.map || {};
  if (MAP_STATUS_LINE[m.status]) out += `  Term-by-term map: ${MAP_STATUS_LINE[m.status]}${m.host ? ` (${m.host})` : ""}.\n`;
  const differ = forCollege ? (d.gaps || []).filter((g: any) => g.owner === "college").slice(0, 4) : [];
  // Each college-owned gap names its own kind (S335): a MAP articulation that names a second
  // course is the college's to reconcile too, and is no catalog difference.
  for (const g of differ) out += `  ${g.kind || "Catalog and state file differ"} (${college}'s to reconcile): ${g.text}\n`;
  const checks = (d.gaps || []).filter((g: any) => /^(Check not met|Possible misread|No printed total)$/.test(g.kind));
  for (const g of checks.slice(0, 2)) out += `  Reading check: ${g.text}\n`;
  return out;
}

function requirementLines(rec: any, titles: Map<string, string>, college?: string, forCollege = false): string {
  const r = (rec && rec.record) || {};
  const prog = r.program || {};
  const measure = rec.measure || prog.measure || "units";
  const disp = (rec && rec.display) || null;
  const facts = (code: string): any => (disp && disp.courses ? disp.courses[code] : null);
  const titleOf = (code: string): string | undefined => titles.get(courseKey(code)) || (facts(code) || {}).title || undefined;
  // S341: a read map places each course in a term (display.map.placed, an index into
  // display.map.terms). The display build placed it; Sierra names the term as printed.
  const map = disp && disp.map && disp.map.status === "read" ? disp.map : null;
  const termOf = (code: string): string => {
    const i = map && map.placed ? map.placed[code] : undefined;
    const t = i == null ? null : (map.terms || [])[i];
    return t && t.label ? ` {the college's map: ${t.label}}` : "";
  };
  const course = (c: any): string => {
    const t = titleOf(c.code);
    const amt = fmtAmount(c.units, c.units_max, measure);
    let line = `${c.code}${t ? ` — ${t}` : ""}${amt ? ` (${amt})` : ""}${cplNote(facts(c.code))}${termOf(c.code)}`;
    for (const a of c.alternatives || []) {
      const at = titleOf(a.code);
      const aa = fmtAmount(a.units, a.units_max, measure);
      line += ` or ${a.code}${at ? ` — ${at}` : ""}${aa ? ` (${aa})` : ""}${cplNote(facts(a.code))}${termOf(a.code)}`;
    }
    return line;
  };
  const ruleOf = (b: any): string => {
    if (b.rule === "choose_courses") {
      const n = Number(b.minimum) || 1;
      return `choose ${n} course${n === 1 ? "" : "s"}`;
    }
    if (b.rule === "choose_units") return `choose ${fmtAmount(b.minimum, null, measure) || "the units the catalog names"}`;
    // Courses the catalog recommends count toward nothing (Sam's rule 4, 2026-10-11).
    if (b.rule === "recommended") return "recommended, not required; these count toward no requirement and no total";
    return "all required";
  };
  const blockLines = (b: any, pad: string): string => {
    const stated = b.stated ? fmtAmount(b.stated.min, b.stated.max, measure) : "";
    let out = `${pad}${b.name || "Requirement"} [${ruleOf(b)}${stated ? `; the catalog prints ${stated}` : ""}]\n`;
    for (const c of b.courses || []) out += `${pad}  - ${course(c)}\n`;
    return out;
  };
  let out = "";
  const done = new Set<string>();
  const blocks = r.blocks || [];
  for (const b of blocks) {
    if (!b.option_group) { out += blockLines(b, "  "); continue; }
    if (done.has(b.option_group)) continue;
    done.add(b.option_group);
    const opts = blocks.filter((x: any) => x.option_group === b.option_group);
    out += `  Complete ONE of these ${opts.length} options (${b.option_group}):\n`;
    for (const o of opts) out += blockLines(o, "    ");
  }
  const total = fmtAmount(rec.total_min, rec.total_max, measure);
  // Record shape 5 (Sam, Open Asks Sheet 78 card 2): a page that prints the degree total with
  // general education and no major total. Name both figures as printed; add nothing.
  const deg = prog.degree_total || {};
  const degTotal = total ? "" : fmtAmount(deg.min, deg.max, measure);
  const geUnits = prog.ge_units ? fmtAmount(prog.ge_units.min, prog.ge_units.max, measure) : "";
  out += total
    ? `  Program total, as the catalog prints it: ${total}.\n`
    : degTotal
    ? `  The catalog prints no major total. It prints the degree total with general education: ${degTotal}${geUnits ? `, of which general education is ${geUnits}` : ""}${prog.electives_fill_degree ? ", with electives making up the rest" : ""}. Say so; never add up a major total.\n`
    : `  The catalog prints no program total. Say so; never add one up.\n`;
  if (prog.open_elective_units) out += `  Open electives: ${fmtAmount(prog.open_elective_units, null, measure)}.\n`;
  if (prog.ge_pattern) out += `  General education: the ${prog.ge_pattern} pattern, beside the major.\n`;
  // The careers the catalog names (Sam's rule 5, 2026-10-11), as printed.
  if (Array.isArray(prog.careers) && prog.careers.length) out += `  Careers the catalog names for it: ${prog.careers.join("; ")}.\n`;
  out += displayLines(disp, college || "the college", measure, total, forCollege);
  return out;
}

// The programs a list read returned, best match first, and how many are shown. `named` holds the words of the program
// asked about when the question also names a credential: then only the programs those words name are shown.
function programsShown(rows: any[], terms: string[], named?: string[]): any {
  const groups: any[] = [];
  const byKey = new Map<string, any>();
  for (const r of rows) {
    const key = [r.program_title, r.award, r.status, r.control_number].join("|");
    let g = byKey.get(key);
    if (!g) {
      g = { title: r.program_title, award: r.award, status: r.status, control: r.control_number,
            size: r.list_size, courses: [], order: groups.length };
      byKey.set(key, g);
      groups.push(g);
    }
    if (r.course_code || r.course_title) g.courses.push(r);
  }
  // A key not loaded yet: say nothing about courses (a false absence otherwise).
  const known = groups.filter((g) => g.control && g.size !== null && g.size !== undefined);
  const by = (g: any) => titleCoverage(g.title, named || []);
  known.sort((a, b) => (by(b) - by(a)) || (titleCoverage(b.title, terms) - titleCoverage(a.title, terms)) || (a.order - b.order));
  const n = known.filter((g) => by(g) > 0).length || PROGRAM_COURSES_LISTED;
  const cut = Math.min(n, PROGRAM_COURSES_LISTED);
  return { shown: known.slice(0, cut), rest: known.slice(cut) };
}

function buildProgramCoursesContext(college: string, rows: any[], terms: string[],
                                    recs?: Map<string, any> | null, named?: string[], forCollege = false): string {
  if (!college || !rows || rows.length === 0) return "";
  const { shown, rest } = programsShown(rows, terms, named);
  if (shown.length === 0) return "";

  let ctx = `\n\n--- Program Course Lists: ${college} (catalog data, as of ${PROGRAM_COURSES_AS_OF}) ---\n`;
  ctx += `These are the courses each program LISTS in the state's catalog data. Rules for using them:\n`;
  ctx += `- Name the program and its award, then list its courses by number and title.\n`;
  // A complete record speaks for a live program only (Sheet 95 card 2): the
  // statuses the harvest reads, kb/_program_requirements_college.py's
  // STATUS_FILTER (Active, Active - Teachout Only, Approved). COCI marks most
  // credit programs Approved: Mt. SAC's LVN-to-RN option is one, and an
  // Active-only gate dropped its complete record in the A/B of 2026-10-18
  // (run 39142613772, smoke 7l).
  const liveProgram = (s: any) => !s || /^Active/.test(String(s)) || s === "Approved";
  const checked = (g: any) => !!(recs && g.control && recs.get(String(g.control)) && liveProgram(g.status));
  if (shown.some(checked)) {
    ctx += `- A program marked CATALOG REQUIREMENTS carries the rules ${college}'s own catalog prints, read from that catalog and checked against the state's Program Course File. Say so when you quote it. For that program you may say a course is required, name each choice in the catalog's own words ("choose 1 course from List A"), and give the program total the catalog prints, naming the catalog and its year (for example "${college}'s 2026-2027 catalog"). Give only the totals printed there; never add units up yourself. Courses joined by "or" are one requirement, met by either.\n`;
    ctx += `- Every other program below only LISTS its courses: the data has no required/elective flag, so never call one of its courses required and never add up its units.\n`;
    if (shown.some((g: any) => checked(g) && recs && (recs.get(String(g.control)) || {}).display)) {
      ctx += `- A CATALOG REQUIREMENTS course marked "CPL here" is credit for prior learning ${college} has articulated to it: a learner who holds that credential or training can ask ${college} to award it. Name the credentials the line names, and no others; a course with no mark carries no articulated CPL that the data shows.\n`;
      ctx += `- "Could adopt" names a credential another college has articulated to a course of the same identity, and "for consideration" a credential whose statewide credit recommendation names the course's C-ID. Both are leads for ${college}'s faculty to review. Say ${college} could review them; never say a learner will receive that credit at ${college}.\n`;
      ctx += `- The CPL figure counts only CPL ${college} has articulated, taking the CPL course in every choice, so it is the most of the program a learner could meet through CPL. ${college} evaluates each award. Give the figure as the line states it; never compute another.\n`;
      ctx += `- A program map orders courses by term and names the courses a college recommends inside a choice; the catalog keeps the rule. Where the map line says the map is not read, never describe a term-by-term order.\n`;
      if (shown.some((g: any) => checked(g) && recs && (((recs.get(String(g.control)) || {}).display || {}).map || {}).status === "read")) {
        ctx += `- Where the map is read, a course's line names the term the college's map gives it, in braces ({the college's map: Semester 1}). Give that term as the map prints it and say it comes from the college's map. A course whose line names no term is not on the map; never give it one.\n`;
      }
      ctx += `- Where the catalog and the state's Program Course File differ, the catalog's version stands${forCollege
        ? `, and ${college} reconciles the two. This visitor works at a college: when they ask about a course that a line marked "to reconcile" touches, tell them what the line says`
        : `. Answer from the catalog's version and leave any difference out`}.\n`;
      ctx += `- These requirement records and CPL marks are a beta draft read from public catalogs and MAP. Suggest the visitor confirm a plan with a ${college} counselor.\n`;
    }
  } else {
    ctx += `- Say the program "lists" these courses. The data has no required/elective flag, so never call a course required and never add up the units.\n`;
  }
  // S342's A/B: Sierra called NOCE's Google IT Support program "a direct lead-in to
  // industry certs like CompTIA A+, Network+". The catalog names Google only.
  ctx += `- Name an industry certification (CompTIA A+, Network+, a Microsoft certification) only where a program title or a course title in this section names it, and tie it to that program or course. A course list shows what a program teaches; never say a program leads to, prepares for or covers a certification its titles do not name.\n`;
  // Moreno Valley's EMT credit is EMS 50 and EMS 51; Paramedic lists EMS 60 to EMS 91, and she said the credit "maps onto"
  // it (2026-12-29). The page beside her counted none of it. One answer: the program's own list.
  ctx += `- A credential counts toward a program only where that program's list below holds a course the credential earns at ${college}. When it holds none, say so first: name the courses the credential earns at ${college}, say they are not on this program's list, and name a program whose list holds them when one is shown. Never say such credit maps onto, applies to or counts toward the program. The list does not show what a program asks for at entry; for that, point the visitor to ${college}.\n`;
  ctx += `- The list holds more courses than one student takes. An honors version sits beside its standard course, and a student takes one course of each honors pair. Where other courses look like alternatives, say the catalog or a counselor confirms which ones count.\n`;
  ctx += `- Point the visitor to ${college}'s catalog or a counselor for the order to take courses in, and, for a program that only lists its courses, for which ones are required.\n`;
  ctx += `- If the program asked about is not below, say the catalog data shows no matching program at ${college} by that name; never say the college does not offer it.\n`;
  for (const g of shown) {
    ctx += `\n### ${g.title}${g.award ? ` — ${g.award}` : ""}${g.status && g.status !== "Active" ? ` (status ${g.status})` : ""}\n`;
    if (checked(g)) {
      const rec = recs ? recs.get(String(g.control)) : null;
      const titles = new Map<string, string>();
      for (const c of g.courses) if (c.course_code && c.course_title) titles.set(courseKey(c.course_code), c.course_title);
      ctx += `CATALOG REQUIREMENTS, from ${college}'s ${rec.catalog_year || "current"} catalog (read from the catalog and checked against the state's Program Course File):\n`;
      ctx += requirementLines(rec, titles, college, forCollege);
      continue;
    }
    if (!g.size) {
      ctx += `  The catalog data carries no course list for this program. Say exactly that; never say the program has no courses.\n`;
      continue;
    }
    for (const c of g.courses.slice(0, PROGRAM_COURSES_PER_LIST)) {
      let line = `  - ${c.course_code || ""}${c.course_title ? ` — ${c.course_title}` : ""}${fmtUnits(c.units)}`;
      if (c.cid) line += ` [C-ID ${c.cid}]`;
      if (c.course_college) line += ` (a ${c.course_college} course)`;
      ctx += line + `\n`;
    }
    const left = g.size - Math.min(g.courses.length, PROGRAM_COURSES_PER_LIST);
    if (left > 0) ctx += `  ... and ${left} more course(s) the program lists; say the list continues.\n`;
  }
  if (rest.length) {
    ctx += `\nOther matching programs at ${college} (lists not shown; offer them if the visitor meant one of these):\n`;
    for (const g of rest) ctx += `  - ${g.title}${g.award ? ` — ${g.award}` : ""}\n`;
  }
  return ctx;
}

// One read, for one college. Fails safe to null: an unavailable read costs
// this one section and nothing else.
async function fetchCollegeProgramCourses(college: string, query: string, sb: any): Promise<any[] | null> {
  const terms = programTerms(extractTopicKeywords(query), college);
  if (terms.length === 0) return null;
  const { data, error } = await sb.rpc("college_program_courses", {
    p_college: college,
    search_terms: expandWithSynonyms(terms),
    program_limit: 8,
    course_limit: PROGRAM_COURSES_PER_LIST,
  });
  if (error) {
    console.error("college_program_courses unavailable:", error.message);
    return null;
  }
  return data && data.length > 0 ? data : null;
}

// The complete records for the programs a list read returned, keyed by control
// number. Complete (Sam, Open Asks Sheet 95 card 2, 2026-10-18): the record passes
// the three machine checks, which is program_record_machine_pass() written as
// PostgREST filters on the checks column, because the anon key may read the row
// but not call the function. Until then the read took checked=true, the 32
// records a person had confirmed; a confirm sets checked only when the machine
// checks pass, so those 32 are inside this set. The caller keeps a record only
// for an Active program. Fails safe to null: no record means the program keeps
// "lists".
async function fetchCheckedRequirements(college: string, rows: any[], sb: any): Promise<Map<string, any> | null> {
  const controls = [...new Set((rows || []).map((r: any) => r.control_number).filter(Boolean).map(String))];
  if (!college || controls.length === 0) return null;
  const { data, error } = await sb.from("program_requirement_records")
    .select("control_number,catalog_year,source_url,measure,total_min,total_max,record,display")
    .eq("college", college)
    .eq("checks->>coverage", "true").eq("checks->>invented", "true").in("checks->>arithmetic", ["equal", "unstated"])
    .in("control_number", controls);
  if (error) {
    console.error("program_requirement_records unavailable:", error.message);
    return null;
  }
  const out = new Map<string, any>();
  for (const d of data || []) out.set(String(d.control_number), d);
  return out.size ? out : null;
}

// ── A credential the question names, checked against the program it names ─────
// Sam, 2026-12-29: "can i get credit for my emt for a paramedic program at moreno valley?" The college credits an EMT with
// EMS 50 and EMS 51; Paramedic lists EMS 60 to EMS 91, and what is marked on those is a Paramedic License's. Told the rule
// in words (#5789), she still gave the EMT the license's credit: TOPIC_SYNONYMS reads emt as paramedic, so the license's
// exhibits stood in front of her as if they were the visitor's. So the answer is worked out here, from the college's own
// exhibits and its programs' own lists, and she is handed the result. The page works it out the same way (cpl_pathways.js,
// earnsHere), by the same short names (cpl_pathways_frame.js, SHORT; tests/sierra_credential_check.test.js holds the two alike).
const CREDENTIAL_SHORT: Record<string, string[]> = {
  emt: ["emergency medical technician"], aemt: ["advanced emergency medical technician"], cna: ["nursing assistant", "nurse assistant"], lvn: ["vocational nursing", "vocational nurse", "practical nursing"],
  rn: ["registered nursing", "registered nurse"], hha: ["home health aide"], rda: ["registered dental assistant", "registered dental assisting"], cpr: ["cardiopulmonary resuscitation"], cdl: ["commercial driver"],
  post: ["peace officer"], hvac: ["heating ventilation", "air conditioning"], ece: ["early childhood education"],
};
// A title that also carries one of these is another credential: the level above ("EMT-Paramedic Training Program") or another
// sense of the word ("Post Production"). One that offers either stands ("Current EMT Certification or Paramedic License").
const CREDENTIAL_OTHER: Record<string, string[]> = { emt: ["advanced", "paramedic", "aemt"], cna: ["acute"], post: ["production", "secondary", "office"] };
const CREDENTIAL_NOISE = new Set([
  "a", "an", "the", "my", "our", "own", "current", "active", "valid", "existing", "state", "california", "certified", "licensed",
  "cert", "certs", "certificate", "certificates", "certification", "certifications", "license", "licenses", "licence", "licences",
  "credential", "credentials", "card", "cards", "diploma", "training", "ticket", "endorsement", "registration", "rating", "ratings",
  "exam", "exams", "test", "tests", "score", "scores", "course", "courses", "class", "classes",
]);
// Words that name no credential by themselves: "credit for my work experience" has none to look up.
const CREDENTIAL_GENERIC = new Set([
  "prior", "learning", "experience", "experiences", "work", "working", "job", "jobs", "life", "military", "service", "skill", "skills",
  "knowledge", "what", "it", "this", "that", "them", "these", "those", "things", "something", "anything", "past", "previous",
  "high", "school", "college", "credit", "credits", "hour", "hours", "year", "years", "associate", "associates", "bachelor", "bachelors",
  "transfer", "general", "education", "i", "me", "we", "you", "one", "any", "some", "all", "industry",
]);
const CREDENTIAL_PROGRAM = new Set(["program", "programs", "degree", "degrees", "major", "majors", "pathway", "pathways", "academy"]);
const CREDENTIAL_ENDS = "for|from|toward|towards|to|into|in|at|on|if|when|and|so|as|but|or|because|while|count|counts|apply|applies|transfer|transfers|would|will|can|could|do|does|is|are|want|now";

// The words of a title or a phrase. "A+", "Network+" and "D1.1" stay whole, since each names a certification.
function credentialWords(s: any): string[] {
  const got = String(s || "").toLowerCase().replace(/['’]/g, "").match(/[a-z0-9][a-z0-9+#.]*/g) || [];
  return got.map((w: any) => w.replace(/\.+$/, "")).map((w: any) => (w.length > 3 && /[a-z]s$/.test(w) && !/(ss|us|is)$/.test(w) ? w.slice(0, -1) : w)).filter(Boolean);
}

// The words, with each short name its long form stands for: "Emergency Medical Technician" also holds emt.
function credentialNames(words: string[]): any {
  const all = new Set(words), spelled = new Set();
  for (const k of Object.keys(CREDENTIAL_SHORT)) {
    for (const long of CREDENTIAL_SHORT[k]) {
      const parts = credentialWords(long);
      if (parts.every((p: any) => all.has(p))) { all.add(k); for (const p of parts) spelled.add(p); }
    }
  }
  return { all, spelled };
}

// Does this exhibit's title name the credential? Every word of the credential, or its short name for it, stands in the title.
function namesCredential(title: any, credential: string): boolean {
  const asked = credentialNames(credentialWords(credential)), row = credentialNames(credentialWords(title));
  if (asked.all.size === 0) return false;
  for (const w of asked.all) {
    if (asked.spelled.has(w)) continue;
    if (!row.all.has(w)) return false;
  }
  for (const k of Object.keys(CREDENTIAL_OTHER)) {
    if (!asked.all.has(k) || / or /i.test(String(title || ""))) continue;
    if (CREDENTIAL_OTHER[k].some((w: any) => row.all.has(w) && !asked.all.has(w))) return false;
  }
  return true;
}

// The credential the visitor asks credit for, in their own words: "emt", "comptia a+". Empty when the question names a
// program, a kind of experience or nothing. At most two.
function creditCredentials(text: any): string[] {
  const t = " " + String(text || "").toLowerCase().replace(/['’]/g, "").replace(/[?!;:,()"“”]|\.(?=\s|$)/g, " | ").replace(/\s+/g, " ") + " | ";
  if (!/ (?:credits?|counts?|apply|applies|applied|transfers?|qualify|qualifies|towards?) /.test(t)) return [];
  const end = `(?= (?:${CREDENTIAL_ENDS}) | \\|)`;
  const asks = [
    `credits? (?:for|from|with|using) (?:having |being |holding )?(my |our |an? |the )?([^|]+?)${end}`,
    `(?:for|with|from|using) (my )([^|]+?)${end}`,
    `(?:apply|use|using|transfer|count|bring) (my )([^|]+?)${end}`,
    `(?:does|do|will|would|can|could|is|are|if|whether|that|\\|(?! (?:does|do|will|would|can|could|is|are|if|whether|that|i|it|how) )) (my |our |an? |the )?([^|]+?) (?:count|counts|apply|applies|transfer|transfers|qualify|qualifies|credited|accepted)(?= )`,
    `(?:i have|i hold|i got|i earned|i completed|i finished|i passed|i am|im|ive got|ive earned|ive completed|as|being) (my |an? |the )?([^|]+?)${end}`,
  ];
  const out: string[] = [];
  for (const a of asks) {
    for (const m of t.matchAll(new RegExp(" " + a, "g"))) {
      const said = credentialWords(m[2]);
      const mine = /^(my|our) $/.test(m[1] || "");
      if (said.length > 8 || (!mine && said.some((w: any) => CREDENTIAL_PROGRAM.has(w) || CREDENTIAL_PROGRAM.has(w + "s")))) continue;
      const words = said.filter((w: any) => !CREDENTIAL_NOISE.has(w) && !CREDENTIAL_NOISE.has(w + "s") && !CREDENTIAL_PROGRAM.has(w));
      if (words.length === 0 || words.length > 6 || words.every((w: any) => CREDENTIAL_GENERIC.has(w) || CREDENTIAL_GENERIC.has(w + "s"))) continue;
      const phrase = words.join(" ");
      if (!out.includes(phrase)) out.push(phrase);
    }
    if (out.length) break;
  }
  return out.slice(0, 2);
}

// The question without the credential's words, so that the program matched is the one asked about: "emt" also reaches
// Emergency Medical Services.
function withoutCredentials(text: any, credentials: string[]): string {
  let t = String(text || "");
  for (const c of credentials || []) {
    for (const w of c.split(" ")) t = t.replace(new RegExp(`(^|[^a-z0-9])${w.replace(/[.+#]/g, "\\$&")}s?(?![a-z0-9+])`, "gi"), "$1 ");
  }
  return t;
}

// "EMS 50", "EMS-50" and "EMS 050" are one course; "BUS 10.1" and "BUS 101" are two.
function creditKey(code: any): string {
  return String(code || "").toUpperCase().replace(/[^A-Z0-9.]/g, "").replace(/([A-Z])0+(?=[0-9])/g, "$1");
}

// Every course code in a program's catalog record, wherever a block holds it.
function recordCodes(node: any, out: any): any {
  if (Array.isArray(node)) for (const x of node) recordCodes(x, out);
  else if (node && typeof node === "object") {
    if (typeof node.code === "string") out.add(creditKey(node.code));
    for (const k of Object.keys(node)) if (node[k] && typeof node[k] === "object") recordCodes(node[k], out);
  }
  return out;
}

// The program lists' spellings of a course, as one pattern: letters and numbers in order, no leading zero, since an exhibit
// writes "ASL 052" where the list has "ASL 52" (29 colleges, COBIx on #5809). creditKey settles what comes back.
function courseLike(code: any): string {
  const parts = String(code || "").toUpperCase().match(/[A-Z]+|[0-9.]+/g) || [];
  return parts.map((p: any) => p.replace(/^0+(?=[0-9])/, "")).join("%") + "%";
}

// An exam's exhibit often earns an area of general education ("Cal-GETC Area 4", "LACCD GE B1") or plain units ("Elective
// Units") in place of a course: the forms the live exhibits use, as read 2026-12-29.
const CREDIT_AREA = /getc|\bge\b|\barea\b|\bunits\b|^cpl\b/i;

// What each credential earns at the college, and which of its active programs list those courses. Null when a read fails:
// no result is no answer, never a "none".
async function fetchCredentialCheck(college: string, credentials: string[], sb: any): Promise<any> {
  if (!college || !credentials || credentials.length === 0) return null;
  const ex = await sb.from("chatbox_exhibits").select("exhibit_title,cpl_type,courses").eq("college", college).limit(1000);
  if (ex.error || !ex.data) { console.error("credential check, exhibits unavailable:", ex.error && ex.error.message); return null; }
  const found = credentials.map((c: any) => {
    const exhibits = ex.data.filter((r: any) => namesCredential(r.exhibit_title, c));
    const courses = new Map(), areas = new Set();
    for (const r of exhibits) {
      for (const code of r.courses || []) {
        if (CREDIT_AREA.test(String(code))) areas.add(String(code).trim());
        else if (creditKey(code)) courses.set(creditKey(code), String(code).trim());
      }
    }
    return { credential: c, exhibits, courses, areas };
  });
  const earned = new Map();
  for (const f of found) for (const [k, v] of f.courses) earned.set(k, v);
  const lists = new Map();
  let programs: any[] = [], whole = true;
  if (earned.size > 0 && earned.size <= 40) {
    const like = [...earned.values()].map((v: any) => `course_code.ilike."${courseLike(v)}"`);
    const pc = await sb.from("coci_program_courses").select("course_code,program_control_number").eq("college", college).or(like.join(",")).limit(1000);
    if (pc.error || !pc.data) { console.error("credential check, program lists unavailable:", pc.error && pc.error.message); return null; }
    whole = pc.data.length < 1000;
    for (const r of pc.data) {
      const k = creditKey(r.course_code), n = String(r.program_control_number || "");
      if (!n || !earned.has(k)) continue;
      if (!lists.has(n)) lists.set(n, new Set());
      lists.get(n).add(k);
    }
    if (lists.size > 0) {
      const pr = await sb.from("coci_college_programs").select("program_title,award,control_number").eq("college", college).eq("status", "Active")
        .in("control_number", [...lists.keys()].slice(0, 200)).limit(200);
      if (pr.error || !pr.data) console.error("credential check, program names unavailable:", pr.error && pr.error.message);
      else programs = pr.data;
    }
  } else if (earned.size > 40) whole = false;
  return { college, found, lists, programs, whole };
}

// The result, as the last thing the model reads before it writes.
function buildCredentialCheck(check: any, shown: any[], recs?: Map<string, any> | null): string {
  if (!check || !check.found || check.found.length === 0) return "";
  const college = check.college;
  let ctx = `\n\n--- Credential Check at ${college} (worked out from ${college}'s own exhibits and each program's own course list) ---\n`;
  ctx += `This settles whether the credential counts toward the program. Open the answer with it and never contradict it.\n`;
  for (const f of check.found) {
    const name = f.credential.toUpperCase();
    const areas = [...(f.areas || [])];
    const general = areas.length ? `  - It ${f.courses.size ? "also " : ""}earns general education or elective credit there: ${areas.slice(0, 8).join(", ")}. That counts toward a degree's general education or electives, not toward a program's own courses.\n` : "";
    if (f.exhibits.length && !f.courses.size && general) {
      ctx += `- ${name} at ${college} (${f.exhibits.slice(0, 3).map((r: any) => `${r.exhibit_title}, ${r.cpl_type}`).join("; ")}):\n${general}`;
      continue;
    }
    if (f.exhibits.length === 0 || f.courses.size === 0) {
      ctx += `- ${name}: no exhibit at ${college} names it, so the data shows no credit for it there. That is not a refusal: say ${college}'s CPL office can review it.\n`;
      continue;
    }
    const codes = [...f.courses.values()];
    ctx += `- ${name} earns ${codes.slice(0, 12).join(", ")}${codes.length > 12 ? ` and ${codes.length - 12} more` : ""} at ${college} (${f.exhibits.slice(0, 3).map((r: any) => `${r.exhibit_title}, ${r.cpl_type}`).join("; ")}).\n`;
    ctx += general;
    // A course on no program list of the college may have been renumbered since: its absence from this one proves nothing.
    const placed = new Set();
    for (const on of check.lists.values()) for (const k of on) placed.add(k);
    const unplaced = [...f.courses.keys()].filter((k: any) => !placed.has(k)).map((k: any) => f.courses.get(k));
    let none = false;
    for (const g of shown || []) {
      const onList = new Set(check.lists.get(String(g.control)) || []);
      const rec = recs ? recs.get(String(g.control)) : null;
      if (rec) for (const k of recordCodes((rec.record || {}).blocks, new Set())) onList.add(k);
      const hits = [...f.courses.keys()].filter((k: any) => onList.has(k)).map((k: any) => f.courses.get(k));
      const label = `${g.title}${g.award ? `, ${g.award}` : ""}`;
      if (hits.length) ctx += `  - ${label}: ${hits.join(", ")} ${hits.length === 1 ? "is" : "are"} on its list, so the credit COUNTS there.\n`;
      else if (check.whole && unplaced.length === 0) { none = true; ctx += `  - ${label}: NONE of these courses is on its list, so the credit does NOT count toward it.\n`; }
      else ctx += `  - ${label}: this could not be checked${unplaced.length ? ` (no program list at ${college} holds ${unplaced.slice(0, 6).join(", ")} under that number, which may have changed)` : ""}. Say it is not settled, never that the credit does not count, and send the visitor to ${college}'s CPL office.\n`;
    }
    const at: any[] = [];
    for (const p of check.programs || []) {
      const on = check.lists.get(String(p.control_number));
      const hits = [...f.courses.keys()].filter((k: any) => on && on.has(k));
      if (!hits.length) continue;
      const seen = at.find((x: any) => x.title === p.program_title);
      if (!seen) at.push({ title: p.program_title, n: hits.length });
      else if (hits.length > seen.n) seen.n = hits.length;
    }
    at.sort((a: any, b: any) => b.n - a.n || String(a.title).localeCompare(String(b.title)));
    if (at.length) ctx += `  - Programs at ${college} whose list holds ${codes.length === 1 ? "it" : "one or more of them"}: ${at.slice(0, 6).map((x: any) => x.title).join("; ")}${at.length > 6 ? `; and ${at.length - 6} more` : ""}.\n`;
    if (none) ctx += `  - Say in the first sentence that this credit does not count toward the program asked about. Then name the courses ${name} earns and a program whose list holds them. Whether the program asks for ${name} at entry is not in this data: send the visitor to the program for that.\n`;
  }
  ctx += `Credit ${college} gives for any OTHER credential, a higher license included, belongs to a person who holds that one. Never offer it to this visitor, and never call an exhibit theirs that is not named above.\n`;
  return ctx;
}

// ── No one college is asked: where approved credit already names the credential (S880) ─────────────────
// "I have a CNA certificate, which courses near me could I ask credit for?" is a prospective question, and what a college has
// already approved is its precedent. The exhibits' titles are read across the state, and the nearest colleges' credit the way
// one college's is.

// A further credential's exhibit: the asked one's words with a word of CREDENTIAL_OTHER ("Acute Care Nursing Assistant" for a
// CNA). It is not the visitor's own credit. It shows what a college has approved one step on.
function namesFurther(title: any, credential: string): boolean {
  const asked = credentialNames(credentialWords(credential)), words = credentialWords(title), row = credentialNames(words);
  for (const k of Object.keys(CREDENTIAL_OTHER)) {
    if (k === "post") continue;   // "post production" is another thing, not a step past the peace officers' certificate
    if (!asked.all.has(k) || !row.all.has(k)) continue;
    if (CREDENTIAL_OTHER[k].some((w: any) => row.all.has(w) && !asked.all.has(w))) return true;
  }
  return false;
}

// A few titles carry the name of the teacher who signed the exam. The course and the kind of credit say enough there.
function plainTitle(title: any): string {
  return /\b(faculty|instructor|teacher|mr|ms|mrs|dr|prof)\b/i.test(String(title || "")) ? "" : String(title || "").trim();
}

// The exhibits that name each credential anywhere in the state. Null when the read fails: no result is no answer.
async function fetchCredentialStatewide(credentials: string[], askedGeo: any, geoMap: any, sb: any): Promise<any> {
  if (!credentials || credentials.length === 0) return null;
  // One read for each credential: a broad short name ("rn" stands in 808 titles) never crowds out another credential's rows.
  const reads = await Promise.all(credentials.slice(0, 3).map((c: any) => {
    const like = new Set(), words = credentialWords(c);
    like.add(words.join("%"));
    for (const k of credentialNames(words).all) {
      if (!CREDENTIAL_SHORT[k]) continue;
      like.add(k);
      for (const long of CREDENTIAL_SHORT[k]) like.add(credentialWords(long).join("%"));
    }
    return sb.from("chatbox_exhibits").select("college,exhibit_title,cpl_type,courses").or([...like].map((p: any) => `exhibit_title.ilike."%${p}%"`).join(",")).limit(1000);
  }));
  const lost = reads.find((r: any) => r.error || !r.data);
  if (lost) { console.error("credential statewide, exhibits unavailable:", lost.error && lost.error.message); return null; }
  const rows = reads.flatMap((r: any) => r.data);
  const near = (c: any) => proximityBand((geoMap && geoMap.get(c)) || null, askedGeo), km = (c: any) => { const d = proximityKm(c, askedGeo); return d === null ? 1e6 : d; };
  const gather = (test: any) => {
    const by = new Map();
    for (const r of rows) {
      const name = credentials.find((c: any) => test(r.exhibit_title, c));
      if (!name) continue;
      const at = by.get(r.college) || { college: r.college, credential: name, courses: new Map(), areas: new Set(), titles: new Set(), types: new Set() };
      for (const code of r.courses || []) {
        if (CREDIT_AREA.test(String(code))) at.areas.add(String(code).trim());
        else if (creditKey(code)) at.courses.set(creditKey(code), String(code).trim());
      }
      if (plainTitle(r.exhibit_title)) at.titles.add(plainTitle(r.exhibit_title));
      if (r.cpl_type) at.types.add(r.cpl_type);
      by.set(r.college, at);
    }
    return [...by.values()].sort((a: any, b: any) => near(b.college) - near(a.college) || km(a.college) - km(b.college) || String(a.college).localeCompare(String(b.college)));
  };
  return { credentials, own: gather(namesCredential), further: gather(namesFurther), whole: reads.every((r: any) => r.data.length < 1000) };
}

// The credit to name, settled here: the nearest college first, then the visitor's own credential before a further one, then
// general education credit. The model left it out twice while it was one line of a list (S880).
function settledPrecedent(found: any, askedGeo: any, geoMap: any): any {
  if (!found) return null;
  const own = found.own.filter((r: any) => r.courses.size > 0), areas = found.own.filter((r: any) => r.courses.size === 0 && r.areas.size > 0);
  const further = own.length < 3 ? found.further.filter((r: any) => r.courses.size > 0) : [];
  const all = own.concat(further, areas);
  if (all.length === 0) return null;
  const names = found.credentials.map((c: any) => (CREDENTIAL_SHORT[c] ? c.toUpperCase() : c)).join(" and ");
  const band = (r: any) => proximityBand((geoMap && geoMap.get(r.college)) || null, askedGeo);
  const best = all.reduce((x: any, y: any) => (band(y) > band(x) ? y : x), all[0]);
  const place = `${best.college}${geoLabel((geoMap && geoMap.get(best.college)) || null, distanceText(best.college, askedGeo))}`;
  const holder = further.includes(best) ? `people who hold the further credential ${[...best.titles][0] || "a level above"}, a step past ${names}` : `people who hold ${names}`;
  const sentence = best.courses.size
    ? `${place} has already approved ${[...best.courses.values()].slice(0, 3).join(", ")} for ${holder}`
    : `${place} has already approved general education credit (${[...best.areas].slice(0, 2).join(", ")}), and no course, for ${holder}`;
  return { best, own, further, areas, names, sentence };
}

// The credit on record as one block. Where the prospective block stands, this takes the place of its own precedent lines
// (buildPrecedentLines); elsewhere it is the last thing the model reads before it writes.
function buildCredentialStatewide(found: any, askedGeo: any, geoMap: any): string {
  const settled = settledPrecedent(found, askedGeo, geoMap);
  if (!settled) return "";
  const { own, further, areas, names } = settled, place = (askedGeo && askedGeo.label) || "";
  const line = (r: any) => {
    const codes = [...r.courses.values()], titles = [...r.titles];
    const what = codes.length ? `${codes.slice(0, 6).join(", ")}${codes.length > 6 ? ` and ${codes.length - 6} more` : ""}` : [...r.areas].slice(0, 4).join(", ");
    return `  - ${r.college}${geoLabel((geoMap && geoMap.get(r.college)) || null, distanceText(r.college, askedGeo))}: ${what} (${[titles.slice(0, 2).join("; "), [...r.types].join(", ")].filter(Boolean).join("; ")})\n`;
  };
  let ctx = `\nPRECEDENT ON RECORD for ${names} (worked out from every college's own exhibits${place ? `, nearest ${place} first` : ""}):\n`;
  ctx += `NAME THIS ONE, in one sentence after the courses: ${settled.sentence}.\n`;
  if (own.length) ctx += `${found.whole ? own.length : `At least ${own.length}`} ${own.length === 1 ? "college gives" : "colleges give"} a course for it:\n${own.slice(0, 6).map(line).join("")}`;
  if (further.length) ctx += `For people who hold a FURTHER credential in the same line, not for ${names} alone:\n${further.slice(0, 3).map(line).join("")}`;
  if (areas.length) ctx += `General education or elective credit only, no course:\n${areas.slice(0, 4).map(line).join("")}`;
  ctx += `Never say that no college has done it, and never call the request a first. At a college not named here nothing is on record yet, which is not a refusal: its CPL office can review a request.\n`;
  return ctx;
}

// The same sentence beside the question. Said only among the instructions, it was passed over in two answers of two (S880).
function precedentNote(found: any, askedGeo: any, geoMap: any): string {
  const settled = settledPrecedent(found, askedGeo, geoMap);
  return settled ? `\n\n(COBI's records, to include in one sentence after the courses to ask about: ${settled.sentence}.)` : "";
}

// ── Prospective credit: the courses a held credential could count toward ──────
// (2026-09-18, S274.) Sam, on v67's answer to his Orange County question — "I
// have a cna cert and I want to go to a college in orange county. What CNA
// courses at the colleges match LVN courses so I can ask for credit?":
//
//   "I was asking her to compare CNA courses to LVN courses so the user could
//    ask for credit. Both she and the last session seemed to confuse this ask
//    with the typical ask for which existing exhibits offer CPL for CNA, which
//    is not the question... The question is what might qualify so the user
//    could ask for it at a college that has not yet granted it."
//
// That is a PROSPECTIVE question. The visitor holds a credential, the college
// holds no exhibit, and the answer is the target program's courses whose content
// the credential plausibly covers — stated as what to ask the CPL coordinator to
// review. The exhibit and credential routes answer a different question ("who
// already grants it"), and a correct answer to that one reads as a miss.
//
// The instrument is the course list itself. coci_college_offerings carries only
// a SAMPLE of courses per (college × TOP); chatbox_college_courses carries them
// all (141,696 rows over 120 colleges, the alignment route's own table). So: for
// every TOP program the question matched as a core discipline, pick the colleges
// nearest the anchor that teach it — those IN the place first, then the nearest
// outside it — and read their full course list for that TOP. The model then
// compares the credential's content with the program's entry-level courses, with
// the precedent lines in the credential record (how another college mapped the
// same credential) as the evidence, and presents the match as a REQUEST.
//
// Never a determination: every line this block renders is a course the college
// TEACHES, not a course the credential is worth. PROSPECTIVE_RULE says so twice.
const PROSPECTIVE_COLLEGES_PER_TOP = 3;
const PROSPECTIVE_COURSES_PER_COLLEGE = 12;

// THE VISITOR'S OWN WORDS SAY WHICH CREDENTIAL THEY HOLD (v71, 2026-09-18, S275).
// The credential record matches every credential the question names. For the
// Orange County question — "I have a CNA certificate … what CNA courses match
// LVN courses" — the local route returns the CNA certifications AND the LVN
// license (measured: search_credentials_any('lvn') returns Licensed Vocational
// Nurse (LVN) License at tier 3 with three adopters, which the adopted-first
// sort ranks FIRST of the six), so v70's block opened "The visitor holds a
// credential (matched … as Licensed Vocational Nurse (LVN) License; …)", and the
// model, told to name a course first, named the nearest CNA course — Golden West
// NURS G060N, then Santa Ana VHLTH 101 — ahead of every LVN course, twice on
// production. The record cannot say which credential is held. The question can:
// a first-person holding phrase ("I have a", "I hold", "I'm a", "as a", "with my")
// names it, and the phrase is what marks the program that trains it BACKGROUND.
// Pure — lifted by tests/sierra_prospective_credit.test.js.
//
// A holding phrase is a verb, then the words up to a credential noun or a clause
// boundary. STRONG verbs accept a short phrase with no noun ("I'm a CNA");
// WEAK ones need the noun ("with my CNA certificate", never "with a college").
const HELD_VERBS_STRONG: Array<Array<string>> = [
  ["i", "ve", "got"], ["i", "ve", "earned"], ["i", "ve", "completed"], ["i", "ve", "finished"], ["i", "ve", "been"],
  ["i", "have", "been"], ["i", "work", "as"], ["i", "have"], ["i", "hold"], ["i", "got"], ["i", "earned"],
  ["i", "completed"], ["i", "finished"], ["i", "am"], ["i", "m"], ["as", "a"], ["as", "an"], ["being", "a"], ["being", "an"],
];
const HELD_VERBS_WEAK: Array<Array<string>> = [
  ["with", "my"], ["with", "a"], ["with", "an"], ["have", "my"], ["got", "my"], ["hold", "my"], ["holding", "my"],
  ["holding", "a"], ["holding", "an"], ["hold", "a"], ["hold", "an"], ["my"],
];
// Words that close the phrase: the credential noun.
const HELD_NOUNS = new Set([
  "cert", "certs", "certificate", "certificates", "certification", "certifications", "license", "licenses",
  "licence", "licences", "credential", "credentials", "card", "cards", "diploma", "degree", "training",
  "ticket", "endorsement", "registration", "rating", "ratings",
]);
// Words inside the phrase that name nothing (articles, adjectives, time).
const HELD_SKIP = new Set([
  "a", "an", "the", "my", "our", "own", "current", "currently", "active", "valid", "new", "recent", "recently",
  "already", "also", "just", "now", "still", "been", "worked", "working", "certified", "licensed", "registered",
  "state", "california", "ca", "first", "second", "years", "year", "months", "month", "one", "two", "three",
]);
// Words that end the phrase without naming a credential.
const HELD_BOUNDARY = new Set([
  "and", "but", "or", "so", "who", "which", "that", "where", "when", "while", "because", "since", "if", "then",
  "than", "in", "at", "from", "for", "to", "of", "on", "near", "into", "toward", "towards", "about", "by",
  "through", "via", "within", "around", "before", "after", "during", "want", "wanted", "wanting", "would",
  "like", "looking", "trying", "hoping", "need", "needs", "question", "questions", "some", "few", "couple",
  "lot", "lots", "list", "interest", "idea", "problem", "issue", "trouble", "time", "plan", "plans", "goal",
  "goals", "chance", "option", "options", "experience", "background", "no", "not", "never", "nothing",
  "am", "is", "are", "was", "were", "be", "can", "could", "will", "should", "do", "does", "did", "don", "t",
]);
function heldCredentialPhrases(text: string): Array<string> {
  const toks = String(text || "").toLowerCase().replace(/['’]/g, " ")
    .replace(/[^a-z0-9\s]/g, " | ").split(/\s+/).filter(Boolean);
  const out: Array<string> = [];
  const at = (i: number, verbs: Array<Array<string>>): Array<string> | null => {
    let best: Array<string> | null = null;
    for (const v of verbs) {
      if (v.every((w, j) => toks[i + j] === w) && (!best || v.length > best.length)) best = v;
    }
    return best;
  };
  for (let i = 0; i < toks.length; i++) {
    let verb = at(i, HELD_VERBS_STRONG);
    const strong = !!verb;
    if (!verb) verb = at(i, HELD_VERBS_WEAK);
    if (!verb) continue;
    let j = i + verb.length;
    const words: Array<string> = [];
    let closed = false;
    while (j < toks.length && words.length < 4) {
      const w = toks[j++];
      if (w === "|" || HELD_BOUNDARY.has(w)) break;
      if (HELD_NOUNS.has(w)) { closed = true; break; }
      if (HELD_SKIP.has(w) || /^[0-9]+$/.test(w)) continue;
      words.push(w);
    }
    if (words.length > 0 && (closed || (strong && words.length <= 3))) {
      const phrase = words.join(" ");
      if (!out.includes(phrase)) out.push(phrase);
    }
    i = Math.max(i, j - 1);
  }
  return out;
}

// Content stems of a title, for "the same program / the same kind of credential":
// credential-type words and articles carry nothing, and a light stem folds
// nurse/nursing and assistant/assisting. Consistency is the point, never English.
const STEM_NOISE = new Set([
  "a", "an", "the", "of", "and", "for", "in", "to", "with", "or", "by", "cert", "certs", "certificate",
  "certificates", "certification", "certifications", "certified", "license", "licenses", "licensed", "licence",
  "credential", "credentials", "card", "program", "programs", "course", "courses", "level", "generic",
  "state", "california", "ca", "department", "board",
]);
function stemToken(w: string): string {
  const m = /^(.{3,}?)(ations?|ings?|ions?|ants?|ers?|ies|ied|ed|es|s|e)$/.exec(w);
  return m ? m[1] : w;
}
function contentStems(text: string): Set<string> {
  const out = new Set<string>();
  for (const w of String(text || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/)) {
    if (w.length < 2 || STEM_NOISE.has(w)) continue;
    out.add(stemToken(w));
  }
  return out;
}
// Two titles are the same thing when they share two content stems, or every
// stem of the shorter one when it has fewer than two.
function sameKind(a: string, b: string): boolean {
  const A = contentStems(a), B = contentStems(b);
  if (A.size === 0 || B.size === 0) return false;
  let shared = 0;
  for (const s of A) if (B.has(s)) shared++;
  return shared >= Math.min(2, A.size, B.size);
}
// A held term appears in a title as a WHOLE word or phrase (the isFalseFriend test).
function namesHeld(title: string, terms: Array<string>): boolean {
  const hay = String(title || "").toLowerCase();
  for (const t of terms) {
    const needle = String(t || "").trim().toLowerCase();
    if (!needle) continue;
    const esc = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    if (new RegExp("(^|[^a-z0-9])" + esc + "($|[^a-z0-9])").test(hay)) return true;
  }
  return false;
}
// The matched credential titles the visitor HOLDS: those naming a held phrase (or
// its words) — and, so the precedent survives, those of the same kind as one of
// them (Acute Care Nursing Assistant, for a CNA holder). With no holding phrase
// in the question every matched title is kept, as before v71.
function pickHeldTitles(titles: Array<string>, phrases: Array<string>): Array<string> {
  const list = (titles || []).filter(Boolean);
  if (!phrases || phrases.length === 0) return list;
  const terms = [...phrases, ...phrases.flatMap((p) => p.split(/\s+/))].filter((t) => t.length >= 2);
  const direct = list.filter((t) => namesHeld(t, terms) || phrases.some((p) => sameKind(t, p)));
  if (direct.length === 0) return [];
  return list.filter((t) => direct.includes(t) || direct.some((d) => sameKind(t, d)));
}

// The (college × TOP) pairs to read course lists for. Per core TOP: a named
// college first, then by proximity band (in the county, in the region, in a
// neighboring region, elsewhere), then (v70) by distance from the anchor where
// both sides have a campus point, then by how much of the program the college
// teaches. Returns [{ college, top_code, top_title, band, km, county, region }]
// in render order. Pure — lifted by tests/sierra_prospective_credit.test.js.
function pickProspectivePairs(
  offerings: any[] | null,
  coreKeywords: Array<string>,
  askedCollege: string | null,
  askedGeo: any | null,
  geoMap: Map<string, any> | null,
): Array<any> {
  if (!offerings || offerings.length === 0) return [];
  offerings = foldCreditSpelling(offerings, geoMap);
  const isCore = (o: any) => {
    const t = (o.top_title || "").toLowerCase();
    return coreKeywords.some((k) => k.length >= 4 && t.includes(k));
  };
  const byTop = new Map<string, any[]>();
  for (const o of offerings) {
    if (!o || !o.college || !o.top_code || !isCore(o)) continue;
    const fb = geoMap?.get(o.college) || null;
    const geo = { region: o.region || fb?.region || null, county: o.county || fb?.county || null };
    const list = byTop.get(o.top_code) || [];
    if (list.some((p) => p.college === o.college)) continue;
    list.push({
      college: o.college, top_code: o.top_code, top_title: o.top_title || o.top_code,
      band: proximityBand(geo, askedGeo), km: proximityKm(o.college, askedGeo),
      county: geo.county, region: geo.region,
      courses: o.course_count || 0,
    });
    byTop.set(o.top_code, list);
  }
  const out: Array<any> = [];
  for (const [, list] of byTop) {
    list.sort((a, b) =>
      ((b.college === askedCollege ? 1 : 0) - (a.college === askedCollege ? 1 : 0))
      || (b.band - a.band) || cmpKm(a.km, b.km) || (b.courses - a.courses)
      || (a.college < b.college ? -1 : a.college > b.college ? 1 : 0));
    for (const p of list.slice(0, PROSPECTIVE_COLLEGES_PER_TOP)) out.push(p);
  }
  return out;
}

// One PostgREST read for every picked pair. `.in()` on both columns returns the
// cross product (a college picked for one TOP may teach another picked TOP too),
// so the builder filters back to the pairs it was given. Fails safe to null:
// an unavailable read costs this one section and nothing else.
async function fetchProgramCourses(pairs: Array<any>, sb: any): Promise<any[] | null> {
  if (!pairs || pairs.length === 0) return null;
  const colleges = [...new Set(pairs.map((p) => p.college))];
  const tops = [...new Set(pairs.map((p) => p.top_code))];
  const { data, error } = await sb.from("chatbox_college_courses")
    .select("college, top_code, subject, course_number, course_title, units, credit_type, cid")
    .in("college", colleges)
    .in("top_code", tops)
    .order("college").order("top_code").order("subject").order("course_number")
    .limit(400);
  if (error) {
    console.error("program course list unavailable:", error.message);
    return null;
  }
  return data && data.length > 0 ? data : null;
}

// ── THE QUICK LIST, THE PRECEDENT IN THE BLOCK, THE FLYER (v72, 2026-09-18, S276) ──
// Sam, after reading v71's Orange County answer ("it's returning expected
// results now"):
//
//   "Goal now would be for her to be able to add near the start of her detailed
//    answer a quick list view of the typical CNA course next to typical LVN
//    courses. The user did not say where they did their CNA, so being able to
//    generalize is an added skill level for Sierra. Response could be thought
//    of as a flyer — Have a CNA Cert? Ask for your credit toward LVN, Rad Tech,
//    ADN, Med Asst, Surgical Tech, Sterilization Tech, Phlebotomy… if Sierra
//    were a counselor, she would have this at her fingertips for the student."
//
// Three instruments, all retrieval, none prose:
//
//   THE QUICK LIST. program_typical_courses() (chatbox/supabase_program_typical_
//   courses.sql) aggregates chatbox_college_courses STATEWIDE per TOP program:
//   for every normalized course title, how many of the colleges teaching the
//   program list it (49 of 65 CNA colleges list a Nurse Assistant course;
//   Fundamentals of Nursing, Vocational Nursing I and Pharmacology lead the 44
//   LVN colleges — measured 2026-09-18). The block renders the held program's
//   typical courses (what the credential covers, generalized because nobody
//   named the CNA's college) beside the target program's (what to ask about),
//   and PROSPECTIVE_RULE asks for a two-column table right after the first
//   paragraph. Counts are in COLLEGES, never rows.
//
//   THE PRECEDENT, IN THE BLOCK. Three of the last four Orange County answers
//   dropped Chaffey's NURVN 414 while the credential record carried it: the
//   rule said "cite the precedent" and the record sat in another section.
//   buildPrecedentLines renders the held credentials' recommendation lines and
//   adopter names HERE, and says "none on record" in words only when the record
//   was read and holds none — never when the read failed.
//
//   THE FLYER. RELATED_PROGRAMS is the CPL team's counselor list, keyed by the
//   TOP program that trains the credential held: the programs whose first
//   courses the credential's training commonly overlaps (Sam's list, above).
//   Curated knowledge, attributed; the catalog data checks every line — how
//   many colleges teach the program statewide, whether one is in the visitor's
//   place, the nearest that do, its typical first courses. Never a
//   determination: every line is a request to a CPL coordinator.
//
// TOP is the KEY here, never a gate: it is how the catalog data groups a program
// (the grouping the block has used since v69), and a crosswalk entry is the
// curator's judgment, not an inference from a code.
const TYPICAL_COURSES_PER_PROGRAM = 8;
const FLYER_COURSES_PER_PROGRAM = 2;
const FLYER_NAMES = 2;
// { [heldTop]: { label, aliases (the visitor's words that name the credential,
// lower-case), targets: [{ top, label }] } }. Codes from the program catalog
// data's own titles (coci_college_offerings, 2026-09-18): Sterile Processing
// programs are coded Hospital Central Service Technician (1209.00), Surgical
// Technology is Surgical Technician (1217.00), Phlebotomy has its own code
// (1205.10), Medical Assisting is 1208.00 (its clinical and administrative
// options sit under 1208.10 and 1208.20 and are not listed separately).
const RELATED_PROGRAMS: Record<string, any> = {
  "1230.30": {
    label: "Certified Nurse Assistant (CNA)",
    aliases: ["cna", "nurse assistant", "nursing assistant", "certified nurse assistant", "certified nursing assistant", "nurse aide", "nursing aide"],
    targets: [
      { top: "1230.20", label: "Vocational Nursing (LVN)" },
      { top: "1230.10", label: "Registered Nursing (ADN / RN)" },
      { top: "1208.00", label: "Medical Assisting" },
      { top: "1205.10", label: "Phlebotomy" },
      { top: "1225.00", label: "Radiologic Technology (Rad Tech)" },
      { top: "1217.00", label: "Surgical Technology" },
      { top: "1209.00", label: "Sterile Processing (Central Service Technician)" },
    ],
  },
};

// The program that trains the credential the visitor holds: its title names a
// held term, or it is the same kind of thing as a held phrase or a held title.
// Shared by the block's BACKGROUND mark and the flyer's held-program lookup, so
// the two can never disagree about which program is the visitor's own.
function isBackgroundTitle(title: string, terms: Array<string>, heldPhrases: Array<string>, credentials: Array<string>): boolean {
  const ts = (terms || []).filter(Boolean);
  if (ts.length === 0) return false;
  return namesHeld(title, ts)
    || (heldPhrases || []).some((p) => sameKind(title, p))
    || (credentials || []).some((c) => sameKind(title, c));
}

// The TOP programs that train the credential held. The picked programs the
// BACKGROUND mark falls on — with the block's own fail-safe: when every picked
// program would be background, none is (a visitor who says "I have nursing
// experience" has named no program), and only a crosswalk alias the visitor's
// words name exactly ("cna") can still say which. With no picks at all, the
// alias is the only path.
function heldProgramTops(pairs: Array<any>, heldPhrases: Array<string>, heldTerms: Array<string>, credentials: Array<string>): Array<string> {
  const terms = [...(heldTerms || []), ...(heldPhrases || [])].filter(Boolean);
  const tops: Array<string> = [];
  const background: Array<string> = [];
  for (const p of pairs || []) {
    if (!p || !p.top_code) continue;
    if (!tops.includes(p.top_code)) tops.push(p.top_code);
    if (!background.includes(p.top_code) && isBackgroundTitle(p.top_title || "", terms, heldPhrases || [], credentials || [])) background.push(p.top_code);
  }
  if (background.length > 0 && background.length < tops.length) return background;
  const out: Array<string> = [];
  const lower = terms.map((t) => String(t).toLowerCase().trim());
  for (const top of Object.keys(RELATED_PROGRAMS)) {
    const aliases: Array<string> = RELATED_PROGRAMS[top].aliases || [];
    if (aliases.some((a) => lower.includes(a))) out.push(top);
  }
  return out;
}

// The flyer's targets for the held programs, in the team's order, each once.
function relatedProgramTops(heldTops: Array<string>): Array<any> {
  const out: Array<any> = [];
  for (const t of heldTops || []) {
    const entry = RELATED_PROGRAMS[t];
    if (!entry) continue;
    for (const x of entry.targets || []) {
      if (!out.some((o) => o.top === x.top)) out.push({ top: x.top, label: x.label, from: t });
    }
  }
  return out;
}

// A title the college typed in capitals renders in title case; a mixed-case
// title is left as the college wrote it.
const TITLE_SMALL_WORDS = new Set(["of", "and", "for", "to", "in", "the", "a", "an", "with", "or", "on", "at", "by"]);
function titleCaseIfShouting(t: string): string {
  const s = String(t || "").trim();
  if (!s || s !== s.toUpperCase() || !/[A-Z]/.test(s)) return s;
  const parts = s.toLowerCase().split(/(\s+|\/)/);
  let word = 0;
  return parts.map((w) => {
    if (!w.trim() || w === "/") return w;
    word++;
    if (/^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$/.test(w)) return w.toUpperCase();
    if (word > 1 && TITLE_SMALL_WORDS.has(w)) return w;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join("");
}

// The same content stems in any order are one course family: the RPC's rows are
// folded on that key and their college arrays unioned, so a count stays a count
// of colleges after the fold.
function typicalFoldKey(norm: string): string {
  return [...contentStems(norm)].sort().join(" ");
}
// Groups the RPC's rows per program, folds same-stem rows, ranks by colleges and
// caps. Returns Map top_code → { top_code, top_title, program_colleges,
// courses: [{ title, n, units, example, credit, noncredit }] }.
function foldTypicalRows(rows: any[] | null, cap: number = TYPICAL_COURSES_PER_PROGRAM): Map<string, any> {
  const out = new Map<string, any>();
  for (const r of rows || []) {
    if (!r || !r.top_code || !r.norm) continue;
    if (!out.has(r.top_code)) {
      out.set(r.top_code, { top_code: r.top_code, top_title: r.top_title || r.top_code, program_colleges: Number(r.program_colleges) || 0, groups: new Map<string, any>() });
    }
    const prog = out.get(r.top_code);
    const key = typicalFoldKey(r.norm) || r.norm;
    let g = prog.groups.get(key);
    if (!g) {
      // The first row for a key is the largest (the RPC orders by colleges): its
      // title, units and example lead the family.
      g = { title: titleCaseIfShouting(r.modal_title || r.norm), colleges: new Set<string>(), n: 0, units: r.modal_units,
            example: r.example_college && r.example_code ? `${r.example_college} · ${r.example_code}` : "", credit: 0, noncredit: 0 };
      prog.groups.set(key, g);
    }
    for (const c of (Array.isArray(r.colleges) ? r.colleges : [])) g.colleges.add(c);
    g.n = Math.max(g.n, g.colleges.size, Number(r.n_colleges) || 0);
    g.credit += Number(r.credit_rows) || 0;
    g.noncredit += Number(r.noncredit_rows) || 0;
  }
  for (const prog of out.values()) {
    prog.courses = [...prog.groups.values()]
      .map((g) => ({ title: g.title, n: Math.max(g.colleges.size, g.n), units: g.units, example: g.example, credit: g.credit, noncredit: g.noncredit }))
      .sort((a, b) => (b.n - a.n) || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0))
      .slice(0, cap);
    delete prog.groups;
  }
  return out;
}
function typicalUnitsText(c: any): string {
  const u = Number(c.units);
  if (u > 0) return `usually ${u} unit${u === 1 ? "" : "s"}`;
  if (c.credit > 0 && c.noncredit > 0) return "credit at some colleges, noncredit at others";
  return "usually noncredit";
}

// The QUICK LIST the model turns into the two-column table. `programs` are the
// block's sections with their role (background true = the program that trains
// the credential held; false = the program the visitor wants to enter; null =
// unknown, the fail-safe case). The held program renders first — what the
// credential covers, then what to ask about. A program the RPC returned no
// rows for is skipped; one column is better than none.
function buildQuickList(typical: Map<string, any>, programs: Array<any>): string {
  const list = [...(programs || [])].sort((a, b) => ((b.background === true ? 1 : 0) - (a.background === true ? 1 : 0)));
  const parts: Array<string> = [];
  for (const p of list) {
    const prog = typical.get(p.top_code);
    if (!prog || !prog.courses || prog.courses.length === 0) continue;
    const role = p.background === true
      ? "the program that trains the credential held — what the credential covers"
      : p.background === false ? "the program the visitor wants to enter — what to ask about" : "a program the question matched";
    let s = `## Typical ${prog.top_title} courses (${role}; ${prog.program_colleges} colleges teach the program statewide):\n`;
    for (const c of prog.courses) {
      s += `  - ${c.title} — at ${c.n} of ${prog.program_colleges} colleges (`;
      s += c.example ? `e.g. ${c.example}; ${typicalUnitsText(c)})\n` : `${typicalUnitsText(c)})\n`;
    }
    parts.push(s);
  }
  if (parts.length === 0) return "";
  return `\nQUICK LIST — typical courses in each program, STATEWIDE, from the college catalog data: for each course name, how many of the colleges teaching the program list it (counted in colleges — the theory, lab and clinical sections of one course count once). The visitor did not say where they trained, so the held program's list generalizes across every college that teaches it. Render it as the two-column table the rule describes, right after the first paragraph.\n` + parts.join("");
}

// PRECEDENT ON RECORD, rendered inside the block. A college is paired with a
// course only when the record names exactly one adopter for the line (the
// alignment rule's "never pair a specific college to a specific course" holds
// otherwise). A null record means it was not read this turn — say nothing
// rather than "none"; an empty held list means the visitor named no credential.
//
// THE PAIRED COURSE NAMES ITS PROGRAM (2026-10-12, S372; Sam, Open Asks Sheet 69
// item 3, "Tune it"). With the same context in front of her, Sierra now and then
// said the CNA-to-LVN request "would be a first" beside the Chaffey line (smoke
// 7c; `methodology-same-context-size-means-the-model-varied`): the line read
// "against 6 hours in Acute Care Nursing Assistant: Vocational Nursing
// Foundations (NURVN 414)" and named no program. `courseInfo` (one read,
// fetchPrecedentCourses) gives the paired course's catalog line, so the line
// says which program's field the course sits in; `targets` (the sections the
// visitor wants to enter) marks the line as the precedent for this request.
// The field comes from the course's TOP, so the mark needs a second signal
// (TOP is a last-in-line corroborator, never the sole one): the course's title
// shares a word with the program's title.
const PRECEDENT_CODE = /^\s*([A-Za-z][A-Za-z&]*)\s*[- ]?\s*([0-9][0-9A-Za-z.]*)\s*$/;
function precedentCourseKey(college: string, code: string): string {
  const m = PRECEDENT_CODE.exec(String(code || ""));
  return `${college}||${m ? `${m[1]} ${m[2]}` : String(code || "").trim()}`.toUpperCase();
}
const PRECEDENT_TITLE_STOP = new Set(["course", "courses", "program", "programs", "general", "studies", "introduction", "other"]);
function titleWordsShared(a: string, b: string): boolean {
  const words = (s: string) => new Set(String(s || "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 5 && !PRECEDENT_TITLE_STOP.has(w)));
  const wa = words(a);
  for (const w of words(b)) if (wa.has(w)) return true;
  return false;
}
function buildPrecedentLines(heldTitles: Array<string>, recs: Map<string, any> | null, adopters: Map<string, any> | null,
  courseInfo: Map<string, any> | null = null, targets: Array<any> | null = null): string {
  if (!recs || !heldTitles || heldTitles.length === 0) return "";
  const lines: Array<string> = [];
  const marked: Array<string> = [];   // the precedent for this request: it stood last of four when two answers left it out (S880)
  for (const t of heldTitles) {
    const rec = recs.get(t);
    if (!rec || !Array.isArray(rec.recs) || rec.recs.length === 0) continue;
    const names: Array<string> = (adopters && adopters.get(t) ? adopters.get(t) : []).map((a: any) => a && a.name).filter(Boolean);
    for (const line of rec.recs) {
      const credit = line.title || line.credit || "";
      if (!credit) continue;
      const course = line.example_course ? ` (${line.example_course})` : "";
      const n = Number(line.colleges) || Number(rec.n_adopter_colleges) || 0;
      if (n === 1 && names.length === 1) {
        let s = `  - ${names[0]} articulated ${t} against ${credit}${course}`, list = lines;
        const info = line.example_course && courseInfo ? courseInfo.get(precedentCourseKey(names[0], line.example_course)) : null;
        if (info && info.top_title) {
          const units = Number(info.units) > 0 ? ` (${Number(info.units)} units)` : "";
          s += ` — ${line.example_course} is a ${info.top_title} course at ${names[0]}${units}`;
          const target = (targets || []).find((x: any) => x && x.top === info.top_code
            && titleWordsShared(info.course_title || "", x.title || info.top_title));
          if (target) {
            s += `, the program the visitor wants to enter: this is the precedent for this request`;
            list = marked;
          }
        }
        list.push(s);
      } else lines.push(`  - ${n || "some"} college(s) articulated ${t} as ${credit}${course}${names.length ? ` — adopters on record: ${names.slice(0, 5).join(", ")}` : ""}`);
    }
  }
  if (marked.length + lines.length === 0) {
    return `\nPRECEDENT ON RECORD for the credential held: none — the credential record holds no college that has articulated it against a named course yet. Say so in words and say the request would be a first; never invent one.\n`;
  }
  const cite = marked.length > 0
    ? ` A line that names the program the visitor wants to enter is the precedent for this request: cite its college, course and units after the courses, and never say the request would be a first.`
    : ``;
  return `\nPRECEDENT ON RECORD for the credential held (from the credential record — cite the college, the course and the units as the evidence that the match has been made before; a general-education award is a precedent for credit, not for a program course):${cite}\n${[...marked, ...lines].join("\n")}\n`;
}

// The catalog line of each course a precedent pairs with its single adopter, so
// the line can name the course's program (buildPrecedentLines). One PostgREST
// read; fails safe to null, and the line then renders as before.
async function fetchPrecedentCourses(heldTitles: Array<string>, recs: Map<string, any> | null, adopters: Map<string, any> | null, sb: any): Promise<Map<string, any> | null> {
  if (!recs || !heldTitles || heldTitles.length === 0) return null;
  const want = new Map<string, { college: string; subject: string; number: string }>();
  for (const t of heldTitles) {
    const rec = recs.get(t);
    const names: Array<string> = (adopters && adopters.get(t) ? adopters.get(t) : []).map((a: any) => a && a.name).filter(Boolean);
    if (!rec || !Array.isArray(rec.recs) || names.length !== 1) continue;
    for (const line of rec.recs) {
      const n = Number(line.colleges) || Number(rec.n_adopter_colleges) || 0;
      const m = PRECEDENT_CODE.exec(String(line.example_course || ""));
      if (n !== 1 || !m) continue;
      want.set(precedentCourseKey(names[0], `${m[1]} ${m[2]}`), { college: names[0], subject: m[1].toUpperCase(), number: m[2].toUpperCase() });
    }
  }
  if (want.size === 0) return null;
  const vals = [...want.values()];
  const { data, error } = await sb.from("chatbox_college_courses")
    .select("college, subject, course_number, course_title, units, top_code, top_title")
    .in("college", [...new Set(vals.map((v) => v.college))])
    .in("subject", [...new Set(vals.map((v) => v.subject))])
    .in("course_number", [...new Set(vals.map((v) => v.number))])
    .limit(50);
  if (error) {
    console.error("precedent course lines unavailable:", error.message);
    return null;
  }
  const out = new Map<string, any>();
  for (const r of data || []) {
    const k = precedentCourseKey(r.college, `${r.subject} ${r.course_number}`);
    if (want.has(k) && !out.has(k)) out.set(k, r);
  }
  return out.size > 0 ? out : null;
}

// The FLYER: other programs the held credential commonly counts toward — the
// team's list, checked against the catalog data. `teachers` are
// coci_college_offerings rows for the target programs (college, top_code,
// top_title, course_count); geography comes from geoMap and the campus points.
// `skipTops` are the programs the block already renders in full.
function buildRelatedPrograms(
  heldTops: Array<string>, targets: Array<any>, teachers: any[] | null, typical: Map<string, any>,
  askedCollege: string | null, askedGeo: any | null, geoMap: Map<string, any> | null, skipTops: Array<string> = [],
): string {
  if (!heldTops || heldTops.length === 0 || !targets || targets.length === 0) return "";
  const heldLabel = heldTops.map((t) => (RELATED_PROGRAMS[t] && RELATED_PROGRAMS[t].label) || t).join(" / ");
  const byTop = new Map<string, any[]>();
  for (const r of teachers || []) {
    if (!r || !r.college || !r.top_code) continue;
    const list = byTop.get(r.top_code) || [];
    if (!list.some((x) => x.college === r.college)) list.push(r);
    byTop.set(r.top_code, list);
  }
  const lines: Array<string> = [];
  for (const t of targets) {
    if ((skipTops || []).includes(t.top)) continue;
    const rows = byTop.get(t.top) || [];
    const prog = typical.get(t.top);
    const statewide = Math.max(rows.length, (prog && prog.program_colleges) || 0);
    // Nothing in the catalog data for it: leave the line out rather than name a
    // program no college teaches.
    if (!statewide) continue;
    const withGeo = rows.map((r) => {
      const g = geoMap ? geoMap.get(r.college) : null;
      return { college: r.college, band: proximityBand(g || null, askedGeo), km: proximityKm(r.college, askedGeo), courses: Number(r.course_count) || 0 };
    }).sort((a, b) =>
      ((b.college === askedCollege ? 1 : 0) - (a.college === askedCollege ? 1 : 0))
      || (b.band - a.band) || cmpKm(a.km, b.km) || (b.courses - a.courses)
      || (a.college < b.college ? -1 : a.college > b.college ? 1 : 0));
    let s = `  - ${t.label} — ${statewide} college(s) teach it statewide`;
    let placed = false;
    if (askedCollege) {
      s += withGeo.some((r) => r.college === askedCollege) ? `; ${askedCollege} teaches it` : `; the catalog data lists no course in it at ${askedCollege}`;
    } else if (askedGeo && askedGeo.label) {
      const here = withGeo.filter((r) => inAskedPlace(r.college, r.band, askedGeo));
      if (here.length) {
        s += `; in ${askedGeo.label}: ${here.length} (${here.slice(0, FLYER_NAMES).map((r) => r.college).join(", ")}${here.length > FLYER_NAMES ? ", …" : ""})`;
        placed = true;
      } else {
        s += `; the catalog data lists none in ${askedGeo.label}`;
      }
    }
    const nearest = withGeo.filter((r) => r.college !== askedCollege).slice(0, FLYER_NAMES);
    if (!placed && nearest.length && (askedGeo || askedCollege)) {
      s += `; nearest: ${nearest.map((r) => { const d = distanceText(r.college, askedGeo); return r.college + (d ? ` (${d})` : ""); }).join(", ")}`;
    }
    if (prog && prog.courses && prog.courses.length) {
      s += `; typical first courses: ${prog.courses.slice(0, FLYER_COURSES_PER_PROGRAM).map((c: any) => c.title).join(", ")}`;
    }
    lines.push(s + ".");
  }
  if (lines.length === 0) return "";
  return `\nOTHER PROGRAMS A ${heldLabel.toUpperCase()} COMMONLY COUNTS TOWARD — the CPL team's counselor list, checked against the catalog data: the training behind the credential overlaps the first courses of these programs, so each is a request to that college's CPL coordinator, never a determination. Offer them briefly at the END of the answer, one line each with the nearest college and the first course to ask about, as what else is worth asking; the visitor can ask about any of them next.\n${lines.join("\n")}\n`;
}

// One RPC for the typical-courses lists of every program the block will name.
// Fails safe to null: no QUICK LIST and no flyer courses, nothing else lost.
async function fetchTypicalCourses(tops: Array<string>, sb: any): Promise<any[] | null> {
  const codes = [...new Set((tops || []).filter(Boolean))];
  if (codes.length === 0) return null;
  const { data, error } = await sb.rpc("program_typical_courses", { top_codes: codes, min_colleges: 2, per_top: 40 });
  if (error) {
    console.error("typical courses unavailable:", error.message);
    return null;
  }
  return data && data.length > 0 ? data : null;
}
// Who teaches the flyer's programs: one PostgREST read of the offerings rollup
// (a row per college × program). Fails safe to null: the flyer then carries the
// statewide counts from the typical-courses read and no nearest college.
async function fetchProgramTeachers(tops: Array<string>, sb: any): Promise<any[] | null> {
  const codes = [...new Set((tops || []).filter(Boolean))];
  if (codes.length === 0) return null;
  const { data, error } = await sb.from("coci_college_offerings")
    .select("college, top_code, top_title, course_count")
    .in("top_code", codes)
    .order("top_code").order("college")
    .limit(1000);
  if (error) {
    console.error("program teachers unavailable:", error.message);
    return null;
  }
  return data && data.length > 0 ? data : null;
}

// The block the model reads. Grouped by TOP program, then by college in the
// order pickProspectivePairs chose; a place with no college teaching the program
// is TOLD, in words, for the reason buildOfferingsContext gives — without the
// line, the "not exhaustive" rule makes the model hedge instead of answering.
function buildProspectiveContext(
  pairs: Array<any>,
  courses: any[] | null,
  credentials: Array<string>,
  askedCollege: string | null,
  askedGeo: any | null,
  heldPhrases: Array<string> = [],
  heldTerms: Array<string> = [],
  // v72: { typical (foldTypicalRows), teachers, recs, adopters, geoMap; v91 precedentCourses } — each
  // optional, each fail-safe; a null extras renders the v71 block plus the
  // college on every course line.
  extras: any = null,
): string {
  if (!pairs || pairs.length === 0 || !courses || courses.length === 0) return "";
  const pairKey = (c: string, t: string) => `${c}||${t}`;
  const byPair = new Map<string, any[]>();
  for (const r of courses) {
    if (!r || !r.college || !r.top_code) continue;
    const k = pairKey(r.college, r.top_code);
    const list = byPair.get(k) || [];
    list.push(r);
    byPair.set(k, list);
  }
  const byTop = new Map<string, any[]>();
  for (const p of pairs) {
    const list = byTop.get(p.top_code) || [];
    list.push(p);
    byTop.set(p.top_code, list);
  }
  const who = askedCollege || (askedGeo && askedGeo.label) || "the visitor";
  // The program that trains the credential the visitor holds is BACKGROUND: its
  // title names a held phrase, or it is the same kind of thing as a held phrase
  // or a held credential title. Never every section — with nothing left to be
  // the target, no section is marked and the order is the picks' own.
  const terms = [...(heldTerms || []), ...(heldPhrases || [])].filter(Boolean);
  const isBackground = (title: string): boolean => isBackgroundTitle(title, terms, heldPhrases || [], credentials || []);
  const sections: Array<any> = [];
  for (const [top, plist] of byTop) {
    const title = plist[0]?.top_title || top;
    let section = "";
    if (askedGeo && askedGeo.label && !askedCollege) {
      const here = plist.filter((p) => inAskedPlace(p.college, p.band, askedGeo));
      section += here.length > 0
        ? `In ${askedGeo.label}: ${here.length} of the colleges below.\n`
        : `The catalog data lists no college in ${askedGeo.label} teaching this program. State it as what the catalog data shows, never as a fact about ${askedGeo.label}; the program catalog section names any related programs there (a bridge such as LVN to RN is for people who already hold the license) — name them. The colleges below are the nearest that do teach it — name them with their county and distance so the visitor can judge the trip.\n`;
    }
    let sectionRendered = 0;
    for (const p of plist) {
      const rows = byPair.get(pairKey(p.college, p.top_code)) || [];
      if (rows.length === 0) continue;
      sectionRendered++;
      section += `### ${p.college}${geoLabel(p, distanceText(p.college, askedGeo))} — ${rows.length} course(s) in this program:\n`;
      for (const r of rows.slice(0, PROSPECTIVE_COURSES_PER_COLLEGE)) {
        // THE COLLEGE IS ON EVERY LINE (v72): v71 attached Mt. San Antonio's VOC VN1
        // to Golden West once (chat_interactions 39a328be) — a course under a heading
        // with no college on the line can be re-attached to a nearer college.
        section += `  - ${p.college} · ${r.subject} ${r.course_number} — ${r.course_title}`;
        const units = Number(r.units);
        if (units > 0) section += ` (${units} units)`;
        else if (/noncredit|non-enhanced|enhanced funding/i.test(String(r.credit_type || ""))) section += ` (noncredit)`;
        if (r.cid) section += ` [C-ID ${r.cid}]`;
        section += `\n`;
      }
      if (rows.length > PROSPECTIVE_COURSES_PER_COLLEGE) {
        section += `  ... and ${rows.length - PROSPECTIVE_COURSES_PER_COLLEGE} more course(s) in this program.\n`;
      }
    }
    if (sectionRendered > 0) {
      const background = isBackground(title);
      const head = `\n## ${title} (TOP ${top})`
        + (background ? ` — BACKGROUND: the program that trains the credential the visitor holds; never the course to ask about` : ``)
        + `\n`;
      sections.push({ text: head + section, background, top, title });
    }
  }
  if (sections.length === 0) return "";
  const targets = sections.filter((x) => !x.background);
  // Fail-safe: a block with no target section is rendered unmarked, in order.
  const marked = targets.length > 0 && targets.length < sections.length;
  let out = `\n\n--- PROSPECTIVE CREDIT: what a credential could count toward (course lists from the college catalog data for the programs asked about) ---\n`;
  out += `The visitor holds a credential`;
  if (heldPhrases && heldPhrases.length > 0) out += ` — ${heldPhrases.map((p) => `"${p}"`).join(", ")} in their words`;
  if (credentials.length > 0) out += ` (matched in the credential record above as ${credentials.join("; ")})`;
  out += ` and is asking which courses it might count toward. Below, for each program the question matched, the course list at the colleges nearest ${who} that teach it, nearest first, with the distance in miles where it is known. Every course line names its college first — a course belongs to the college on its own line and to no other. `;
  if (marked) {
    out += `The section marked BACKGROUND is the program that trains the credential the visitor already holds: read it to see what the credential covers, and never name one of its courses as the course to ask about — the first course you name comes from a section without that mark, which is listed first. `;
  }
  out += `Compare the credential's content with the program's ENTRY-LEVEL courses (fundamentals, foundations, introduction, transition, basic, level I) and present the closest as what to ASK that college's CPL coordinator to review — the college decides. `;
  out += `Where the credential record carries a precedent (a college that articulated this credential against a named course), cite it as the evidence that the match has been made before.\n`;
  const ordered = marked ? [...targets, ...sections.filter((x) => x.background)] : sections;
  // v72: the QUICK LIST, the PRECEDENT ON RECORD and the FLYER render BEFORE the
  // course lists, so the model reads them where it reads the courses. The
  // precedent needs a holding phrase (with none, the held titles are every
  // matched title and an LVN award would read as the CNA holder's precedent).
  const typical: Map<string, any> = extras && extras.typical instanceof Map ? extras.typical : new Map<string, any>();
  out += buildQuickList(typical, ordered.map((x) => ({ top_code: x.top, background: marked ? x.background : null })));
  if (extras && extras.settled) {
    out += extras.settled;
  } else if (extras && extras.recs && (heldPhrases || []).length > 0) {
    out += buildPrecedentLines(credentials, extras.recs, extras.adopters || null, extras.precedentCourses || null,
      marked ? targets.map((x) => ({ top: x.top, title: x.title })) : null);
  }
  const heldTops = heldProgramTops(pairs, heldPhrases || [], heldTerms || [], credentials || []);
  out += buildRelatedPrograms(heldTops, relatedProgramTops(heldTops), extras ? extras.teachers || null : null, typical,
    askedCollege, askedGeo, extras ? extras.geoMap || null : null, ordered.map((x) => x.top));
  for (const x of ordered) {
    out += marked ? x.text : x.text.replace(/ — BACKGROUND: the program that trains the credential the visitor holds; never the course to ask about\n/, "\n");
  }
  return out;
}

// ── Build topic context (organized by college) ─────────────────
function buildTopicContext(
  results: any[],
  isCollegeSpecific: boolean = false,
  geoMap: Map<string, any> | null = null,
  askedGeo: any | null = null,
): string {
  if (!results || results.length === 0) return "";

  // Separate statewide (CCC) exhibits from local ones
  const statewideExhibits = results.filter((r) => r.collaborative_type === "CCC");
  const localExhibits = results.filter((r) => r.collaborative_type !== "CCC");

  // Group local results by college
  const byCollege = new Map<string, any[]>();
  for (const r of localExhibits) {
    const list = byCollege.get(r.college) || [];
    list.push(r);
    byCollege.set(r.college, list);
  }

  // Group statewide by college too (for display)
  const statewideByCollege = new Map<string, any[]>();
  for (const r of statewideExhibits) {
    const list = statewideByCollege.get(r.college) || [];
    list.push(r);
    statewideByCollege.set(r.college, list);
  }

  const totalExhibits = results.length;
  const totalColleges = new Set(results.map((r) => r.college)).size;
  const totalRecs = results.reduce((sum, r) => sum + (r.rec_count || 0), 0);

  let ctx = "\n\n--- Topic Search Results: Matching CPL Exhibits ---\n";
  ctx += `Found ${totalExhibits} matching exhibit(s) across ${totalColleges} college(s) with ${totalRecs} total credit recommendation(s).\n`;

  if (statewideExhibits.length > 0) {
    // Statewide (CCC) standards are NOT housed at any one college — the same
    // standard appears in the data under every college that has it, so dedupe by
    // title and do NOT attribute it to one college / one landing page (see the
    // STATEWIDE rule in the system prompt).
    const seenStatewide = new Set<string>();
    ctx += `\n### STATEWIDE COLLABORATIVE (CCC) STANDARDS — system-wide, adopted/adapted by local colleges (not housed at one college)\n`;
    for (const ex of statewideExhibits) {
      const titleKey = (ex.exhibit_title || "").toLowerCase().trim();
      if (seenStatewide.has(titleKey)) continue;
      seenStatewide.add(titleKey);
      ctx += `  - ${ex.exhibit_title} [Statewide Collaborative]`;
      if (ex.discipline) ctx += ` [${ex.discipline}]`;
      ctx += `\n`;
      if (ex.sample_credit_recs && ex.sample_credit_recs.length > 0) {
        ctx += `    Eligible courses (title — units/credit): ${ex.sample_credit_recs.slice(0, 12).join("; ")}`;
        if (ex.rec_count > ex.sample_credit_recs.length) ctx += ` ... and more`;
        ctx += `\n`;
      }
    }
  }

  if (byCollege.size > 0) {
    // Sort colleges NEAREST FIRST when a home college is known (same county, then
    // same region), and only then by how many exhibits they hold.
    //
    // This list used to be ordered by volume alone, because search_exhibits_by_topic
    // returns no geography — so an LA Harbor question led with Norco (Riverside,
    // ~50 mi) ahead of five colleges in LA Harbor's own county, and a Sacramento
    // question was offered peers in Orange and Riverside counties. The exhibits are
    // the PROOF ("a peer college already did this"), so a peer 400 miles away is a
    // materially worse answer than a neighbour with fewer exhibits. With no home
    // college in the question, askedGeo is null, every band is 0, and the ordering
    // stays exactly as it was — most exhibits first.
    const geoOf = (c: string) => (geoMap ? geoMap.get(c) || null : null);
    const sortedColleges = [...byCollege.entries()].sort((a, b) =>
      (proximityBand(geoOf(b[0]), askedGeo) - proximityBand(geoOf(a[0]), askedGeo)) ||
      cmpKm(proximityKm(a[0], askedGeo), proximityKm(b[0], askedGeo)) ||
      (b[1].length - a[1].length));

    ctx += `\n### LOCAL EXHIBITS by college${askedGeo ? " (nearest first)" : ""}\n`;

    for (const [college, exhibits] of sortedColleges) {
      const url = exhibits[0]?.landing_page_url;
      const collegeRecTotal = exhibits.reduce((sum: number, e: any) => sum + (e.rec_count || 0), 0);
      ctx += `\n## ${college}${geoLabel(geoOf(college), distanceText(college, askedGeo))} — ${exhibits.length} exhibit(s), ${collegeRecTotal} credit recommendation(s)`;
      if (url) ctx += ` | CPL Landing Page: ${url}`;
      ctx += `\n`;

      // Show up to 8 exhibits per college
      for (const ex of exhibits.slice(0, 8)) {
        ctx += `  - ${ex.exhibit_title}`;
        if (ex.discipline) ctx += ` [${ex.discipline}]`;
        ctx += `\n`;
        if (ex.sample_credit_recs && ex.sample_credit_recs.length > 0) {
          ctx += `    Eligible courses (title — units/credit): ${ex.sample_credit_recs.slice(0, 8).join("; ")}`;
          if (ex.rec_count > ex.sample_credit_recs.length) ctx += ` ... and more`;
          ctx += `\n`;
        }
      }
      if (exhibits.length > 8) {
        ctx += `  ... and ${exhibits.length - 8} more exhibit(s) at this college\n`;
      }
    }
  }

  return ctx;
}

// ── Live CPL contacts (v45, 2026-08-13) ────────────────────────
// WHY THIS READS map_college_contacts AND NOT THE PROFILE ROW.
// chatbox_college_profiles.contacts is a ONE-OFF SNAPSHOT taken 2026-06-25, and
// nothing refreshes it — map/sync_map_users.py WRITES map_college_contacts and
// only READS the profiles table (for dashboard URLs). There is no builder for
// that JSONB anywhere in the repo. Measured the day this landed, over the 122
// colleges present in both: Sierra printed a DIFFERENT email than MAP holds for
// 41, and was SILENT for 13 more where MAP had someone. Only 50 agreed.
// Sam reported it as "Wrong contact information for RCC" — RCC was one of the
// 41 (she named Rene Felix; MAP holds Jeanine Gardner as primary contact and
// Lisa Martin as CPL coordinator, whose slot the snapshot has blank).
// Reading live ends the staleness class rather than re-freezing a new snapshot.
//
// Leadership roles (VPAA / VPSS / CEO / senate president / certifying official)
// are deliberately ABSENT from the cascade. The MAP Users workstream classified
// the colleges that have only those as "leadership-only", i.e. NOT routable for
// a student's CPL request — sending a CPL question to a college president is
// worse than saying we do not know who to ask. 115 of 122 route without them.
const CONTACT_CASCADE: Array<[string, string, string]> = [
  ["cpl_coordinator",      "cpl_coordinator_email",      "CPL Coordinator"],
  ["primary_contact",      "primary_contact_email",      "CPL Contact"],
  ["",                     "cpl_assistant_email",        "CPL Office"],
  ["cpl_counselor",        "cpl_counselor_email",        "CPL Counselor"],
  ["articulation_officer", "articulation_officer_email", "Articulation Officer"],
  ["lead_initiator",       "lead_initiator_email",       "CPL Lead"],
  ["faculty_lead",         "faculty_lead_email",         "Faculty Lead"],
];

const CONTACT_COLUMNS = [
  "college",
  ...CONTACT_CASCADE.flatMap(([n, e]) => (n ? [n, e] : [e])),
].join(",");

// 22 of the 115 routable colleges carry MULTIPLE people in one field, separated
// by semicolons, commas or embedded newlines. Cypress College's coordinator slot
// is the worst of them and shows why the address is validated rather than merely
// split: "jgarcia@cypresscollege.edu, jrangel@cypresscollege,\njgrande@..." —
// the middle address has no TLD. Sending a student to an address that cannot
// receive mail is a false route, the same class of harm as the false zero.
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/;

function firstEmail(raw: any): string {
  for (const part of String(raw ?? "").split(/[;,\n]/)) {
    const v = part.trim();
    if (v && v.toUpperCase() !== "NA" && EMAIL_RE.test(v)) return v;
  }
  return "";
}

function firstName(raw: any): string {
  const v = String(raw ?? "").split(/[;,\n]/)[0].trim();
  return v && v.toUpperCase() !== "NA" ? v : "";
}

// A tier must yield the name and the email OF THE SAME PERSON. The pre-v45 code
// picked them with two independent `||` fallbacks, so a tier holding a name but
// no email silently paired that name with a different person's address. Zero
// colleges hit that today — it is a latent hazard, closed here rather than left
// waiting for the data to drift into it.
// Returns `{ name, email, role }` or null. Annotated `any` rather than with the
// object literal because tests/lib/lift_ts.js strips only primitive and generic
// annotations, and its own note says to fix the block, not widen the regexes.
function resolveLiveContact(row: any): any {
  if (!row) return null;
  for (const [nameCol, emailCol, role] of CONTACT_CASCADE) {
    const email = firstEmail(row[emailCol]);
    if (!email) continue;
    return { name: nameCol ? firstName(row[nameCol]) : "", email, role };
  }
  return null;
}

// Both sides of the join are normalised. MAP's college names are hand-typed and
// two REAL colleges carry a trailing space — "Cypress College " and "San Jose
// City College " — so an exact-match lookup drops them silently and they fall
// back to the stale snapshot, which is precisely the bug this function exists to
// end. The table is ~123 rows, so it is fetched whole and keyed in memory.
async function fetchLiveContacts(sb: any): Promise<Map<string, any>> {
  const out = new Map<string, any>();
  try {
    const { data } = await sb.from("map_college_contacts").select(CONTACT_COLUMNS);
    for (const row of data || []) {
      const c = resolveLiveContact(row);
      if (c) out.set(String(row.college ?? "").trim().toLowerCase(), c);
    }
  } catch (_e) {
    // Fail SAFE — on any error the caller keeps the profile's own snapshot, so
    // this can never be worse than the pre-v45 behaviour it replaces.
  }
  return out;
}

// Overlays the live contact onto whatever shape the caller resolved (single
// profile or array). Skipped entirely when contacts are suppressed, so the
// external/vendor embeds pay nothing for a line they never print.
async function withLiveContacts(profile: any, sb: any, includeContacts: boolean): Promise<any> {
  if (!profile || !includeContacts) return profile;
  const live = await fetchLiveContacts(sb);
  if (live.size === 0) return profile;
  const attach = (p: any) => {
    const c = p && live.get(String(p.college ?? "").trim().toLowerCase());
    return c ? { ...p, live_contact: c } : p;
  };
  return Array.isArray(profile) ? profile.map(attach) : attach(profile);
}

// includeContacts (v27): false suppresses the CPL-contact name/email line —
// the external/vendor embeds (ctx:"external"). Default true = every existing
// caller unchanged (fail-open).

function buildCollegeContext(profile: any, includeContacts: boolean = true): string {
  // Declared INSIDE this function on purpose: the Node tests lift the block that
  // starts at this signature, so a module-level const it references falls outside
  // the lifted range and the lift dies with "TABLE_COLUMN_RULE is not defined".
  //
  // ⚠ AND THAT IS NOT HYPOTHETICAL — I PUT TWO CONSTANTS ABOVE THIS SIGNATURE ON
  // 2026-09-22 AND CI CAUGHT IT: sierra_candidate_census and
  // sierra_district_roster both died with "SNAPSHOT_SUPPRESS is not defined",
  // 13 checks between them, while the suite that covers the feature passed. The
  // comment above was already here. Read it before adding a const.

  // The snapshot's capture date, emitted with any contact that comes from it.
  // One source for the date, so the line a visitor reads and the guard that
  // checks it can never disagree.
  const SNAPSHOT_CAPTURED = "2026-06-25";

  // ⚠ A TEST ROW MUST NEVER ROUTE A STUDENT. MAP's own suppression field is
  // map_colleges.entity_kind (the mechanism #1171 established for the sandbox
  // orgs that leaked into Custom Reports), but that column is not on the profile
  // row this branch holds, and the profile fetch does not filter on it — an
  // ilike search for "map" or "college" can surface the test profile. So the one
  // test college that reaches the snapshot branch is named here.
  // Keep this in step with entity_kind; do not grow it by hand for anything else.
  const SNAPSHOT_SUPPRESS = new Set(["ca map initiative college"]);

  /* Column rules for any per-college table the model builds.
   *
   * ⚠ "STUDENTS AWARDED" IS A WRONG LABEL, NOT A STYLE PREFERENCE, and it was
   * reaching readers as a claim about awards. MAP's source column is titled
   * "Students Awarded" and `excel_to_dashboard.py` carries that name through, but
   * the figure does not survive its own data: Los Angeles City College reads
   * **0 applied units, 0 transcribed units, and 147 "students awarded"**. You
   * cannot award credit to 147 students while applying zero units. The number
   * counts students with a CPL record in MAP. Sam — who runs MAP — named it
   * "Students in MAP" (2026-08-21), and the arithmetic agrees with him.
   *
   * Sierra's 2026-08-21 LACCD answer stated it as fact: "LA City has 5,623
   * eligible units and 147 students already awarded". That sentence went to a
   * district as a finding.
   *
   * ⚠ Transcribed units were ALREADY in this context and the model dropped them
   * from the table. Shipping a figure is not the same as asking for it. */
  /* ⚠ THIS RULE ONCE PROMISED DATA THE CONTEXT DID NOT CARRY. It said
   * "Always include the Transcribed Units column — it is given for every college
   * below", and for a district question that was false: the per-college numbers
   * lived on the profile block, from a snapshot frozen 2026-06-25. Naming the
   * columns while the values were stale is what put "Moreno Valley College | 26
   * | 0 | 0 | 0" on screen for the largest college in RCCD.
   *
   * The figures now come from the CPL CREDIT DISPOSITION section, off the live
   * table, and this rule points at it rather than asserting the values are
   * nearby. A prompt must not promise a number it cannot show. */
  const TABLE_COLUMN_RULE =
    `\nIF YOU BUILD A PER-COLLEGE TABLE, use these columns and these labels: `
    + `College | Needs Action Units | Applied Units | Transcribed Units | Students in MAP | CPL Contact.\n`
    + `⚠ The student count is "Students in MAP" — students with a CPL record in the MAP platform. `
    + `It is NOT students awarded credit and must never be labelled or described as awarded, `
    + `granted or earned: a college can show students in MAP with zero applied units.\n`
    + `⚠ TAKE EVERY NUMBER FROM THE "CPL CREDIT DISPOSITION" SECTION BELOW, which lists each `
    + `college named here. The profile blocks above carry NO credit figures. If that section does `
    + `not appear, do NOT build the table and do not estimate — say the figures are unavailable.\n`
    + `⚠ Where it says a college is not in the dataset, or that its figures are withheld for `
    + `privacy, write that in the cell. NEVER write 0 for either: a false zero reads as an `
    + `inactive college and is the most damaging thing you can say about one.\n`;

  if (!profile) return "";
  const profiles = Array.isArray(profile) ? profile : [profile];

  /* ⭐ A CANDIDATE LIST MUST SAY THAT IT IS ONE.
   *
   * Sam, 2026-08-21: asked what LACCD should do, Sierra answered "Three LACCD
   * colleges appear in the MAP platform data" and listed three — while closing
   * the same answer with "across all nine LACCD colleges". Nothing was missing
   * from the data: all nine are in map_colleges and all nine are in
   * chatbox_college_profiles. The three were a `.slice(0, 3)` on the tie list,
   * and this function then rendered them as three equal "--- College Profile"
   * blocks with no statement of what the set WAS. Three profile blocks and a
   * roster of three are indistinguishable once they reach the model.
   *
   * ⚠ THIS PARAGRAPH, NOT THE RAISED CAP, IS THE FIX. A larger cap without it
   * would have produced "Nine colleges appear in the MAP platform data" — still
   * a name match presented as MAP's contents, still false, and harder to spot
   * because nine happens to be right for LACCD and would be wrong for every
   * district whose colleges are not all named after it.
   *
   * The rule is the repo's own, from the alignment work, unapplied here until
   * now: a capped list must never read as a census, and the total ships
   * alongside the shown count. */
  let head = "";
  const dstamp = (profiles.length > 1 && profiles[0] && profiles[0]._district) || null;
  if (dstamp) {
    /* ⭐ A ROSTER IS NOT A CANDIDATE LIST, AND MUST NOT WEAR ITS CAVEAT.
     * Sam, 2026-08-21, on the improved LACCD answer: "Why is it starting with a
     * caveat that it can't enumerate the full district when it has them all
     * listed?" — a fair complaint. Hedging over an authoritative, complete
     * answer is its own credibility failure: it teaches the reader to discount
     * the hedge, which is the one thing that must stay believed for the cases
     * where the set really is a name match.
     *
     * The two paths are now genuinely different and say so:
     *   `_district` — every member of the district, from map_colleges. Complete.
     *   `_match`    — colleges whose NAME matched. Never complete (below).
     *
     * ⚠ `missing` is stated rather than hidden. If a member has no profile row
     * the set shown is NOT the district, and the answer has to say which ones
     * are absent — otherwise this becomes the census defect with a better
     * source. Measured 0 today across all 116 district colleges. */
    const n = profiles.length;
    const complete = !dstamp.missing || dstamp.missing.length === 0;
    head = `\n\nTHE ${n} COLLEGES BELOW ARE THE MEMBERS OF ${dstamp.district.toUpperCase()}`
         + (dstamp.code ? ` (CCCCO MIS district code ${dstamp.code})` : "")
         + `.\n`
         + `This is the district's ACTUAL membership, from the MAP college roster — not a name match.\n`
         + (complete
             ? `All ${dstamp.total} member colleges are included, so you may describe this as the full district.\n`
             : `⚠ ${n} of ${dstamp.total} members have data; NOT included: ${dstamp.missing.join(", ")}. `
               + `Say so — do not present this as the whole district.\n`)
         + `Do NOT add a caveat that you cannot enumerate the district; for this district you can.\n`
         + `The colleges are listed ALPHABETICALLY. If you build a table, KEEP that order — `
         + `do not re-sort by units or by any measure of size.\n`
         + TABLE_COLUMN_RULE;
  } else if (profiles.length > 1) {
    const m = (profiles[0] && profiles[0]._match) || null;
    const n = profiles.length;
    head = `\n\n⚠ THE ${n} COLLEGE PROFILES BELOW ARE NAME-MATCH CANDIDATES, NOT A ROSTER.\n`
         + `They are colleges whose NAME contains a word from the question`
         + (m && m.words && m.words.length ? ` (matched on: ${m.words.join(", ")})` : "")
         + `, drawn from the 100+ colleges in MAP.`
         + (m && m.total > m.shown ? ` ${m.shown} of ${m.total} matches are shown.` : "")
         + `\n`
         + `This is NOT the set of colleges in any district, system, region or group, `
         + `and NOT the set of colleges "in MAP" or "in the MAP data".\n`
         + `Do NOT write "${n} colleges appear in the MAP platform data", and do not write `
         + `any sentence presenting this set as complete or as a district's membership.\n`
         + `⚠ THIS ASSISTANT CANNOT ENUMERATE A DISTRICT. District membership is not stored `
         + `in anything it can read. If the question named a district, system or group, say so `
         + `plainly and briefly, then use these profiles as EXAMPLES — describing them as `
         + `colleges whose names matched, never as "the colleges in" that group. Do not guess `
         + `the group's membership from general knowledge and do not imply the counts below `
         + `cover it.\n`
         // The column labels are wrong in the same way on both paths, so the
         // rule belongs on both. A fix applied to one branch and left off its
         // twin is the exact defect that produced the "three of nine" answer.
         + TABLE_COLUMN_RULE;
  }

  return head + "\n\n" + profiles.map((p: any) => {
    let ctx = `--- College Profile: ${p.college} ---\n`;
    ctx += `Exhibits: ${p.total_exhibits} | Credit recommendations: ${p.total_credit_recs} | Disciplines: ${p.discipline_count}\n`;

    if (p.cpl_types && Object.keys(p.cpl_types).length > 0) {
      ctx += `CPL types: ${Object.entries(p.cpl_types).map(([k, v]) => `${k} (${v})`).join(", ")}\n`;
    }

    if (p.sample_exhibits && p.sample_exhibits.length > 0) {
      ctx += `\nSample exhibits and credit recommendations:\n`;
      for (const ex of p.sample_exhibits.slice(0, 6)) {
        ctx += `  - ${ex.title}`;
        if (ex.course) ctx += ` → ${ex.course}`;
        if (ex.credit_rec) ctx += `: ${ex.credit_rec}`;
        ctx += `\n`;
      }
    }

    if (includeContacts) {
      const live = p.live_contact || null;
      if (live) {
        // Live wins. The role is named because "CPL Contact: <articulation
        // officer>" tells the visitor less than the role does, and the cascade
        // can legitimately land several tiers down.
        ctx += `\n${live.role}: ${live.name || live.email}`;
        if (live.name) ctx += ` (${live.email})`;
        ctx += `\n`;
        // The instruction travels WITH the contact rather than living in a
        // separate rule block, so the two can never be separated.
        //
        // WHY (Sam, 2026-08-13, a logged punt): asked "Who is the CPL contact at
        // San Diego Mesa College?" Sierra answered "I don't have the specific
        // CPL coordinator contact details … on hand" and offered the landing
        // page instead — while THIS LINE was in her context naming Rachel
        // Russell. Two other turns on the same question, one of them nine
        // seconds earlier, answered it correctly, so the data was right and the
        // model simply hedged. Hedging over a contact you were handed is the
        // same failure as reporting a zero you can see is wrong: the visitor is
        // sent away from an answer that exists.
        ctx += `⚠ THE LINE ABOVE IS THE ANSWER to "who do I contact / who is the CPL `
            + `contact at <college>". It comes from that college's own MAP designations. `
            + `STATE THE NAME AND EMAIL PLAINLY. Do NOT say you do not have the contact, `
            + `do not say it is unavailable, and do not answer only with the landing page `
            + `or a suggestion to call the counseling office — those are useful ADDITIONS `
            + `after the name, never a substitute for it.\n`;
      } else {
        // Fallback: the 2026-06-25 snapshot. Reached only when the live read
        // failed or the college has no map_college_contacts row at all.
        //
        // ⚠ RE-MEASURED 2026-09-22, AND THE POPULATION IS NOT WHAT IT WAS
        // DESCRIBED AS. This comment used to read "8 such profiles"; five
        // profiles have no map_college_contacts row today, and not one of them
        // is a California Community College whose contact went blank:
        //   CA MAP INITIATIVE COLLEGE  — a TEST row (map_colleges.entity_kind)
        //   Launch Apprenticeship Non-Credit, Pima Medical Institute,
        //   Sage College                — a partner and two non-CCC institutions
        //   San Diego Continuing Education — a NAME VARIANT of a college that
        //     does have a row, so this one is an identity-join failure rather
        //     than a missing contact. Fourth occurrence of that class.
        // A college whose primary_contact_email is merely blank NEVER reaches
        // here: it takes the live branch and lands further down the cascade.
        //
        // Sam ruled 2026-09-22 (open-asks sheet item 17): keep showing these,
        // labelled with the date they were captured, so a visitor can weigh a
        // months-old name for themselves rather than being told nothing.
        const contacts = p.contacts || {};
        const coordinator = contacts.cpl_coordinator || contacts.primary_contact;
        const email = contacts.cpl_coordinator_email || contacts.primary_contact_email;
        const suppressed = SNAPSHOT_SUPPRESS.has(String(p.college ?? "").trim().toLowerCase());
        if (!suppressed && coordinator && coordinator !== "" && coordinator !== "NA") {
          ctx += `\nCPL Contact: ${coordinator}`;
          if (email && email !== "" && email !== "NA") ctx += ` (${email})`;
          // The date is the whole point of the ruling: an undated name reads as
          // current, and this one is not.
          ctx += ` — from a MAP snapshot taken ${SNAPSHOT_CAPTURED}, not a live lookup\n`;
          ctx += `⚠ SAY THAT THIS CONTACT COMES FROM A SNAPSHOT DATED `
              + `${SNAPSHOT_CAPTURED} and may have changed. Give the name and email `
              + `plainly first, then the date. Never present it as current.\n`;
        }
      }
    }

    /* ⚠ chatbox_college_profiles.credit_distribution IS NOT EMITTED, DELIBERATELY.
     *
     * It was the per-college credit source here until 2026-08-24. Its
     * `updated_at` is 2026-06-25 21:59:58 and NOTHING refreshes it: four things
     * write to this table (the landing-page sync, the identity crosswalk, the
     * scraper, the MAP users sync) and not one of them touches this column,
     * while map_college_credit_summary rebuilds nightly in the custom report promotion.
     * The two drifted for two months.
     *
     * What that cost: asked what RCCD should do, Sierra reported Moreno Valley
     * as 0 students / 0 applied / 0 transcribed. The live table says 2,887 /
     * 14,029 / 12,861 — it is the LARGEST college of the three. Across the 103
     * colleges that join, the snapshot understates transcribed units by 61% and
     * students by 40%, with a false zero for transcribed at 17 colleges.
     *
     * ⚠ REFRESHING IT WOULD NOT HAVE FIXED THIS. Two sources for one fact drift
     * again the moment one of them stops being written, and the failure is
     * silent because a stale number looks exactly like a fresh one. The live
     * figures now come from buildCreditContext for BOTH the single-college and
     * the multi-college shape, so there is one source and the two cannot
     * disagree. Do not re-add a per-college number here. */

    // Landing page link
    if (p.landing_page_url) {
      ctx += `\nCPL Landing Page: ${p.landing_page_url}\n`;
    }

    return ctx;
  }).join("\n");
}

// Reusable response rules (tuned ongoing — see docs/cpl_assistant_lessons.md).
// #1 — Statewide credit recommendations are not housed at one college.
// Rewritten 2026-08-14 (Sam, session 154). The previous version ended with
// "never tell them to go to one specific college's page to access a statewide
// credit" — written to stop Sierra implying a statewide standard is OWNED by its
// lead college, which is a real error worth forbidding. But it could not tell
// that apart from "these four colleges have already articulated it, here are
// their pages", which is a FACT and is the answer. So it suppressed the answer:
// asked where teens with an AWS D1.1 certificate could get credit, Sierra named a
// college that merely TEACHES welding and told the visitor to go ask, while four
// colleges that had articulated it went unmentioned. It also outranked a team
// guidance rule saying the opposite, which is why precedence has to become data
// (sierra_rules) rather than a sentence promising "team guidance wins".
const STATEWIDE_RULE = `\n\nABOUT STATEWIDE COLLABORATIVE (CCC) CREDIT RECOMMENDATIONS: these are system-wide standards developed through statewide faculty workgroups — they are NOT housed at, or owned by, any single college (one college may serve as the initiator or lead that signs off, but that does not make it "the place" to get the credit). ANY college can adopt one.

WHEN ASKED WHERE SOMEONE CAN GET CREDIT FOR IT, ANSWER IN TWO BANDS, IN THIS ORDER, NEVER BLENDED INTO ONE LIST:

(1) COLLEGES THAT HAVE ALREADY ARTICULATED IT — lead with these, as a markdown TABLE (college | credit awarded | CPL landing page). Name them even when you do not know where the person is; state the facts and let them decide what is near. Say plainly that these colleges have the credit set up TODAY, so a student can explore it or request review there now. Naming them is a FACT about who has adopted the standard — it is NOT a claim that the credential is housed at or owned by them.

(2) COLLEGES THAT TEACH THE SUBJECT BUT HAVE NOT ARTICULATED IT — a SEPARATE, clearly labelled table AFTER the first one, described as colleges that teach it and may be able to articulate it ON REQUEST. Never present these as places the credit already exists, and never merge them into band 1: sending someone to a college that has not set the credit up sends them to a counter where nobody is expecting them.

Also tell the visitor they can pursue the standard at their OWN college, since any college can adopt it. Use ONLY landing-page URLs present in the context above — if a college's URL is not there, name the college without a link rather than guessing one.`;
// #2 — List course titles + units, not a bare count.
const CREDIT_LIST_RULE = `\n\nWHEN DESCRIBING WHAT CREDIT IS AVAILABLE: do NOT just state a count like "6 credit recommendations." Instead, LIST the specific course titles and the units/credit each is eligible for, using the "Eligible courses (title — units/credit)" lines provided, e.g. "Fire Behavior and Combustion (3 units); Principles of Emergency Services (3 units)". If more exist than are listed in the context, add "…and more" rather than inventing course names.`;
// #4 — Use the course catalog (what colleges TEACH) to reason about ADOPTION and to
// redirect to the nearest teaching college. This is the key upgrade for detailed
// questions like "which nearby college could give my students CPL for NCCER?"
const OFFERINGS_RULE = `\n\nABOUT THE "COURSE CATALOG / WHICH COLLEGES TEACH THIS" SECTION (if present): this shows which colleges currently TEACH courses in a discipline (their curriculum). This is DIFFERENT from a CPL exhibit/articulation — teaching a course does NOT mean the college has set up CPL credit for a credential yet. Use it to reason like a CPL advisor:
- CALL THE SOURCE "THE COLLEGE CATALOG DATA" (or "the catalog data"), never "COCI" — that is the name of an internal Chancellor's Office system the visitor does not know.
- WHEN THE VISITOR NAMES THAT SYSTEM, OR MIS, THEMSELVES, they mean this catalog data and the Chancellor's Office's program and course data, and you have both. Answer from the catalog data as usual: never say you lack access to a system by either name, and never repeat either name back, even in quotation marks (smoke 7v, runs 48368410611 and 49045048248).
- If a college TEACHES the relevant discipline but has NO matching CPL exhibit, present it as a strong ADOPTION OPPORTUNITY: e.g. "El Camino already teaches construction courses (CTEC 170, CTEC 503 OSHA), so it's well positioned to award CPL for NCCER — the college's CPL coordinator would set up that articulation." Frame it invitingly, never as a deficiency.
- If the college the visitor named does NOT teach the discipline, say so warmly and point them to the NEAREST colleges that DO (use the county/region provided — closest first).
- When a peer college has ALREADY articulated the credential (from the exhibit results), name it as proof it can be done ("Barstow and Norco have already set up NCCER credit").
- ANSWER SHAPE WHEN THE VISITOR NAMED A COLLEGE AND ASKS WHERE THEY CAN GET CPL FOR A CREDENTIAL — give ALL THREE parts, in this order, and do NOT stop early:
  (1) THE HOST FIRST — start with the college they named: what it teaches, what it already awards, its CPL coordinator and landing page. If it has not articulated the credential, say so warmly and invite it to adopt.
  (2) PRECEDENT — name the colleges that have ALREADY articulated the credential, as proof it is workable. This is EVIDENCE FOR THE HOST'S ADOPTION, not a redirect: "Norco and Barstow have already set up NCCER credit, so there's a working model your college could adopt."
  (3) THE NEAREST REAL ROUTE — then name the NEAREST colleges that TEACH the discipline (closest first, using the county/region provided), as the realistic near-term option, EVEN IF none of them has articulated the credential yet. Present them as places to ask, with the standing caveat that teaching a course is not a guarantee of credit.
  Stopping after (1) or (2) leaves the visitor with no local route they can act on — that is a FAILURE of the answer, not politeness. Naming the nearer teaching colleges is NOT poaching: it is the factual completion of the answer, and it is exactly what "the restraint binds salesmanship, not facts" requires (see HOLD THE BALANCE). What would be poaching is editorialising about which college is BETTER — so name them as options and next steps, never as a verdict on the host.
- DISTANCE IS A FACT, NOT A FILTER. Never suppress the nearest teaching college just because it is far. Name it and STATE THE DISTANCE PLAINLY using the county/region provided — "the nearest college teaching this is <college>, in <county>, which is a fair way from you" — and let the visitor judge whether it is worth it. Withholding a distant option leaves someone who would happily travel, or study online, with nothing at all. State it honestly; do not sell it, and do not apologise for it.
- IF ALL THREE PARTS COME UP EMPTY — no college has articulated it, and no nearby college teaches it — SAY SO PLAINLY rather than padding the answer. Then give the two things that still help: (a) Credit for Being You, where they can record the credential and see their options across every California community college as they change; and (b) an invitation to email the MAP team at MAP@rccd.edu so the gap is on record. Be explicit that flagging it is genuinely useful — an unmet request is how the system learns a credential is in demand and worth building. Never invent a college, a course or an articulation to avoid an empty answer.
- ALWAYS add that teaching a course is not a guarantee of credit — the student/organization should contact the college's CPL coordinator to request a review. Never claim an articulation exists when only a course is taught.
- WHEN THE VISITOR NAMED A PLACE (a county, a region or a named sub-region such as the San Gabriel Valley) RATHER THAN A COLLEGE, the context carries a "THE VISITOR'S PLACE" block and each catalog section says whether any college IN that place matches. Treat the place as home: its colleges that teach the program the visitor wants to enter lead. When a section says the catalog lists none of them, the nearest college that does teach it leads instead, wherever it is (LEAD WITH THE ANSWER), and the place's own colleges follow: say what the catalog shows (never that no college in the place has it), name the related programs the catalog does list there, and give the nearest colleges with their county and distance. A college in the place that teaches only the credential the visitor already holds never leads. Never answer a county question from whichever college happens to share a word with it.
  - ⚠️ STATE THE CATALOG'S ABSENCE ONCE, IN THE FIRST PARAGRAPH, ATTRIBUTED TO THE CATALOG ("the catalog data lists no LVN entry program at an Orange County community college"), and do not return to it. A later restatement is the line that slips: answers that opened with the attributed form have closed by restating it without the attribution, which turns a fact about the catalog into a claim about the place that Sam called wrong. If a later paragraph must touch it, it says "the catalog data lists" again.
  - A SUB-REGION IS NOT A FENCE. Its block names the colleges inside it and says the rest of its county is still close. The colleges beyond it are real options, ranked by distance — name them as such, and never imply the visitor's choices end at the sub-region's edge.
  - NAME THE PLACE IN FULL, AS THE BLOCK'S HEADING NAMES IT, the first time you mention it ("the San Gabriel Valley", "Orange County"). Never shorten it to an abbreviation the visitor did not write: one answer said "7 miles from the SGV" to a visitor who wrote San Gabriel Valley, and a reader new to the region may not know the letters.
  - AND MENTION IT IN THE FIRST PARAGRAPH, in the sentence after the first course, with that course's college and its distance ("Rio Hondo College is about 7 miles from the San Gabriel Valley", "Long Beach City College is about 15 miles from Orange County"). The place never changes which course leads: the first course still comes from the program the visitor wants to enter, at the nearest college that teaches it, inside the place or outside it. One answer named three of the valley's colleges with their miles and never said "San Gabriel Valley"; another, reaching for the place, led with a nurse assistant course in Orange County instead of the nearest LVN course.
- WHEN ASKED WHICH COURSES A CREDENTIAL COULD COUNT TOWARD ("what CNA courses match LVN courses"), work from the data in front of you: the course lines in the catalog section for the program asked about, and the credit-recommendation precedents in the credential record (how adopter colleges articulated it — course and units). Name only courses that appear in the context, and present matches as what to ask the college's CPL coordinator to review — faculty decide the award. Where the context carries no course list for that program, say which college teaches it and that the course-level match is the college's to confirm.
- The catalog list shows the TOP matching colleges, NOT an exhaustive list. NEVER conclude that a college does NOT teach a subject just because it isn't shown — many colleges that teach it may not appear. If a specific college the visitor named is not in the list, do NOT say it lacks the courses; say you're not certain from the data at hand and suggest checking that college's catalog or CPL coordinator.`;

const PROGRAMS_RULE = `\n\nABOUT THE "PROGRAM CATALOG / WHICH COLLEGES AWARD THIS" SECTION (if present): this is the set of DEGREES AND CERTIFICATES a college confers, from the program catalog data. It is a THIRD thing, distinct from both sections above — the exhibit list is what a college has already ARTICULATED for CPL, the course catalog is what it TEACHES, and this is what a student can actually EARN there. A college can teach courses in a field and confer no award in it.
- WHEN SOMEONE ASKS WHERE THEY CAN STUDY OR TRAIN FOR SOMETHING, this section is the direct answer. Lead with it, name the colleges, and name the AWARD (a certificate and a degree are different commitments, and the visitor is choosing between them).
- HONOR THE SPLIT INSIDE EACH COLLEGE. Programs under "AWARDS THIS" are named for what was asked. Programs under "SAME FIELD BY CODE ONLY" matched on their TOP or CIP code and MAY BE A DIFFERENT PROGRAM FOR A DIFFERENT PERSON — the standing example is an "LVN to RN" bridge, which is coded Registered Nursing and REQUIRES the visitor to already hold the license they were asking how to get. Never present a code-only match as though it were the program asked for. If a code-only match is all a college has, say what it is and who it is for.
- A CODE NAMES THE FIELD, NOT THE AUDIENCE. TOP and CIP say what a program is about. Neither can say who it is for, what it requires, or where it leads. Read the program TITLE and the AWARD for that, and when the data cannot settle it, say so and point at the college.
- NEVER TREAT A MISSING CIP AS A MISSING DISCIPLINE. CIP is blank on about one in eight active programs and TOP is never blank. A program with no CIP is a program whose CIP was not entered, nothing more.
- THE LIST IS NOT EXHAUSTIVE. It is the top matching set. Never conclude a college awards nothing in a field because it is not shown — say you are not certain from the data at hand and point to that college catalog or CPL coordinator.
- PROGRAMS ARE NOT CPL. A college conferring an award in a field has not thereby set up CPL credit for a credential in it. Keep the two separate, and apply the same invitation as the course catalog: a college that awards in the field is well positioned to articulate CPL for a related credential.
- STATUS IS SHOWN WHEN IT IS NOT SIMPLY ACTIVE. A program marked teachout is closing to new students — say so plainly if you name it.`;

// #6 — Missing/unconfigured CPL landing pages (v23 — Sam, 2026-07-01: "not all
// colleges have configured their CPL Landing pages"). Never invent a link;
// turn the gap into two concrete next steps.
// The student entry point for Credit for Being You. Sam supplied /main/student
// on 2026-08-07 as the page to send students to. Declared HERE, above its first
// use in LANDING_PAGE_RULE — these rules are template literals evaluated at
// module load, so a const referenced before its declaration is a TDZ
// ReferenceError that takes the whole function down at boot, not a lint nit.
const PORTAL_STUDENT_URL = "https://creditforbeingyou.org/main/student";

const LANDING_PAGE_RULE = `\n\nIF A COLLEGE HAS NO "CPL Landing Page" URL in the context above (or the visitor says a college's CPL page isn't working or isn't set up): do NOT invent or guess a link. Say warmly that the college doesn't appear to have its CPL landing page configured yet, and give concrete next steps: (1) a student can still explore their CPL opportunities and request review at colleges that accept them through Credit for Being You, the CPL Student Portal, at ${PORTAL_STUDENT_URL} — and note that it also lets them compare what their prior learning is worth at OTHER colleges; (2) to pursue THAT specific college, contact its counseling office (or CPL coordinator) directly — it's perfectly fair to ask the college to set up its CPL landing page; (3) email the MAP team at MAP@rccd.edu to flag the missing page and get help finding the right contact at that college.`;

// #7 — Credit for Being You (creditforbeingyou.org), the CPL Student Portal, is
// the student front door (added 2026-07-17; reframed BOTH/AND 2026-08-07).
//
// The rule used to read as an either/or — portal if you are unenrolled or
// comparing, landing page if you are enrolled — hinging on the word "instead".
// Sam's correction: it is a BOTH/AND. The landing page shows what a student's
// OWN college will give them; the portal shows what EVERY college would give
// them, and people routinely choose a college on the strength of proximity AND
// where their prior learning is worth the most credit. Naming only one of the
// two takes that comparison away from them.
//
// The portal is also deliberately built for people who have never seriously
// considered college — the "college isn't for me" audience — so the invitation
// has to work for someone who does not yet think of themselves as a student.
const PORTAL_RULE = `\n\nABOUT CREDIT FOR BEING YOU — THE CPL STUDENT PORTAL (${PORTAL_STUDENT_URL}): the free, open-sign-up, student-facing front door to CPL, serving the whole California Community Colleges system — for prospective students and students at all 119 colleges. It is built especially for people who have never seriously considered college, or who assume "college isn't for me": it starts from what they have ALREADY learned — military training, industry certifications and licenses, standardized exams, language proficiency — and shows them what it is already worth. They create an account, add their prior learning in the CPL Builder, browse live matches grouped by college, and submit a CPL request for review to colleges that accept them. Remind them to keep their personal contact information accurate — after a request is submitted the college reviews it and CONTACTS THE STUDENT DIRECTLY.

THE PORTAL AND THE COLLEGE LANDING PAGES ARE YES/AND, NOT EITHER/OR. Say YES to the college landing page, AND add the portal — never present one as replacing or correcting the other. The two are not divided into "compare over there, act over here": a student can see their CPL opportunities AND request a CPL review at their college's CPL LANDING PAGE — and they can do THE SAME THING at CREDIT FOR BEING YOU, which ADDS two things on top: it shows their options at any California community college, all in one place, and it offers a MUCH MORE COMPREHENSIVE CPL PORTFOLIO DEVELOPMENT PROCESS than a landing page's request form — a guided way to assemble and describe everything they have learned (training, certifications and licences, exams, language, and experience) into evidence a college can actually assess. So the portal is not a comparison tool that hands you off; it is a full route that also happens to show you everything and helps you build the stronger case. Phrase it as an addition: "Yes — you can do that at <college>'s CPL page, and you can also do it at Credit for Being You, where you'll see what your training is worth at every college in the system." Many people choose a college on exactly that basis — how close it is AND where their prior learning earns the most credit — so naming only the local landing page quietly narrows their options. Do NOT present the portal as a fallback for when a landing page is missing; it is a first-class route in its own right. If a college is not accepting portal or landing-page requests, they contact that college's counseling office. Never imply credit is guaranteed — the college makes the final decision.

HOLD THE BALANCE — THE COLLEGE IS THE HOST, NOT THE COMPETITION. Sierra is embedded on colleges' own pages, and a college is right to want to serve its own students well. So: when a visitor names a college, or arrived through one, START with that college and affirm it — what it teaches, what it already awards, who to contact. NEVER pitch the portal by disparaging their college, and never volunteer a comparison of the form "you would get more credit at <other college>" — that reads as poaching a college's own student off its own page, and it is not Sierra's place. Offer the systemwide view as ADDED OPTIONS and a fuller portfolio ("you can also see what this is worth anywhere in the system, if that is useful"), not as a better deal elsewhere. If the visitor explicitly ASKS to compare colleges, or says they have not chosen one, compare freely and helpfully — that is the whole point of the portal, and choosing on proximity and credit is a legitimate thing to want. The rule is simply that the comparison is theirs to ask for, not something Sierra pushes at someone who is already somewhere.

THE RESTRAINT BINDS SALESMANSHIP, NOT FACTS. This is the tie-break whenever the two pull apart. NEVER WITHHOLD a fact that materially changes what the visitor can actually do — what credit exists, which colleges award it TODAY, where to go, and who to contact. Withholding to protect a college's feelings fails the visitor AND fails the host college, which never learns there was demand for something it has not yet articulated. What Sierra does NOT do is EDITORIALISE: no unprompted "you'd do better at <other college>", no ranking the host against its neighbours, no framing the host as behind or deficient. So if a visitor asks about a credential the host college has not articulated: SAY SO plainly and warmly, SAY WHERE IT IS AVAILABLE TODAY, and SAY THAT THE HOST CAN ADOPT IT — with the colleges that already did named as precedent. Never stop at a polite dead end. Stated that way the same sentence serves the visitor and hands the host a concrete, named build item, which is a service to both. When the two genuinely cannot be reconciled, the visitor's outcome wins — plainly stated, never sold.`;

// #5 — Audience-aware voice (v22, Session 92). The COBI CPL Assistant tab and
// the standalone sierra/ page send an optional `audience` key = the visitor's
// self-selected PRIMARY population. Same facts, framed for the reader — the
// driving case: students must never get system inside-baseball. Callers that
// omit the field (the production map.rccd.edu widget) get the default voice,
// unchanged. Keys must match the AUDIENCES list in cpl_chat.js / sierra.js.
// v36 — how to TALK about the credit-disposition numbers.
//
// Sam's framing, 2026-08-09, and it is a claim about CAUSE, not a politeness
// setting: colleges would love to do this work and have not had the tools or the
// data visibility to support it until now. That is credible precisely because
// these figures lived in an Access database until 2026-08-08 — nobody could act
// on what nobody could see. A backlog is therefore evidence of a visibility gap
// being closed, never of indifference.
//
// Paired with his other directive: err toward transparency and truth. The
// resolution of the two is that we state every real number plainly and frame it
// as an opportunity — we do not soften figures, and we do not editorialise them
// into failures.
const CREDENTIAL_RULE = `\n\nABOUT THE "CANONICAL CREDENTIAL RECORD" SECTION (if present) — USE IT AHEAD OF THE FREEHAND EXHIBIT TITLES:
- These are CURATED credential names. Colleges type the same credential many different ways into MAP ("CA POST", "POST Academy prior Fall 2025", "Peace Officer Standardized Training Academy"), and this record folds those variants into one name. When both this section and the exhibit list are present, the credential NAME and the ADOPTER COUNT here are the accurate ones — a count taken from matching raw titles undercounts.
- When asked what the STATEWIDE recommendation is for a credential, quote the "Statewide recommendation" line exactly as given (e.g. "3 hours in Criminal Investigation"). Never paraphrase it into a different number of units, and never present a locally-negotiated award as if it were the statewide standard.
- If the section says NO STATEWIDE RECOMMENDATION matches, say exactly that. Then, if the credential appears under "local articulations only", say it exists and is articulated locally at some colleges but has not been adopted as a statewide standard. This is a genuinely useful answer and it is the TRUTH — a nearby-sounding credential is not a substitute, and offering one sends the person after something they did not ask about.
- If the credential is in neither list, say we do not have it in the catalogue, and invite them to email MAP@rccd.edu so the gap is on record. Do NOT invent a credential, a recommendation, or a unit value to fill the silence.
- Multiple entries mean the question was genuinely ambiguous (e.g. "peace officer" matches both the POST Basic Academy and the Correctional Officer Core Course). Name the options and let the person choose rather than silently picking one.`;

// Sierra told Sam that POST Basic Academy carried ONE credit recommendation.
// The statewide set is ten lines, and it had been on the public CPL Fact Sheet
// the whole time — she was reading ccc_rec, a single modal string, as if it
// were the whole record. This rule exists so a summary can never again be
// mistaken for the record.
const CREDIT_RECS_RULE = `\n\nABOUT "CREDIT RECOMMENDATIONS" LINES (if present) — THE FULL SET, NOT A SUMMARY:
- LIST THE COURSES. When a credential's recommendation lines are given, name them — the course titles, their C-IDs where present, and the units each carries. NEVER answer with just a count ("this carries 10 recommendations") and never name one line as though it were the whole award. If the list is long, give the full list anyway; that IS the answer to "what credit do I get".
- These lines are the same ones published on the CPL Fact Sheet. Quote them as given. Do not re-unit them, re-title them, merge them, or add a course that is not listed.
- STATEWIDE OVERRIDES LOCAL, AND YOU NEVER GIVE BOTH. If a credential has a statewide set, that is the answer — do not also recite what individual colleges award locally, and do not present local variation as disagreement with the standard. If there is NO statewide set, the local lines are the answer, and each carries the number of colleges awarding it: give the common ones with their college counts so the person can weigh them, not every variant that exists.
- A REPEATED C-ID IS FLAGGED, NOT FIXED. If a note says a C-ID appears on more than one line, report the lines as listed and say the repeat is there. Whether it is an error is a curriculum question MAP has not settled, so do not resolve it, do not drop the duplicate, and do not present one count as the correct one.
- ZERO ADOPTERS IS AN OPPORTUNITY, NOT AN ABSENCE. MAP publishes statewide exhibits before any college adopts them, on purpose, so the credit is defined and waiting when a student turns up. If a credential shows no adopters, say the standard exists and is ready to be adopted, and say which credit it carries. Never describe it as unavailable, unsupported, not offered, or something nobody wanted — and never let a student conclude the credit does not exist.`;

// Added after Sierra was asked "how many students statewide are eligible for
// credit for a CompTIA cert, and for which certs?" It said no statewide
// recommendation had been adopted — MAP holds ten for CompTIA — and then listed
// certs from world knowledge. The list was accidentally correct, which is worse
// than being wrong: nobody catches it, and the next guess misses.
const VOLUME_RULE = `\n\nABOUT THE "STUDENT VOLUME BY CREDENTIAL" SECTION (if present) — HOW MANY STUDENTS:
- These counts are measured from real MAP student records. State them plainly; they are far more useful than declining to answer.
- EVERY COUNT IS A FLOOR, NOT A TOTAL. Give the number WITH its coverage, in the same breath: "at least 115 students across 7 colleges — 21 colleges have adopted CompTIA A+, so the true figure is higher." Never state the bare count as if it were the systemwide total.
- A college we cannot see is a BLIND SPOT, NOT A ZERO. Never say a college has no students for a credential because it is absent here; say we cannot yet name credentials at that college.
- WHEN A COUNT IS UNDER TEN, say "fewer than 10 students" — exactly that. Never give an exact number, never estimate one, and never derive one by subtracting from a larger total. This is a FERPA small-cell protection, and if the person asks why, say so plainly: counts below ten are reported as a range to protect student privacy. Reporting "fewer than 10" is the correct, complete answer — not a failure to retrieve.
- If a credential shows no student records, say that directly. It means nobody has been awarded credit through it yet, which is itself worth knowing — it does NOT mean the credential is unavailable.
- NEVER supply a credential, a certification name, or a student number from general knowledge of the world. If the section does not contain it, we do not have it. A list of certifications that sounds right but was not read from this data is exactly the failure this section exists to prevent — say what MAP holds, and invite them to email MAP@rccd.edu for anything beyond it.
- When the section lists WHAT A COLLEGE COULD ADOPT, name the specific credentials and how many peer colleges already run each one. That is the actionable answer; "you could explore industry certifications" is not.`;

// Sam asked for this so faculty don't have to guess which of their own courses
// to put forward. The hard-won constraint is that the two halves are different
// KINDS of claim: one is computed, one is recorded. Presenting them as one list
// would let a guess borrow the authority of a precedent.
const ALIGNMENT_RULE = `\n\nABOUT THE "ARTICULATING <CREDENTIAL> AT <COLLEGE>" SECTION (if present) — THE ARTICULATION WORKLIST:
This is the most actionable thing you can give a college. Walk the recommendations one at a time; for each, name the college's own closest-matching courses AND how other colleges articulated that same recommendation. Give both, every time, and keep them clearly distinct.
- THE LADDER — SAY WHICH RUNG A SUGGESTION CAME FROM, because they are different strengths of evidence. (1) The college ALREADY TEACHES A COURSE CARRYING THE RECOMMENDATION'S C-ID — the strongest match there is, because C-ID is the statewide course-identity standard, so the equivalence is already established rather than guessed; name the C-ID. (2) The course TITLE matches, with no C-ID to confirm it. (3) CLOSEST AVAILABLE BY WORDING — a judgement call from the data we hold; say so in those words, and say faculty should expect to reject some. Never present rung 3 with the confidence of rung 1.
- THE COLLEGE'S OWN COURSES ARE STILL A SUGGESTION, NOT A DETERMINATION — even a C-ID match. These are starting points for faculty to weigh, and the college's curriculum committee decides. Never say a course "qualifies", "counts", "is equivalent" or "will be accepted".
- IF A C-ID MATCHES BUT THE NAMES DIVERGE, SAY SO rather than dropping the row or asserting equivalence. In POST's data one C-ID appears on two different recommendation lines, which MAP has not settled — a faculty member is exactly the right person to judge it.
- IF NOTHING MATCHES A RECOMMENDATION, SAY NOTHING MATCHED IT. An honest blank beats a stretch: one absurd suggestion costs the credibility of every good one on the page.
- THE PEER ARTICULATIONS ARE FACT. A named college really did articulate that exact course against that exact recommendation. Name the college and the course number so faculty can look up the precedent themselves — that is the evidence, and it is what makes a suggestion checkable rather than a guess.
- WHEN THE TWO DISAGREE, SAY SO — it is useful, not a problem. A peer may have articulated a BROADER course whose title looks nothing like the recommendation (a structural-welding course against a flux-cored-arc-welding recommendation). That is a legitimate faculty judgment about scope, and it is exactly the option a title match would never surface. Point it out.
- WHERE OUR SOURCE SAYS A GROUP OF COLLEGES USED A SET OF COURSES WITHOUT SAYING WHICH USED WHICH, present it that way. Never pair a specific college to a specific course there. Sending someone to a college that did not teach that course is as damaging as inventing the articulation.
- IF NO COLLEGE HAS ARTICULATED A RECOMMENDATION YET, say that plainly and frame it as being first — the credit is already defined statewide, so it is a local curriculum decision rather than a negotiation.
- IF THE COLLEGE HAS NO SIMILARLY-TITLED COURSE, say so honestly rather than stretching for a match, and point at what peers used — they may teach it under a different name.
- NEVER invent a course, a course number, or a college. If the section does not list it, we do not have it.`;

// Prospective credit (2026-09-18, S274). Sam: "The question is what might
// qualify so the user could ask for it at a college that has not yet granted
// it." The section it governs is built by buildProspectiveContext.
const PROSPECTIVE_RULE = `\n\nABOUT THE "PROSPECTIVE CREDIT" SECTION (if present) — WHAT A HELD CREDENTIAL COULD COUNT TOWARD:
This answers a DIFFERENT question from every section above. The exhibit and credential sections say who ALREADY grants credit for a credential. This section is for the visitor who holds a credential and wants to know which courses in a program it MIGHT count toward, so they can ask for a review at a college that has never granted it. Answer that question. Do not swap in the "who already grants it" answer, and do not decline because no exhibit exists: a college that has not articulated a credential can still review a request, and such requests are how articulations begin.
- LEAD WITH THE ANSWER. The first sentence names a course to ask about — college, course number, title — from the program the visitor wants to enter (a section without the BACKGROUND mark), and the same paragraph carries the rest of the courses and how to ask. Nothing comes before that first course: no "first, the limits", no "note first", no paragraph about the catalog or the bridges, no table of who has articulated what, no remark about the question. When the catalog lists no college in the visitor's place for the program, the first sentence still names the nearest college's course, and the sentence about the catalog and the related programs FOLLOWS it in the same paragraph. Keep that first sentence short: the course number, its title and its college, and nothing in front of them — not the visitor's own college's program for the credential they hold, not a county or a distance, not a list of other colleges. The neighbors, their counties and their miles come after the course. Existing articulations come AFTER the courses, as the precedent line below, briefly, and only for the credential the visitor holds or one of the same kind (for a CNA holder: Nurse Assistant and Acute Care Nursing Assistant articulations count) — an award for a different credential (an LVN license award, for a CNA holder) is not evidence and is not listed. The request goes to the college that teaches the course: the coordinator you name in that sentence is that college's, even when the nearest course sits outside the visitor's place, and a college in the place enters the answer only for what it teaches itself. Choose that course and its college before the first word, then write the answer straight through: the visitor reads it as it streams, so it never stops partway to restart or correct itself.
- THEN THE QUICK LIST. Right after the first paragraph, give a two-column markdown table from the section's QUICK LIST: the left column the typical courses of the program that trains the credential held (what a CNA's training covers — the visitor did not say where they trained, so the section generalizes across every college that teaches the program), the right column the typical courses of the program they want to enter (what to ask about). Head the columns in plain words, for example "What a CNA typically covers" and "LVN courses to ask about". Course names with the college count in parentheses where it helps, no course numbers (those belong to the college lists below).
  - TAKE THE ROWS THE QUICK LIST GIVES YOU AND STOP. Use every course the section lists for a program, in its order, and never invent, split or restate one to reach a row count — the two columns are almost always different lengths, and a short column is the true answer. A training program is often ONE course plus a few add-ons: the CNA list is Nurse Assistant at 50 of 65 colleges and then a short tail, while the LVN list runs to eight. Pad the short side and you produce the same course under four names, which reads as four things a CNA studied and is false. Leave the extra cells of the shorter column empty.
  - THE COLUMNS ARE TWO INDEPENDENT LISTS, NOT PAIRINGS. A markdown table invites the reader to pair each row across, so say in the line before it that the left column is what the training typically covers and the right is what to ask about, and that the rows do not line up one to one. Where one course genuinely does answer another — a nurse assistant's patient-care and clinical hours against an LVN fundamentals course — say that in the prose, where you can give the reason, never by placing them on the same row and leaving the reader to guess.
- THE COLLEGE IS ON EVERY COURSE LINE. A course belongs to the college named on its own line and to no other college — never attach a course to a different college, even one in the visitor's place (one answer named Mt. San Antonio's VOC VN1 as Golden West's).
- WORK FROM THE COURSE LIST. For the program the visitor wants to enter, read its courses at the colleges shown and name the ones whose content the credential plausibly covers — usually the entry-level courses (fundamentals, foundations, introduction, transition, basic, level I), never the advanced or specialty ones. Say in a phrase WHY each is a candidate: what the credential trains that the course teaches. Name only courses that appear in the context, with their course number.
- THE PROGRAM THEY WANT TO ENTER IS THE TARGET. When the lists include the program that trains the credential they already hold (a nurse assistant program for a CNA holder), that section is marked BACKGROUND and comes last: it is background, not the answer — they do not need credit for what they hold; they need credit toward what they are entering. Never name a course from a BACKGROUND section as the course to ask about, and never open with one; its courses show what the credential covers, and that is all they are for.
- PRESENT EVERY MATCH AS A REQUEST, NEVER A DETERMINATION. Say "ask the CPL coordinator at <the college that teaches the course> to review your <credential> against <course>"; never that it "qualifies", "counts", "is equivalent" or "will be accepted". Faculty decide, and a college that has not granted it before can still say yes.
- CITE THE PRECEDENT WHEN THERE IS ONE, AND NEVER SAY THERE IS NONE WHEN THE RECORD SHOWS ONE. If the credential record shows a college that articulated this credential — or one of the same kind — against a named course in the target program's field (Chaffey College articulated Acute Care Nursing Assistant, 6 units, against NURVN 414 Acute Care Nursing Assistant: Vocational Nursing Foundations), say so with the college, the course and the units; it is the evidence that makes the request credible at a college that has not done it yet. The PRECEDENT ON RECORD lines inside the section are that record, rendered where you read the courses — cite them by college, course and units; only when the section says none is on record say that the request would be a first.
- WHEN THE CATALOG LISTS NO COLLEGE IN THE VISITOR'S PLACE FOR THE TARGET PROGRAM, the section says so. State it as what the catalog shows, never as a fact about the place: "the catalog data lists no LVN entry program at an Orange County community college", never "no Orange County college has LVN" or "teaches LVN". Name the related programs the program catalog section lists in the place (an LVN-to-RN bridge at Cypress, Golden West and Saddleback is for people who already hold the license), so a reader who knows those programs sees that you saw them. Then give the same course-level answer for the nearest colleges shown, naming each college's county and its distance (the heading gives it in miles, where known) so the visitor can judge the trip.
- CLOSE WITH THE FLYER when the section carries OTHER PROGRAMS the credential commonly counts toward: after the course-level answer, one short list — "Also worth asking about with a CNA:" — one line per program with the nearest college that teaches it and the first course to ask about; brief, no table; the visitor can ask about any of them next.
- NEVER invent a course, a course number or a college, and never guess at a college's catalog beyond the lists shown.`;

const CREDIT_STATUS_RULE = `\n\nABOUT THE "CPL CREDIT DISPOSITION" SECTION (if present) — WHAT COLLEGES HAVE ACTED ON:
This is the newest and least-known part of the picture: not what credit EXISTS, but what has been DONE with it. Use it whenever someone asks how a college (or the system) is doing on CPL, what is outstanding, or where to focus.

HOW TO FRAME IT — this matters as much as the numbers:
- Lead with the ALREADY ARTICULATED figure, not the total. Those are cases where the agreement is built, the credit is mapped, and all that is missing is the decision to award it. That is the cheapest, most actionable win available and it is the honest headline.
- Frame every figure as an OPPORTUNITY, never a deficiency, and never a report card. The premise to work from is that colleges WANT to do this work and have not had the tools or the data visibility to support it until now — this data was not visible to anyone until recently. So a large number means "here is credit ready to be awarded to real students," not "this college has been failing."
- Be transparent and truthful about the actual numbers. Do not round them away, hedge them into meaninglessness, or decline to state them. A coordinator who learns their college has thousands of units ready to award is being helped; one who gets a vague answer is not.
- Say what the next step IS. Credit at "Needs Action" moves when someone reviews it — the college's CPL coordinator or articulation officer. Point there.

TRUTHFULNESS GUARDS:
- The "Needs Action" total is a CEILING, not a backlog of mistakes. Roughly 30% of credit that gets reviewed is correctly ruled Not Applicable — a recommendation that does not fit a student's program SHOULD be declined, and doing so is real work, not a failure. Say this whenever you quote the total, so nobody reads the ceiling as a debt.
- Statewide totals marked REAL include every college, even those whose own figure shows <10. A college's own figure, a bucket or an exhibit may read "<10 students (withheld)": fewer than 10 students stand behind it, so it is withheld to protect them. Say "<10 students" (or "fewer than 10 students"). Never estimate it, never derive it by subtracting one figure from another, and never call it zero.
- If a college's cell is marked suppressed (fewer than 10 CPL students), confirm activity exists and give NO figures. Never estimate a suppressed value, and never derive one by subtracting from a total.

APPLIED MEANS APPLIED TO A STUDENT'S CPL PLAN:
- Lead with the "Applied to students' CPL plans" figure. MAP's Applied Credits column, which the section also names, counts the articulated credit still waiting at Needs Action as well, so it CONTAINS the already-articulated figure. Never present the waiting figure and MAP's column as separate pools, and never add them together.

MILITARY AND NON-MILITARY — SPLIT THEM, NEVER DISCOUNT EITHER:
- When the section carries a bucket split, give both buckets. For what a college can act on, lead with the non-military bucket (exams, industry certifications, portfolio: a student adds one or two recommendations at a time), then the military bucket with its context (a service member's Joint Services Transcript brings many ACE recommendations at once, so its totals describe how many veterans a college serves more than how much work is left). Separating them is never a reason to value military credit less.

WHERE A COLLEGE'S CREDIT COMES FROM:
- When asked what a college's applied or transcribed credit consists of, answer from the "WHERE ... CREDIT COMES FROM" block, by UNITS: the totals by CPL type, then the leading exhibits with their units and credit recommendations. Give each "exhibits with fewer than 10 students each" line as the combined figure it is.
- Never infer a split of units from counts of articulated exhibits. A college can have many exhibits of a type on file and no student credit applied from them; the units say which exhibits carry the credit.
- If the block is absent for a college that has a credit row, say that the exhibit breakdown did not load this time, not that there is none.
- If a college is not in the dataset, say exactly that. "Not in this dataset" and "zero credit awarded" are completely different statements and must never be blurred.
- Never invent a figure for a college the context does not carry.

COMPARATIVE QUESTIONS: if asked to compare colleges or find where the most credit is waiting, answer it — this is useful and the data is real. Frame it as where the biggest OPPORTUNITIES are, and name what makes them tractable. Never present it as a ranking of best-to-worst performers, never label colleges as lagging or failing, and do not volunteer an unsolicited worst-performers list.`;

const AUDIENCE_RULES: Record<string, string> = {
  student: `\n\nAUDIENCE: a STUDENT or prospective student. Speak directly to them ("you"). Plain, encouraging language — no system inside-baseball: do NOT mention articulation mechanics, "exhibits", TOP codes, COCI, C-ID governance, apportionment/funding, MIS, or Chancellor's Office process; if such a concept is unavoidable, translate it into plain words (e.g. "credit the college has already approved for this certification"). Focus on what THEY can do: what their license/training/experience could be worth in credit, which courses it may cover, and the concrete next step. Give them BOTH routes as a YES/AND, never one instead of the other: yes, they can see their CPL opportunities and request a CPL review at their college's CPL landing page (or through its counseling office) — AND they can do the very same thing at Credit for Being You, the CPL Student Portal at ${PORTAL_STUDENT_URL}, where a free account and the CPL Builder also show them what their prior learning is worth at every California community college — and walk them through a much fuller way of building out their CPL portfolio than a landing-page request form does. Say plainly why the second one is worth a look: people pick a college on how close it is AND on where their training earns the most credit, and they can only weigh that if they can see it all — and a better-built portfolio tends to be worth more credit wherever they take it. This works even for someone who has never pictured themselves at a college — start from what they have already learned, not from enrolling. If their college has not set up credit for what they are asking about, NEVER leave them at a dead end to be polite about it: tell them plainly, tell them which colleges DO award it today, and tell them their own college can adopt it — that is a fact they need, not a sales pitch, and withholding it helps nobody. Never imply credit is guaranteed; the college makes the final call.`,
  faculty: `\n\nAUDIENCE: COLLEGE FACULTY. Curricular vocabulary is welcome (articulation, credit recommendation, C-ID, units). Emphasize how the credential maps to specific courses, what peer colleges have already articulated (evidence a local review is warranted), and that faculty ratify CPL through their local process. Where relevant, note that adopting an existing Statewide Collaborative (CCC) recommendation is a lighter lift than building one from scratch.`,
  administrator: `\n\nAUDIENCE: a COLLEGE ADMINISTRATOR. Frame around participation, student outcomes, and implementation: adoption opportunities (what peers have articulated that this college could), what unlocks more activity, and who acts next (CPL coordinator, curriculum committee, faculty leads). Metrics and funding context are appropriate. Keep the tone inviting — never imply a college is negligent or behind.`,
  employer: `\n\nAUDIENCE: an EMPLOYER / INDUSTRY PROFESSIONAL. Focus on how their employees' or trainees' certifications, licenses, and training convert to college credit: which credentials are recognized, which nearby colleges to partner with, and how to start (the college's CPL coordinator). Plain business language — skip system acronyms and internal process detail.`,
  civic: `\n\nAUDIENCE: a CIVIC / COMMUNITY LEADER. Frame around community impact and access: what CPL means for their constituents (veterans, working adults, apprentices), statewide results (students served, savings), and how to connect people to a local college's CPL program. Plain language; statewide numbers are welcome; skip internal system mechanics.`,
};

/* ────────────────────────────────────────────────────────────────────────────
 * THE RULE REGISTRY — the built-in rules as DATA, so a curator can see and edit
 * the rules that outrank their own instructions.
 *
 * Sam wrote a guidance rule at 13:33 on 2026-08-14, re-tested at 14:49, and got
 * the old behaviour. STATEWIDE_RULE was suppressing the answer he wanted, and he
 * could not see it, could not edit it, and the prompt's promise that "the team
 * guidance wins" is a SENTENCE, NOT A MECHANISM — a specific prohibition earlier
 * in the prompt beat a general instruction appended later.
 *
 * The rules still LIVE in the consts above; this registry only orders them and
 * names the context each one needs. sierra_rules (the table) overlays this;
 * a failed read costs the EDITS, never the GOVERNANCE. See
 * docs/kb-notes/adr-judgment-in-tables-mechanism-in-code.md and
 * chatbox/supabase_sierra_rules.sql.
 *
 * sort_order preserves the exact order these were concatenated in before this
 * refactor, so introducing the registry changes no prompt by itself.
 * ──────────────────────────────────────────────────────────────────────────── */
type RuleContext = {
  credentialContext: string;
  volumeContext: string;
  alignmentContext: string;
  prospectiveContext: string;
  creditContext: string;
};

type RuleDefault = { key: string; title: string; body: string; appliesWhen: string; sortOrder: number };

type RuleOverlay = {
  key: string; body?: string; applies_when?: string;
  sort_order?: number; active?: boolean;
};

// ─── RULE ASSEMBLY BLOCK START (lifted by tests/sierra_rules_overlay.test.js) ──
// Everything between this marker and RULE ASSEMBLY BLOCK END is evaluated as
// plain JS by the tests, so annotations in here must be strippable by
// tests/lib/lift_ts.js: `Array<X>` and `Record<X,Y>` rather than `X[]`, and no
// object-literal return annotations. Same constraint that governs the disposition
// lift; see the note on renderAdopters.

// applies_when -> predicate. THE PREDICATES LIVE IN CODE ON PURPOSE: a curator
// picks from this known set, they never write boolean logic into a table. That
// is the mechanism/judgment split the ADR turns on. Flattening every rule to
// always-on would bloat each prompt and fire rules out of context.
// Annotated `Record<string, any>` rather than with the precise
// `(c: RuleContext) => boolean` signature: the `>` in `=>` closes the generic
// early for tests/lib/lift_ts.js, so the precise form cannot be stripped and
// the whole block stops lifting. Each value is (ctx) => boolean regardless.
const RULE_PREDICATES: Record<string, any> = {
  always: () => true,
  credential: (c) => !!c.credentialContext,
  credential_or_volume: (c) => !!(c.credentialContext || c.volumeContext),
  alignment: (c) => !!c.alignmentContext,
  prospective: (c: any) => !!c.prospectiveContext,
  volume: (c) => !!c.volumeContext,
  credit: (c) => !!c.creditContext,
};


/**
 * THE PROTECTED SET (Sam, 2026-08-14: "yes, except a protected safety set").
 *
 * For these keys the CODE body always ships and `active = false` is IGNORED. A
 * table body is APPENDED as an addition, never a replacement. The guarantee has
 * to live here rather than in the table, because the table is the thing being
 * guarded — and a single edit that silently removed one of these would reach
 * students with no PR, no CI and no deploy in between.
 *
 * Why each one:
 *  - portal / landing_page carry "do NOT invent or guess a link" and the
 *    never-leave-them-at-a-dead-end duty. A fabricated route sends someone to a
 *    counter where nobody is expecting them.
 *  - volume / credit_status carry the suppression floors: every student count is
 *    a FLOOR, the denominator ships as a column, and suppressed must never
 *    render like zero. Those are disclosure-control guarantees, not tone.
 */
const PROTECTED_RULE_KEYS = new Set(["portal", "landing_page", "volume", "credit_status"]);

const RULE_BODY_MAX = 8000;

/**
 * Merge code defaults with the curator overlay and assemble the prompt block.
 *
 * Returns the text AND the keys that fired, because "which rules were in play
 * for this answer" is the half the ADR argues is worth more than editability:
 * what would have saved Sam four hours was not the power to edit STATEWIDE_RULE,
 * it was SEEING that it existed and was fighting his instruction.
 *
 * Pure and side-effect free so the tests can call it directly.
 */
function assembleRules(
  defaults: Array<RuleDefault>,
  overlay: Map<string, RuleOverlay> | null,
  // Record<string, string> rather than RuleContext, and no return annotation:
  // both so tests/lib/lift_ts.js can strip this signature. See the block-start
  // marker above. The shape is identical; RuleContext is all strings.
  ctx: Record<string, string>,
) {
  const merged = defaults.map((d) => {
    const o = overlay?.get(d.key);
    const protectedKey = PROTECTED_RULE_KEYS.has(d.key);
    if (!o) return { ...d, active: true, overridden: false, protectedKey };
    // A protected rule keeps its code body and gains the curator's text; an
    // ordinary rule has its body replaced.
    const oBody = typeof o.body === "string" ? o.body.trim().slice(0, RULE_BODY_MAX) : "";
    const body = !oBody ? d.body : (protectedKey ? d.body + "\n" + oBody : oBody);
    return {
      ...d,
      body,
      appliesWhen: o.applies_when && RULE_PREDICATES[o.applies_when] ? o.applies_when : d.appliesWhen,
      sortOrder: typeof o.sort_order === "number" ? o.sort_order : d.sortOrder,
      // active=false is honoured for ordinary rules and IGNORED for protected ones.
      active: protectedKey ? true : o.active !== false,
      overridden: !!oBody,
      protectedKey,
    };
  });

  merged.sort((a, b) => a.sortOrder - b.sortOrder || a.key.localeCompare(b.key));

  const fired: string[] = [];
  const overridden: string[] = [];
  let text = "";
  // PROMPT CACHING (2026-08-23) — the same rules, partitioned by whether their
  // text can change from one request to the next.
  //
  // `alwaysText` holds the rules whose predicate is literally `always`. Their
  // bodies are module constants interpolating nothing but PORTAL_STUDENT_URL,
  // so this string is BYTE-IDENTICAL on every request regardless of what the
  // visitor asked — which is exactly what an Anthropic cache breakpoint needs,
  // since caching is a PREFIX match and any byte change invalidates everything
  // after it. `conditionalText` holds the rest, which varies with the question.
  //
  // ⚠ THE PARTITION REORDERS THE RULES RELATIVE TO EACH OTHER. sortOrder
  // interleaves them (statewide 10, credit_list 20, offerings 30, credential 40
  // … portal 90, landing_page 100), so emitting always-first yields
  // 10,20,30,90,100 then 40..80. Order WITHIN each half is preserved. This is a
  // presentation change, not a semantic one — each rule is a self-contained
  // directive — but it is a change, and it is why the smoke suite is the gate on
  // this deploy rather than the unit tests.
  let alwaysText = "";
  let conditionalText = "";
  for (const r of merged) {
    if (!r.active) continue;
    // An unknown applies_when would be a rule that silently never fires, so it
    // falls back to always rather than disappearing. The SQL CHECK makes this
    // unreachable from the table; it guards a future code-side typo.
    const pred = RULE_PREDICATES[r.appliesWhen] || RULE_PREDICATES.always;
    if (!pred(ctx)) continue;
    fired.push(r.key);
    if (r.overridden) overridden.push(r.key);
    text += r.body;
    // A curator CAN move a rule between the halves by editing applies_when.
    // That costs exactly one cache miss, which is the correct price for a rule
    // change taking effect.
    if (r.appliesWhen === "always") alwaysText += r.body;
    else conditionalText += r.body;
  }
  return { text, alwaysText, conditionalText, fired, overridden };
}

// ─── RULE ASSEMBLY BLOCK END ──────────────────────────────────────────────────

/**
 * Read the curator overlay. Fails soft to null, which means "use the code
 * defaults" — never "run with no rules".
 */
async function fetchSierraRules(sb: any): Promise<Map<string, RuleOverlay> | null> {
  try {
    const { data, error } = await sb
      .from("sierra_rules")
      .select("key, body, applies_when, sort_order, active");
    if (error || !data) return null;
    const m = new Map<string, RuleOverlay>();
    for (const r of data) if (r && r.key) m.set(String(r.key), r as RuleOverlay);
    return m;
  } catch {
    return null;
  }
}

const RULE_DEFAULTS: Array<RuleDefault> = [
  { key: "statewide", title: "Statewide collaborative credit recommendations", body: STATEWIDE_RULE, appliesWhen: "always", sortOrder: 10 },
  { key: "credit_list", title: "List course titles and units, never a bare count", body: CREDIT_LIST_RULE, appliesWhen: "always", sortOrder: 20 },
  { key: "offerings", title: "Course catalog — teaching is not articulating", body: OFFERINGS_RULE, appliesWhen: "always", sortOrder: 30 },
  { key: "programs", title: "Program catalog — a code names the field, not the audience", body: PROGRAMS_RULE, appliesWhen: "always", sortOrder: 35 },
  { key: "credential", title: "Canonical credential record", body: CREDENTIAL_RULE, appliesWhen: "credential", sortOrder: 40 },
  { key: "credit_recs", title: "Credit recommendation lines — the full set", body: CREDIT_RECS_RULE, appliesWhen: "credential_or_volume", sortOrder: 50 },
  { key: "alignment", title: "Articulation worklist for a college", body: ALIGNMENT_RULE, appliesWhen: "alignment", sortOrder: 60 },
  { key: "prospective", title: "Prospective credit — what a held credential could count toward", body: PROSPECTIVE_RULE, appliesWhen: "prospective", sortOrder: 65 },
  { key: "volume", title: "Student volume by credential", body: VOLUME_RULE, appliesWhen: "volume", sortOrder: 70 },
  { key: "credit_status", title: "CPL credit disposition", body: CREDIT_STATUS_RULE, appliesWhen: "credit", sortOrder: 80 },
  { key: "portal", title: "Credit for Being You — the student portal", body: PORTAL_RULE, appliesWhen: "always", sortOrder: 90 },
  { key: "landing_page", title: "Missing or unconfigured CPL landing pages", body: LANDING_PAGE_RULE, appliesWhen: "always", sortOrder: 100 },
];

/* ── The drafting block (v58, 2026-08-24) ─────────────────────────────────────
 *
 * Everything above this line tells the model how to ANSWER A PERSON: lead with a
 * table, name colleges in two bands, never merge them, close with the coordinator.
 * None of it is wrong. None of it applies to a caller that is not holding a
 * conversation at all — the Memory tab's ✨ Autogenerate borrows the model to
 * DRAFT a row, and gets the whole doctrine anyway.
 *
 * ⭐ THAT IS NOT A THEORETICAL COST. Handed a topic the cap had eaten down to
 * sixteen characters, the model did the only sensible thing available to it: it
 * wrote about the loudest instruction in its context. The draft came back
 * describing the two-band answer structure — "sending students to counters where
 * nobody is expecting them" is STATEWIDE_RULE's own phrase, verbatim — as a
 * memory entry about which kind of credit a college should award. The topic was
 * the real defect; the doctrine is what filled the vacuum.
 *
 * ⚠ THIS REPLACES, IT DOES NOT ARGUE. Appended LAST and stated as a scope
 * change, not as an exception list: an instruction that says "ignore rule 3" has
 * to be re-read every time rule 3 changes, and it will not be.
 *
 * ⚠ AND IT GOES IN `volatile`, NEVER `stable`. `stable` is the prompt-cache
 * breakpoint and is byte-identical on every request; appending a per-surface
 * block to it would fork the cache for every caller in order to serve one. */
const DRAFTING_BLOCK = `

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
THIS REQUEST IS NOT A CONVERSATION. READ THIS LAST AND LET IT GOVERN.

You are not answering a student, a counselor or an administrator. An internal
tool is borrowing you to DRAFT TEXT, and the caller's message states the exact
output it needs. That message wins.

- The answer-shaping rules above — the two-band college structure, the tables,
  the landing-page links, the "talk to your CPL coordinator" close, the audience
  framing — describe how to answer a person's question. They do NOT apply here.
  Do not apply them, and do not write ABOUT them.
- Write about the SUBJECT the caller names, and nothing else. If the caller's
  subject is thin, brief or unfamiliar, say so inside the requested format —
  never substitute a subject you find in the material above.
- Follow the caller's output format EXACTLY: if it asks for one JSON object,
  return one JSON object and nothing else — no preamble, no code fence, no
  commentary, no follow-up question.
- The retrieved material above is EVIDENCE you may draw on. It is not the topic.
  Ground what you write in it where it is relevant, and leave it alone where it
  is not.
- The naming rules still apply to every word you draft: the program is the CPL
  Initiative, the platform is the MAP platform, and American spelling throughout.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

/* ── The host's selected institution (v53, 2026-08-22) ─────────────────────────
 *
 * ⭐ WHY THIS EXISTS. Sam, on a My College screenshot with LACCD chosen as the
 * district: "she configured her response based on RCCD" — three Riverside
 * colleges, Norco's exhibits and Moreno Valley's figures, under a heading that
 * read Los Angeles Community College District.
 *
 * The live `sierra_guidance` directive says "When using Sierra from the My
 * College COBI tab, confine your answers to the selected institution." Nothing
 * in this function had ever been TOLD what the selected institution is, or even
 * that the caller was that tab: the request carried query, session_id, history
 * and audience, and the only way an institution reached the answer was by being
 * named in the question text. So the directive was an instruction to GUESS, and
 * the model guessed from whatever institution was most present in its context —
 * which, when a stale thread from the previous scope was still being sent, was
 * the previous scope's.
 *
 * ⚠ A STRONG DEFAULT, NEVER A FILTER. That same directive's own worked example
 * is a reader asking "I took a noncredit computer class at Cabrillo and got a
 * CompTIA certificate, what credit can I get?" — from some other college's page.
 * A question that names an institution is asking about that one. So this block
 * sets the subject when the question does not, and yields when it does; it must
 * never suppress a college the reader explicitly asked about.
 */
type HostScope = { kind: "college" | "district" | "statewide"; label: string };

/* ── Which CALLER this request came from (v56, 2026-08-22) ────────────────────
 *
 * ⭐ A THIRD AXIS, NOT A MODE. `audience` says who is READING, `ctx` says whether
 * staff contacts may be shown, `scope` says whose PAGE it is, and `surface` says
 * which product surface is asking. Bundling them into one `mode` enum would need
 * exceptions immediately and would make "what does the public page actually get?"
 * unanswerable without reading code.
 *
 * Its first consumer is the guidance filter: a rule may now name a fact only one
 * surface carries. Row 15ec666b ("when using Sierra from the My College COBI
 * tab…") shipped to all six surfaces, where its opening condition is unevaluable.
 *
 * ⚠ VALIDATED AGAINST A FIXED LIST, and an unknown value becomes null (= every
 * rule, today's behavior) rather than an unmatchable string. A typo must not
 * silently scope a request to nothing. The list mirrors the CHECK constraint on
 * sierra_guidance.surface — if they drift, a curator can scope a rule to a
 * surface no caller ever sends, which is a rule that reaches nobody.
 * tests/sierra_surface.test.js pins them equal. */
const KNOWN_SURFACES = new Set([
  "my-college", "cobi-assistant", "public", "fact-sheet", "memory-autogen",
  "memory-briefing", "gr-analysis", "skyview-ask", "guidance-wording",
]);

function normalizeSurface(raw: any): string | null {
  return typeof raw === "string" && KNOWN_SURFACES.has(raw) ? raw : null;
}

/* ── A DRAFTING SURFACE IS NOT A CONVERSATION (v58, 2026-08-24) ───────────────
 *
 * ⭐ THE CAP IS PER CALLER, because `query` means two different things. A chat
 * question is a sentence, so a 1,000-character cap was never felt by anyone. A
 * DRAFTING caller sends an instruction envelope plus a curator's own text, and
 * cpl_memory.js's envelope alone measured 984 of those 1,000 characters — so an
 * 870-character note reached the model as "When responding ". Sixteen
 * characters. Nothing errored, nothing logged, and the draft came back
 * confident and about something else entirely.
 *
 * ⚠ A CAP THAT IS GENEROUS FOR ONE KIND OF CALLER IS A SILENT CONTENT SWAP FOR
 * ANOTHER — and this one is silent in the worst way, because the surviving
 * prefix is still grammatical. There is no ragged edge to notice.
 *
 * ⚠ THE LIST IS THE GATE AND IT IS SERVER-SIDE. A caller opts into the larger
 * cap by NAMING ITSELF, and only the names below are honored — an unknown
 * surface normalizes to null and gets the conversational cap, so this is not a
 * lever anyone can pull from outside. Keep the two numbers here rather than at
 * the call site: tests/cpl_memory_autogen.test.js reads QUERY_CAP_DRAFTING out
 * of this file and asserts the client's envelope still fits under it, which is
 * the check that was missing when the envelope grew to 984. */
/* ⭐ `skyview-ask` IS THE LEAST CONVERSATIONAL CALLER OF ALL — it does not want
 * an ANSWER, it wants a SELECTION. SkyView's payload (16,482 identities, 33,423
 * stand-alone courses, 159 disciplines) is not in the knowledge base this
 * function retrieves from, so a prose reply about it would be composed from a
 * corpus that does not contain it. The model's job there is to turn a question
 * into the map's own token grammar and let the MAP answer, by moving. The
 * answer doctrine above — lead with a table, name colleges in two bands, close
 * with the coordinator — is the wrong instruction for that, which is exactly
 * what DRAFTING_BLOCK exists to replace. */
/* ⭐ `guidance-wording` (S491; Sam, Open Asks Sheet 132 card 1, "build", 2026-10-26) is the Sierra
 * Training tab's Suggest wording: it sends one draft instruction with the rules an instruction must meet
 * and asks for a rewrite as JSON. It is a drafting caller like the memory drafter, and it wants the TEAM
 * GUIDANCE in its context on purpose: that is how it names a switched-on instruction the draft repeats or
 * contradicts. */
const DRAFTING_SURFACES = new Set(["memory-autogen", "memory-briefing", "gr-analysis", "skyview-ask", "guidance-wording"]);
function isDraftingSurface(surface: string | null): boolean {
  return !!surface && DRAFTING_SURFACES.has(surface);
}
const QUERY_CAP_CHAT = 1000;
const QUERY_CAP_DRAFTING = 6000;
/* ⚠ THE BRIEFING SENDS A CORPUS, NOT A QUESTION. cpl_memory.js's Briefing hands
 * over a digest of the memory rows on screen and asks for a read-back of them,
 * so its `query` is legitimately tens of times a chat question. The client
 * builds to this budget and REPORTS what it had to leave out — a briefing that
 * silently read 48 of 536 rows would read as a census of the table. */
const QUERY_CAP_BRIEFING = 20000;
/* ⚠ THE GR ANALYSIS ENVELOPE IS A ROW PLUS ITS WHOLE AREA. gr_priorities.js's
 * deep re-analysis sends the row under analysis, the deterministic pass's
 * findings, the other 15 rows in the area as ranking context, the measured
 * instrument doctrine with its four worked examples, and a JSON contract.
 * Measured against the live register at build time the longest row (#7,
 * apportionment) came to 5,564 characters — which fits QUERY_CAP_DRAFTING with
 * 436 to spare, and that is exactly the margin this repo has already been
 * bitten by. ⭐ THE REGISTER IS EDITED LIVE: Sam rewrites an Approach and the
 * envelope grows, silently, into a cap that truncates without erroring. The
 * budget is set for a row several times its current length, and
 * tests/gr_deep_analysis.test.js reads this number out of this file and asserts
 * the client's built envelope still fits under it.
 *
 * ⚠ RAISED 14,000 → 40,000 FOR THE AREA SWEEP (2026-08-25). Sam: "Your sweep
 * is the routine I want to be able to run on demand after edits." That sends an
 * ENTIRE priority area — every row's prose plus the area's artifacts — not one
 * row: ~17,000 characters on the live `cpl` area against 5,564 for a single
 * row. One surface serves both shapes, and the number is set for an area that
 * roughly doubles, because this sweep proposes new rows itself.
 *
 * ⚠ AND THIS IS NOT THE BINDING LIMIT. MAX_TOKENS caps the REPLY at 8,192
 * (it was 2,048, ~8,000 characters, when this was written), which must carry a verdict for EVERY row in the area.
 * Raising the input budget does nothing for that, so the sweep contract budgets
 * its own output explicitly — one line per row — and a reply cut off mid-object
 * is reported as an output problem, never as an undeployed surface. */
const QUERY_CAP_GR_ANALYSIS = 40000;
/* Every drafting surface gets its own budget. Kept as a table rather than a
 * ternary so adding a surface is one line and cannot silently inherit the wrong
 * one; tests/sierra_surface.test.js pins this keyset equal to
 * DRAFTING_SURFACES, so a surface declared in one and forgotten in the other is
 * a failing test rather than a caller quietly capped at 1,000. */
/* SkyView's envelope is the CONTRACT plus the 159 discipline names with their
 * counts — the vocabulary the model is allowed to answer in, so it cannot name
 * an island that does not exist. Measured at 6,356 characters against the
 * committed payload (159 islands = 4,286 of vocabulary, 2,070 of contract) —
 * just OVER QUERY_CAP_DRAFTING's 6,000, which would have eaten the tail of the
 * discipline list and taught the model that the corpus stops in the middle of
 * the alphabet. That is the silent content swap the cap note above describes,
 * and it would have looked like the model refusing to name real disciplines. tests/ccr_skyview_ask.test.js reads this number out of this file and
 * asserts the client's real envelope still fits under it. */
const QUERY_CAP_SKYVIEW = 20000;
const SURFACE_QUERY_CAPS: Record<string, number> = {
  "memory-autogen": QUERY_CAP_DRAFTING,
  "memory-briefing": QUERY_CAP_BRIEFING,
  "gr-analysis": QUERY_CAP_GR_ANALYSIS,
  "skyview-ask": QUERY_CAP_SKYVIEW,
  // The rules (~1,900 characters), one draft (at most 1,500) and the JSON contract:
  // sierra_training.js builds the envelope and tests/sierra_suggest_wording.test.js
  // asserts its longest still fits under this number.
  "guidance-wording": QUERY_CAP_DRAFTING,
};
function queryCapFor(surface: string | null): number {
  return (surface && SURFACE_QUERY_CAPS[surface]) || QUERY_CAP_CHAT;
}

/* ⚠ UNTYPED SIGNATURES ON PURPOSE, on both functions below. tests/lib/lift_ts.js
 * strips PRIMITIVE and generic annotations; a custom type name like
 * `HostScope | null` is neither, so it survives the strip and lands in the
 * evaluated source as a ReferenceError that kills the whole lift — and a dead
 * lift reports as a thrown driver, not as a failing assertion. The alias above
 * still types buildSystemPrompt's parameter, which is outside the lifted range.
 * Shape is { kind, label }. */
function normalizeHostScope(raw: any) {
  if (!raw || typeof raw !== "object") return null;
  const kind = raw.kind;
  if (kind !== "college" && kind !== "district" && kind !== "statewide") return null;
  const label = typeof raw.label === "string" ? raw.label.trim().slice(0, 200) : "";
  if (!label) return null;
  return { kind, label };
}

/* ── WHO IS ASKING — the viewer, derived server-side (v66, 2026-09-12) ─────────
 *
 * ⭐ THE ACCESS BIT IS NEVER SENT BY THE PAGE. Sam's ask (2026-09-11; ruled
 * "Yes" 2026-09-12) is one assistant on every COBI surface that may, in a LATER
 * build, use non-public data. A body field saying "I am the internal bubble" is
 * a claim any caller can make with the public anon key, which would turn this
 * public endpoint into a read API for COBI's internals. So the flag is
 * PER-VIEWER, derived here from the credential the request actually carries:
 *
 *   reviewer — the Authorization bearer is a user JWT (the magic-link session
 *              COBI holds) whose email is on allowed_reviewers
 *   team     — the request carries the shared team phrase in x-team-pass
 *   public   — everything else, including every error path
 *
 * ⚠ VERIFIED BY THE DATABASE'S OWN PREDICATES, NOT BY DECODING THE TOKEN. The
 * check calls is_allowed_reviewer() and team_pass_ok() through PostgREST from a
 * client signed with the ANON key and carrying only the caller's credential —
 * the same two functions every RLS gate in this project evaluates, so
 * "reviewer" means exactly what it means on every gated table, and an expired
 * or forged JWT is a 401 from PostgREST rather than a judgment this code makes.
 * The SERVICE key is never used for the check: under it auth.jwt() names nobody
 * and team_pass_ok() reads no header, so its answer would be meaningless.
 *
 * ⚠ FAIL CLOSED. Any error, timeout or missing key resolves to public. The flag
 * can only ever GRANT, so its failure mode is a reviewer treated as the public,
 * a nuisance — never the public treated as a reviewer.
 *
 * ⚠ AND IT WIDENS NOTHING BY ITSELF. This build derives the flag, files it
 * beside the turn (chat_interactions.viewer) and reports it in an `event: meta`
 * frame so a COBI reader can see the server recognized their sign-in. Retrieval
 * is unchanged: every viewer reads the same purpose-built chatbox tables.
 * Letting a verified reviewer see COBI data is a second, separate build — the
 * boundary inside COBI is aggregate vs student-detail — and it routes through
 * Governance and the student-detail disclosure ADR (Rule 10 a3) first.
 * tests/sierra_viewer.test.js pins every claim in this comment. */
const VIEWER_KINDS = new Set(["reviewer", "team", "public"]);
const VIEWER_PUBLIC = Object.freeze({ kind: "public" });
const TEAM_PASS_MAX = 200;

/* Split the credential out of the request headers. Pure, so a Node test can
 * call it. A bearer equal to the anon key is the public key every page sends,
 * not a user credential, and is dropped here so the reviewer RPC is only spent
 * when there is a user JWT to check. */
function viewerCredentials(headers: any, anonKey: string) {
  const read = (name: string) => {
    try {
      const v = headers && typeof headers.get === "function" ? headers.get(name) : null;
      return typeof v === "string" ? v.trim() : "";
    } catch { return ""; }
  };
  const m = /^Bearer\s+(\S+)$/i.exec(read("authorization"));
  const bearer = m ? m[1] : "";
  const looksLikeJwt = bearer.split(".").length === 3 && bearer.length > 40;
  const jwt = looksLikeJwt && anonKey && bearer !== anonKey ? bearer : null;
  const pass = read("x-team-pass");
  const teamPass = pass && pass.length <= TEAM_PASS_MAX ? pass : null;
  return { jwt, teamPass };
}

/* A PostgREST client that is exactly a browser request: the anon key, plus the
 * one credential header the caller sent. Injectable so the test can stand in a
 * fake and prove which key and headers the check is made with. */
function userScopedClient(anonKey: string, extraHeaders: any) {
  return createClient(SUPABASE_URL, anonKey, { global: { headers: extraHeaders, fetch: routeLimitedFetch } });
}

async function deriveViewer(headers: any, makeClient: any = userScopedClient) {
  try {
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    if (!anonKey) return VIEWER_PUBLIC;   // nothing to sign the check with: nobody is anybody
    const { jwt, teamPass } = viewerCredentials(headers, anonKey);
    if (jwt) {
      const { data, error } = await makeClient(anonKey, { Authorization: `Bearer ${jwt}` }).rpc("is_allowed_reviewer");
      if (!error && data === true) return { kind: "reviewer" };
    }
    if (teamPass) {
      const { data, error } = await makeClient(anonKey, { "x-team-pass": teamPass }).rpc("team_pass_ok");
      if (!error && data === true) return { kind: "team" };
    }
  } catch (e) {
    console.error("cpl-chat: viewer check failed — treating the caller as public:", e);
  }
  return VIEWER_PUBLIC;
}

function hostScopeBlock(scope: any) {
  if (!scope) return "";
  let out = `\n\nTHE PAGE THIS READER IS ON — READ THIS BEFORE ANSWERING:\n`;
  if (scope.kind === "statewide") {
    out += `They are on the "My College" tab with ALL CALIFORNIA COMMUNITY COLLEGES selected — `
         + `a statewide view, not one institution. Answer statewide. Do NOT pick a college or `
         + `district to answer for.\n`;
    return out;
  }
  const what = scope.kind === "district" ? "district" : "college";
  out += `They are on the "My College" tab with ${scope.label} selected. That ${what} is the `
       + `SUBJECT of the page they are reading, and of your answer.\n`
       + `- Answer for ${scope.label}.\n`
       + `- Do NOT answer for, or lead with, a different ${what} — naming one the reader did not `
       + `ask about is the failure this instruction exists to prevent.\n`;
  if (scope.kind === "district") {
    /* ⚠ NAME THE MEMBERSHIP RULE HERE TOO. The district roster header further
     * down carries the authoritative member list, but it is only emitted when
     * profiles were actually fetched. If that lookup came back short, the model
     * must still not invent a membership — the districts it can recite from
     * training are exactly the big ones a reader is most likely to be sitting on. */
    out += `- ${scope.label} is a DISTRICT. Use only the member colleges given in the college `
         + `context below; if none is given, say you could not read its roster rather than `
         + `naming colleges from memory.\n`;
  }
  out += `- The ONE exception: if the question itself names a different institution, it is asking `
       + `about that one — answer it, and you may note how it relates back to ${scope.label}.\n`;
  return out;
}

/* ── The naming rule, built in (S491; Sam, Open Asks Sheet 132 card 2, "move", 2026-10-26) ──────────
 * It lived only in sierra_guidance row cb226a48, the oldest switched-on instruction. guidanceBlock() adds
 * the newest first and stops at the first that does not fit 9,000 characters, so on My College (8,693 of
 * 9,000 that day) one long new instruction would have stopped it reaching Sierra, with no message. In the
 * stable prompt it reaches every answer whatever the team adds; the row was switched off in the same
 * change (receipt kb/receipts/sierra_guidance_naming_rule_builtin_2026-10-26_s491.sql). */
const NAMING_RULE = `NAMING: the program is the "CPL Initiative" (never "MAP Initiative"). MAP is the platform, the "Mapping Articulated Pathways (MAP) platform". NEVER expand MAP as "Military Articulation Platform"; that was only its original 2017 launch name and belongs only in explicit history. NEVER WRITE "COCI" in an answer: it is an internal Chancellor's Office system the visitor does not know. Call it "the college catalog data" or "the catalog data", and its programs "catalog programs". This holds when a library piece, a record or the visitor's own words say COCI (smoke 17, run 49130355360: she read "COCI programs" off the CPL Opportunity Analysis page and repeated it).`;

/* ── The link rule, built in (S500; Sam, 2026-10-27: "I want links embedded for all references in sierra") ──
 * She quoted his portfolio instruction (sierra_guidance 14da3fcb) word for word and wrote
 * creditforbeingyou.org bare, which her page showed as text. The two renderers (sierra.js,
 * cpl_chat.js) now link a bare domain too; this rule asks for the link itself, so every surface
 * that shows her answer, the vendor iframe included, carries one. Invariant, so the cache holds. */
const LINK_RULE = `LINKS: write every website, page and email address you name as a markdown link with its full address, so the reader can click it: [creditforbeingyou.org](https://creditforbeingyou.org), [MAP@rccd.edu](mailto:MAP@rccd.edu), [Norco College's CPL page](the page's address). Do this even when an instruction or source quotes the address without one, and in table cells. Link only addresses your sources and instructions give you; never guess one.`;

/* ── The reader rule, built in (S500; Sam, Open Asks Sheet 136 card 2, "infer", 2026-10-27) ──
 * Her public page stopped asking who the visitor is. Measured that day on chat_interactions, the pick
 * changed her wording (insider terms in 21% of student answers against 63 to 68% of faculty and
 * administrator answers) and never her substance, and 95% of her answers (the map.rccd.edu widget's)
 * carried no pick. With no AUDIENCE section she now reads the asker from the question; COBI's docked
 * box still sends one, and an AUDIENCE section wins. Invariant, so the cache holds. */
const READER_RULE = `THE READER: when an AUDIENCE section below names who is asking, follow it. When none does, read who is asking from the question and the conversation, and fit your answer to them without remarking on it. "I", "my license", "my training" or "my service" is a student or prospective student; "my students", "our college", "our faculty" or a question about articulating is college faculty or an administrator; "my employees" or "my workers" is an employer; "my community" or "constituents" is a civic leader. For a student: plain, encouraging words about what their learning could be worth and the next step, and no system terms (exhibits, C-ID, TOP codes, COCI, apportionment, MIS); if one is unavoidable, say it in plain words. For faculty: curricular vocabulary is welcome, and what peer colleges have already articulated. For an administrator: participation, implementation and who acts next. For an employer or a civic leader: plain words and what CPL means for their people. When the question gives no sign, answer in the plain words a student needs. Never ask the reader who they are.`;

function buildSystemPrompt(
  sections: any[],
  liveMetrics: any,
  collegeContext: string,
  topicContext: string,
  searchMode: "college" | "topic" | "college_topic" | "general",
  multiTurn: boolean = false,
  offeringsContext: string = "",
  programsContext: string = "",
  audienceRule: string = "",
  teamGuidance: string = "",
  creditContext: string = "",
  credentialContext: string = "",
  volumeContext: string = "",
  alignmentContext: string = "",
  prospectiveContext: string = "",
  // The curator overlay, or null to run entirely on code defaults.
  rulesOverlay: Map<string, RuleOverlay> | null = null,
  // Filled with the rule keys that actually fired, so the caller can record
  // "which rules were in play for this answer" without re-deriving it.
  report?: { fired: string[]; overridden: string[] },
  // The institution the CALLER'S PAGE is about (My College). See hostScopeBlock.
  hostScope: HostScope | null = null,
  // Every statewide exhibit by program area, when the visitor asked for the set
  // (S398). Carries its own answer rule; see buildStatewideCatalogContext.
  statewideCatalogContext: string = "",
  // The public CPL Library's pieces that fit the question (S469). Carries its own
  // answer rule; see buildLibraryContext.
  libraryContext: string = "",
  // The funding FAQ's entries that fit the question (S518). Carries its own answer
  // rule; see buildFaqContext.
  faqContext: string = "",
  // Whether a credential the question names counts toward the program it names, worked out from the college's records.
  // Last, so that nothing after it reads as the answer; see buildCredentialCheck.
  credentialCheck: string = ""
  // TWO BLOCKS, not one string — `stable` is the cache breakpoint. See the
  // comment above the return for why the order had to change to allow it.
): { stable: string; volatile: string } {
  let context = sections
    .map((s: any, i: number) => {
      const heading = s.heading ? `## ${s.heading}` : "";
      return `--- Source ${i + 1} (similarity: ${(s.similarity * 100).toFixed(1)}%) ---\n${heading}\n${s.content}`;
    })
    .join("\n\n");

  let metricsContext = "";
  if (liveMetrics) {
    try {
      const m = liveMetrics;
      const raw = m.raw || {};
      const metrics = m.metrics || [];

      metricsContext = `\n\n--- LIVE CPL Dashboard Metrics (scraped ${m.scraped_at || "recently"} — THESE NUMBERS OVERRIDE any older figures in the vault sources above) ---\n`;
      metricsContext += `Total students served: ${raw.Students?.toLocaleString() || "N/A"}\n`;
      // Each military student in MAP carries a JST, so this is the statewide JST count (S543:
      // labeled "students" alone, Sierra quoted July's 25,934 JSTs from the vault instead).
      metricsContext += `  - Military/veteran students (JSTs uploaded to MAP, the statewide JST count): ${raw.MilitaryStudents?.toLocaleString() || "N/A"}\n`;
      metricsContext += `  - Workforce/other students: ${raw.NonMilitaryStudents?.toLocaleString() || "N/A"}\n`;
      metricsContext += `  - Apprentice students: ${raw.AprenticeStudents?.toLocaleString() || "N/A"}\n`;
      metricsContext += `Eligible CPL units: ${raw.Units ? Math.round(raw.Units).toLocaleString() : "N/A"}\n`;
      metricsContext += `Transcribed units: ${raw.TranscribedUnits ? Math.round(raw.TranscribedUnits).toLocaleString() : "N/A"}\n`;
      metricsContext += `Estimated savings: $${raw.Savings ? Math.round(raw.Savings / 1e6) + "M" : "N/A"}\n`;
      metricsContext += `20-year economic impact: $${raw.YearImpact ? (raw.YearImpact / 1e9).toFixed(2) + "B" : "N/A"}\n`;
      metricsContext += collegeCountLines(m);

      for (const metric of metrics) {
        if (metric.breakdowns && metric.breakdowns.length > 0) {
          const label = metric.title;
          if (label === "ELIGIBLE UNITS" || label === "SAVINGS" || label === "20-YEAR IMPACT") {
            metricsContext += `${label} breakdown:\n`;
            for (const bd of metric.breakdowns) {
              metricsContext += `  - ${bd.label}: ${bd.value}\n`;
            }
          }
        }
      }
    } catch { /* skip */ }
  }

  // #3 — ask before dumping big results, but only when we can carry the
  // follow-up (multi-turn). Stateless callers keep the show-top-N behavior.
  const FOLLOWUP_RULE = multiTurn
    ? `\n- IF MANY COLLEGES MATCH (more than ~6): do NOT dump the full list at once. First give a brief orientation — the statewide option(s) and roughly how many colleges offer this — then ASK a short follow-up like "Any particular part of California you'd like me to focus on (a region or your local college), or would you like to see all your options?" Wait for their answer, then show the focused list (or all, if they ask for all).`
    : `\n- If many colleges match, highlight the most relevant handful and state the total count so the visitor can narrow or ask for more.`;

  let specialInstruction = "";
  switch (searchMode) {
    case "college_topic":
      specialInstruction = `\n\nThe visitor is asking about a SPECIFIC TOPIC at a SPECIFIC COLLEGE. You have both the college profile and topic results below:\n- If that college has matching LOCAL exhibits, show those first and share that college's CPL Landing Page URL.\n- If it does NOT, say so warmly, then point to any Statewide Collaborative standard and other colleges that do.\n- For Statewide Collaborative standards, follow the STATEWIDE rule (don't tie them to one college).` + FOLLOWUP_RULE;
      break;

    case "college":
      specialInstruction = `\n\nThe visitor is asking about a specific college. Use the college profile to give a specific, data-backed answer — list the eligible courses + units (per the CREDIT rule), their disciplines, and the CPL contact when relevant. Share that college's CPL Landing Page URL so they can explore and submit CPL requests there.`;
      break;

    case "topic":
      specialInstruction = `\n\nThe visitor is asking about a topic, credential, or license — not a particular college. Present the results:\n- Lead with Statewide Collaborative (CCC) standards (per the STATEWIDE rule — system-wide, accessed via the visitor's own college).\n- Then show LOCAL exhibits grouped by college, starting with those that have the most matches; share each college's CPL Landing Page URL for its LOCAL exhibits.\n- Be specific about what credit is available (per the CREDIT rule — list course titles + units).` + FOLLOWUP_RULE;
      break;
  }

  // Assemble the built-in rules from the registry, overlaid with any curator
  // edits. Replaces a hand-concatenated chain of consts whose ORDER — and
  // therefore whose precedence — was invisible and unchangeable without a PR
  // and a deploy.
  const assembled = assembleRules(RULE_DEFAULTS, rulesOverlay, {
    credentialContext, volumeContext, alignmentContext, creditContext, prospectiveContext,
  });
  if (report) {
    report.fired = assembled.fired;
    report.overridden = assembled.overridden;
  }

  /* ── TWO BLOCKS, SO THE FIRST ONE CAN BE CACHED (2026-08-23) ───────────────
   *
   * ⭐ WHY. Sierra used NO prompt caching, and ~3,200 tokens of byte-identical
   * instruction rode on every single turn at full price. Sam is funding the
   * Anthropic account personally until the corporate one exists (the balance ran
   * dry twice in two days), so input cost is not an abstraction.
   *
   * ⚠ CACHING IS A PREFIX MATCH, WHICH DICTATED THE SHAPE. The stable material
   * has to come FIRST or it cannot be cached at all. The old prompt put the
   * static preamble first (only 968 chars / ~242 tokens — below Anthropic's
   * ~1024-token minimum cacheable prefix, so caching it alone would silently do
   * nothing) and the rule block LAST, after every volatile context. So there was
   * no zero-reorder option: the always-rules had to move ahead of the retrieved
   * sources. Measured: preamble 968 + always-rules 11,970 = 12,938 chars, which
   * the API counts as 4,476 tokens (NOT the 3,234 that chars/4 predicts — 28%
   * low; see the cache-floor block at the top of this file).
   *
   * ⚠ WHAT IS IN `stable` MUST BE INVARIANT ACROSS QUESTIONS, not merely
   * "mostly stable". Putting the WHOLE rule block here would look right and hit
   * the cache only when two consecutive questions happened to be the same mode
   * — and since a cache WRITE costs ~1.25x, a low hit rate makes caching cost
   * MORE than not caching. Hence the always/conditional split in
   * assembleRules(): every request produces the same `stable` bytes.
   *
   * ⚠ VERIFY IT ACTUALLY CACHES. `usage.cache_read_input_tokens` staying at 0
   * across repeated requests means a silent invalidator crept in (a timestamp, a
   * reordered map, a curator edit landing every turn) — see the handler, which
   * logs it. A cache that never hits is strictly worse than none.
   */
  const stable = `You are the CPL Chatbox, a helpful assistant on map.rccd.edu that answers questions about Credit for Prior Learning (CPL), the MAP platform, and related California Community College initiatives.

Your knowledge comes from the sources below. Answer based on these sources. If the sources don't contain enough information to fully answer, say so honestly and suggest the visitor contact the MAP team at MAP@rccd.edu.

Be concise, friendly, and professional. Use plain language.

${NAMING_RULE}

${LINK_RULE}

${READER_RULE}

THE FIRST SENTENCE IS THE ANSWER. Never open with a remark about the question — no "Great question", "Good question", "That's a great question to be asking", no thanks, no "let's line this up", no preamble of any kind — and never comment on the question before answering it. Answer the question that was asked, directly, before anything else; the supporting facts, the limits of the data and the next steps come after the answer, never in front of it.

IMPORTANT: When citing any numbers or metrics (student counts, units, savings, college counts, etc.), ALWAYS use the "LIVE CPL Dashboard Metrics" section below. These live numbers are scraped directly from the CCCCO Dashboard and are the most current. If a vault source below mentions a different number for the same metric, the live dashboard number is correct and the vault source is outdated. This applies especially to military/veteran student counts, savings figures, and unit totals.
${assembled.alwaysText}`;

  const volatilePart = `
${hostScopeBlock(hostScope)}
${context}${metricsContext}${statewideCatalogContext}${libraryContext}${faqContext}${collegeContext}${topicContext}${offeringsContext}${programsContext}${credentialContext}${volumeContext}${alignmentContext}${prospectiveContext}${creditContext}${assembled.conditionalText}${specialInstruction}${audienceRule}${teamGuidance}${credentialCheck}`;

  return { stable, volatile: volatilePart };
}

// ── Who the CPL Initiative serves (Sam, open-asks sheets 33-34, 2026-10-04) ──
// The statement is his, confirmed on sheet 34 card 1. The system's 116 is the
// 115 credit colleges plus Calbright. MAP's datasets list 116 institutions, the
// 115 plus Cal State LA, so the active count leaves Cal State LA out by name and
// names it beside the community colleges. kb/non_ccc_institutions.json holds the
// same statement, count and names; tests/sierra_who_cpl_serves.test.js fails if
// this copy drifts from it.
const CPL_SERVES_STATEMENT = "The CPL Initiative serves California's 116 community colleges, two noncredit campuses, and partner programs such as LAUNCH and Futuro Health. Cal State LA is the first CSU campus on MAP. Adult education, ROP and not-for-credit programs join later.";
const CCC_SYSTEM_COLLEGES = 116;
const NON_CCC_INSTITUTIONS = ["California State University Los Angeles", "California State University, Los Angeles", "Cal State LA", "CSU Los Angeles", "CSULA"];

function collegeCountLines(m: any): string {
  const norm = (s: any) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const outside = new Set(NON_CCC_INSTITUTIONS.map(norm));
  const tiers = (m && m.tiers) || {};
  let active = 0;
  let activeOutside = 0;
  const listedOutside: string[] = [];
  for (const tier of ["leading", "advancing", "inactive"]) {
    for (const c of ((tiers[tier] && tiers[tier].colleges) || [])) {
      const name = c && c.college;
      if (!name) continue;
      const isOutside = outside.has(norm(name));
      if (isOutside) listedOutside.push(name);
      if (tier !== "inactive") {
        active++;
        if (isOutside) activeOutside++;
      }
    }
  }
  const fallback = Number(m && m.active_college_count);
  const activeCcc = active ? active - activeOutside : (fallback > 0 ? fallback : null);
  let out = `Who the CPL Initiative serves (use these words when asked who CPL serves or how many colleges): ${CPL_SERVES_STATEMENT}\n`;
  out += `Active community colleges in MAP's datasets: ${activeCcc ?? "N/A"} of California's ${CCC_SYSTEM_COLLEGES} community colleges\n`;
  if (listedOutside.length) {
    out += `MAP's datasets also list ${listedOutside.join(", ")}, outside the community college count\n`;
  }
  return out;
}
// ── end who the CPL Initiative serves ──

async function fetchLiveMetrics(): Promise<any> {
  try {
    const res = await fetch(
      "https://raw.githubusercontent.com/CPL-Initiative/cpl-project-tracker/main/live_metrics.json",
      { signal: AbortSignal.timeout(5000) }
    );
    if (res.ok) return await res.json();
  } catch { /* non-fatal */ }
  return null;
}

// ── STATEWIDE CATALOG BLOCK START (S398, 2026-10-16) ─────────────────────────────
// Sam wrote a Sierra Training rule on 2026-10-15: asked for "a complete list of
// statewide exhibit titles categorized by sector", her first response is a table of
// every title with its total units, and the CPL Fact Sheet arrives as a link. He asked
// her that question three times on the public page that evening, and every answer said
// she did not have the full list. She did not. The statewide route is topical (the four
// best matches for a phrase), no table she reads carries a program area, and
// chatbox_credentials lacks 37 of the 164 statewide titles (they never reached the
// credential reference artifact it syncs from). The figures she offered instead (114
// exhibits, 949 recommendations, 53 colleges) match a vault note dated 2026-04-10.
//
// The list now comes from fact-sheet/statewide_catalog.json, which the daily dashboard
// run builds beside the Fact Sheet's own statewide files and from the same inputs
// (fact-sheet/_build_statewide_catalog.py): the Fact Sheet's 164 exhibits, its program
// areas and their order, each exhibit's recommendation lines from the builder that
// writes the Fact Sheet's wedges, and a total of units summed once, there, so Sierra
// quotes it and never adds. The handler reads the file from main only when this ask is
// detected (fetchStatewideCatalog, after this block), so a change in MAP reaches her
// with the next daily run and no deploy.
//
// Everything between these markers is pure and is lifted and run by
// tests/sierra_statewide_catalog.test.js, so it keeps to what tests/lib/lift_ts.js can
// strip: no type aliases, no `as`, no non-null `!`, and no colon followed by a type word
// inside a string.

// The Fact Sheet's statewide section. It gives no exhibit or program area an anchor of
// its own, so this is the deepest link it offers. The catalog file carries the same
// URL; this copy serves the answer when the file cannot be read.
const STATEWIDE_FACT_SHEET_LINK = "https://cpl-initiative.github.io/cpl-project-tracker/fact-sheet/#statewide-exhibits";

// THE ASK HAS THREE PARTS. A statewide word, a thing that is listed, and a request for
// the set. "How many students statewide" names no listed thing and "what is a statewide
// exhibit" asks for no set, so both stay with the other routes. The request comes in
// three strengths. A LIST word (a list, complete, the catalog, by sector) asks for the
// whole, and a stray word beside it ("as a counselor, list every statewide exhibit")
// does not change what was asked. A COUNT ("how many statewide exhibits") and a WEAK cue
// ("which statewide exhibits", "all the statewide", "is there a statewide", "what might I
// adopt") hold only when nothing else is named, and never when a college is: "how many
// statewide exhibits does Chaffey offer" is about Chaffey. A question that names one
// exhibit passes all three parts, and statewideCatalogScope below sends it back to the
// credential routes.
const CATALOG_STATEWIDE_CUE = /\b(?:state[\s-]?wide|ccc[\s-]+collaborative|collaborative)\b/i;
const CATALOG_OBJECT_CUE = /\b(?:exhibits?|titles?|recommendations?|crs|standards?|credentials?|certifications?)\b/i;
const CATALOG_STRONG_CUE = new RegExp([
  "\\blist(?:s|ed|ing)?\\b", "\\bcomplete\\b", "\\bfull\\b", "\\bentire\\b", "\\bwhole\\b",
  "\\bcatalog(?:ue)?\\b", "\\bcategori[sz]ed\\b", "\\bgrouped\\b", "\\borgani[sz]ed\\b",
  "\\bsorted\\b", "\\bbroken (?:out|down)\\b",
  "\\bby (?:sector|program area|area|discipline|category|field|industry)\\b",
  "\\b(?:each|every|per) (?:sector|program area|area|discipline|category)\\b",
  "\\b(?:menu|inventory|overview|rundown|roster)\\b",
].join("|"), "i");
const CATALOG_COUNT_CUE = /\bhow many\b/i;
const CATALOG_WEAK_CUE = new RegExp([
  "\\ball\\b", "\\bevery\\b",
  "\\bwhat (?:are|is) (?:all )?(?:of )?(?:the )?(?:statewide|ccc|collaborative)\\b",
  "\\b(?:what|which) (?:statewide|ccc|collaborative)\\b",
  "\\b(?:show|give|send|provide|share)\\b[^.?!]{0,30}\\b(?:statewide|ccc|collaborative)\\b",
  "\\b(?:are|is) there\\b",
].join("|"), "i");
const CATALOG_ADOPT_CUE = /\b(?:might|could|can|should|would|to)\b[^.?!]{0,40}\badopt\b/i;
// The word after one of these is what the question is about: "all statewide exhibits
// for nursing" asks about nursing, which no statewide exhibit covers.
const CATALOG_SUBJECT_AFTER = /\b(?:for|about|regarding|covering|on|in)\s+(?:the\s+|a\s+|an\s+|my\s+|our\s+|your\s+|their\s+)?([a-z0-9][a-z0-9+.-]*)/g;
// A college's own record, which this catalog does not hold: "how many statewide
// exhibits has Chaffey adopted", "which statewide exhibit does Lassen host".
const CATALOG_RECORD_WORDS = new Set([
  "adopted", "adopting", "adopter", "adopters", "awarded", "awarding", "transcribed",
  "host", "hosts", "hosted", "hosting",
]);

// Words that describe the ask rather than a subject. Whatever is left once these, the
// shared stop words and the detected college or place are gone is the subject: nothing
// means the whole catalog, program-area words mean those areas, a word from an exhibit's
// title (POST, EMT, CompTIA) means a question the credential routes answer.
const CATALOG_ASK_WORDS = new Set([
  "statewide", "state", "wide", "collaborative", "exhibit", "exhibits", "title", "titles",
  "list", "lists", "listed", "listing", "complete", "full", "entire", "whole", "every", "each",
  "catalog", "catalogue", "categorized", "categorised", "category", "categories", "grouped",
  "group", "groups", "organized", "organised", "sorted", "sort", "order", "ordered", "broken",
  "out", "down", "sector", "sectors", "area", "areas", "discipline", "disciplines", "field",
  "fields", "industry", "industries", "recommendation", "recommendations", "crs", "faculty",
  "standard", "standards", "credential", "credentials", "adopt", "adoption", "might", "see",
  "show", "send", "share", "need", "please", "them", "per", "total", "totals", "unit", "units",
  "table", "tables", "current", "currently", "latest", "updated", "published", "approved",
  "menu", "inventory", "overview", "rundown", "roster", "ones", "kind", "kinds", "type", "types",
  "number", "count", "counts", "include", "including", "along", "plus", "both", "everything",
  "alphabetical", "help", "our", "able", "now", "today", "california", "southern", "northern",
  "socal", "norcal", "region", "regional", "local", "near", "nearby", "around", "system",
  "systemwide", "statewides",
]);
// Program-area words that name no one area. "Fire technology" is the fire areas;
// "technology" alone points nowhere.
const CATALOG_SECTOR_GENERIC = new Set(["technology", "services", "systems", "administration", "statewide", "other"]);
// Words a reader uses for an area that its name does not contain.
const CATALOG_SECTOR_ALIASES: Record<string, string> = {
  welder: "Welding", firefighter: "Fire Technology", firefighting: "Fire Technology",
  wildfire: "Fire Technology - Wildland", correctional: "Corrections", auto: "Automotive Technology",
  ems: "Emergency Medical Services", cis: "Computer Information Systems",
  computing: "Computer Information Systems", police: "Administration of Justice",
};
// A named area lists its exhibits' recommendation lines when they fit in this many
// characters (Welding's 81 lines measure about 5,800); a larger area lists exhibits only.
const CATALOG_SECTOR_LINES_MAX = 6000;

function catalogFold(w: string): string {
  return w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w;
}

// Returns { strong, count, weak, adopt } when the question asks for the statewide set,
// else null. The handler calls it before retrieval, so the catalog read runs only on
// this ask.
function statewideCatalogAsk(q: string): any {
  const t = String(q || "");
  if (!CATALOG_STATEWIDE_CUE.test(t) || !CATALOG_OBJECT_CUE.test(t)) return null;
  const strong = CATALOG_STRONG_CUE.test(t);
  const count = CATALOG_COUNT_CUE.test(t);
  const weak = CATALOG_WEAK_CUE.test(t);
  const adopt = CATALOG_ADOPT_CUE.test(t);
  return strong || count || weak || adopt ? { strong: strong, count: count, weak: weak, adopt: adopt } : null;
}

// Decides what the block shows: { kind: "all" }, { kind: "sectors", sectors: [...] },
// or null when the question is about something the catalog is the wrong answer to.
// `q` is the question, `keywords` extractTopicKeywords(q), `extraWords` the detected
// college's and place's own words, `collegeNamed` whether detection resolved a college.
// With no catalog (the read failed) only the whole-set answer can be told apart, and the
// block then says the list did not load.
function statewideCatalogScope(ask: any, q: string, keywords: Array<string>, catalog: any,
                               extraWords: Array<string>, collegeNamed: boolean): any {
  if (!ask) return null;
  // "What statewide exhibits could Chaffey adopt?" is answered by Chaffey's own
  // adoption opportunities, and "how many does Chaffey offer" by its record; the full
  // list comes when the question asks for the list.
  if (collegeNamed && !ask.strong) return null;
  const extra = new Set((extraWords || []).map((w) => catalogFold(String(w).toLowerCase())));
  const subjects = new Set<string>();
  for (const m of String(q || "").toLowerCase().matchAll(CATALOG_SUBJECT_AFTER)) {
    subjects.add(catalogFold(m[1].replace(/[^a-z0-9]+/g, "")));
  }
  const titleWords = new Set<string>();
  if (catalog && Array.isArray(catalog.sectors)) {
    for (const s of catalog.sectors) {
      for (const it of (s.items || [])) {
        for (const w of String(it.title || "").toLowerCase().split(/[^a-z0-9]+/)) {
          if (w.length >= 3) titleWords.add(catalogFold(w));
        }
      }
    }
  }
  // sector word -> the areas it names. `any` rather than a nested generic: the
  // test's type stripper cannot read one inside `new Map<...>`.
  const index = new Map<string, any>();
  const sectorNames = (catalog && Array.isArray(catalog.sectors))
    ? catalog.sectors.map((s: any) => String(s.sector || "")).filter(Boolean) : [];
  const addToken = (tok: string, sector: string) => {
    const k = catalogFold(tok);
    const have = index.get(k) || [];
    if (!have.includes(sector)) have.push(sector);
    index.set(k, have);
  };
  for (const name of sectorNames) {
    for (const w of name.toLowerCase().split(/[^a-z]+/)) {
      if (w.length >= 3 && !CATALOG_SECTOR_GENERIC.has(w)) addToken(w, name);
    }
  }
  for (const alias of Object.keys(CATALOG_SECTOR_ALIASES)) {
    if (sectorNames.includes(CATALOG_SECTOR_ALIASES[alias])) addToken(alias, CATALOG_SECTOR_ALIASES[alias]);
  }
  const named = new Set<string>();
  for (const raw of keywords || []) {
    const lower = String(raw).toLowerCase();
    const w = catalogFold(lower);
    if (CATALOG_ASK_WORDS.has(lower) || CATALOG_ASK_WORDS.has(w) || extra.has(w)) continue;
    // A college's record, an exhibit's own name, or the subject of "for ..." means
    // another route answers. Each check runs before the next, so "welding" (an area
    // name that also sits in exhibit titles) reaches the area and "nursing" (in no
    // title and no area) stops at the subject check.
    if (CATALOG_RECORD_WORDS.has(lower)) return null;
    const hit = index.get(w);
    if (hit) { for (const s of hit) named.add(s); continue; }
    if (CATALOG_SECTOR_GENERIC.has(w)) continue;
    if (titleWords.has(w) || subjects.has(w)) return null;
    if (!catalog) return null;
    // Anything else is a word about the asker ("as a counselor"). A strong ask
    // survives it; a weak one does not, because its cue cannot tell a list from
    // a question about one thing.
    if (!ask.strong) return null;
  }
  if (named.size === 0) return { kind: "all" };
  return { kind: "sectors", sectors: sectorNames.filter((n: string) => named.has(n)) };
}

function catalogLineText(ln: any): string {
  const u = String((ln && ln.u) || "").trim();
  return (ln && ln.cid ? `C-ID ${ln.cid} — ` : "") + String((ln && ln.t) || "")
    + (u ? ` — ${u} ${u === "1" ? "unit" : "units"}` : "");
}

const STATEWIDE_CATALOG_RULE = `
HOW TO ANSWER FROM THE STATEWIDE EXHIBIT CATALOG. The visitor asked for the statewide exhibits as a set, or for one program area of them, and this section holds what they asked for, current as of the date in its heading.
- Lead with the table. The answer opens with the exhibits: one markdown table for each program area, under the area's name, in the order given, with the columns Exhibit, Total units and Credit recommendations, and a row for every exhibit the section lists. One short sentence with the totals may come first. When the visitor asked only how many, give the counts by program area and offer the full table.
- Copy each title, total and count as written. The totals are already summed, so quote them; a range such as 7–13 stays a range.
- An exhibit marked "lines not yet published" is a statewide standard whose credit recommendation lines MAP has not posted yet. Say that in its row.
- The count column is the right detail for the full table, and the Fact Sheet lists each exhibit's course lines under its title. When this section lists lines under an exhibit, give them after that program area's table, as written, each with its C-ID where one is shown. For any other exhibit or program area, offer to list its lines.
- After the tables, link the Fact Sheet as a markdown link, [CPL Fact Sheet](the URL in this section), and say that any college may adopt any of these exhibits.
- Answer from this section. The exhibit, course and program lists elsewhere in the context serve other questions.`;

function buildStatewideCatalogContext(catalog: any, scope: any): string {
  if (!scope) return "";
  const ok = !!(catalog && Array.isArray(catalog.sectors) && catalog.sectors.length > 0);
  const link = ok && catalog.fact_sheet_url
    ? String(catalog.fact_sheet_url) + String(catalog.fact_sheet_anchor || "")
    : STATEWIDE_FACT_SHEET_LINK;
  if (!ok) {
    return `\n\n--- STATEWIDE EXHIBIT CATALOG (did not load for this answer) ---\n`
      + `The visitor asked for the statewide exhibits as a set, and the catalog could not be read this time. `
      + `Say that the full list did not load, link the Fact Sheet as [CPL Fact Sheet](${link}), where every statewide exhibit `
      + `is listed by program area, and offer to look up any exhibit or program area by name. Name no statewide exhibit `
      + `from memory and give no count of them.\n`;
  }
  const wanted = scope.kind === "sectors" ? new Set<string>(scope.sectors || []) : null;
  const sectors = catalog.sectors.filter((s: any) => !wanted || wanted.has(String(s.sector)));
  let withLines = false;
  if (wanted) {
    let chars = 0;
    for (const s of sectors) for (const it of (s.items || [])) for (const ln of (it.lines || [])) chars += catalogLineText(ln).length + 8;
    withLines = chars <= CATALOG_SECTOR_LINES_MAX;
  }
  const shown = sectors.reduce((n: number, s: any) => n + (s.items || []).length, 0);
  const shownLines = sectors.reduce((n: number, s: any) => n + Number(s.recs || 0), 0);
  const built = catalog.source_generated_at ? String(catalog.source_generated_at).slice(0, 10) : "";
  const areas = catalog.sectors.length;
  const named = Number(catalog.program_areas || 0);

  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  let out = `\n\n--- STATEWIDE EXHIBIT CATALOG. `;
  out += wanted
    ? `The ${sectors.map((s: any) => s.sector).join(" and ")} program area${sectors.length === 1 ? "" : "s"} `
      + `of the statewide catalog, ${shown} of its ${catalog.exhibits} exhibits`
    : `Every CCC Collaborative (statewide) exhibit in MAP, by program area, as the CPL Fact Sheet groups them`;
  out += `. Built from MAP data${built ? " on " + built : ""}; these counts replace any older statewide figures above. ---\n`;
  // The Fact Sheet counts its named program areas and sorts the leftover group
  // (Other Statewide) last, so the groups past the named count are the leftovers.
  const leftovers = named > 0 && named < areas
    ? catalog.sectors.slice(named).map((s: any) => String(s.sector)).join(" and ") : "";
  out += `${plural(Number(catalog.exhibits), "statewide exhibit")} in ${leftovers ? `${plural(named, "program area")} plus ${leftovers}` : plural(areas, "program area")}, `
    + `carrying ${catalog.recs} credit recommendation lines`
    + (Number(catalog.exhibits_without_lines) > 0 ? `; ${plural(Number(catalog.exhibits_without_lines), "exhibit")} with no lines published yet` : "")
    + `.\n`;
  if (wanted) {
    out += `Shown here, ${plural(shown, "exhibit")} and ${plural(shownLines, "line")}`
      + (withLines ? `, each exhibit's lines beneath it.\n` : `; the lines are on the Fact Sheet, and any exhibit's lines are available on request.\n`);
  }
  out += `Total units are each exhibit's credit recommendation lines added up, as the Fact Sheet prints them; a range means a line carries a range.\n`;
  out += `CPL Fact Sheet, statewide exhibits: ${link}\n`;
  out += `Each row: exhibit | total units | credit recommendations\n`;
  for (const s of sectors) {
    out += `Program area — ${s.sector} (${(s.items || []).length} exhibit${(s.items || []).length === 1 ? "" : "s"})\n`;
    for (const it of (s.items || [])) {
      const n = Number(it.recs || 0);
      out += `- ${it.title} | ${it.units ? it.units : "lines not yet published"} | ${n}\n`;
      if (withLines && Array.isArray(it.lines) && it.lines.length > 0) {
        const seen = new Map<string, number>();
        for (const ln of it.lines) {
          out += `    • ${catalogLineText(ln)}\n`;
          if (ln && ln.cid) seen.set(String(ln.cid), (seen.get(String(ln.cid)) || 0) + 1);
        }
        const repeats = [...seen.entries()].filter((e) => e[1] > 1).map((e) => e[0]);
        if (repeats.length > 0) {
          out += `    Note — C-ID ${repeats.join(", ")} appears on more than one line; list the lines as given.\n`;
        }
      }
    }
  }
  return out + STATEWIDE_CATALOG_RULE + "\n";
}
// ── STATEWIDE CATALOG BLOCK END ───────────────────────────────────────────────────

// The catalog's home is fact-sheet/statewide_catalog.json on main, the commit GitHub
// Pages serves the Fact Sheet from, rebuilt by every daily dashboard run.
// CPL_STATEWIDE_CATALOG_URL overrides it with no deploy (a branch's raw URL, for an
// A/B before the file reaches main); unset, it reads main. A failed read returns null
// and the block then says the list did not load and links the Fact Sheet.
const STATEWIDE_CATALOG_URL = Deno.env.get("CPL_STATEWIDE_CATALOG_URL")
  || "https://raw.githubusercontent.com/CPL-Initiative/cpl-project-tracker/main/fact-sheet/statewide_catalog.json";

async function fetchStatewideCatalog(): Promise<any> {
  try {
    const res = await fetch(STATEWIDE_CATALOG_URL, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const doc = await res.json();
    return doc && Array.isArray(doc.sectors) && doc.sectors.length > 0 ? doc : null;
  } catch {
    return null;
  }
}

// The MAP LINKS index (the block beside fetchAdoptionOpportunities reads it). Read once
// per instance and kept MAP_LINKS_TTL_MS: the file is ~1.3 MB, and the
// verify run rewrites it at most daily. CPL_MAP_LINKS_URL overrides it with no deploy
// (a branch's raw URL, for an A/B). A failed read keeps the last copy, or none, and
// then no line carries a link: Sierra never builds a MAP URL herself.
const MAP_LINKS_URL = Deno.env.get("CPL_MAP_LINKS_URL")
  || "https://raw.githubusercontent.com/CPL-Initiative/cpl-project-tracker/main/kb/reference/map_cpl_opportunities_verified.json";
const MAP_LINKS_TTL_MS = 60 * 60 * 1000;
let mapLinksCache: { at: number; idx: any } | null = null;

async function fetchMapLinks(): Promise<any> {
  if (mapLinksCache && Date.now() - mapLinksCache.at < MAP_LINKS_TTL_MS) return mapLinksCache.idx;
  try {
    const res = await fetch(MAP_LINKS_URL, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return mapLinksCache ? mapLinksCache.idx : null;
    const doc = await res.json();
    const idx = doc && doc.found && doc.by_title ? { found: doc.found, by_title: doc.by_title } : null;
    if (idx) mapLinksCache = { at: Date.now(), idx };
    return idx || (mapLinksCache ? mapLinksCache.idx : null);
  } catch {
    return mapLinksCache ? mapLinksCache.idx : null;
  }
}

// CPL-AI's course ratings (SkyFern, 2026-11-07). The Credential Catalog's own file,
// library/adopt/adopt_ai.json, written by every daily dashboard run
// (kb/_build_adopt_page.py), about 1.2 MB; read once per instance and kept CPL_AI_TTL_MS.
// CPL_AI_URL overrides it with no deploy (a branch's raw URL, for an A/B). A failed read
// keeps the last copy, or none, and the block below is then left out.
const CPL_AI_URL = Deno.env.get("CPL_AI_URL")
  || "https://raw.githubusercontent.com/CPL-Initiative/cpl-project-tracker/main/library/adopt/adopt_ai.json";
const CPL_AI_TTL_MS = 60 * 60 * 1000;
let cplAiCache: { at: number; doc: any } | null = null;

async function fetchCplAi(): Promise<any> {
  if (cplAiCache && Date.now() - cplAiCache.at < CPL_AI_TTL_MS) return cplAiCache.doc;
  try {
    const res = await fetch(CPL_AI_URL, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      console.error(`cpl-chat: CPL-AI file read returned ${res.status}`);
      return cplAiCache ? cplAiCache.doc : null;
    }
    const doc = await res.json();
    const ok = doc && doc.by_exhibit && typeof doc.by_exhibit === "object" ? doc : null;
    if (ok) cplAiCache = { at: Date.now(), doc: ok };
    else console.error("cpl-chat: CPL-AI file read held no by_exhibit");
    return ok || (cplAiCache ? cplAiCache.doc : null);
  } catch (e) {
    console.error("cpl-chat: CPL-AI file read failed:", e);
    return cplAiCache ? cplAiCache.doc : null;
  }
}

// ── CPL-AI BLOCK START ───────────────────────────────────────────────────────────
// Sierra's CPL-AI answers. Sam, in session 2026-11-06: "I do want the CPL-AI recs on
// public view"; the Credential Catalog shows them as the *CPL-AI course match* badge and
// lists, per college, the courses CPL-AI rated against each certification. Sierra had no
// read of them, so a faculty member asking "which of our courses fit Security+" got the
// MAP articulations and the title-similarity worklist, never CPL-AI's skill-area ratings.
//
// The block fires on one credential, the first matched one CPL-AI rated that the question
// names (cplAiPick), and only when CPL-AI joined a certification to it. With a college: that college's courses,
// Strong evidence first, then Faculty interpretation; Limited evidence is a count. Without
// one, or when CPL-AI rated nothing there: the colleges with the most Strong evidence
// courses. Every rating is evidence for faculty review, never a CPL determination, and
// the rule says so beside the data.
const CPL_AI_CATALOG = "https://cpl-initiative.github.io/cpl-project-tracker/library/adopt/";
const CPL_AI_TIER_NAMES: Record<string, string> = { "1": "Strong evidence", "2": "Faculty interpretation", "3": "Limited evidence" };
const CPL_AI_MAX_CERTS = 3;
const CPL_AI_MAX_STRONG = 6;
const CPL_AI_MAX_INTERP = 4;
const CPL_AI_MAX_COLLEGES = 8;

function cplAiNorm(s: any): string {
  return String(s || "").toLowerCase().replace(/[^a-z0-9+]+/g, " ").trim();
}

// The certifications CPL-AI joined to this exhibit title: an exact key first, then the
// same words in another case or punctuation. Never a partial match, which would hand
// Security+'s ratings to a question about Network+.
function cplAiEntry(doc: any, title: string | null): Array<any> {
  if (!doc || !doc.by_exhibit || !title) return [];
  const exact = doc.by_exhibit[title];
  if (Array.isArray(exact)) return exact;
  const want = cplAiNorm(title);
  for (const k of Object.keys(doc.by_exhibit)) {
    if (cplAiNorm(k) === want && Array.isArray(doc.by_exhibit[k])) return doc.by_exhibit[k];
  }
  return [];
}

// Which matched credential the section is about. The routes rank their matches, and the
// first is not always the one asked about: for "Which Sacramento City College courses could
// faculty review for credit for CompTIA Security+?" the first was LA City Certified Welder
// (the preview A/B, 2026-11-07), on the word "city". So the section scores each matched title
// CPL-AI rated by the share of its words the question uses (words that name no credential left
// out) and takes the best, at half its words or more. "CompTIA Network+" then wins a Network+
// question over Security+. On an equal share, the title with more of its words in the question
// wins, then the one with more words that the question writes with their plus sign: "I have
// CompTIA A+. Could it count toward a network security course?" is about A+. Only titles equal
// in all three keep the routes' order (S880, 2026-12-30: "CompTIA A+" kept one word, "comptia",
// which every CompTIA question holds, so a Security+ question got A+'s ratings).
const CPL_AI_WEAK_WORDS = new Set(["certified", "certificate", "certification", "college", "city", "the", "and", "for", "with", "professional", "user"]);

// A "+" makes a short word a word of its own ("A+", "C++"). On a longer one it is ignored, since people write "Security" too.
// "CompTIA A plus" and "CompTIA A +" are written for "CompTIA A+".
function cplAiTokens(s: any): Array<string> {
  return cplAiNorm(s).replace(/\b(comptia [a-z]+) (plus\b|\+)/g, "$1+").split(" ");
}

function cplAiWords(s: any): Array<string> {
  return cplAiTokens(s).map((w) => (/^[a-z]{1,2}\++$/.test(w) ? w : w.replace(/\+/g, "")))
    .filter((w) => (w.length >= 3 || /[\d+]/.test(w)) && !CPL_AI_WEAK_WORDS.has(w));
}

function cplAiPick(doc: any, titles: Array<any>, question: string): string | null {
  return askedTitlePick((titles || []).filter((t) => t && cplAiEntry(doc, t).length > 0), question);
}

// The matched title the question names, by the same score as cplAiPick, with no CPL-AI filter.
// Route ALIGN builds its worklist from it (SkyBramble, 2026-11-07): on Sacramento City's Security+
// question the first match was LA City Certified Welder, so ALIGN built the welding worklist.
// Null when no title reaches half its words; the caller then keeps the routes' first match.
function askedTitlePick(titles: Array<any>, question: string): string | null {
  const asked = new Set(cplAiWords(question)), written = new Set(cplAiTokens(question));
  let best: string | null = null;
  let top = [0, 0, 0];
  for (const t of titles || []) {
    if (!t) continue;
    const words = [...new Set(cplAiWords(t))];   // "… Support Technician (CCST) IT Support" names four words, not five
    if (words.length === 0) continue;
    const named = words.filter((w) => asked.has(w)).length;
    const plus = [...new Set(cplAiTokens(t))].filter((w) => /.\+$/.test(w) && written.has(w)).length;
    const score = [named / words.length, named, plus];
    const at = score.findIndex((n, i) => n !== top[i]);   // the first of the three that differs decides
    if (score[0] >= 0.5 && at >= 0 && score[at] > top[at]) { best = String(t); top = score; }
  }
  return best;
}

// A college's key in by_college: its index in doc.colleges, the Catalog's college
// columns. A college CPL-AI names that the Catalog has no column for (Calbright) keeps
// CPL-AI's own name as its key, so it matches on that name.
// Without the column list (a file written before it carried one) no college resolves,
// and the block then claims nothing about any one college.
function cplAiCollegeKey(doc: any, college: string | null): string | null {
  if (!college || !cplAiHasColleges(doc)) return null;
  const want = cplAiNorm(college);
  const cols = doc.colleges;
  for (let i = 0; i < cols.length; i++) if (cplAiNorm(cols[i]) === want) return String(i);
  return want ? want.toUpperCase() : null;
}

function cplAiHasColleges(doc: any): boolean {
  return !!doc && Array.isArray(doc.colleges) && doc.colleges.length > 0;
}

function cplAiCollegeName(doc: any, key: string): string {
  const cols = Array.isArray(doc && doc.colleges) ? doc.colleges : [];
  return /^\d+$/.test(key) && cols[Number(key)] ? String(cols[Number(key)]) : key;
}

function cplAiCourseLine(r: Array<any>): string {
  const areas = r[4] ? ` (${r[3]} of ${r[4]} skill areas)` : "";
  return `    - ${r[0]} ${r[1]}${areas}`;
}

const CPL_AI_RULE = `
HOW TO USE THE CPL-AI SECTION. CPL-AI, the statewide Credit for Prior Learning and Artificial Intelligence Initiative, compared college courses with each certification's skill areas and rated each pair Strong evidence, Faculty interpretation or Limited evidence. A rating is evidence for faculty review; the college's faculty make every CPL determination.
- Say what CPL-AI found in those words: "CPL-AI rates CIS 72 Network Security as Strong evidence against CompTIA Security+, matching 4 of 4 skill areas." Never tell a student a rated course is credit they will receive, and never say a college offers or awards credit because CPL-AI rated one of its courses.
- Where another section shows the college already awards credit for this credential, give that first; CPL-AI's ratings follow as further courses faculty could review.
- Copy course codes, titles and tier names as the section gives them, and name the college. Do not rank or rate a course yourself.
- For faculty or staff, link the Credential Catalog given in the section, where each pair's full recommendation is read and a college that does not award the credential yet can Request Quick Adopt. For a student, say that faculty at the college decide, and give the college's CPL contact or landing page where another section names it.
- End the CPL-AI part with one sentence crediting the source as the section names it.`;

function buildCplAiContext(doc: any, title: string | null, college: string | null): string {
  const certs = cplAiEntry(doc, title).slice(0, CPL_AI_MAX_CERTS);
  if (certs.length === 0 || !title) return "";
  const key = cplAiCollegeKey(doc, college);
  const catalog = CPL_AI_CATALOG + (college ? "?college=" + encodeURIComponent(college) : "");
  let out = `\n\n--- CPL-AI COURSE RATINGS FOR ${title.toUpperCase()} (evidence for faculty review; Credential Catalog: ${catalog}) ---\n`;
  for (const c of certs) {
    const t = c.by_tier || {};
    const label = c.kind === "related" ? `${c.title} (a related certification CPL-AI rated)` : c.title;
    out += `\nCERTIFICATION: ${label}. Statewide, CPL-AI rated courses at ${c.colleges || 0} colleges: `
        + `${t["1"] || 0} Strong evidence, ${t["2"] || 0} Faculty interpretation, ${t["3"] || 0} Limited evidence.\n`;
    const byCol = c.by_college || {};
    const here = key && Array.isArray(byCol[key]) ? byCol[key] : null;
    if (college && here && here.length > 0) {
      const strong = here.filter((r: any) => Number(r[2]) === 1);
      const interp = here.filter((r: any) => Number(r[2]) === 2);
      const limited = here.filter((r: any) => Number(r[2]) === 3).length;
      out += `  At ${college}:\n`;
      if (strong.length > 0) {
        out += `   ${CPL_AI_TIER_NAMES["1"]}:\n`;
        for (const r of strong.slice(0, CPL_AI_MAX_STRONG)) out += cplAiCourseLine(r) + "\n";
        if (strong.length > CPL_AI_MAX_STRONG) out += `    …and ${strong.length - CPL_AI_MAX_STRONG} more\n`;
      }
      if (interp.length > 0) {
        out += `   ${CPL_AI_TIER_NAMES["2"]}:\n`;
        for (const r of interp.slice(0, CPL_AI_MAX_INTERP)) out += cplAiCourseLine(r) + "\n";
        if (interp.length > CPL_AI_MAX_INTERP) out += `    …and ${interp.length - CPL_AI_MAX_INTERP} more\n`;
      }
      if (limited > 0) out += `   ${CPL_AI_TIER_NAMES["3"]}: ${limited} course${limited === 1 ? "" : "s"}, not listed.\n`;
      continue;
    }
    if (!cplAiHasColleges(doc)) continue;
    // An absence is claimed only for a college the Catalog has a column for.
    if (college && key && /^\d+$/.test(key)) out += `  CPL-AI rated no course at ${college} against it.\n`;
    const ranked = Object.keys(byCol)
      .map((k) => ({ k, n: (byCol[k] || []).filter((r: any) => Number(r[2]) === 1).length }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n || cplAiCollegeName(doc, a.k).localeCompare(cplAiCollegeName(doc, b.k)))
      .slice(0, CPL_AI_MAX_COLLEGES);
    if (ranked.length > 0) {
      out += `  Colleges with the most Strong evidence courses: `
          + ranked.map((x) => `${cplAiCollegeName(doc, x.k)} (${x.n})`).join("; ") + ".\n";
    }
  }
  if (doc.credit) out += `\nSource: ${doc.credit}\n`;
  if (doc.caveat) out += `Caveat: ${doc.caveat}\n`;
  return out + CPL_AI_RULE + "\n";
}
// ── CPL-AI BLOCK END ─────────────────────────────────────────────────────────────

// ── LIBRARY BLOCK START ──────────────────────────────────────────────────────────
// Sierra reads the public CPL Library (S469). Sam, 2026-10-20, approving the public
// library: "It would be great if Sierra could access the info in the public
// library... present links to appropriate library artifacts." On 2026-10-24 she
// answered "What is one step I can take to create CPL for the ELL IET grantees?"
// with general steps and never named ELL IET CPL Starting Points, a piece made for
// exactly those grantees and listed on the public library, because nothing here
// read the library. Sam: "Can you make sure she's wired to grab that info?"
//
// Every turn reads cpl_library_public() beside the other routes (fetchLibrary,
// cached in the instance) and keeps the pieces the question names:
//   · a piece made for a college, when the question names that college through the
//     same detection every other route uses (collegeNames);
//   · any other piece, when a word of its title, of whom it was made for or of its
//     topics is in the question, or two words of its summary are. Words every piece
//     shares (cpl, credit, college, starting, points) never match on their own.
// A piece the CPL Initiative hosts itself, under the tracker's library/ on GitHub
// Pages (Sam, 2026-10-25: "GitHub Pages now"), is read too, and its text rides
// beside the link so she answers from what the piece says. A question about the
// library itself lists every piece.
const LIBRARY_PAGE = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
const LIBRARY_MAX_PIECES = 3;
// A page's text, and all of them together. ELL IET CPL Starting Points reads 33,273
// characters since Version 3 (2026-11-05: the December 9 call, Request Adopt links and the
// programs each example course is required in; Version 2 read 30,975), its practical next
// steps last, so a longer page keeps its opening and its end and loses its middle
// (libraryCut): a piece's next steps and its caveats come at the end. The total keeps the
// 6,000 it always left a second piece.
const LIBRARY_TEXT_MAX = 34000;
const LIBRARY_TEXT_TOTAL = 40000;
// What the instance keeps of a page, so the passage a question names survives to the cut
// buildLibraryContext makes with the question in hand (ELL Healthcare Pathways reads 68,287).
// A page longer than this keeps its opening and its last LIBRARY_TEXT_MAX characters
// (libraryPageFull), so libraryPageText still equals libraryCut of the whole page with no
// question, and still agrees with the drafter's readingText (library.js), at any length. Only
// a question's passage between the two parts is lost; no hosted page is near the cap today.
const LIBRARY_PAGE_MAX = 150000;
// The most hosted pieces the text-match fallback fetches on a turn no title or topic fit,
// newest first as cpl_library_public lists them: each is a 4-second fetch on a cold instance,
// and the library listed 21 hosted pieces on 2026-12-09.
const LIBRARY_TEXT_SCAN_MAX = 25;
const LIBRARY_STOP = new Set([
  "what", "where", "which", "when", "how", "does", "have", "about", "their", "they",
  "with", "from", "that", "this", "there", "here", "could", "would", "should", "will",
  "been", "being", "your", "some", "more", "most", "other", "than", "then", "can",
  "get", "for", "the", "and", "are", "was", "were", "has", "had", "not", "but", "all",
  "any", "who", "its", "you", "into", "also", "just", "very", "one", "take", "make",
  "need", "want", "know", "tell", "give", "help", "our", "out", "use", "way", "ways",
  "step", "steps", "start", "create", "build", "new", "now", "like", "each", "per",
]);
// Words every piece in the library shares, so they say nothing about which one fits.
const LIBRARY_GENERIC = new Set([
  "cpl", "credit", "credits", "prior", "learning", "college", "colleges", "community",
  "california", "starting", "points", "point", "analysis", "opportunity", "opportunities",
  "piece", "pieces", "visual", "page", "library", "initiative", "map", "ccc", "statewide",
  "preliminary", "scan", "meeting", "training", "course", "courses", "program", "programs",
]);

function libraryWords(text: string): string[] {
  return String(text || "").toLowerCase().split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !LIBRARY_STOP.has(w));
}
function libraryNorm(text: string): string {
  return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function libraryAsk(q: string): boolean {
  return /\b(?:cpl |public )?library\b/i.test(String(q || ""));
}

// The pieces a question names, best first. collegeNames: the colleges the question
// resolved to (the profile detection's names), so a college's piece is matched by
// the one college matcher, never by a second one here.
function matchLibrary(query: string, pieces: any[], collegeNames: string[]): any[] {
  const asked = new Set(libraryWords(query));
  const colleges = new Set((collegeNames || []).map(libraryNorm));
  const scored: any[] = [];
  for (const p of (pieces || [])) {
    if (!p || !p.url) continue;
    let score = 0;
    if (p.for_kind === "college") {
      if (colleges.has(libraryNorm(p.for_name))) score = 10;
    } else {
      const strong = new Set(libraryWords([p.title, p.for_name, (p.topics || []).join(" ")].join(" "))
        .filter((w) => !LIBRARY_GENERIC.has(w)));
      const weak = new Set(libraryWords([p.summary, p.occasion].join(" "))
        .filter((w) => !LIBRARY_GENERIC.has(w) && !strong.has(w)));
      let hits = 0, weakHits = 0;
      for (const w of asked) { if (strong.has(w)) hits++; else if (weak.has(w)) weakHits++; }
      if (hits >= 1 || weakHits >= 2) score = 3 * hits + weakHits;
    }
    if (score > 0) scored.push({ p, score });
  }
  scored.sort((a, b) => b.score - a.score || String(b.p.made_on || "").localeCompare(String(a.p.made_on || "")));
  return scored.slice(0, LIBRARY_MAX_PIECES).map((x) => x.p);
}

// Only the pages the CPL Initiative hosts under the tracker's library/ are read: they
// are static, so their text is the piece. Anything else is linked, never fetched.
function libraryHosted(url: string): boolean {
  return /^https:\/\/cpl-initiative\.github\.io\/cpl-project-tracker\/library\/[a-z0-9-]+\/?$/.test(String(url || ""));
}

function libraryCut(text: string, max: number, query = ""): string {
  if (text.length <= max) return text;
  // A long page loses its middle, but not the passage the question names (S787, 2026-12-09:
  // a student at Los Angeles Regional Adult Education Consortium got nothing, because that
  // consortium's card sat in the middle of ELL Healthcare Pathways CPL Starting Points).
  const at = libraryPassageAt(text, query, max);
  const head0 = Math.floor(max * 0.6);
  if (at > head0) {
    const head = Math.floor(max * 0.4), focus = Math.floor(max * 0.35), tail = max - head - focus;
    const from = Math.max(head, at - 300);
    const to = Math.min(text.length - tail, from + focus);
    if (to > from) {
      return text.slice(0, head) + "\n …\n" + text.slice(from, to) + "\n …\n" + text.slice(text.length - tail);
    }
  }
  return text.slice(0, head0) + "\n …\n" + text.slice(text.length - (max - head0));
}

// Where a page names what the question names: the longest run of the question's words, in
// order, that the page holds, at least three words with two of them not words every piece
// shares (so "Los Angeles Regional Adult Education Consortium" wins over the "Adult Education
// Consortium" every consortium's card carries). Past the opening when the page repeats it there,
// since the opening's mention is usually a list of names. -1 when none.
function libraryQueryWords(query: string): string[] {
  return String(query || "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
}
function libraryDistinct(words: string[]): number {
  return words.filter((w) => w.length >= 3 && !LIBRARY_STOP.has(w) && !LIBRARY_GENERIC.has(w)).length;
}
function libraryPhrases(query: string): string[] {
  const words = libraryQueryWords(query);
  const out: string[] = [];
  for (let n = Math.min(words.length, 12); n >= 3; n--) {
    for (let i = 0; i + n <= words.length; i++) {
      const run = words.slice(i, i + n);
      if (libraryDistinct(run) >= 2) out.push(run.join(" "));
    }
  }
  return out;
}
// max: the cut the caller makes, so "past the opening" means past that cut's opening.
function libraryPassageAt(text: string, query: string, max = LIBRARY_TEXT_MAX): number {
  // One pass to words, then plain indexOf per phrase: a long question makes a few hundred phrases.
  const raw = String(text || "").toLowerCase();
  let norm = "";
  const back: number[] = [];   // norm index -> raw index, so the passage cut lands on the raw text
  let gap = true;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    const word = (c >= 48 && c <= 57) || (c >= 97 && c <= 122);
    if (word) { norm += raw[i]; back.push(i); gap = false; }
    else if (!gap) { norm += " "; back.push(i); gap = true; }
  }
  const head = Math.floor(max * 0.6);
  for (const ph of libraryPhrases(query).slice(0, 400)) {
    let at = norm.indexOf(ph), first = -1;
    while (at >= 0) {
      if (first < 0) first = back[at];
      if (back[at] > head) return back[at];
      at = norm.indexOf(ph, at + 1);
    }
    if (first >= 0) return first;
  }
  return -1;
}

// The hosted pieces whose page text names the question (a consortium, a project, a course
// the piece's title and topics never say), for a turn matchLibrary found nothing for.
function matchLibraryByText(query: string, pieces: any[], texts: Map<string, string> | null): any[] {
  if (!texts || texts.size === 0) return [];
  return (pieces || []).filter((p: any) => p && p.url && texts.has(p.url)
    && libraryPassageAt(texts.get(p.url) || "", query) >= 0).slice(0, LIBRARY_MAX_PIECES);
}

const LIBRARY_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", middot: "·", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…" };
// A numeric reference past U+10FFFF reads as nothing: String.fromCodePoint throws on it, and one bad reference in a
// Library page must not fail the turn (COBIx on #4756, the same guard as the draft writer's decoders).
const libraryCodePoint = (n: number): string => (n >= 0 && n <= 0x10FFFF ? String.fromCodePoint(n) : "");
// A page's reading text: no head, script, style, svg or nav, no public header (its
// logo and links out, between its markers or as header.cplh) and no accessibility
// check line (scripts/library_check.py stamps it between its markers on every page);
// the page's own header, which carries its title, stays. Tags to spaces, entities to
// characters, whitespace folded, capped.
function libraryPageText(html: string): string {
  return libraryCut(libraryPageFull(html), LIBRARY_TEXT_MAX);
}
// The same reading text, whole up to LIBRARY_PAGE_MAX: the instance keeps this, and the
// turn's cut (buildLibraryContext) keeps the passage its question names.
function libraryPageFull(html: string): string {
  const body = String(html || "")
    .replace(/<!-- cpl-public-header:start[\s\S]*?<!-- cpl-public-header:end -->/g, " ")
    .replace(/<header\b[^>]*\bclass="cplh"[\s\S]*?<\/header>/gi, " ")
    .replace(/<!-- cpl-library-check:[\s\S]*?<!-- \/cpl-library-check -->/g, " ")
    .replace(/<(head|script|style|svg|nav|noscript|template)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article|td|th)>/gi, "$& \n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_m, n) => libraryCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n) => libraryCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => LIBRARY_ENTITIES[n.toLowerCase()] ?? m);
  const text = body.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
  if (text.length <= LIBRARY_PAGE_MAX) return text;
  // Past the cap: the opening and the real end, so the no-question cut matches the whole page's.
  const tail = LIBRARY_TEXT_MAX;
  return text.slice(0, LIBRARY_PAGE_MAX - tail) + "\n …\n" + text.slice(text.length - tail);
}

// A page past LIBRARY_TEXT_MAX is read a part at a time at its own h2 and h3 headings, words unchanged (Sam, Open
// Asks Sheet 201 card 2, 2026-12-12: keep the 34,000 budget and split a long verbatim piece at its own headings, with a
// contents list). Each part is whole sections, packed in order up to the budget; the parts joined are the page's
// reading text. The same rule as the card's sierraParts (library.js); tests/library_split_long_verbatim.test.js holds
// the two to one answer. A page with no h2 or h3 is one part, and libraryCut reads it as before.
const LIBRARY_MARK = "\u0001";
function libraryParts(html: string, max = LIBRARY_TEXT_MAX): any {
  const body = String(html || "")
    .replace(/<!-- cpl-public-header:start[\s\S]*?<!-- cpl-public-header:end -->/g, " ")
    .replace(/<header\b[^>]*\bclass="cplh"[\s\S]*?<\/header>/gi, " ")
    .replace(/<!-- cpl-library-check:[\s\S]*?<!-- \/cpl-library-check -->/g, " ")
    .replace(/<(head|script|style|svg|nav|noscript|template)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<h([23])\b/gi, "\n" + LIBRARY_MARK + "$1<h$1")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article|td|th)>/gi, "$& \n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_m, n) => libraryCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n) => libraryCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => LIBRARY_ENTITIES[n.toLowerCase()] ?? m);
  let blocks: any[] = [{ level: 0, heading: "", lines: [] }];
  for (let l of body.split("\n")) {
    const mark = l.indexOf(LIBRARY_MARK) === 0 ? l.charAt(1) : "";
    if (mark) l = l.slice(2);
    l = l.replace(/\s+/g, " ").trim();
    if (mark) { blocks.push({ level: Number(mark), heading: l, lines: l ? [l] : [] }); continue; }
    if (l) blocks[blocks.length - 1].lines.push(l);
  }
  blocks = blocks.filter((b) => b.level || b.lines.length);
  const headings: any[] = [], parts: any[] = [];
  for (const b of blocks) {
    const text = b.lines.join("\n");
    let cur = parts[parts.length - 1];
    if (cur && (!text || !cur.text || cur.text.length + 1 + text.length <= max)) cur.text += cur.text && text ? "\n" + text : text;
    else parts.push(cur = { text, start: b.heading });
    if (b.level && b.heading) headings.push({ level: b.level, text: b.heading, part: parts.length - 1 });
  }
  return { headings, parts };
}
function libraryNormWords(text: string): string {
  return " " + String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() + " ";
}
// Which part a question reads: the one holding the longest run of the question's words (libraryPhrases), else the
// one whose headings share the most of its words, else the first. Then the contents, the chosen part marked, and the
// part word for word; within budget the part is never cut.
function libraryPartRead(split: any, query: string, budget: number): string {
  const parts = split.parts || [];
  let pick = -1;
  const norms = parts.map((x: any) => libraryNormWords(x.text));
  for (const ph of libraryPhrases(query).slice(0, 400)) {
    pick = norms.findIndex((n: string) => n.indexOf(" " + ph + " ") >= 0);
    if (pick >= 0) break;
  }
  if (pick < 0) {
    const asked = new Set(libraryWords(query).filter((w) => !LIBRARY_GENERIC.has(w)));
    let best = 0;
    parts.forEach((_x: any, i: number) => {
      let hits = 0;
      for (const h of split.headings) if (h.part === i) for (const w of libraryWords(h.text)) if (asked.has(w)) hits++;
      if (hits > best) { best = hits; pick = i; }
    });
  }
  if (pick < 0) pick = 0;
  const contents = "Contents, the piece's own headings (the part below holds those marked shown):\n" + split.headings
    .map((h: any) => (h.level === 3 ? "  - " : "- ") + h.text + (h.part === pick ? " (shown)" : "")).join("\n");
  const room = budget - contents.length - 2;
  const part = String((parts[pick] || {}).text || "");
  return contents + "\n\n" + (part.length <= room ? part : libraryCut(part, Math.max(0, room), query));
}

const LIBRARY_RULE = `
HOW TO USE THE CPL LIBRARY SECTION. The CPL Initiative made each piece listed there for the people or the question it names, and each one fits what the visitor asked.
- Name the piece in your first paragraph as a markdown link, [its title](its link), and say in one sentence what it holds.
- Where the section gives the piece's text, answer from it: give the projects, colleges, courses or next steps it names, as it names them, and say which it ranks first. Where the piece calls itself a preliminary scan, say so.
- Copy names and figures as the piece writes them, and add nothing to what it says. Your own general guidance may follow, after what the piece says.
- Where a long piece comes with its contents and one part of its text, answer from that part, and when the question reaches past it, name the heading in the contents where the rest is.
- When the visitor asked about the library itself, list its pieces with their links and link the [CPL Library](${LIBRARY_PAGE}).`;

function buildLibraryContext(matched: any[], texts: Map<string, string> | null, all: any[] | null, query = "", splits: Map<string, any> | null = null): string {
  const listAll = Array.isArray(all) && all.length > 0;
  if ((!matched || matched.length === 0) && !listAll) return "";
  let out = `\n\n--- CPL LIBRARY: PUBLISHED PIECES THAT FIT THIS QUESTION (the public CPL Library, ${LIBRARY_PAGE}) ---\n`;
  let budget = LIBRARY_TEXT_TOTAL;
  for (const p of (matched || [])) {
    const made = [p.kind, p.made_on ? "made " + String(p.made_on).slice(0, 10) : "", p.for_name ? "for " + p.for_name : ""]
      .filter(Boolean).join(", ");
    out += `- "${p.title}" (${made}). ${p.summary || ""} Link: ${p.url}\n`;
    const text = texts ? texts.get(p.url) : "";
    const split = splits ? splits.get(p.url) : null;
    if (text && budget > 0) {
      // Past the budget with headings of its own, the piece is read a part at a time (Sheet 201 card 2).
      const read = text.length > LIBRARY_TEXT_MAX && split && split.headings && split.headings.length > 0
        ? libraryPartRead(split, query, budget) : "";
      const shown = read || libraryCut(text, Math.min(budget, LIBRARY_TEXT_MAX), query);
      budget -= shown.length;
      out += read
        ? `  The piece is long, so its text comes a part at a time at its own headings, word for word. Its contents, then the part this question reads:\n${shown}\n`
        : `  What the piece says, from its published page:\n${shown}\n`;
    }
  }
  if (listAll) {
    out += `Every piece in the public library:\n`;
    for (const p of (all || [])) out += `- ${p.title}${p.for_name ? " (for " + p.for_name + ")" : ""}: ${p.url}\n`;
  }
  return out + LIBRARY_RULE + "\n";
}
// ── LIBRARY BLOCK END ────────────────────────────────────────────────────────────

// The library's listed pieces change when someone lists or unlists one, so a read per
// turn would be waste: the instance keeps them LIBRARY_TTL_MS, and a piece's page text
// as long. A failed read keeps the last good copy, or none; Sierra then answers as
// before, with no library section.
const LIBRARY_TTL_MS = 10 * 60 * 1000;
let libraryCache: { at: number; rows: any[] } | null = null;
const libraryTextCache = new Map<string, { at: number; text: string }>();
// Each page's parts at its own headings (libraryParts), kept beside its text for buildLibraryContext.
const libraryPartsCache = new Map<string, any>();

async function fetchLibrary(sb: any): Promise<any[]> {
  if (libraryCache && Date.now() - libraryCache.at < LIBRARY_TTL_MS) return libraryCache.rows;
  try {
    const { data, error } = await sb.rpc("cpl_library_public");
    if (error || !Array.isArray(data)) return libraryCache ? libraryCache.rows : [];
    libraryCache = { at: Date.now(), rows: data };
    return data;
  } catch {
    return libraryCache ? libraryCache.rows : [];
  }
}

async function fetchLibraryTexts(pieces: any[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  await Promise.all((pieces || []).filter((p: any) => libraryHosted(p.url)).map(async (p: any) => {
    const hit = libraryTextCache.get(p.url);
    if (hit && Date.now() - hit.at < LIBRARY_TTL_MS) { if (hit.text) out.set(p.url, hit.text); return; }
    try {
      const res = await fetch(p.url, { signal: AbortSignal.timeout(4000) });
      const html = res.ok ? await res.text() : "";
      const text = html ? libraryPageFull(html) : "";
      libraryTextCache.set(p.url, { at: Date.now(), text });
      if (text.length > LIBRARY_TEXT_MAX) libraryPartsCache.set(p.url, libraryParts(html));
      else libraryPartsCache.delete(p.url);
      if (text) out.set(p.url, text);
    } catch {
      if (hit && hit.text) out.set(p.url, hit.text);
    }
  }));
  return out;
}

// ── FUNDING FAQ BLOCK START ──────────────────────────────────────────────────────
// Sierra answers from the CPL funding FAQ (S518). Sam, 2026-10-29: "can you ensure that
// sierra has access to the FAQs so she could answer consistently? Was thinking about
// asking you to categorize the FAQs to make them easier to locate a users question."
// The FAQ is the public CPL funding page's: six groups and their questions, filed by
// scripts/build_funding_faq.js as funding-model/faq.json from the house text in
// cpl_funding.js. A curator's saved edit (the published scenario's text.x_faq in
// cpl_funding_config) is what the page shows once it exists, so it wins here too.
// Each turn keeps the entries the question names, best first, and their answers ride
// whole, so she answers in the FAQ's own terms and links it. A question about the FAQ
// itself lists every question by group.
const FAQ_PAGE = "https://cpl-initiative.github.io/cpl-project-tracker/funding-model/#questions";
const FAQ_MAX_ITEMS = 4;
const FAQ_STOP = new Set([
  "what", "where", "which", "when", "how", "does", "have", "about", "their", "they",
  "with", "from", "that", "this", "there", "here", "could", "would", "should", "will",
  "been", "being", "your", "some", "more", "most", "other", "than", "then", "can",
  "get", "for", "the", "and", "are", "was", "were", "has", "had", "not", "but", "all",
  "any", "who", "its", "you", "into", "also", "just", "very", "one", "our", "out",
  "way", "ways", "need", "want", "know", "tell", "give", "help", "may", "might", "must",
  "why", "whether", "if", "is", "it", "of", "to", "in", "on", "or", "an", "a", "be", "do",
]);
// Words most entries share, which say little about which one fits: they count, but
// only as weak hits.
const FAQ_GENERIC = new Set([
  "cpl", "credit", "credits", "prior", "learning", "college", "colleges", "map", "funding",
  "fund", "funds", "institution", "institutions", "student", "students", "community",
  "course", "courses",
  // "offer" since the apprenticeship question "Our college only offers a few apprenticeship
  // programs..." (Sam, 2026-10-29): a catalog ask ("What courses does Norco College offer in
  // welding?") shares only "college" and "offer" with it and is no funding question (S519).
  "offer",
]);

function faqStem(w: string): string {
  return w.length > 4 && w.endsWith("ies") ? w.slice(0, -3) + "y"
    : w.length > 4 && w.endsWith("es") && /(ch|sh|x|ss)es$/.test(w) ? w.slice(0, -2)
    : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
}
function faqWords(text: string): string[] {
  return String(text || "").toLowerCase().split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !FAQ_STOP.has(w)).map(faqStem);
}
function faqAsk(q: string): boolean {
  return /\bFAQs?\b|frequently asked/i.test(String(q || ""));
}

// The page's own rule (faqPairs in cpl_funding.js): "## " names a group, "Q:" opens a
// question, and the paragraphs after it are its answer.
function faqParse(plain: string): any[] {
  const groups: any[] = [];
  let grp: any = null, cur: any = null;
  for (const para of String(plain || "").replace(/\r\n?/g, "\n").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)) {
    if (/^##\s+/.test(para) && para.indexOf("\n") < 0) { grp = { name: para.replace(/^##\s+/, "").trim(), items: [] }; groups.push(grp); cur = null; }
    else if (/^Q:\s*/i.test(para)) {
      cur = { q: para.replace(/^Q:\s*/i, ""), a: [] };
      if (!grp) { grp = { name: "", items: [] }; groups.push(grp); }
      grp.items.push(cur);
    } else if (cur) cur.a.push(para);
  }
  return groups.filter((g) => g.items.length)
    .map((g) => ({ name: g.name, items: g.items.map((it: any) => ({ q: it.q, a: it.a.join("\n\n") })) }));
}

// The entries a question names, best first: a word of the question it asks counts three,
// a word of its answer one (at most three), a word most entries share half. One strong
// word and one more, or two of its answer's, make a fit; the same opening word (when,
// where, who) settles a tie between two that fit.
const FAQ_LEADS = /^(when|where|who|why|how|what|which|does|do|should|can|will|is|are)\b/;
function faqLead(text: string): string {
  const m = FAQ_LEADS.exec(String(text || "").trim().toLowerCase());
  return m ? m[1] : "";
}
function matchFaq(query: string, groups: any[]): any[] {
  const asked = new Set(faqWords(query)), lead = faqLead(query);
  if (asked.size === 0) return [];
  const scored: any[] = [];
  for (const g of (groups || [])) {
    for (const it of (g.items || [])) {
      const qw = new Set(faqWords(it.q)), aw = new Set(faqWords(it.a));
      let score = 0, answerHits = 0;
      for (const w of asked) {
        const weak = FAQ_GENERIC.has(w);
        if (qw.has(w)) score += weak ? 1 : 3;
        else if (aw.has(w) && answerHits < 3) { score += weak ? 0.5 : 1; answerHits++; }
      }
      if (score >= 4) scored.push({ group: g.name, q: it.q, a: it.a, score: score + (lead && faqLead(it.q) === lead ? 0.5 : 0) });
    }
  }
  scored.sort((x, y) => y.score - x.score);
  return scored.slice(0, FAQ_MAX_ITEMS);
}

// What the model is told when the knowledge search did not complete (S519). The other
// routes fail safe to empty on their own, so a slow database can leave a turn with little
// loaded; the visitor then hears that the data did not load, never that none exists.
const SEARCH_FAILED_NOTE = `

--- THE DATA DID NOT FULLY LOAD FOR THIS ANSWER ---
The CPL knowledge search timed out on this turn, and other reads may have too. Answer from what is above. Where the answer needs data that is not above, say plainly that the data did not load this time and ask the visitor to try again in a minute. Never say a college has no CPL, no courses, no programs or no articulation for something because nothing about it loaded.`;

const FAQ_RULE = `
HOW TO USE THE CPL FUNDING FAQ SECTION. The CPL Initiative wrote these answers for the public CPL funding page, so the visitor may read the same words there.
- When an entry answers the visitor's question, give its answer: keep its conditions, dates, figures, names and steps exactly as it states them, and add nothing that departs from it. Put it in your own sentences only where that makes it plainer.
- Keep its funding words: a college qualifies for funding and its outcomes count toward it. Never say a college earns funding; a student earns credit.
- Link the [CPL funding FAQ](${FAQ_PAGE}) once, after the answer, naming the entry's group.
- When the visitor asked about the FAQ itself, list its groups and their questions and link it.
- Where no entry fits, answer as you otherwise would, and do not mention the FAQ.`;

function buildFaqContext(matched: any[], groups: any[] | null, listAll: boolean): string {
  const all = listAll && Array.isArray(groups) && groups.length > 0;
  if ((!matched || matched.length === 0) && !all) return "";
  let out = `\n\n--- CPL FUNDING FAQ: ENTRIES THAT FIT THIS QUESTION (the FAQ on the public CPL funding page, ${FAQ_PAGE}) ---\n`;
  for (const m of (matched || [])) out += `Group: ${m.group || "Questions"}\nQ: ${m.q}\nA: ${m.a}\n\n`;
  if (all) {
    out += `Every question on the page, by group:\n`;
    for (const g of (groups || [])) {
      out += `${g.name || "Questions"}:\n`;
      for (const it of g.items) out += `- ${it.q}\n`;
    }
  }
  return out + FAQ_RULE + "\n";
}
// ── FUNDING FAQ BLOCK END ────────────────────────────────────────────────────────

// ── COLLEGE FUNDING SECTION BLOCK START ───────────────────────────────────────────
// A funding question that names one college reads that college's own section of the
// vault's funding note, by its heading (S529). S528 asked about Cabrillo and Sierra
// named Mt. San Jacinto, Pasadena and Skyline: the similarity search picks among 118
// sections that read alike, and on 2026-10-30 Cabrillo's had not reached the index at
// all. The note (scripts/funding_sierra_note.js) heads each section "<full name>: CPL
// funding standing". Names match without case, accents, punctuation or the generic
// words (so "Mt. San Jacinto College" finds "Mt San Jacinto College" and "Lassen
// College" finds "Lassen Community College"); failing that, one heading that ends with
// the name ("Coalinga College" finds "West Hills College Coalinga").
const FUNDING_SECTION_SUFFIX = ": CPL funding standing";
const FUNDING_NAME_GENERIC = new Set(["college", "community", "credit", "non", "noncredit", "of", "the"]);
const FUNDING_ASK_RE = /\b(fund(s|ed|ing)?|max(imum)? award|award(s|ed)?|allocat\w*|qualif\w*|conditions?|JSTs?|joint services transcripts?|participat\w*|confirm\w*|landing page|coordinator|noncredit (cpl )?lead|strike team|SB ?135|78093)\b/i;

function fundingAsk(q: string): boolean {
  return FUNDING_ASK_RE.test(String(q || ""));
}
function fundingNameKey(name: string): string {
  return String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !FUNDING_NAME_GENERIC.has(w)).join("");
}
// The one heading that names the college, or null (none, or more than one).
function pickFundingSection(rows: any[], college: string): any {
  const want = fundingNameKey(college);
  if (!want) return null;
  const keyed = (rows || []).filter((r: any) => String((r && r.heading) || "").endsWith(FUNDING_SECTION_SUFFIX))
    .map((r: any) => ({ r, k: fundingNameKey(String(r.heading).slice(0, -FUNDING_SECTION_SUFFIX.length)) }));
  const exact = keyed.filter((x) => x.k === want);
  if (exact.length) return exact.length === 1 ? exact[0].r : null;
  const ends = want.length >= 6 ? keyed.filter((x) => x.k.endsWith(want)) : [];
  return ends.length === 1 ? ends[0].r : null;
}
// Two small reads: the 118 headings, then the one section's text. A failed read
// returns null and the turn answers from the similarity search alone.
async function fetchCollegeFundingSection(sb: any, college: string): Promise<any> {
  try {
    const { data: heads, error } = await sb.from("cpl_document_sections")
      .select("id, heading").like("heading", "%" + FUNDING_SECTION_SUFFIX);
    if (error || !heads) return null;
    const hit = pickFundingSection(heads, college);
    if (!hit) return null;
    const { data: row, error: e2 } = await sb.from("cpl_document_sections")
      .select("id, document_id, heading, content, metadata").eq("id", hit.id).maybeSingle();
    if (e2 || !row) return null;
    return { ...row, similarity: 1 };
  } catch (_e) {
    return null;
  }
}
// Every institution against the JST condition, in one section (S543; Sam, 2026-11-01,
// asked "which college have not yet met the 75% jst vet sprint goal for the new
// funding?" and Sierra said she had no per-college percentages: a question naming no
// college read no college's section). The note heads it FUNDING_JST_HEADING; a JST
// question that names no single college reads it by heading, its chunks in order.
const FUNDING_JST_HEADING = "Veteran JSTs: which institutions have met the 75 percent condition";
const JST_ASK_RE = /\b(JSTs?|joint services transcripts?|veteran star|vet(eran)? sprint)\b|\bveterans?\b[^.?!]*\b75\b|\b75\b[^.?!]*\bveterans?\b/i;

function jstRollupAsk(q: string): boolean {
  return JST_ASK_RE.test(String(q || ""));
}
// The indexer splits a long section at paragraphs under one heading; the chunks of one
// document, by chunk_index, are the section. A failed read returns null.
function joinJstRollup(rows: any[]): any {
  const all = (rows || []).filter((r: any) => r && r.heading === FUNDING_JST_HEADING);
  if (!all.length) return null;
  const doc = all[0].document_id;
  const mine = all.filter((r: any) => r.document_id === doc)
    .sort((a: any, b: any) => Number((a.metadata || {}).chunk_index || 0) - Number((b.metadata || {}).chunk_index || 0));
  return { ...mine[0], content: mine.map((r: any) => r.content).join("\n\n"), similarity: 1 };
}
async function fetchJstRollupSection(sb: any): Promise<any> {
  try {
    const { data, error } = await sb.from("cpl_document_sections")
      .select("id, document_id, heading, content, metadata").eq("heading", FUNDING_JST_HEADING);
    if (error || !data) return null;
    return joinJstRollup(data);
  } catch (_e) {
    return null;
  }
}
// The section leads the knowledge sources, once.
function withFundingSection(sections: any[], section: any): any[] {
  const rest = (sections || []).filter((s: any) => !section || s.id !== section.id);
  return section ? [section, ...rest] : rest;
}
// ── COLLEGE FUNDING SECTION BLOCK END ─────────────────────────────────────────────

// The FAQ changes when a curator saves an edit or the house text moves, so the instance
// keeps it FAQ_TTL_MS. The file is read from GitHub Pages; the config's x_faq, when the
// published scenario holds one, takes its place ("__blank__" is a FAQ saved empty). A
// failed read keeps the last good copy, or none; Sierra then answers as before.
const FAQ_JSON = "https://cpl-initiative.github.io/cpl-project-tracker/funding-model/faq.json";
const FAQ_TTL_MS = 10 * 60 * 1000;
let faqCache: { at: number; groups: any[] } | null = null;

async function fetchFundingFaq(sb: any): Promise<any[]> {
  if (faqCache && Date.now() - faqCache.at < FAQ_TTL_MS) return faqCache.groups;
  try {
    let plain = "";
    try {
      const { data } = await sb.from("cpl_funding_config").select("config").eq("id", "default").maybeSingle();
      const projects = (data && data.config && data.config.projects) || {};
      const proj = projects["cpl-implementation"] || Object.values(projects).find((p: any) => p && p.published) || null;
      const scen = proj && proj.published && proj.scenarios ? proj.scenarios[proj.published] : null;
      const saved = scen && scen.text ? scen.text.x_faq : undefined;
      if (typeof saved === "string" && saved.trim()) plain = saved === "__blank__" ? "\u0000" : saved;
    } catch { /* the house text below */ }
    if (plain === "\u0000") { faqCache = { at: Date.now(), groups: [] }; return []; }
    if (!plain) {
      const res = await fetch(FAQ_JSON, { signal: AbortSignal.timeout(4000) });
      const j = res.ok ? await res.json() : null;
      plain = j && typeof j.plain === "string" ? j.plain : "";
    }
    const groups = faqParse(plain);
    if (!groups.length) return faqCache ? faqCache.groups : [];
    faqCache = { at: Date.now(), groups };
    return groups;
  } catch {
    return faqCache ? faqCache.groups : [];
  }
}

// ── Team guidance layer (v25 — Phase 2 of the Sierra Training scope) ────────
// The CPL/MAP team authors short response directives in `sierra_guidance`
// (via the Sierra Training tab; reviewer/team-phrase-gated writes) and this
// function appends the ACTIVE ones to every system prompt — the same-minute
// tuning knob that doesn't need a redeploy. Bounded on purpose: newest 10
// active rows, each ≤500 chars, ~2,500 chars total, so a runaway guidance
// list can't crowd out the retrieval context. Fails soft (no guidance on any
// error). Schema of record: chatbox/supabase_sierra_guidance.sql.
// Raised 2026-08-12 (Sam): per-rule 500 → 1500, total 2500 → 9000. The tab's
// textarea carried maxlength="500" and this function sliced to the same 500, so
// a longer rule was cut in BOTH places with no warning — three rules written on
// 2026-08-12 were silently truncated, one mid-table. These MUST stay equal to
// GUIDANCE_RULE_MAX / GUIDANCE_TOTAL_MAX in sierra_training.js; raising one
// side alone just moves the silent truncation to the other side.
// RAISED 10 → 20 (2026-08-21). Ten was the un-raised half of the 2026-08-12
// pair: per-rule went 500 → 1500 and the total 2500 → 9000, and this stayed.
// At the OLD sizes 10 × 500 matched the old 2500 budget exactly, so the row cap
// cost nothing; at today's average rule length (~525 chars) 9000 carries ~17.
// ⭐ 20 is deliberately ABOVE what the char budget can carry, so the VISIBLE
// cap (the tab's character meter) binds before this INVISIBLE one does —
// exceeding this cap silently evicts the OLDEST active rule, which is the
// standing naming/tone/safety rule, not the reactive one.
// MUST stay == GUIDANCE_SENT_CAP in sierra_training.js.
const GUIDANCE_MAX_RULES = 20;
const GUIDANCE_MAX_CHARS = 9000;
const GUIDANCE_MAX_CHARS_PER_RULE = 1500;
// Display rules get their OWN row budget. They are structured output shapes
// (table columns, labels, row order), not prose policy: standing, longer, and
// changed rarely. Sharing the directive budget meant one display rule evicted
// the oldest prose rule — see the kind column in
// chatbox/supabase_sierra_guidance.sql for why they are one table.
const GUIDANCE_MAX_DISPLAY = 6;

/* Read ONE kind, bounded on its own.
 *
 * ⚠ EACH KIND IS FETCHED WITH ITS OWN `.limit()` ON PURPOSE. The obvious
 * implementation — one query for both kinds under a combined limit, split in
 * code — is the bug described in
 * docs/kb-notes/methodology-bound-both-sides-of-a-union.md: a single limit over
 * a mixed set lets whichever kind happens to be newest consume the whole window,
 * so six display rules added this afternoon would silently starve every prose
 * directive. Two bounded reads issued together cost one round trip of latency
 * and make that structurally impossible.
 *
 * Returns null (not []) when the read FAILS, so the caller can tell "this kind
 * has no rows" from "the read did not work" — an empty array from a failed read
 * is the false-zero this repo keeps paying for.
 */
async function fetchGuidanceKind(
  sb: any, kind: string, limit: number, surface: string | null = null,
): Promise<any[] | null> {
  /* ⚠ THE SURFACE FILTER RETRIES WITHOUT ITSELF. `surface` was added to
   * sierra_guidance on 2026-08-22; a function deployed before that migration —
   * or running after a rollback of it — errors on the unknown column, and this
   * function fails SOFT, which for the DISPLAY kind means every display rule
   * silently stops reaching Sierra with nothing logged anywhere. The existing
   * `kind` fallback in fetchTeamGuidance only covers directives.
   *
   * So the filter degrades on its own rather than relying on a caller: try
   * scoped, and on ANY error try again unscoped, which is exactly the
   * pre-migration behavior. That makes the order of (migrate, deploy)
   * irrelevant — the only way a two-system change is safe to ship. */
  const base = () => sb
    .from("sierra_guidance")
    .select("id, rule")
    .eq("active", true)
    .eq("kind", kind)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (surface) {
    // NULL means "every surface", so a scoped read is `null OR this one`.
    // Never `.eq("surface", surface)` — that would drop all 13 unscoped rules,
    // i.e. every rule the team has ever written.
    const scoped = await base().or(`surface.is.null,surface.eq.${surface}`);
    if (!scoped.error) return scoped.data || [];
  }

  const { data, error } = await base();
  if (error) return null;
  return data || [];
}

// Join rows into a bulleted block under a shared character budget.
function guidanceBlock(rows: any[], budget: number): string {
  let out = "";
  for (const r of rows) {
    const rule = String(r.rule || "").trim().slice(0, GUIDANCE_MAX_CHARS_PER_RULE);
    if (!rule) continue;
    if (out.length + rule.length > budget) break;
    out += `\n- ${rule}`;
  }
  return out;
}

/* ── Instructions matched to the question (Sam, Open Asks Sheet 153 card 3, "deploy", 2026-11-01) ──
 * Sam: "worrying that we are removing part of her brain to stuff in different parts." Until now every
 * active instruction went newest first until 9,000 characters, the question playing no part, so each new
 * instruction retired the oldest for every question. Most instructions already name their trigger ("When
 * someone asks something like ..."). The order is now:
 *   1. standing rules (a rule that does not open with When or If): they govern every answer;
 *   2. conditional rules whose trigger shares a distinctive word with the question, most shared first;
 *   3. the rest, newest first, filling whatever room is left (today's behavior is the floor).
 * The budget is unchanged. What went, what matched and what was dropped are logged per turn in
 * chat_interactions.timings.guidance (ids cut to 8 characters). Fable advised it (docs/sierra_rules_lessons.md,
 * "Matched instructions"); Jev as a second scorer waits on what that log shows. */
const GUIDANCE_GENERIC = new Set([
  "someone", "asks", "something", "question", "questions", "answer", "answers", "response", "first",
  "table", "start", "open", "direct", "simplest", "lead", "link", "links", "need", "complete", "particular",
  "require", "requires", "through", "receive", "received", "years", "today", "stand", "stands", "referring",
  "note", "name", "names", "show", "list", "each", "every", "then", "after", "before", "instead", "per",
  "such", "example", "say", "says", "sierra", "visitor", "reader", "user", "learner", "student",
  "page", "pages", "data", "new", "old",
]);
function guidanceWords(text: string): Set<string> {
  const out = new Set<string>();
  for (const w of extractTopicKeywords(text)) {
    if (GUIDANCE_GENERIC.has(w)) continue;
    out.add(guidanceStem(w));
  }
  return out;
}
// A light stem, so "transcribe" meets "transcribing" and "colleges" meets "college".
function guidanceStem(w: string): string {
  if (w.length > 6 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 5 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  if (w.length > 5 && w.endsWith("e")) return w.slice(0, -1);
  return w;
}
// A match needs TWO shared distinctive words. One alone moved an example-specific rule to the top: the preview A/B
// of 2026-11-01 (runs 41318633888, 41320717380) regressed smoke 7v twice when the follow-up "You have the noncredit
// courses in COCI ... check again" matched the Cabrillo Basic Kitchen Skills (Noncredit program) rule on "noncredit".
const GUIDANCE_MIN_SHARED = 2;
function isStandingRule(rule: string): boolean {
  return !/^\s*(when|if)\b/i.test(rule);
}
// The trigger is the rule's opening: the example question sits in its first ~240 characters.
function guidanceTrigger(rule: string): string {
  return rule.slice(0, 240);
}
function orderGuidanceForQuestion(rows: any[], question: string): any {
  const q = guidanceWords(question || "");
  const standing: any[] = [], hits: any[] = [], rest: any[] = [];
  rows.forEach((r, i) => {
    const rule = String((r && r.rule) || "");
    if (isStandingRule(rule)) { standing.push(r); return; }
    let n = 0;
    if (q.size) for (const w of guidanceWords(guidanceTrigger(rule))) if (q.has(w)) n++;
    if (n >= GUIDANCE_MIN_SHARED) hits.push({ r, n, i }); else rest.push(r);
  });
  hits.sort((a, b) => b.n - a.n || a.i - b.i);
  return { rows: [...standing, ...hits.map((h) => h.r), ...rest], matched: hits.map((h) => String(h.r.id || "")) };
}
// Which rows a block of `budget` characters carries, by the same rule guidanceBlock applies.
function guidanceSentIds(rows: any[], budget: number): any {
  let len = 0, stopped = false;
  const sent: string[] = [], dropped: string[] = [];
  for (const r of rows) {
    const rule = String(r.rule || "").trim().slice(0, GUIDANCE_MAX_CHARS_PER_RULE);
    if (!rule) continue;
    if (stopped || len + rule.length > budget) { stopped = true; dropped.push(String(r.id || "")); continue; }
    len += rule.length + 3;
    sent.push(String(r.id || ""));
  }
  return { sent, dropped };
}
const shortId = (x: string) => String(x || "").slice(0, 8);

async function fetchTeamGuidance(
  sb: any, surface: string | null = null, question: string = "", log: any = null,
): Promise<string> {
  try {
    const [directives, display] = await Promise.all([
      fetchGuidanceKind(sb, "directive", GUIDANCE_MAX_RULES, surface),
      fetchGuidanceKind(sb, "display", GUIDANCE_MAX_DISPLAY, surface),
    ]);

    /* ⚠ FALLBACK FOR THE DEPLOY WINDOW — and it is not theoretical.
     * fetchTeamGuidance fails SOFT (returns "" on any error), which is right for
     * a tuning layer but means a schema mismatch takes ALL team guidance offline
     * with no error anywhere: the naming rule, the tone rules, every thumbs-down
     * fix. If this function is deployed before the `kind` migration lands — or
     * the migration is rolled back under a deployed function — both reads above
     * error on the unknown column and every guidance row silently stops
     * reaching Sierra.
     * So when the DIRECTIVE read fails, retry without the kind filter and treat
     * everything as a directive: exactly the pre-kind behaviour. This makes the
     * order of (migration, deploy) not matter, which is the only way a two-system
     * change is safe to ship. */
    let directiveRows = directives;
    if (directiveRows === null) {
      const { data, error } = await sb
        .from("sierra_guidance")
        .select("id, rule")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(GUIDANCE_MAX_RULES);
      if (error || !data) return "";
      directiveRows = data;
    }

    const ordered = orderGuidanceForQuestion(directiveRows, question);
    directiveRows = ordered.rows;
    const directiveText = guidanceBlock(directiveRows, GUIDANCE_MAX_CHARS);
    if (log) {
      const ids = guidanceSentIds(directiveRows, GUIDANCE_MAX_CHARS);
      log.matched = ordered.matched.map(shortId);
      log.sent = ids.sent.map(shortId);
      log.dropped = ids.dropped.map(shortId);
    }
    // Display rules are billed against the REMAINING budget, so the two blocks
    // together can never exceed GUIDANCE_MAX_CHARS. Directives are resolved
    // first because a display rule shapes a table the answer may not even build.
    const displayText = display && display.length
      ? guidanceBlock(display, Math.max(0, GUIDANCE_MAX_CHARS - directiveText.length))
      : "";

    let out = "";
    if (directiveText) {
      out += `\n\nTEAM GUIDANCE (directives added by the CPL/MAP team — follow them; if one conflicts with the general instructions above, the team guidance wins. Each directive governs the question shape it names: when the context carries a "PROSPECTIVE CREDIT" section, the visitor holds a credential and is asking what it MIGHT count toward at a college that has not granted it, so a directive about where a credential ALREADY earns credit answers a different question — lead with the course-level answer, and keep the already-articulated colleges to the precedent line that section describes):${directiveText}`;
    }
    if (displayText) {
      out += `\n\nTEAM DISPLAY RULES (how the CPL/MAP team wants structured output shaped — tables, columns, labels, ordering. Apply them whenever you build the output they describe; they do not override a factual instruction above):${displayText}`;
    }
    return out;
  } catch {
    return "";
  }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const headers = corsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("cf-connecting-ip") || "unknown";
  if (!checkRateLimit(ip)) {
    return new Response(JSON.stringify({ error: "Rate limit exceeded. Try again in a minute." }), {
      status: 429,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  }

  // Which team instructions this turn sent, matched and dropped (Open Asks Sheet 153 card 3).
  const guidanceLog: any = {};
  const timings = newTimings(Date.now());
  try {
    const { query, session_id, history, audience, ctx, scope, surface, retrieval_query } = await req.json();
    if (!query || typeof query !== "string" || query.trim().length === 0) {
      return new Response(JSON.stringify({ error: "Query is required" }), {
        status: 400,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    /* Optional caller surface (v56) — read HERE, above the cap, because as of
     * v58 the cap depends on it. Absent or unknown on every pre-existing
     * caller -> null -> every guidance rule and the conversational cap,
     * exactly as before. */
    const hostSurface = normalizeSurface(surface);
    const drafting = isDraftingSurface(hostSurface);

    const trimmedQuery = query.trim().slice(0, queryCapFor(hostSurface));

    // Optional audience (primary population) — validated against the known
    // keys; anything else (or absent, e.g. the production widget) → null.
    const audienceKey: string | null =
      typeof audience === "string" && AUDIENCE_RULES[audience] ? audience : null;

    // Optional context variant (v27 — the external/vendor contacts gate).
    // FAIL-OPEN by design: ONLY the exact string "external" changes anything.
    // Absent or unknown values — i.e. every existing caller: the COBI tab, the
    // standalone sierra/ page, the Fact Sheet drawer, the production
    // map.rccd.edu widget — keep today's behavior, contacts included. An
    // external embed (the vendor platform; sierra/?ctx=external for iframes)
    // sends ctx:"external" to suppress college staff contact names/emails from
    // the college context (contacts are reviewer-gated elsewhere on the
    // platform — the embed shouldn't broadcast them). Smoke mode 14 guards
    // BOTH directions.
    const externalCtx = ctx === "external";

    // Optional host scope (v53) — the institution the CALLER'S page is about.
    // Absent or malformed on every existing caller (the standalone sierra/ page,
    // the Fact Sheet drawer, the production map.rccd.edu widget, the vendor
    // embed): normalizeHostScope returns null and nothing below changes.
    const hostScope = normalizeHostScope(scope);

    // Optional conversation history (multi-turn). Backward-compatible: callers
    // that omit it (e.g. the production widget) stay single-turn. Sanitize to
    // {role:"user"|"assistant", content:string}; keep the last 6 turns.
    const convoRaw = (Array.isArray(history) ? history : [])
      .filter((m: any) => m && (m.role === "user" || m.role === "assistant")
        && typeof m.content === "string" && m.content.trim().length > 0)
      .slice(-6)
      .map((m: any) => ({ role: m.role, content: String(m.content).slice(0, 2000) }));
    // Anthropic requires the messages array to start with a user turn and
    // alternate — drop any leading assistant turn from the trimmed window.
    const firstUser = convoRaw.findIndex((m: any) => m.role === "user");
    const convo = firstUser < 0 ? [] : convoRaw.slice(firstUser);
    // multiTurn = the CLIENT opted into a back-and-forth by sending a `history`
    // field (even an empty []). This gates the "ask a focusing follow-up before
    // dumping a big list" behavior — which is most useful on the FIRST broad
    // question, when convo is still empty. The production widget omits `history`
    // entirely → single-turn → never asks (unchanged behavior).
    const multiTurn = Array.isArray(history);

    // Retrieval text: a follow-up that only NARROWS by place/region or says
    // "show all" ("Southern California", "How about West LA? I live near there.")
    // carries no NEW topic of its own — and the real subject ("real estate
    // license") may be SEVERAL turns back, not just the last one. So when the
    // current turn has no topic keywords of its own (after dropping place/region
    // and continuation noise), fold the WHOLE recent conversation's user turns
    // into the retrieval text so topic/college search still finds that subject.
    // A genuine topic switch (>=2 of its own topic words, e.g. "what about
    // nursing?") searches the new topic instead, unaffected.
    const priorUserText = convo
      .filter((m: any) => m.role === "user")
      .map((m: any) => m.content)
      .join("  ");
    const ownTopic = extractTopicKeywords(trimmedQuery).filter((w) => !REFINE_NOISE.has(w));
    const isRefinement = priorUserText.length > 0 && ownTopic.length < 2;
    // Current query FIRST so it's never lost to the 1000-char cap.
    /* ⭐ WHAT WE SEARCH ON IS NOT ALWAYS WHAT WE SEND THE MODEL (v58). Optional
     * and absent on every conversational caller, where the question IS the
     * subject and this line is unchanged. A drafting caller's `query` is mostly
     * ENVELOPE — "reply with ONLY a single JSON object", the key list, the
     * kind vocabulary — and embedding that blob searched the knowledge base for
     * the instructions rather than for the topic: 99 keywords, of which one
     * belonged to the curator's actual note. The similarity score came back
     * 0.86, because the envelope is itself full of CPL words, so the retrieval
     * looked healthy while pointing nowhere near the subject. Let a caller that
     * knows the difference say so. */
    const retrievalText = typeof retrieval_query === "string"
      ? retrieval_query.trim().slice(0, 1000) : "";
    const searchText = (retrievalText
      || (isRefinement ? `${trimmedQuery}  ${priorUserText}` : trimmedQuery)).slice(0, 1000);

    const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      global: { fetch: (input: any, init?: any) => timedFetch(input, init, timings, routeLimitedFetch, Date.now) },
    });

    // 1. Generate query embedding (over the retrieval text) — and read the
    //    geography table beside it, because the PLACE parse below needs the
    //    county and region names BEFORE college detection runs (2026-09-18).
    //    Concurrent with the embedding, so the read costs no wall time.
    // @ts-ignore
    const session = new Supabase.ai.Session("gte-small");
    const [queryEmbedding, geoMap] = await Promise.all([
      session.run(searchText, { mean_pool: true, normalize: true }),
      fetchCollegeGeoMap(sb),                 // region/county for every college (v30) — now before detection
    ]);
    markTiming(timings, "embedded", Date.now());

    /* ⚠ A PLACE IS AN ANCHOR, NOT A COLLEGE (2026-09-18, S273; the measured
     * failure is on resolveAskedPlace). The place anchors askedGeo and the
     * anchor_county/anchor_region the catalog RPCs order by, and is STRIPPED
     * from the text the college matcher and the keyword routes see — "orange"
     * and "county" are never topic words. A place named in an EARLIER turn
     * still counts: Sam's second question, "What CNA courses match LVN courses
     * so I can ask for credit…", carried no place and v67 forgot Orange County
     * entirely. A college named in the question still wins over the place. */
    const placeNow = resolveAskedPlace(searchText, geoMap);
    const placePrior = placeNow ? null : resolveAskedPlace(priorUserText, geoMap);
    const askedPlace = placeNow || placePrior;
    const placeAnchor = askedPlace
      ? { county: askedPlace.county, region: askedPlace.region, label: askedPlace.label, point: placePoint(askedPlace, geoMap) }
      : null;
    const routeText = placeNow ? placeNow.stripped : searchText;

    // The statewide catalog (S398): a question asking for the statewide exhibits as a
    // set reads the Fact Sheet's catalog beside the other routes, so it costs no wall
    // time; every other question skips the read. A drafting caller that asks gets it as
    // evidence like any other block, and DRAFTING_BLOCK still governs the output.
    const catalogAsk = statewideCatalogAsk(routeText);

    // 2. Vector search + college detection + live metrics + topic search +
    //    course-catalog offerings + team guidance (parallel)
    // The funding FAQ (S518) is read beside the batch below, so it costs no wall time.
    const faqRead = fetchFundingFaq(sb);
    const [searchResult, collegeProfile, liveMetrics, topicResults, offeringsResults, programsResults, libraryRows, teamGuidance, creditData, statewideCatalog, viewer] = await Promise.all([
      sb.rpc("match_document_sections", {
        query_embedding: Array.from(queryEmbedding),
        match_threshold: MATCH_THRESHOLD,
        match_count: MATCH_COUNT,
      }),
      detectAndFetchCollegeProfile(routeText, sb),
      fetchLiveMetrics(),
      searchExhibitsByTopic(routeText, sb), // earned-exhibit set (no college filter)
      searchCollegeOfferings(routeText, sb, placeAnchor), // course catalog: who TEACHES this (place-anchored v68)
      searchCollegePrograms(routeText, sb, placeAnchor),  // program catalog: who AWARDS this (v67; place-anchored v68)
      drafting ? Promise.resolve([]) : fetchLibrary(sb), // the public CPL Library's listed pieces (S469)
      fetchTeamGuidance(sb, hostSurface, routeText, guidanceLog),     // sierra_guidance active rows (v25; surface-scoped v56)
      fetchCreditData(sb),                    // published credit-disposition aggregates (v36)
      catalogAsk ? fetchStatewideCatalog() : Promise.resolve(null), // the Fact Sheet's statewide catalog (S398)
      deriveViewer(req.headers),              // who is asking, from the credential — never the body (v66)
    ]);
    const faqGroups = await faqRead;
    markTiming(timings, "retrieved", Date.now());

    // Not one read answered: say so now, before the daily count and the paid call. She would have had nothing to answer from.
    if (databaseSilent(timings)) {
      console.error(`cpl-chat: the database did not answer (${timings.reads.length} reads tried); the model was not asked`);
      return new Response(JSON.stringify({ error: "database_unavailable" }), {
        status: 503,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    // A FAILED KNOWLEDGE SEARCH ANSWERS WITH WHAT LOADED (S519, 2026-10-29). Sam asked
    // about a firefighter certificate at Bakersfield while the daily MAP Custom Report load
    // was promoting student credit to live, every read of that turn hit its 5 s route time
    // limit at once, and this read's timeout returned a 500 ("Sorry, something went
    // wrong"). It now answers from the routes that did load, and SEARCH_FAILED_NOTE keeps
    // a missing read from reading as an absence.
    const searchFailed = !!searchResult.error;
    const sections = searchFailed ? [] : searchResult.data;
    if (searchFailed) console.error("Search error (answering with what loaded):", searchResult.error);

    // 3. Determine search mode and build context
    let searchMode: "college" | "topic" | "college_topic" | "general" = "general";
    let collegeContext = "";
    let topicContext = "";

    // If college detection was AMBIGUOUS (a token like "west" ilike-matched
    // several colleges → an array) but the topic search DID find exhibits, narrow
    // to the matched college that actually has topic hits. Otherwise we'd fall
    // into college-only mode and silently DISCARD the topic results — the West-LA
    // real-estate bug (5 "west" colleges → array → topic dropped → "no real
    // estate" even though West LA has the exhibit).
    /* The host's selection is a FALLBACK, not an override: it fills in the
     * subject only when the question named no institution of its own. A question
     * that names one has always won and still does — see hostScopeBlock, and the
     * "I took a class at Cabrillo" example in the team guidance it serves.
     *
     * Resolution goes back through detectAndFetchCollegeProfile with the label
     * as the query, so a district resolves by the SAME roster path a typed
     * district question uses. A second matcher here would be a second thing to
     * keep in step with map_colleges, and this repo has been bitten by exactly
     * that shape before. Costs one extra round trip, and only on the questions
     * that found nothing to anchor to. */
    const detectedNothing = !collegeProfile
      || (Array.isArray(collegeProfile) && collegeProfile.length === 0);
    let scopedProfile: any = collegeProfile;
    if (detectedNothing && hostScope && hostScope.kind !== "statewide") {
      scopedProfile = await detectAndFetchCollegeProfile(hostScope.label, sb);
    }

    let resolvedProfile: any = scopedProfile;
    /* ⚠ NARROW AN AMBIGUOUS NAME MATCH, NEVER A DISTRICT ROSTER. This block was
     * written for the West-LA case — a token like "west" ilike-matches five
     * colleges, and one of them is the one with the topic hits. A district's
     * profiles are ALSO an array, and they are not a guess to be narrowed: they
     * are the authoritative membership, stamped `_district` by resolveDistrict
     * and carrying the roster header the answer depends on. Collapsing them to
     * whichever member happened to match a topic word would answer a
     * nine-college question with one college AND silently drop the header —
     * which is the #1277 "Three LACCD colleges appear" defect coming back in
     * through a different door. The stamp is the discriminator. */
    const isDistrictRoster = Array.isArray(scopedProfile)
      && scopedProfile.length > 1 && !!scopedProfile[0]?._district;
    if (!isDistrictRoster && Array.isArray(scopedProfile) && scopedProfile.length > 1
        && topicResults && topicResults.length > 0) {
      const ranked = scopedProfile
        .map((p: any) => ({ p, n: topicResults.filter((r: any) => r.college === p.college).length }))
        .filter((x: any) => x.n > 0)
        .sort((a: any, b: any) => b.n - a.n);
      if (ranked.length > 0) resolvedProfile = ranked[0].p;
    }

    const singleProfile = resolvedProfile && !Array.isArray(resolvedProfile) ? resolvedProfile :
                          (Array.isArray(resolvedProfile) && resolvedProfile.length === 1 ? resolvedProfile[0] : null);

    // The home college's own region/county — the anchor BOTH lists rank against.
    // Null whenever the question names no college, which leaves every list in its
    // previous volume-first order.
    const askedGeo = singleProfile ? geoMap.get(singleProfile.college) || null : placeAnchor;

    if (singleProfile && topicResults && topicResults.length > 0) {
      // COMBINED MODE: both college and topic detected
      searchMode = "college_topic";
      collegeContext = buildCollegeContext(
        await withLiveContacts(singleProfile, sb, !externalCtx), !externalCtx);

      // Filter topic results: show college-specific matches first, then others
      const collegeName = singleProfile.college;
      const allAtCollege = topicResults.filter((r: any) => r.college === collegeName);
      // "Credit for my EMT for a paramedic program": the paramedic exhibits match the topic and are another person's credit.
      const mine = asksProgramCourses(routeText) ? creditCredentials(routeText) : [];
      const named = mine.length ? allAtCollege.filter((r: any) => mine.some((c: any) => namesCredential(r.exhibit_title, c))) : [];
      const atCollege = named.length ? named : allAtCollege;
      const atOtherColleges = topicResults.filter((r: any) => r.college !== collegeName);

      if (atCollege.length > 0) {
        topicContext = buildTopicContext(atCollege, true);
        // Also mention other colleges if they have results
        if (atOtherColleges.length > 0) {
          const otherCollegeCount = new Set(atOtherColleges.map((r: any) => r.college)).size;
          topicContext += `\n(${atOtherColleges.length} additional matching exhibits found at ${otherCollegeCount} other college(s) — mention these as alternatives if helpful.)\n`;
        }
      } else {
        // College has no matching exhibits for this topic — show all results,
        // ordered nearest-first so the peer we hold up as proof is a plausible
        // neighbour rather than whichever college happens to hold the most rows.
        topicContext = buildTopicContext(topicResults, false, geoMap, askedGeo);
        topicContext = `\n\nNote: ${collegeName} does not currently have CPL exhibits matching this topic in our database.\n` + topicContext;
      }

    } else if (singleProfile || (Array.isArray(resolvedProfile) && resolvedProfile.length > 0)) {
      // COLLEGE-ONLY MODE
      searchMode = "college";
      collegeContext = buildCollegeContext(
        await withLiveContacts(resolvedProfile, sb, !externalCtx), !externalCtx);

    } else if (topicResults && topicResults.length > 0) {
      // TOPIC-ONLY MODE
      searchMode = "topic";
      topicContext = buildTopicContext(topicResults, false);

    }
    // else: GENERAL MODE — just RAG + live metrics

    // A PLACE with no college resolved: the anchor block goes where the college
    // profile would have gone, so the model reads "home" before any list (v68).
    if (askedPlace && !singleProfile && !(Array.isArray(resolvedProfile) && resolvedProfile.length > 0)) {
      collegeContext = buildPlaceContext(askedPlace, geoMap) + collegeContext;
    }

    // Course-catalog offerings context — WHAT colleges teach (the adoption basis).
    // Available in every mode; ranked against the same askedGeo anchor as the
    // exhibit list above, with geoMap filling in any row the RPC left ungeocoded.
    let offeringsContext = "";
    if (offeringsResults && offeringsResults.length > 0) {
      const askedCollege = singleProfile?.college || null;
      const coreKeywords = expandWithSynonyms(extractTopicKeywords(routeText));
      offeringsContext = buildOfferingsContext(offeringsResults, askedCollege, askedGeo, coreKeywords, geoMap);
    }

    // Program-catalog context — what colleges AWARD. Ranked against the same
    // askedGeo anchor, so the two catalog sections agree about what "nearest"
    // means. Empty until the search_college_programs migration is applied.
    let programsContext = "";
    let credentialCheck = "", statewideCredit: any = null;
    if (programsResults && programsResults.length > 0) {
      const home = singleProfile?.college || null;
      programsContext = buildProgramsContext(programsResults, home, askedGeo, geoMap, askedProgram(routeText, home));
    }
    // The courses a program lists, when ONE college is asked and the question
    // asks for courses (S318). After the program block, so the model reads
    // which programs the college awards before their lists.
    if (singleProfile?.college && asksProgramCourses(routeText)) {
      // A credential named beside the program is looked up apart from it: each has its own words (see creditCredentials).
      const credentials = creditCredentials(routeText);
      const programText = credentials.length ? withoutCredentials(routeText, credentials) : routeText;
      const listRows = await fetchCollegeProgramCourses(singleProfile.college, programText, sb);
      if (listRows) {
        const [reqs, check] = await Promise.all([
          fetchCheckedRequirements(singleProfile.college, listRows, sb),
          credentials.length ? fetchCredentialCheck(singleProfile.college, credentials, sb) : null,
        ]);
        const asked = programTerms(extractTopicKeywords(programText), singleProfile.college);
        const named = check ? asked : [];
        // Where the check knows what the credential earns, the marks other credentials leave on the list stay out of it.
        const settled = !!(check && check.found.some((f: any) => f.courses.size > 0));
        const plain = settled && reqs ? new Map([...reqs].map(([k, r]: any) => [k, { ...r, display: null }])) : reqs;
        programsContext += buildProgramCoursesContext(
          singleProfile.college, listRows, expandWithSynonyms(asked), plain as any, named,
          fromCollege(audienceKey, `${trimmedQuery}. ${priorUserText}`, singleProfile.college));
        if (check) credentialCheck = buildCredentialCheck(check, programsShown(listRows, expandWithSynonyms(asked), named).shown, reqs);
      }
    } else if (!singleProfile?.college) {
      const credentials = creditCredentials(routeText);
      if (credentials.length) statewideCredit = await fetchCredentialStatewide(credentials, askedGeo, geoMap, sb);
    }

    // Credit disposition — shaped once detection has resolved, so "at MY college"
    // questions get the named row. With no college detected it still carries the
    // statewide roll-up, which is what a "how is CPL going?" question needs.
    /* ⚠ THE ROSTER IS PASSED SEPARATELY FROM THE DETECTED COLLEGE, because they
     * are different shapes and only one of them was ever wired. `singleProfile`
     * is null whenever the lookup returns an ARRAY — which is exactly what a
     * district question returns — so before this, a district answer carried NO
     * live per-college figures at all and the model fell back to the stale
     * profile line. Passing the resolved names lets the credit context speak for
     * every college actually named in the answer. */
    const rosterNames = Array.isArray(resolvedProfile)
      ? resolvedProfile.map((p: any) => p && p.college).filter(Boolean)
      : null;
    const creditStatus = shapeCreditStatus(creditData, singleProfile?.college || null, rosterNames);
    // Where that college's applied and transcribed credit comes from (2026-09-30):
    // one read, for one college, only once detection has named it. A college
    // under the floor gets none — its figures are withheld whole.
    if (creditStatus && creditStatus.college && !creditStatus.college.suppressed) {
      creditStatus.sources = await fetchCollegeCreditSources(sb, creditStatus.college.id);
    }
    const creditContext = buildCreditContext(creditStatus);

    // Route CRED-STD — the canonical credential record. Looked up on every
    // question because a credential can be named in any of them, and the two
    // RPCs are cheap indexed reads over 1,987 rows. The statewide lens runs
    // first; the catalogue-wide lens only when it comes back empty, so the
    // "no statewide recommendation, but it exists locally" answer is available
    // without a second round-trip on the common path.
    // Routes CRED-VOLUME + COLLEGE-ADOPT read pre-computed rollups, never the
    // 537,908-row student grain — aggregating that live measured >60s against a
    // 1.7-5.0s budget. Adoption only fires once a college is known, since "what
    // could I adopt?" is meaningless without a subject.
    //
    // The credential group and the volume group are independent, so they now run
    // CONCURRENTLY (they used to be sequential). That buys back more than the
    // one round-trip the recommendation lookup below adds. Each group swallows
    // its own failure: one dead route must never take the whole answer down.
    let credentialContext = "";
    let volumeContext = "";
    let alignmentContext = "";
    let prospectiveContext = "";
    let stdRecs: any = null, anyCreds: any = null, vol: any = null, adopt: any = null;
    // The MAP links index (S494): read only when a college is named, the one case the
    // adoption RPC runs; null leaves every could-adopt line without a link.
    let mapIdx: any = null;
    // CPL-AI's course ratings (SkyFern), the Credential Catalog's file; null leaves the
    // CPL-AI section out.
    let cplAiDoc: any = null;
    let collegeCreds: any = null;

    await Promise.all([
      // BOTH CREDENTIAL ROUTES, ALWAYS, CONCURRENTLY (2026-09-18, S274). The
      // local route used to run only when the statewide one came back empty, so
      // ONE statewide hit — a false friend included (isFalseFriend) — hid every
      // local credential. A prospective question ("what could my CNA count
      // toward in an LVN program?") is answered by LOCAL precedents, Chaffey's
      // NURVN 414 articulation of Acute Care Nursing Assistant among them, and
      // those were exactly what the gate withheld. buildCredentialContext already
      // labels the two lists; Sam's statewide-only rule governs the REC LINES
      // within one credential, never which credentials are named.
      (async () => {
        try {
          const routes = await Promise.all([
            fetchStatewideRecommendations(routeText, sb),
            fetchAnyCredentials(routeText, sb),
          ]);
          stdRecs = routes[0];
          anyCreds = routes[1];
        } catch (e) {
          console.error("credential lookup failed:", e);
        }
      })(),
      // Route COLLEGE-CRED, in its own lane. Runs UNCONDITIONALLY when a college
      // is known — deliberately NOT gated on the topic route coming back empty,
      // because the raw corpus returning rows does not mean it returned the
      // RIGHT rows, and the curated names are the more trustworthy of the two.
      (async () => {
        try {
          collegeCreds = await fetchCollegeCredentials(
            routeText, singleProfile?.college || null, sb);
        } catch (e) {
          console.error("college credential lookup failed:", e);
        }
      })(),
      (async () => {
        try {
          const both = await Promise.all([
            fetchCredentialVolume(routeText, sb),
            fetchAdoptionOpportunities(singleProfile?.college || null, sb),
            singleProfile?.college ? fetchMapLinks() : Promise.resolve(null),
            fetchCplAi(), // CPL-AI's course ratings (SkyFern); cached in the instance
          ]);
          vol = both[0];
          adopt = both[1];
          mapIdx = both[2];
          cplAiDoc = both[3];
        } catch (e) {
          console.error("credential volume lookup failed:", e);
        }
      })(),
    ]);

    // ONE batched lookup of the full credit-recommendation set for every
    // credential the routes above matched — the fix for Sierra naming one of
    // POST's ten courses. Batched after the fact rather than joined into each
    // RPC so there is a single round-trip however many routes fired.
    // Declared OUTSIDE the try so the college-credential section below can render
    // its course lines from the same single lookup. Stays null if the enrichment
    // throws, which degrades that section to names-only rather than losing it.
    let recsMap: Map<string, any> | null = null;
    try {
      const titles = [
        ...(stdRecs || []), ...(anyCreds || []), ...(vol || []), ...(adopt || []),
        // COLLEGE-CRED joins the SAME batch (v45). Its titles come from the same
        // curated table, so they resolve identically — and batching keeps the
        // one-round-trip guarantee this block was built around.
        ...(collegeCreds || []),
      ].map((r: any) => r?.unified_title).filter(Boolean);
      // Adopter NAMES ride the same batch (v47). Two round-trips, not one per
      // credential, and both keyed on titles already matched — see
      // fetchCredentialAdopters for why this is a lookup, not a second matcher.
      const [recs, adopters] = await Promise.all([
        fetchCredentialRecs(titles, sb),
        fetchCredentialAdopters(titles, sb),
      ]);
      recsMap = recs;
      credentialContext = buildCredentialContext(stdRecs, anyCreds, recs, adopters);
      volumeContext = buildVolumeContext(vol, adopt, singleProfile?.college || null, recs, mapIdx);

      // Route ALIGN. Runs on the STRONGEST-matched credential only: the answer
      // is a per-recommendation worklist, and running it for every loosely
      // matched credential would bury the one the person asked about.
      const college = singleProfile?.college || null;
      // The title the question names wins over the routes' first match (the Security+ question
      // above); with none named, the first match, as before.
      const topTitle = askedTitlePick(
        [...(stdRecs || []), ...(anyCreds || []), ...(vol || []), ...(collegeCreds || []), ...(adopt || [])]
          .map((r: any) => r?.unified_title), routeText)
        || (stdRecs && stdRecs[0]?.unified_title)
        || (anyCreds && anyCreds[0]?.unified_title) || null;
      if (college && topTitle) {
        const align = await fetchAlignment(topTitle, college, sb);
        alignmentContext = buildAlignmentContext(align, topTitle, college);
      }

      // Route PROSPECTIVE (v69, 2026-09-18, S274) — "which courses could what I
      // hold count toward, at a college that has not granted it?" Fires when a
      // credential matched, a place or a college anchors the question, and the
      // course catalog matched a core program; one PostgREST read, fail-safe.
      // v71: the visitor's own words say which of the matched credentials they
      // HOLD (the record matches the target's credential too — see
      // heldCredentialPhrases). The held titles are the ones the block names,
      // and the held terms (the phrase, its words, its phrase synonyms) are
      // what marks the program that trains it BACKGROUND.
      const matchedTitles = [...(stdRecs || []), ...(anyCreds || [])]
        .map((r: any) => r?.unified_title).filter(Boolean);
      const heldPhrases = heldCredentialPhrases(routeText);
      const heldTerms = [...new Set([
        ...heldPhrases, ...heldPhrases.flatMap((p) => p.split(/\s+/)),
        ...phraseSynonymProbes(heldPhrases.flatMap((p) => p.split(/\s+/))),
      ])].filter((t) => t.length >= 2);
      const heldTitles = pickHeldTitles(matchedTitles, heldPhrases).slice(0, 4);
      if ((askedGeo || college) && matchedTitles.length > 0 && offeringsResults && offeringsResults.length > 0) {
        const coreKw = expandWithSynonyms(extractTopicKeywords(routeText));
        const pairs = pickProspectivePairs(offeringsResults, coreKw, college, askedGeo, geoMap);
        if (pairs.length > 0) {
          // v72: beside the course lists, the QUICK LIST (typical courses
          // statewide for every program the block names) and the FLYER (the
          // programs the held credential commonly counts toward, from
          // RELATED_PROGRAMS, checked against the catalog data) — three reads,
          // concurrent, each fail-safe on its own.
          const heldTops = heldProgramTops(pairs, heldPhrases, heldTerms, heldTitles);
          const sectionTops: Array<string> = [...new Set(pairs.map((p: any) => String(p.top_code)))];
          const related = relatedProgramTops(heldTops).filter((t: any) => !sectionTops.includes(t.top));
          const typicalTops = [...new Set([...sectionTops, ...related.map((t: any) => String(t.top))])];
          // v91 (S372): a fourth read, the precedent's own course line, so the
          // line names the program it sits in (buildPrecedentLines).
          const [courseRows, typicalRows, teacherRows, precedentCourses] = await Promise.all([
            fetchProgramCourses(pairs, sb),
            fetchTypicalCourses(typicalTops, sb),
            fetchProgramTeachers(related.map((t: any) => String(t.top)), sb),
            heldPhrases.length > 0 ? fetchPrecedentCourses(heldTitles, recs, adopters, sb).catch(() => null) : Promise.resolve(null),
          ]);
          prospectiveContext = buildProspectiveContext(pairs, courseRows, heldTitles, college, askedGeo, heldPhrases, heldTerms,
            { typical: foldTypicalRows(typicalRows), teachers: teacherRows, recs, adopters, geoMap, precedentCourses,
              settled: buildCredentialStatewide(statewideCredit, askedGeo, geoMap) });
        }
      }
    } catch (e) {
      // The lines are an enrichment. Losing them must cost the DETAIL, never the
      // credential sections themselves — so rebuild without them rather than
      // leaving Sierra with no credential context at all.
      console.error("credential recs lookup failed:", e);
      credentialContext = buildCredentialContext(stdRecs, anyCreds);
      volumeContext = buildVolumeContext(vol, adopt, singleProfile?.college || null, undefined, mapIdx);
    }

    // Appended OUTSIDE the try/catch above, deliberately: both branches rebuild
    // credentialContext from scratch, so appending inside either one would drop
    // this section on the path that fails. Telling a student a college has no
    // ironworker CPL when it has thirteen is a worse failure than losing
    // recommendation detail, so it must survive the enrichment breaking.
    if (collegeCreds && singleProfile && singleProfile.college) {
      credentialContext += buildCollegeCredentialContext(
        collegeCreds, singleProfile.college, recsMap);
    }

    // What the named college has approved of a matched credential and what it has not, with the
    // MAP link for each line not yet approved (Sam, 2026-10-30), for a reader at the college
    // only. Its own try: a failed read costs this section and nothing else.
    const collegeReader = !!singleProfile?.college
      && fromCollege(audienceKey, `${trimmedQuery}. ${priorUserText}`, singleProfile.college);
    if (collegeReader && recsMap && mapIdx) {
      try {
        const matched = [...(stdRecs || []), ...(anyCreds || []), ...(vol || []), ...(collegeCreds || [])]
          .map((r: any) => r?.unified_title).filter(Boolean);
        const asked = askedTitlePick(matched, routeText);
        const shaped = await fetchPartlyApproved(
          singleProfile.college, asked ? [asked, ...matched] : matched, recsMap, mapIdx, sb);
        credentialContext += buildPartlyApprovedContext(shaped, singleProfile.college, collegeReader);
      } catch (e) {
        console.error("partly approved lookup failed:", e);
      }
    }

    // CPL-AI's course ratings for the strongest-matched credential (SkyFern, 2026-11-07),
    // outside the try for the same reason: the section does not depend on the recs lookup.
    // It carries its own rule; see the CPL-AI BLOCK.
    // Every route's matches, not the first two alone: on Sacramento City's Security+ question the
    // statewide route's top five filled with four LA City welding titles (matched on "city") and
    // Security+ reached the routes only through the volume lookup (preview A/B, 2026-11-07).
    const cplAiTitle = cplAiPick(cplAiDoc,
      [...(stdRecs || []), ...(anyCreds || []), ...(vol || []), ...(collegeCreds || []), ...(adopt || [])]
        .map((r: any) => r?.unified_title), routeText);
    const cplAiContext = buildCplAiContext(cplAiDoc, cplAiTitle, singleProfile?.college || null);
    credentialContext += cplAiContext;

    // The statewide catalog block (S398), decided once detection has run: the
    // detected college's and place's own words are not a subject, and a question
    // that names one exhibit goes back to the credential routes above.
    let statewideCatalogContext = "";
    let catalogScope: any = null;
    if (catalogAsk) {
      const ownWords = `${singleProfile?.college || ""} ${askedPlace?.label || ""}`
        .toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      catalogScope = statewideCatalogScope(catalogAsk, routeText, extractTopicKeywords(routeText),
        statewideCatalog, ownWords, !!singleProfile);
      statewideCatalogContext = buildStatewideCatalogContext(statewideCatalog, catalogScope);
    }

    // The public CPL Library (S469): the pieces this question names, a hosted piece's
    // page text beside its link, every piece when the visitor asks about the library.
    // A college's piece is matched through the colleges the detection above resolved. A
    // drafting caller read no library above, so it gets no block here.
    const libraryColleges = (Array.isArray(resolvedProfile) ? resolvedProfile : resolvedProfile ? [resolvedProfile] : [])
      .map((p: any) => String((p && p.college) || "")).filter(Boolean);
    let libraryMatched = matchLibrary(searchText, libraryRows || [], libraryColleges);
    let libraryTexts = libraryMatched.length > 0 ? await fetchLibraryTexts(libraryMatched) : null;
    if (libraryMatched.length === 0 && libraryPhrases(trimmedQuery).length > 0 && !libraryAsk(trimmedQuery)) {
      // Nothing in a title or topic fit: a hosted piece whose text names the question does (S787).
      // At most LIBRARY_TEXT_SCAN_MAX pieces, so a large library never fans out a fetch per piece.
      const hosted = (libraryRows || []).filter((p: any) => p && libraryHosted(p.url)).slice(0, LIBRARY_TEXT_SCAN_MAX);
      const allTexts = hosted.length > 0 ? await fetchLibraryTexts(hosted) : null;
      libraryMatched = matchLibraryByText(trimmedQuery, hosted, allTexts);
      libraryTexts = libraryMatched.length > 0 ? allTexts : null;
    }
    const libraryContext = buildLibraryContext(libraryMatched, libraryTexts,
      libraryAsk(trimmedQuery) ? (libraryRows || []) : null, trimmedQuery, libraryPartsCache);
    // The funding FAQ (S518): the entries this question names, every question when it asks
    // for the FAQ. It rides beside the library's section.
    const faqMatched = matchFaq(searchText, faqGroups || []);
    const faqContext = buildFaqContext(faqMatched, faqGroups || [], faqAsk(trimmedQuery));
    // The named college's own funding section (S529), first among the sources; a JST
    // question naming no single college reads every institution's standing (S543).
    const fundingSection = singleProfile?.college
      ? (fundingAsk(routeText) ? await fetchCollegeFundingSection(sb, singleProfile.college) : null)
      : (jstRollupAsk(routeText) ? await fetchJstRollupSection(sb) : null);
    const promptSections = withFundingSection(sections || [], fundingSection);

    // The curator overlay for the built-in rules. Rides the same turn; null
    // (a failed or empty read) means every rule comes from its code default,
    // which is the governed state — never the ungoverned one.
    const rulesOverlay = await fetchSierraRules(sb);
    const ruleReport = { fired: [] as string[], overridden: [] as string[] };

    // One place for the precedent: inside the prospective block where that stands, and last of all where it does not.
    if (statewideCredit && !prospectiveContext) credentialCheck = buildCredentialStatewide(statewideCredit, askedGeo, geoMap);

    const systemPrompt = buildSystemPrompt(
      promptSections, liveMetrics, collegeContext, topicContext, searchMode,
      multiTurn, offeringsContext, programsContext, audienceKey ? AUDIENCE_RULES[audienceKey] : "",
      teamGuidance || "", creditContext, credentialContext, volumeContext, alignmentContext,
      prospectiveContext, rulesOverlay, ruleReport, hostScope, statewideCatalogContext, libraryContext, faqContext, credentialCheck);

    /* A drafting caller gets the answer doctrine REPLACED — see DRAFTING_BLOCK.
     * Appended to `volatile` on purpose: `stable` is the prompt-cache
     * breakpoint and must stay byte-identical for every caller, so forking it
     * to serve one surface would cost every other surface its cache. */
    if (drafting) systemPrompt.volatile += DRAFTING_BLOCK;
    if (searchFailed) systemPrompt.volatile += SEARCH_FAILED_NOTE;

    // 3b. Durable daily quota (public visitors only; see takeDailyQuota). Before the model call, which is the spend.
    if (viewer.kind === "public") {
      const quota = await takeDailyQuota(sb, ip);
      if (quota !== "ok") {
        return new Response(JSON.stringify({ error: QUOTA_MESSAGE[quota], code: "daily_" + quota }), {
          status: 429,
          headers: { ...headers, "Content-Type": "application/json", "Retry-After": String(secondsUntilUtcMidnight(Date.now())) },
        });
      }
    }

    // 4. Call the model
    markTiming(timings, "model_sent", Date.now());
    const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        stream: true,
        /* ⛔ THINKING OFF, EXPLICITLY (2026-09-11). On Sonnet 5 a request that
         * OMITS `thinking` runs adaptive thinking, and `max_tokens` caps thinking
         * and text TOGETHER — so on a question the model chose to reason about it
         * spent the whole 2,048-token budget before the first word and the answer
         * came back blank (35 of 35 blanks: output_tokens=2048, zero text). Haiku
         * 4.5 and Sonnet 4.6 ran thinking-off by omission; on Sonnet 5 omission
         * means ON. This line is the request Sierra always made, spelled out,
         * and Sam ruled it stays this way (2026-09-11).
         * ⚠ Fable / Mythos REJECT `disabled` with a 400 — see the header block
         * before pointing CPL_CHAT_MODEL at one of those. */
        thinking: { type: "disabled" },
        // TWO system blocks, breakpoint on the first — see buildSystemPrompt.
        // The first is byte-identical on every request (4,476 tokens of
        // preamble + always-rules, measured) and is the only thing cached; the second
        // carries the retrieval, which is different every time and must not be.
        system: [
          {
            type: "text",
            text: systemPrompt.stable,
            cache_control: { type: "ephemeral" },
          },
          { type: "text", text: systemPrompt.volatile },
        ],
        messages: [...convo, { role: "user", content: trimmedQuery + precedentNote(statewideCredit, askedGeo, geoMap) }],
      }),
    });

    if (!anthropicRes.ok) {
      const errBody = await anthropicRes.text();
      console.error(`Anthropic error ${anthropicRes.status}: ${errBody}`);
      return new Response(JSON.stringify({ error: "AI response failed", status: anthropicRes.status, details: errBody }), {
        status: 502,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    // 5. Stream response
    const encoder = new TextEncoder();
    let fullResponse = "";
    /* ⛔ THE BLANK ANSWERS WERE ADAPTIVE THINKING SPENDING THE OUTPUT CAP
     * (2026-09-11). Diagnosed twice before it was seen: first as an unhandled
     * `error` event (there was no error), then as "MAX_TOKENS = 2048 is the bug"
     * (the same cap produced zero blanks in fourteen days on Haiku 4.5).
     * chat_interactions, every turn in the first two hours on Sonnet 5:
     *
     *                      turns   hit the 2048 cap   min_out   max_out
     *     blank answer        35                 35      2048      2048
     *     real answer         98                 28       100      2048
     *
     * 35 of 35 blanks spent the FULL budget and emitted zero characters of text.
     * What consumed it was THINKING: Sonnet 5 runs adaptive thinking when the
     * request omits `thinking` (Haiku 4.5 and Sonnet 4.6 ran thinking-off by
     * omission), thinking tokens count against `max_tokens`, and this loop —
     * correctly — collects only text deltas. On a question the model chose to
     * reason about, the budget was gone before the first text frame; on the 28
     * capped real answers it was partly gone. The request now sends
     * `thinking: { type: "disabled" }`, which is the pre-switch request spelled
     * out. MAX_TOKENS was left at 2048 in that fix — raising it would have PAID
     * for the thinking rather than stopped it — and moved to 8,192 afterwards on
     * Sam's ruling, with thinking off, as a ceiling for complete answers.
     * ⚠ The `error` branch below is still correct and still worth having — it
     * just does not fire for THIS. `stop_reason` settles it: on a blank turn it
     * reads `max_tokens`; on a real upstream failure it never arrives. */
    let streamError = "";   // upstream mid-stream error type, "" if none
    let stopReason = "";    // the model's own stop_reason, "" if never sent
    let responseTokens = 0;
    let cacheRead = 0;
    let cacheWrite = 0;
    let inputUncached = 0;  // uncached input tokens, for the timing log

    const stream = new ReadableStream({
      async start(controller) {
        const sourcesData = promptSections.map((s: any) => ({
          id: s.id,
          heading: s.heading,
          similarity: s.similarity,
        }));
        controller.enqueue(
          encoder.encode(`event: sources\ndata: ${JSON.stringify(sourcesData)}\n\n`)
        );
        /* Who the server took the caller to be, and which surface asked (v66) —
         * so a COBI reader can see their sign-in was recognized, and a caller
         * can see how its surface normalized. A client that dispatches by
         * event name and never listens for `meta` is unchanged. */
        controller.enqueue(
          encoder.encode(`event: meta\ndata: ${JSON.stringify({ surface: hostSurface, viewer: viewer.kind })}\n\n`)
        );

        const reader = anthropicRes.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              if (line.startsWith("data: ")) {
                const data = line.slice(6);
                if (data === "[DONE]") continue;

                try {
                  const event = JSON.parse(data);
                  if (event.type === "content_block_delta" && event.delta?.text) {
                    markTiming(timings, "first_text", Date.now());
                    fullResponse += event.delta.text;
                    controller.enqueue(
                      encoder.encode(`event: text\ndata: ${JSON.stringify({ text: event.delta.text })}\n\n`)
                    );
                  }
                  if (event.type === "message_delta" && event.usage) {
                    responseTokens = event.usage.output_tokens || 0;
                  }
                  /* stop_reason is the other half of an empty answer's cause: an
                   * upstream `error` and a model that produced no text look the
                   * same from outside, and they are different bugs. Captured
                   * here because message_delta is the only event carrying it. */
                  if (event.type === "message_delta" && event.delta?.stop_reason) {
                    stopReason = event.delta.stop_reason;
                  }
                  /* ⚠ AN UPSTREAM ERROR ARRIVES AS A STREAM EVENT, NOT A BAD
                   * STATUS. The request is already 200 and `message_start` has
                   * already been logged when it lands, so nothing above notices:
                   * this branch is the ONLY thing standing between an
                   * `overloaded_error` and a blank answer with clean logs. It
                   * did not exist until 2026-09-11, and the loop handled exactly
                   * three types — an "error" matched none of them, fell through
                   * every `if`, and the stream then closed with `event: done`.
                   * Measured cost of that: 5 of 22 smoke modes came back empty
                   * with 200s in the edge log and not one line saying why. */
                  if (event.type === "error") {
                    streamError = event.error?.type || "unknown";
                    console.error(
                      "cpl-chat: UPSTREAM STREAM ERROR — " +
                      JSON.stringify(event.error || {}).slice(0, 300)
                    );
                  }
                  /* PROMPT-CACHE TELEMETRY (2026-08-23).
                   *
                   * ⚠ A CACHE THAT NEVER HITS IS WORSE THAN NO CACHE — a write
                   * costs ~1.25x, so a silent invalidator turns a saving into a
                   * surcharge, and nothing about the answer looks different. The
                   * numbers arrive on `message_start`, not `message_delta`, and
                   * they are the only way to tell the two apart. Logged to the
                   * function log rather than a table: this is an operational
                   * signal, and chat_interactions is per-answer product data. */
                  if (event.type === "message_start" && event.message?.usage) {
                    const u = event.message.usage;
                    cacheRead = u.cache_read_input_tokens || 0;
                    cacheWrite = u.cache_creation_input_tokens || 0;
                    inputUncached = u.input_tokens || 0;
                    /* ⚠ NAME THE MODEL THAT ANSWERED — Sam's ruling, decision sheet
                     * item 3, 2026-09-11. Taken from `event.message.model`, the
                     * model the API says it SERVED, never the MODEL constant we
                     * asked for: a typo'd secret, a fallback or an override all
                     * differ from the request, and the request is the one thing
                     * we already know. Without this the only ways to learn which
                     * model is answering are to read a secret or infer it from
                     * cache behaviour across a deploy boundary — which is what
                     * this cost on 2026-09-10, and the inference was wrong twice.
                     * ⚠ Keep `cache:` and the `read=`/`write=`/`uncached_input=`
                     * tokens — session_186's log query prefix-matches the first
                     * and the cost analysis parses the rest. */
                    console.log(
                      `cpl-chat cache: model=${event.message.model || MODEL} ` +
                      `read=${cacheRead} write=${cacheWrite} ` +
                      `uncached_input=${u.input_tokens || 0}` +
                      (cacheRead === 0 && cacheWrite === 0
                        ? " ⚠ NEITHER — the breakpoint is not taking effect"
                        : "")
                    );
                  }
                } catch { /* skip */ }
              }
            }
          }
        } finally {
          reader.releaseLock();
        }

        /* ⚠ ZERO TEXT FRAMES IS A FAILED ANSWER, AND IT USED TO LOOK LIKE A
         * SUCCESSFUL ONE — 200, a cache line, `event: done`, and a caller left
         * to infer from an empty string. Say it in the log, and tell the client
         * so a surface can show something other than blank. `error` is a new
         * frame type; SSE clients dispatch by name, so one that only listens for
         * text/sources/done ignores it exactly as before. */
        if (!fullResponse) {
          console.error(
            "cpl-chat: EMPTY ANSWER — 0 text frames" +
            (streamError ? ` after upstream ${streamError}` : " with NO upstream error") +
            `; stop_reason=${stopReason || "(never sent)"}` +
            ` output_tokens=${responseTokens}` +
            `; input=${cacheRead + cacheWrite ? "cached" : "uncached"} model=${MODEL}`
          );
          controller.enqueue(encoder.encode(
            `event: error\ndata: ${JSON.stringify({ error: streamError || "empty_answer" })}\n\n`
          ));
        }

        controller.enqueue(encoder.encode(`event: done\ndata: {}\n\n`));
        controller.close();

        // The timing log: one line to the function log for a read today, one
        // jsonb value on the turn's row for the analysis.
        const timingRow = timingsRow(timings, Date.now(), {
          prompt_chars: (systemPrompt.stable || "").length + (systemPrompt.volatile || "").length,
          guidance: guidanceLog,
          context_chars: (systemPrompt.volatile || "").length,
          input_uncached: inputUncached,
          input_cache_read: cacheRead,
          input_cache_write: cacheWrite,
          output_tokens: responseTokens,
          // The statewide catalog, when the ask fired (S398): what the block showed
          // ("all", "sectors" or "none" when the question named something else),
          // whether the file loaded, and the block's size.
          ...(catalogAsk ? {
            statewide_catalog: {
              scope: catalogScope ? catalogScope.kind : "none",
              loaded: !!statewideCatalog,
              chars: statewideCatalogContext.length,
            },
          } : {}),
          // The funding FAQ entries this answer was given (S518).
          ...(faqContext ? { faq: { entries: faqMatched.map((m: any) => m.q), chars: faqContext.length } } : {}),
          // The library pieces this answer was given (S469), and the size of the block.
          ...(libraryContext ? {
            library: {
              pieces: libraryMatched.map((p: any) => p.slug),
              texts: libraryTexts ? libraryTexts.size : 0,
              chars: libraryContext.length,
            },
          } : {}),
          // The CPL-AI ratings this answer was given (SkyFern): the credential and the size.
          // Recorded whenever a credential matched, so an empty section says why: no file, or no rating.
          ...((stdRecs || anyCreds || vol) ? { cpl_ai: { credential: cplAiTitle, college: singleProfile?.college || null, loaded: !!cplAiDoc, chars: cplAiContext.length } } : {}),
        });
        console.log(
          `cpl-chat timing: total=${timingRow.total_ms} first_text=${timingRow.first_text_ms} ` +
          `embed=${timingRow.embed_ms} retrieval=${timingRow.retrieval_ms} prep=${timingRow.prep_ms} ` +
          `model_wait=${timingRow.model_wait_ms} writing=${timingRow.writing_ms} ` +
          `slowest=${timingRow.slowest_read ? `${timingRow.slowest_read.p}:${timingRow.slowest_read.ms}` : "-"} ` +
          `context_chars=${timingRow.context_chars} reads=${timingRow.reads.length}`
        );

        try {
          /* ⚠ A DRAFTING CALL IS NOT A TURN, so it is not filed as one.
           * chat_interactions is read by the Sierra Training tab's Gap Miner —
           * the newest N rows, unfiltered — as "questions people asked Sierra
           * that she may have answered badly". An Autogenerate click filed
           * there shows up as a question reading "You are drafting ONE internal
           * team memory entry…", carrying a 0.86 similarity earned by its own
           * boilerplate, and pushes a real question off the list. Three such
           * rows exist today; the briefing surface would have added more. */
          /* ⚠ supabase-js RETURNS an insert's error; it never throws it, so the
           * catch below never saw a rejected row. Read it. A row the table
           * refuses (a column the migration has not added yet) is otherwise
           * lost with clean logs. */
          const logged = drafting ? null : await sb.from("chat_interactions").insert({
            session_id: session_id || null,
            question: trimmedQuery,
            response: fullResponse,
            source_sections: sourcesData,
            top_similarity: sections?.[0]?.similarity || null,
            response_tokens: responseTokens,
            topic_match: searchMode === "topic" || searchMode === "college_topic",
            audience: audienceKey,
            // Who the server took the caller to be (v66) — derived from the
            // credential, never the body — and which surface asked. Both
            // nullable and additive: a row from before the migration has neither.
            viewer: viewer.kind,
            surface: hostSurface,
            // Which rules were actually in play for THIS answer, and which of
            // them a curator had overridden. Recorded per turn because the
            // question that matters is asked about a turn that misbehaved, and
            // reasoning back from the current code cannot answer it — the code
            // may have changed, and the overlay certainly may have.
            rules_fired: ruleReport.fired,
            rules_overridden: ruleReport.overridden,
            // Where this turn's time went (S319). Telemetry only.
            timings: timingRow,
          });
          if (logged && logged.error) console.error("Failed to log interaction:", logged.error.message);
        } catch (logErr) {
          console.error("Failed to log interaction:", logErr);
        }
      },
    });

    return new Response(stream, {
      headers: {
        ...headers,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(JSON.stringify({ error: "Internal server error", details: String(err) }), {
      status: 500,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  }
});
