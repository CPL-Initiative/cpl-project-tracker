// D5 and D6 on the CR List (Sam, 2026-12-16): "Recommended units" and "Common subject" sit right after Units and show
// what kb/_build_cr_reference.py wrote, never a figure or subject the List derives on its own. A topic flagged "check"
// reads its confidence and the subjects it reaches, most articulations first; a group the builder gave no subject reads
// blank, never a local subject.
// Run from repo root: `npm test` (or `node tests/cr_units_subjects.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const SRC = fs.readFileSync("cr_reference.js", "utf8");
const LIST_SRC = fs.readFileSync("commons_list.js", "utf8");

function member(rec, rows, lo, hi, extra) {
  return Object.assign({ rec: rec, topic: rec, rows: rows, screens: { level: false }, units_lo: lo, units_hi: hi, unit_word: "hour",
    credentials: [], credentials_n: 0, colleges_n: 3, courses: [] }, extra || {});
}
const WORKLIST = { _stats: { distinct_strings: 4, total_rows: 120 }, groups: [
  { key: "first aid cpr aed", canonical: "First Aid, CPR and AED (2–3 units)", canonical_source: "most_colleges", rung: 4, rung_why: "",
    acts_automatically: true, screens_objecting: [], units_differ: true, wordings: 2, rows: 10, credentials: 2, colleges: 4,
    courses: ["HLTH M1011", "KIN 101"], subjects: ["APCL", "KIN"],
    recommended_units: "2–3 units", units_differ_share: 0.5,
    recommended_subject: { subject: "", confidence: 65, flag: "check", candidates: [
      { subject: "KINE", rows: 7, share: 0.7 }, { subject: "HLTH", rows: 2, share: 0.2 }, { subject: "CRIM", rows: 1, share: 0.1 }] },
    members: [member("3 hours in First Aid, CPR and AED", 5, 3, 3), member("2 hours in First Aid, CPR & AED", 5, 2, 2)] },
  { key: "community relations", canonical: "3 hours in Community Relations", canonical_source: "published_statewide", rung: 1,
    rung_why: "", acts_automatically: true, screens_objecting: [], units_differ: false, wordings: 1, rows: 100, credentials: 1, colleges: 20,
    courses: ["AJ 110"], subjects: ["AJ"], recommended_units: "3 units", units_differ_share: 0,
    recommended_subject: { subject: "CRIM", confidence: 100, flag: "", candidates: [{ subject: "CRIM", rows: 100, share: 1 }] },
    members: [member("3 hours in Community Relations", 100, 3, 3)] },
  { key: "elective course credits", canonical: "3 hours in Elective Course Credits", canonical_source: "most_colleges", rung: 5,
    rung_why: "", acts_automatically: false, screens_objecting: [], units_differ: false, wordings: 1, rows: 10, credentials: 1, colleges: 1,
    courses: [], subjects: ["ELEC"], recommended_units: "3 units", units_differ_share: 0,
    recommended_subject: { subject: "", confidence: 0, flag: "", candidates: [] },
    members: [member("3 hours in Elective Course Credits", 10, 3, 3)] },
  // Sam, 2026-12-18: a confirmed row names primary and secondary subjects, and the build carries its name in the one
  // title form beside the text it read (decision_canonical).
  { key: "sheet metal welding i", canonical: "Sheet Metal Welding I (3.5 units)", canonical_source: "curator", rung: 5,
    rung_why: "", acts_automatically: false, screens_objecting: [], units_differ: false, wordings: 1, rows: 4, credentials: 1,
    colleges: 2, courses: [], subjects: ["CNST", "WELD"], recommended_units: "3.5 units", units_differ_share: 0,
    decision: "confirmed", decision_canonical: "3.5 hours in Sheet Metal Welding I", primary_subject: "WELD",
    secondary_subjects: ["CNST", "MACH"],
    recommended_subject: { subject: "WELD", confidence: 100, flag: "", source: "curator", candidates: [{ subject: "WELD", rows: 4, share: 1 }] },
    members: [member("3.5 hours in Sheet Metal Welding I", 4, 3.5, 3.5)] },
  { key: "water treatment i", canonical: "Water Treatment I (3 units)", canonical_source: "curator", rung: 5,
    rung_why: "", acts_automatically: false, screens_objecting: [], units_differ: false, wordings: 1, rows: 2, credentials: 1,
    colleges: 1, courses: [], subjects: ["WWTR"], recommended_units: "3 units", units_differ_share: 0,
    decision: "confirmed", decision_canonical: "3 hours in Water Treatment I", primary_subject: "ENVS", secondary_subjects: [],
    recommended_subject: { subject: "ENVS", confidence: 100, flag: "", source: "curator", candidates: [] },
    members: [member("3 hours in Water Treatment I", 2, 3, 3)] }
] };
// The live rows: the welding name is the very text the build read; Water Treatment I was renamed on the tab since.
const DECISIONS = [
  { group_key: "sheet metal welding i", decision: "confirmed", canonical: "3.5 hours in Sheet Metal Welding I",
    members: ["3.5 hours in Sheet Metal Welding I"], excluded: [], note: "" },
  { group_key: "water treatment i", decision: "confirmed", canonical: "Water Treatment I, Renamed Today (3 units)",
    members: ["3 hours in Water Treatment I"], excluded: [], note: "" }];

function tab() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-cr-reference" class="cpl-tab-pane"><div id="cr-reference-root"></div></div></body></html>',
    { url: "https://example.org/#cr-reference/list", runScripts: "dangerously" });
  const w = dom.window;
  w.localStorage.setItem("cpl_team_pass", "phrase");
  w.fetch = function (url) {
    url = String(url);
    const ok = (o) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(o))) });
    if (url === "kb/cr_reference_worklist.json") return ok(WORKLIST);
    if (/cr_reference_decisions\?select/.test(url)) return ok(DECISIONS);
    if (/\/kb_curation\?select/.test(url)) return ok([]);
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
function rows(d) { return Array.from(d.querySelectorAll(".crl-table tbody tr:not(.crl-editrow):not(.crl-band)")); }

(async function () {
  const t = tab();
  t.M.activate(); await settle();
  const H = Array.from(t.d.querySelectorAll(".crl-table thead tr:first-child th")).map(txt);
  const col = (name) => H.findIndex((h) => h.indexOf(name) === 0);
  const u = col("Units"), ru = col("Recommended units"), cs = col("Common subject");
  check("(1) Recommended units and Common subject sit right after Units", u >= 0 && ru === u + 1 && cs === u + 2, H.join(" | "));
  const cell = (re, i) => { const r = rows(t.d).find((x) => re.test(txt(x))); return r ? txt(r.children[i]) : null; };
  check("(2) a range the builder recommends reads as written", cell(/First Aid, CPR and AED/, ru) === "2–3 units", cell(/First Aid, CPR and AED/, ru));
  check("(3) a flagged topic reads its confidence and the subjects it reaches, most first",
    cell(/First Aid, CPR and AED/, cs) === "check (65): KINE, HLTH, CRIM", cell(/First Aid, CPR and AED/, cs));
  check("(4) a recommended subject reads alone", cell(/Community Relations/, cs) === "CRIM" && cell(/Community Relations/, ru) === "3 units");
  check("(5) a group with no subject signal reads blank, never its local subject", ["", "—"].indexOf(cell(/Elective Course Credits/, cs)) >= 0,
    cell(/Elective Course Credits/, cs));

  check("(6) a curator's secondary subjects read beside the primary",
    cell(/Sheet Metal Welding I/, cs) === "WELD (secondary: CNST, MACH)", cell(/Sheet Metal Welding I/, cs));
  const rf = col("Reference");
  check("(7) a decision the build read shows in the one title form, never its hour-led text",
    cell(/Sheet Metal Welding I/, rf) === "Sheet Metal Welding I (3.5 units)", cell(/Sheet Metal Welding I/, rf));
  check("(8) a decision renamed since the build shows as saved",
    cell(/Water Treatment I/, rf) === "Water Treatment I, Renamed Today (3 units)", cell(/Water Treatment I/, rf));

  let failed = 0;
  results.forEach(([n, ok, why]) => { if (!ok) failed++; console.log((ok ? "  ok  " : "  FAIL ") + n + (ok || why == null ? "" : "  — " + why)); });
  console.log(`\n  ${results.length - failed}/${results.length} checks passed`);
  if (failed) process.exit(1);
})();
