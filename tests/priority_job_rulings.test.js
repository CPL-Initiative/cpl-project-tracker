// S777: a Priority List job Sam has ruled, whose work waits on a pull request, leaves his list and says what it waits on
// (his team's request, 2026-12-07: "nothing needed from Sam"). A job ruling is an entry in
// kb/reference/rulings_waiting.json with field "job_ruling"; the samples here are made up
// (tests/fixtures/priority_job_rulings/rulings_sample.json).
//
// WHAT THIS GUARDS (each failed on main d61e66399 before the change):
//   (T1) ⭐ a job ruling for topfix's current top lever gives topfix x 0 and cobi true, and the built file lists it
//        under "cobi" with list_n null;
//   (T2) ⭐ with no entry, or an entry for another lever, topfix stays on Sam's list with x 1;
//   (T3) ⭐ programs leaves his list when every item of program-requirements.json's round has an entry, and stays with
//        x = the items without one otherwise;
//   (T4) the "Sam acted on this" line shows the date, his words and "waiting on <applies_in>";
//   (T5) ⭐ the live read asks kb_curation for no job_ruling entry;
//   (T6) every lightning prompt's first line names its job key;
//   (T7) topfix names a paid run only for a paid lever (reader_page_search is free: rule.levers.kind).
// Run from repo root: `npm test` (or `node tests/priority_job_rulings.test.js`).
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const SAMPLE = J("tests/fixtures/priority_job_rulings/rulings_sample.json");
const RULINGS = J("kb/reference/rulings_waiting.json");
const PR = J("kb/status/program-requirements.json");
const DATA = J("kb/status/commons_data.json");

function files(entries, round) {
  const r = JSON.parse(JSON.stringify(RULINGS));
  r.rulings = r.rulings.concat(entries);
  const out = { "kb/reference/rulings_waiting.json": r };
  if (round) out["kb/status/program-requirements.json"] = Object.assign({}, PR, { round: round });
  return out;
}
function topEntry(lever) { return Object.assign({}, SAMPLE.topfix, { item_key: "JOB:topfix|" + lever }); }
function job(F, M, key) { return F.jobItems(M, F.needsModel(M), M._opts || {}).filter((it) => it.key === key)[0]; }

(async function () {
  /* The page's current top lever, from the committed files. */
  const base = await B.loadPage({});
  const top = base.M.cdc && base.M.cdc.top;
  check("the committed files give a top fix", top && top.key && top.n > 0, top);
  const lever = top.key, other = Object.keys(DATA.rule.levers).filter((k) => k !== lever)[0];
  const t0 = job(base.F, base.M, "topfix"), p0 = job(base.F, base.M, "programs");
  base.w.close();

  /* (T2) no entry: on Sam's list, x 1. */
  check("(T2) ⭐ topfix with no job ruling stays on Sam's list with x 1", t0 && t0.x === 1 && t0.cobi === false, t0 && [t0.x, t0.cobi]);
  check("(T3) programs with no round stays on Sam's list", p0 && p0.cobi === false, p0 && [p0.x, p0.cobi]);
  check("(T6) ⭐ the lightning prompt's first line names the job key",
    t0 && /^COBI, lightning round: job 4 of 13 \(topfix\)/.test(base.F.jobNote(t0, 4, 13).split("\n")[0]), t0 && base.F.jobNote(t0, 4, 13).split("\n")[0]);
  const paid = DATA.rule.levers[lever].kind === "paid";
  check("(T7) topfix names a paid run only for a paid lever", t0 && (paid ? /paid run/.test(t0.holds) : !/paid run/.test(t0.holds) && !/spend/.test(t0.rule)), t0 && [lever, t0.holds, t0.rule]);

  /* (T2) an entry for another lever: still on Sam's list. */
  const pOther = await B.loadPage({ files: files([topEntry(other)]) });
  const tOther = job(pOther.F, pOther.M, "topfix");
  check("(T2) ⭐ a job ruling for another lever leaves topfix on Sam's list with x 1", tOther && tOther.x === 1 && tOther.cobi === false, tOther && [tOther.x, tOther.cobi]);
  pOther.w.close();

  /* (T3) a round with one item ruled: x 1, on Sam's list. */
  const pHalf = await B.loadPage({ files: files([SAMPLE.programs[0]], SAMPLE.round) });
  const prHalf = job(pHalf.F, pHalf.M, "programs");
  check("(T3) ⭐ programs with one round item unruled stays on Sam's list with x 1", prHalf && prHalf.x === 1 && prHalf.cobi === false, prHalf && [prHalf.x, prHalf.cobi]);
  pHalf.w.close();

  /* (T1, T3, T4, T6) ruled: the built file. */
  const ruled = files([topEntry(lever)].concat(SAMPLE.programs), SAMPLE.round);
  const doc = await B.build({ now: "2026-12-07T00:00:00Z", head: "0123456789abcdef0123456789abcdef01234567", files: ruled });
  const page = await B.loadPage({ files: ruled });
  const F = page.F, M = page.M;
  const t1 = job(F, M, "topfix"), p1 = job(F, M, "programs");
  check("(T1) ⭐ a job ruling for the current top lever gives topfix x 0, cobi true", t1 && t1.x === 0 && t1.cobi === true, t1 && [t1.x, t1.cobi]);
  const ti = doc.items.find((x) => x.id === "topfix"), pi = doc.items.find((x) => x.id === "programs");
  check("(T1) ⭐ the built file lists topfix under cobi with list_n null", ti && ti.list === "cobi" && ti.list_n === null, ti && [ti.list, ti.list_n]);
  check("(T3) ⭐ programs with every round item ruled: x 0, cobi true, listed under cobi", p1 && p1.x === 0 && p1.cobi === true && pi && pi.list === "cobi" && pi.list_n === null,
    p1 && [p1.x, p1.cobi, pi && pi.list]);
  const line = (ti && ti.prompt || "").split("\n").filter((l) => /^Sam acted on this /.test(l))[0] || "";
  const day = F.droplist.longDay(SAMPLE.topfix.date);
  check("(T4) ⭐ the Sam acted on this line names the date, his words and what it waits on",
    line.indexOf(day) > 0 && line.indexOf("sample: go on the free reader fix") > 0 && /waiting on #9001\.$/.test(line), [day, line]);
  check("(T4) the COBI is working on line says what the job waits on", /waiting on #9001/.test(t1 && t1.cobiLine || "") && /waiting on #9002, #9003/.test(p1 && p1.cobiLine || ""),
    [t1 && t1.cobiLine, p1 && p1.cobiLine]);
  check("(T6) every Sam-list prompt's first line names its job key",
    doc.items.filter((x) => x.list === "sam").every((x) => x.prompt.split("\n")[0].indexOf("(" + x.id + ")") > 0), doc.items.filter((x) => x.list === "sam").map((x) => x.prompt.split("\n")[0]));

  /* (T5) the live read: no kb_curation request for a job ruling. */
  /* The file holds the job rulings alone, so any kb_curation request would be for one of them. */
  const seen = [], fetch0 = page.w.fetch, RULED = F.RULED;
  RULED.promise = null;
  page.w.fetch = function (url, o) {
    seen.push(String(url));
    if (/rulings_waiting\.json/.test(String(url))) {
      const s = JSON.stringify({ rulings: [topEntry(lever)].concat(SAMPLE.programs) });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(s)), text: () => Promise.resolve(s) });
    }
    return fetch0.call(this, url, o);
  };
  await F.rulingsLoad();
  const live = await RULED.live.then((l) => l, () => null);
  check("(T5) ⭐ the live read asks kb_curation for no job ruling", !seen.some((u) => /kb_curation/.test(u)), seen.filter((u) => /kb_curation/.test(u)));
  check("(T5) job rulings stay waiting by design", live && live.length === 3 && live.every((e) => e.state === "waiting"), live && live.map((e) => e.state));
  page.w.close();

  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
