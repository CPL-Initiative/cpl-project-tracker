// Sam's compact Phase 1 Dates widget (2026-11-29, #3998): the guard on his rulings, computed from the committed files so
// it holds on every data day.
//   (1) ⭐ no hard-coded first-listed days: the Programs line reads commons_history.json `collected_first`, which
//       kb/_collected_first_listed.py stamps from every census, and the stamp is current.
//   (2) ⭐ each day's named-gap programs on the Programs line are the stamped first-listed count.
//   (3) ⭐ a later counting-change day's bar-rule programs are starred, and stay out of the 7-day pace and the axis.
//   (4) ⭐ only a day the headline marks counting_change is a rule day: a program collected with a gap on an ordinary day
//       is collection, in the pace, never starred.
//   (5) the date is the program-records date, and Need is what is left over the days to it.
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
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_front.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const FRONT = fs.readFileSync("commons_front.js", "utf8");

function load(over) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html#commons", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {};
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.CPL_SESSION = { get: () => null, isFresh: () => true, authHeaders: (x) => x || {} };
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
  check("(5) the Programs ETA is the program-records date, and Need is left over the days to it",
    stat[8] === new Date(R.doneN * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
    && stat[5] === fmt(Math.round(R.left / (R.doneN - lastN))) + "/d" && stat[6] === fmt(R.left), stat);

  // (4) an ordinary day that collects with a gap: a fixture day after the last, gaps_noted up 40, no counting_change
  const next = new Date((lastN + 1) * 86400000).toISOString().slice(0, 10), lastH = H[lastDay];
  const PR2 = JSON.parse(JSON.stringify(PR)); PR2.headline.push({ day: next, active: lastH.active, complete: lastH.complete + 5, colleges: lastH.colleges, gaps_noted: (lastH.gaps_noted || 0) + 40 });
  const H2 = JSON.parse(JSON.stringify(HIST)); H2.collected_first[next] = [30, 10];
  const y = load({ "kb/status/program-requirements.json": PR2, "kb/status/commons_history.json": H2 }); await y.M.boot(); await settle();
  const r2 = sidebarRows(y).filter((r) => r.Day === shortDay(lastN + 1))[0], s2 = Array.from(y.d.querySelectorAll(".cmf-eta .cmf-stat tbody tr")[0].cells).map(txt);
  check("(4) ⭐ an ordinary day's gap-collected programs are collection: drawn whole, never starred", r2 && r2.Drawn === "45" && r2["Named gap"] === "40" && !(r2["Bar rule"] || "") && s2[2] === "45", [r2, s2[2]]);

  let fail = 0;
  results.forEach(([n, ok, info]) => { console.log((ok ? "ok   " : "FAIL ") + n + (ok || info === undefined ? "" : "\n       " + JSON.stringify(info))); if (!ok) fail++; });
  console.log((results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
