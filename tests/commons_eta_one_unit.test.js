// The College Collections ETA uses one unit per series (Sam, 2026-11-30): "Each series' bar, its remaining work, and
// its 7-day pace have to use the same unit." Programs count collected programs (complete, plus collected with a gap
// noted or a confidence bar); course SLOs and objectives count courses on Active programs. Guards the two failures he
// found: the bars and the pace counting complete alone while what is left counted collected, and the SLO pace reading
// a history the afternoon's live read never reached (Nov 29: the series read 23,947 SLOs, the live read 29,634).
//
//   (1) ⭐ programs: each bar is that day's rise in collected; the 7-day pace is the sum of the same rises, a counting
//       change adding only its rise in complete; what is left is the target less collected.
//   (2) ⭐ SLOs and objectives: each bar is the rise since the database count before; the 7-day pace is the sum of the
//       same rises; what is left is the active courses less the same count the series ends on.
//   (3) ⭐ the committed live read's SLO and objective counts are in the history's entry for its day.
//   (4) ⭐ kb/_build_commons_status.py stamp_outcomes writes a live read into the day's entry, the last read of the
//       day winning; kb/_build_commons_data_status.py calls it when it writes the committed file, and the census
//       workflow commits the history.
//   (5) the render draws a row a series, marks a counting change, and the table carries both program parts. The chart
//       holds 30 days, so the two counting changes (Nov 28 and Nov 29, 2026) leave it one after the other: the marks and
//       the programs row's words are checked with both in it, with one, and with none.
//
// Run from repo root: `node tests/commons_eta_one_unit.test.js` (or `npm test`).
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, info) { results.push([name, !!cond, info]); }
function J(p) { return JSON.parse(fs.readFileSync(p, "utf8")); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
function dnum(s) { const p = String(s).slice(0, 10).split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000; }

const SRC = fs.readFileSync("commons_data.js", "utf8");
const SHARE = fs.readFileSync("commons_data_sharing.js", "utf8");
const INTEG = fs.readFileSync("commons_data_integrations.js", "utf8");
const ETA = fs.readFileSync("commons_eta_clock.js", "utf8");
const PRG = fs.readFileSync("commons_program_records.js", "utf8");
const PR = J("kb/status/program-requirements.json"), DATA = J("kb/status/commons_data.json"), HIST = J("kb/status/commons_history.json");
const FILES = { "kb/status/commons_data.json": DATA, "kb/status/program-requirements.json": PR, "kb/status/commons_history.json": HIST,
  "kb/reference/industry_credential_skills.json": J("kb/reference/industry_credential_skills.json"),
  "kb/status/commons.json": J("kb/status/commons.json"), "kb/status/cdc_integrations.json": J("kb/status/cdc_integrations.json"),
  "kb/reference/model_spend_daily.json": J("kb/reference/model_spend_daily.json"), "kb/reference/cre_weights.json": J("kb/reference/cre_weights.json") };

function dom(hash, files) {
  const F = Object.assign({}, FILES, files);
  const d = new JSDOM('<!doctype html><html><head></head><body><div id="root">Loading</div></body></html>',
    { url: "https://example.org/index.html" + (hash || ""), runScripts: "dangerously" });
  const w = d.window;
  w.fetch = (url) => { const hit = F[String(url).split("?")[0]]; return Promise.resolve(hit ? { ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) }); };
  w.scrollTo = () => {};
  w.eval(PRG); w.eval(SHARE); w.eval(INTEG); w.eval(ETA); w.eval(SRC);
  return w;
}
const tick = (w) => new Promise((r) => w.setTimeout(r, 0));

(async () => {
  const w = dom("#collect/eta");
  const E = w.CPL_COMMONS_ETA;
  await E.ready(w.fetch);
  const B = E.base(w.CPL_COMMONS_DATA.model(DATA), PR, FILES["kb/reference/industry_credential_skills.json"]);
  const R = w.CPL_PROGRAM_RECORDS.compute(PR);

  // (1) programs, one unit: collected.
  const H = {}; PR.headline.forEach((h) => { H[dnum(h.day)] = h; });
  const col = (h) => h.complete + (h.gaps_noted || 0);
  const badBar = B.bars.filter((b) => b.programs != null).filter((b) => {
    const t = H[b.day], y = H[b.since];
    return !t || !y || b.programs !== col(t) - col(y) || b.complete !== t.complete - y.complete || b.complete + b.counted !== b.programs;
  }).map((b) => b.day);
  check("(1) ⭐ each program bar is the day's rise in collected (newly complete plus newly counted)", B.bars.some((b) => b.programs != null) && !badBar.length, badBar);
  check("(1) ⭐ what is left is the target less collected", B.remaining === Math.max(0, B.target - B.collected) && B.collected === col(PR.headline[PR.headline.length - 1]), [B.remaining, B.target, B.collected]);
  const inWin = (n) => n > R.fromN && n <= R.lastN;
  const paced = R.days.filter((d) => inWin(d.n)).reduce((a, d) => a + d.paced, 0);
  check("(1) ⭐ the 7-day pace is the sum of the same daily rises", R.unit === "collected" && R.gain === paced && B.pace.soonest === R.gain, [R.gain, paced]);
  const changes = R.days.filter((d) => d.countingChange);
  check("(1) ⭐ a counting change adds only its rise in complete to the pace", changes.length > 0 && changes.every((d) => d.paced === d.complete && d.collected === d.complete + d.counted));
  check("(1) Nov 28 and Nov 29 are marked counting changes in the headline", ["2026-11-28", "2026-11-29"].every((d) => (PR.headline.find((h) => h.day === d) || {}).counting_change));

  // (2) SLOs and objectives, one unit: courses on Active programs.
  const O = HIST.outcomes, days = Object.keys(O).sort(), lastDay = days[days.length - 1];
  const live = DATA.live.statewide, oc = live.outcomes;
  const sloBad = B.bars.filter((b) => b.slo != null).filter((b) => { const d = new Date(b.day * 864e5).toISOString().slice(0, 10), p = new Date(b.outSince * 864e5).toISOString().slice(0, 10); return !O[d] || !O[p] || b.slo !== O[d][0] - O[p][0] || b.obj !== O[d][1] - O[p][1]; }).map((b) => b.day);
  check("(2) ⭐ each SLO and objective bar is the rise since the count before", B.bars.some((b) => b.slo != null) && !sloBad.length, sloBad);
  const OC = w.CPL_PROGRAM_RECORDS.outcomes(HIST);
  const sloSum = B.bars.filter((b) => b.slo != null && b.day > OC.sloPace.fromN && b.day <= OC.sloPace.lastN).reduce((a, b) => a + b.slo, 0);
  const objSum = B.bars.filter((b) => b.obj != null && b.day > OC.objPace.fromN && b.day <= OC.objPace.lastN).reduce((a, b) => a + b.obj, 0);
  check("(2) ⭐ the SLO and objective 7-day paces are the sums of the same bars", B.outMeasured.soonest && sloSum === OC.sloPace.gain && objSum === OC.objPace.gain
    && Math.abs(B.outRate.slo.soonest - OC.sloPace.pace) < 1e-9, [sloSum, OC.sloPace.gain, objSum, OC.objPace.gain]);
  check("(2) ⭐ what is left counts the same courses the series ends on", B.slo.have === O[lastDay][0] && B.obj.have === O[lastDay][1] && B.slo.universe === O[lastDay][2], [B.slo.have, O[lastDay]]);

  // (3) the committed live read is in the history.
  const rd = String(DATA.live.read_at || "").slice(0, 10), ent = O[rd];
  check("(3) ⭐ the live read's SLO and objective counts are in that day's history entry (" + rd + ")",
    ent && ent[0] === oc.slo_courses_on_active && ent[1] === oc.objective_courses_on_active && ent[2] === live.program_courses.active_courses, [rd, ent, oc.slo_courses_on_active, oc.objective_courses_on_active]);

  // (4) the stamp, at its source.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "eta-stamp-"));
  fs.mkdirSync(path.join(tmp, "kb", "status"), { recursive: true });
  const put = (read_at, s, o) => fs.writeFileSync(path.join(tmp, "kb/status/commons_data.json"), JSON.stringify({ live: { read_at, statewide: { outcomes: { slo_courses_on_active: s, objective_courses_on_active: o }, program_courses: { active_courses: 88736 } } } }));
  fs.writeFileSync(path.join(tmp, "kb/status/commons_history.json"), JSON.stringify({ schema: 1, days: { "2026-11-29": {} }, outcomes: { "2026-11-28": [23947, 17127, 88736], "2026-11-29": [23947, 17127, 88736] } }));
  const stamp = () => spawnSync("python3", ["-I", "-c", "import importlib.util as u,sys;s=u.spec_from_file_location('b',sys.argv[1]);m=u.module_from_spec(s);s.loader.exec_module(m);print(m.stamp_outcomes(sys.argv[2]))", path.resolve("kb/_build_commons_status.py"), tmp], { encoding: "utf8" });
  put("2026-11-29T23:20:12Z", 29634, 22844);
  const r1 = stamp(), h1 = J(path.join(tmp, "kb/status/commons_history.json"));
  check("(4) ⭐ a later live read replaces the day's entry (the last read of the UTC day wins)", r1.status === 0 && /True/.test(r1.stdout) && JSON.stringify(h1.outcomes["2026-11-29"]) === "[29634,22844,88736]" && h1.days["2026-11-29"], r1.stderr);
  const r2 = stamp();
  check("(4) the same read stamps nothing new", r2.status === 0 && /False/.test(r2.stdout), r2.stderr);
  put("2026-11-30T07:00:00Z", 30000, 23000); stamp();
  const h3 = J(path.join(tmp, "kb/status/commons_history.json"));
  check("(4) a new day's read adds its own entry and keeps the day before", h3.outcomes["2026-11-30"][0] === 30000 && h3.outcomes["2026-11-29"][0] === 29634);
  fs.rmSync(tmp, { recursive: true, force: true });
  const DS = fs.readFileSync("kb/_build_commons_data_status.py", "utf8"), WF = fs.readFileSync(".github/workflows/harvest-gap-census.yml", "utf8");
  check("(4) ⭐ the live-read builder stamps the history when it writes the committed file", /f\.write\(dumps\(d\)\)\n    if not a\.out:\n[\s\S]{0,300}stamp_history_outcomes\(a\.root\)/.test(DS));
  check("(4) ⭐ one writer: the status build carries the outcomes series and never stamps it from its own checkout",
    !/history = record_outcomes\(history, outcomes_reading\(root\)\)/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8")));
  check("(4) ⭐ the census workflow commits the history it stamps", /git add "\$f"/.test(WF) && /kb\/status\/commons_data\.json kb\/status\/commons_history\.json/.test(WF));

  // (5) the render.
  const root = w.document.getElementById("root");
  await w.CPL_COMMONS_DATA.boot(root, "eta");
  for (let i = 0; i < 12; i++) await tick(w);
  const rows = Array.from(w.document.querySelectorAll(".eta-rowlabel[data-row]")).map((t) => t.getAttribute("data-row"));
  check("(5) the chart draws a row a series: programs, SLOs, objectives, skills", JSON.stringify(rows.slice(0, 4)) === JSON.stringify(["programs", "slo", "objectives", "skills"]), rows);
  check("(5) SLO bars draw on the days the count rose", w.document.querySelectorAll('rect[data-part="slo"]').length > 0 && w.document.querySelectorAll('rect[data-part="objectives"]').length > 0);
  /* The headline cut at a day, so the chart's 30 days end there, with no counting change but those two, so one made later
     cannot move the three cases. The programs row and the marks are worked out here from the headline's own rows: a rise
     in complete always counts, and what a counting change newly counted stands apart. */
  const cut = (day) => { const L = PR.headline.filter((h) => h.day <= day).map((h) => h.day > "2026-11-29" ? Object.assign({}, h, { counting_change: undefined }) : h), last = L[L.length - 1]; return last.day === day ? L : L.concat(Object.assign({}, last, { day })); };
  const said = (headline) => {
    const L = headline.filter((h) => typeof h.complete === "number"), from = dnum(L[L.length - 1].day) - 30, out = { total: 0, apart: 0, days: [], key: false };
    L.forEach((t, i) => {
      if (!i || dnum(t.day) <= from) return;
      const c = Math.max(0, t.complete - L[i - 1].complete), k = Math.max(0, col(t) - col(L[i - 1]) - c);
      out.total += c + (t.counting_change ? 0 : k);
      if (t.counting_change) { out.apart += k; out.key = true; if (k) out.days.push(t.day); }
    });
    out.words = "Catalog programs collected: " + out.total.toLocaleString("en-US") + " in 30 days" + (out.apart ? ", not counting the " + out.apart.toLocaleString("en-US") + " a counting change added" : "");
    return out;
  };
  const drawn = (d) => ({ words: txt(d.querySelector('.eta-rowlabel[data-row="programs"]')), key: /Counting change/.test(txt(d.querySelector(".eta-legend"))),
    days: Array.from(d.querySelectorAll('.eta-day rect[data-part="change"]')).map((r) => r.parentNode.getAttribute("data-day")) });
  const agree = (a, b) => a.words === b.words && a.key === b.key && a.days.join() === b.days.join();
  const seen = [];
  for (const day of ["2026-12-16", "2026-12-28", "2026-12-30"]) {
    const v = dom("#collect/eta", { "kb/status/program-requirements.json": Object.assign({}, PR, { headline: cut(day) }) });
    await v.CPL_COMMONS_DATA.boot(v.document.getElementById("root"), "eta");
    for (let i = 0; i < 12; i++) await tick(v);
    seen.push([drawn(v.document), said(cut(day))]);
  }
  const [two, one, zero] = seen;
  check("(5) ⭐ Nov 28's and Nov 29's newly counted programs are drawn as counting changes while they are in the chart's 30 days", two[1].days.join() === "2026-11-28,2026-11-29" && one[1].days.join() === "2026-11-29" && agree(two[0], two[1]) && agree(one[0], one[1]), [two, one]);
  check("(5) ⭐ once both have left it, no mark, no key and no clause is left behind", !zero[1].days.length && zero[1].total > 0 && agree(zero[0], zero[1]) && !/counting change/i.test(zero[0].words), zero);
  const gray = w.document.querySelectorAll('rect[data-part="counted"]').length, key = !!w.document.querySelector('.eta-key[data-series="counted"]');
  check("(5) the gray newly-counted key shows exactly when a day draws a gray segment", gray > 0 === key, [gray, key]);
  check("(5) the programs row says a counting change is not in its total", two[1].apart > one[1].apart && one[1].apart > 0 && [two, one].every((x) => x[0].words === x[1].words && /, not counting the [\d,]+ a counting change added$/.test(x[0].words)), [two[0].words, one[0].words]);
  check("(5) ⭐ on the live counts the row's words and its marks are the headline's own", agree(drawn(w.document), said(PR.headline)), [drawn(w.document), said(PR.headline)]);
  const heads = Array.from(w.document.querySelectorAll(".eta-daytable th[scope=col]")).map(txt);
  check("(5) the table carries newly complete, newly counted, SLOs and objectives", ["Programs newly complete", "Programs newly counted as collected", "Course student learning outcomes (SLOs) added", "Course objectives added"].every((h) => heads.indexOf(h) >= 0), heads);
  // "2,530" is the retired fixed estimate (EST_DAILY.soonest). It is matched as a whole figure: on 2026-12-07 the live SLO
  // count read 42,530, the bare pattern matched inside it, and main went red (S776n).
  check("(5) ⭐ the fixed SLO estimate is gone once both weeks are measured", B.outMeasured.soonest && B.outMeasured.latest && !/fixed estimate|(?:^|[^0-9,])2,530(?![0-9])|courses a night, from reading/.test(txt(root)), txt(root).match(/.{60}fixed estimate.{60}/));
  check("(5) no page text says the date comes from complete alone", !/(daily count of|baseline from the daily count of) programs active in COCI complete|7-day complete ÷ 7/.test(txt(root)));

  let fail = 0;
  results.forEach(([n, ok, info]) => { console.log((ok ? "ok   " : "FAIL ") + n + (ok || info === undefined ? "" : "\n       " + JSON.stringify(info))); if (!ok) fail++; });
  console.log((results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
