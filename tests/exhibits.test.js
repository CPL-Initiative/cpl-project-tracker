// The Exhibits tab (exhibits.js) — the List, Queue, Progress, Rules and Requests (Sam, Open Asks Sheet 147 card 1, 2026-10-31).
//   - Rule 4 (both HTMLs identical) + the nav button / pane / mount / lazy boot, the nav group, both
//     workflows' build step and commit line, CI's builder test, the Commons row's link.
//   - Students: a reviewer-only read, sorted most first, a suppressed cell reads "Too few students to
//     show"; signed out, the page holds no count at all.
//   - Tokens only in the injected CSS; no glyphs in the rendered text; American spelling.
//   - Credentials (the credential panel, Sheet 147 step 2): every credential, most students first, a search,
//     and a panel whose issuer and training sites (many, each with the college it trains for) save as
//     _CREDENTIAL_REVIEW:: rows: training_sites_override as JSON and training_agency_override as the sites
//     joined. The live rows win over the daily file; a later one-trainer edit wins over the list.
//   - Exhibit Adoption folded into the panel (Sheet 147 step 3, kb/exhibits_adoption.json): a college chip opens
//     what it articulated (lines, units, its own exhibit) or the course it already teaches; Could adopt is the
//     M-ID prescriptive layer, never the TOP or C-ID overlap (Sam, 2026-09-24; Rule 7), on the panel; the What credit does it carry? and Who could adopt it? tiles; Request Quick Adopt from
//     map_links.js.
//
// Run from repo root: `npm test` (or `node tests/exhibits.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").trim(); }

// ───────────────────────────── Part A — static invariants ─────────────────────────────
const cpl = fs.readFileSync("CPL_Dashboard.html", "utf8");
const idx = fs.readFileSync("index.html", "utf8");
check("Rule 4: CPL_Dashboard.html === index.html", cpl === idx);
check("nav has the Exhibits button beside CPL Commons (the button renamed 2026-11-02)", /data-tab="commons">CPL Commons<\/button>\s*<button class="cpl-tab" data-tab="exhibits">Exhibits</.test(cpl));
check("pane #tab-exhibits and mount #exhibits-root exist", /id="tab-exhibits" data-tab="exhibits"/.test(cpl) && /id="exhibits-root"/.test(cpl));
check("boot wiring: onActivate('exhibits') loads exhibits.js", /onActivate\('exhibits'[\s\S]{0,300}loadScript\('exhibits\.js', 'CPL_EXHIBITS'/.test(cpl));
const groupsSrc = fs.readFileSync("nav_groups.js", "utf8");
check("nav_groups.js lists 'exhibits' after the Commons", /'commons', 'exhibits'/.test(groupsSrc));
// The daily's build commands live in scripts/daily_build.sh, run by its one build step (S641): read in place.
const daily = fs.readFileSync(".github/workflows/daily-dashboard.yml", "utf8").replace("run: bash scripts/daily_build.sh", "run: bash scripts/daily_build.sh\n" + fs.readFileSync("scripts/daily_build.sh", "utf8"));
const proc = fs.readFileSync(".github/workflows/cer-procedures.yml", "utf8");
check("the daily run builds and commits the review files", /python3 kb\/_build_exhibits_review\.py/.test(daily)
  && /git add kb\/exhibits_review\.json kb\/exhibits_review_courses\.json kb\/exhibits_adoption\.json/.test(daily));
check("the daily build runs after the suggestions it reads", daily.indexOf("_suggest_unclassified.py") < daily.indexOf("_build_exhibits_review.py"));
check("the nightly procedures run rebuilds and commits them", /python3 kb\/_build_exhibits_review\.py/.test(proc)
  && /git add kb\/exhibits_review\.json kb\/exhibits_review_courses\.json kb\/exhibits_adoption\.json/.test(proc)
  && proc.indexOf("_cer_procedures.py --classify") < proc.indexOf("_build_exhibits_review.py"));
check("CI runs the builder's test", /python3 tests\/exhibits_review_build_test\.py/.test(fs.readFileSync(".github/workflows/js-tests.yml", "utf8")));
{
  // One MAP address (Sam, 2026-10-26): every link goes through map_links.js, and the tab's copy for a page without it
  // must equal map_links.js's, or the two drift apart unseen.
  const ex = fs.readFileSync("exhibits.js", "utf8"), ml = fs.readFileSync("map_links.js", "utf8");
  const pick = function (src, name) { const m = src.match(new RegExp("var " + name + ' = "([^"]+)"')); return m && m[1]; };
  check("the tab's MAP page and view equal map_links.js's", pick(ex, "MAP_PAGE") && pick(ex, "MAP_PAGE") === pick(ml, "MAP_PAGE")
    && pick(ex, "MAP_VIEW") && pick(ex, "MAP_VIEW") === pick(ml, "MAP_VIEW"));
  check("the tab builds a MAP address in one function only", (ex.match(/MAP_PAGE \+ "\?Exhibit="/g) || []).length === 1);
}
check("the Commons row links Open Exhibits, at the Exhibits list of College Collections", /tab = "#commons\/lists\/exhibits"[^]*"href": tab, "text": "Open Exhibits"/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8")));
check("the Commons row's home is the Exhibits list of College Collections", /tab = "#commons\/lists\/exhibits"/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8"))
  && /\("exhibit", "Common Exhibit Reference", "#commons\/lists\/exhibits", row_exhibit\)/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8")));
check("the students function is migrated, reviewer-gated and closed to anon",
  (function () {
    const sql = fs.readFileSync("kb/migrations/2026-10-31_exhibit_title_students.sql", "utf8");
    return /is_allowed_reviewer\(\)/.test(sql) && /revoke all on function public\.exhibit_title_students\(text\[\], text\[\]\) from public, anon, authenticated/.test(sql)
      && /c\.n >= 10/.test(sql) && /c\.n between 1 and 9/.test(sql);
  })());
check("the governance map names the read and the tab", (function () {
  const g = JSON.parse(fs.readFileSync("kb/governance_surface_map.json", "utf8"));
  return g.mapped["tab:exhibits"] === "DR-07" && /k|ten|1 to 9/.test(g.dismissed["rpc:exhibit_title_students"] || "");
})());

const src = fs.readFileSync("exhibits.js", "utf8");
check("exhibits.js carries no service key", src.indexOf("service_role") === -1);
check("exhibits.js reads the saved titles under the CER's own namespace and field",
  /"_UNCLASSIFIED::"/.test(src) && /"unified_title_assignment"/.test(src));
check("exhibits.js writes the credential panel's fields under the CER's credential namespace",
  /"_CREDENTIAL_REVIEW::"/.test(src) && /"issuing_agency_override"/.test(src) && /"training_sites_override"/.test(src) && /"training_agency_override"/.test(src));
check("the governance map names the training sites field", (function () {
  const g = JSON.parse(fs.readFileSync("kb/governance_surface_map.json", "utf8"));
  return g.mapped["field:kb_curation.training_sites_override"] === "DR-07";
})());
check("the overlay sync reads the field and resolves it", /"training_sites_override"/.test(fs.readFileSync("kb/_apply_credential_review.py", "utf8"))
  && /def resolve_sites/.test(fs.readFileSync("kb/_apply_credential_review.py", "utf8")));
check("CI runs the sites test", /python3 tests\/credential_review_sites_test\.py/.test(fs.readFileSync(".github/workflows/js-tests.yml", "utf8")));
const cssStart = src.indexOf("var CSS = [");
const cssBlock = src.slice(cssStart, src.indexOf("].join(", cssStart));
check("the injected CSS names no raw hex color", !/#[0-9a-fA-F]{3,8}\b/.test(cssBlock));
check("the injected CSS uses First Light tokens", /var\(--cobalt\)/.test(cssBlock) && /var\(--seal-blue-text\)/.test(cssBlock) && /var\(--surface\)/.test(cssBlock));
check("the word controls are 24px tall, underlined, with no fill", /button\.exh-w \{ all:unset;[^}]*min-height:24px;[^}]*text-decoration:underline/.test(cssBlock));
check("a focus ring is drawn", /:focus-visible[^{]*\{ outline:2px solid var\(--seal-blue\)/.test(cssBlock));
check("two tiles across below 560px", /@media \(max-width: 560px\) \{ \.exh-dash \{ grid-template-columns:repeat\(2, minmax\(0, 1fr\)\)/.test(cssBlock));
check("reduced motion is honored", /prefers-reduced-motion: reduce/.test(cssBlock));
check("American spelling in the source", !/\b(colour|behaviour|organisation|analyse|centre|cancelled|catalogue|whilst|amongst)\b/i.test(src));

// ───────────────────────────── Part B — the renderer in jsdom ─────────────────────────────
const COLLEGES = ["Cabrillo College", "Cañada College", "Chabot College", "Copper Mountain College", "Cypress College",
  "Los Angeles Pierce College", "Modesto Junior College", "Norco College"];
const C = function (n) { return COLLEGES.indexOf(n); };
const DM = "Introduction to Digital Media High School Articulation";
const AP = "AP Computer Science A - Score of 3 or higher";
const JUV = "ADJU 232 - Juvenile Justice Procedures - Credit by Exam";
const WELD = "Welding 1 for";
const REVIEW = {
  schema: 1, written_at: "2026-10-31T08:00:00Z", sources: { procedures_run: "2026-10-31T07:47:00Z" },
  tiles: { names: { n: 5030, of: 5480, waiting: 450 }, aligned: { n: 209, of: 468 }, saved_not_folded: 0, settled_since_run: 0 },
  steps: { "Proposed": 1, "Wording check": 2, "Two issuers": 0, "Conflict with the reference": 1 },
  colleges: COLLEGES,
  held: [
    { raw: JUV, step: "Conflict with the reference", why: "the fold held the saved assignment", colleges: [],
      title: "Juvenile Law and Procedures", issuer: "", from: "the reference, reviewed by a person", saved: "Juvenile Justice Procedures",
      ids: ["MAPCXS-A2-J-1-001", "MAPCxS-JLAP-1-001"], art: [C("Copper Mountain College"), C("Modesto Junior College"), C("Norco College")],
      could: [C("Chabot College")], basis: "", same: false, trainers: ["Regional Academy"], exists: true },
    { raw: DM, step: "Proposed", why: "the classifier is unsure (0.80)", colleges: [C("Cabrillo College")],
      title: "Introduction to Digital Art", issuer: "Local High School", from: "C-ID ARTS 250", ids: ["MAPCXH-ITDM-1-001"],
      art: [C("Cabrillo College")], could: [C("Cañada College"), C("Cypress College")], basis: "C-ID ARTS 250", same: true,
      aligned_id: "ARTS 250", course: "DM 1", alternates: ["Digital Media Basics"], confidence: 0.8,
      under: ["ART 10 Digital Art", "DM 2 Intro Digital Art"], under_count: 2, exists: true },
    { raw: AP, step: "Wording check", why: "the classifier's title has a method word left in", colleges: [C("Los Angeles Pierce College")],
      title: "AP Computer Science A", issuer: "College Board", from: "the classifier", ids: ["MAPSAS-ACSA20-1-001"],
      art: [C("Los Angeles Pierce College")], could: [C("Norco College")], basis: "", same: false, courses_key: "teaches:AP Computer Science A" },
    { raw: WELD, step: "Wording check", why: "the classifier's title has a dangling word", colleges: [C("Norco College")],
      title: "Welding 1 for", issuer: "", from: "the classifier", ids: ["MAPCXI-WELD-1-001"],
      art: [C("Norco College")], could: [], basis: "", same: false }
  ]
};
const COURSES = { schema: 1, colleges: COLLEGES, courses: { "ARTS 250": {
  [String(C("Cabrillo College"))]: [["DM 1", "Intro to Digital Media", 3]],
  [String(C("Cypress College"))]: [["ART 20", "Digital Art I", 3], ["ART 20N", "Digital Art I", 0]] },
  "teaches:AP Computer Science A": { [String(C("Norco College"))]: [["CIS 5", "", 4]] } } };
const AC = ["Bakersfield College", "Cabrillo College", "Cañada College", "Chabot College", "De Anza College", "Norco College"];
const A = function (n) { return String(AC.indexOf(n)); };
const ADOPTION = { schema: 1, written_at: "2026-10-31T08:00:00Z", cip_sectors: { "11": "Computer and Information Sciences", "46": "Construction Trades" },
  colleges: AC, credentials: {
    "CompTIA Security+": { a: { [A("Cabrillo College")]: [3, [["CIS 75", "3 hours in Introduction Information Systems Security"]]],
      [A("Chabot College")]: [2, [["CNT 69", "2 hours in Network Security"]]] },
      c: { [A("Cañada College")]: [["CIS 60", "", 3]], [A("Cabrillo College")]: [["CIS 75", "", 3]], [A("De Anza College")]: [["CIS 108", "", 4.5]] },
      s: "11", p: 3,
      x: [["MAPCBEN-SF(-1-001", "Security Fund. (Security+)", 3], ["MAPCXI-CS-1-001", "CompTIA Security+", 3], ["MAPCXN-SCP1-1-001", "Security+ Prep", 2], ["MAPCxS-CSS/-1-001", "CS 004", 3]] },
    "IBEW Electrician Apprenticeship — Year 1": { a: { [A("Norco College")]: [3.5, [["ELC 401", "3.5 hours in Introduction to Electrical Theory"]]], [A("Bakersfield College")]: [0, []] },
      s: "46", p: 3.5, x: [["MAPAPP-IBEW-1-001", "IBEW Year 1", 3.5]] }
  } };
const LINKS = { by_title: { "IBEW Electrician Apprenticeship — Year 1": ["MAPAPP-IBEW-1-001"], "CompTIA Security+": ["MAPCXI-CS-1-001", "NOT-VERIFIED"] },
  found: { "MAPAPP-IBEW-1-001": { college: "Norco College" }, "MAPCXI-CS-1-001": { college: "Cabrillo College" } } };
const IBEW = "IBEW Electrician Apprenticeship — Year 1";
const SECP = "CompTIA Security+";
const MED = "Medical Core";
const JLP = "Juvenile Law and Procedures";
const CREDREF = { _generated_at: "2026-10-31T06:20:00+00:00", unified_titles: [
  { ut: IBEW, issuer: "International Brotherhood of Electrical Workers (IBEW)", trainer: "Joint Apprenticeship Training Committee (JATC)",
    students_served: null, served_suppressed: false, raw_variants: [{ r: "IBEW Electrician Apprenticeship (Year 1)" }, { r: "International Brotherhood of Electrical Workers Year 1" }],
    articulations: [{ cid: "ELEC M1001", sys: "M-ID", title: "Electrical Theory", local: [{ colleges: ["Norco College", "Bakersfield College"] }] }],
    potential_colleges: ["Chabot College"], cpl_types: ["Portfolio Review"], gen_rec: "3.5 hours in Electrical Theory", ccc_rec: "", disc_modal: "Electricity" },
  { ut: JLP, issuer: "California Community Colleges", trainer: "Regional Academy", students_served: null, served_suppressed: false,
    raw_variants: [{ r: "ADJU 232 Juvenile Procedures" }],
    articulations: [{ cid: "AJ 220", sys: "C-ID", title: "Juvenile Procedures", local: [{ colleges: ["Norco College", "Modesto Junior College", "Copper Mountain College"] }] }],
    potential_colleges: [], cpl_types: ["Credit by Exam"], gen_rec: "", ccc_rec: "3 units, AJ 220", disc_modal: "Administration of Justice" },
  { ut: MED, issuer: "Canyon High School", issuers: ["Canyon High School", "El Modena High School"], trainer: "Canyon High School",
    trainers: [{ site: "Canyon High School" }, { site: "El Modena High School" }], students_served: null, served_suppressed: true,
    raw_variants: [{ r: "Medical Core HS" }], articulations: [], potential_colleges: [], cpl_types: [], gen_rec: "", ccc_rec: "", disc_modal: "" },
  { ut: SECP, issuer: "CompTIA", trainer: null, students_served: 57, served_suppressed: false,
    raw_variants: [{ r: "CompTIA Security+ Certification" }, { r: "Security Fund. (Security+)" }, { r: "CompTIA S+ for CIS 060" }, { r: "Sec Plus" }],
    articulations: [{ cid: "ITIS 160", sys: "C-ID", title: "Network Security", local: [{ colleges: ["Cabrillo College"] }] }],
    potential_colleges: COLLEGES.concat(["De Anza College", "Fullerton College", "Long Beach City College"]), cpl_types: ["Industry Certification"],
    gen_rec: "3 units in Network Security", ccc_rec: "", disc_modal: "Computer Information Systems" }
] };
const OVERLAY = [
  { course_id: "_CREDENTIAL_REVIEW::" + JLP, field: "training_sites_override", reviewed_at: "2026-10-31T01:00:00.100+00:00",
    value: JSON.stringify([{ site: "Regional Academy North", college: "Norco College" }, { site: "Valley Academy" }]) },
  { course_id: "_CREDENTIAL_REVIEW::" + JLP, field: "training_agency_override", reviewed_at: "2026-10-31T01:00:00.300+00:00",
    value: "Regional Academy North; Valley Academy" },
  { course_id: "_CREDENTIAL_REVIEW::" + MED, field: "training_sites_override", reviewed_at: "2026-10-01T00:00:00+00:00",
    value: JSON.stringify([{ site: "Canyon High School" }, { site: "El Modena High School" }]) },
  { course_id: "_CREDENTIAL_REVIEW::" + MED, field: "training_agency_override", reviewed_at: "2026-10-20T00:00:00+00:00", value: "Orange High School" },
  { course_id: "_CREDENTIAL_REVIEW::" + SECP, field: "issuing_agency_override", reviewed_at: "2026-10-20T00:00:00+00:00", value: "CompTIA (Computing Technology Industry Association)" }
];
const STUDENTS = { "0": [null, true], "1": [442, false], "2": [398, false], "3": [0, false] };

// The Review read (#3223): a conflict card exists because a title was saved for it, so COBI holds that row, saved
// before the file was built. Every other held title has no row.
function conflictRows(review, url) {
  if (!/field=eq\.unified_title_assignment&course_id=in\./.test(url)) return null;
  return (review.held || []).filter((h) => h.step === "Conflict with the reference")
    .map((h) => ({ course_id: "_UNCLASSIFIED::" + h.raw, field: "unified_title_assignment", value: h.saved || "Saved earlier",
      reviewed_at: "2026-01-01T00:00:00+00:00" }));
}
function load(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="exhibits-root" style="border:1px dashed;padding:28px;">Loading</div></body></html>',
    { url: "https://example.org/" + (opts.hash || "#exhibits/list"), runScripts: "dangerously" });
  const w = dom.window;
  const calls = [];
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    calls.push({ url: url, method: init.method || "GET", body: init.body ? JSON.parse(init.body) : null, headers: init.headers || {} });
    function ok(obj) { return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(JSON.parse(JSON.stringify(obj))); } }); }
    function bad(status) { return Promise.resolve({ ok: false, status: status, json: function () { return Promise.resolve({}); } }); }
    if (url === "kb/exhibits_review.json") return opts.noData ? bad(404) : ok(opts.review || REVIEW);
    if (url === "kb/exhibits_review_courses.json") return ok(COURSES);
    if (url === "kb/exhibits_adoption.json") return opts.noAdoption ? bad(404) : ok(ADOPTION);
    if (/\/rest\/v1\/rpc\/exhibit_title_students$/.test(url)) {
      if (opts.notReviewer) return ok([]);
      const body = JSON.parse(init.body);
      const keys = Array.from(new Set(body.p_keys));
      return ok(keys.map(function (k) {
        if (k === "*") return { key: "*", students: 840, suppressed: false };
        const s = STUDENTS[k] || [0, false];
        return { key: k, students: s[0], suppressed: s[1] };
      }));
    }
    if (/\/rest\/v1\/kb_curation/.test(url) && (init.method || "GET") === "GET") {
      if (!opts.overlayFails && conflictRows(REVIEW, url)) return ok(conflictRows(REVIEW, url));
      return opts.overlayFails ? bad(503) : ok(opts.overlay || []);
    }
    if (/\/rest\/v1\/kb_curation/.test(url)) return opts.saveFails ? bad(500) : Promise.resolve({ ok: true, status: 201, json: function () { return Promise.resolve(null); } });
    return bad(404);
  };
  const sess = opts.signedIn ? { access_token: "aaaaaaaaaa.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.cccccccccc", email: "reviewer@example.org" } : null;
  w.CPL_SESSION = {
    ensureFresh: function () { return Promise.resolve(sess); },
    authHeaders: function () { return { apikey: "anon-key", Authorization: "Bearer anon-key" }; }
  };
  w.cplCollegeShort = function (n) { return n.replace(/ College$/, "").replace("Los Angeles ", "LA "); };
  // map_links.js's surface: the verified index, the one address, and the line of chips per building college.
  w.CPL_MAP_LINKS = {
    load: function () { calls.push({ url: "maplinks:load", method: "GET" }); return Promise.resolve(JSON.parse(JSON.stringify(LINKS))); },
    url: function (id) { return "https://map.example/opp?Exhibit=" + encodeURIComponent(id) + "&View=Non-Military"; },
    node: function (title) { const sp = w.document.createElement("span"); sp.className = "cpl-maplinks"; sp.setAttribute("data-ml-title", title);
      sp.textContent = "Request Quick Adopt in MAP, from the exhibit each college built"; return sp; }
  };
  w.CPL_TABS = { loadScript: function (src, name, cb) {
    calls.push({ url: "loadScript:" + src, method: "SCRIPT" });
    if (src === "credential_reference_data.js" && !opts.noCreds) w[name] = JSON.parse(JSON.stringify(CREDREF));
    // The List's engine, as COBI loads it.
    if (src === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = fs.readFileSync("commons_list.js", "utf8"); w.document.body.appendChild(e); }
    setTimeout(cb, 0);
  } };
  const s = w.document.createElement("script"); s.textContent = src; w.document.body.appendChild(s);
  return { w: w, d: w.document, M: w.CPL_EXHIBITS, root: w.document.getElementById("exhibits-root"), calls: calls };
}
function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
async function settle() { for (let i = 0; i < 6; i++) await tick(); }
function byText(d, sel, t) { return Array.from(d.querySelectorAll(sel)).find(function (b) { return txt(b) === t; }); }
function viewBtn(d, name) { return Array.from(d.querySelectorAll(".exh-views button")).find(function (b) { return txt(b).indexOf(name) === 0; }); }
function stepTile(d, label) { return Array.from(d.querySelectorAll(".exh-step")).find(function (b) { return txt(b.querySelector(".exh-sl")) === label; }); }
function title(d) { return d.getElementById("exh-title"); }
function current(d) { const li = d.querySelector(".exh-now"); return li ? txt(li.children[1]) : ""; }

(async function () {
  let t;
  // ───────────── Part C — a credential's issuer, training sites and adoption, in the List and its side panel ─────────────
  // The Credentials view retired into the List on 2026-11-03 (Sam: the original views retire once the List does what they
  // do). Its guards stand here against the List's columns and a row's side panel.
  t = load({ overlay: OVERLAY, hash: "#exhibits/rules" });
  await t.M.boot(); await settle();
  check("the views name List and Renamed titles, and no Review or Credentials view", t.d.querySelector('.exh-views a[href="#commons/lists/exhibits/renamed"]')
    && viewBtn(t.d, "List") && !viewBtn(t.d, "Review") && !viewBtn(t.d, "Credentials"));
  check("the credential file is not read until the List opens", !t.calls.some(function (c) { return c.url === "loadScript:credential_reference_data.js"; }));
  viewBtn(t.d, "List").click(); await settle();
  check("the List loads the reference's file once and the live rows", t.calls.filter(function (c) { return c.url === "loadScript:credential_reference_data.js"; }).length === 1
    && t.calls.some(function (c) { return /kb_curation\?select=course_id,field,value,reviewed_at/.test(c.url) && /field=in\.\(issuing_agency_override,training_agency_override,training_sites_override,unified_title_override,/.test(c.url)
      && /course_id=like\._CREDENTIAL_REVIEW%3A%3A%25/.test(c.url) && c.headers.Range === "0-999"; }));
  check("the view is current and counts the credentials", /List 4/.test(txt(t.d.querySelector('.exh-views [aria-current="page"]'))));
  const ctiles = Array.from(t.d.querySelectorAll(".exh-tile")).map(txt);
  check("the tiles count issuers and training sites", ctiles.some(function (x) { return /^Issuers4 of 4/.test(x); })
    && ctiles.some(function (x) { return /^Training sites3 of 4/.test(x); }));
  function heads(d) { return Array.from(d.querySelectorAll(".exh-l-table thead tr:first-child th")).map(txt); }
  function cell(d, ut, h) {
    const i = heads(d).findIndex(function (x) { return x.indexOf(h) === 0; });
    const tr = Array.from(d.querySelectorAll(".exh-l-table tbody tr")).find(function (r) { const k = r.querySelector("td[data-key]"); return k && k.getAttribute("data-key") === ut; });
    return tr && i > -1 ? txt(tr.children[i]) : null;
  }
  function listKeys(d) { return Array.from(d.querySelectorAll(".exh-l-table tbody td[data-key]")).map(function (x) { return x.getAttribute("data-key"); }); }
  check("a suppressed count reads Too few; none reads None yet", cell(t.d, SECP, "Students") === "57" && cell(t.d, MED, "Students") === "Too few"
    && cell(t.d, IBEW, "Students") === "None yet", [cell(t.d, SECP, "Students"), cell(t.d, MED, "Students"), cell(t.d, IBEW, "Students")].join("/"));
  check("the live issuer stands over the daily file's", cell(t.d, SECP, "Issuer") === "CompTIA (Computing Technology Industry Association)");
  check("no site reads empty", cell(t.d, SECP, "Training sites") === "—", cell(t.d, SECP, "Training sites"));
  check("the live list stands when its joined text matches the trainer saved beside it", cell(t.d, JLP, "Training sites") === "Regional Academy North; Valley Academy");
  check("a later one-trainer edit that differs wins over the list", cell(t.d, MED, "Training sites") === "Orange High School");
  const groups = Array.from(t.d.querySelectorAll(".exh-group > .exh-q")).map(txt);
  check("the tiles ask the three questions, then How is it kept? (the Commons' row, Sam 2026-11-01)",
    groups.join("|") === "What is it called?|What credit does it carry?|Who could adopt it?|How is it kept?", groups.join("|"));
  const all = Array.from(t.d.querySelectorAll(".exh-tile")).map(txt);
  check("the credit tiles count recommendations, statewide ones and the field",
    all.some(function (x) { return /^Credit recs3 of 4/.test(x); }) && all.some(function (x) { return /^Statewide recs1 of 4/.test(x); })
    && all.some(function (x) { return /^Field2 of 4/.test(x); }));
  check("the adoption tiles count the adoptable, the shared and the could-adopt credentials",
    all.some(function (x) { return /^Adoptable2 of 4/.test(x); }) && all.some(function (x) { return /^Shared3 of 4/.test(x); })
    && all.some(function (x) { return /^Could adopt1 of 4/.test(x); }));
  check("the adoption file and MAP's index load once with the List", t.calls.filter(function (c) { return c.url === "kb/exhibits_adoption.json"; }).length === 1
    && t.calls.filter(function (c) { return c.url === "maplinks:load"; }).length === 1);
  check("the views link names what Exhibit Adoption still holds", /The college matrix, in Exhibit Adoption/.test(txt(t.d.querySelector(".exh-views"))));

  const lfind = t.d.getElementById("exh-l-find");
  lfind.value = "valley academy"; lfind.dispatchEvent(new t.w.Event("input")); await settle();
  check("the finder finds a training site", listKeys(t.d).join("|") === JLP, listKeys(t.d).join("|"));
  lfind.value = "security fund"; lfind.dispatchEvent(new t.w.Event("input")); await settle();
  check("the finder finds a local title, every word (the Credentials view's search)", listKeys(t.d).join("|") === SECP, listKeys(t.d).join("|"));
  lfind.value = "el modena"; lfind.dispatchEvent(new t.w.Event("input")); await settle();
  check("the finder finds another issuer", listKeys(t.d).join("|") === MED, listKeys(t.d).join("|"));
  lfind.value = ""; lfind.dispatchEvent(new t.w.Event("input")); await settle();

  function titleOf(d, ut) { return Array.from(d.querySelectorAll(".exh-l-table tbody td.exh-l-title button.exh-l-open")).find(function (b) { return txt(b) === ut; }); }
  function pn(d) { return d.getElementById("exh-l-panel"); }
  function fold(d, id) { return pn(d) && pn(d).querySelector("details.exh-l-pn-" + id); }
  titleOf(t.d, IBEW).click(); await settle();
  let cp = pn(t.d);
  check("a credential's title opens its panel, focused on its bar", cp && txt(t.d.getElementById("exh-l-panel-t")) === "Exhibit: " + IBEW && t.d.activeElement === t.d.getElementById("exh-l-panel-t"));
  check("one line of what it is: the issuer, the field, the colleges, the students", txt(cp.querySelector(".exh-l-pn-meta"))
    === "International Brotherhood of Electrical Workers (IBEW) · CIP 46 Construction Trades · 0 MAP titles · 2 colleges articulate · Students: None yet",
    txt(cp.querySelector(".exh-l-pn-meta")));
  fold(t.d, "edit").open = true; fold(t.d, "more").open = true; await settle();
  check("the issuer is an input with its label", t.d.getElementById("exh-pn-issuer").value === "International Brotherhood of Electrical Workers (IBEW)"
    && t.d.querySelector('label[for="exh-pn-issuer"]'));
  check("the daily file's site is the first row, for any college", t.d.getElementById("exh-pn-site-0").value === "Joint Apprenticeship Training Committee (JATC)"
    && t.d.getElementById("exh-pn-col-0").value === "");
  const opts0 = Array.from(t.d.getElementById("exh-pn-col-0").options).map(function (o) { return o.value; });
  check("the college choices are Any college and the colleges that articulate it", opts0.join("|") === "|Bakersfield College|Norco College", opts0.join("|"));
  const more = fold(t.d, "more");
  check("the credit shows: the recommendation, the CPL type, the discipline and the courses", /Credit recommendation: 3\.5 hours in Electrical Theory/.test(txt(more))
    && /CPL type: Portfolio Review/.test(txt(more)) && /Discipline: Electricity/.test(txt(more)) && /Courses: M-ID ELEC M1001, Electrical Theory/.test(txt(more)), txt(more));
  check("the median and the exhibit in MAP", /The median articulating college awards 3\.5 units/.test(txt(more))
    && Array.from(cp.querySelector(".exh-l-pn-table tbody tr").children).slice(0, 3).map(txt).join("|") === "MAPAPP-IBEW-1-001|IBEW Year 1|3.5", txt(cp.querySelector(".exh-l-pn-table tbody tr")) + " // " + txt(more));
  check("MAP's line for the credential, with Request Quick Adopt", !!cp.querySelector('.cpl-maplinks[data-ml-title="' + IBEW + '"]') && /Request Quick Adopt/.test(txt(more)));
  const norco = Array.from(more.querySelectorAll(".exh-pn-ul li")).find(function (li) { return /^Norco College/.test(txt(li)); });
  check("an articulating college: its line, its units and the exhibit it built, in MAP", !!norco && /3\.5 units: ELC 401, 3\.5 hours in Introduction to Electrical Theory/.test(txt(norco))
    && norco.querySelector("a") && norco.querySelector("a").href === "https://map.example/opp?Exhibit=MAPAPP-IBEW-1-001&View=Non-Military", norco && txt(norco));
  const bak = Array.from(more.querySelectorAll(".exh-pn-ul li")).find(function (li) { return /^Bakersfield College/.test(txt(li)); });
  check("a college with no line says so and claims no exhibit", !!bak && /, 0 units/.test(txt(bak)) && !bak.querySelector("a"), bak && txt(bak));
  check("the panel has no emoji", !/[\u{1F300}-\u{1FAFF}☀-➿]/u.test(txt(cp)));

  // edit: two JATCs, each for its college
  t.d.getElementById("exh-pn-col-0").value = "Bakersfield College"; t.d.getElementById("exh-pn-col-0").dispatchEvent(new t.w.Event("change"));
  t.d.getElementById("exh-pn-site-0").value = "Kern County JATC"; t.d.getElementById("exh-pn-site-0").dispatchEvent(new t.w.Event("input"));
  byText(fold(t.d, "edit"), "button", "Add a training site").click(); await settle();
  check("Add a training site adds a row and focuses its box", t.d.getElementById("exh-pn-site-1") && t.d.activeElement === t.d.getElementById("exh-pn-site-1"));
  check("the first row's edits survive the redraw", t.d.getElementById("exh-pn-site-0").value === "Kern County JATC" && t.d.getElementById("exh-pn-col-0").value === "Bakersfield College");
  t.d.getElementById("exh-pn-save").click(); await settle();
  check("signed out, Save asks for a sign-in and writes nothing", /Sign in as a reviewer to save/.test(txt(fold(t.d, "edit").querySelector(".exh-status")))
    && !t.calls.some(function (c) { return /kb_curation$/.test(c.url) && c.method === "POST"; }));

  t.w.location.hash = "#exhibits/list";
  t.w.dispatchEvent(new t.w.CustomEvent("cpl-tab-activated", { detail: { tab: "exhibits" } })); await settle();
  check("a new visit reads its address and starts with no panel open", t.M._state.view === "list" && !pn(t.d));

  // signed in: the save
  t = load({ signedIn: true, overlay: OVERLAY });
  await t.M.boot(); await settle();
  await t.M.openCredential(IBEW); await settle();
  check("openCredential, the way in from another view, opens the List with the credential's panel, its issuer and sites open", t.M._state.view === "list"
    && pn(t.d) && txt(t.d.getElementById("exh-l-panel-t")) === "Exhibit: " + IBEW && fold(t.d, "edit").open && t.M._state.listFocus === null,
    [t.M._state.view, !!pn(t.d), pn(t.d) && txt(t.d.getElementById("exh-l-panel-t")), fold(t.d, "edit") && fold(t.d, "edit").open, t.d.activeElement && t.d.activeElement.id].join(" / "));
  t.d.getElementById("exh-pn-save").click(); await settle();
  check("Save with nothing changed writes nothing and says so", /Nothing changed/.test(txt(fold(t.d, "edit").querySelector(".exh-status")))
    && !t.calls.some(function (c) { return /kb_curation$/.test(c.url) && c.method === "POST"; }));
  t.d.getElementById("exh-pn-col-0").value = "Bakersfield College"; t.d.getElementById("exh-pn-col-0").dispatchEvent(new t.w.Event("change"));
  t.d.getElementById("exh-pn-site-0").value = "Kern County JATC"; t.d.getElementById("exh-pn-site-0").dispatchEvent(new t.w.Event("input"));
  byText(fold(t.d, "edit"), "button", "Add a training site").click(); await settle();
  t.d.getElementById("exh-pn-col-1").value = "Norco College"; t.d.getElementById("exh-pn-col-1").dispatchEvent(new t.w.Event("change"));
  t.d.getElementById("exh-pn-site-1").value = "  Inland Empire   JATC "; t.d.getElementById("exh-pn-site-1").dispatchEvent(new t.w.Event("input"));
  t.d.getElementById("exh-pn-issuer").value = "IBEW"; t.d.getElementById("exh-pn-issuer").dispatchEvent(new t.w.Event("input"));
  t.d.getElementById("exh-pn-save").click(); await settle();
  const cposts = t.calls.filter(function (c) { return /kb_curation$/.test(c.url) && c.method === "POST"; });
  const byField = {}; cposts.forEach(function (p) { byField[p.body.field] = p.body; });
  check("Save writes three rows under the credential's key, as the reviewer", cposts.length === 3 && cposts.every(function (p) {
    return p.body.course_id === "_CREDENTIAL_REVIEW::" + IBEW && p.body.reviewer_email === "reviewer@example.org" && /resolution=merge-duplicates/.test(p.headers.Prefer); }));
  check("the issuer saves as issuing_agency_override", byField.issuing_agency_override && byField.issuing_agency_override.value === "IBEW");
  check("the sites save as JSON, in order, each with its college, spaces folded",
    byField.training_sites_override && byField.training_sites_override.value === JSON.stringify([{ site: "Kern County JATC", college: "Bakersfield College" }, { site: "Inland Empire JATC", college: "Norco College" }]));
  check("the one-trainer field carries the sites joined", byField.training_agency_override && byField.training_agency_override.value === "Kern County JATC; Inland Empire JATC");
  check("the save says so and the List shows it at once", /Saved\. The tabs show it now/.test(txt(fold(t.d, "edit").querySelector(".exh-status")))
    && cell(t.d, IBEW, "Issuer") === "IBEW" && cell(t.d, IBEW, "Training sites") === "Kern County JATC; Inland Empire JATC");
  t.d.getElementById("exh-pn-save").click(); await settle();
  check("a second Save right after writes nothing", t.calls.filter(function (c) { return /kb_curation$/.test(c.url) && c.method === "POST"; }).length === 3);
  t.d.querySelector('#exh-l-panel [aria-label="Remove training site 2"]').click(); await settle();
  t.d.querySelector('#exh-l-panel [aria-label="Remove training site 1"]').click(); await settle();
  check("with no sites the editor says None named", /None named/.test(txt(fold(t.d, "edit").querySelector(".exh-sites"))));
  t.d.getElementById("exh-pn-save").click(); await settle();
  const last = t.calls.filter(function (c) { return /kb_curation$/.test(c.url) && c.method === "POST"; }).slice(3);
  check("clearing the sites saves an empty list and an empty trainer", last.length === 2
    && last.some(function (p) { return p.body.field === "training_sites_override" && p.body.value === "[]"; })
    && last.some(function (p) { return p.body.field === "training_agency_override" && p.body.value === ""; }));

  // another view opens the List's panel for a credential already in the reference
  t = load({ overlay: OVERLAY });
  await t.M.boot(); await settle();
  await t.M.openCredential(JLP); await settle();
  check("the List still opens the credential the title joins", txt(t.d.getElementById("exh-l-panel-t")) === "Exhibit: " + JLP
    && t.d.getElementById("exh-pn-site-0").value === "Regional Academy North" && t.d.getElementById("exh-pn-col-0").value === "Norco College");
  t.d.getElementById("exh-pn-issuer").value = "Draft issuer"; t.d.getElementById("exh-pn-issuer").dispatchEvent(new t.w.Event("input"));
  viewBtn(t.d, "Rules").click(); await settle();
  viewBtn(t.d, "List").click(); await settle();
  check("a panel draft outlives leaving the view", t.d.getElementById("exh-pn-issuer") && t.d.getElementById("exh-pn-issuer").value === "Draft issuer");
  await t.M.openCredential("Not In The Reference"); await settle();
  check("a title not yet in the reference opens no panel and says so", !pn(t.d) && /is not in the reference yet/.test(txt(t.root)));

  // Exhibit Adoption folded in: CompTIA Security+'s could-adopt colleges
  titleOf(t.d, SECP).click(); await settle();
  fold(t.d, "more").open = true; await settle();
  cp = pn(t.d);
  check("the meta line counts the articulating colleges (MAP's adopters joined) and the could-adopt ones", /2 colleges articulate · 2 could adopt/.test(txt(cp.querySelector(".exh-l-pn-meta"))),
    txt(cp.querySelector(".exh-l-pn-meta")));
  const could = Array.from(fold(t.d, "more").querySelectorAll(".exh-pn-ul")).pop();
  check("Could adopt lists the teaching colleges, the articulating one left out", /Cañada College already teaches CIS 60 \(3 units\)/.test(txt(could))
    && /De Anza College already teaches CIS 108 \(4\.5 units\)/.test(txt(could)) && !/Cabrillo/.test(txt(could)), txt(could));
  check("no withheld line: the over-merge gate is gone (Sam, 2026-12-18)", !/joins too many courses/.test(txt(cp)));
  check("an adopter MAP records beyond the reference is named with its line", /Chabot College\s*, 2 units: CNT 69, 2 hours in Network Security/.test(txt(cp)), txt(cp));
  check("the four exhibits are the members", cp.querySelectorAll(".exh-l-pn-table tbody tr").length === 4);
  check("an articulating college's verified exhibit links MAP; an unverified one never shows", /Cabrillo College, 3 units.*Its exhibit in MAP: MAPCXI-CS-1-001/.test(txt(cp)) && !/NOT-VERIFIED/.test(txt(cp))
    && Array.from(cp.querySelectorAll(".exh-pn-ul a")).some(function (a) { return a.href === "https://map.example/opp?Exhibit=MAPCXI-CS-1-001&View=Non-Military"; }), txt(cp));

  // the adoption file could not be read
  t = load({ noAdoption: true });
  await t.M.boot(); await settle();
  check("an unread adoption file leaves the List standing and says so on the tiles", listKeys(t.d).length === 4
    && Array.from(t.d.querySelectorAll(".exh-tile")).some(function (x) { return /^FieldCould not be read/.test(txt(x)); }));
  titleOf(t.d, SECP).click(); await settle();
  check("its panel says the exhibits and who could adopt it could not be read, rather than none", /The exhibits under this name could not be read/.test(txt(pn(t.d)))
    && /Who could adopt it could not be read/.test(txt(pn(t.d))), txt(pn(t.d)));

  // the live rows could not be read
  t = load({ overlayFails: true });
  await t.M.boot(); await settle();
  check("unread live rows fall back to the daily file and say so", /Today's saves could not be read/.test(txt(t.root))
    && cell(t.d, JLP, "Training sites") === "Regional Academy", txt(t.root).slice(0, 400));
  t = load({ noCreds: true });
  await t.M.boot(); await settle();
  check("an unread credential file says so", /The credentials could not be read \(the credential file did not load\)/.test(txt(t.root)));

  // #exhibits/<route>: the Commons row's counts land here, read once per visit (Sheet 148, link-retire)
  t = load({ hash: "#exhibits/conflict" });
  await t.M.boot(); await settle();
  check("#exhibits/conflict goes to the Commons Exhibits list, where the waiting titles are", t.w.location.hash === "#commons/lists/exhibits/titles", t.w.location.hash);
  t = load({ hash: "#exhibits/credentials" });
  await t.M.boot(); await settle();
  check("#exhibits/credentials, the retired view's address, opens the List", t.M._state.view === "list" && listKeys(t.d).length === 4);
  t = load({ hash: "#exhibits/nowhere" });
  await t.M.boot(); await settle();
  check("an unknown route opens the List", t.M._state.view === "list");

  // the one rule, shared with kb/_apply_credential_review.py
  const M = t.M;
  check("parseSites drops blanks and repeats and folds spaces", JSON.stringify(M._parseSites(JSON.stringify([{ site: " A  B " }, { site: "" }, { site: "A B" }, { site: "C", college: "Norco College" }, "x"])))
    === JSON.stringify([{ site: "A B" }, { site: "C", college: "Norco College" }]));
  check("parseSites reads a value that is not a list as null", M._parseSites("{}") === null && M._parseSites("not json") === null);
  check("joinSites names each site once", M._joinSites([{ site: "A" }, { site: "A", college: "X" }, { site: "B" }]) === "A; B");
  check("resolveSites: no list, no answer", M._resolveSites({ trainer: "A" }) === null);
  check("resolveSites: a later, different trainer stands the list down", M._resolveSites({ sites: '[{"site":"A"}]', sitesAt: "1", trainer: "B", trainerAt: "2" }) === null);
  check("resolveSites: the list stands when the trainer matches or is older",
    M._resolveSites({ sites: '[{"site":"A"}]', sitesAt: "1", trainer: "A", trainerAt: "2" }).length === 1
    && M._resolveSites({ sites: '[{"site":"A"}]', sitesAt: "2", trainer: "B", trainerAt: "1" }).length === 1);

  // The Review view retired (Commons retirement, item 11): none of its parts is left to reach.
  check("no Review card, rename batch or side panel is left in exhibits.js", !/function (card|renderSweep|renderRename|relatedPanel|courseSummary|finder|acceptAll)\(/.test(src));
  check("the CSS is injected once", t.d.querySelectorAll("#exh-css").length === 1);
  check("Exhibits lifts the page's 1400px cap in its own CSS (Sam, 2026-11-21)", /#tab-exhibits \.main-container \{ max-width:none;/.test(src));

  const failed = results.filter(function (r) { return !r[1]; });
  results.forEach(function (r) { console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "\n     " + r[2])); });
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
