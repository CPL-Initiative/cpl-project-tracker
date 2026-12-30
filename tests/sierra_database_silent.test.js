/* Sierra's service when the database does not answer.
 *
 * Sam, 2026-12-29: "sierra seems to be stuck processing." The database had stopped for an hour. Her service waited out every read of a
 * question in turn, 5 seconds each and four tries for a table read, and would then have paid for an answer with nothing to say.
 * Now four failed reads with none answered end the reading, the reads before the model stop at 25 seconds, and a question that no
 * read answered gets 503 `database_unavailable` before the daily count and the paid call. The page turns that into words.
 * Run from repo root: `npm test` (or `node tests/sierra_database_silent.test.js`).
 */
const fs = require("fs"), { liftBlock } = require("./lib/lift_ts");
const SRC = fs.readFileSync("chatbox/supabase/functions/cpl-chat/index.ts", "utf8");
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const T = liftBlock(SRC, "// Route time limit — pure helpers", "// End of the timing log helpers",
  ["newTimings", "markTiming", "timedFetch", "databaseSilent", "readRefused", "SILENT_AFTER", "READS_BUDGET_MS"]);
const HOST = "https://example.supabase.co/rest/v1/", READ = HOST + "chatbox_college_courses?select=college", RPC = HOST + "rpc/search_college_programs", TABLE = HOST + "chat_interactions";

(async () => {
  let now = 1000, sent = [];
  const clock = () => now;
  const down = (u) => { sent.push(u); now += 5; return Promise.reject(Object.assign(new Error("cut"), { name: "AbortError" })); };
  const up = (u) => { sent.push(u); now += 5; return Promise.resolve({ ok: true }); };
  const go = (t, fetch_, url, method) => T.timedFetch(url, { method: method || "GET" }, t, fetch_, clock).then((r) => r, (e) => e);

  let t = T.newTimings(now);
  check("a question with no read yet is not a silent database", !T.databaseSilent(t));
  for (let i = 0; i < 4; i++) await go(t, down, i % 2 ? RPC : READ, i % 2 ? "POST" : "GET");
  check("four reads are tried", sent.length === 4 && T.databaseSilent(t), sent.length);
  let e = await go(t, up, RPC, "POST");
  check("⭐ after four failed reads with none answered, no further read is sent", sent.length === 4 && e.name === "AbortError" && /not sent/.test(e.message), [sent.length, String(e)]);
  check("and the refusal is an AbortError, so supabase-js does not try it again", e.name === "AbortError");
  await go(t, up, TABLE, "POST");
  check("⭐ a table write is never refused", sent.length === 5 && sent[4] === TABLE, sent);

  sent = []; t = T.newTimings(now);
  await go(t, up, READ);
  for (let i = 0; i < 6; i++) await go(t, down, RPC, "POST");
  await go(t, up, READ);
  check("⭐ one read that answered keeps the rest going, however many fail", sent.length === 8 && !T.databaseSilent(t), sent.length);

  const says = (status) => (u) => { sent.push(u); return Promise.resolve({ ok: false, status }); };
  sent = []; t = T.newTimings(now); for (let i = 0; i < 6; i++) await go(t, says(404), READ);
  check("⭐ a database that refuses a read has answered: reading goes on", sent.length === 6 && !T.databaseSilent(t), sent.length);
  sent = []; t = T.newTimings(now); for (let i = 0; i < 6; i++) await go(t, says(522), READ);
  check("while a gateway that reports it unreachable has not", sent.length === 4 && T.databaseSilent(t), sent.length);

  sent = []; t = T.newTimings(now); await go(t, up, READ); now += T.READS_BUDGET_MS - 100; await go(t, up, READ);
  check("a read inside the 25 seconds is sent", sent.length === 2 && T.READS_BUDGET_MS === 25000, sent.length);
  now += 200; e = await go(t, up, READ);
  check("⭐ past them the reads before the model stop", sent.length === 2 && e.name === "AbortError" && /25000 ms/.test(e.message), String(e));
  await go(t, up, TABLE, "POST");
  check("but a table write still goes", sent.length === 3, sent.length);
  T.markTiming(t, "model_sent", now); await go(t, up, READ);
  check("and once the model is asked, a read after a long answer goes again", sent.length === 4, sent.length);

  // The handler: the short answer stands after the wave of reads and before anything that counts or costs.
  const at = (x) => SRC.indexOf(x), stop = at("if (databaseSilent(timings)) {");
  check("⭐ the handler says so after the reads and before the daily count and the paid call",
    stop > at('markTiming(timings, "retrieved"') && stop < at("await takeDailyQuota(sb, ip)") && stop < at('"https://api.anthropic.com/v1/messages"') && at("await takeDailyQuota(sb, ip)") > 0, stop);
  check("with 503 and a code the page can read", /if \(databaseSilent\(timings\)\) \{[\s\S]{0,400}error: "database_unavailable"[\s\S]{0,80}status: 503/.test(SRC));

  const bad = results.filter((r) => !r[1]);
  bad.forEach((r) => console.log("FAIL  " + r[0] + "  — " + JSON.stringify(r[2] === undefined ? "" : r[2]).slice(0, 400)));
  console.log((results.length - bad.length) + "/" + results.length + " checks passed: Sierra's service when the database does not answer");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
