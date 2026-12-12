// College Data Collection (commons_data.js): a college's unit problems read as program-requirement problems, with the
// two figures they rest on, the day of the database check, who acts, and the state's award size band.
//
// WHAT THIS GUARDS (S678, Commons Clarity's units ride-along with Sam, #3461 "Page findings" 1 to 4 and 6, first read
// on Chaffey College's panel):
//   (1) ⭐ the panel's known gaps name their dataset: a units cause reads "Program requirements, ..." and the SLO read
//       reads "Course SLOs, ...", so a reader arriving from the "SLO read waiting" card cannot take one for the other;
//       the cause table's caption says program requirements;
//   (2) ⭐ "live" in the census's "live, units unequal" names the database check and its day, and the cause box says
//       the check read our saved records, not the college's catalog;
//   (3) ⭐ each units program shows "Our lists add up to A; the catalog prints B" (Physical Therapist Assistant, 56
//       against 65), in the cause list and in the program's own pane;
//   (4) ⭐ "What would move it" names who acts, and a college with no correction rules of its own says so; the census's
//       new words replace "the pipeline's reconcile steps";
//   (6) ⭐ the award reads "Certificate of Achievement", and the size band "16S/24Q to fewer than 30S/45Q" reads as the
//       state's band in words, never as the program's units.
//
// The sample is synthetic (Sam, 2026-12-12, on #4592): a college row, its program sidecar and its live entry are built
// here with every cause the checks read (units unequal at the database check, page not found, no closed list,
// coverage, places none) and an SLO read with nothing loaded, then fed through the page's own render path. A real
// college's load (Chaffey's outline read on #4592 took its SLO-read gap away, correctly) cannot break a wording check.
// The committed data supplies only what no college owns (the rule's words, the live read's state). (7) reads the
// committed file as committed: it always runs on a synthetic committed-style sample with a units mismatch (Sam,
// 2026-12-12), and also on any committed sidecar carrying a units entry, picked by that property, never by name.
//
// Run from repo root: `node tests/commons_clarity_units.test.js`.
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, detail) { results.push([name, !!cond, detail]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const SESSION = fs.readFileSync("cpl_session.js", "utf8");
const PROGRESS = fs.readFileSync("commons_progress.js", "utf8");
const COMMONS = fs.readFileSync("commons.js", "utf8");
const SRC = fs.readFileSync("commons_data.js", "utf8");
const CENSUS = fs.readFileSync("kb/_harvest_gap_census.py", "utf8");
const DATA = JSON.parse(fs.readFileSync("kb/status/commons_data.json", "utf8"));
const STATUS = fs.existsSync("kb/status/commons.json") ? JSON.parse(fs.readFileSync("kb/status/commons.json", "utf8")) : {};

/* ── the synthetic college ── */
const NAME = "Sample Test College", SLUG = "sample-test-college";
const SIDE = "kb/status/commons_data_programs/sample-test.json";
/* An id above every committed one, so it names no real college. */
const SAMPLE_ID = Math.max(0, ...(DATA.colleges || []).map((c) => Number(c && c.id) || 0)) + 1000;
const CENSUS_AT = "2026-11-13 22:59Z";
/* The database check's day as the page writes it, from the sample's census basis. */
const CHECK_DAY = new Date(CENSUS_AT.slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const CHECK_RE = CHECK_DAY.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const U = "https://catalog.example.edu/program/";
/* The builder's units entries for the three units programs the checks read (as its S678 scratch build wrote them). */
const UNITS = {
  "42987": { sum: [56, 56], printed: [65, 65], status: "unequal", measure: "units", against: "program" },
  "20677": { sum: [18, 19], printed: [18, 18], status: "unequal", measure: "units", against: "program" },
  "31891": { sum: [78, 78], printed: [18, 18], status: "unequal", measure: "units", against: "program" },
};
/* One program or more per cause the panel words, with the range case (Business, a Certificate of Achievement in the
   16S/24Q band) beside a degree (Physical Therapist Assistant, 56 against 65). */
const PROGRAMS = [
  { cn: "20736", title: "Gerontology", award: "Certificate of Achievement requiring 8S/12Q to fewer than 16S/24Q units", cause: "coverage_fails", lever: "reconcile_steps", url: U + "20736" },
  { cn: "45032", title: "California General Education Transfer Curriculum (Cal-GETC)", award: "Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units", cause: "no_closed_list", lever: "program_course_file_refresh", url: null },
  { cn: "30503", title: "CSU-GE", award: "Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units", cause: "no_closed_list", lever: "program_course_file_refresh", url: null },
  { cn: "04779", title: "Commercial Music", award: "A.S. Degree", cause: "places_none", lever: "reader_page_assignment", url: U + "04779" },
  { cn: "20697", title: "Computer Information Systems", award: "Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units", cause: "page_not_found", lever: "reader_page_search", url: null },
  { cn: "20698", title: "Computer Networking", award: "A.S. Degree", cause: "page_not_found", lever: "reader_page_search", url: null },
  { cn: "20677", title: "Business", award: "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units", cause: "units_unequal", lever: "reconcile_steps", url: U + "20677" },
  { cn: "31891", title: "History", award: "A.A- T Degree", cause: "units_unequal", lever: "reconcile_steps", url: U + "31891" },
  { cn: "33233", title: "Music", award: "A.A- T Degree", cause: "units_unequal", lever: "reconcile_steps", url: U + "33233",
    units: { sum: [19.5, 21.5], printed: [21, 23], status: "unequal", measure: "units", against: "program" } },
  { cn: "42987", title: "Physical Therapist Assistant", award: "A.S. Degree", cause: "units_unequal", lever: "reconcile_steps", url: U + "42987" },
];
PROGRAMS.forEach((r) => { if (UNITS[r.cn]) r.units = UNITS[r.cn]; });
const SAMPLE_SIDE = { schema: 1, college: NAME, slug: "sample-test", basis: "live", census_at: CENSUS_AT, correction_rules: false, programs: PROGRAMS };
const tally = (k) => PROGRAMS.reduce((o, r) => { o[r[k]] = (o[r[k]] || 0) + 1; return o; }, {});
const ACTIVE = 120;
const SAMPLE = {
  id: SAMPLE_ID, name: NAME, district: "Sample Test Community College District", kind: "college", harvested: true, slug: "sample-test",
  programs: ACTIVE, passing: ACTIVE - PROGRAMS.length, gap: PROGRAMS.length, causes: tally("cause"), levers: tally("lever"),
  census_causes: tally("cause"), census_levers: tally("lever"), census_basis: { basis: "live", at: CENSUS_AT },
  census_programs: ACTIVE, census_gap: PROGRAMS.length, census_passing: ACTIVE - PROGRAMS.length,
  programs_file: SIDE, outcomes_file: null, read_at: "2026-11-10T12:00:00Z", read_kind: "capture",
  slo_queue: { state: "none", why: "the sample's public reports print objectives only", on: "2026-10-13", by: "test" },
  slo_next: { state: "none", why: "the sample's public reports print objectives only", runnable: false },
  scout: null, spot_check: null,
};
/* Its live entry: Active programs and their courses counted, no SLO or objective course loaded, so the SLO read's gap
   line draws. */
const SAMPLE_LIVE = {
  names: [NAME], programs: { active: ACTIVE, teachout: 0, approved: 0 },
  program_courses: { rows: 900, active_courses: 400, key_collisions: 0 },
  outcomes: { slo_courses: 0, slo_courses_on_active: 0, objective_courses: 0, objective_courses_on_active: 0 },
  registry: { row: true, catalog_link: true, course_outline_link: true },
};
const M2 = JSON.parse(JSON.stringify(DATA));
M2.colleges = (M2.colleges || []).concat([SAMPLE]);
M2.live = M2.live || {};
M2.live.colleges = Object.assign({}, M2.live.colleges || {}, { [String(SAMPLE_ID)]: SAMPLE_LIVE });
/* The census's lever words, so the page draws what the rebuilt file will hold. */
const lw = /"reconcile_steps": \("free", "([^"]+)"\s*"([^"]+)"\)/.exec(CENSUS);
M2.rule = M2.rule || {}; M2.rule.levers = M2.rule.levers || {};
if (lw) M2.rule.levers.reconcile_steps = { kind: "free", what: lw[1] + lw[2] };

function load(hash, data, files) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div id="commons-root">Loading</div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || ""), runScripts: "dangerously" });
  const w = dom.window;
  const bag = () => { const o = {}; return { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }; };
  Object.defineProperty(w, "localStorage", { value: bag(), configurable: true });
  Object.defineProperty(w, "sessionStorage", { value: bag(), configurable: true });
  const served = Object.assign({ "kb/status/commons_data.json": data, "kb/status/commons.json": STATUS }, files);
  w.fetch = function (url) {
    const hit = served[String(url)];
    if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) });
  };
  [SESSION, PROGRESS, SRC, COMMONS].forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 30; i++) await tick(); }

(async () => {
  const realIds = new Set((DATA.colleges || []).map((c) => String(c && c.id)).concat(Object.keys((DATA.live || {}).colleges || {})));
  const realNames = new Set((DATA.colleges || []).map((c) => c && c.name));
  check("fixture: the sample is synthetic (its id and name match no committed college, live entry or sidecar)",
    !realIds.has(String(SAMPLE_ID)) && !realNames.has(NAME) && !(DATA.colleges || []).some((c) => c && c.programs_file === SIDE) && !fs.existsSync(SIDE),
    [SAMPLE_ID, NAME, SIDE]);
  check("fixture: the sample row holds units causes and a live census basis",
    SAMPLE.census_causes.units_unequal > 0 && SAMPLE.census_basis.basis === "live" && SAMPLE.programs_file === SIDE, SAMPLE.census_causes);
  check("fixture: the sidecar lists the three units programs under the units cause, and the row counts every program",
    Object.keys(UNITS).every((cn) => PROGRAMS.some((r) => r.cn === cn && r.cause === "units_unequal" && r.units))
      && SAMPLE.census_causes.units_unequal >= Object.keys(UNITS).length && SAMPLE.census_gap === PROGRAMS.length,
    [SAMPLE.census_causes, SAMPLE.census_gap]);

  // ── the panel at the units cause ──
  const a = load("#collect/college/" + SLUG + "/cause/units_unequal", M2, { [SIDE]: SAMPLE_SIDE });
  await a.M.boot(); await settle();
  const panel = a.d.querySelector("#cdd-panel");
  const gaps = Array.from(panel.querySelectorAll(".cdd-gaps li")).map(txt);
  check("(1) ⭐ every census cause in the known gaps names program requirements",
    gaps.filter((g) => /programs?$/.test(g)).length >= 5 && gaps.filter((g) => /programs?$/.test(g)).every((g) => /^Program requirements, /.test(g)), gaps);
  check("(1) the SLO read names course SLOs", gaps.some((g) => /^Course SLOs, SLO read /.test(g)), gaps);
  check("(1) the cause table's caption says program requirements",
    /^Program requirements still to pass, by cause$/.test(txt(panel.querySelector("table.cdd-causes caption"))), txt(panel.querySelector("table.cdd-causes caption")));
  check("(2) ⭐ the units cause names the database check and its day, with no bare \"live\"",
    gaps.some((g) => new RegExp("^Program requirements, units unequal at the database check of " + CHECK_RE + ": \\d+ programs?$").test(g)) && !gaps.some((g) => /\blive, /i.test(g)), gaps);
  const basis = txt(panel.querySelector("[data-census-basis]"));
  check("(2) the cause box says the check read our saved records and not the catalog",
    new RegExp("From the database check of " + CHECK_RE).test(basis) && /saved program records/.test(basis) && /did not read the college's catalog again/.test(basis), basis);
  const pta = panel.querySelector('ul.cdd-progs > li[data-cn="42987"]');
  check("(3) ⭐ Physical Therapist Assistant shows both figures in the cause list",
    txt(pta && pta.querySelector("[data-units]")) === "Our lists add up to 56 units; the catalog prints 65 units.", txt(pta));
  const bus = panel.querySelector('ul.cdd-progs > li[data-cn="20677"]');
  check("(3) a range reads as a range (Business, 18 to 19 against 18)",
    txt(bus && bus.querySelector("[data-units]")) === "Our lists add up to 18 to 19 units; the catalog prints 18 units.", txt(bus));
  const mv = txt(pta && pta.querySelector("[data-lever]"));
  check("(4) ⭐ what would move it names who acts, in plain words",
    /^What would move it: a team session writes correction rules from the catalog's own wording, then rescores the saved record \(free\)\./.test(mv) && !/pipeline|reconcile/.test(mv), mv);
  check("(4) ⭐ and says the college has no correction rules of its own yet", /Sample Test College has no correction rules of its own on file yet\.$/.test(mv), mv);
  const busOf = txt(bus && bus.querySelector(".cdd-of"));
  check("(6) ⭐ the award reads alone, without the band", /^Certificate of Achievement; control number 20677$/.test(busOf), busOf);
  check("(6) ⭐ the band reads as the state's, in words",
    txt(bus && bus.querySelector("[data-band]")) === "The state sets this award's size band at 16 to fewer than 30 semester units (24 to fewer than 45 quarter units). The program's own units are the catalog's figure.",
    txt(bus && bus.querySelector("[data-band]")));
  check("(6) a degree carries no band line", !(pta && pta.querySelector("[data-band]")), txt(pta));

  // ── the program's own pane ──
  const b = load("#collect/college/" + SLUG + "/program/42987", M2, { [SIDE]: SAMPLE_SIDE });
  await b.M.boot(); await settle();
  const pane = txt(b.d.querySelector("#cdd-panel"));
  check("(3) ⭐ the program pane shows both figures", /Units\s*Our lists add up to 56 units; the catalog prints 65 units\./.test(pane), pane.slice(0, 600));
  check("(1) the program pane names the cause as a program requirement",
    new RegExp("Still to pass because\\s*Program requirements: units unequal at the database check of " + CHECK_RE).test(pane), pane.slice(0, 600));
  check("(4) the program pane's lever names who acts and the missing rules",
    /What would move it\s*A team session writes correction rules/.test(pane) && /Sample Test College has no correction rules of its own on file yet/.test(pane), pane.slice(0, 900));
  const c = load("#collect/college/" + SLUG + "/program/20677", M2, { [SIDE]: SAMPLE_SIDE });
  await c.M.boot(); await settle();
  const pane2 = txt(c.d.querySelector("#cdd-panel"));
  check("(6) the program pane gives the award and the state's size band apart",
    /Award\s*Certificate of Achievement\s*The state's size band\s*The state sets this award's size band at 16 to fewer than 30 semester units/.test(pane2), pane2.slice(0, 600));

  // ── (7) the committed-data path: a college row in the committed file and its sidecar, read as committed (no rule
  //    words laid over). It always runs on a synthetic committed-style sample with a units mismatch, and also on any
  //    committed sidecar that carries a units entry, picked by that property, never by name. ──
  const C7_NAME = "Sample Committed College", C7_SIDE = "kb/status/commons_data_programs/sample-committed.json";
  const C7_ID = SAMPLE_ID + 1;
  const C7_PROG = { cn: "51234", title: "Radiologic Technology", award: "A.S. Degree", cause: "units_unequal", lever: "reconcile_steps", url: U + "51234",
    units: { sum: [61, 62.5], printed: [70, 70], status: "unequal", measure: "units", against: "program" } };
  const C7_SIDE_BODY = { schema: 1, college: C7_NAME, slug: "sample-committed", basis: "live", census_at: CENSUS_AT, correction_rules: false, programs: [C7_PROG] };
  const C7_ROW = Object.assign(JSON.parse(JSON.stringify(SAMPLE)), {
    id: C7_ID, name: C7_NAME, slug: "sample-committed", programs_file: C7_SIDE, gap: 1, census_gap: 1,
    passing: ACTIVE - 1, census_passing: ACTIVE - 1,
    causes: { units_unequal: 1 }, census_causes: { units_unequal: 1 }, levers: { reconcile_steps: 1 }, census_levers: { reconcile_steps: 1 } });
  const D7 = JSON.parse(JSON.stringify(DATA));
  D7.colleges = (D7.colleges || []).concat([C7_ROW]);
  D7.live = D7.live || {};
  D7.live.colleges = Object.assign({}, D7.live.colleges || {}, { [String(C7_ID)]: Object.assign(JSON.parse(JSON.stringify(SAMPLE_LIVE)), { names: [C7_NAME] }) });
  const samples7 = [{ data: D7, col: C7_ROW, side: C7_SIDE_BODY, r: C7_PROG }];
  for (const col of DATA.colleges || []) {
    if (!col || !col.programs_file || !fs.existsSync(col.programs_file)) continue;
    const side = JSON.parse(fs.readFileSync(col.programs_file, "utf8"));
    const r = (side.programs || []).find((x) => x && x.units && x.units.sum && x.units.printed && x.units.sum[0] != null && x.units.printed[0] != null);
    if (r) { samples7.push({ data: DATA, col, side, r }); break; }
  }
  check("(7) fixture: the committed-style sample is synthetic and carries a units mismatch",
    !realIds.has(String(C7_ID)) && !realNames.has(C7_NAME) && !fs.existsSync(C7_SIDE)
      && (C7_PROG.units.sum[0] !== C7_PROG.units.printed[0] || C7_PROG.units.sum[1] !== C7_PROG.units.printed[1]), [C7_ID, C7_NAME]);
  const amt = (p) => { const lo = p[0], hi = p[1] == null ? lo : p[1]; return String(lo) + (hi !== lo ? " to " + String(hi) : "") + " units"; };
  let ran7 = 0;
  for (const s7 of samples7) {
    const want = "Our lists add up to " + amt(s7.r.units.sum) + "; the catalog prints " + amt(s7.r.units.printed) + ".";
    const slug = s7.col.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    const d = load("#collect/college/" + slug + "/program/" + s7.r.cn, s7.data, { [s7.col.programs_file]: s7.side });
    await d.M.boot(); await settle();
    const t7 = txt(d.d.querySelector("#cdd-panel"));
    check("(7) a committed-style sidecar with a units entry shows both figures (" + s7.col.name + ", " + s7.r.cn + ")", t7.indexOf(want) >= 0, [want, t7.slice(0, 600)]);
    ran7++;
  }
  check("(7) guard: the committed-data check read at least one sample", ran7 >= 1, ran7);

  let failed = 0;
  for (const [name, ok, detail] of results) {
    if (!ok) { failed++; console.log("FAIL " + name + (detail !== undefined ? "  [" + (typeof detail === "string" ? detail : JSON.stringify(detail)).slice(0, 700) + "]" : "")); }
    else console.log("PASS " + name);
  }
  console.log("\n" + (results.length - failed) + "/" + results.length + " checks passed");
  /* The jsdom windows keep timers alive; the run ends here. */
  process.exit(failed ? 1 : 0);
})();
