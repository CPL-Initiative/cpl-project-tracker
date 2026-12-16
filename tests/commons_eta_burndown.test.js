// The Commons ETAs as a burndown (COBIx's audit of Dec 15, 2026, handoffs/20261215/sidebar-eta-audit.md; S812).
//
// WHAT THIS GUARDS (each a way a date would mislead):
//   (E1) ⭐ the tail switch is off (the owner, 2026-12-15: progress counts against offered programs) in commons_program_records.js, the same as kb/_catalog_coverage.py, and it matches the
//        committed headline: the last day's tail is the census's gap (active, less set aside, less collected), so the
//        Collect figure reads 0 left and its date is that day. #4804 changed only the comment, and nothing caught it;
//   (E2) ⭐ replaying the committed headline, commons_history.json outcomes and the Curate pairs day by day, no date moves
//        later on a day when left fell and nothing was added (the ratchet);
//   (E3) ⭐ a day whose universe grows by 100 shows "added 100", counts nothing as done, and moves the date by that scope;
//   (E4) ⭐ a retirement (the universe and the settled count drop together) is neither done nor a loss: left and added
//        hold, and a larger settled drop reads as reopened (added), never as negative done;
//   (E5) the rate is done over the last 14 days, a total, not a mean of lumps; a series younger than 7 days has no date;
//   (E6) the page's Curate date and SLO and objective dates come from the same burndown.
// Run from repo root: `npm test` (or `node tests/commons_eta_burndown.test.js`).
const fs = require("fs");
const vm = require("vm");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("commons_program_records.js", "utf8"), ctx);
const PRG = ctx.window.CPL_PROGRAM_RECORDS;
const dnum = (s) => { const p = String(s).slice(0, 10).split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000; };
const dstr = (n) => new Date(n * 86400000).toISOString().slice(0, 10);

/* ── (E1) the switch ── */
const py = fs.readFileSync("kb/_catalog_coverage.py", "utf8").match(/^TAIL_SET_ASIDE\s*=\s*(True|False)\s*$/m);
/* Off since the owner's ruling of 2026-12-15 (progress counts against offered programs): the tail stays in the target. */
check("(E1) ⭐ the switch is off in commons_program_records.js", PRG.TAIL_SET_ASIDE === false, PRG.TAIL_SET_ASIDE);
check("(E1) ⭐ kb/_catalog_coverage.py carries the same switch", py && (py[1] === "True") === PRG.TAIL_SET_ASIDE, py && py[1]);
const PR = J("kb/status/program-requirements.json"), H = PR.headline, last = H[H.length - 1];
const R = PRG.compute(PR);
if (typeof last.tail === "number" && last.tail > 0) {
  const gap = last.active - (last.set_aside || 0) - (last.complete + (last.gaps_noted || 0));
  check("(E1) ⭐ the committed last day's tail is the census gap", last.tail === Math.max(0, gap), last.tail + " vs " + gap);
  check("(E1) ⭐ with the switch off, the tail is what is left to collect: the offered programs less those collected",
    R.tail === 0 && R.left === last.tail && R.target === last.active - (last.set_aside || 0), JSON.stringify({ tail: R.tail, left: R.left, target: R.target, doneN: R.doneN && dstr(R.doneN) }));
} else {
  check("(E1) the committed last day carries no tail, and the switch then changes nothing", R.tail === 0, R.tail);
}

/* ── (E2) the ratchet over the committed series ── */
function ratchetBreaks(B) {
  const bad = [];
  (B ? B.days : []).forEach((r, i, a) => {
    const p = a[i - 1];
    if (p && p.dateN != null && r.left < p.left && r.added === 0 && (r.dateN == null || r.dateN > p.dateN)) bad.push(dstr(r.n) + ": " + (r.dateN == null ? "none" : dstr(r.dateN)) + " after " + dstr(p.dateN));
  });
  return bad;
}
const PB = PRG.programBurn(PRG.series(PR));
check("(E2) the program burndown replays every headline day", PB && PB.days.length === PRG.series(PR).length, PB && PB.days.length);
check("(E2) ⭐ Collect: no date moves later on a day when left fell and nothing was added", ratchetBreaks(PB).length === 0, ratchetBreaks(PB));
const HIST = J("kb/status/commons_history.json"), OB = PRG.outcomeBurns(HIST);
check("(E2) the SLO and objective lanes replay commons_history.json outcomes", OB && OB.slo && OB.obj && OB.slo.days.length > 7, OB && OB.slo && OB.slo.days.length);
check("(E2) ⭐ SLO lane: no date moves later on a day when left fell and nothing was added", ratchetBreaks(OB.slo).length === 0, ratchetBreaks(OB.slo));
check("(E2) ⭐ objective lane: the same", ratchetBreaks(OB.obj).length === 0, ratchetBreaks(OB.obj));

/* ── (E3) scope added ── */
function line(days, f) { const S = {}, U = {}; for (let d = 0; d < days; d++) { const v = f(d); S[100 + d] = v[0]; U[100 + d] = v[1]; } return [{ S, U }]; }
const flat = PRG.burndown(line(21, (d) => [d * 10, 1000]));
const grow = PRG.burndown(line(21, (d) => [d * 10, d === 20 ? 1100 : 1000]));
const g20 = grow.days[20], f20 = flat.days[20];
check("(E3) ⭐ a universe +100 day shows added 100 and counts nothing more as done",
  g20.added === 100 && g20.done === f20.done && grow.added14 === 100 && grow.done14 === flat.done14, JSON.stringify({ added: g20.added, done: g20.done }));
check("(E3) ⭐ it moves the date by that scope only: 100 more left at the same rate",
  g20.left === f20.left + 100 && g20.rate === f20.rate && g20.dateN - f20.dateN === Math.ceil((f20.left + 100) / f20.rate) - Math.ceil(f20.left / f20.rate),
  JSON.stringify({ flat: dstr(f20.dateN), grow: dstr(g20.dateN) }));

/* ── (E4) retirements ── */
// Day 15 retires 50 settled items (the universe drops 1,000 to 950 and settled 140 to 90), as Dec 10's 410 old titles did.
const ret = PRG.burndown(line(21, (d) => d < 15 ? [d * 10, 1000] : [90 + (d - 15) * 10, 950]));
const r15 = ret.days[15], r14 = ret.days[14];
check("(E4) ⭐ a retirement is neither done nor a loss: left holds, nothing is added or done",
  r15.retired === 50 && r15.added === 0 && r15.done === 0 && r15.removed === 0 && r15.left === r14.left, JSON.stringify(r15));
check("(E4) the retirement is counted beside done, as retired", ret.retired14 === 50, ret.retired14);
check("(E4) ⭐ the days after it keep their rate: the window's done is the work, never less the retirement",
  ret.done14 === flat.done14 - 10 && ret.days[20].rate === ret.done14 / 14, JSON.stringify({ done14: ret.done14, flat: flat.done14 }));
// The same day with settled falling 80: 50 retired with the universe, 30 more reopened.
const reo = PRG.burndown(line(21, (d) => d < 15 ? [d * 10, 1000] : [60 + (d - 15) * 10, 950]));
check("(E4) ⭐ a settled drop larger than the retirement reads as reopened work (added), never as negative done",
  reo.days[15].retired === 50 && reo.days[15].added === 30 && reo.days[15].done === 0 && reo.days[15].left === r14.left + 30, JSON.stringify(reo.days[15]));

/* ── (E5) the 14-day rate ── */
const lump = PRG.burndown(line(30, (d) => [d < 10 ? 0 : d < 20 ? 280 : 280 + (d - 19) * 2, 1000]));
const l29 = lump.days[29];
check("(E5) the rate is the 14-day total over the span, not a mean of lumps", l29.span === 14 && l29.done14 === 20 && l29.rate === 20 / 14, JSON.stringify({ span: l29.span, done14: l29.done14, rate: l29.rate }));
check("(E5) ⭐ a lump aging out of the window on a day work was done and nothing added never pushes the date later",
  ratchetBreaks(lump).length === 0 && lump.days.slice(1).some((r) => r.held), ratchetBreaks(lump));
const young = PRG.burndown(line(5, (d) => [d * 10, 1000]));
check("(E5) a series younger than 7 days has no rate and no date", young.rate === null && young.dateN === null, JSON.stringify({ rate: young.rate, dateN: young.dateN }));

/* ── (E6) the page reads the same burndown ── */
const src = fs.readFileSync("commons_front.js", "utf8");
check("(E6) the Curate date is the burndown's", /PRG\(\)\.burndown\(/.test(src) && /cDate = .*QB\.dateN/.test(src));
check("(E6) the SLO and objective dates are outcomeBurns'", /PRG\(\)\.outcomeBurns\(HIST\)/.test(src) && /sloB\.dateN/.test(src) && /objB\.dateN/.test(src));
check("(E6) no typed recheck date is left on a Priority List row", !/recheck: "\d{4}-\d{2}-\d{2}"/.test(src) && !/JOB_RECHECK = "\d/.test(src));

let fails = 0;
for (const [name, ok, why] of results) {
  console.log((ok ? "PASS " : "FAIL ") + name + (ok || why === undefined ? "" : "  -- " + (typeof why === "string" ? why : JSON.stringify(why))));
  if (!ok) fails++;
}
console.log(fails ? "\n" + fails + " failed" : "\nall passed");
process.exit(fails ? 1 : 0);
