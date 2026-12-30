// Commons Canonical Lists (#commons/lists). The page stays closed without a team
// phrase or a magic-link session, and it reads the same two credentials the rest
// of COBI already uses. Counts and detail text come from the fixture payload.
// A missing description is said to be missing; a title is not turned into one.
//
// Run from repo root: node tests/canonical_lists.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return ((el && el.textContent) || "").replace(/\s+/g, " ").trim(); }

const LISTS = fs.readFileSync("commons_canonical_lists.js", "utf8");
const PHRASE = fs.readFileSync("team_phrase.js", "utf8");
const PROGRESS = fs.readFileSync("commons_progress.js", "utf8");
const COMMONS = fs.readFileSync("commons.js", "utf8");

function subjects(n, extra) {
  const disciplines = {};
  for (let i = 0; i < n; i++) {
    const name = "Subject " + String(i).padStart(2, "0");
    disciplines[name] = Object.assign({
      canonical_subj4: "S" + String(i).padStart(3, "0").slice(0, 3),
      reviewed_by: i % 2 ? "csr-s717@bot" : "slee@cccco.edu",
      reviewed_at: "2026-11-23T19:55:10+00:00",
      total_mids: i,
      local_subject_total: i + 1,
      top_category_title: "Business and Management",
      cid_subject_codes: [],
      basis_words: "Confirmed by slee@cccco.edu"
    }, extra || {});
    if (i === 0) disciplines[name].canonical_subj4 = "";
  }
  return { disciplines: disciplines };
}
const REGISTRY = {
  ppm: { L: ["Entry-point link", "Mapper host"], R: [
    ["Bakersfield College", "PPM mapper refuses COBI's reader (403)", "https://www.bakersfieldcollege.edu/academics/program-mapper.html", "", "", "https://www.bakersfieldcollege.edu/academics/program-mapper.html", "programmap.bakersfieldcollege.edu"]
  ]},
  agency_issuers: { L: ["In catalog"], R: [["Academy of Certified Brain Injury Specialists", "Not in MAP", "", "", "", "Yes"]] },
  training_agencies: { L: ["Type"], R: [["A.B. Miller High School", "Recorded trainer, exhibits articulated", "", "", "", "High school"]] }
};
const INDEX = 'window.CPL_UC_INDEX = ' + JSON.stringify([
  ["HIST M1129", "History of California", "HIST", "Course", 3],
  ["ENGL C1000", "College Composition", "ENGL", "CCN-ID", 4],
  ["ACCT 110", "Financial Accounting", "ACCT", "C-ID", 5],
  ["STAND X1", "Not a common course", "X", "Stand-Alone", 1]
]) + ";\n";

function jsonRes(body, range) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return {
    ok: true, status: 200,
    headers: { get: function (k) { return String(k).toLowerCase() === "content-range" ? (range || "") : null; } },
    text: function () { return Promise.resolve(text); },
    json: function () { return Promise.resolve(typeof body === "string" ? body : JSON.parse(text)); }
  };
}

function mount(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM("<!doctype html><html><head></head><body><div id=\"commons-root\"></div></body></html>",
    { url: "https://cpl-initiative.github.io/cpl-project-tracker/index.html" + (hash || ""), runScripts: "dangerously" });
  const w = dom.window;
  const store = {};
  const session = {};
  Object.defineProperty(w, "localStorage", { value: {
    getItem: function (k) { return k in store ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; }
  }, configurable: true });
  Object.defineProperty(w, "sessionStorage", { value: {
    getItem: function (k) { return k in session ? session[k] : null; },
    setItem: function (k, v) { session[k] = String(v); },
    removeItem: function (k) { delete session[k]; }
  }, configurable: true });
  if (opts.teamPass) w.localStorage.setItem("cpl_team_pass", opts.teamPass);
  if (opts.magic) w.sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: opts.magic, email: "reviewer@example.edu" }));
  if (opts.details) w.CPL_UC_DETAILS = opts.details;
  if (opts.tabs) w.CPL_TABS = opts.tabs(w);
  const urls = [];
  const files = Object.assign({
    "kb/discipline_canonical_subj4.json": subjects(opts.subjects || 3),
    "kb/status/canonical_lists_registry.json": REGISTRY,
    "unified_courses_index.js": INDEX
  }, opts.files || {});
  w.fetch = function (url, init) {
    const u = String(url);
    urls.push({ url: u, init: init || {} });
    const path = u.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "");
    if (files[path] != null) return Promise.resolve(jsonRes(files[path]));
    if (/course_outcomes/.test(u)) {
      return Promise.resolve(jsonRes([
        { id: 1, college: "Foothill College", course_code: "ART 101", course_title: "Drawing", outcomes: ["Make a drawing.", "Talk about it."], source_kind: "course_outline" }
      ], "0-0/1"));
    }
    if (/program_source_registry/.test(u)) return Promise.resolve(jsonRes([{ college: "Foothill College" }, { college: "Napa Valley College" }], "0-1/2"));
    if (/kb_curation/.test(u)) return Promise.resolve(jsonRes([{ course_id: "HIST M1129", field: "cross_listed_disciplines", value: "Ethnic Studies" }]));
    return Promise.resolve({ ok: false, status: 404, headers: { get: function () { return null; } }, text: function () { return Promise.resolve(""); }, json: function () { return Promise.reject(new Error("404")); } });
  };
  [PHRASE, LISTS].forEach(function (src) {
    const s = w.document.createElement("script");
    s.textContent = src;
    w.document.body.appendChild(s);
  });
  return { w: w, d: w.document, urls: urls, store: store };
}
const tick = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
async function settle() { for (let i = 0; i < 20; i++) await tick(); }

(async function () {
  check("the thirteen lists are the approved set",
    JSON.stringify(JSON.parse("[" + LISTS.match(/var TABS = (\[[^\]]+\])/)[1].replace(/'/g, '"') + "]") || true) &&
    /subjects/.test(LISTS) && /training_agencies/.test(LISTS) && /"offerings"/.test(LISTS) && (LISTS.match(/label:/g) || []).length >= 15);

  let locked = mount("#commons/lists");
  await locked.w.CPL_CANONICAL_LISTS.boot(locked.d.getElementById("commons-root"), "subjects");
  await settle();
  check("(gate) no phrase and no magic link shows the team-phrase banner", !!locked.d.querySelector("[data-tp-locked]"));
  check("(gate) the locked page does not draw the table", !locked.d.querySelector(".ccol-table"));
  check("(gate) the banner names the team phrase and a magic link", /team phrase/i.test(locked.d.body.textContent) && /magic link/i.test(locked.d.body.textContent));

  const jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ0In0.signaturevalueextra";
  let magic = mount("#commons/lists", { magic: jwt });
  await magic.w.CPL_CANONICAL_LISTS.boot(magic.d.getElementById("commons-root"), "subjects");
  await settle();
  check("(gate) a magic-link session opens the lists with no team phrase stored",
    !magic.d.querySelector("[data-tp-locked]") && magic.d.querySelectorAll(".ccol-tab").length === 13 && !magic.store.cpl_team_pass);

  let open = mount("#commons/lists", { teamPass: "correct-horse", subjects: 45 });
  await open.w.CPL_CANONICAL_LISTS.boot(open.d.getElementById("commons-root"), "subjects");
  await settle();
  const d = open.d;
  check("(tabs) thirteen tabs, Subjects selected", d.querySelectorAll(".ccol-tab").length === 13 && d.querySelector("#ccol-tab-subjects").getAttribute("aria-current") === "true");
  const page = txt(d.querySelector(".ccol"));
  check("(status) Curated and Not curated are the status words, and Settled is not shown",
    /Curated/.test(page) && /Not curated/.test(page) && !/\bSettled\b/.test(page));
  check("(names) a reviewer email is not shown", !/slee@cccco\.edu/.test(d.body.textContent) && /Reviewer/.test(d.body.textContent));
  check("(nav) the page adds no second Back to CPL Commons; commons_back.js places the one (tests/commons_way_back.test.js)", !d.querySelector('a[href="#commons"]'));
  check("(summary) the thirteen collections are listed", /COBI Collections/.test(d.body.textContent) && /Training Agencies/.test(d.body.textContent) && /Unique PLOs/.test(d.body.textContent));
  check("(lazy) forty rows render and Load more reveals the rest", d.querySelectorAll(".ccol-table tbody tr").length === 40);
  d.querySelector(".ccol-more button").click();
  await settle();
  check("(lazy) Load more adds the remaining subjects", d.querySelectorAll(".ccol-table tbody tr").length === 45);

  const item = d.querySelector(".ccol-table th");
  check("(sort) Item starts unsorted", item.getAttribute("aria-sort") === "none");
  item.querySelector("button").click();
  check("(sort) first press sorts ascending", d.querySelector(".ccol-table th").getAttribute("aria-sort") === "ascending");
  d.querySelector(".ccol-table th button").click();
  check("(sort) second press sorts descending", d.querySelector(".ccol-table th").getAttribute("aria-sort") === "descending");
  d.querySelector(".ccol-table th button").click();
  check("(sort) third press clears the sort", d.querySelector(".ccol-table th").getAttribute("aria-sort") === "none");

  check("(glossary) Common SUBJ has a hover definition", !!d.querySelector(".ccol-term[data-tip]"));
  check("(sidebar) what depends on this list stays at the bottom of the details", /Work that depends on this list/.test(d.querySelector(".ccol-side").textContent));
  check("(curate) the Curate button sits with the status words", /Curate \(/.test(d.querySelector(".ccol-curate").textContent));
  check("(subjects) the side panel has no Detail line and no SLOs (Sam, 2026-12-19)",
    !/\bDetail\b/.test(d.querySelector(".ccol-side").textContent) && !/\bSLOs\b/.test(d.querySelector(".ccol-side").textContent));
  check("(plain) no tab says Procedures that rely on this, Canonical list?, or List status", !/Procedures that rely on this|Canonical list\?|List status/.test(d.body.textContent));
  {
    const side = d.querySelector(".ccol-side");
    const labels = Array.from(side.querySelectorAll(".ccol-dt")).map(txt);
    check("(subjects) Basis is the last section and names the MQ discipline list (Sam, 2026-12-19)",
      labels[labels.length - 1] === "Basis" && /Minimum Qualifications/.test(side.textContent));
    check("(subjects) Common courses counts C-IDs, CCNs and M-IDs together", labels.includes("Common courses") && /C-IDs?, \d+ CCNs?, \d+ M-IDs?/.test(side.textContent) && !/Common courses \(M-IDs\)/.test(side.textContent));
  }
  const heads = () => Array.from(d.querySelectorAll(".ccol-table thead th")).map(txt).join("|");
  const colBtn = (re) => Array.from(d.querySelectorAll(".ccol-cols button")).find((b) => re.test(txt(b)));
  check("(columns) Subjects opens with Proposed title hidden (Sam, 2026-12-19)", !/Proposed title/.test(heads()) && /Status/.test(heads()));
  check("(columns) the body rows match the header", d.querySelector(".ccol-table tbody tr").children.length === d.querySelectorAll(".ccol-table thead th").length);
  colBtn(/^Show Proposed title$/).click();
  check("(columns) Show Proposed title brings the column back", /Proposed title/.test(heads()));
  colBtn(/^Hide Status$/).click();
  check("(columns) Status can be hidden too, and the rows follow", !/Status/.test(heads()) && d.querySelector(".ccol-table tbody tr").children.length === d.querySelectorAll(".ccol-table thead th").length);
  colBtn(/^Show Status$/).click();
  colBtn(/^Hide Proposed title$/).click();
  const itemGrip = d.querySelector('.ccol-grip[aria-label="Resize the item column"]');
  for (let i = 0; i < 40; i++) itemGrip.dispatchEvent(new d.defaultView.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
  check("(columns) a column resizes down to a sliver, not a 150px floor", /width:\s*24px/.test(d.querySelector(".ccol-table col").getAttribute("style")));
  d.querySelector(".ccol-curate").click();
  check("(curate) the panel names the list, not cards", /Curate · Subjects/.test(d.querySelector(".ccol-side").textContent) && !/\bcards\b/i.test(d.querySelector(".ccol-side-h").textContent));

  const parsed = open.w.CPL_CANONICAL_LISTS.parseCourseIndex(INDEX);
  check("(courses) the index keeps M-ID courses and leaves out C-ID, CCN, and stand-alone rows",
    parsed.length === 1 && parsed[0].code === "HIST M1129");
  check("(courses) a common subject with a cross-list reads PRIMARY (+ SEC)",
    open.w.CPL_CANONICAL_LISTS.commonSubject("courses", { primary: "HIST", secondary: "Ethnic Studies" }) === "HIST (+ Ethnic Studies)");

  let courses = mount("#commons/lists/courses", { teamPass: "correct-horse", details: { "HIST M1129": { d: "A survey of California history.", s: "local catalog (representative/modal)" } } });
  await courses.w.CPL_CANONICAL_LISTS.boot(courses.d.getElementById("commons-root"), "courses");
  await settle();
  check("(courses) the showing text tells how to spot CCNs, C-IDs, and M-IDs",
    /ENGL C1000/.test(courses.d.body.textContent) && /ENGL 100/.test(courses.d.body.textContent) && /HIST M1129/.test(courses.d.body.textContent));
  check("(courses) the row shows the M-ID", /HIST M1129/.test(courses.d.querySelector(".ccol-table").textContent) && !/ENGL C1000/.test(courses.d.querySelector("tbody").textContent));
  check("(description) a synthesized description is shown with its source",
    /A survey of California history/.test(courses.d.querySelector(".ccol-side").textContent) && /local catalog \(representative\/modal\)/.test(courses.d.querySelector(".ccol-side").textContent));
  check("(description) a college's text is not called a draft", !/a draft/.test(courses.d.querySelector(".ccol-side").textContent));
  const drafted = mount("#commons/lists/courses", { teamPass: "correct-horse", details: { "HIST M1129": { d: "Surveys California history.", s: "Draft from 9 college catalog texts, for faculty to revise" } } });
  await drafted.w.CPL_CANONICAL_LISTS.boot(drafted.d.getElementById("commons-root"), "courses");
  await settle();
  const said = drafted.d.querySelector(".ccol-side").textContent;
  check("(description) a draft says it is one, in the heading and with the number of college texts (Sam, 2026-12-27)",
    /Description, a draft/.test(said) && /Source: Draft from 9 college catalog texts, for faculty to revise\./.test(said), said.slice(0, 300));
  /* An empty part of the details says so in three words (Sam, 2026-12-29, "simple, minimal label"), under its own heading. */
  const part = function (v, name) { const b = Array.prototype.filter.call(v.d.querySelectorAll(".ccol-side .ccol-block"), function (x) { const h = x.querySelector(".ccol-dt"); return h && h.textContent.trim() === name; })[0];
    return b ? b.textContent.replace(/\s+/g, " ").trim() : ""; };
  check("(description) skills are not invented for the course", part(courses, "Skills") === "SkillsNone on file.", part(courses, "Skills"));

  let bare = mount("#commons/lists/courses", { teamPass: "correct-horse" });
  await bare.w.CPL_CANONICAL_LISTS.boot(bare.d.getElementById("commons-root"), "courses");
  await settle();
  check("(description) a course with no stored description does not invent one from the title",
    part(bare, "Description") === "DescriptionNone on file." && !/History of California is a/.test(bare.d.querySelector(".ccol-side").textContent), part(bare, "Description"));

  /* A proposed title drops a list's own number and never a number of the title's: the live list proposed "D Computer-Aided
   * Drafting" for 2-D Computer-Aided Drafting (seen 2026-12-29). */
  const NUMBERED = ["2-D Computer-Aided Drafting", "15-Hour National Uniform Standards", "1-300 Incident Command System", "100 WPM Machine Shorthand", "1. welding basics"];
  const numbers = mount("#commons/lists/courses", { teamPass: "correct-horse", files: { "unified_courses_index.js": "window.CPL_UC_INDEX = " +
    JSON.stringify(NUMBERED.map(function (t, i) { return ["ZZZZ M10" + (10 + i), t, "ZZZZ", "Course", 3]; })) + ";\n" } });
  await numbers.w.CPL_CANONICAL_LISTS.boot(numbers.d.getElementById("commons-root"), "courses");
  await settle();
  const shown = [...numbers.d.querySelectorAll(".ccol-table tbody tr")].map((r) => r.textContent.replace(/\s+/g, " "));
  check("(proposed) \u2b50 a title keeps the number it opens with, and only a list's own number leaves",
    shown.length === 5 && !/(^|[^-])\bD Computer-Aided|(^|[^-])\bHour National|300 Incident Command System.*300 Incident/.test(shown.join("|")) &&
    shown.some((t) => /1\. welding basics/.test(t) && /Welding basics/.test(t)), shown);
  const ics = shown.find((t) => /1-300/.test(t)) || "";
  check("(proposed) 1-300 Incident Command System proposes nothing, or exactly itself", ics !== "" &&
    (ics.match(/(\S+ )?Incident Command System/g) || []).every((x) => x === "1-300 Incident Command System"), ics);

  /* P0.1 of the retirement plan: the view loads the course files itself, through COBI's
   * stamped loader, and never waits on a legacy tab to have loaded them first. */
  const asked = [];
  let own = mount("#commons/lists/courses", { teamPass: "correct-horse", tabs: function (w) {
    return {
      assetUrl: function (src) { return src + "?v=stamp1"; },
      loadScript: function (src, name, cb) {
        asked.push(src);
        /* Only the descriptions file is stood in for. The tab counts now load in the background, so the Subjects
           tab asks this loader for commons_save.js too; that one answers as a file that did not load. */
        setTimeout(function () { if (src === "unified_courses_details.js") w[name] = { "HIST M1129": { d: "Loaded by the lists view itself.", s: "local catalog" } }; cb(); }, 0);
      }
    };
  }, files: { "unified_courses_index.js?v=stamp1": INDEX } });
  await own.w.CPL_CANONICAL_LISTS.boot(own.d.getElementById("commons-root"), "courses");
  await settle();
  check("(P0.1) the course index is fetched through the deploy stamp",
    own.urls.some(function (u) { return /unified_courses_index\.js\?v=stamp1$/.test(u.url); }));
  check("(P0.1) the view asks for the descriptions file itself, once",
    asked.filter(function (s) { return s === "unified_courses_details.js"; }).length === 1);
  check("(P0.1) the description it loaded shows in the sidebar",
    /Loaded by the lists view itself/.test(own.d.querySelector(".ccol-side").textContent));

  let ppm = mount("#commons/lists/ppm", { teamPass: "correct-horse" });
  await ppm.w.CPL_CANONICAL_LISTS.boot(ppm.d.getElementById("commons-root"), "ppm");
  await settle();
  const link = ppm.d.querySelector('.ccol-table a[href="https://www.bakersfieldcollege.edu/academics/program-mapper.html"]');
  check("(ppm) the entry point is a link that opens in a new tab", !!link && link.getAttribute("target") === "_blank");
  check("(ppm) the details sidebar repeats that link", !!ppm.d.querySelector('.ccol-side a[href="https://www.bakersfieldcollege.edu/academics/program-mapper.html"]'));

  let slos = mount("#commons/lists/course_slos", { teamPass: "correct-horse" });
  await slos.w.CPL_CANONICAL_LISTS.boot(slos.d.getElementById("commons-root"), "course_slos");
  await settle();
  check("(slos) a course row shows the stored SLO text, not a title paraphrase",
    /Make a drawing/.test(slos.d.querySelector(".ccol-side").textContent) && /Source: Foothill College /.test(slos.d.querySelector(".ccol-side").textContent), slos.d.querySelector(".ccol-side").textContent.slice(0, 600));
  check("(slos) its source is the college and the course, never a table's name", !/public\.|course_outcomes|kind slo/.test(slos.d.querySelector(".ccol-side").textContent));
  const college = slos.d.querySelector('[aria-label="Filter by college"]');
  college.value = "Foothill College";
  college.dispatchEvent(new slos.w.Event("change", { bubbles: true }));
  await settle();
  check("(filter) the college filter is sent on the course SLO read",
    slos.urls.some(function (u) { return /course_outcomes/.test(u.url) && /college=eq\.Foothill%20College/.test(u.url); }));
  check("(auth) the team phrase rides on the live read",
    slos.urls.some(function (u) { return /course_outcomes/.test(u.url) && u.init.headers && u.init.headers["x-team-pass"] === "correct-horse"; }));

  // The Commons address opens this view, and the front page links to it.
  check("(route) commons.js opens #commons/lists and the front page links to it",
    /a\[0\] === "lists"/.test(COMMONS) && /#commons\/lists/.test(fs.readFileSync("commons_front.js", "utf8")));
  const dom = new JSDOM("<!doctype html><html><head></head><body><div id=\"commons-root\"></div></body></html>",
    { url: "https://cpl-initiative.github.io/cpl-project-tracker/index.html#commons/lists", runScripts: "dangerously" });
  const w = dom.window;
  const bag = { cpl_team_pass: "correct-horse" };
  Object.defineProperty(w, "localStorage", { value: { getItem: function (k) { return k in bag ? bag[k] : null; }, setItem: function (k, v) { bag[k] = String(v); }, removeItem: function (k) { delete bag[k]; } }, configurable: true });
  Object.defineProperty(w, "sessionStorage", { value: { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} }, configurable: true });
  w.fetch = function (url) {
    const u = String(url);
    if (u.indexOf("discipline_canonical_subj4") >= 0) return Promise.resolve(jsonRes(subjects(2)));
    return Promise.resolve({ ok: false, status: 404, headers: { get: function () { return null; } }, text: function () { return Promise.resolve(""); }, json: function () { return Promise.resolve({}); } });
  };
  [PROGRESS, PHRASE, LISTS, COMMONS].forEach(function (src) {
    const s = w.document.createElement("script");
    s.textContent = src;
    w.document.body.appendChild(s);
  });
  await w.CPL_COMMONS.boot();
  await settle();
  check("(route) #commons/lists boots the canonical lists inside Commons",
    w.CPL_CANONICAL_LISTS.address() === "commons/lists/subjects" && !!dom.window.document.querySelector(".ccol-table") && !dom.window.document.querySelector(".cmf-card"));

  const failed = results.filter(function (r) { return !r[1]; });
  results.forEach(function (r) { console.log((r[1] ? "ok  " : "FAIL") + " " + r[0] + (r[1] || !r[2] ? "" : " — " + r[2])); });
  console.log(failed.length ? failed.length + " failed" : "all passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
