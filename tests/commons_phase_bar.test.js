// Phase 1, one slim bar on the lists page (Sam, 2026-12-24: "a magic progress bar at the top that showed where we've been,
// are going, and eta"; College Collections, step 3).
//
// WHAT THIS GUARDS:
//   (S) the bar shows the front page's own figures: the same counts, shares and dates as its Phase 1 Dates box, from the block
//       scripts/build_priority_items.js writes; the Curate share counts the four dated lists, never subject work;
//   (B) the bar's words, its three parts and its accessible name; a phone's words carry the share and the date;
//   (D) Details opens in place, with every line, both notes, both charts and each day in words; it holds no link;
//   (T) with no block, or a figure the block does not hold, the bar reads TBA, never a zero.
"use strict";
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, ".."), B = require(path.join(ROOT, "scripts/build_priority_items.js"));
let n = 0, bad = 0;
function check(name, ok, why) { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + why + "]")); }
const settle = () => new Promise((r) => setTimeout(r, 60)), txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : "");
const num = (s) => +String(s).replace(/[^\d.]/g, "");

async function lists(prio) {
  const dom = new JSDOM('<!doctype html><body><div id="commons-root"></div></body>', { url: "https://example.org/index.html#commons/lists/courses", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window;
  w.Element.prototype.scrollIntoView = function () {};
  w.localStorage.setItem("cpl_team_pass", "phrase");
  w.fetch = (u) => { const b = /priority_items\.json/.test(String(u)) ? prio : {}; return Promise.resolve({ ok: b !== null, status: b === null ? 404 : 200, json: () => Promise.resolve(b), text: () => Promise.resolve(JSON.stringify(b)) }); };
  for (const f of ["team_phrase.js", "commons_jobs.js", "commons_canonical_lists.js"]) { const s = w.document.createElement("script"); s.textContent = fs.readFileSync(path.join(ROOT, f), "utf8"); w.document.body.appendChild(s); }
  await w.CPL_CANONICAL_LISTS.boot(w.document.getElementById("commons-root"), "ppm");
  await settle();
  return { w, $: (s) => w.document.querySelector(s), $$: (s) => Array.from(w.document.querySelectorAll(s)) };
}

(async function () {
  const F = await B.loadPage({}), P = JSON.parse(JSON.stringify(F.F.phaseOne(F.M))), line = (k) => P.lines.find((l) => l.key === k);
  const rows = Array.from(F.w.document.querySelectorAll(".cmf-stat tbody tr")).map((r) => Array.from(r.children).map(txt));
  const box = (name) => rows.find((r) => r[0] === name);
  const sd = (iso) => (iso ? new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "TBA");
  [["programs", "Programs"], ["slos", "Courses w/ SLOs"], ["objectives", "Courses w/ objectives"], ["curate", "Curate ETA"]].forEach(([k, name]) => {
    const l = line(k), r = box(name);
    check("(S) ⭐ " + name + ": what is left, the share and the date match the front page", !!r && num(r[6]) === l.left && num(r[7]) === Math.round(l.n / l.of * 100) && r[8] === sd(l.eta), JSON.stringify([l, r]));
    check("(S) " + name + ": done and left make the total", l.of - l.n === l.left, l.of - l.n + " " + l.left);
  });
  const credit = F.M.curation.refs.filter((r) => r.credit).reduce((s, r) => s + r.of, 0);
  check("(S) ⭐ the Curate share leaves credit-only subject work out", line("curate").of === F.M.curation.refs.filter((r) => !r.credit).reduce((s, r) => s + r.of, 0) && credit > 0, credit);
  check("(S) 30 days each, oldest first", ["collect", "curate"].every((k) => P.daily[k].length === 30 && P.daily[k][0].day < P.daily[k][29].day));
  F.w.close();

  const X = { items: [], card_items: [], generated_at: "2026-12-25T17:00:00Z", phase1: { census_at: "2026-12-25T08:20:00Z", collect_day: "2026-12-25", curate_day: "2026-12-25",
    lines: [{ key: "programs", words: "Programs", unit: "programs", n: 900, of: 1000, left: 100, done14: 50, p7: 2, need: 4, eta: "2027-01-17" }, { key: "curate", words: "Items to curate, four lists", unit: "items", n: 60, of: 200, left: 140, done14: null, p7: null, need: null, eta: null }],
    notes: { collect: "Set by program records.", curate: "TBA: common courses curated nothing in the last 7 days." },
    daily: { collect: [{ day: "2026-12-23", n: 3 }, { day: "2026-12-24", n: 700, change: "a counting rule" }, { day: "2026-12-25", n: 5 }], curate: [{ day: "2026-12-24", n: null }, { day: "2026-12-25", n: 0 }] } } };
  const L = await lists(X), long = L.$$(".ccol-phase-long").map(txt), short = L.$$(".ccol-phase-short").map(txt), bar = L.$$(".ccol-phase-bar"), wide = (e) => Array.from(e.children).map((i) => parseFloat(i.style.width));
  check("(B) ⭐ the words", long.join("|") === "Collect: 900 of 1,000 programs (90.0%), ETA January 17, 2027|Curate: 60 of 200 items (30.0%), ETA TBA", long.join("|"));
  check("(B) a phone's words", short.join("|") === "Collect: 90.0%, ETA January 17, 2027|Curate: 30.0%, ETA TBA", short.join("|"));
  check("(B) ⭐ done before, then the last 14 days, then what is left", wide(bar[0]).join() === "85,5" && wide(bar[1]).join() === "30,0", bar.map((b) => wide(b).join()).join("|"));
  check("(B) the bar says it in words", bar[0].getAttribute("aria-label") === "Collect progress: 900 of 1,000 programs (90.0%), 50 done in the last 14 days, 100 left.", bar[0].getAttribute("aria-label"));
  L.$("#ccol-phase-more").click();
  const D = L.$("#ccol-phase-details");
  check("(D) ⭐ Details opens in place and keeps the focus on its control", !!D && L.$("#ccol-phase-more").getAttribute("aria-expanded") === "true" && L.w.document.activeElement.id === "ccol-phase-more");
  check("(D) every line, both notes, both charts, and no link but the two to the plan", L.$$("#ccol-phase-details [data-line]").length === 2 && /Set by program records\./.test(txt(D)) && /curated nothing/.test(txt(D)) && L.$$(".ccol-phase-fig").length === 2 && Array.from(D.querySelectorAll("a")).map((l) => l.getAttribute("href")).join() === "library/college-collections-plan/,#commons/bar/more/eta");
  check("(D) ⭐ a counting change never sets the scale, is left off the line and is named in words", /Up to 5 a day\./.test(txt(L.$(".ccol-phase-fig"))) && (L.$(".ccol-phase-line").getAttribute("d").match(/[ML]/g) || []).length === 2 &&
    /Left off the line: Dec 24, 2026, when what is counted changed\./.test(txt(L.$(".ccol-phase-scale"))) && /700, with a counting change/.test(txt(L.$(".ccol-phase-daily"))), txt(L.$(".ccol-phase-fig")));
  const alone = L.$(".ccol-phase-line").getAttribute("d"), css = Array.from(L.w.document.querySelectorAll("style")).map((e) => e.textContent).join("");
  check("(D) ⭐ a day that stands alone on a chart draws a point, since a move with no line draws nothing", /^M[\d.]+ [\d.]+h0M[\d.]+ [\d.]+h0$/.test(alone) && /\.ccol-phase-line\{[^}]*stroke-linecap:round/.test(css), alone);
  const plot = L.$(".ccol-phase-chart"); plot.dispatchEvent(new L.w.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
  check("(D) the arrow keys read a day", /December 24, 2026: 700 programs collected, with a change that day in what is counted\./.test(txt(L.$(".ccol-phase-say"))), txt(L.$(".ccol-phase-say")));
  check("(D) a day with no count says so", /No count/.test(txt(L.$(".ccol-phase-daily"))));
  L.$("#ccol-phase-more").click();
  check("(D) and closes", !L.$("#ccol-phase-details"));
  const O = await lists(Object.assign({}, X, { phase1: Object.assign({}, X.phase1, { census_at: null }) }));
  O.$("#ccol-phase-more").click();
  check("(D) ⭐ with no census time, Details names the day of the collection", /Collect was counted on Dec(ember)? 25, 2026, Curate on/.test(txt(O.$(".ccol-phase-asof"))), txt(O.$(".ccol-phase-asof")));
  const T = await lists(Object.assign({}, X, { phase1: undefined }));
  check("(T) ⭐ no block reads TBA, with no Details to open", T.$$(".ccol-phase-long").map(txt).join("|") === "Collect: ETA TBA|Curate: ETA TBA" && !T.$("#ccol-phase-more"), T.$$(".ccol-phase-long").map(txt).join("|"));
  console.log((n - bad) + "/" + n + " passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
