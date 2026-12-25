// The canonical lists (#commons/lists) and the Courses list (#coci-lookup) keep their own looks in one page
// (College Collections, step 1; Sam, 2026-12-25: every clickable path leads to a live COBI view).
//
// Both views once named their stylesheet "ccl-css" and their parts ".ccl-…". Whichever view opened first kept the other's
// rules off the page, and the lists' .ccl-open{position:absolute} pulled the Courses list's cell buttons out of their
// rows, so a job opened from AI Assist landed on a table nobody could use.
//
// WHAT THIS GUARDS, with either view opened first:
//   (1) each view adds its own stylesheet, once;
//   (2) no rule of one view's stylesheet reaches anything the other view draws, and the two name no part alike;
//   (3) a Courses cell button stays in its cell.
// Run from repo root: node tests/commons_lists_own_styles.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(n, c, why) { results.push([n, !!c, why]); }
const src = (f) => fs.readFileSync(f, "utf8");
const clone = (v) => JSON.parse(JSON.stringify(v));
const settle = async () => { for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 0)); };

const LOOKUP = { _built_at: "2026-07-09", colleges: ["American River College", "Rio Hondo College"], rows: [
  [0, "CCC1", "ENGL", "300", "College Composition", 4, "C", "1501.00: English", "", "", "ENGL M1001"],
  [1, "CCC2", "ENGL", "101", "Composition and Reading", 3, "C", "1501.00: English", "", "", "ENGL M1001"],
  [0, "CCC4", "CARPT", "111", "Tool and Equipment Applications", 1.5, "C", "0952.10: Carpentry", "", "", "CNST M1009"]] };
const MEMBERS = { generated_at: "2026-11-25 05:18", colleges: LOOKUP.colleges,
  members: { "ENGL M1001": [{ c: 0, cn: "CCC1" }, { c: 1, cn: "CCC2" }], "CNST M1009": [{ c: 0, cn: "CCC4" }] } };
const UNIFIED = { generated_at: "2026-11-25T05:00:00Z", mq_disciplines: ["English", "Construction Technology"], rows: [
  { kind: "Course", id: "ENGL M1001", title: "College Composition", disc: "English", credit: "Credit", units: 4, members: 2 },
  { kind: "Course", id: "CNST M1009", title: "Tool and Equipment Applications", disc: "Construction Technology", credit: "Credit", units: 1.5, members: 1 }] };
const FILES = { "kb/status/priority_items.json": JSON.parse(src("kb/status/priority_items.json")), "kb/status/cdc_integrations.json": JSON.parse(src("kb/status/cdc_integrations.json")),
  "kb/status/canonical_lists_registry.json": {}, "kb/discipline_canonical_subj4.json": { disciplines: { English: { canonical_subj4: "ENGL" }, "Construction Technology": { canonical_subj4: "CNST" } } } };

function page() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div><div class="main-container"><div id="coci-lookup-root">Loading</div></div></body></html>',
    { url: "https://example.org/index.html#commons/lists", runScripts: "dangerously" });
  const w = dom.window, d = w.document;
  const run = (text) => { const t = d.createElement("script"); t.textContent = text; d.body.appendChild(t); };
  w.localStorage.setItem("cpl_team_pass", "phrase");
  w.CPL_COCI_LOOKUP = clone(LOOKUP);
  w.fetch = (url) => {
    const p = String(url).replace(/^https?:\/\/[^/]+\//, "").split("?")[0], j = FILES[p] || (/rest\/v1/.test(p) ? [] : null);
    return Promise.resolve({ ok: !!j, status: j ? 200 : 404, headers: { get: () => null }, text: () => Promise.resolve(JSON.stringify(j)), json: () => (j ? Promise.resolve(clone(j)) : Promise.reject(new Error("404"))) });
  };
  w.CPL_TABS = { loadScript: (s, name, cb) => {
    if (s === "unified_courses_members.js") w.CPL_UC_MEMBERS = clone(MEMBERS);
    else if (s === "unified_courses_data.js") w.CPL_UNIFIED_COURSES = clone(UNIFIED);
    else if (s === "commons_list.js") run(src(s));
    setTimeout(cb, 0);
  } };
  return { w, d,
    lists: async () => { w.location.hash = "#commons/lists/subjects"; if (!w.CPL_CANONICAL_LISTS) { run(src("team_phrase.js")); run(src("commons_canonical_lists.js")); }
      await w.CPL_CANONICAL_LISTS.boot(d.getElementById("commons-root"), "subjects"); await settle(); },
    courses: async () => { w.location.hash = "#coci-lookup/list"; if (!w.CPL_COCI_LOOKUP_TAB) run(src("coci_lookup.js"));
      w.CPL_COCI_LOOKUP_TAB.activate(); await settle(); } };
}

/* Every selector a stylesheet holds, media blocks included, with states and pseudo-elements taken off so a rule that
   only shows on hover still counts. */
function selectors(sheet) {
  const out = [];
  (function walk(rules) { Array.from(rules || []).forEach((r) => { if (r.selectorText) out.push(r.selectorText); if (r.cssRules) walk(r.cssRules); }); })(sheet.cssRules);
  return Array.from(new Set(out.join(",").replace(/::[\w-]+/g, "").replace(/:(hover|focus-visible|focus-within|focus|active)\b/g, "").split(/,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean)));
}
function reach(style, root) {
  const hit = [], unread = [];
  selectors(style.sheet).forEach((s) => { try { if (root.querySelector(s)) hit.push(s); } catch (e) { unread.push(s); } });
  return { hit, unread };
}
const names = (style) => new Set(style.textContent.replace(/\{[^{}]*\}/g, "{}").match(/[.#][A-Za-z][\w-]*/g) || []);

(async function () {
  for (const order of [["lists", "courses"], ["courses", "lists"], ["lists", "courses", "lists"]]) {
    const p = page(), tag = order.join(", then ") + ": ";
    for (const v of order) await p[v]();
    const L = p.d.querySelectorAll("#ccol-css"), C = p.d.querySelectorAll("#ccl-css");
    check(tag + "(1) each view adds its own stylesheet, once", L.length === 1 && C.length === 1, "lists " + L.length + ", courses " + C.length);
    if (!L.length || !C.length) continue;
    const lists = p.d.getElementById("commons-root"), courses = p.d.getElementById("coci-lookup-root");
    const open = Array.from(courses.querySelectorAll("td button.ccl-open"));
    check(tag + "both views drew (a guard over an empty page proves nothing)", lists.querySelectorAll(".ccol-lc").length === 15 && lists.querySelector("table") && open.length > 2, "cards " + lists.querySelectorAll(".ccol-lc").length + ", cell buttons " + open.length);
    const a = reach(L[0], courses), b = reach(C[0], lists);
    check(tag + "(2) no lists rule reaches the Courses list", !a.hit.length, a.hit.slice(0, 8).join(" | "));
    check(tag + "(2) no Courses rule reaches the lists", !b.hit.length, b.hit.slice(0, 8).join(" | "));
    check(tag + "(2) every selector could be read", !a.unread.length && !b.unread.length, a.unread.concat(b.unread).slice(0, 8).join(" | "));
    const both = Array.from(names(L[0])).filter((n) => names(C[0]).has(n));
    check(tag + "(2) the two stylesheets name no part alike", !both.length, both.join(" "));
    check(tag + "(3) a Courses cell button stays in its cell", open.every((x) => p.w.getComputedStyle(x).position !== "absolute"), "position " + (open[0] && p.w.getComputedStyle(open[0]).position));
  }
  let pass = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "\n     " + why)); if (ok) pass++; });
  console.log("\n" + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length && results.length > 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
