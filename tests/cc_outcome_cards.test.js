/* One SLO card and one PLO card in College Collections, each with a tab for each college's own and a tab for the unique
   statements (Sam, 2026-12-26: "put the unique and the coarse SLOs together into one card with a toggle to go back and forth
   between two different tabs on that card ... different sidebar details that are appropriate to each view ... the same for the PLOs").
     (C) thirteen cards, one for SLOs and one for PLOs, and no card for a unique list;
     (T) each of the four addresses opens its own tab under the right card, with its own heading, Find and table names;
     (D) each tab's details suit it: a course or a program with its statements, or one statement and where it is used;
     (N) a card's number is the daily live count, and a count the file does not carry is never a zero;
     (S) a layout somebody saved while the unique lists were cards still opens;
     (B) a list the college sets for a department says so beside the outcomes, in both PLO tabs, and no other program's does.
   The database here has no outcome_statements table, so the unique lists print one row for each course or program, as they do until the
   table is there. tests/cc_outcome_statements.test.js holds them once it is.
   Run: node tests/cc_outcome_cards.test.js (NODE_PATH at a jsdom install). */
"use strict";
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [], check = (name, ok, seen) => results.push([name, !!ok, seen]);
const SAME = "1. Weld a fillet joint to code.";   /* a college numbers its statements, and the list never proposes the words without the number */
const COURSES = [{ id: 1, college: "Alpha College", course_code: "WELD 10", course_title: "Welding One", outcomes: [SAME, "Read a blueprint."], source_kind: "outline" },
  { id: 2, college: "Beta College", course_code: "WLD 5", course_title: "Basic Welding", outcomes: [SAME], source_kind: "outline" }];
const PROGRAMS = [{ college: "Alpha College", program_title: "Welding Technology", award: "A.S. Degree", control_number: "00001", plos: ["Work safely in a shop.", "Pass a welding test."] },
  { college: "Beta College", program_title: "Bread Baking", award: "Noncredit program", control_number: "00002", plos: ["Bake a loaf."], plo_flag: "outcomes_set_by_the_department" }];
const PRIO = JSON.parse(read("kb/status/priority_items.json"));

function mount(saved, onFile, counted) {   /* counted: the database says how many records a read has */
  const w = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists", runScripts: "dangerously" }).window;
  const store = Object.assign({ cpl_team_pass: "phrase" }, saved || {});
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { store[k] = null; } }, configurable: true });
  w.fetch = (url) => {
    const p = String(url).replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0];
    const live = /course_outcomes/.test(url) ? COURSES : /program_requirement_records/.test(url) ? (counted ? PROGRAMS.slice(0, 1) : PROGRAMS) : /supabase/.test(url) ? [] : null;
    const t = live ? JSON.stringify(live) : p === "kb/status/priority_items.json" ? JSON.stringify(Object.assign({}, PRIO, { on_file: onFile })) : fs.existsSync(path.join(ROOT, p)) ? read(p) : null;
    if (/outcome_statements/.test(url)) return Promise.resolve({ ok: false, status: 404, headers: { get: () => null }, text: () => Promise.resolve(JSON.stringify({ code: "PGRST205", message: "Could not find the table 'public.outcome_statements' in the schema cache" })) });
    return Promise.resolve({ ok: t != null, status: t == null ? 404 : 200, headers: { get: (h) => (counted && live && live.length && /content-range/i.test(h) ? "0-" + (live.length - 1) + "/" + live.length : null) }, text: () => Promise.resolve(t || ""),
      json: () => (t == null ? Promise.reject(new Error("404")) : Promise.resolve().then(() => JSON.parse(t))) });
  };
  const s = w.document.createElement("script"); s.textContent = read("credential_key.js") + "\n" + read("commons_canonical_lists.js"); w.document.body.appendChild(s);
  const $ = (q) => w.document.querySelector(q), $$ = (q) => Array.from(w.document.querySelectorAll(q)), L = w.CPL_CANONICAL_LISTS;
  const settle = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 15)); };
  const go = async (tab) => {
    w.location.hash = "#commons/lists/" + tab; await L.boot($("#commons-root"), tab);
    for (let i = 0; i < 40 && !$(".ccol-table tbody tr"); i++) await settle();
    await settle();
  };
  return { w, L, $, $$, go, settle, store };
}
const txt = (n) => ((n || {}).textContent || "").replace(/\s+/g, " ").trim();

(async () => {
  const m = mount({}, { course_slos: 1234, program_plos: 567 });
  await m.go("course_slos");
  const cards = m.$$(".ccol-lc").map((n) => n.getAttribute("data-list")), names = m.$$(".ccol-lc .ccol-tab > span:first-child").map(txt);
  check("(C) ⭐ thirteen cards, one named SLOs and one named PLOs, and none for a unique list",
    cards.length === 13 && names.filter((n) => n === "SLOs").length === 1 && names.filter((n) => n === "PLOs").length === 1 && !names.some((n) => /Unique|Course SLOs|Program PLOs/.test(n)), names);

  const WANT = {
    course_slos: ["course_slos", "Local course SLOs", "Unique SLOs"], slos: ["course_slos", "Unique SLOs", "Local course SLOs"],
    program_plos: ["program_plos", "Local program PLOs", "Unique PLOs"], plos: ["program_plos", "Unique PLOs", "Local program PLOs"]
  };
  const seen = {};
  for (const tab of Object.keys(WANT)) {
    await m.go(tab);
    const on = m.$$("#commons-root [data-part]").map((b) => [b.getAttribute("data-part"), b.getAttribute("aria-pressed"), txt(b).replace(/ \(.*/, "")]);
    seen[tab] = {
      card: m.$(".ccol-tab[aria-current]").id.replace("ccol-tab-", ""), head: txt(m.$("#ccol-panel-h")),
      on: on.filter((b) => b[1] === "true").map((b) => b[2]).join(), off: on.filter((b) => b[1] !== "true").map((b) => b[2]).join(),
      cols: m.$$(".ccol-table thead th").map(txt), hint: m.$(".ccol-find").getAttribute("placeholder"),
      find: m.$(".ccol-find").getAttribute("aria-label"), table: m.$(".ccol-scroller").getAttribute("aria-label"),
      rows: m.$$(".ccol-table tbody tr").map((r) => txt(r.querySelector("td, th")))
    };
    /* The row the checks name, wherever the list's own order puts it. */
    const NAMED = { course_slos: "Welding One", slos: SAME, program_plos: "Welding Technology", plos: "Work safely in a shop." };
    const first = m.$$(".ccol-table tbody tr").find((r) => txt(r).indexOf(NAMED[tab]) === 0 && (tab !== "slos" || /Alpha College/.test(txt(r))));
    (first.querySelector("button, a") || first.querySelector("td")).click(); await m.settle();
    seen[tab].details = txt(m.$("#ccol-side") || m.$(".ccol-side"));
    const DEPT = { program_plos: "Bread Baking", plos: "Bake a loaf." };
    if (DEPT[tab]) {
      const other = m.$$(".ccol-table tbody tr").find((r) => txt(r).indexOf(DEPT[tab]) === 0);
      (other.querySelector("button, a") || other.querySelector("td")).click(); await m.settle();
      seen[tab].department = txt(m.$("#ccol-side") || m.$(".ccol-side"));
    }
  }
  const tabs = Object.keys(WANT), said = JSON.stringify(seen).slice(0, 1200);
  check("(T) ⭐ each of the four addresses opens its own tab under the right card", tabs.every((t) => seen[t].card === WANT[t][0] && seen[t].on === WANT[t][1] && seen[t].off === WANT[t][2]), said);
  check("(T) the heading, Find and the table say the tab's own name", tabs.every((t) => seen[t].head === WANT[t][1] && seen[t].find === "Find in " + WANT[t][1] && seen[t].table === WANT[t][1] + " table"), said);
  check("(D) ⭐ the local tab lists courses, and a course's details hold its college and every statement",
    seen.course_slos.rows.length === 2 && /Welding One/.test(seen.course_slos.rows.join()) && /Alpha College/.test(seen.course_slos.details) && seen.course_slos.details.indexOf(SAME) >= 0 && /Read a blueprint/.test(seen.course_slos.details), seen.course_slos);
  check("(D) ⭐ the unique tab lists statements, and a statement's details name the course that uses it",
    seen.slos.rows.some((r) => r.indexOf(SAME) >= 0) && /WELD 10/.test(seen.slos.details) && /Welding One/.test(seen.slos.details) && !/Read a blueprint/.test(seen.slos.details) && seen.slos.details.split(SAME).length === 2, seen.slos);
  check("(D) ⭐ programs the same way",
    /Welding Technology/.test(seen.program_plos.rows.join()) && /Pass a welding test/.test(seen.program_plos.details)
    && seen.plos.rows.some((r) => /Work safely in a shop/.test(r)) && /Welding Technology/.test(seen.plos.details) && !/Pass a welding test/.test(seen.plos.details), [seen.program_plos, seen.plos]);

  check("(B) ⭐ a list set for a department says so in both PLO tabs, and another program's does not",
    ["program_plos", "plos"].every((t) => /Bake a loaf\./.test(seen[t].department) && /Bread Baking/.test(seen[t].department)
      && seen[t].department.split("Set by the department for all its programs.").length === 2 && !/Set by the department/.test(seen[t].details)),
    [seen.program_plos.department, seen.plos.department]);

  check("(D) ⭐ no tab prints what does not belong to it: another kind of outcome, skills, a proposed title or a missing description",
    tabs.every((t) => !/Proposed title|No synthesized description|No skill statements|No program learning outcomes|No student learning outcomes/.test(seen[t].details)), tabs.map((t) => seen[t].details));

  check("(D) ⭐ no list has a Proposed title or a Status, and a statement says where it is used once",
    tabs.every((t) => !seen[t].cols.some((c) => /Proposed|Status/.test(c)) && !/Status|Not curated/.test(seen[t].details))
    && ["slos", "plos"].every((t) => !/Course code|Course title|Control number/.test(seen[t].details)) && /Course code/.test(seen.course_slos.details), tabs.map((t) => [seen[t].cols, seen[t].details.slice(-200)]));
  check("(T) the Find box keeps SLOs and PLOs in capitals",
    tabs.map((t) => seen[t].hint).join() === "Find in local course SLOs,Find in unique SLOs,Find in local program PLOs,Find in unique PLOs", tabs.map((t) => seen[t].hint));

  const pill = (x, k) => txt(x.$('.ccol-lc[data-list="' + k + '"] .ccol-pill'));
  check("(N) ⭐ both cards show the daily live count", pill(m, "course_slos") === "1,234" && pill(m, "program_plos") === "567", [pill(m, "course_slos"), pill(m, "program_plos")]);
  const none = mount({}, { course_slos: null, program_plos: null }); await none.go("subjects");
  check("(N) a count the file does not carry is never a zero", pill(none, "course_slos") !== "0" && pill(none, "program_plos") !== "0", [pill(none, "course_slos"), pill(none, "program_plos")]);
  /* The database counts the courses a list of statements is read from. Printed bare, that number would pass for the statements. */
  const c = mount({}, {}, true), got = {};
  for (const tab of ["course_slos", "slos", "plos"]) {
    await c.go(tab);
    got[tab] = [txt(c.$('[data-part="' + tab + '"]')), txt(c.$$(".ccol-word").find((b) => /^All/.test(txt(b)))), (/Showing [^.]*[.]/.exec(txt(c.$("#commons-root"))) || [])[0]];
  }
  check("(N) ⭐ a unique list prints the count of courses or programs only beside the word for it", got.slos.join("|") === "Unique SLOs||Showing 3 of 3 loaded, read from 2 courses." && got.plos.join("|") === "Unique PLOs||Showing 2 of 2 loaded, read from 1 program."
    && got.course_slos[0] === "Local course SLOs (2)" && got.course_slos[1] === "", got);
  const B = require("../scripts/build_priority_items.js"), D = (o, r) => ({ live: { statewide: { outcomes: o, records: r } } });
  const EMPTY = '{"course_slos":null,"program_plos":null}';
  check("(N) ⭐ the builder adds the three kinds of program, and leaves a missing count empty",
    JSON.stringify(B.onFile(D({ slo_courses: 9 }, { active_with_plos: 5, teachout_with_plos: 0, approved_with_plos: 2 }))) === '{"course_slos":9,"program_plos":7}'
    && JSON.stringify(B.onFile(D({}, { active_with_plos: 5 }))) === EMPTY && JSON.stringify(B.onFile(null)) === EMPTY);

  const KEY = m.L.LAYOUT_KEY;   /* the page's own name for the saved layout */
  const old = mount({ [KEY]: JSON.stringify({ order: ["slos", "plos", "exhibits"], hidden: ["plos", "skills"], open: ["slos"] }) }, null); await old.go("subjects");
  const oldCards = old.$$(".ccol-lc").map((n) => n.getAttribute("data-list"));
  check("(S) a saved layout that names a unique list keeps the rest of what it says",
    !!KEY && oldCards[0] === "exhibits" && oldCards.length === 12 && oldCards.indexOf("skills") < 0 && oldCards.indexOf("course_slos") > 0, [KEY, oldCards]);

  let bad = 0;
  results.forEach((r) => { if (!r[1]) bad++; console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] ? "" : "  [" + (typeof r[2] === "string" ? r[2] : JSON.stringify(r[2])) + "]")); });
  console.log((results.length - bad) + "/" + results.length + " passed"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
