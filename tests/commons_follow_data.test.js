// The CPL Commons follows the data (S755; Sam, 2026-11-29, relayed by COBIx: "every Commons surface, College Data
// Collection included, follows the data without needing a checkpoint").
//
// WHAT THIS GUARDS: a figure the Commons computes drifts from the committed file that holds it.
//   (1) kb/status/commons.json carries the credential list, and no credential, membership, CTID, snapshot or catalog
//       figure is typed into the model's source (commons_credentials_card.test.js (C1) proves each credential count
//       follows that file);
//   (2) the count of cards missing from the published list is the status file's, and reads TBA without it;
//   (3) ⭐ the SLO and objective lines of Phase 1 read the last 7 and 14 days of kb/status/commons_history.json's
//       outcomes, and ⭐ each Collect date is the 14-day burndown on the committed series, worked here by the same rule;
//       ⭐ a changed file moves them, so no hand-typed snapshot sets a figure or a date; ⭐ the words under the Collect
//       date give the line's own figures;
//   (4) the integrations registry holds the Los Angeles district's outline library as live, at its address;
//   (5) every PR keeps the CDC integrations file current and the daily build leaves it alone, and no Commons file reads
//       the checkpoint-only run log kb/status/subjects.json.
//
// The old front page's cards drew these figures until College Collections replaced it (2026-12-25). The model computes
// them now: scripts/build_priority_items.js writes them into kb/status/priority_items.json, which College Collections'
// Phase 1 bar and lists read. commons_page_clarity.test.js (3) holds the thin week, which reads TBA.
// Mutations that turn this red: a figure typed into the model (1); a missing count read as 0 (2); a 13-day window, or a
// counting change counted as work (3); a page that reads the run log (5).
// Run from repo root: `npm test` (or `node tests/commons_follow_data.test.js`).
const fs = require("fs");
const ITEMS = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const copy = (o) => JSON.parse(JSON.stringify(o));
const dnum = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000;
const day = (n) => (n == null ? null : new Date(n * 86400000).toISOString().slice(0, 10));

const SRC = fs.readFileSync("commons_jobs.js", "utf8") + "\n" + fs.readFileSync("commons_front.js", "utf8");
const STATUS_AT = "kb/status/commons.json", HIST_AT = "kb/status/commons_history.json", PR_AT = "kb/status/program-requirements.json", DATA_AT = "kb/status/commons_data.json";
const STATUS = J(STATUS_AT), HIST = J(HIST_AT), PR = J(PR_AT), INTEG = J("kb/status/cdc_integrations.json");
/* One source for each figure: no catalog census and no live read newer than the two daily series leads here. */
const DATA = J(DATA_AT);
delete DATA.catalog_coverage;
DATA.live.read_at = "";

/* The model over the committed files, any path replaced, with its Phase 1 lines by key. */
async function model(files) {
  const p = await ITEMS.loadPage({ files: Object.assign({ [DATA_AT]: DATA }, files || {}) }), P = p.F.phaseOne(p.M);
  return { w: p.w, M: p.M, G: p.F.GOAL_METRICS, notes: P.notes, line: (k) => P.lines.find((l) => l.key === k) };
}

/* The date rule, restated so no day's figure is pinned (commons_program_records.js burndown; S812, COBIx's audit of
   Dec 15, in place of the 7-day pace). Each day has a universe (of), a settled count and the rise that counts as work.
   Universe growth and a fall in settled are added work; settled items that leave with the universe are neither. The rate
   is the work of the last 14 days (from the newest day at least 14 days back) over the days it spans, read from a span
   of 7. The date is the day plus what is left over the rate, rounded up, and on a day when left fell and nothing was
   added it never moves later than the day before's. A met target is dated its own day. counted: the days with a count
   since the closest one at least 7 days back. */
function burn(rows) {
  const out = [];
  rows.forEach((h, i) => {
    const p = rows[i - 1], q = out[i - 1], r = { n: h.n, left: Math.max(0, h.of - h.settled), done: 0, added: 0 };
    if (p) {
      const grew = h.of - p.of, fell = Math.max(0, p.settled - h.settled);
      r.added = Math.max(0, grew) + fell - Math.min(Math.max(0, -grew), fell);
      r.done = Math.max(0, h.rise);
    }
    let from = 0;
    for (let k = i - 1; k > 0 && !from; k--) if (out[k].n <= r.n - 14) from = k;
    const span = i ? r.n - out[from].n : 0, rate = span >= 7 ? (out.slice(from + 1).reduce((s, x) => s + x.done, 0) + r.done) / span : 0;
    const raw = r.left <= 0 ? r.n : rate > 0 ? r.n + Math.ceil(r.left / rate) : null;
    r.dateN = q && q.dateN != null && r.left < q.left && r.added === 0 ? (raw == null ? q.dateN : Math.min(raw, q.dateN)) : raw;
    r.rate = rate;
    out.push(r);
  });
  const last = out[out.length - 1], since = (d) => out.filter((x) => x.n > last.n - d).reduce((s, x) => s + x.done, 0);
  const week = out.filter((x) => x.n <= last.n - 7 && x.n >= last.n - 14).pop();
  return { left: last.left, done14: since(14), done7: since(7), rate: last.rate, eta: day(last.dateN), counted: week ? out.filter((x) => x.n > week.n).length : 0 };
}
/* Programs: gaps noted count as collected (r-eta-gaps-noted-count-collected-sam-2026-11-28), the set-aside leaves the
   target, and so does the tail where the switch is on (S809). A counting_change day's work is its rise in complete. */
function programRows(PRF, tailOn) {
  const H = PRF.headline.filter((h) => typeof h.complete === "number"), col = (h) => h.complete + (h.gaps_noted || 0);
  return H.map((h, i) => ({ n: dnum(h.day), of: Math.max(0, h.active - (h.set_aside || 0) - (tailOn ? h.tail || 0 : 0)), settled: col(h),
    rise: i ? (h.counting_change ? h.complete - H[i - 1].complete : col(h) - col(H[i - 1])) : 0 }));
}
/* Courses with SLOs (0) and with objectives (1), each against the courses on programs active in COCI that day (2). */
function courseRows(O, k) {
  const ds = Object.keys(O).filter((d) => [0, 1, 2].every((i) => typeof O[d][i] === "number")).sort();
  return ds.map((d, i) => ({ n: dnum(d), of: O[d][2], settled: O[d][k], rise: i ? O[d][k] - O[ds[i - 1]][k] : 0 }));
}

(async function () {
  const x = await model();

  // (1) the credential list
  const CL = STATUS.credential_list;
  check("(1) the status file carries the credential list, read without an error", CL && !CL.error && CL.of > 0 && CL.credit > 0);
  check("(1) no credential, membership, CTID, snapshot or catalog figure is typed into the model's source",
    !/credentials:\s*\{\s*of:|missingMembership:\s*\d|ctid:\s*\d|sloSnap|noSubjectWas:\s*\{|evergreen:/.test(SRC));

  // (2) the cards missing from the published list
  const missing = async (m) => { const S = copy(STATUS); if (m) S.membership = m; else delete S.membership; const y = await model({ [STATUS_AT]: S }); return y.G.cards_missing_membership(y.M); };
  const gap = x.G.cards_missing_membership(x.M), more = await missing({ missing: 4321 }), none = await missing(null);
  check("(2) the membership gap is the status file's, and reads TBA without it", STATUS.membership && gap.n === STATUS.membership.missing && more.n === 4321 && none === null, JSON.stringify([gap, more, none]));

  // (3) the course pace: the last 7 days of the daily count
  const O = HIST.outcomes, od = Object.keys(O).sort(), oN = {};
  od.forEach((d) => { oN[dnum(d)] = O[d]; });
  const oLast = dnum(od[od.length - 1]), back = (n) => { for (let k = n; k >= n - 7; k--) if (oN[k]) return k; return null; };
  const d7 = back(oLast - 7);
  const R = x.w.CPL_PROGRAM_RECORDS.outcomes(HIST);
  check("(3) the shared pace rule reads the same window", R && R.sloPace.fromN === d7 && R.sloPace.pace === (oN[oLast][0] - oN[d7][0]) / (oLast - d7));

  /* The SLO line's last 7 days are the growth over the days it spans; the objective line's are each day's rise, over 7.
     With nothing loaded in 14 days the SLO line takes its date from the 30-day mean, which this rule does not restate. */
  const want = (H, key) => {
    const b = burn(courseRows(H, key === "slos" ? 0 : 1));
    return { p7: Math.round(key === "slos" ? (H[od[od.length - 1]][0] - oN[d7][0]) / (oLast - d7) : b.done7 / 7), done14: b.done14, eta: b.eta };
  };
  const follows = (y, H) => ["slos", "objectives"].map((k) => { const l = y.line(k), w = want(H, k); return { k: k, ok: l.p7 === w.p7 && l.done14 === w.done14 && (l.eta === w.eta || (k === "slos" && w.eta === null)), got: [l.p7, l.done14, l.eta], want: w }; });
  const kept = d7 == null ? [] : follows(x, O);
  check("(3) ⭐ the SLO and objective lines read the history's last 7 and 14 days, and each date is its own burndown", kept.length === 2 && kept.every((l) => l.ok), JSON.stringify(kept));
  const H2 = copy(HIST), oEnd = od[od.length - 1];
  H2.outcomes[oEnd][0] += 700; H2.outcomes[oEnd][1] += 350;
  /* A repair can take rows away, and a day the count falls adds nothing to the 14 days (December 29, 2026: 11 fewer courses
     with objectives), so the lines move by the day's rise and not by the figure added. */
  const oPrev = O[od[od.length - 2]], rise = (H, i) => Math.max(0, H.outcomes[oEnd][i] - oPrev[i]), by = [0, 1].map((i) => rise(H2, i) - rise(HIST, i));
  const grown = await model({ [HIST_AT]: H2 }), moved = d7 == null ? [] : follows(grown, H2.outcomes);
  check("(3) ⭐ 700 more courses with SLOs and 350 more with objectives in the file move both lines", moved.length === 2 && moved.every((l) => l.ok)
    && by.every((n) => n > 0) && grown.line("slos").done14 === x.line("slos").done14 + by[0] && grown.line("objectives").done14 === x.line("objectives").done14 + by[1], JSON.stringify([by, moved]));

  /* The Collect date: program records, on the committed headline. It shows when 5 of the last 7 days hold a count and work
     was done in the last 14, or when the target is met. */
  const TAIL = x.w.CPL_PROGRAM_RECORDS.TAIL_SET_ASIDE, programs = (y) => { const l = y.line("programs"); return JSON.stringify([l.left, l.done14, l.eta]); };
  const rule = (PRF) => { const b = burn(programRows(PRF, TAIL)); return JSON.stringify([b.left, b.done14, b.left <= 0 || (b.rate > 0 && b.counted >= 5) ? b.eta : null]); };
  check("(3) ⭐ the Collect date is the 14-day burndown on the committed headline, beside what is left and what 14 days did", programs(x) === rule(PR), programs(x) + " vs " + rule(PR));
  const PR2 = copy(PR), end = PR2.headline.filter((h) => typeof h.complete === "number").pop();
  end.active += 2000; end.gaps_noted = (end.gaps_noted || 0) + 300; end.counting_change = "the census counts 300 more as collected";
  const wider = await model({ [PR_AT]: PR2 });
  check("(3) ⭐ 2,000 more programs active in COCI, and 300 a counting rule adds, move what is left and the date; the 300 are no work done", programs(wider) === rule(PR2) && programs(wider) !== programs(x), programs(wider) + " vs " + rule(PR2));

  /* A series to check by hand: 21 days to December 21, 950 offered programs of 1,000 active, 100 of them collected with a
     gap noted, 10 more complete each day, and 40 more programs active on the last day. */
  const PLAIN = Object.assign(copy(PR), { headline: Array.from({ length: 21 }, (_, i) => ({ day: "2026-12-" + String(i + 1).padStart(2, "0"), active: i === 20 ? 1040 : 1000, set_aside: 50, gaps_noted: 100, complete: 500 + 10 * i, colleges: 5 })) });
  const plain = await model({ [PR_AT]: PLAIN }), pl = plain.line("programs");
  check("(3) ⭐ on a plain series the line and the words under its date give one set of figures: 190 left at 10 a day, so January 9", pl.left === 190 && pl.done14 === 140 && pl.eta === "2027-01-09"
    && plain.notes.collect === "Set by program records: about 190 offered programs left at about 10 a day, the last 14 days' rate (140 collected, 40 added).", JSON.stringify([pl, plain.notes.collect]));

  // (4) the Los Angeles district's outline library
  const la = INTEG.integrations.filter((i) => i.id === "laccd_outline_library")[0];
  check("(4) the registry holds the Los Angeles district's outline library with its address and status (live: pull request 3985 loaded it)",
    la && la.status === "live" && la.url === "https://portalapi-laccd.elumenapp.com/public/courses" && la.colleges === 9);

  // (5) the daily build and the checkpoint-only run log
  const BUILD = fs.readFileSync("scripts/daily_build.sh", "utf8");
  /* The CDC integrations file is built from kb/cdc_integrations.json, which changes only by commit; check_generated
     (the last step before every push) fails a PR that leaves it behind, so no daily rebuild is needed. The builder
     also writes under docs/, which the daily build must never write (tests/apply_concurrency_test.py). */
  const CG = fs.readFileSync("scripts/check_generated.sh", "utf8");
  check("(5) every PR keeps the CDC integrations file current, and the daily build leaves it alone",
    /_build_cdc_sharing\.py[^\n]*--check/.test(CG) && !/_build_cdc_sharing\.py/.test(BUILD));
  check("(5) no Commons file reads the checkpoint-only kb/status/subjects.json",
    ["commons_canonical_lists.js", "commons_jobs.js", "commons_front.js", "commons_eta_clock.js"].every((f) => !/status\/subjects\.json/.test(fs.readFileSync(f, "utf8"))));

  const fails = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "  ok   " : "  FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  -- " + String(r[2]).slice(0, 400))));
  console.log("\n" + (results.length - fails.length) + "/" + results.length + " checks passed");
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
