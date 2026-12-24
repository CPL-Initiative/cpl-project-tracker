// The Exhibits tab (exhibits.js) — the Review queue, built first (Sam, Open Asks Sheet 147 card 1, 2026-10-31).
//   - Rule 4 (both HTMLs identical) + the nav button / pane / mount / lazy boot, the nav group, both
//     workflows' build step and commit line, CI's builder test, the Commons row's link.
//   - The card (mock-up version 26): the canonical title is the focus and editable; the local titles sit
//     under it; the CER step chip carries its plain hover; the step tiles filter; the finder goes to any
//     held exhibit; a could-adopt chip opens the college's aligned courses and Request Quick Adopt.
//   - The writes are the CER's own kb_curation rows (_UNCLASSIFIED::<local title>); a conflict's Change
//     to Proposed Title clears the saved assignment; re-keying a person-reviewed entry never leaves the page.
//   - Students: a reviewer-only read, sorted most first, a suppressed cell reads "Too few students to
//     show"; signed out, the page holds no count at all.
//   - Tokens only in the injected CSS; no glyphs in the rendered text; American spelling.
//   - Credentials (the credential panel, Sheet 147 step 2): every credential, most students first, a search,
//     and a panel whose issuer and training sites (many, each with the college it trains for) save as
//     _CREDENTIAL_REVIEW:: rows: training_sites_override as JSON and training_agency_override as the sites
//     joined. The live rows win over the daily file; a later one-trainer edit wins over the list.
//   - Exhibit Adoption folded into the panel (Sheet 147 step 3, kb/exhibits_adoption.json): a college chip opens
//     what it articulated (lines, units, its own exhibit) or the course it already teaches; Could adopt is the
//     M-ID prescriptive layer, never the TOP or C-ID overlap (Sam, 2026-09-24; Rule 7), on the panel and on the
//     Review card alike; the What credit does it carry? and Who could adopt it? tiles; Request Quick Adopt from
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
check("the Commons row links Open Exhibits, at its List (Sam, 2026-11-03)", /"href": tab \+ "\/list", "text": "Open Exhibits"/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8")));
check("the Commons row's tab is Exhibits (Sheet 148, link-retire)", /tab = "#exhibits"/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8"))
  && /\("exhibit", "Common Exhibit Reference", "#exhibits", row_exhibit\)/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8")));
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
check("exhibits.js writes the CER's own namespace and fields",
  /"_UNCLASSIFIED::"/.test(src) && /"unified_title_assignment"/.test(src) && /"issuing_agency_assignment"/.test(src));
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
check("single column below 560px", /@media \(max-width: 560px\) \{ \.exh-ccrow \{ grid-template-columns:minmax\(0, 1fr\)/.test(cssBlock));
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
    { url: "https://example.org/" + (opts.hash || "#exhibits/held"), runScripts: "dangerously" });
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
  // ── signed out ──
  let t = load();
  check("exhibits.js evaluates and registers CPL_EXHIBITS", t.M && typeof t.M.boot === "function");
  await t.M.boot(); await settle();
  check("the mount's placeholder style is dropped", !t.root.getAttribute("style"));
  check("the heading is Exhibits", txt(t.d.querySelector(".exh-h")) === "Exhibits");
  check("the status group asks What is it called?", txt(t.d.querySelector(".exh-q")) === "What is it called?");
  const tiles = Array.from(t.d.querySelectorAll(".exh-tile")).map(txt);
  check("the Names tile reads 5,030 of 5,480 with its meter", /Names5,030 of 5,480/.test(tiles[0]) && t.d.querySelector('.exh-bar[aria-label="91.8 percent"]'));
  check("the Aligned course tile reads 209 of 468", /209 of 468/.test(tiles[1]));
  {
    /* S747 (Sam's Commons Clarity list): with no title held, the tile reads in words, never "0 of 0". */
    const none = JSON.parse(JSON.stringify(REVIEW)); none.tiles.aligned = { n: 0, of: 0 };
    const z = load({ review: none }); await z.M.boot(); await settle();
    const al = Array.from(z.d.querySelectorAll(".exh-tile")).map(txt)[1] || "";
    check("with no title held, Aligned course reads None held, not 0 of 0", /Aligned courseNone held/.test(al) && !/0 of 0/.test(al), al);
  }
  check("signed out, the Students tile says reviewers only and asks for a sign-in", /Reviewers only/.test(tiles[2]) && /Sign in as a reviewer to see them/.test(tiles[2]));
  /* #3566 item 6: the stamps read in Pacific time and words, never a UTC code. */
  check("the stamps read in Pacific time, in words", /The nightly procedures ran at 12:47 AM PT on October 31, and the queue was built at 1:00 AM PT on October 31\./.test(txt(t.d.querySelector(".exh-titlebar")))
    && !/\d\d:\d\dZ/.test(txt(t.d.querySelector(".exh-titlebar"))));
  check("signed out, no students request is sent", !t.calls.some(function (c) { return /exhibit_title_students/.test(c.url); }));
  check("signed out, no student count is on the page", !/\b(442|398|840)\b/.test(txt(t.root)));
  check("All held is pressed with the whole queue's count", stepTile(t.d, "All held").getAttribute("aria-pressed") === "true" && txt(stepTile(t.d, "All held").querySelector(".exh-sn")) === "4");
  check("each step tile carries its plain hover", /keep, change or edit it/.test(stepTile(t.d, "Proposed").getAttribute("data-tip"))
    && /Proposed, 1\./.test(stepTile(t.d, "Proposed").getAttribute("aria-label")));
  /* #3566: the step reads in plain words, as saved and waiting for the fold, never as work. */
  /* #3566 worded the step as saved and waiting for the fold; S747 (Sam's Commons Clarity list) shows it only while a
     save waits, so this queue, with none saved, has no such tile. exhibits_review_reconcile.test.js covers it at 2. */
  check("Saved, waiting for the nightly run is absent while nothing waits",
    !Array.from(t.d.querySelectorAll(".exh-steps button")).some(function (b) { return /Saved, waiting for the nightly run/.test(txt(b)); }));
  check("without students the builder's order stands", current(t.d) === JUV);
  check("the footer says most colleges first", /1 of 4 · most colleges first/.test(txt(t.d.querySelector(".exh-foot"))));
  check("the CER step chip names the step, with its hover", /CER step: Conflict with the reference/.test(txt(t.d.getElementById("exh-chip-step")))
    && /never overwrites a person's decision/.test(t.d.getElementById("exh-chip-step").getAttribute("data-tip")));
  check("an older file's broad could-adopt list never shows (Rule 7; Sam, 2026-09-24)", /Could adopt \(0\)/.test(txt(t.d.querySelector(".exh-colleges")))
    && !Array.from(t.d.querySelectorAll(".exh-colleges .exh-cchip")).some(function (b) { return txt(b) === "Chabot"; }));
  check("the conflict shows the title saved earlier", /Saved earlier as “Juvenile Justice Procedures”/.test(txt(t.d.querySelector(".exh-card"))));
  check("the training site reads from the reference and is not an input", /Training site:Regional Academy/.test(txt(t.d.querySelector(".exh-read"))) && !t.d.querySelector(".exh-read input"));
  check("signed out, the students line asks for a sign-in", /Sign in as a reviewer to see students/.test(txt(t.d.querySelector(".exh-why"))));
  // Sam, 2026-11-13 (#3223): the Source ids open their summary in the side panel, where Open in MAP leaves the tab.
  check("the source links each exhibit in MAP through map_links.js, on its Non-Military card, from the side panel",
    Array.from(t.d.querySelectorAll(".exh-cdsum a")).filter(function (a) { return a.href === "https://map.example/opp?Exhibit=MAPCXS-A2-J-1-001&View=Non-Military"; }).length === 1
    && !!Array.from(t.d.querySelectorAll(".exh-card button")).find(function (b) { return txt(b) === "MAPCXS-A2-J-1-001"; }));

  // saving signed out
  byText(t.d, ".exh-acts button", "Next").click(); await settle();
  check("Skip moves to the next title", current(t.d) === DM);
  t.d.getElementById("exh-change").click(); await settle();
  check("signed out, a save asks for a sign-in and writes nothing", /Sign in as a reviewer to save/.test(txt(t.d.querySelector(".exh-status")))
    && !t.calls.some(function (c) { return /kb_curation/.test(c.url) && c.method !== "GET"; }));

  // the card
  check("the canonical title is the aligned course's, from its identity", title(t.d).value === "Introduction to Digital Art"
    && /Canonical title, from C-ID ARTS 250 \(edit it here\)/.test(txt(t.d.querySelector('label[for="exh-title"]'))));
  check("the issuer box carries the classifier's issuer", t.d.getElementById("exh-issuer").value === "Local High School");
  check("an existing credential says the title joins it", /Joins the credential already in the reference/.test(txt(t.d.querySelector(".exh-canon"))));
  check("the classifier's own title sits beside it with Use it", /Also proposed: Digital Media Basics/.test(txt(t.d.querySelector(".exh-canon"))));
  check("the local title being decided is highlighted, with its course", /Deciding now, Cabrillo: Introduction to Digital Media High School Articulation · articulated to DM 1/.test(txt(t.d.querySelector(".exh-now"))));
  check("the other local titles fold to and 2 more", byText(t.d, ".exh-under button", "and 2 more"));
  title(t.d).value = "Introduction to Digital Art and Media";
  title(t.d).dispatchEvent(new t.w.Event("input"));
  byText(t.d, ".exh-under button", "and 2 more").click(); await settle();
  check("the other local titles open", /ART 10 Digital Art/.test(txt(t.d.querySelector(".exh-under"))));
  check("an edited title survives a re-render", title(t.d).value === "Introduction to Digital Art and Media");
  check("an edited title drops the joins-the-credential note", t.d.querySelector(".exh-canon p").hidden === true);
  check("Could adopt names the same course and counts the colleges", /Could adopt \(2\), same course as C-ID ARTS 250/.test(txt(t.d.querySelector(".exh-colleges"))));
  const cyp = Array.from(t.d.querySelectorAll("button.exh-cchip")).find(function (b) { return txt(b) === "Cypress"; });
  check("a could-adopt chip is a button tied to the panel", cyp && cyp.getAttribute("aria-controls") === "exh-adopt" && cyp.getAttribute("aria-expanded") === "false");
  cyp.click(); await settle();
  const panel = t.d.getElementById("exh-adopt");
  check("the chip opens the college's aligned courses", !panel.hidden && /Courses aligned to C-ID ARTS 250 at this college/.test(txt(panel))
    && /ART 20 Digital Art I, 3 units/.test(txt(panel)) && /ART 20N Digital Art I, noncredit/.test(txt(panel)));
  check("the courses file loads on the first click only", t.calls.filter(function (c) { return c.url === "kb/exhibits_review_courses.json"; }).length === 1);
  check("the panel links Request Quick Adopt to the held exhibit", /Request Quick Adopt in MAP/.test(txt(panel))
    && panel.querySelector("a").href === "https://map.example/opp?Exhibit=MAPCXH-ITDM-1-001&View=Non-Military");
  check("the chip reads expanded", Array.from(t.d.querySelectorAll("button.exh-cchip")).find(function (b) { return txt(b) === "Cypress"; }).getAttribute("aria-expanded") === "true");
  check("the edit survived opening the chip too", title(t.d).value === "Introduction to Digital Art and Media");

  // filters and the finder
  stepTile(t.d, "Wording check").click(); await settle();
  check("a step tile filters the queue and presses", stepTile(t.d, "Wording check").getAttribute("aria-pressed") === "true"
    && current(t.d) === AP && /1 of 2 in Wording check/.test(txt(t.d.querySelector(".exh-foot"))));
  check("a filtered AP title offers the colleges that teach a course mapped to it", /Could adopt \(1\), teach a course mapped to it/.test(txt(t.d.querySelector(".exh-colleges"))));
  Array.from(t.d.querySelectorAll("button.exh-cchip")).find(function (b) { return txt(b) === "Norco"; }).click(); await settle();
  check("a teaching college's chip opens the course mapped to the proposed credential, with no empty title",
    /Courses at this college mapped to AP Computer Science A/.test(txt(t.d.getElementById("exh-adopt"))) && /CIS 5, 4 units/.test(txt(t.d.getElementById("exh-adopt")))
    && !/CIS 5 ,/.test(txt(t.d.getElementById("exh-adopt"))));
  const find = t.d.getElementById("exh-find");
  find.value = "weld"; find.dispatchEvent(new t.w.Event("input"));
  const hit = t.d.querySelector("#exh-results button");
  check("the finder lists a held exhibit by its title", hit && /Welding 1 for/.test(txt(hit)) && /Wording check/.test(txt(hit)));
  hit.click(); await settle();
  check("picking a result opens its card", current(t.d) === WELD);
  const find2 = t.d.getElementById("exh-find");
  find2.value = "zzz"; find2.dispatchEvent(new t.w.Event("input"));
  check("no match says so within the step", /No held exhibit in Wording check matches/.test(txt(t.d.getElementById("exh-results"))));
  check("an exhibit no college could adopt yet says None yet", /None yet/.test(txt(t.d.querySelector(".exh-colleges"))));
  byText(t.d, ".exh-acts button", "Teach a rule").click(); await settle();
  const ta = t.d.getElementById("exh-teach-words");
  check("Teach a rule opens a box for the rule in plain words", ta && byText(t.d, ".exh-teach button", "Copy for a session"));
  const msg = t.M._teachText(REVIEW.held[3], "Drop a trailing for.", "Welding 1", "");
  check("the message for a session names the rule, the example and the paste", /Add a CER procedure/.test(msg) && /Drop a trailing for\./.test(msg)
    && /“Welding 1 for” should read “Welding 1”/.test(msg) && /no investigation/.test(msg));

  // a new visit forgets the filter
  t.w.dispatchEvent(new t.w.CustomEvent("cpl-tab-activated", { detail: { tab: "exhibits" } })); await settle();
  check("a new visit starts on All held at the top", stepTile(t.d, "All held").getAttribute("aria-pressed") === "true" && current(t.d) === JUV);
  check("the CSS is injected once", t.d.querySelectorAll("#exh-css").length === 1);
  check("no emoji or pictograph in the rendered page", !/\p{Extended_Pictographic}/u.test(txt(t.root)));

  // ── signed in as a reviewer ──
  t = load({ signedIn: true });
  await t.M.boot(); await settle();
  const rpc = t.calls.find(function (c) { return /exhibit_title_students/.test(c.url); });
  check("the students function is asked once with each title's exhibits and the whole set",
    rpc && rpc.method === "POST" && rpc.body.p_keys.length === rpc.body.p_ids.length
    && rpc.body.p_keys.filter(function (k) { return k === "*"; }).length === 5 && rpc.body.p_ids.indexOf("MAPCxS-JLAP-1-001") !== -1);
  check("the request carries the reviewer's token", rpc.headers.Authorization === "Bearer " + "aaaaaaaaaa.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.cccccccccc" && rpc.headers.apikey === "anon-key");
  check("most students first: 442 leads", current(t.d) === DM && /442 students have credit on this exhibit/.test(txt(t.d.querySelector(".exh-why"))));
  check("the Students waiting tile reads the whole set", /Students waiting840/.test(txt(Array.from(t.d.querySelectorAll(".exh-tile"))[2])));
  check("the footer says most students first", /most students first/.test(txt(t.d.querySelector(".exh-foot"))));
  byText(t.d, ".exh-acts button", "Next").click(); await settle();
  byText(t.d, ".exh-acts button", "Next").click(); await settle();
  check("a cell under ten reads Too few students to show, ahead of none", current(t.d) === JUV && /Too few students to show/.test(txt(t.d.querySelector(".exh-why"))));
  byText(t.d, ".exh-acts button", "Next").click(); await settle();
  check("zero reads No students with credit yet", current(t.d) === WELD && /No students with credit yet/.test(txt(t.d.querySelector(".exh-why"))));

  // the conflict's buttons (Sam, 2026-10-31, at a conflict that would not save): Change and Keep write the
  // title the reference holds as unified_title_supersedes, as Another look does; the fold re-points it only
  // while that title stands.
  stepTile(t.d, "Conflict with the reference").click(); await settle();
  function curPosts() { return t.calls.filter(function (c) { return /kb_curation/.test(c.url) && c.method === "POST"; }); }
  byText(t.d, ".exh-acts button", "Keep Current Title").click(); await settle();
  let revRows = [].concat.apply([], curPosts().map(function (c) { return c.body; }));
  check("Keep Current Title on a conflict saves the title saved earlier over the reviewed one",
    revRows.length === 3 && revRows.every(function (r) { return r.course_id === "_UNCLASSIFIED::" + JUV && /^\d{4}-\d\d-\d\dT/.test(r.reviewed_at); })
    && revRows.some(function (r) { return r.field === "unified_title_assignment" && r.value === "Juvenile Justice Procedures"; })
    && revRows.some(function (r) { return r.field === "unified_title_supersedes" && r.value === "Juvenile Law and Procedures"; }));
  check("the note says the run moves it while the reviewed title stands",
    /over the reviewed title “Juvenile Law and Procedures”/.test(txt(t.d.querySelector(".exh-status"))) && /still stands/.test(txt(t.d.querySelector(".exh-status"))));
  // The step is empty once its one card is decided; Back sits on any card and returns there.
  stepTile(t.d, "All held").click(); await settle();
  byText(t.d, ".exh-acts button", "Previous").click(); await settle();
  check("Back returns to the conflict card", current(t.d) === JUV);
  title(t.d).value = "Something Else"; title(t.d).dispatchEvent(new t.w.Event("input"));
  t.d.getElementById("exh-change").click(); await settle();
  revRows = [].concat.apply([], curPosts().slice(1).map(function (c) { return c.body; }));
  check("an edited title on a conflict saves it with the reviewed title it replaces",
    revRows.some(function (r) { return r.field === "unified_title_assignment" && r.value === "Something Else"; })
    && revRows.some(function (r) { return r.field === "unified_title_supersedes" && r.value === "Juvenile Law and Procedures"; }));
  stepTile(t.d, "All held").click(); await settle();
  byText(t.d, ".exh-acts button", "Previous").click(); await settle();
  stepTile(t.d, "Conflict with the reference").click(); await settle();
  title(t.d).value = "Juvenile Law and Procedures"; title(t.d).dispatchEvent(new t.w.Event("input"));
  t.d.getElementById("exh-change").click(); await settle();
  const del = t.calls.find(function (c) { return /kb_curation/.test(c.url) && c.method === "DELETE"; });
  check("the reference's title on a conflict clears the saved assignment", del
    && del.url.indexOf("course_id=eq." + encodeURIComponent("_UNCLASSIFIED::" + JUV)) !== -1);
  check("the cleared title leaves the queue and says so", /the reference's title “Juvenile Law and Procedures” stands/.test(txt(t.d.querySelector(".exh-status")))
    && /Nothing waits in this step tonight/.test(txt(t.root)) && txt(stepTile(t.d, "All held").querySelector(".exh-sn")) === "3");
  const nPosts = curPosts().length;

  // a save
  stepTile(t.d, "All held").click(); await settle();
  title(t.d).value = "Introduction to Digital Art"; title(t.d).dispatchEvent(new t.w.Event("input"));
  t.d.getElementById("exh-issuer").value = "Cabrillo High School"; t.d.getElementById("exh-issuer").dispatchEvent(new t.w.Event("input"));
  t.d.getElementById("exh-change").click(); await settle();
  const posts = t.calls.filter(function (c) { return /kb_curation$/.test(c.url) && c.method === "POST"; }).slice(nPosts);
  check("Change to Proposed Title writes the CER's two rows", posts.length === 2
    && posts.every(function (p) { return p.body.course_id === "_UNCLASSIFIED::" + DM && p.body.reviewer_email === "reviewer@example.org"; })
    && posts.some(function (p) { return p.body.field === "unified_title_assignment" && p.body.value === "Introduction to Digital Art"; })
    && posts.some(function (p) { return p.body.field === "issuing_agency_assignment" && p.body.value === "Cabrillo High School"; }));
  check("the write merges on the row's key, as the CER's Save does", posts.every(function (p) { return /resolution=merge-duplicates/.test(p.headers.Prefer); }));
  check("the saved title leaves the queue and the next one opens", current(t.d) === AP && /Saved “Introduction to Digital Art”. The nightly run adds it/.test(txt(t.d.querySelector(".exh-status"))));
  byText(t.d, ".exh-acts button", "Keep Current Title").click(); await settle();
  const keep = t.calls.filter(function (c) { return /kb_curation$/.test(c.url) && c.method === "POST"; }).slice(nPosts + 2);
  check("Keep Current Title saves the local title as its own title", keep.some(function (p) { return p.body.field === "unified_title_assignment" && p.body.value === AP; }));
  // Sam, 2026-10-31: Change to Proposed Title first, the local title in bold, and Back to the cards before.
  const firstAct = t.d.querySelector(".exh-acts button");
  check("Change to Proposed Title is the first word, Keep Current Title beside it",
    txt(firstAct) === "Change to Proposed Title" && txt(firstAct.nextElementSibling) === "Keep Current Title");
  check("the local title being decided is in bold", !!t.d.querySelector(".exh-now strong"));
  byText(t.d, ".exh-acts button", "Previous").click(); await settle();
  check("Previous returns the last card decided, its box holding what was saved for it, and saves nothing", current(t.d) === AP
    && /Saved this visit or earlier as “AP Computer Science A - Score of 3 or higher”; nothing changes unless you save again/.test(txt(t.d.querySelector(".exh-status")))
    && title(t.d).value === AP);
  byText(t.d, ".exh-acts button", "Previous").click(); await settle();
  check("Back again reaches the card before it, its save named on the card", current(t.d) === DM
    && /Saved earlier as “Introduction to Digital Art”/.test(txt(t.d.querySelector(".exh-card"))));
  title(t.d).value = "Digital Art"; title(t.d).dispatchEvent(new t.w.Event("input"));
  t.d.getElementById("exh-change").click(); await settle();
  const again = t.calls.filter(function (c) { return /kb_curation$/.test(c.url) && c.method === "POST"; }).slice(-2);
  check("a new choice after Back writes the same keys again, so it replaces the first save",
    again.some(function (p) { return p.body.course_id === "_UNCLASSIFIED::" + DM && p.body.field === "unified_title_assignment" && p.body.value === "Digital Art"; })
    && again.every(function (p) { return /resolution=merge-duplicates/.test(p.headers.Prefer); }));

  // Accept all proposed titles (Sam, 2026-10-31): a confirm first, then the list's titles in one write; conflicts stay.
  t = load({ signedIn: true });
  await t.M.boot(); await settle();
  const allWord = Array.from(t.d.querySelectorAll(".exh-bulk button")).find(function (b) { return /^Accept all proposed titles \(\d+\)$/.test(txt(b)); });
  const n = allWord ? Number(/\((\d+)\)/.exec(txt(allWord))[1]) : 0;
  check("Accept all proposed titles counts the list's titles, conflicts left out", !!allWord && n === 3);
  allWord.click(); await settle();
  check("Accept all asks first, naming the steps and the conflict that stays",
    /Save the proposed title and issuer for the 3 titles in this list/.test(txt(t.d.querySelector(".exh-bulk")))
    && /The other 1, in conflict with the reference or saved earlier, stay as they are/.test(txt(t.d.querySelector(".exh-bulk")))
    && !t.calls.some(function (c) { return /kb_curation$/.test(c.url) && c.method === "POST"; }));
  byText(t.d, ".exh-bulk button", "Save all 3").click(); await settle();
  const bulkPosts = t.calls.filter(function (c) { return /kb_curation$/.test(c.url) && c.method === "POST"; });
  check("Save all writes the two CER rows per title in one merging request",
    bulkPosts.length === 1 && Array.isArray(bulkPosts[0].body) && bulkPosts[0].body.length === 6
    && bulkPosts[0].body.every(function (r) { return r.reviewer_email === "reviewer@example.org" && /^_UNCLASSIFIED::/.test(r.course_id); })
    && /resolution=merge-duplicates/.test(bulkPosts[0].headers.Prefer));
  check("after Save all only the conflict waits, and the status says so",
    /Saved the proposed title for 3 titles/.test(txt(t.d.querySelector(".exh-status"))) && current(t.d) === JUV);

  // a save that fails
  t = load({ signedIn: true, saveFails: true });
  await t.M.boot(); await settle();
  t.d.getElementById("exh-change").click(); await settle();
  check("a failed save says nothing changed and keeps the title", /did not reach the reference \(HTTP 500\/500\)/.test(txt(t.d.querySelector(".exh-status"))) && current(t.d) === DM);

  // a sign-in that is not a reviewer's
  t = load({ signedIn: true, notReviewer: true });
  await t.M.boot(); await settle();
  check("a non-reviewer sign-in gets no counts and is told why", /Students show to a reviewer's sign-in/.test(txt(t.d.querySelector(".exh-why")))
    && /Your sign-in is not a reviewer's/.test(txt(Array.from(t.d.querySelectorAll(".exh-tile"))[2])));

  // ASE titles and names to pick from (Sam, 2026-10-31): "anything with an ASE cert in the title should
  // auto-populate the issuer and allow me to accept it. When I enter text in the issuer or trainer box, it
  // should search for text matches for existing items and present option to click with each text entry".
  REVIEW.issuers = ["Cabrillo High School", "California Community Colleges", "Carpenters Training Committee for Northern California (CTCNC)"];
  REVIEW.sites = ["Inland Empire Electrical Training", "Kern County JATC"];
  t = load({ signedIn: true });
  await t.M.boot(); await settle();
  check("the first card is the Proposed one, its issuer the proposal's", current(t.d) === DM && t.d.getElementById("exh-issuer").value === "Local High School");
  // Sam, later the same day: "Agree on your call on the college as issuer". A course aligned to a test, its own
  // name leading and the test in parentheses with its words, keeps its own issuer; the certification's title names ASE.
  title(t.d).value = "Engine Performance 1 (ASE A8 Engine Performance)"; title(t.d).dispatchEvent(new t.w.Event("input"));
  const aseNote = Array.from(t.d.querySelectorAll(".exh-canon p")).find(function (p) { return /Issuer filled: the title is an ASE certification/.test(txt(p)); });
  check("a course aligned to an ASE test keeps the proposal's issuer", t.d.getElementById("exh-issuer").value === "Local High School" && aseNote && aseNote.hidden);
  // Sam, 2026-11-11 (#3110 ruling 1): the canonical title carries the credential's issuer. "Engine Performance (ASE A8)"
  // is the certification's own name in the 2026-11-11 format, so it names ASE; the college shows on its local exhibit.
  title(t.d).value = "Engine Performance (ASE A8)"; title(t.d).dispatchEvent(new t.w.Event("input"));
  check("the certification's name in the new format fills the issuer box with ASE",
    t.d.getElementById("exh-issuer").value === "National Institute for Automotive Service Excellence (ASE)" && !aseNote.hidden);
  title(t.d).value = "ASE A8 — Engine Performance"; title(t.d).dispatchEvent(new t.w.Event("input"));
  check("an ASE certification's title fills the issuer box with ASE and says why",
    t.d.getElementById("exh-issuer").value === "National Institute for Automotive Service Excellence (ASE)" && !aseNote.hidden);
  const iss = t.d.getElementById("exh-issuer");
  iss.value = "cabr"; iss.dispatchEvent(new t.w.Event("input"));
  const opts = t.d.getElementById("exh-issuer-opts");
  check("typing in the issuer box lists the names that hold the text, as words to click",
    opts && !opts.hidden && Array.from(opts.querySelectorAll("button")).map(txt).join("|") === "Cabrillo High School"
    && iss.getAttribute("aria-controls") === "exh-issuer-opts");
  opts.querySelector("button").click(); await settle();
  check("a click fills the box and closes the list", iss.value === "Cabrillo High School" && opts.hidden);
  title(t.d).value = "ASE A6 — Electrical/Electronic Systems"; title(t.d).dispatchEvent(new t.w.Event("input"));
  check("a picked issuer stays when the title changes", iss.value === "Cabrillo High School");
  t.d.getElementById("exh-change").click(); await settle();
  const picked = t.calls.filter(function (c) { return /kb_curation$/.test(c.url) && c.method === "POST"; });
  check("Change saves the picked issuer", picked.some(function (p) { return p.body.field === "issuing_agency_assignment" && p.body.value === "Cabrillo High School"; }));
  t.M._state.drafts[AP] = { title: "ASE A5 — Brakes" };
  let bi = t.M._bulkItems(t.M._shown()).find(function (it) { return it.raw === AP; });
  check("Accept all gives an ASE certification's title its ASE issuer", bi && bi.issuer === "National Institute for Automotive Service Excellence (ASE)");
  t.M._state.drafts[AP] = { title: "Automotive Technology (ASE A5 Brakes)" };
  bi = t.M._bulkItems(t.M._shown()).find(function (it) { return it.raw === AP; });
  check("and keeps a course's issuer", bi && bi.issuer === "College Board");
  check("one letter offers nothing; a word start sorts ahead of a match inside a word",
    t.M._nameMatches(REVIEW.issuers, "c").length === 0
    && t.M._nameMatches(["Western Training Co", "Training Center West", "Untrained"], "train").join("|") === "Training Center West|Western Training Co|Untrained");
  check("training sites to pick from come from the file and the held titles' sites",
    t.M._nameOptions("sites").indexOf("Kern County JATC") !== -1 && t.M._nameOptions("issuers").indexOf("National Institute for Automotive Service Excellence (ASE)") !== -1);
  check("ASE reads at the head of a certification's title, or as its code alone in closing parentheses", t.M._aseIssuer("Phase Change") === "" && t.M._aseIssuer("Automotive Service Excellence G1") !== ""
    && t.M._aseIssuer("Engine Performance 1 (ASE A8 Engine Performance)") === "" && t.M._aseIssuer("Engine Performance (ASE A8)") !== "" && t.M._aseIssuer("ASE G1 — Auto Maintenance and Light Repair") !== "");
  delete REVIEW.issuers; delete REVIEW.sites;

  // the file could not be read
  t = load({ noData: true });
  await t.M.boot(); await settle();
  check("an unread review file says so", /The review file could not be read \(HTTP 404\)/.test(txt(t.root)));


  // ───────────── Part C — a credential's issuer, training sites and adoption, in the List and its side panel ─────────────
  // The Credentials view retired into the List on 2026-11-03 (Sam: the original views retire once the List does what they
  // do). Its guards stand here against the List's columns and a row's side panel.
  t = load({ overlay: OVERLAY });
  await t.M.boot(); await settle();
  check("the views name List and Renamed titles, and no Review or Credentials view", txt(t.d.querySelector('.exh-views [aria-current="page"]')).indexOf("Renamed titles") === 0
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

  t.w.dispatchEvent(new t.w.CustomEvent("cpl-tab-activated", { detail: { tab: "exhibits" } })); await settle();
  check("a new visit reads its address and starts with no panel open", /Renamed titles/.test(txt(t.d.querySelector('.exh-views [aria-current="page"]'))) && !pn(t.d)
    && !t.M._state.ls);

  // signed in: the save
  t = load({ signedIn: true, overlay: OVERLAY });
  await t.M.boot(); await settle();
  await t.M.openCredential(IBEW); await settle();
  check("the Review card's way in opens the List with the credential's panel, its issuer and sites open", t.M._state.view === "list"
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

  // the Review card links the List's panel for a credential already in the reference
  t = load({ overlay: OVERLAY });
  await t.M.boot(); await settle();
  // Sam, 2026-11-22: "The See them in the List link takes me out of exhibits ... It should instead open another sidebar".
  const setIt = t.d.getElementById("exh-edit-sites");
  // S709: closed, it says it opens a dialog and names no panel (axe aria-valid-attr-value: aria-controls must name an
  // element on the page); open, it names the panel.
  check("the card's training site opens a side panel, and says so", setIt && txt(setIt) === "Edit training sites"
    && setIt.getAttribute("aria-haspopup") === "dialog" && !setIt.hasAttribute("aria-controls"));
  setIt.click(); await settle();
  const cpan = t.d.getElementById("exh-credpanel");
  check("open, the button names the panel it controls", t.d.getElementById("exh-edit-sites").getAttribute("aria-controls") === "exh-credpanel");
  check("⭐ the side panel holds the credential the title joins, its sites and their colleges, over the card it came from",
    cpan && txt(t.d.getElementById("exh-cp-h")) === JLP && t.d.getElementById("exh-cp-site-0").value === "Regional Academy North"
    && t.d.getElementById("exh-cp-col-0").value === "Norco College" && !!t.d.getElementById("exh-title") && current(t.d) === JUV);
  check("⭐ its top row, Close included, is frozen while its body scrolls, and it resizes from its left edge",
    t.d.querySelector("#exh-credpanel .exh-cp-head").contains(t.d.getElementById("exh-cp-close"))
    && /\.exh-cp-head \{ position:sticky; top:0;/.test(t.w.document.getElementById("exh-css") ? t.w.document.getElementById("exh-css").textContent : src)
    && t.d.getElementById("exh-cp-grip").getAttribute("role") === "separator");
  t.d.getElementById("exh-cp-close").click(); await settle();
  check("Close returns to the card", !t.d.getElementById("exh-credpanel") && current(t.d) === JUV);
  await t.M.openCredential(JLP); await settle();
  check("the List still opens the credential the title joins", txt(t.d.getElementById("exh-l-panel-t")) === "Exhibit: " + JLP
    && t.d.getElementById("exh-pn-site-0").value === "Regional Academy North" && t.d.getElementById("exh-pn-col-0").value === "Norco College");
  t.d.getElementById("exh-pn-issuer").value = "Draft issuer"; t.d.getElementById("exh-pn-issuer").dispatchEvent(new t.w.Event("input"));
  viewBtn(t.d, "Renamed titles").click(); await settle();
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
  viewBtn(t.d, "List").click(); await settle();
  check("an unread adoption file leaves the List standing and says so on the tiles", listKeys(t.d).length === 4
    && Array.from(t.d.querySelectorAll(".exh-tile")).some(function (x) { return /^FieldCould not be read/.test(txt(x)); }));
  titleOf(t.d, SECP).click(); await settle();
  check("its panel says the exhibits and who could adopt it could not be read, rather than none", /The exhibits under this name could not be read/.test(txt(pn(t.d)))
    && /Who could adopt it could not be read/.test(txt(pn(t.d))), txt(pn(t.d)));

  // the live rows could not be read
  t = load({ overlayFails: true });
  await t.M.boot(); await settle();
  viewBtn(t.d, "List").click(); await settle();
  check("unread live rows fall back to the daily file and say so", /Today's saves could not be read/.test(txt(t.root))
    && cell(t.d, JLP, "Training sites") === "Regional Academy", txt(t.root).slice(0, 400));
  t = load({ noCreds: true });
  await t.M.boot(); await settle();
  viewBtn(t.d, "List").click(); await settle();
  check("an unread credential file says so", /The credentials could not be read \(the credential file did not load\)/.test(txt(t.root)));

  // #exhibits/<route>: the Commons row's counts land here, read once per visit (Sheet 148, link-retire)
  t = load({ hash: "#exhibits/conflict" });
  await t.M.boot(); await settle();
  check("#exhibits/conflict opens Review on Conflict with the reference", t.M._state.view === "review"
    && stepTile(t.d, "Conflict with the reference").getAttribute("aria-pressed") === "true");
  t = load({ hash: "#exhibits/credentials" });
  await t.M.boot(); await settle();
  check("#exhibits/credentials, the retired view's address, opens the List", t.M._state.view === "list" && listKeys(t.d).length === 4);
  t = load({ hash: "#exhibits/nowhere" });
  await t.M.boot(); await settle();
  check("an unknown route opens the List", t.M._state.view === "list" && t.M._state.filter === "");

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

  // ── S705: Sam's seven asks of 2026-11-22 on the Review card ──
  {
    let r = load({ signedIn: true, overlay: OVERLAY });
    await r.M.boot(); await settle();
    const posts = function () { return r.calls.filter(function (c) { return /kb_curation/.test(c.url) && c.method !== "GET"; }); };
    // (1) the MAP id: the side panel where it is drawn, else MAP in a new tab
    let opened = null; r.w.open = function (u) { opened = u; return {}; };
    const srcW = r.d.querySelector("button[data-exh-src]");
    const mapBox = r.d.getElementById("exh-cdsum-map");
    if (mapBox) mapBox.parentNode.removeChild(mapBox);
    srcW.click();
    check("(S705 1) ⭐ a source id with no side panel drawn opens the exhibit in MAP in a new tab", opened && /Exhibit=/.test(opened) && opened.indexOf(encodeURIComponent(srcW.getAttribute("data-exh-src"))) !== -1 || (opened && opened.indexOf(srcW.getAttribute("data-exh-src")) !== -1), opened);
    // (3) the line says what each word saves, and the word follows an edit
    const first = current(r.d), proposal = title(r.d).value;
    check("(S705 3) ⭐ the line under the words names the title Change saves and the one Keep saves",
      r.d.getElementById("exh-change").textContent === "Change to Proposed Title" && new RegExp("Change to Proposed Title saves “" + proposal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "”").test(txt(r.d.getElementById("exh-saves")))
      && /Keep Current Title saves “/.test(txt(r.d.getElementById("exh-saves"))), txt(r.d.getElementById("exh-saves")));
    title(r.d).value = "My Edited Title"; title(r.d).dispatchEvent(new r.w.Event("input"));
    check("(S705 3) ⭐ once the box is edited the word reads Change to Edited Title and the line names the edit",
      r.d.getElementById("exh-change").textContent === "Change to Edited Title" && /saves your edit, “My Edited Title”/.test(txt(r.d.getElementById("exh-saves")))
      && new RegExp("The proposal was “").test(txt(r.d.getElementById("exh-saves"))));
    // (2) Previous and Next write nothing
    const nBefore = posts().length;
    r.d.getElementById("exh-next").click(); await settle();
    const second = current(r.d);
    r.d.getElementById("exh-prev").click(); await settle();
    check("(S705 2) ⭐ Next and Previous move between cards and write nothing", second !== first && current(r.d) === first && posts().length === nBefore);
    r.d.getElementById("exh-next").click(); await settle();
    check("(S705 2) Next after Previous returns to the card Previous stepped back over", current(r.d) === second && posts().length === nBefore);
    r.d.getElementById("exh-prev").click(); await settle();
    // (4) the session list, and (2) Undo clears a fresh save
    title(r.d).value = "A Consistent Title"; title(r.d).dispatchEvent(new r.w.Event("input"));
    r.d.getElementById("exh-change").click(); await settle();
    const log = r.d.getElementById("exh-log");
    check("(S705 4) ⭐ a save joins Changes this visit with its before and after", log && /Changes this visit \(1\)/.test(txt(log))
      && /A Consistent Title/.test(txt(log)) && /Changed to edited title/.test(txt(log)) && new RegExp(first.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(txt(log)), txt(log));
    const undoW = r.d.getElementById("exh-undo");
    check("(S705 2) Undo names the save it clears and is apart from Previous", undoW && /Undo the last save/.test(txt(undoW)) && /A Consistent Title/.test(undoW.getAttribute("aria-label")));
    const nSaved = posts().length;
    undoW.click(); await settle();
    const del = posts().slice(nSaved)[0];
    check("(S705 2) ⭐ Undo clears the save's rows and the card returns as it was built", del && del.method === "DELETE" && current(r.d) === first
      && title(r.d).value === proposal && /Undone/.test(txt(r.d.querySelector(".exh-status"))));
    check("(S705 4) an undone save stays listed, marked undone", /\(undone\)/.test(txt(r.d.getElementById("exh-log"))));
    // (5) move the issuer to the training sites
    r.d.getElementById("exh-issuer").value = "Mission Valley Regional Occupational Program"; r.d.getElementById("exh-issuer").dispatchEvent(new r.w.Event("input"));
    r.d.getElementById("exh-move-issuer").click(); await settle();
    check("(S705 5) ⭐ Move the issuer to training sites carries it down and empties the issuer for the one that awards the credit",
      /Mission Valley Regional Occupational Program \(moved from the issuer, saved with your choice\)/.test(txt(r.d.getElementById("exh-sites-now")))
      && r.d.getElementById("exh-issuer").value === "" && !!r.d.getElementById("exh-move-back"));
    r.d.getElementById("exh-move-back").click(); await settle();
    check("(S705 5) Put it back returns the name to the issuer", r.d.getElementById("exh-issuer").value === "Mission Valley Regional Occupational Program" && !/moved from the issuer/.test(txt(r.d.getElementById("exh-sites-now"))));
  }
  {
    // (5) the moved site saves with the choice, to the credential the saved title names (JUV joins JLP)
    let r = load({ signedIn: true, overlay: OVERLAY });
    await r.M.boot(); await settle();
    stepTile(r.d, "Conflict with the reference").click(); await settle();
    r.d.getElementById("exh-issuer").value = "Valley High School"; r.d.getElementById("exh-issuer").dispatchEvent(new r.w.Event("input"));
    r.d.getElementById("exh-move-issuer").click(); await settle();
    r.d.getElementById("exh-issuer").value = "California Community Colleges"; r.d.getElementById("exh-issuer").dispatchEvent(new r.w.Event("input"));
    title(r.d).value = JLP; title(r.d).dispatchEvent(new r.w.Event("input"));
    const n0 = r.calls.length;
    r.d.getElementById("exh-change").click(); await settle(); await settle();
    const sitesPost = r.calls.slice(n0).filter(function (c) { return c.method === "POST" && c.body && !Array.isArray(c.body) && c.body.field === "training_sites_override"; })[0];
    check("(S705 5) ⭐ the moved site saves to the credential beside its sites, with the choice", sitesPost && sitesPost.body.course_id === "_CREDENTIAL_REVIEW::" + JLP
      && /Valley High School/.test(sitesPost.body.value) && /Regional Academy North/.test(sitesPost.body.value), sitesPost ? JSON.stringify(sitesPost.body) : txt(r.d.querySelector(".exh-status")) + " | " + r.calls.slice(n0).map(function (c) { return c.method + " " + c.url.slice(0, 60); }).join(" ; "));
  }

  {
    // Articulated with (Sam, 2026-11-22): the college course and its credit recommendation on the card; none is flagged.
    const R2 = JSON.parse(JSON.stringify(REVIEW));
    const dm = R2.held.find(function (x) { return x.raw === DM; }), ap = R2.held.find(function (x) { return x.raw === AP; });
    dm.local_courses = [[C("Cabrillo College"), "DM 1", "Intro to Digital Media", 3, "CCC1", "3 hours in Digital Media", ""]];
    dm.credit_recs = [["DM 1", "3 hours in Digital Media"], ["DM 9", "1 hour in Studio Practice"]];
    ap.credit_recs = [];
    R2.held.forEach(function (x) { if (x !== dm && x !== ap) delete x.credit_recs; });
    let r = load({ review: R2 });
    await r.M.boot(); await settle();
    stepTile(r.d, "Proposed").click(); await settle();
    const aw = r.d.getElementById("exh-artwith");
    check("(S705 8) ⭐ the card names the college course and its credit recommendation", aw && /Articulated with/.test(txt(aw)) && /DM 1 Intro to Digital Media, 3 units\. Credit recommendation: 3 hours in Digital Media\./.test(txt(aw))
      && /DM 9\. Credit recommendation: 1 hour in Studio Practice\. This course is not in the articulating college's course list on file\./.test(txt(aw)), aw && txt(aw));
    stepTile(r.d, "Wording check").click(); await settle();
    const flag = r.d.getElementById("exh-nocr");
    check("(S705 8) ⭐ an exhibit with no credit recommendation is flagged in words as not valid, for MAP team follow-up", current(r.d) === AP && flag
      && /No credit recommendation is on this exhibit\./.test(txt(flag)) && /not a valid exhibit/.test(txt(flag)) && /MAP team follow-up/.test(txt(flag)), flag && txt(flag));
    r.d.getElementById("exh-next").click(); await settle();
    check("(S705 8) a card built before the file named its credit recommendations is never flagged", current(r.d) === WELD && !r.d.getElementById("exh-nocr"));
  }

  const failed = results.filter(function (r) { return !r[1]; });
  results.forEach(function (r) { console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "\n     " + r[2])); });
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
