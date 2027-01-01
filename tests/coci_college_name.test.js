// Cañada College under its own name in the College Courses list (S881, 2026-12-31).
// COCI's extract and the files built from it spell the college "CaÃ±ada College". The list printed that on its 685 courses, and
// asked the live outcomes for a college of that name, which holds none, so no course of the college ever showed its outcomes.
//   1. the list, its note and its M-ID read the right name, joined through files that hold the wrong one
//   2. the outcomes are asked for under the right name
//   3. a college whose name is right stays as it is
const fs = require("fs");
const { JSDOM } = require("jsdom");
const WRONG = "CaÃ±ada College", RIGHT = "Cañada College";
const payload = {
  _built_at: "2026-12-31", colleges: [WRONG, "Rio Hondo College"],
  rows: [
    [0, "CCC000001313", "CARP", "110", "Introduction to Carpentry", 3, "C", "0952.10", "", "", ""],
    [0, "CCC000001314", "CARP", "120", "Roof Framing", 3, "C", "0952.10", "", "", ""],
    [1, "CCC000111111", "CARP", "040K", "Rigging", 2, "C", "0952.10", "", "", ""],
  ],
};
const members = { generated_at: "2026-12-31 05:18", colleges: [WRONG, "Rio Hondo College"], members: { "CNST M1009": [{ c: 0, cn: "CCC000001313" }, { c: 1, cn: "CCC000111111" }] } };
const kept = { courses: { [WRONG + "|CCC000001314"]: { kind: "short" } }, _course_notes: { short: "A short course with no common course." }, cards: {} };
const results = [], check = (name, ok, why) => results.push([name, !!ok, why]);
const txt = (n) => String(n && n.textContent || "").replace(/\s+/g, " ").trim();
const wait = (ms) => new Promise((go) => setTimeout(go, ms));

(async () => {
  const { window: w } = new JSDOM('<!DOCTYPE html><body><div id="tab-coci-lookup"><div class="main-container"><div id="coci-lookup-root"></div></div></div></body>',
    { runScripts: "dangerously", url: "https://example.org/" });
  const asked = [], engine = fs.readFileSync("commons_list.js", "utf8");
  w.CPL_COCI_LOOKUP = payload;
  w.CPL_TABS = { onActivate() {}, loadScript(src, name, cb) {
    if (src === "commons_list.js") w.eval(engine);
    if (src === "unified_courses_members.js") w.CPL_UC_MEMBERS = members;
    if (/coci_lookup_desc_C\.js$/.test(src)) w.CPL_COCI_DESC = { C: { CCC000001313: "Hand tools and framing." } };
    cb();
  } };
  w.fetch = (url) => {
    url = String(url); asked.push(url);
    const yes = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) });
    if (/^kb\/coci_not_applicable\.json/.test(url)) return yes(kept);
    if (!/^https?:/.test(url)) return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve(null) });
    const q = new URL(url).searchParams;
    return yes(/course_outcomes/.test(url) && q.get("college") === "eq." + RIGHT ? [{ course_code: "CARP 110", heading: "Student Learning Outcomes", lead: null,
      outcomes: ["Frame a wall to code."], maps_to: null, shape: "list", fingerprint: "a".repeat(32), source_url: "https://example.org/carp110",
      source_kind: "course_outline", source_system: "curriqunet", read_run: 20, loaded_at: "2026-12-31T20:00:00Z" }] : []);
  };
  w.eval(fs.readFileSync("outcome_read_order.js", "utf8"));
  w.eval(fs.readFileSync("coci_lookup.js", "utf8"));
  w.CPL_COCI_LOOKUP_TAB.activate();
  await wait(60);
  const d = w.document, table = d.querySelector(".ccl-table"), said = txt(d.getElementById("coci-lookup-root"));
  check("the list is drawn", !!table);
  check("⭐ (1) the college reads as it writes its name", said.includes(RIGHT) && !said.includes(WRONG), said.slice(0, 200));
  check("(1) its course still finds its M-ID", /CNST M1009/.test(txt(table)));
  check("(3) another college stays as it is", said.includes("Rio Hondo College"));
  const press = (title) => [...d.querySelectorAll(".ccl-table button")].filter((b) => txt(b) === title)[0];
  const open = async (title) => { const b = press(title); if (b) b.click(); await wait(40); };
  await open("Introduction to Carpentry");
  await wait(80);
  const reads = asked.filter((u) => /course_outcomes/.test(u)).map((u) => new URL(u).searchParams.get("college"));
  check("⭐ (2) the outcomes are asked for under the right name", reads.includes("eq." + RIGHT) && !reads.includes("eq." + WRONG), JSON.stringify(reads));
  check("⭐ (2) and the panel shows them", /Frame a wall to code/.test(txt(d.querySelector("#ccl-panel"))), txt(d.querySelector("#ccl-panel")).slice(0, 200));
  await open("Roof Framing");
  check("(1) a course's note is found through the file's own spelling", /short course with no common course/i.test(txt(d.querySelector("#ccl-panel"))), txt(d.querySelector("#ccl-panel")).slice(0, 260));
  w.close();
  let pass = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "PASS " : "FAIL ") + name + (!ok && why ? "  — " + why : "")); if (ok) pass++; }
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
})();
