// Sam's compact Phase 1 Dates widget (2026-11-29, #3998): the guard on his rulings, computed from the committed files so
// it holds on every data day.
//   (1) ⭐ no hard-coded first-listed days: the Programs line reads commons_history.json `collected_first`, which
//       kb/_collected_first_listed.py stamps from every census, and the stamp is current.
//   (2) ⭐ each day's named-gap programs on the Programs line are the stamped first-listed count.
//   (3) ⭐ a later counting-change day's bar-rule programs are starred, and stay out of the 7-day pace and the axis.
//   (4) ⭐ only a day the headline marks counting_change is a rule day: a program collected with a gap on an ordinary day
//       is collection, in the pace, never starred.
//   (5) the date is the program-records date, and Need is what is left over the days to it.
//   (6) ⭐ COB-30 item 1: "today" is the PT day the page is read on. Read the morning after the last census, the Collect
//       axis and the Today column name the last census's stamp, the screen-reader caption says the census has not run
//       today, and no point is drawn for today; read on the census day, they say today.
//   (7) ⭐ COB-30's default for Sam: Curate's Nov 19 course-universe shrink is a counting-change day: drawn with an
//       asterisk, out of the 7-day pace and out of the done behind the date. The date is the four references' 14-day
//       burndown with its ratchet (S812, COBIx's audit of Dec 15, in place of the summed 30-day pace), restated here.
//   (9) ⭐ Sam, 2026-11-30: no "by a person" / "by rules" split of Curate renders; the totals stay.
//   (8) ⭐ COB-30 item 5: 10px, weight 400, throughout the widget; the one bold is the table's ETA dates, and no rule
//       with !important sets another size.
// Run from repo root: `node tests/commons_phase1_widget.test.js` (or `npm test`).
"use strict";
const fs = require("fs");
const { spawnSync } = require("child_process");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, info) { results.push([name, !!cond, info]); }
function J(p) { return JSON.parse(fs.readFileSync(p, "utf8")); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const fmt = (n) => Number(n).toLocaleString("en-US");
const dnum = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000;
const shortDay = (n) => new Date(n * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const FRONT = fs.readFileSync("commons_front.js", "utf8");

function load(over) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html#commons", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.CPL_SESSION = { get: () => null, isFresh: () => true, authHeaders: (x) => x || {} };
  if (over && typeof over.__now === "number") w.Date.now = () => over.__now;   // the moment the page is read
  w.fetch = function (url) {
    const u = String(url).split("?")[0];
    if (over && over[u]) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(over[u]))) });
    if (/^kb\//.test(u) && fs.existsSync(u)) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(J(u)) });
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
/* A stat-table line read by its name, never its position (S812, COBIx's audit of Dec 15, put Courses w/ objectives just
   above Curate ETA). */
function statLine(x, name) { return Array.from(x.d.querySelectorAll(".cmf-eta .cmf-stat tbody tr")).find((tr) => txt(tr.querySelector("th")) === name); }
function sidebarRows(x) {
  x.d.querySelector(".cmf-eta .cmf-stat tbody tr th button").click();
  const side = x.d.getElementById("cmf-line"), heads = Array.from(side.querySelectorAll(".cmf-table thead th")).map(txt);
  const rows = Array.from(side.querySelectorAll(".cmf-table tbody tr")).map((r) => { const c = Array.from(r.cells).map(txt), o = {}; heads.forEach((h, i) => { o[h] = c[i]; }); return o; });
  x.d.getElementById("cmf-line-close").click();
  return rows;
}

(async () => {
  const PR = J("kb/status/program-requirements.json"), HIST = J("kb/status/commons_history.json"), CF = HIST.collected_first || {};

  // (1)
  check("(1) ⭐ no hard-coded first-listed days in the page", !/NAMED_FIRST|"2026-11-19": 93/.test(FRONT) && /HIST\.collected_first/.test(FRONT));
  const st = spawnSync("python3", ["kb/_collected_first_listed.py", "--check"], { encoding: "utf8" });
  check("(1) ⭐ the stamped first-listed series is current with the census", st.status === 0, st.stdout + st.stderr);
  const census = J("kb/status/harvest_gap_census.json").collected_with_gaps;
  const sum = Object.values(CF).reduce((a, v) => a + v[0] + v[1], 0);
  check("(1) the stamped days add up to the census's collected with gaps", sum === census.programs, [sum, census.programs]);

  // (2) and (3), on the committed files
  const x = load(); await x.M.boot(); await settle();
  const rows = sidebarRows(x);
  const H = {}; PR.headline.forEach((h) => { H[h.day] = h; });
  const days = PR.headline.map((h) => h.day), ruleDays = days.filter((d) => H[d].counting_change), laterRule = new Set(ruleDays.slice(1));
  const lastDay = days[days.length - 1], lastN = dnum(lastDay);
  const byLabel = {}; rows.forEach((r) => { byLabel[r.Day] = r; });
  const named = days.filter((d) => dnum(d) > lastN - 30).map((d) => {
    const v = CF[d] || [0, 0], r = byLabel[shortDay(dnum(d))];
    return { d, ok: r && r["Named gap"] === fmt(v[0] + (laterRule.has(d) ? 0 : v[1])) && (!laterRule.has(d) || (r["Bar rule"] || "") === (v[1] ? fmt(v[1]) : "")), r, v };
  });
  check("(2) ⭐ each day's named-gap programs are the stamped first-listed count", rows.length === 30 && named.every((q) => q.ok), named.filter((q) => !q.ok).map((q) => q.d + " " + JSON.stringify(q.r) + " " + JSON.stringify(q.v)).slice(0, 3));
  const stat = Array.from(x.d.querySelectorAll(".cmf-eta .cmf-stat tbody tr")[0].cells).map(txt);   // Line, 30 days, Today, 7d, trend, Need, Left, Collected, ETA
  const lastBar = laterRule.has(lastDay) ? (CF[lastDay] || [0, 0])[1] : 0;
  check("(3) ⭐ a later rule day's bar-rule programs are starred in Today, and only then", lastBar > 0 ? /\*$/.test(stat[2]) : !/\*/.test(stat[2]), stat[2]);
  const vp = (d) => { const p = days[days.indexOf(d) - 1]; const c = Math.max(0, H[d].complete - H[p].complete), v = CF[d] || [0, 0]; return c + v[0] + (laterRule.has(d) ? 0 : v[1]); };
  const R = x.w.CPL_PROGRAM_RECORDS.compute(PR), win = days.filter((d) => dnum(d) > R.fromN && dnum(d) <= lastN);
  const p7 = win.reduce((a, d) => a + vp(d), 0) / (lastN - R.fromN);
  check("(3) ⭐ the 7-day pace leaves the bar-rule programs out (" + Math.round(p7) + "/d)", stat[3] === fmt(Math.round(p7)) + "/d", stat[3]);
  const axis = txt(x.d.querySelector("#cmf-eta-collect .cmf-axis.cmf-sr"));
  const axMax = +((axis.match(/up to ([\d,]+)/) || [])[1] || "0").replace(/,/g, "");
  check("(3) ⭐ the spike never sets the axis", lastBar > 0 ? axMax < vp(lastDay) + lastBar : true, axis);

  // (5)
  /* What is left comes from the one model (CPL_PROGRAM_RECORDS.compute), so the tail rule's switch moves the page and
     this check together (hunt-commons-tail-rule-off-six-checks-s803n). A met target dates the headline day, reads 0 left
     and needs no pace (TBA); the same file with the last day's tail removed leaves programs to collect, so Need is
     checked against the days to the date on every run. */
  const sd = (n) => new Date(n * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const etaOk = (st, M, lN) => M.left > 0
    ? st[8] === sd(M.doneN) && st[5] === fmt(Math.round(M.left / (M.doneN - lN))) + "/d" && st[6] === fmt(M.left)
    : st[8] === sd(lN) && M.doneN === lN && st[5] === "TBA/d" && st[6] === "0";
  check("(5) the Programs ETA is the program-records date, and Need is left over the days to it", etaOk(stat, R, lastN), stat);
  const PRL = JSON.parse(JSON.stringify(PR)); delete PRL.headline[PRL.headline.length - 1].tail;
  const xl = load({ "kb/status/program-requirements.json": PRL }); await xl.M.boot(); await settle();
  const RL = xl.w.CPL_PROGRAM_RECORDS.compute(PRL), statL = Array.from(xl.d.querySelectorAll(".cmf-eta .cmf-stat tbody tr")[0].cells).map(txt);
  check("(5) ⭐ …and with programs left, the ETA is the pace date and Need is left over the days to it", RL.left > 0 && RL.doneN > lastN && etaOk(statL, RL, lastN), statL);

  // (4) an ordinary day that collects with a gap: a fixture day after the last, gaps_noted up 40, no counting_change
  const next = new Date((lastN + 1) * 86400000).toISOString().slice(0, 10), lastH = H[lastDay];
  const PR2 = JSON.parse(JSON.stringify(PR)); PR2.headline.push({ day: next, active: lastH.active, complete: lastH.complete + 5, colleges: lastH.colleges, gaps_noted: (lastH.gaps_noted || 0) + 40 });
  const H2 = JSON.parse(JSON.stringify(HIST)); H2.collected_first[next] = [30, 10];
  const y = load({ "kb/status/program-requirements.json": PR2, "kb/status/commons_history.json": H2 }); await y.M.boot(); await settle();
  const r2 = sidebarRows(y).filter((r) => r.Day === shortDay(lastN + 1))[0], s2 = Array.from(y.d.querySelectorAll(".cmf-eta .cmf-stat tbody tr")[0].cells).map(txt);
  check("(4) ⭐ an ordinary day's gap-collected programs are collection: drawn whole, never starred", r2 && r2.Drawn === "45" && r2["Named gap"] === "40" && !(r2["Bar rule"] || "") && s2[2] === "45", [r2, s2[2]]);

  // (6) the morning after the last census (8 AM PT the next day), then the census day itself (noon PT)
  const D0 = J("kb/status/commons_data.json"), at = Date.parse(String((D0.census_live || {}).at || (D0.live || {}).read_at).trim().replace(" ", "T"));
  const pt = (ms, o) => new Date(ms).toLocaleString("en-US", Object.assign({ timeZone: "America/Los_Angeles" }, o));
  const stampWords = "last census " + pt(at, { month: "short", day: "numeric" }) + ", " + pt(at, { hour: "numeric", minute: "2-digit" }) + " PT";
  const s1 = load({ __now: (lastN + 1) * 86400000 + 16 * 3600000 }); await s1.M.boot(); await settle();
  const ax1 = Array.from(s1.d.querySelectorAll("#cmf-eta-collect .cmf-axis-x2 span")).map(txt), th1 = Array.from(s1.d.querySelectorAll(".cmf-eta .cmf-stat thead th"));
  const cap1 = txt(s1.d.querySelector(".cmf-eta .cmf-stat caption")), rows1 = sidebarRows(s1);
  check("(6) ⭐ the morning after: the Collect axis names the last census's stamp, never today", ax1.indexOf(stampWords) >= 0 && !ax1.some((t) => /today/.test(t)), [ax1, stampWords]);
  check("(6) ⭐ the morning after: the Today column reads as of the census day, its stamp in the header's title",
    txt(th1[2]) === "As of " + shortDay(lastN) && th1[2].getAttribute("title") === stampWords, [txt(th1[2]), th1[2].getAttribute("title")]);
  check("(6) ⭐ the caption names the stamp and says the census has not run today (no hard-coded day)",
    /the census has not run today/.test(cap1) && cap1.indexOf(pt(at, { hour: "numeric", minute: "2-digit" }) + " PT") >= 0 && !/November 29's figure/.test(FRONT), cap1);
  check("(6) ⭐ no point is invented for today: the Programs line still ends on the census day", rows1.length === 30 && rows1[rows1.length - 1].Day === shortDay(lastN), rows1.slice(-1));
  const t2 = load({ __now: lastN * 86400000 + 20 * 3600000 }); await t2.M.boot(); await settle();
  const ax2 = Array.from(t2.d.querySelectorAll("#cmf-eta-collect .cmf-axis-x2 span")).map(txt), th2 = txt(t2.d.querySelectorAll(".cmf-eta .cmf-stat thead th")[2]);
  check("(6) on the census day the axis and the column say today", ax2.indexOf(shortDay(lastN) + " today") >= 0 && th2 === "Today" && /from today's census/.test(txt(t2.d.querySelector(".cmf-eta .cmf-stat caption"))), [ax2, th2]);

  // The widget's CUR_REFS less subject_work, which is credit only (Sam, 2026-11-30, 1:55 PM PT): it never joins the
  // pace behind the date or Left, so the expected date reads the four dated references alone.
  const CUR_KEYS = ["exhibit", "course", "cr", "subjects"];
  // (7) a pinned fixture of the pairs through Nov 30 (tests/fixtures), so Nov 19 sits inside the 14-day window and a
  // daily run that restamps a past day (2026-12-01 stamped subject_work back to Nov 28) cannot move the expectation
  const HP = JSON.parse(JSON.stringify(HIST)); HP.pairs = J("tests/fixtures/commons_history_pairs_2026-11-30.json").pairs;
  const pk = Object.keys(HP.pairs).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort(), pN = dnum(pk[pk.length - 1]);
  const pv =(n, k) => { const r = HP.pairs[new Date(n * 86400000).toISOString().slice(0, 10)], x = r && r[k];
    return Array.isArray(x) && typeof x[0] === "number" && typeof x[1] === "number" ? x : null; };
  /* The Curate date is the four references' burndown (S812, COBIx's audit of Dec 15, in place of the summed 30-day
     pace), restated here from the pairs: a day's done is its settled rise plus the open items set aside (a universe
     that shrinks); settled items leaving with the universe are retired, neither done nor a loss; universe growth and
     reopened items are added. The rate is done over the last 14 days (from the newest day at least 14 days back) over
     the days it spans, and on a day left fell and nothing was added the date never moves later. A counting-change day
     adds nothing to done: Nov 19's course universe (CUR_RULE_DAYS). */
  const NOV19 = dnum("2026-11-19");
  function curDate(countNov19) {
    const seen = {}, rows = [];
    pk.map(dnum).filter((n) => CUR_KEYS.some((k) => pv(n, k))).forEach((n) => {
      const r = { n, left: 0, done: 0, added: 0 };
      CUR_KEYS.forEach((k) => {
        const b = pv(n, k), q = seen[k];
        if (!b) { if (q != null) r.left += Math.max(0, pv(q, k)[1] - pv(q, k)[0]); return; }
        r.left += Math.max(0, b[1] - b[0]);
        if (q != null) {
          const a = pv(q, k), shrink = Math.max(0, a[1] - b[1]), drop = Math.max(0, a[0] - b[0]), retired = Math.min(shrink, drop);
          r.added += Math.max(0, b[1] - a[1]) + drop - retired;
          if (countNov19 || !(n === NOV19 && k === "course")) r.done += Math.max(0, b[0] - a[0]) + shrink - retired;
        }
        seen[k] = n;
      });
      let from = rows.length ? 0 : null;
      for (let j = rows.length - 1; j >= 0; j--) if (rows[j].n <= n - 14) { from = j; break; }
      const span = from == null ? 0 : n - rows[from].n, sum = from == null ? 0 : rows.slice(from + 1).reduce((t, x) => t + x.done, 0) + r.done;
      const rate = span >= 7 ? sum / span : null, raw = r.left <= 0 ? n : rate > 0 ? n + Math.ceil(r.left / rate) : null, prev = rows[rows.length - 1];
      r.dateN = prev && prev.dateN != null && r.left < prev.left && r.added === 0 ? (raw == null ? prev.dateN : Math.min(raw, prev.dateN)) : raw;
      rows.push(r);
    });
    return rows[rows.length - 1].dateN;
  }
  const c19 = pv(NOV19, "course"), c18 = pv(NOV19 - 1, "course");
  const nov19 = Math.max(0, c18[1] - c19[1]) - Math.min(Math.max(0, c18[1] - c19[1]), Math.max(0, c18[0] - c19[0]));   // set aside, less retired
  const dateN = curDate(false), dateIn = curDate(true);
  const q = load({ "kb/status/commons_history.json": HP }); await q.M.boot(); await settle();
  const qrow = Array.from(statLine(q, "Curate ETA").cells).map(txt);
  const longD = (n) => new Date(n * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  check("(7) ⭐ the Curate date leaves Nov 19's " + fmt(nov19) + " course-universe shrink out of the 14-day burndown (" + longD(dateN) + "; counted, it would read " + longD(dateIn) + ")",
    nov19 > 0 && dateN != null && dateIn !== dateN && qrow[8] === longD(dateN), [qrow[8], longD(dateN), longD(dateIn)]);
  statLine(q, "Curate ETA").querySelector("th button").click();
  const qside = q.d.getElementById("cmf-line"), q19 = Array.from(qside.querySelectorAll(".cmf-table tbody tr")).map((r) => Array.from(r.cells).map(txt)).filter((c) => c[0] === "Nov 19")[0];
  check("(7) ⭐ Nov 19 is drawn whole and asterisked, named a counting change", q19 && /^[\d,]+\* \(/.test(q19[1]) && /counting change/.test(q19[1]) && q.d.querySelectorAll("#cmf-eta-curate .cmf-star").length === 1, q19);
  // COB-30 item 3: the subject_work pair the builder stamps is a Curate unit: its rise is the day's curation, its
  // remaining (held courses still waiting) joins Left.
  const HS = JSON.parse(JSON.stringify(HP)), pk1 = pk[pk.length - 2], pk2 = pk[pk.length - 1];
  HS.pairs[pk1].subject_work = [10, 67, null]; HS.pairs[pk2].subject_work = [13, 70, null];
  const s3 = load({ "kb/status/commons_history.json": HS }); await s3.M.boot(); await settle();
  const srow = Array.from(statLine(s3, "Curate ETA").cells).map(txt);
  const num = (t) => +String(t).replace(/[^\d]/g, "");
  const a1 = HP.pairs[pk1].subject_work, a2 = HP.pairs[pk2].subject_work;
  const hpRise = a1 && a2 ? Math.max(0, (a2[0] - a1[0]) + Math.max(0, a1[1] - a2[1])) : 0, hpLeft = a2 ? Math.max(0, a2[1] - a2[0]) : 0;
  check("(7) ⭐ subject work after 247/247 is credit only: three saves on the last day add to that day's curation, its waiting courses never join Left, the date stays",
    num(srow[2]) === num(qrow[2]) - hpRise + 3 && num(srow[6]) === num(qrow[6]) && srow[8] === qrow[8], [qrow[2], srow[2], qrow[6], srow[6], qrow[8], srow[8]]);
  // COBIx on #4014: a 3-day subject_work series with no rise leaves the date where the four references put it (no TBA).
  const HT = JSON.parse(JSON.stringify(HP)); pk.slice(-3).forEach((k) => { HT.pairs[k].subject_work = [0, 57, null]; });
  const t3 = load({ "kb/status/commons_history.json": HT }); await t3.M.boot(); await settle();
  const trow = Array.from(statLine(t3, "Curate ETA").cells).map(txt);
  check("(7) ⭐ a 3-day subject_work series with no rise leaves the Curate date where the four references put it", trow[8] === qrow[8] && !/TBA/.test(trow[8]), [qrow[8], trow[8]]);
  check("(7) the curate axis never says today for a day that is not the PT day", !Array.from(q.d.querySelectorAll("#cmf-eta-curate .cmf-axis-x2 span")).map(txt).some((t) => /today/.test(t)) || pN === dnum(new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" })));

  // (9) Sam, 2026-11-30, 2:56 PM PT: the widget drops the Curate split into "by a person" and "by rules"; the totals stay.
  const SPLIT = /by a person|by rules|\bby hand\b|a person[’']s own edits/i;
  const curM = (FRONT.match(/function curationMethod\(M\) \{[\s\S]*?\n  \}\n/) || [""])[0];
  check("(9) ⭐ the Curate method text names no person/rules split, and still gives each reference's curated total",
    curM.length > 0 && !SPLIT.test(curM) && /" were curated"/.test(curM), curM.slice(0, 200));
  const seen = [txt(x.d.querySelector(".cmf-eta"))];
  Array.from(x.d.querySelectorAll(".cmf-eta .cmf-stat tbody tr th button")).forEach((b) => {
    b.click(); const side = x.d.getElementById("cmf-line"); seen.push(txt(side));
    const close = x.d.getElementById("cmf-line-close"); if (close) close.click();
  });
  check("(9) ⭐ no person/rules split renders in the widget or any of its sidebars", seen.length > 1 && seen.every((s) => !SPLIT.test(s)),
    seen.map((s) => (s.match(SPLIT) || [""])[0]));

  // (8) the widget's type, from the stylesheet the page injects
  const css = Array.from(x.d.querySelectorAll("style")).map((s) => s.textContent).join("\n");
  const rules = css.split("}").map((r) => r.split("{")).filter((r) => r.length === 2).map((r) => ({ sel: r[0].trim(), body: r[1] }));
  const inWidget = rules.filter((r) => /cmf-eta-two/.test(r.sel));
  const sizes = inWidget.filter((r) => /font-size:[^;]*!important/.test(r.body)).map((r) => (r.body.match(/font-size:\s*([^;!]+)/) || [])[1].trim());
  const bolds = inWidget.filter((r) => /font-weight:\s*(?!400)[^;]*!important/.test(r.body)).map((r) => r.sel);
  check("(8) ⭐ a 10px catch-all over the whole widget, and every !important size in it is 10px",
    inWidget.some((r) => /^\.cmf-eta\.cmf-eta-two, \.cmf-eta\.cmf-eta-two \*$/.test(r.sel) && /font-size:10px !important/.test(r.body)) && sizes.length > 0 && sizes.every((s) => s === "10px"), sizes);
  check("(8) ⭐ weight 400 throughout; the one bold is the table's ETA dates", inWidget.some((r) => /^\.cmf-eta\.cmf-eta-two, \.cmf-eta\.cmf-eta-two \*$/.test(r.sel) && /font-weight:400 !important/.test(r.body))
    && bolds.length === 1 && /td\.cmf-eta-cell/.test(bolds[0]), bolds);

  // (10) a day the census missed (2026-12-01 was written with no Nov 30): the day is no figure, the next day carries
  // the rise since the last count, and the 7-day pace and its line still draw (COBIx on #3371)
  const GAP = JSON.parse(JSON.stringify(PR)), gapDay = new Date((lastN - 1) * 86400000).toISOString().slice(0, 10);
  GAP.headline = GAP.headline.filter((h) => h.day !== gapDay);
  const g = load({ "kb/status/program-requirements.json": GAP }); await g.M.boot(); await settle();
  const gStat = Array.from(g.d.querySelectorAll(".cmf-eta .cmf-stat tbody tr")[0].cells).map(txt), gRows = sidebarRows(g);
  const gPrev = GAP.headline[GAP.headline.length - 2], gLast = GAP.headline[GAP.headline.length - 1];
  check("(10) ⭐ a missed census day never blanks the 7-day pace or its line", /^[\d,]+\/d$/.test(gStat[3]) && !!g.d.querySelector("#cmf-eta-collect .cmf-plot line.cmf-l-pace7"), gStat[3]);
  check("(10) the missed day reads no count, and the next day's Complete is the rise since the last count",
    gRows.length === 30 && gRows[28].Day === shortDay(lastN - 1) && gRows[28].Drawn === "no count" && gRows[29].Complete === fmt(Math.max(0, gLast.complete - gPrev.complete)), [gRows[28], gRows[29]]);

  let fail = 0;
  results.forEach(([n, ok, info]) => { console.log((ok ? "ok   " : "FAIL ") + n + (ok || info === undefined ? "" : "\n       " + JSON.stringify(info))); if (!ok) fail++; });
  console.log((results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
