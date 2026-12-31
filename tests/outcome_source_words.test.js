// The name a page prints for the system a course's outcomes were read from (outcome_source_words.js; S881, 2026-12-31).
//
// Four pages say where a course's outcomes were printed, and each printed our own code for the system beside it: "As printed in
// the course outline of record (elumen_public_view)". The failures this guards:
//   A. a code reaching a reader, from any committed read or from a system the file does not list;
//   B. a script that prints source_system itself in place of asking the file;
//   C. a page that draws the sentence with a code in it, or with empty parentheses;
//   D. COBI opening without the file, and a page losing the outcomes when the file has not loaded.
//
// Run from repo root: `npm test` (or `node tests/outcome_source_words.test.js`).
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [], check = (name, ok, why) => results.push([name, !!ok, why]);
const txt = (n) => String((n && n.textContent) || "").replace(/\s+/g, " ").trim();
const until = async (get) => { for (let i = 0; i < 200; i++) { const got = get(); if (got) return got; await new Promise((go) => setTimeout(go, 20)); } return get(); };   // up to 4 seconds, on a busy machine
const { word } = require("../outcome_source_words.js");
const WORDS = read("outcome_source_words.js");
const PAGES = ["coci_lookup.js", "commons_data.js", "cpl_pathways.js", "program_requirements.js"];

/* A. The words. A read names its system in its first lines, so the rows below are parsed only where it does not; a read that
   names none loads as curriqunet (kb/_course_outcomes_load.py). */
const reads = {}, HEAD = Buffer.alloc(4096);
fs.readdirSync(path.join(ROOT, "kb/course_outcomes"), { withFileTypes: true }).filter((d) => d.isDirectory()).forEach((d) => {
  const dir = path.join(ROOT, "kb/course_outcomes", d.name);
  fs.readdirSync(dir).filter((f) => /^read.*\.json$/.test(f)).forEach((f) => {
    const fd = fs.openSync(path.join(dir, f), "r"), n = fs.readSync(fd, HEAD, 0, HEAD.length, 0);
    fs.closeSync(fd);
    const top = /"system":\s*"([^"]*)"/.exec(HEAD.toString("utf8", 0, n));
    const system = top ? top[1] : JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")).system || "curriqunet";
    reads[system] = (reads[system] || 0) + 1;
  });
});
const systems = Object.keys(reads).sort(), codes = systems.filter((s) => word(s) !== "" && (word(s) === s || /_/.test(word(s)) || !/^[A-Za-z]/.test(word(s))));
check("⭐ A every committed read's system gives a name in words or nothing (" + systems.length + " systems; no name for " + systems.filter((s) => !word(s)).join(", ") + ")",
  systems.length > 10 && !codes.length, codes.map((s) => s + " gives " + word(s)).join("; "));
check("A each name is the one its makers and readers use", [["elumen", "eLumen"], ["elumen_public_view", "eLumen"], ["courseleaf", "CourseLeaf"], ["courseleaf_course_search", "CourseLeaf"],
  ["curriqunet", "CurriQunet"], ["curricunet", "CurricUNET"], ["simple_syllabus", "Simple Syllabus"], ["pdf", "PDF"], ["slo_spreadsheet_pdf", "PDF"], ["slo_report", "PDF"], ["word", "Word document"],
  ["oats_xlsx", "Excel spreadsheet"]].every(([s, w]) => word(s) === w));
check("⭐ A nothing where a name says nothing, for the statewide outline, and for a system the file does not list",
  ["other", "handover", "program_page", "srweb", "cams", "ccn_template", "a_new_reader", "constructor", "", null, undefined].every((s) => word(s) === ""));

/* B. No script prints the field. What a script may do with it: ask for it in a read's columns, hand it to the one function, and
   tell the statewide outline by it. */
const scripts = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (dir ? scripts(dir + e.name + "/") : []) : /\.js$/.test(e.name) ? [dir + e.name] : []));
const prints = (src) => src.split("\n").filter((line) => !/^\s*(\/\/|\/\*|\*)/.test(line) && /source_system/.test(line.replace(/\.word\(\w+\.source_system\)/g, "")
  .replace(/[\w\]]\.source_system === "ccn_template"/g, "").replace(/,source_system,/g, ","))).map((line) => line.trim().slice(0, 160));
const all = scripts("").concat(scripts("library/"), scripts("sierra/")), named = all.filter((f) => fs.readFileSync(path.join(ROOT, f)).includes("source_system"));
const printed = named.flatMap((f) => prints(read(f)).map((line) => f + ": " + line));
check("⭐ B no script prints source_system itself", !printed.length, printed.join("\n       "));
check("B the scan reads the four pages, and would name a script that prints it", PAGES.every((f) => named.includes(f))
  && prints('x = o.source_system ? " (" + o.source_system + ")" : "";').length === 1 && prints("var { source_system } = o;").length === 1);

/* C. One course drawn on each page: an outline read at eLumen's public view, one a person handed over, and the statewide
   outline's objectives, which two of the pages read. */
const COLLEGE = "Fresno City College", AT = { source_kind: "course_outline", read_run: 20, loaded_at: "2026-12-31T20:00:00Z", source_url: "https://example.org/outline/weld1" };
const ROWS = [["elumen_public_view", "slo", "Strike an arc."], ["handover", "slo", "Set the current."], ["ccn_template", "objective", "Read a weld symbol."]].map(([source_system, kind, said], i) => Object.assign({
  course_code: "WELD 1", course_title: "Arc Welding", kind, heading: "Learning Outcomes", lead: null, outcomes: [said], maps_to: null, shape: "list", fingerprint: String(i).repeat(32), source_system }, AT));
const answer = (body, extra) => Promise.resolve({ ok: true, status: 200, headers: { get: () => null }, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))), text: () => Promise.resolve(""), ...extra });
const live = (files) => (url) => {
  url = decodeURIComponent(String(url));
  if (/\/course_outcomes\?/.test(url)) return answer(ROWS.filter((r) => !/kind=eq\.slo/.test(url) || r.kind === "slo"));
  return files && files[url] ? answer(files[url]) : Promise.resolve({ ok: false, status: 404, headers: { get: () => null }, json: () => Promise.reject(new Error("404")), text: () => Promise.resolve("") });
};
function page(body, files, hash) {
  const w = new JSDOM("<!doctype html><html><head></head><body>" + body + "</body></html>", { url: "https://example.org/" + (hash || ""), runScripts: "dangerously" }).window;
  w.fetch = live(files);
  w.CPL_TABS = { onActivate() {}, current: () => "", loadScript(src, name, cb) { if (!w[name] && fs.existsSync(path.join(ROOT, src))) w.eval(read(src)); cb(); } };
  w.eval(WORDS);
  return w;
}
const DRAW = {
  async "coci_lookup.js"() {
    const w = page('<div id="tab-coci-lookup"><div class="main-container"><div id="coci-lookup-root"></div></div></div>');
    w.CPL_COCI_LOOKUP = { _built_at: "2026-12-31", colleges: [COLLEGE], rows: [[0, "CCC000000001", "WELD", "1", "Arc Welding", 3, "C", "0956.50", "", "", ""]] };
    w.CPL_UC_MEMBERS = { generated_at: "2026-12-31 05:18", colleges: [COLLEGE], members: {} };
    w.CPL_COCI_DESC = { C: {} };
    w.eval(read("coci_lookup.js"));
    w.CPL_COCI_LOOKUP_TAB.activate();
    (await until(() => [...w.document.querySelectorAll(".ccl-table button")].filter((b) => txt(b) === "Arc Welding")[0])).click();
    return [() => w.document.querySelector(".cplcoci-outs"), ".src"];
  },
  async "commons_data.js"() {
    const side = "kb/status/commons_data_programs/fresno.outcomes.json";
    const w = page('<div id="tab-commons"><div id="commons-root"></div></div>', {
      "kb/status/commons_data.json": Object.assign(JSON.parse(read("kb/status/commons_data.json")), { live: {}, overall: {}, colleges: [{ id: 1, name: COLLEGE, district: "State Center", kind: "college", slug: "fresno", harvested: true, programs: 1, passing: 1, gap: 0, causes: {}, outcomes_file: side, confidence: null }] }),
      [side]: { schema: 1, college: COLLEGE, slug: "fresno", courses: { slo_courses: 1, objective_courses: 1, by_subject: [{ subject: "WELD", slo_courses: 1, objective_courses: 1 }] }, programs: [] } }, "#collect/slos/college/fresno/slos");
    delete w.CPL_TABS;   // with it, the address opens in the Commons' bottom bar, which needs every other Commons file
    ["cpl_session.js", "commons_progress.js", "commons_data.js", "commons.js"].forEach((f) => w.eval(read(f)));
    await w.CPL_COMMONS.boot();
    (await until(() => w.document.querySelector('#cdd-panel button[data-subj="WELD"]'))).click();
    (await until(() => w.document.querySelector('#cdd-panel button[data-course="WELD 1"]'))).click();
    return [() => w.document.querySelector("#cdd-panel .cdd-drill-text"), "p"];
  },
  async "cpl_pathways.js"() {
    const w = page('<div id="cpl-pathways-root"></div>');
    w.eval(read("cpl_pathways.js"));
    const slot = w.document.body.appendChild(w.CPL_PATHWAYS_TAB._outcomeSlot(COLLEGE, "WELD 1", "Arc Welding"));
    (await until(() => slot.querySelector(".cplpw-outchip"))).click();
    return [() => slot.querySelector(".cplpw-outinline"), ".cplpw-outsrc"];
  },
  async "program_requirements.js"() {
    const w = page('<div id="program-requirements-root"></div>');
    w.eval(read("commons_progress.js")); w.eval(read("program_requirements.js"));
    const M = w.CPL_PROGRAM_REQUIREMENTS, rec = { college: COLLEGE, control_number: "1", program_title: "Welding", award: "A.S. Degree", catalog_year: "2026-2027", source_url: "https://example.org/weld", measure: "units", total_min: 3, total_max: 3,
      checked: true, checks: { coverage: true, invented: true, arithmetic: "equal", reviewer: {} }, record: { program: { measure: "units" }, blocks: [{ name: "Required", rule: "all", courses: [{ code: "WELD 1", units: 3, alternatives: [] }] }] },
      display: { build: "test", counts: { here: 0, courses: 1 }, figure: {}, checks: {}, courses: { "WELD 1": { title: "Arc Welding" } } } };
    M._state.registry = [{ college: COLLEGE, catalog_url: "https://example.org/", catalog_year: "2026-2027", access_status: "ok", procedure: null }];
    M._state.records = [rec]; M._render(); M.openSplit(rec);
    (await until(() => w.document.querySelector(".prh-split-rec button.prh-outbtn"))).click();
    return [() => w.document.querySelector(".prh-exdialog"), "p.prh-small"];
  }
};

/* D. The file on the pages, and a page that has not read it: a COBI left open while the site updated loads the new script alone. */
["index.html", "CPL_Dashboard.html"].forEach((f) => check("D " + f + " loads the file", read(f).includes('<script src="outcome_source_words.js"></script>')));
check("D the site publishes it", /^publish outcome_source_words\.js$/m.test(read(".github/pages_allowlist.txt")));
PAGES.forEach((f) => {
  const fn = /function sourceName\(o\) \{.*\}\n/.exec(read(f)), ask = (N) => { try { return new Function("window", fn[0] + "return sourceName;")({ CPL_OUTCOME_SOURCE: N })({ source_system: "elumen_public_view" }); } catch (e) { return String(e); } };
  check("D " + f + " draws on without it, and prints no name", ask(undefined) === "" && ask({ word }) === " (eLumen)", ask(undefined) + " | " + ask({ word }));
});

(async () => {
  for (const f of PAGES) {
    let said = [], whole = "", why = "";
    try {
      const [box, at] = await DRAW[f]();
      await until(() => /As printed in/.test(txt(box())));
      said = [...box().querySelectorAll(at)].map(txt).filter((s) => /^As printed in/.test(s)); whole = txt(box());
    } catch (e) { why = String((e && e.stack) || e).slice(0, 400); }
    const state = said.filter((s) => /statewide/.test(s)), own = said.filter((s) => !/statewide/.test(s));
    check("⭐ C " + f + " names eLumen in words", own.length === 2 && /^As printed in the course outline of record \(eLumen\), read [^()_]+\.$/.test(own[0]), why || said.join(" | "));
    check("C " + f + " leaves the parentheses out where there is no name, and prints no code anywhere", own.length === 2 && /^As printed in the course outline of record, read [^()_]+\.$/.test(own[1])
      && !/_|handover/.test(whole), why || whole);
    if (f === "commons_data.js" || f === "cpl_pathways.js") check("C " + f + " keeps the statewide outline's own words", state.length === 1 && /^As printed in the statewide course outline, read [^()_]+\.$/.test(state[0]), why || said.join(" | "));
  }
  const failed = results.filter((r) => !r[1]);
  results.forEach(([name, ok, why]) => console.log((ok ? "  ok   " : "  FAIL ") + name + (ok ? "" : "\n       " + (why === undefined ? "" : why))));
  console.log("outcome_source_words.test.js: " + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})();
