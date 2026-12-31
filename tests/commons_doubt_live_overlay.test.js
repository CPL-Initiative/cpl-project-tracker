// The doubt job reads the live rulings, as the doubt page does (S770, SkyNumbat, 2026-12-03: on the live Commons the row
// read "14 cards to rule on" with a Dec 2, 2026 marker while #coci-lookup/list/doubt read "0 wait, 14 ruled"). The row
// went with the old front page. The live read is commons_jobs.js's now, for the job's round in College Collections
// (#commons/lists/courses/job/doubt; tests/commons_job_round.test.js holds its saves), and the job's count on the
// Priority List is the build's, with the day of its list (scripts/build_priority_items.js).
//
// WHAT THIS GUARDS:
//   (D1) ⭐ with every card ruled live the round asks for none, and one card left unruled is the one it asks for;
//   (D2) the read sends apikey and Authorization, the doubt page's headers, and asks for that page's own rows;
//   (D3) ⭐ the job's count names its list's build day (Pacific time), never a bare stale figure;
//   (D5) ⭐ the Sources COBI cannot read yet job: "1 outline site", and its recheck is the one date it names.
// Run from repo root: `npm test` (or `node tests/commons_doubt_live_overlay.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
// The doubt list as it stood on 2026-12-03, before the nightly sync of 2026-12-04 carried the Dec 3 rulings into
// kb/ccr_doubt.json and emptied it (main went red, #fixes-main S773n). These checks need a list with open cards, and a
// test that reads a file main rebuilds takes its own fixture (p-test-reads-nightly-rebuilt-status-s772).
const DOUBT = J("tests/fixtures/commons_doubt_2026-12-03/ccr_doubt.json");

/* The cards the doubt round still asks for, with these rows in kb_curation, and what its read sent. */
async function round(rows) {
  const w = new JSDOM("", { url: "https://example.org/", runScripts: "outside-only" }).window, sent = [];
  w.CPL_SESSION = { authHeaders: (x) => Object.assign({ apikey: "ANON", Authorization: "Bearer tok.en.x" }, x || {}) };
  w.fetch = (url, init) => { sent.push({ url: decodeURIComponent(url), headers: init.headers }); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(rows) }); };
  w.eval(fs.readFileSync("commons_jobs.js", "utf8"));
  const jobs = w.CPL_COMMONS_JOBS, rule = jobs.rules.jobs.doubt, D = await jobs.rules.live(rule, jobs.rules.merge(rule, []));
  return { sent, asks: Array.from(jobs.rounds.doubt.items(DOUBT, D)).map((x) => x.key) };
}
/* One job of the Priority List as data, over the committed files with these in place of their own. */
async function job(key, files) {
  const p = await B.loadPage({ files }), it = p.F.jobItems(p.M, p.F.needsModel(p.M), {}).find((x) => x.key === key);
  p.w.close();
  return it || {};
}

(async function () {
  // (D1)/(D2) the read answers
  const ruled = DOUBT.cards.map((c, i) => ({ course_id: "_CCR_PROCEDURE_REQUEST::2026-12-03T15:37:00Z-" + c.id.replace(" ", "_"),
    field: "ccr_procedure_request", value: JSON.stringify({ mid: c.id, ruling: i % 2 ? "move" : "keep", to: i % 2 ? "Health" : null, discipline_was: "Kinesiology" }), reviewed_at: "2026-12-03T15:37:00Z" }));
  const none = await round([]), all = await round(ruled), but = await round(ruled.slice(1));
  check("(D1) ⭐ with every card ruled live the doubt round asks for none of the 14 it asks for with no ruling", none.asks.length === 14 && all.asks.length === 0, none.asks.length + " then " + all.asks.join());
  check("(D1) ⭐ one card with no ruling is the one it asks for", but.asks.join() === DOUBT.cards[0].id, but.asks.join());
  const s = all.sent[0];
  check("(D2) the doubt read sends apikey and Authorization, as the doubt page does, for that page's own rows", all.sent.length === 1 && s.headers.apikey === "ANON" && s.headers.Authorization === "Bearer tok.en.x"
    && s.url.indexOf("field=eq.ccr_procedure_request&course_id=like._CCR_PROCEDURE_REQUEST::%") > 0, JSON.stringify(all.sent));

  // (D3) the job's count is the file's, so it names the file's build day
  const doubt = await job("doubt", { "kb/ccr_doubt.json": DOUBT });
  const builtPT = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "short", day: "numeric" }).format(new Date(DOUBT.generated_at));
  check("(D3) ⭐ the doubt job names its list's build day in Pacific time (Dec 2, 2026, built 6:41 UTC on Dec 3)",
    builtPT === "Dec 2, 2026" && doubt.n === 14 && doubt.metric === "14 cards to rule on (as of the list built Dec 2, 2026)", doubt.metric);

  // (D5) the hunts job: one date, and a count of one reads singular
  const HF = J("kb/status/collect_hunts.json");
  const rows = [
    { kind: "outline_source", college: "A College", reason: "r", recheck_on: "2020-01-01" },
    { kind: "outline_reread", college: "B College", reason: "r", recheck_on: "2020-01-01" },
    { kind: "outline_reread", college: "C College", reason: "r", recheck_on: "2020-01-01" },
    { kind: "outline_read_fault", college: "D College", reason: "r", recheck_on: "2099-01-09", recheck_was: "2020-01-01" },
    { kind: "outline_source", college: "E College", reason: "r", recheck_on: "2099-01-04" }];
  const hunts = await job("hunts", { "kb/status/collect_hunts.json": Object.assign({}, HF, { rows: rows, totals: { frees: 3 } }) }), hm = hunts.metric || "";
  check("(D5) ⭐ a count of one reads singular: 1 outline site with no route, 2 outline sites with no reread to offer",
    hm.indexOf("1 outline site with no route") >= 0 && hm.indexOf("2 outline sites with no reread to offer") >= 0 && hm.indexOf("1 outline read with a fault") >= 0 && !/\b1 outline sites\b/.test(hm), hm);
  check("(D5) ⭐ the job names one date, its recheck, and its line names none beside it", hunts.recheck === "2099-01-04" && !/now set for|\b(19|20)\d\d\b/.test(hm), hm + " | " + hunts.recheck);

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "  ok   " : "  FAIL ") + name + (ok || why == null ? "" : "\n         " + String(why).slice(0, 400))); if (!ok) fail++; }
  console.log("\n" + (results.length - fail) + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
