// The Kinesiology doubt page reads every count from one set (Sam's Commons review, 2026-12-02, relayed on #3447 after
// PR #4063): the List's line said 14 cards, the note said 18 in all with 16 waiting, the page showed 14 bands, and
// KINE M1142 (First Aid and CPR) and M1656 (Healthful Living) appeared nowhere. Signed out, the "Where To?" box showed
// a red proxy error. Guards:
//   (1) ⭐ the line's doubt figure, the note's headline, data-doubt-listed and the bands on the page are one number,
//       even when the Commons' build and the file's description count say otherwise (the fixture makes them differ);
//   (2) ⭐ the note's tally adds up: every card kb/ccr_doubt.json names is listed, ruled, or waiting and not listed;
//   (3) ⭐ no card in the doubt set is silent: a waiting card with no band names why, from its state (folded into
//       another common course, banded under a larger M-ID, or no local course at all), and a ruled card is named;
//   (4) ⭐ a card a save or a merge settled (the file's `settled`) is named with how;
//   (5) ⭐ signed out, Where To? answers from its own directory or in one plain sentence: no error text, no red class;
//   (6) ⭐ the rulings marked for similar cards name an owner and a recheck date (COBIx, 2026-12-02, item 3);
//   (7) ⭐ an "as of" line dates the file's build and the rulings read, in PT, and calls the header's stamp the
//       dashboard's (item 5). The headline counts every waiting card, listed or not, as the Commons does (item 1).
// Mutations that turn it red: jobPass for "doubt" back to r.mids.some(...) (a course banded under a non-doubt M-ID
// adds a band: 1 fails); dropping the issue substitution in listLine (the line shows 99: 1 fails); dropping the
// unlisted clause or doubtWhere (2 and 3 fail); dropping the settled paragraph (4 fails); restoring
// setStatus(e.message, 'error') in quickstart.js (5 fails).
// Run from repo root: `npm test` (or `node tests/kin_doubt_one_set.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").trim().replace(/\s+/g, " "); }
const SRC = fs.readFileSync("coci_lookup.js", "utf8");
const LIST_SRC = fs.readFileSync("commons_list.js", "utf8");
const QS = fs.readFileSync("quickstart.js", "utf8");
const WRITER = fs.readFileSync("cpl_writer.js", "utf8");

const LOOKUP = {
  _built_at: "2026-12-01",
  colleges: ["American River College", "Rio Hondo College", "Cypress College"],
  rows: [
    [0, "K1", "KIN", "10", "Foundations of Coaching", 3, "C", "0835.00: Physical Education", "", "", ""],
    [1, "K2", "KIN", "11", "Coaching Foundations", 3, "C", "0835.00: Physical Education", "", "", ""],
    [0, "K3", "KIN", "20", "Lifeguarding", 2, "C", "0835.00: Physical Education", "", "", ""],
    [1, "K4", "PE", "21", "Lifeguard Training", 2, "C", "0835.00: Physical Education", "", "", ""],
    [2, "K5", "KIN", "30", "Sports Psychology", 3, "C", "2001.00: Psychology", "", "", ""],
    [0, "K6", "HLTH", "5", "Personal Health", 3, "C", "0837.00: Health Education", "", "", ""],
    [1, "K7", "KIN", "40", "Fitness Walking", 1, "C", "0835.00: Physical Education", "", "", ""],
    [2, "K8", "KIN", "41", "Walking for Fitness", 1, "C", "0835.00: Physical Education", "", "", ""],
    [0, "K9", "KIN", "42", "Walking", 1, "C", "0835.00: Physical Education", "", "", ""]
  ]
};
// KINE M1001 and M1002 are waiting with bands; M1003 is ruled; M1004 folded into C-ID PH 100 (no members of its own);
// M1005's one course bands under the larger KINE M1009 (not in doubt); M1006 has no local course anywhere.
const MEMBERS = {
  generated_at: "2026-12-01 05:00",
  colleges: ["American River College", "Rio Hondo College", "Cypress College"],
  members: {
    "KINE M1001": [{ c: 0, cn: "K1" }, { c: 1, cn: "K2" }],
    "KINE M1002": [{ c: 0, cn: "K3" }, { c: 1, cn: "K4" }],
    "KINE M1003": [{ c: 2, cn: "K5" }],
    "PH 100": [{ c: 0, cn: "K6" }],
    "KINE M1009": [{ c: 1, cn: "K7" }, { c: 2, cn: "K8" }, { c: 0, cn: "K9" }],
    "KINE M1005": [{ c: 1, cn: "K7" }]
  }
};
const UC = { generated_at: "2026-12-01 03:30", mq_disciplines: ["Health", "Kinesiology"], rows: [
  { kind: "Course", id: "KINE M1001", title: "Foundations of Coaching", disc: "Kinesiology", id_system: "M-ID" },
  { kind: "Course", id: "KINE M1002", title: "Lifeguarding", disc: "Kinesiology", id_system: "M-ID" },
  { kind: "Course", id: "KINE M1003", title: "Sports Psychology", disc: "Kinesiology", id_system: "M-ID" },
  { kind: "Course", id: "PH 100", title: "Personal Health and Wellness", disc: "Health", id_system: "C-ID", consolidated_from: ["HLTH M1143", "KINE M1004"] },
  { kind: "Course", id: "KINE M1009", title: "Fitness Walking", disc: "Kinesiology", id_system: "M-ID" }] };
const card = (id, title, why) => ({ id, title, discipline: "Kinesiology", colleges: 2, members: 2, verdict: "for_a_curator", why,
  desc: [["Health", 0.2]], desc_kind: "desc_differs_clear", votes: {} });
// counts.description is 7 and the Commons' line says 99 on purpose: neither is the job's count, and neither may show.
const DOUBT = { schema: 1, discipline: "Kinesiology", generated_at: "2026-12-02T23:14:04Z", counts: { description: 7, top_only: 1, settled: 1 }, cards: [
  Object.assign(card("KINE M1001", "Foundations of Coaching", ["description"]), { carried: true }), card("KINE M1002", "Lifeguarding", ["top"]),
  card("KINE M1003", "Sports Psychology", ["description"]), card("KINE M1004", "Healthful Living", ["top"]),
  card("KINE M1005", "Walking", ["description"]), card("KINE M1006", "Stress Management", ["description"])],
  settled: [{ id: "KINE M1142", title: "First Aid and CPR", why: ["description", "top"], moved_to: "Health", at: "2026-11-28" }] };
// The rulings marked for similar cards, each with an owner and a recheck date (kb/ccr_procedures.json requests).
const PROCS = { requests: [
  { mid: "KINE M1150", state: "to_write", owner: "COBI (a session writes the rule)", recheck_on: "2026-12-09" },
  { mid: "KINE M1847", state: "to_write", owner: "COBI (a session writes the rule)", recheck_on: "2026-12-09" },
  { mid: "KINE M1999", state: "written", owner: "COBI", recheck_on: "2026-11-01" }] };
const COMMONS = { written_at: "2026-12-02T10:00:00Z", rows: [{ key: "course", title: "Common Course Reference",
  pair: [{ n: 10, of: 20, words: "cards ready", open: "#coci-lookup/courses" }],
  issues: [{ n: 99, words: "common courses (cards) whose catalog description reads as another discipline", open: "#coci-lookup/list/doubt" },
    { n: 1, words: "common courses (cards) carry a discipline no seed has touched, capped at 0.79", open: "#coci-lookup/list/seedless" },
    { n: 2, words: "common courses (cards) with a unit anomaly", open: "#coci-lookup/list/units" }] }] };
const RULED = [{ course_id: "_CCR_PROCEDURE_REQUEST::2026-11-09T03:00:00Z-KINE_M1003", reviewed_at: "2026-11-09T03:00:00Z",
  value: JSON.stringify({ mid: "KINE M1003", discipline_was: "Kinesiology", ruling: "keep", words: "Taught as sport.", similar: false }) }];

function tab() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="main-container"><div id="coci-lookup-root">Loading…</div></div></body></html>',
    { url: "https://example.org/#coci-lookup/list/doubt", runScripts: "dangerously" });
  const w = dom.window;
  w.CPL_COCI_LOOKUP = JSON.parse(JSON.stringify(LOOKUP));
  const ok = (v) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(v))) });
  w.fetch = function (url) {
    url = String(url);
    if (/kb_curation/.test(url) && /ccr_procedure_request/.test(url)) return ok(RULED);
    if (/kb_curation/.test(url)) return ok([]);
    if (/ccr_doubt\.json/.test(url)) return ok(DOUBT);
    if (/ccr_procedures\.json/.test(url)) return ok(PROCS);
    if (/status\/commons\.json/.test(url)) return ok(COMMONS);
    if (/row_audit\/latest\.json/.test(url)) return ok({ rows: [] });
    if (/csr_out\/latest\.json/.test(url)) return ok({ _mid_codes: { strays: [] } });
    return ok([]);
  };
  w.CPL_TABS = { loadScript: function (s, name, cb) {
    if (s === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = LIST_SRC; w.document.body.appendChild(e); }
    if (s === "unified_courses_members.js") w.CPL_UC_MEMBERS = JSON.parse(JSON.stringify(MEMBERS));
    if (s === "unified_courses_data.js") w.CPL_UNIFIED_COURSES = JSON.parse(JSON.stringify(UC));
    setTimeout(cb, 0);
  } };
  w.CPL_SESSION = { get: () => null, isFresh: () => false, ensureFresh: () => Promise.resolve(null) };
  w.CPL_REVIEWER_SIGNIN = { mountInto: function (m) { m.appendChild(w.document.createElement("form")); } };
  const e = w.document.createElement("script"); e.textContent = SRC; w.document.body.appendChild(e);
  w.CPL_COCI_LOOKUP_TAB.activate();
  return { w, d: w.document };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms) { const end = Date.now() + (ms || 5000); while (!fn() && Date.now() < end) await sleep(10); return fn(); }

function qsPage(fetchImpl) {
  const dom = new JSDOM("<!DOCTYPE html><html><body><div class='header'></div></body></html>", { runScripts: "outside-only", url: "https://example.org/" });
  const w = dom.window;
  w.CPL_REPORT_PROXY_URL = "https://proxy.example.org/";
  w.fetch = fetchImpl;
  w.eval(WRITER);
  w.eval(QS);
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return dom;
}
async function ask(dom, text) {
  const input = dom.window.document.getElementById("qs-input");
  input.value = text;
  input.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  await sleep(300);
  return dom.window.document.getElementById("qs-status");
}
// What the proxy answers a signed-out visitor: 401 with an error body, or no answer at all.
const refused = () => Promise.resolve({ ok: false, status: 401, json: () => Promise.resolve({ error: { message: "proxy: sign in required (401)" } }) });
const offline = () => Promise.reject(new TypeError("Failed to fetch"));

(async () => {
  {
    const t = tab();
    // The stat line on a phone (COBIx for Sam, 2026-12-24): a dot travels with the item after it, and one is one.
    const pieces = () => Array.from(t.d.querySelectorAll('[class$="sepitem"]'));
    await until(() => pieces().length >= 3);
    const said = pieces().map((n) => txt(n.children[1]));
    check("(line) each dot sits in one piece with the item after it, never alone on the line",
      pieces().length >= 3 && pieces().every((n) => n.children.length === 2 && txt(n.children[0]) === "\u00b7") && !Array.from(pieces()[0].parentNode.children).some((n) => txt(n) === "\u00b7"), said);
    check("(line) one card is said as one, and two as two", said.some((x) => /^1 common course \(card\) carries a discipline/.test(x)) && said.some((x) => /^2 common courses \(cards\) with a unit anomaly/.test(x)), said);
    await until(() => t.d.querySelector("[data-doubt-listed]") && /Healthful Living: its local courses now sit under/.test(txt(t.d.body)));
    const note = t.d.querySelector("[data-doubt-listed]");
    const listed = Number(note.getAttribute("data-doubt-listed"));
    const bands = Array.from(t.d.querySelectorAll("tr.ccl-band")).map((tr) => (/KINE M\d+|PH 100/.exec(txt(tr)) || [""])[0]);
    const lineText = txt(t.d.querySelector(".ccl-linebar, [aria-label='The reference at a glance']"));
    const head = /Common subject in doubt, Kinesiology: (\d+) common courses? waits? for a ruling: (\d+) listed here, and (\d+) more not listed \(([^)]*)\)/.exec(txt(note));
    const unlN = +note.getAttribute("data-doubt-unlisted");
    const lineN = /(\d+) common courses \(cards\) in doubt wait for a ruling on their common subject \(Kinesiology\)/.exec(lineText);
    check("(1) ⭐ the bands on the page are the waiting cards that have one, and only those",
      bands.slice().sort().join("|") === "KINE M1001|KINE M1002", bands.join("|"));
    // COBIx on the Kinesiology doubt page (2026-12-02): the headline counts every waiting card, as the Commons does, and
    // splits it into listed here and not listed, naming the unlisted.
    check("(1) ⭐ the note's headline counts every waiting card and splits it: listed (the bands) and not listed (named)",
      head && +head[1] === listed + unlN && +head[2] === listed && listed === bands.length && listed === 2 && +head[3] === unlN && unlN === 3 &&
      /KINE M1004/.test(head[4]), [head && head.slice(1), listed, bands.length, unlN]);
    check("(1) ⭐ the line's figure is the same waiting number, not the Commons build's 99 or the file's description count 7",
      lineN && +lineN[1] === listed + unlN && !/\b99\b/.test(lineText), lineText.slice(0, 400));
    const all = +note.getAttribute("data-doubt-all"), ruled = +note.getAttribute("data-doubt-ruled"), unl = +note.getAttribute("data-doubt-unlisted");
    check("(2) ⭐ the tally adds up: listed + ruled + waiting and not listed = every card in the file",
      all === DOUBT.cards.length && listed + ruled + unl === all && ruled === 1 && unl === 3, [all, listed, ruled, unl]);
    const tally = txt(t.d.querySelector(".ccl-doubt-tally"));
    check("(2) the tally's words carry the same numbers",
      new RegExp("left " + all + " common courses in doubt: " + listed + " listed below; " + ruled + " ruled so far \\(KINE M1003 on 2026-11-09\\)").test(tally) &&
      new RegExp("and " + unl + " waiting for a ruling but not listed").test(tally), tally);
    check("(3) ⭐ a card folded into another common course names where its local courses sit",
      /KINE M1004, Healthful Living: its local courses now sit under PH 100, Personal Health and Wellness \(common subject Health\)/.test(tally), tally);
    check("(3) ⭐ a card whose course bands under a larger M-ID says so",
      /KINE M1005, Walking: its local courses band under KINE M1009, which holds more of them/.test(tally), tally);
    check("(3) ⭐ a card with no local course anywhere says so", /KINE M1006, Stress Management: no local course in today's List sits under it/.test(tally), tally);
    const page = txt(t.d.body);
    const silent = DOUBT.cards.map((c) => c.id).filter((id) => bands.indexOf(id) < 0 && page.indexOf(id) < 0);
    check("(3) ⭐ no card in the doubt set is silent: each is a band or named in words", silent.length === 0, silent);
    const settled = t.d.querySelector("[data-doubt-settled]");
    check("(4) ⭐ a card a save settled is named with how", settled && settled.getAttribute("data-doubt-settled") === "1" &&
      /KINE M1142, First Aid and CPR, moved to Health on 2026-11-28/.test(txt(settled)), settled && txt(settled));
    // COBIx on the Kinesiology doubt page (2026-12-02), items 3 and 5.
    const sim = t.d.querySelector(".ccl-doubt-similar");
    check("(6) ⭐ the rulings marked for similar cards name an owner and a recheck date, and a written one leaves the count",
      sim && sim.getAttribute("data-similar-open") === "2" && /2 rulings are marked for similar cards and wait to be written as rules \(KINE M1150, KINE M1847\)\. Owner: COBI; recheck 2026-12-09\./.test(txt(sim)), sim && txt(sim));
    const carr = t.d.querySelector(".ccl-doubt-carried");
    check("(6) a carried card is named as staying until a person rules",
      carr && carr.getAttribute("data-doubt-carried") === "1" && /\(KINE M1001\); a card leaves only when a person rules on it\./.test(txt(carr)), carr && txt(carr));
    const asof = t.d.querySelector(".ccl-doubt-asof");
    check("(7) ⭐ the page says when its file was built and when the rulings were read, each in PT, and labels the header's stamp as the dashboard's",
      asof && /As of: the cards in doubt, kb\/ccr_doubt\.json, built Dec 2, 2026, 3:14 PM PT; the rulings read live from COBI at .+ PT\./.test(txt(asof)) &&
      /Dashboard last updated time in the page header is when the whole dashboard was last published/.test(txt(asof)), asof && txt(asof));
    const cur = t.d.querySelector("[id$='filters'] [aria-current]");
    check("(1) the filter's count is the listed cards' local courses (4), the unit the List states",
      cur && /^Common subject in doubt \(4\)$/.test(txt(cur)), cur && txt(cur));
  }
  {
    const dom = qsPage(refused);
    const st = await ask(dom, "show me the budget");
    const list = dom.window.document.getElementById("qs-suggest-list");
    check("(5) ⭐ signed out, a request the directory knows shows its places",
      list.classList.contains("qs-open") && /Budget/.test(txt(list)), txt(list));
    check("(5) ⭐ and no error text and no red class", !/proxy|401|error|sign in required/i.test(txt(st)) && !/qs-status-error/.test(st.className), [txt(st), st.className]);
  }
  {
    const dom = qsPage(refused);
    const st = await ask(dom, "zzqx wvvb");
    const s = txt(st);
    check("(5) ⭐ signed out, a request nothing matches gets one plain sentence",
      /^No page matches that yet\. [^.]*\.$/.test(s) && !/proxy|401|error/i.test(s) && !/qs-status-error/.test(st.className), [s, st.className]);
  }
  {
    const dom = qsPage(offline);
    const st = await ask(dom, "zzqx wvvb");
    check("(5) a proxy that does not answer reads the same: no 'Failed to fetch', no red",
      !/fetch|error/i.test(txt(st)) && !/qs-status-error/.test(st.className) && txt(st).length > 0, [txt(st), st.className]);
  }
  let failed = 0;
  results.forEach(([n, ok, why]) => { if (!ok) failed++; console.log((ok ? "  ✓ " : "  ✗ ") + n + (ok ? "" : "\n     " + JSON.stringify(why).slice(0, 600))); });
  console.log("kin_doubt_one_set: " + (results.length - failed) + "/" + results.length + " passed");
  process.exit(failed ? 1 : 0);
})();
