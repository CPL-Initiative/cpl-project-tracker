// The name a page prints for the system a course's outcomes were read from (outcome_source_words.js; S881, 2026-12-31).
//
// Four pages say where a course's outcomes were printed, and each printed our own code for the system beside it: "As printed in
// the course outline of record (elumen_public_view)". The failures this guards:
//   A. a code reaching a reader, from any committed read or from a system the file does not list;
//   B. a script that prints source_system itself in place of asking the file;
//   C. a page that draws the sentence with a code in it, or with empty parentheses;
//   D. COBI opening without the file, and a page losing the outcomes when the file has not loaded;
//   E. a list numbered twice ("1. 1. Assess"), a number that is part of the statement cut off, a list whose numbers are not the
//      page's own losing them, and a line of no-break spaces, which cannot wrap;
//   F. a filed copy of a page its college took down that gives another day than its own address, stands as high as a current
//      outline, hides the address that is gone, or comes from a host that has said no.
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
const api = require("../outcome_source_words.js"), { word, lines } = api;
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

// Where the outcomes were printed (S881): rows of a program page or a list of SLOs are filed as an outline's, so the page asks
// the system first. No name is our code, and none says an outline for what is not one.
const from = (system, kind) => api.from({ source_system: system, source_kind: kind });
check("an outline and a catalog page are named by their kind", from("curriqunet", "course_outline") === "the course outline of record"
  && from("elumen", "catalog") === "the catalog's course page" && from("handover", "course_outline") === "the course outline of record" && from("pdf", "course_outline") === "the course outline of record");
check("a program page, a syllabus and a list of SLOs are named as what they are, whatever kind they were filed under",
  [["program_page", "course_outline", "the college's program page"], ["slo_spreadsheet_pdf", "course_outline", "the college's SLO list"], ["oats_xlsx", "course_outline", "the college's SLO list"],
    ["slo_report", "other", "the college's SLO report"], ["simple_syllabus", "other", "the class syllabus"], ["handover", "other", "the college's SLO list"], ["ccn_template", "other", "the statewide course outline"]]
    .every(([s, k, w]) => from(s, k) === w));
const OWN = ["renamed_outline", "renamed_by_control_number", "outline_of:HIST 2"], under = (course_code, flags, source_system) => api.from({ course_code, flags, source_system: source_system || "curriqunet", source_kind: "course_outline" });
check("⭐ an outline that carries another code than the course is named with it: the college renamed the course, or one outline holds several", under("HIS 2", OWN) === "the course outline of record for HIST 2"
  && under("HIS 2", OWN, "slo_report") === "the college's SLO report for HIST 2", under("HIS 2", OWN));
check("the same code in another spelling, and a row with no such flag, name the outline alone", [["HIST-2", OWN], ["HIST2", OWN], ["HIS 2", ["renamed_code"]], ["HIS 2", ["outline_of:"]], ["HIS 2", []], ["HIS 2", null], ["HIS 2", undefined]]
  .every(([c, f]) => under(c, f) === "the course outline of record"));
// A page its college took down, read in a dated copy (kb/_archived_outlines.py): the page says so, and from when.
const COPY = ["archived_copy", "copy_dated_2025_06_12", "source_elcamino_cor_pdf"];
check("⭐ an archived copy is named as one, with its month", under("ARCH 100", COPY) === "the course outline of record, archived copy of June 2025"
  && under("HIS 2", COPY.concat("outline_of:HIST 2")) === "the course outline of record for HIST 2, archived copy of June 2025"
  && under("HIST 163", ["archived_copy", "copy_dated_2022_10_05"], "slo_report") === "the college's SLO report, archived copy of October 2022", under("ARCH 100", COPY));
check("a flag that gives no month of a year adds nothing", ["archived_copy", "copy_dated_2025", "copy_dated_2025_13_01", "copy_dated_2025_00_01", "report_dated_2018_12_06", "xcopy_dated_2025_06_12"]
  .every((f) => under("HIS 2", [f]) === "the course outline of record"));
// A college's SLO report says its month or its term: El Camino's are of 2013 to 2017, so a reader sees how old the words are.
const REPORT = (flags, code) => under(code || "PE 9A", flags, "slo_report"), SEVERAL = ["report_dated_fall_2016", "lines_from_several_reports"];
check("⭐ an SLO report is named with its month or its term", REPORT(["slo_report_2022", "report_dated_2022_09_15"]) === "the college's SLO report of September 2022"
  && REPORT(["report_dated_fall_2016"]) === "the college's SLO report of fall 2016" && REPORT(["report_dated_spring_summer_2017"]) === "the college's SLO report of spring and summer 2017"
  && REPORT(["report_dated_2019_10_28", "archived_copy", "copy_dated_2022_10_05"]) === "the college's SLO report of October 2019, archived copy of October 2022", REPORT(["report_dated_fall_2016"]));
check("SLOs from several reports name the newest, and a renamed course's old code stays beside the report", REPORT(SEVERAL) === "the college's SLO reports, the newest of fall 2016"
  && REPORT(SEVERAL.concat("outline_of:PE 221"), "PE 219A") === "the college's SLO reports for PE 221, the newest of fall 2016"
  && REPORT(["report_dated_fall_2016", "outline_of:PE 221"], "PE 219A") === "the college's SLO report of fall 2016 for PE 221", REPORT(SEVERAL));
check("a report flag with no date, and a date on another source, add nothing", ["report_dated_2016", "report_dated_autumn_2016", "report_dated_2022_19_15", "lines_from_several_reports"].every((f) => REPORT([f]) === "the college's SLO report")
  && under("PE 9A", SEVERAL) === "the course outline of record" && under("PE 9A", SEVERAL, "slo_spreadsheet_pdf") === "the college's SLO list");
check("a source not listed here is the college's page, never our code", ["a_new_reader", "constructor", "", null, undefined].every((s) => from(s, "other") === "the college's page" && from(s, "toString") === "the college's page") && api.from(null) === "the college's page");
const linkTo = (() => { const w = {}; new Function(read("outline_links.js")).call(w); return w.CPL_OUTLINE_LINKS.page; })();
check("a file a college sent us links nowhere, and a college's own page links as it stands", linkTo("https://github.com/CPL-Initiative/cpl-project-tracker/pull/5254") === ""
  && linkTo("https://www.github.com/x") === "" && linkTo("https://www.valleycollege.edu/accreditation/comprehensive_slo_spreadsheet.pdf").endsWith("spreadsheet.pdf") && linkTo("https://scc.losrios.edu/world-languages?tab=2").includes("losrios"));

/* F. Every filed copy from the Internet Archive. Its row's source is the archive's dated address, and the flag the words are
   made from gives the same day. A copy stands in for a page that is gone alone, and never for one its college closed. */
const CLOSED = ["c-id.net", "caljac.org", "fctconline.org", "dir.ca.gov", "gavilan.edu", "smc.edu", "losrios.edu", "fullcoll.edu", "cypresscollege.edu", "noce.edu", "nocccd.edu"]
  .concat(JSON.parse(read("kb/reference/blocked_hosts.json")).entries.map((e) => e.host));
const faults = (row) => {
  const at = /^https:\/\/web\.archive\.org\/web\/(\d{4})(\d\d)(\d\d)\d{6}\/(https?:\/\/([^/?#:]+).*)$/.exec(row.report || ""), days = (row.flags || []).filter((f) => /^copy_dated_/.test(f));
  if (!at) return ["its source is no dated address of the archive"];
  return [days.length === 1 && days[0] === ["copy_dated", at[1], at[2], at[3]].join("_") ? "" : "its flag gives another day than its address",
    row.confidence > 0 && row.confidence <= 65 ? "" : "it stands as high as a current outline", [404, 410].includes(row.gone_status) ? "" : "the college's own address is not known to be gone",
    CLOSED.some((h) => at[5] === h || at[5].endsWith("." + h)) ? "its host has said no" : "", / archived copy of [A-Z][a-z]+ \d{4}$/.test(api.from({ flags: row.flags })) ? "" : "the page would not say it is a copy"].filter(Boolean);
};
const copies = fs.readdirSync(path.join(ROOT, "kb/course_outcomes")).filter((d) => fs.statSync(path.join(ROOT, "kb/course_outcomes", d)).isDirectory()).flatMap((d) => fs.readdirSync(path.join(ROOT, "kb/course_outcomes", d)).filter((f) => /^read.*\.json$/.test(f)).flatMap((f) => {
  const text = read("kb/course_outcomes/" + d + "/" + f);
  return /web\.archive\.org|"archived_copy"/.test(text) ? JSON.parse(text).rows.filter((r) => (r.flags || []).includes("archived_copy") || /web\.archive\.org/.test(r.report || "")).map((r) => [d + " " + r.code, r]) : [];
}));
const wrong = copies.map(([name, r]) => [name, faults(r)]).filter((x) => x[1].length);
check("⭐ F every filed archived copy says its day, stands below a current outline and comes from an open host (" + copies.length + " rows)", copies.length && !wrong.length, wrong.slice(0, 6).map((x) => x[0] + ": " + x[1].join("; ")).join("\n       "));
const GOOD = { report: "https://web.archive.org/web/20250612081530/https://www.elcamino.edu/a/ARCH%20100.pdf", flags: ["archived_copy", "copy_dated_2025_06_12"], confidence: 65, gone_status: 404 };
check("F the check names each fault it guards", !faults(GOOD).length && [{ flags: ["archived_copy", "copy_dated_2025_06_13"] }, { flags: ["archived_copy"] }, { confidence: 70 }, { gone_status: 200 }, { gone_status: 403 },
  { report: GOOD.report.replace("www.elcamino.edu", "www.gavilan.edu") }, { report: GOOD.report.replace("www.elcamino.edu", "santamonica.curriqunet.com") }, { report: "https://www.elcamino.edu/a/ARCH%20100.pdf" }]
  .every((more) => faults({ ...GOOD, ...more }).length));

/* B. No script prints the field. What a script may do with it: ask for it in a read's columns, hand it to the one function, and
   tell the statewide outline by it. */
const scripts = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (dir ? scripts(dir + e.name + "/") : []) : /\.js$/.test(e.name) ? [dir + e.name] : []));
const prints = (src) => src.split("\n").filter((line) => !/^\s*(\/\/|\/\*|\*)/.test(line) && /source_system/.test(line.replace(/\.word\(\w+\.source_system\)/g, "")
  .replace(/[\w\]]\.source_system === "ccn_template"/g, "").replace(/,source_system,/g, ","))).map((line) => line.trim().slice(0, 160));
const all = scripts("").concat(scripts("library/"), scripts("sierra/")), named = all.filter((f) => f !== "outcome_source_words.js" && fs.readFileSync(path.join(ROOT, f)).includes("source_system"));   // the one file that reads it, held by part A
const printed = named.flatMap((f) => prints(read(f)).map((line) => f + ": " + line));
check("⭐ B no script prints source_system itself", !printed.length, printed.join("\n       "));
check("B the scan reads the four pages, and would name a script that prints it", PAGES.every((f) => named.includes(f))
  && prints('x = o.source_system ? " (" + o.source_system + ")" : "";').length === 1 && prints("var { source_system } = o;").length === 1);

/* E. The lines. As filed: Cabrillo ACCT 6 (run 53005499503), Los Medanos ART 003 (53032948107), Palo Verde (52113989532), Santa
   Barbara (48525689418), Marin (46312672023), the Desert (20261205122401), San Jose City REST 123 (48526216401), and with
   letters Merced BIOL-06 and AGEH 4 (50444419293). */
const nb = (s) => s.replace(/ /g, "\u00a0"), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const VALUE = "Explain the concept of highest and best use and evaluate its role in determining property value.", STEPS = "Describe and apply the steps in the appraisal process";
const cut = [
  [["1. Build dynamic spreadsheets tailored to the specific requirements of an accounting department.", "2. Create cell references, functions, and embedded formulas."],
    ["Build dynamic spreadsheets tailored to the specific requirements of an accounting department.", "Create cell references, functions, and embedded formulas."]],
  [["1.CSLO (GESLO) : Human Communication At the completion of the course", "2. CSLO (GESLO) : Ethical Insight At the completion of the course"],
    ["Human Communication At the completion of the course", "Ethical Insight At the completion of the course"]],
  [["SLO #1: Evaluate brain function", "SLO #2: Evaluate and describe the disease"], ["Evaluate brain function", "Evaluate and describe the disease"]],
  [["CSLO 1: Read critically", "CSLO 2: Analyze and explain"], ["Read critically", "Analyze and explain"]],
  [["SLO1- Analyze the chosen play", "SLO2- Work effectively"], ["Analyze the chosen play", "Work effectively"]],
  [["(1) Sign a greeting.", "(2) Sign a farewell."], ["Sign a greeting.", "Sign a farewell."]],
  [["1 - Recognize shapes.", "2 - Name colors."], ["Recognize shapes.", "Name colors."]],
  [["1. Outcomes assessment is explained.", "2. Objective tests are written."], ["Outcomes assessment is explained.", "Objective tests are written."]],
  [["A. Analyze Environmental Science terms.", "B. Describe Environmental Science concepts."], ["Analyze Environmental Science terms.", "Describe Environmental Science concepts."]],
  [["a) read a plan", "b) draw a plan"], ["read a plan", "draw a plan"]],
  [["1.\u00a0" + nb(VALUE)], [VALUE]]
].filter(([filed, shown]) => !same(lines(filed), shown));
check("⭐ E a printed number or letter the page numbers again leaves it, with its label", !cut.length, cut.map(([filed]) => filed[0] + " gives " + lines(filed)[0]).join("; "));
const kept = [
  ["Assess the effect of business decisions.", "Apply accounting principles."],
  ["3-D design principles are applied to a model.", "2-D design principles are applied to a poster."],
  ["1.5 volt circuits are measured.", "2.5 volt circuits are measured."],
  ["1. Interpret works of art.", "3. Analyze diverse works.", "4. Think critically."],
  ["1. Apply audio aesthetics.", "Apply basic recording techniques."],
  ["Lecture:", "1. Compare and contrast industry standards.", "2. Examine certifications."],
  ["1.", "1 . Develop fundamental skills.", "2 . Accumulate knowledge."],
  ["A. Applies to all SLOs.", "A1. Design and build a retail display for plants."],
  ["A. fumigatus is told from A. niger."],
  ["A. Read a plan.", "C. Draw a plan."],
  []
].filter((filed) => !same(lines(filed), filed));
check("⭐ E every other list stands as filed, a number that is part of the statement too", !kept.length, kept.map((filed) => filed[0] + " gives " + lines(filed)[0]).join("; "));
check("E a no-break space shows as a plain one, and the filed list is left as it was", (() => { const filed = [nb(VALUE), nb(STEPS)]; return same(lines(filed), [VALUE, STEPS]) && same(filed, [nb(VALUE), nb(STEPS)]); })());

/* C. One course drawn on each page: an outline read at eLumen's public view, one a person handed over, and the statewide
   outline's objectives, which two of the pages read. The first prints its own numbers (E). */
const COLLEGE = "Fresno City College", AT = { source_kind: "course_outline", read_run: 20, loaded_at: "2026-12-31T20:00:00Z", source_url: "https://example.org/outline/weld1" };
const ROWS = [["elumen_public_view", "slo", ["1. Strike\u00a0an arc.", "2. Weld a joint."]], ["handover", "slo", "Set the current."], ["ccn_template", "objective", "Read a weld symbol."]].map(([source_system, kind, said], i) => Object.assign({
  course_code: "WELD 1", course_title: "Arc Welding", kind, heading: "Learning Outcomes", lead: null, outcomes: [].concat(said), maps_to: null, shape: "list", fingerprint: String(i).repeat(32), source_system }, AT));
const answer = (body, extra) => Promise.resolve({ ok: true, status: 200, headers: { get: () => null }, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))), text: () => Promise.resolve(""), ...extra });
let CARRIES = null;   // the flags of the list a person handed over
const live = (files) => (url) => {
  url = decodeURIComponent(String(url));
  // The table answers with the columns a page asks for, so a page that leaves flags out cannot name the outline's own code.
  if (/\/course_outcomes\?/.test(url)) return answer(ROWS.filter((r) => !/kind=eq\.slo/.test(url) || r.kind === "slo").map((r) => Object.fromEntries(
    /select=([^&]+)/.exec(url)[1].split(",").map((k) => [k, k === "flags" ? (r.source_system === "handover" ? CARRIES : null) : r[k]]))));
  return files && files[url] ? answer(files[url]) : Promise.resolve({ ok: false, status: 404, headers: { get: () => null }, json: () => Promise.reject(new Error("404")), text: () => Promise.resolve("") });
};
function page(body, files, hash) {
  const w = new JSDOM("<!doctype html><html><head></head><body>" + body + "</body></html>", { url: "https://example.org/" + (hash || ""), runScripts: "dangerously" }).window;
  w.fetch = live(files);
  w.CPL_TABS = { onActivate() {}, current: () => "", loadScript(src, name, cb) { if (!w[name] && fs.existsSync(path.join(ROOT, src))) w.eval(read(src)); cb(); } };
  w.eval(WORDS); w.eval(read("outcome_read_order.js"));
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
  const own = /function outcomeLines\(o\) \{.*\}\n/.exec(read(f)), list = (N) => { try { return new Function("window", own[0] + "return outcomeLines;")({ CPL_OUTCOME_SOURCE: N })({ outcomes: ["1. Read."] }).join(); } catch (e) { return String(e); } };
  check("D " + f + " lists the filed lines without it, or with an older copy of it", list(undefined) === "1. Read." && list({ word }) === "1. Read." && list({ word, lines }) === "Read.", [undefined, { word }, { word, lines }].map(list).join(" | "));
});

(async () => {
  for (const f of PAGES) {
    let said = [], whole = "", why = "", items = [];
    try {
      const [box, at] = await DRAW[f]();
      await until(() => /As printed in/.test(txt(box())));
      said = [...box().querySelectorAll(at)].map(txt).filter((s) => /^As printed in/.test(s)); whole = txt(box());
      items = [...box().querySelectorAll("li")].map((li) => li.textContent);
    } catch (e) { why = String((e && e.stack) || e).slice(0, 400); }
    const state = said.filter((s) => /statewide/.test(s)), own = said.filter((s) => !/statewide/.test(s));
    check("⭐ C " + f + " names eLumen in words", own.length === 2 && /^As printed in the course outline of record \(eLumen\), read [^()_]+\.$/.test(own[0]), why || said.join(" | "));
    check("⭐ E " + f + " numbers a printed list once, in lines that wrap", items.includes("Strike an arc.") && items.includes("Weld a joint."), why || items.join(" | "));
    check("C " + f + " leaves the parentheses out where there is no name, and prints no code anywhere", own.length === 2 && /^As printed in the course outline of record, read [^()_]+\.$/.test(own[1])
      && !/_|handover/.test(whole), why || whole);
    if (f === "commons_data.js" || f === "cpl_pathways.js") check("C " + f + " keeps the statewide outline's own words", state.length === 1 && /^As printed in the statewide course outline, read [^()_]+\.$/.test(state[0]), why || said.join(" | "));
  }
  CARRIES = ["renamed_outline", "outline_of:WLD 1"];
  for (const f of PAGES) {
    let own = [], why = "";
    try {
      const [box, at] = await DRAW[f]();
      await until(() => /As printed in/.test(txt(box())));
      own = [...box().querySelectorAll(at)].map(txt).filter((s) => /^As printed in/.test(s) && !/statewide/.test(s));
    } catch (e) { why = String((e && e.stack) || e).slice(0, 400); }
    check("⭐ C " + f + " names the code an outline carries where it is another", own.length === 2 && /^As printed in the course outline of record \(eLumen\), read /.test(own[0])
      && /^As printed in the course outline of record for WLD 1, read [^()_]+\.$/.test(own[1]), why || own.join(" | "));
  }
  const failed = results.filter((r) => !r[1]);
  results.forEach(([name, ok, why]) => console.log((ok ? "  ok   " : "  FAIL ") + name + (ok ? "" : "\n       " + (why === undefined ? "" : why))));
  console.log("outcome_source_words.test.js: " + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})();
