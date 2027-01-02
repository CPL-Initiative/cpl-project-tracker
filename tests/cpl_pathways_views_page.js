// CPL Pathways as a reader meets it, front page and guide included, answered by small recorded replies: a published list
// of twelve programs at five colleges, their ladder files, the state's bachelor's degrees and five credentials. Used by
// tests/cpl_pathways_front.test.js, _guide, _way, _course, _list, _search and _college; not a test itself (tests/run.js
// runs *.test.js).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const DRIVE = require("./cpl_pathways_drive.js");
const read = (f) => fs.readFileSync(f, "utf8");

const COLLEGES = ["Cerritos College", "Norco College", "Santa Ana College", "El Camino College", "Foothill College"];
const AWARDS = ["", "A.S. Degree", "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units", "Noncredit program", "Baccalaureate of Science (B.S.) Degree."];
// [college, control number, title, award, 0, CPL here, could adopt, for consideration, courses]; each one's confidence is in BARS
const ROWS = [
  [0, "42158", "Apprenticeship: Field Ironworkers", 1, 0, 24, 3, 0, 24],   // a person drew this one whole, to a bachelor's
  [0, "41001", "Welding", 2, 0, 2, 5, 0, 7],
  [0, "41002", "Ironworker Safety", 3, 0],                                  // read from the catalog, not counted yet
  [1, "50001", "Management for Welding Shops", 1, 0, 20, 1, 0, 21],         // shares only the word Management with its college's bachelor's
  [1, "50002", "Construction Technology", 1, 0, 3, 6, 1, 12],
  [1, "50003", "Ironworking Fundamentals", 2, 0, 0, 2, 0, 5],
  [2, "04207", "Automotive Technology", 1, 0, 10, 4, 0, 12],
  [2, "04208", "Automotive Service", 1, 0, 9, 4, 0, 11],                    // a second pathway at the same college
  [2, "04209", "Environmental Science", 1, 0, 0, 0, 0, 14],
  [3, "43001", "Respiratory Therapist", 1, 0, 15, 2, 0, 18],                // shares a field with the bachelor's, but its ladder file does not join them
  [3, "43002", "Medical Assisting", 2, 0, 1, 0, 0, 9],
  [4, "34001", "Dental Hygiene", 1, 0, 12, 0, 0, 20]                        // its bachelor's is no longer active
];
const BARS = [100, 88, 90, 97, 100, 92, 100, 81, 100, 95, null, 100];
const LIST = { at: "2026-12-27T14:00:00Z", n: ROWS.length, counted: 11, colleges: COLLEGES, awards: AWARDS, platforms: {}, rows: ROWS, bars: BARS };
const BACHELORS = { programs: [
  { id: "t-auto", college: "Santa Ana College", program: "Automotive Technology", control: "46284", status: "Active" },
  { id: "t-cons", college: "Norco College", program: "Construction Management", control: "50009", status: "Active" },
  { id: "t-resp", college: "El Camino", program: "Respiratory Care", control: "43210", status: "Active" },   // the state's own spelling
  { id: "t-dent", college: "Foothill College", program: "Dental Hygiene", control: "34003", status: "Inactive" }
] };
const TABLE = ROWS.map((r) => ({ college: COLLEGES[r[0]], control_number: r[1], program_title: r[2], award: AWARDS[r[3]],
  counts: r.length > 5 ? { here: r[5], adopt: r[6], consider: r[7], courses: r[8] } : null })).sort((a, b) => (a.college + a.control_number < b.college + b.control_number ? -1 : 1));
const to = (n) => ({ leads_to: [{ control_number: n }] });
// A pathway as kb/_build_program_ladders.py files it: its stops, from the associate degree to the bachelor's.
const way = (from, up) => ({ id: from, title: "", stops: [{ level: "associate", control_number: from }, { level: "bachelor", control_number: up }] });
const LADDERS = {
  "index.json": { colleges: { "Cerritos College": "cerritos", "Santa Ana College": "santa_ana", "Norco College": "norco", "El Camino College": "el_camino", "Foothill College": "foothill" } },
  "cerritos.json": { programs: { "42158": { leads_to: [{ control_number: "41001", record: true, title: "Welding", award: "Certificate of Achievement", kind: "same_field", cip: "48.0508" }] } } },
  "santa_ana.json": { programs: { "04207": to("46284"), "04208": to("46284") }, pathways: [way("04207", "46284"), way("04208", "46284")] },
  "norco.json": { programs: { "50001": to("50009"), "50002": to("50009") }, pathways: [way("50001", "50009"), way("50002", "50009")] },
  "el_camino.json": { programs: { "43001": {} }, pathways: [] },
  "foothill.json": { programs: { "34001": to("34003") }, pathways: [way("34001", "34003")] }
};
// Every program once, in its pathway or alone, as the same builder files it for a search: [college, id, title, stops], a
// stop being [level, control number, title, careers?].
const SEARCH = { colleges: COLLEGES, levels: ["noncredit", "certificate", "associate", "bachelor"], rows: [
  [0, "42158", "Apprenticeship: Field Ironworkers", [[2, "42158", "Apprenticeship: Field Ironworkers"], [3, null, "B.S., Field Ironworker Supervisor"]]],
  [0, "41001", "Welding", [[1, "41001", "Welding", ["Welder", "Structural Ironworker"]]]],
  [0, "41002", "Ironworker Safety", [[0, "41002", "Ironworker Safety"]]],
  [1, "50001", "Management for Welding Shops", [[2, "50001", "Management for Welding Shops"]]],
  [1, "50002", "Construction Technology", [[1, "50003", "Ironworking Fundamentals"], [2, "50002", "Construction Technology"], [3, "50009", "Construction Management"]]],
  [2, "04207", "Automotive Technology", [[2, "04207", "Automotive Technology"], [3, "46284", "Automotive Technology"]]],
  [2, "04208", "Automotive Service", [[2, "04208", "Automotive Service"]]],
  [2, "04209", "Environmental Science", [[2, "04209", "Environmental Science"]]],
  [3, "43001", "Respiratory Therapist", [[2, "43001", "Respiratory Therapist"]]],
  [3, "43002", "Medical Assisting", [[1, "43002", "Medical Assisting"]]],
  [4, "34001", "Dental Hygiene", [[2, "34001", "Dental Hygiene"], [3, "34003", "Dental Hygiene"]]]
] };
LADDERS["search.json"] = SEARCH;
// The complete families the front page features, as kb/_build_cpl_pathways_candidates.py files them: one a person drew whole,
// one of the college's own, one by transfer. Each stage names its page: a program of ROWS, a stop of its pathway, or a credential.
const family = (college, title, n, own, certificate, top, career, transfer) => ({ college, title, transfer: !!transfer, cpl_courses: n, open: { control: own },
  stages: { high_school: { control: own, at: "before" }, adult_school: { control: own, at: "before" }, certificate: { control: certificate }, associate: { control: own }, bachelor: top, career } });
const FAMILIES = { families: [
  family("Cerritos College", "Field Ironworkers", 24, "42158", "41001", { control: "42158", at: "bachelor" }, { control: "42158", at: "career" }),
  family("Santa Ana College", "Automotive Technology", 11, "04207", "04208", { control: "04209" }, { cred: "OSHA 30" }),
  family("Norco College", "Construction Technology", 3, "50002", "50003", { control: "50002" }, { control: "50003", at: "career" }, true)
] };
const CREDENTIALS = {
  colleges: [["Cerritos College", "Cerritos"], ["Norco College", "Norco"], ["Santa Ana College", "Santa Ana"], ["El Camino College", "El Camino"]],
  sectors: { "46": "Construction Trades", "43": "Protective Services" },
  credentials: [
    { t: "OSHA 30", i: "OSHA", s: "46", p: 1, sw: [{ t: "x" }], a: [[0, 1, "WELD 10"], [1, 1, ""]], c: [[2, "CNST 1"]] },
    { t: "Military Police", i: "U.S. Army", s: "43", p: 6, a: [[0, 6, ""]], c: [] },
    { t: "Journeyman Ironworker", i: "State Apprenticeship", s: "46", p: 20, a: [[0, 20, ""]], c: [] },
    { t: "High School Welding", i: "Local High School", s: "46", p: 3, a: [[1, 3, ""]], c: [] },
    { t: "Awarded Nowhere Yet", i: "Someone", s: "46", p: 3, a: [], c: [[1, "CNST 9"]] }
  ]
};
/* ── Small records: one of each kind a program's page reads ── */
const course = (code, units, more) => Object.assign({ code, units, units_max: null, alternatives: [] }, more);
const all = (name, courses, more) => Object.assign({ name, rule: "all", minimum: null, option_group: null, stated: {}, courses }, more);
const earns = (name, exhibit, type) => ({ credentials: [name], exhibits: [{ exhibit, title: name, credential: name, type: type || "Industry Certification", recs: [] }] });
function record(college, control, title, award, blocks, courses, o) {
  o = o || {};
  const n = Object.keys(courses).length, here = Object.values(courses).filter((c) => c.here).length;
  return { college, control_number: control, program_title: title, award, catalog_year: "2026-2027", source_url: "https://catalog.example.edu/" + control, measure: o.measure || "units", plo: null,
    record: { program: Object.assign({ outcomes: [], careers: [] }, o.program), blocks, course_outcomes: [] },
    display: { figure: { up_to: o.up || 0, measure: o.measure || "units", total: { min: o.total || null, max: o.total || null } }, counts: o.uncounted ? null : { courses: n, here, adopt: 0, consider: 0 },
      courses, checks: { confidence_bar: { value: 88 } }, map: { status: "none" }, gaps: [] } };
}
const STORIES = read("library/my-cpl-story/index.html");
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 0));
const txt = (n) => (n && n.textContent || "").replace(/\s+/g, " ").trim();

/* opts: before, a function given the window before any of the page's own code, for a test that needs a layout;
   families, the complete families in place of those above, or "down", and slowFamilies, they wait for landFamilies();
   hash; hold, the list of programs waits for land(); down, no read of it comes (with hold, not until land()); table, no published list, so the
   table is read and its counts wait for land() ("uncounted": they never come); stories false, the story file does not
   come; rows, more programs for the list; list, what the published list holds, as a change to the one above; still, a reader who asks for less motion;
   reviewer, a signed-in one, and checks, each college's record checks for one; loader, the files the dashboard loads arrive
   through its loader, and "none" when the views' files never do; without, one file of them that does not; slowCredentials, the credentials wait for
   landCredentials(); credentials, others in place of the five below; taught, what adult schools and noncredit programs
   teach toward (caep_core.json) or "down", and slowTaught, it waits for landTaught(); adopt, Request Adopt's own form is on the page. For a program's own page: records, whole records by
   "college|control number"; slowRecord, the one whose read waits for landRecord(); ladders, college files in place of
   those above; slow, the college files wait for landWays();
   certs, the training and certification files; fields, the certifications to request (library/adopt/fields/), by file name,
   and slowFields, they wait for landFields(); contacts, the colleges' contact rows, or "down"; shared, the credit on shared courses (prototype/ccr_cpl.json).
   For a course: outcomes, the table's rows of learning outcomes, each one's own college where it names one; sisters, the list
   of courses a college of the same district can stand in for (kb/sister_outcomes.json); elsewhere, the shared-course files by subject; official,
   { ccn, cid }, the state's descriptions. Each may be "down", and `answer` holds them as the page reads them, to change
   while it is up. sierra, her side bar stands in, and `chips` keeps what the tab asked of its floating button. kept, the
   browser's own store as an earlier page left it ({ local, per }), for a reload. staff, what college_briefing.js reads for
   the cards of a college's staff: { summary, contacts, waiting, items, share }, the rows of each table, { live }, live_metrics.json, each "down" where its read fails, { activity }, the college analysis table's rows, and
   { slow }, the credit summary waits for landFacts(). A reviewer's session is then one that file takes for a sign-in.
   jobs, the occupations a college's programs line up with: { at }, which region's file holds each college's and how many
   rows, or "down", and { files }, each region's file by its slug; `brought` keeps what the site's loader was asked for. */
async function open(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="main-container"><div id="tab-cpl-pathways"><div class="main-container"><div id="cpl-pathways-root"></div></div></div></div></body></html>',
    { url: "https://example.org/index.html" + (opts.hash || "#cpl-pathways"), runScripts: "outside-only", pretendToBeVisual: true });
  const w = dom.window, local = Object.assign({}, (opts.kept || {}).local), per = Object.assign({}, (opts.kept || {}).per), asked = [], timers = [], errors = [];
  const bag = (o) => ({ getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } });
  Object.defineProperty(w, "localStorage", { value: bag(local), configurable: true });
  Object.defineProperty(w, "sessionStorage", { value: bag(per), configurable: true });
  w.addEventListener("error", (e) => errors.push(e.message));
  w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
  if (opts.before) opts.before(w);
  w.matchMedia = (q) => ({ matches: !!opts.still && /reduce/.test(q), media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  w.setInterval = (fn, ms) => { timers.push({ fn, ms, on: true }); return timers.length; };
  w.clearInterval = (id) => { if (timers[id - 1]) timers[id - 1].on = false; };
  w.IntersectionObserver = function (fn) { this.observe = () => { w.setTimeout(() => fn([{ isIntersecting: true }]), 0); }; this.disconnect = () => {}; };
  let land; const held = new Promise((r) => { land = r; });
  let landRecord; const late = new Promise((r) => { landRecord = r; });
  let landWays; const ways = opts.slow ? new Promise((r) => { landWays = r; }) : Promise.resolve();
  let landFields; const toAsk = opts.slowFields ? new Promise((r) => { landFields = r; }) : Promise.resolve();
  const answer = { outcomes: opts.outcomes || [], elsewhere: opts.elsewhere || {}, official: opts.official || {} }, chips = [];
  let landFamilies; const featured = opts.slowFamilies ? new Promise((r) => { landFamilies = r; }) : Promise.resolve();
  let landTaught; const teaches = opts.slowTaught ? new Promise((r) => { landTaught = r; }) : Promise.resolve();
  let landFacts; const known = opts.staff && opts.staff.slow ? new Promise((r) => { landFacts = r; }) : Promise.resolve();
  let landCredentials; const paid = opts.slowCredentials ? new Promise((r) => { landCredentials = r; }) : Promise.resolve();
  const files = Object.assign({}, LADDERS, opts.ladders || {}), more = opts.rows ? Object.assign({}, LIST, { n: ROWS.length + opts.rows.length, rows: ROWS.concat(opts.rows) }) : LIST;
  const list = opts.list ? opts.list(JSON.parse(JSON.stringify(more))) : more;
  // A read of one record, or of several programs' figures: the rows asked for, by the college and control numbers in it.
  function recordsAt(url) {
    const q = decodeURIComponent(url), college = (/[&?]college=eq\.([^&]+)/.exec(q) || [])[1], one = (/control_number=eq\.([^&]+)/.exec(q) || [])[1], few = (/control_number=in\.\(([^)]*)\)/.exec(q) || [])[1];
    const want = one ? [one] : few ? few.split(",").map((x) => x.replace(/"/g, "")) : [];
    return want.map((c) => (opts.records || {})[college + "|" + c]).filter(Boolean).map((r) => (few ? { control_number: r.control_number, figure: r.display.figure, counts: r.display.counts, careers: (r.record.program || {}).careers || [], degree_total: null } : r));
  }
  const say = (body, ok) => Promise.resolve({ ok: ok !== false, status: ok === false ? 500 : 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))), text: () => Promise.resolve(String(body)) });
  // What college_briefing.js reads, each table by its rows; a public reader's tables end in _pub.
  function staffAt(url) {
    const S = opts.staff, q = decodeURIComponent(url), id = Number((/college_id=eq\.(\d+)/.exec(q) || [])[1]), give = (x, none) => (x === "down" ? say(null, false) : say(x || none || []));
    if (/\/map_colleges\?/.test(url)) return give(S.colleges, COLLEGES.map((c, i) => ({ college_id: 901 + i, college_name: c, variants: [] })));
    if (/\/map_college_credit_summary(_pub)?\?/.test(url)) return known.then(() => give(S.summary));
    if (/\/map_college_contacts(_pub)?\?/.test(url)) return give(S.contacts);
    if (/\/map_college_cr_(waiting_pub|unit)\?/.test(url)) return give(S.waiting === "down" ? "down" : (S.waiting || []).filter((r) => r.college_id === id));
    if (/\/map_college_goal2(_pub)?\?/.test(url)) return give(S.share === "down" ? "down" : (S.share || []).filter((r) => r.college_id === id));
    if (/\/program_source_registry\?college_id=/.test(url)) return give([{ college: COLLEGES[id - 901] }]);
    if (/\/program_record_college_items\?/.test(url)) return give(S.items === "down" ? "down" : (S.items || []).filter((r) => r.college === (/[?&]college=eq\.([^&]+)/.exec(q) || [])[1]));
    return /live_metrics\.json/.test(url) ? give(S.live, {}) : null;
  }
  w.fetch = (url, o) => {
    url = String(url); asked.push({ url, body: o && o.body || "", method: o && o.method || "GET" });
    if (opts.staff) { const own = staffAt(url); if (own) return own; }
    if (/regional_cpl_opportunity_index\.json/.test(url)) return opts.jobs && opts.jobs.at !== "down" ? say({ colleges: opts.jobs.at }) : say(null, false);
    if (/pathways_index\.json/.test(url)) return opts.down && opts.hold ? held.then(() => say(null, false)) : opts.down || opts.table ? say(null, false) : opts.hold ? held.then(() => say(list)) : say(list);
    if (/program_requirement_records\?select=college,control_number,program_title/.test(url) && opts.table) return say(TABLE.map((r) => Object.assign({}, r, { counts: undefined })));
    if (/program_requirement_records\?select=college,control_number,counts/.test(url) && opts.table) return opts.table === "uncounted" ? say(null, false) : held.then(() => say(TABLE));
    if (opts.slowRecord && new RegExp("control_number=eq\\." + opts.slowRecord + "\\b").test(url)) return late.then(() => say(recordsAt(url)));
    if (/program_requirement_records\?select=control_number,checks/.test(url)) return opts.checks === "down" ? say(null, false) : say((opts.checks || {})[(/[&?]college=eq\.([^&]+)/.exec(decodeURIComponent(url)) || [])[1]] || []);
    if (/program_requirement_records\?/.test(url)) return opts.down ? say(null, false) : say(recordsAt(url));
    if (/cpl_pathways_families\.json/.test(url)) return featured.then(() => (opts.families === "down" ? say(null, false) : say(opts.families || FAMILIES)));
    if (/program_ladders\//.test(url)) { const f = url.replace(/^.*\//, "").replace(/\?.*$/, ""); return ways.then(() => (files[f] ? say(files[f]) : say(null, false))); }
    if (/program_certs\//.test(url) && opts.certs) { const f = url.replace(/^.*\//, "").replace(/\?.*$/, ""); return opts.certs[f] ? say(opts.certs[f]) : say(null, false); }
    if (/library\/adopt\/fields\//.test(url)) { const f = url.replace(/^.*\//, "").replace(/\?.*$/, ""); return toAsk.then(() => ((opts.fields || {})[f] ? say(opts.fields[f]) : say(null, false))); }
    if (/map_college_contacts_pub/.test(url) && opts.contacts) return opts.contacts === "down" ? say(null, false) : say(opts.contacts);
    if (/ccr_cpl\.json/.test(url)) return opts.shared ? say(opts.shared) : say(null, false);
    if (/credential_skills\.json/.test(url)) return opts.skills ? say({ skills: opts.skills }) : say(null, false);
    if (/adopt_data\.json/.test(url)) return paid.then(() => (opts.noCredentials ? say(null, false) : say(opts.credentials || CREDENTIALS)));
    if (/classes_by_credential\.json/.test(url)) return opts.classes ? say(opts.classes) : say(null, false);
    if (/caep_core\.json/.test(url)) return teaches.then(() => (!opts.taught || opts.taught === "down" ? say(null, false) : say(opts.taught)));
    if (/\/course_outcomes\?/.test(url)) {
      const q = decodeURIComponent(url), rows = answer.outcomes, codes = (/course_code=in\.\(([^)]*)\)/.exec(q) || [])[1];
      const at = (/[?&]college=eq\.([^&]+)/.exec(q) || [])[1];
      return rows === "down" ? say(null, false) : say(rows.filter((r) => (!codes || codes.split(",").includes('"' + r.course_code + '"')) && (!r.college || r.college === at)));
    }
    if (/sister_outcomes\.json/.test(url)) return opts.sisters ? say(opts.sisters) : say(null, false);
    if (/shared_courses\//.test(url)) { const f = answer.elsewhere, s = url.replace(/^.*\//, "").replace(/\.json.*$/, ""); return f === "down" ? say(null, false) : say(f[s] || { at: "", colleges: [], courses: {} }); }
    if (/(ccn_courses|cid_descriptors)\.json/.test(url)) { const f = answer.official; return f === "down" ? say(null, false) : say(/ccn_/.test(url) ? { courses: f.ccn || [] } : { descriptors: f.cid || [] }); }
    if (/my-cpl-story\/index\.html/.test(url)) return opts.stories === false ? say("", false) : say(STORIES);
    return say([]);
  };
  w.eval(read("cpl_session.js"));
  const who = { current: opts.reviewer ? { email: "reviewer@example.org", access_token: opts.staff ? ["a", "b", "c"].map((x) => x.repeat(20)).join(".") : "t" } : null };
  w.CPL_SESSION.get = () => who.current; w.CPL_SESSION.isFresh = (s) => !!s; w.CPL_SESSION.ensureFresh = () => Promise.resolve(who.current);
  w.CPL_SESSION.authHeaders = (x) => Object.assign({}, x || {});
  w.eval(read("college_short_names.js"));
  w.eval(read("outcome_read_order.js"));
  w.eval(read("outcome_source_words.js"));   // where a course's outcomes were printed, as the site loads it
  // tabs.js: a new hash opens its tab, and so does a press on the side menu (navigate: the hash, then the tab).
  const act = (tab) => w.dispatchEvent(new w.CustomEvent("cpl-tab-activated", { detail: { tab } }));
  w.addEventListener("hashchange", () => act(w.location.hash.replace(/^#/, "").split("/")[0]));
  const queue = [];
  if (opts.loader) {
    w.CPL_TABS = { navigate: (t) => { w.location.hash = "#" + t; act(t); }, assetUrl: (s) => s + "?v=1",
      loadScript: (src, name, cb) => { queue.push({ src, run: () => { if (!(opts.loader === "none" && DRIVE.VIEWS.includes(src)) && src !== opts.without && fs.existsSync(src) && !/credential_reference|coci_course_keys/.test(src)) w.eval(read(src)); cb(); } }); } };
    w.eval(read("cpl_pathways_data.js"));
  } else {
    w.CPL_TABS = { navigate: (t) => { w.location.hash = "#" + t; act(t); } };
    w.eval(read("cpl_pathways_data.js")); w.eval(read("cpl_pathways_roep_data.js")); w.CPL_BACCALAUREATES = JSON.parse(JSON.stringify(BACHELORS));
    w.eval(read("library/story_hero.js")); DRIVE.withList(w); DRIVE.withViews(w);
  }
  if (opts.sierra) {
    w.CPL_TABS.current = () => w.location.hash.replace(/^#/, "").split("/")[0];
    w.CPL_SIERRA_BAR = { setChip: (on) => chips.push(on), ask() {}, isOpen: () => false, close() {} };
  }
  if (opts.staff) { w.CPL_FUNDING = { colleges: COLLEGES.map((c) => ({ college: c })) }; w.COLLEGE_ACTIVITY_DATA = opts.staff.activity || []; w.eval(read("college_briefing.js")); }
  if (opts.adopt) w.eval(read("adopt_panel.js"));
  if (opts.taught && !opts.loader) w.eval(read("cpl_pathways_taught.js"));
  w.eval(read("cpl_pathways.js"));
  const brought = [];
  w.CPL_PATHWAYS_TAB.activate();
  if (opts.jobs) w.CPL_TABS.loadScript = (src, name, cb) => {   // what the page asks for once it stands: the occupations' own file, and one region's
    const slug = (/^regional_cpl_opportunity_(\w+)\.js$/.exec(src) || [])[1];
    brought.push(src);
    if (/^cpl_pathways_(occupations|briefing)\.js$/.test(src)) w.eval(read(src)); else if (slug && (opts.jobs.files || {})[slug]) w[name] = JSON.parse(JSON.stringify(opts.jobs.files[slug]));
    w.setTimeout(cb, 0);
  };
  const root = w.document.getElementById("cpl-pathways-root");
  const settle = async () => { for (let i = 0; i < 12; i++) await tick(); };
  const shown = (n) => { for (let x = n; x && x !== root; x = x.parentNode) if (x.hidden) return false; return true; };
  const buttons = () => [...root.querySelectorAll("button")].filter(shown);
  const p = {
    w, dom, root, asked, local, per, timers, errors, queue, who, settle, shown, buttons, txt, answer, chips, brought,
    land: async () => { land(); await settle(); },
    landWays: async () => { landWays(); await settle(); },
    landFields: async () => { landFields(); await settle(); },
    landFamilies: async () => { landFamilies(); await settle(); },
    landRecord: async () => { landRecord(); await settle(); },
    landCredentials: async () => { landCredentials(); await settle(); },
    landTaught: async () => { landTaught(); await settle(); },
    landFacts: async () => { landFacts(); await settle(); },
    next: async (src) => { const q = queue.splice(src ? queue.findIndex((x) => x.src === src) : 0, 1)[0]; if (q) q.run(); await settle(); },   // one of the loader's files arrives
    at: () => w.location.hash,
    title: () => txt(root.querySelector(".cplpf-title")),
    find: (words) => buttons().find((b) => (typeof words === "string" ? txt(b) === words : words.test(txt(b)))),
    press: async (words) => { const b = p.find(words); if (!b) throw new Error("no button " + words + " in: " + buttons().map(txt).join(" | ")); b.click(); await settle(); return b; },
    choose: async (sel, v) => { sel.value = v; sel.dispatchEvent(new w.Event("change", { bubbles: true })); await settle(); },
    type: async (box, v) => { box.value = v; box.dispatchEvent(new w.Event("input", { bubbles: true })); await tick(300); await settle(); },
    back: async () => { w.history.back(); await tick(20); await settle(); },
    forward: async () => { w.history.forward(); await tick(20); await settle(); },
    menu: async () => { w.CPL_TABS.navigate("cpl-pathways"); await tick(20); await settle(); },   // the side menu's own press
    leave: async (tab) => { w.CPL_TABS.navigate(tab); await tick(20); await settle(); },
    rows: () => [...root.querySelectorAll("#cplpw-list tbody button")].filter((b) => /cplpw[lcko]-open/.test(b.className)).map(txt),
    ways: (box) => [...(box || root).querySelectorAll(".cplps-rows > li .cplps-t")].filter(shown).map(txt),   // the rows of a search or of a college's page
    lead: () => txt(root.querySelector(".cplpf-lead")),
    trail: () => [...root.querySelectorAll(".cplpf-trail li")].map(txt).join(" / "),
    part: (heading) => { const h = [...root.querySelectorAll(".cplpf-box > h3, .cplpf-box > .cplps-top > h3")].filter(shown).find((x) => txt(x) === heading); return h ? h.closest(".cplpf-box") : null; },   // a box of the page, by its heading
    chip: () => txt(root.querySelector('#cplpw-list [aria-current="true"]')),
    // The front page's own question, Student, College or Partner: a test starts as a student unless it says unasked.
    side: async (name) => { const b = [...root.querySelectorAll(".cplpf-side")].filter(shown).find((x) => txt(x.querySelector("b")) === name); if (!b) throw new Error("no side " + name); b.click(); await settle(); },
    door: () => root.querySelector(".cplpf-door"),
    bar: () => root.querySelector(".cplpf-find"),   // the header's one bar, on every page but the front page and the guide
    barAlone: () => !!p.bar() && /^Search or ask Sierra ?Search$/.test(txt(p.bar())) && root.querySelectorAll(".cplpf-find").length === 1 && !root.querySelector(".cplpf-guide"),
    look: async (words, college) => { const d = p.door(); d.querySelector("input").value = words; if (college !== undefined) d.querySelector("select").value = college; await p.press("Search"); },
    fig: (label) => [...root.querySelectorAll(".cplpm-fig")].filter(shown).find((b) => (typeof label === "string" ? txt(b.querySelector("span")) === label : label.test(txt(b.querySelector("span"))))),   // a figure of the staff's cards
    figure: (label) => { const li = [...root.querySelectorAll(".cplpf-three li, .cplpf-figs li")].find((x) => typeof label === "string" ? txt(x.querySelector("p")) === label : label.test(txt(x.querySelector("p")))); return li && li.firstElementChild; }
  };
  await settle();
  if (!opts.unasked && [...root.querySelectorAll(".cplpf-side")].some(shown)) await p.side("Student");
  return p;
}
module.exports = { open, course, all, earns, record, ROWS, COLLEGES, LIST, BACHELORS, FAMILIES, CREDENTIALS, LADDERS, SEARCH, STORIES, txt, tick };
