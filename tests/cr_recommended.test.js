// The CR List's Recommended column (Sam's Commons rulings D4, D7, D8, 2026-12-16). Guards:
//   (1) crRecommended in cr_reference.js agrees with recommended_wording in kb/cr_typographic.py on the shared fixture
//       (tests/fixtures/cr_recommended_cases.json; tests/cr_recommended_test.py runs it there). Change both, and the
//       fixture, together;
//   (2) the List draws a Recommended column immediately after Wording;
//   (3) Wording shows the source text untouched (a lowercase line, its "&" and its lowercased C-ID as written), and
//       Recommended shows the title-cased line with "and" and the C-ID's X restored (D4, D8, D7);
//   (4) the column widths add up to what they did before the column joined.
// Run from repo root: `npm test` (or `node tests/cr_recommended.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").trim(); }
const SRC = fs.readFileSync("cr_reference.js", "utf8");
const LIST_SRC = fs.readFileSync("commons_list.js", "utf8");
const CASES = JSON.parse(fs.readFileSync("tests/fixtures/cr_recommended_cases.json", "utf8"));

const LOWER = "3 semester hours in auto 120 x & engine repair";
function member(rec, rows, colleges) {
  return { rec: rec, topic: rec, rows: rows, screens: { level: false }, units_lo: 3, units_hi: 3, unit_word: "hour",
    credentials: [], credentials_n: 0, colleges_n: colleges, courses: [] };
}
const WORKLIST = { _stats: { distinct_strings: 2, total_rows: 40 }, groups: [
  { key: "engine repair", canonical: "3 hours in Engine Repair", canonical_source: "modal", rung: 5, rung_why: "", acts_automatically: false,
    screens_objecting: [], wordings: 1, rows: 30, credentials: 1, colleges: 4, courses: [], subjects: [], members: [member(LOWER, 30, 4)] },
  { key: "supervision", canonical: "3 hours in Supervision", canonical_source: "modal", rung: 5, rung_why: "", acts_automatically: false,
    screens_objecting: [], wordings: 1, rows: 10, credentials: 1, colleges: 2, courses: [], subjects: [], members: [member("3 hours in Supervision", 10, 2)] }
] };

function tab() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-cr-reference" class="cpl-tab-pane"><div id="cr-reference-root"></div></div></body></html>',
    { url: "https://example.org/#cr-reference/list", runScripts: "dangerously" });
  const w = dom.window;
  w.localStorage.setItem("cpl_team_pass", "phrase");
  w.fetch = function (url) {
    url = String(url);
    const ok = (o) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(o))) });
    if (url === "kb/cr_reference_worklist.json") return ok(WORKLIST);
    if (/\/kb_curation\?select/.test(url) || /cr_reference_decisions\?select/.test(url)) return ok([]);
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
  };
  w.CPL_SESSION = { ensureFresh: () => Promise.resolve({ access_token: "a.b.c", email: "sam@example.org" }) };
  w.CPL_TABS = { loadScript: function (s, name, cb) {
    if (s === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = LIST_SRC; w.document.body.appendChild(e); }
    setTimeout(cb, 0);
  } };
  w.eval(SRC);
  return { w: w, d: w.document, M: w.CPL_CR_REFERENCE };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 12; i++) await tick(); }

(async function () {
  const t = tab();
  const R = t.M._crRecommended;
  check("(1) crRecommended is exposed for tests", typeof R === "function");
  const bad = CASES.cases.filter((c) => R(c.in) !== c.out);
  check("(1) ⭐ crRecommended agrees with the shared fixture (" + CASES.cases.length + " cases)", CASES.cases.length >= 15 && bad.length === 0,
    bad.map((c) => c.case + ": " + JSON.stringify(R(c.in)) + " != " + JSON.stringify(c.out)).join("; "));
  check("(1) empty in, empty out", R("") === "" && R(null) === "" && R(undefined) === "");

  t.M.activate(); await settle();
  const heads = Array.from(t.d.querySelectorAll(".crl-table thead tr:first-child th")).map(txt);
  const wi = heads.findIndex((h) => /^Wording/.test(h));
  check("(2) ⭐ Recommended sits immediately after Wording", wi >= 0 && /^Recommended/.test(heads[wi + 1] || ""), heads.join(","));
  check("(2) the Recommended header is a scoped column header",
    !!Array.from(t.d.querySelectorAll(".crl-table thead tr:first-child th[scope='col']")).find((h) => /^Recommended/.test(txt(h))));

  const row = Array.from(t.d.querySelectorAll(".crl-table tbody tr:not(.crl-editrow):not(.crl-band)"))
    .find((r) => /auto 120 x/.test(txt(r.children[wi])));
  check("(3) ⭐ Wording shows the source text untouched", !!row && txt(row.children[wi]) === LOWER, row && txt(row.children[wi]));
  check("(3) ⭐ Recommended shows the title-cased line, 'and' for '&', the C-ID's X kept",
    !!row && txt(row.children[wi + 1]) === "3 semester hours in AUTO 120 X and Engine Repair", row && txt(row.children[wi + 1]));
  check("(3) the source in the data is never rewritten", WORKLIST.groups[0].members[0].rec === LOWER);

  const widths = Array.from(t.d.querySelectorAll(".crl-table colgroup col")).length;
  check("(4) the List draws a col per column", widths === heads.length, widths + " vs " + heads.length);
  const m = SRC.match(/\{ h: "Wording", w: (\d+)[^\n]*\n\s*\{ h: "Recommended", w: (\d+)/);
  check("(4) Wording and Recommended together keep the old Wording width (20)", !!m && Number(m[1]) + Number(m[2]) === 20, m && m[0]);

  let pass = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "\n     " + why)); if (ok) pass++; });
  console.log("\n" + pass + "/" + results.length + " passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
