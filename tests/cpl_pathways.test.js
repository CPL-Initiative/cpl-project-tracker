// CPL Pathways tab (cpl_pathways.js) — jsdom test.
//
// Guards:
//  (a) Rule 4 (both HTMLs identical) + the nav button / pane / lazy-boot are
//      present in BOTH HTMLs;
//  (b) course-key normalization — MAP entry drift "40.5" vs catalog "40.50"
//      must resolve to the same key in BOTH directions (the failure mode that
//      would silently drop a ✓ and understate the billboard number);
//  (c) buildLiveIndexes — college match is case-insensitive substring; CLEP
//      rows with ge_credit.na=true are EXCLUDED; spelling-variant duplicate
//      exams de-dupe; non-CLEP programs (AP/IB) never enter clepByArea;
//  (d) resolvePathway — unit buckets (cpl/clep/rest) sum to total_units; a
//      live articulation flips a course to status "cpl"; a GE slot with a
//      matching clep_area flips to "clep"; a plain course stays "rest";
//  (e) baked fallback — live=null still resolves via the course's `cpl` stamp
//      and the slot's `clep_fallback`, and activate() renders with the
//      "live data unavailable" note;
//  (f) full render through activate() with a stubbed CPL_TABS.loadScript —
//      hero, stat tiles, meter segments, ✓ rows, CLEP expander toggles, and
//      the campaign headline's {cpl_units} placeholder is substituted;
//  (g) XSS — a hostile course title renders via textContent (no live element).
//
// Run from repo root: `npm test` (or `node tests/cpl_pathways.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }

// ── Part A — static invariants on the shipped HTML ──
const cpl = fs.readFileSync("CPL_Dashboard.html", "utf8");
const idx = fs.readFileSync("index.html", "utf8");
check("Rule 4: CPL_Dashboard.html === index.html", cpl === idx);
[["CPL_Dashboard.html", cpl], ["index.html", idx]].forEach(function (p) {
  check("nav button in " + p[0], /data-tab="cpl-pathways"[^>]*>CPL Pathways</.test(p[1]));
  check("pane #cpl-pathways-root in " + p[0], /id="cpl-pathways-root"/.test(p[1]));
  check("lazy boot loadScript in " + p[0], /loadScript\('cpl_pathways\.js', 'CPL_PATHWAYS_TAB'/.test(p[1]));
  check("data file boot in " + p[0], /loadScript\('cpl_pathways_data\.js', 'CPL_PATHWAYS'/.test(p[1]));
});
// The committed pathway data file parses and carries the Cerritos program.
{
  const dsrc = fs.readFileSync("cpl_pathways_data.js", "utf8");
  const dom = new JSDOM("<body></body>", { runScripts: "outside-only" });
  dom.window.eval(dsrc);
  const d = dom.window.CPL_PATHWAYS;
  check("cpl_pathways_data.js defines window.CPL_PATHWAYS", !!d && Array.isArray(d.programs));
  // The Ironworker ladder leads (Sam, 2026-10-04: "port it to CPL Pathways"); the
  // B.S. course map it opens stays a featured program of its own.
  check("first program is the Cerritos ironworker ladder",
    !!d && d.programs.length >= 1 && /Cerritos/.test(d.programs[0].college || "") &&
    d.programs[0].kind === "ladder" && /Ironworker/i.test(d.programs[0].program || ""));
  const bs = d && d.programs.find(p => p.id === "cerritos-field-ironworker-bs");
  check("the Cerritos ironworker BS course map is still listed", !!bs && /Ironworker/i.test(bs.program || ""));
  check("program has sections with courses",
    !!bs && Array.isArray(bs.sections) && bs.sections.length >= 3 &&
    bs.sections.every(s => Array.isArray(s.courses) && s.courses.length > 0));
  // The featured map counts the A.S. major the catalog prints: the 19-unit core plus the Structural option (38),
  // with the Reinforcing option as the uncounted alternate path. MAP articulates all 24 courses, so every IWAP row
  // of the lower division carries a stamp; S747 found the page counting 31.5 with Welding I and the Structural
  // option parked as "in progress" (program_requirement_records 42158 reads up to 38).
  const counted = bs ? bs.sections.filter(s => /^as-/.test(s.id) && !s.no_count) : [];
  const sum = (secs, f) => secs.reduce((n, s) => n + s.courses.filter(f).reduce((m, c) => m + (c.units || 0), 0), 0);
  check("the counted A.S. major is 38 units of CPL (core 19 + Structural 19)",
    sum(counted, c => !!c.cpl) === 38, sum(counted, c => !!c.cpl));
  const iwap = bs ? bs.sections.filter(s => /^as-/.test(s.id)).flatMap(s => s.courses).filter(c => /^IWAP 4/.test(c.code || "")) : [];
  check("all 24 A.S. major courses are listed and stamped as articulated",
    iwap.length === 24 && iwap.every(c => c.cpl && c.cpl.credential), iwap.length);
}

// ── Part B — behavior, loaded into jsdom ──
const SRC = fs.readFileSync("cpl_pathways.js", "utf8");
const ADOPT_SRC = fs.readFileSync("adopt_panel.js", "utf8");
const DRIVE = require("./cpl_pathways_drive.js");

function freshWindow() {
  const dom = new JSDOM(`<body><div id="cpl-pathways-root" style="border:1px dashed"></div></body>`, {
    runScripts: "outside-only", url: "https://example.test/",
  });
    dom.window.CPL_API = require("../cpl_api.js");   // the page loads it first
  dom.window.eval(ADOPT_SRC);
  // The Credential Catalog read as already in, so the Adopt panel paints at once (its own tests cover the wait).
  dom.window.CPL_ADOPT_PANEL.setCatalog({ credentials: [], colleges: [] });
  dom.window.eval(SRC);
  DRIVE.withList(dom.window);
  return dom.window;
}

// Stub CER payload: one Cerritos IWAP articulation entered as "40.50" (the
// catalog spelling), one entered as "40.5" (the MAP drift spelling), a CLEP
// row with GE credit, an na:true CLEP row, a duplicate-exam CLEP row, an AP
// row (must not enter clepByArea), and a non-Cerritos line (must not match).
const CER_STUB = {
  _generated_at: "2026-07-10T15:07:33+00:00",
  unified_titles: [
    { ut: "Ironworker Apprenticeship — Cranes", cpl_types: ["Credit By Exam"],
      articulations: [{ cid: "INDT M10OD", sys: "M-ID", local: [
        { subj: "IWAP", num: "40.50", t: "IW - Cranes", colleges: ["Cerritos College"], u: 2.0 }] }] },
    { ut: "Ironworker Apprenticeship — Detailing", cpl_types: ["Credit By Exam"],
      articulations: [{ cid: "INDT M10OW", sys: "M-ID", local: [
        { subj: "IWAP", num: "41.5", t: "IW - Detailing", colleges: ["CERRITOS COLLEGE"], u: 2.0 }] }] },
    { ut: "Some Other College Credential", cpl_types: ["Credit By Exam"],
      articulations: [{ cid: "X M1", sys: "M-ID", local: [
        { subj: "IWAP", num: "40.22", t: "x", colleges: ["Mt. San Antonio College"], u: 2.0 }] }] },
    { ut: "CLEP Introductory Sociology", cpl_types: ["Standardized Assessment"],
      ge_credit: { program: "CLEP", exam: "Introductory Sociology", areas: ["Social/Behavioral Sciences"], units: 3, na: false },
      articulations: [] },
    { ut: "CLEP Introductory Sociology (variant)", cpl_types: ["Standardized Assessment"],
      ge_credit: { program: "CLEP", exam: "Introductory Sociology", areas: ["Social/Behavioral Sciences"], units: 3, na: false },
      articulations: [] },
    { ut: "CLEP College Composition", cpl_types: ["Standardized Assessment"],
      ge_credit: { program: "CLEP", exam: "College Composition", areas: [], units: 0, na: true },
      articulations: [] },
    { ut: "AP Psychology", cpl_types: ["Standardized Assessment"],
      ge_credit: { program: "AP", exam: "Psychology", areas: ["Social/Behavioral Sciences"], units: 3, na: false },
      articulations: [] },
    // Adoption-option material: a credential articulated at ANOTHER college
    // (WLAC) + one line at the home college (must be excluded from ⊕), and a
    // second same-discipline credential at Chaffey (disc-matching).
    { ut: "Registered Dental Hygienist (RDH) License", cpl_types: ["Industry Certification"],
      articulations: [{ cid: "DENT M10HK", sys: "M-ID", disc: "Dental Technology", local: [
        { subj: "DEN HY", num: "421", t: "Dental Hygiene Capstone", colleges: ["West Los Angeles College"], u: 5.0 },
        { subj: "DH", num: "99", t: "Home-college line", colleges: ["Cerritos College"], u: 1.0 }] }] },
    { ut: "Dental Office Procedures", cpl_types: ["Credit By Exam"],
      articulations: [{ cid: "DENT M1081", sys: "M-ID", disc: "Dental Technology", local: [
        { subj: "DENTAL", num: "455", t: "Dental Office Procedures", colleges: ["Chaffey College"], u: 2.0 }] }] },
  ],
};

const PROGRAM_STUB = {
  id: "test-prog",
  college: "Cerritos College",
  program: "Field Ironworker Supervisor",
  degree: "Bachelor of Science",
  start: "Fall 2027",
  total_units: 20,
  campaign: { headline: "Your card is worth {cpl_units} units.", sub: "sub line" },
  sections: [
    { id: "major", title: "Apprenticeship major", courses: [
      // catalog spells 40.5; MAP entered 40.50 — must still match (b).
      // Also adopt-stamped: a ✓ row must NOT grow an ⊕ chip (covered > adopt).
      { code: "IWAP 40.5", title: "IW - Cranes", units: 2.0,
        adopt: { disc: "Dental Technology" } },
      // catalog spells 41.50; MAP entered 41.5 — reverse direction, and the
      // MAP line's college is SHOUTING-CASE (case-insensitive match guard)
      { code: "IWAP 41.50", title: "IW - Detailing", units: 2.0 },
      // non-Cerritos line must NOT match
      { code: "IWAP 40.22", title: "Not at Cerritos", units: 2.0 },
    ]},
    { id: "ge", title: "General Education", courses: [
      { title: "Social & Behavioral Sciences", units: 3, clep_area: "Social/Behavioral Sciences" },
      { title: "No-exam area", units: 3, clep_area: "Language and Rationality" },
    ]},
    { id: "upper", title: "Upper division", courses: [
      { code: "FIWS 401", title: "<img src=x onerror=window.__xss=1>Hostile", units: 3 },
      { code: "DH 300", title: "Adopt by credential", units: 3,
        adopt: { credentials: ["Registered Dental Hygienist (RDH) License"], note: "WLAC precedent" } },
      { code: "DH 301", title: "Adopt by discipline", units: 3,
        adopt: { disc: "Dental Technology" } },
    ]},
  ],
};

// (b) course-key normalization, both directions
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  check("courseKey normalizes 40.5 === 40.50", T._courseKey("IWAP", "40.5") === T._courseKey("IWAP", "40.50"));
  check("courseKey keeps distinct numbers distinct", T._courseKey("IWAP", "40.5") !== T._courseKey("IWAP", "40.53"));
  check("courseKey passes through non-numeric", T._courseKey("HED", "100B") === "HED 100B");
}

// (c) buildLiveIndexes
{
  const w = freshWindow();
  const live = w.CPL_PATHWAYS_TAB._buildLiveIndexes(CER_STUB, "Cerritos");
  check("live index built", !!live && !!live.artIdx);
  check("Cerritos line indexed (40.50 spelling)", !!live.artIdx["IWAP 40.50"]);
  check("case-insensitive college match", !!live.artIdx["IWAP 41.50"]);
  check("non-Cerritos line NOT indexed", !live.artIdx["IWAP 40.22"]);
  const soc = live.clepByArea["Social/Behavioral Sciences"] || [];
  check("CLEP exams collected for GE area", soc.length >= 1);
  check("duplicate CLEP exam de-duped", soc.filter(e => e.exam === "Introductory Sociology").length === 1);
  check("AP exam does NOT enter clepByArea", !soc.some(e => e.exam === "Psychology"));
  const anyNa = Object.keys(live.clepByArea).some(k =>
    live.clepByArea[k].some(e => e.exam === "College Composition"));
  check("na:true CLEP excluded", !anyNa);
}

// (d) resolvePathway with live data
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const live = T._buildLiveIndexes(CER_STUB, "Cerritos");
  const m = T._resolvePathway(PROGRAM_STUB, live);
  check("cpl bucket = the two matched IWAP courses (4u)", m.cplUnits === 4);
  check("clep bucket = the one matched GE slot (3u)", m.clepUnits === 3);
  check("rest = total - cpl - clep", m.restUnits === 20 - 4 - 3);
  const majorRows = m.sections[0].rows;
  check("matched course status=cpl", majorRows[0].status === "cpl" && majorRows[1].status === "cpl");
  check("unmatched course status=rest", majorRows[2].status === "rest");
  check("cpl detail names the MAP credential", /Cranes/.test(majorRows[0].detail || ""));
  const geRows = m.sections[1].rows;
  check("GE slot with exams status=clep", geRows[0].status === "clep" && (geRows[0].clepOptions || []).length >= 1);
  check("GE slot without exams stays rest", geRows[1].status === "rest");
}

// (d2) no_count sections resolve but stay out of the unit buckets
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const live = T._buildLiveIndexes(CER_STUB, "Cerritos");
  const prog = JSON.parse(JSON.stringify(PROGRAM_STUB));
  prog.sections.push({ id: "alt", title: "Alternate track", no_count: true, courses: [
    { code: "IWAP 40.5", title: "IW - Cranes (alt listing)", units: 2.0 }, // live-matches
    { code: "FIWS 999", title: "Unmatched alt", units: 5.0 },
  ]});
  const m = T._resolvePathway(prog, live);
  check("no_count: matched alt course still shows cpl", m.sections[3].rows[0].status === "cpl");
  check("no_count: cpl bucket unchanged", m.cplUnits === 4);
  check("no_count: rest bucket unchanged", m.restUnits === 20 - 4 - 3);
}

// (d3) ⊕ adoption options — live-derived from OTHER colleges' articulations
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const live = T._buildLiveIndexes(CER_STUB, "Cerritos");
  const m = T._resolvePathway(PROGRAM_STUB, live);
  const upper = m.sections[2].rows;
  const byCred = upper[1], byDisc = upper[2], covered = m.sections[0].rows[0];
  check("adopt-by-credential collects the WLAC line", !!byCred.adoptOptions &&
    byCred.adoptOptions.length === 1 && byCred.adoptOptions[0].credential === "Registered Dental Hygienist (RDH) License");
  check("home-college line EXCLUDED from adoption options",
    !!byCred.adoptOptions && byCred.adoptOptions[0].lines.every(l => !/Cerritos/.test(l.college)));
  check("adoption line carries college + code + units", (function () {
    const l = byCred.adoptOptions[0].lines[0];
    return /West Los Angeles/.test(l.college) && l.code === "DEN HY 421" && l.units === 5;
  })());
  check("adopt-by-discipline pulls BOTH Dental Technology credentials",
    !!byDisc.adoptOptions && byDisc.adoptOptions.length === 2);
  check("adopt rows keep status rest (opportunity, not credit)",
    byCred.status === "rest" && byDisc.status === "rest");
  check("adopt does not change the unit buckets", m.cplUnits === 4 && m.clepUnits === 3);
  check("✓-covered row gets NO adoption options even when stamped", !covered.adoptOptions);
  check("model.hasAdopt flags the legend line", m.hasAdopt === true);
  // live=null → no adoption chips (purely live-derived)
  const m0 = T._resolvePathway(PROGRAM_STUB, null);
  check("no live data → no adoption options", !m0.sections[2].rows[1].adoptOptions && m0.hasAdopt === false);
}

// (e) baked fallback when live is null
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const prog = JSON.parse(JSON.stringify(PROGRAM_STUB));
  prog.sections[0].courses[0].cpl = { credential: "Ironworker Apprenticeship — Cranes", types: ["Credit By Exam"] };
  prog.sections[1].courses[0].clep_fallback = [{ exam: "Introductory Sociology", units: 3 }];
  const m = T._resolvePathway(prog, null);
  check("fallback: baked cpl stamp resolves", m.sections[0].rows[0].status === "cpl");
  check("fallback: clep_fallback resolves", m.sections[1].rows[0].status === "clep");
  check("fallback: unstamped course stays rest", m.sections[0].rows[1].status === "rest");
}

// (f)+(g) full render through activate()
{
  const w = freshWindow();
  w.CPL_PATHWAYS = { programs: [PROGRAM_STUB] };
  w.CPL_TABS = { loadScript: function (src, globalName, cb) {
    // simulate the CER data script landing
    w.CPL_CREDENTIAL_REFERENCE = CER_STUB;
    cb();
  }};
  w.CPL_PATHWAYS_TAB.activate();
  const root = w.document.getElementById("cpl-pathways-root");
  const text = root.textContent;
  check("hero renders program name", /Field Ironworker Supervisor/.test(text));
  check("stat tiles render cpl units", /✓ 4/.test(text));
  check("meter has cpl + clep + rest segments", root.querySelectorAll(".cplpw-meter .seg").length === 3);
  check("✓ rows render with done class", root.querySelectorAll(".cplpw-course.done").length === 2);
  check("campaign {cpl_units} substituted", /worth 4 units/.test(text));
  // CLEP expander toggles
  const btn = root.querySelector("button.how.clep");
  check("CLEP expander button present", !!btn);
  const panel = root.querySelector(".cplpw-clepopts");
  check("options panel hidden initially", panel && panel.style.display === "none");
  btn.dispatchEvent(new w.Event("click", { bubbles: true }));
  check("options panel opens on click", panel && panel.style.display !== "none");
  check("panel lists the exam", /Introductory Sociology/.test(panel.textContent));
  // The Adopt chip on a featured course row (Sam, 2026-11-28: "please use it"): one underlined line naming a
  // granting college, opening the tab's side panel with each exhibit, never an inline list of colleges.
  const adoptChips = root.querySelectorAll(".cplpw-course .cpladp-chip");
  check("one Adopt chip on each of the two adopt rows", adoptChips.length === 2, adoptChips.length);
  check("the chip names the granting college", /^West Los Angeles College gives CPL for this course\.$/.test(adoptChips[0].textContent), adoptChips[0].textContent);
  check("no inline list of colleges and no per-college chip on the row",
    !root.querySelector(".cplpw-adoptopts") && !root.querySelector("button.how.adopt"));
  adoptChips[0].dispatchEvent(new w.Event("click", { bubbles: true }));
  const side = w.document.getElementById("cplpw-panel");
  check("the chip opens the tab's side panel", side && !side.hidden && adoptChips[0].getAttribute("aria-expanded") === "true");
  check("the panel lists the exhibit with a checkbox and its college",
    side && /Registered Dental Hygienist/.test(side.textContent) && side.querySelector("input[type=checkbox]") &&
    /West Los Angeles College/.test(side.textContent), side && side.textContent.slice(0, 300));
  check("legend gains the ⊕ line", /CPL at another college, to adopt here/.test(root.querySelector(".cplpw-legend").textContent));
  // XSS
  check("hostile title rendered inert (no <img>)", root.querySelectorAll("img").length === 0 && !w.__xss);
  check("hostile title visible as text", /Hostile/.test(text));
  // idempotent activate
  w.CPL_PATHWAYS_TAB.activate();
  check("activate() is idempotent", root.querySelectorAll(".cplpw-hero").length === 1);
}

// (h) a hand-made map says what it is, the same to every reader: its label comes from the data file, and the switch that
//     relabeled one browser is gone (2026-12-27, docs/plans/cpl_pathways_live_build.md)
{
  const w = freshWindow();
  w.CPL_PATHWAYS = { programs: [PROGRAM_STUB] };
  w.CPL_TABS = { loadScript: function (src, g, cb) { w.CPL_CREDENTIAL_REFERENCE = CER_STUB; cb(); } };
  w.CPL_PATHWAYS_TAB.activate();
  const root = w.document.getElementById("cpl-pathways-root");
  const banner = root.querySelector(".cplpw-stagebanner");
  check("status banner renders", !!banner);
  check("default stage is DISCUSSION DRAFT (no stage in stub → safe default)",
    banner.classList.contains("draft") && /DISCUSSION DRAFT/.test(banner.textContent));
  check("banner carries the feedback note", /mock-up for feedback/.test(banner.textContent));
  check("hero carries a stage chip", !!root.querySelector(".cplpw-chip.stage-draft"));
  check("⭐ no switch offers to relabel it", !root.querySelector(".cplpw-stagesel, [role=radiogroup], [role=radio]")
    && ![...root.querySelectorAll("button")].some((b) => /^(Discussion Draft|Active|Tabled)$/i.test(b.textContent.trim())) && !/Status:/.test(root.textContent));
  check("and the visit stores nothing about it", ![...Array(w.localStorage.length).keys()].some((i) => /Stage/i.test(w.localStorage.key(i))));
}
// (h2) a label an older visit left in this browser is not read: the page says what the data file says
{
  const w = freshWindow();
  w.localStorage.setItem("cplPathwaysStage.test-prog", "tabled");
  w.CPL_PATHWAYS = { programs: [Object.assign({}, PROGRAM_STUB, { stage: "active" })] };
  w.CPL_TABS = { loadScript: function (src, g, cb) { w.CPL_CREDENTIAL_REFERENCE = CER_STUB; cb(); } };
  w.CPL_PATHWAYS_TAB.activate();
  const banner = w.document.querySelector(".cplpw-stagebanner");
  check("⭐ a label left in this browser no longer changes the page", banner.classList.contains("active") && !/TABLED/.test(banner.textContent), banner.textContent);
}
// (h3) the data file's stage is the label
{
  const w = freshWindow();
  w.CPL_PATHWAYS = { programs: [Object.assign({}, PROGRAM_STUB, { stage: "active" })] };
  w.CPL_TABS = { loadScript: function (src, g, cb) { w.CPL_CREDENTIAL_REFERENCE = CER_STUB; cb(); } };
  w.CPL_PATHWAYS_TAB.activate();
  check("data stage=active renders the Active banner",
    w.document.querySelector(".cplpw-stagebanner").classList.contains("active"));
}

// (i) Print or save — opens a print window with the map, banner, no toolbar
{
  const w = freshWindow();
  w.CPL_PATHWAYS = { programs: [PROGRAM_STUB] };
  w.CPL_TABS = { loadScript: function (src, g, cb) { w.CPL_CREDENTIAL_REFERENCE = CER_STUB; cb(); } };
  let printed = 0, opened = null;
  w.open = function () {
    const d = w.document.implementation.createHTMLDocument("print");
    opened = { document: d, focus: function () {}, setTimeout: function (fn) { fn(); }, print: function () { printed++; } };
    return opened;
  };
  w.CPL_PATHWAYS_TAB.activate();
  const root = w.document.getElementById("cpl-pathways-root");
  const pdfBtn = root.querySelector(".cplpw-pdfbtn");
  check("the map carries Print or save, the words a program's page uses", !!pdfBtn && pdfBtn.textContent === "Print or save" && pdfBtn.getAttribute("aria-label") === "Print or save this page", pdfBtn && pdfBtn.textContent);
  pdfBtn.dispatchEvent(new w.Event("click", { bubbles: true }));
  check("its window opens and prints", !!opened && printed === 1);
  const pbody = opened ? opened.document.body : null;
  check("print doc carries the program name", !!pbody && /Field Ironworker Supervisor/.test(pbody.textContent));
  check("print doc carries the status banner", !!pbody && /DISCUSSION DRAFT/.test(pbody.textContent));
  check("print doc strips the toolbar", !!pbody && !pbody.querySelector(".cplpw-toolbar"));
  check("print doc expands CLEP panels", !!pbody && (function () {
    const p = pbody.querySelector(".cplpw-clepopts");
    return p && p.style.display !== "none";
  })());
  check("print title names program + stage", /Field Ironworker Supervisor \(Discussion Draft\)/.test(opened.document.title));
  check("print doc has the token block (var() can't resolve without :root)",
    /--hunter:#2C601A/.test(opened.document.head.textContent));
}

// (e2) render note when CER unavailable
{
  const w = freshWindow();
  w.CPL_PATHWAYS = { programs: [PROGRAM_STUB] };
  w.CPL_TABS = { loadScript: function (src, g, cb) { cb(); } }; // never sets the global
  w.CPL_PATHWAYS_TAB.activate();
  const root = w.document.getElementById("cpl-pathways-root");
  check("live-unavailable note renders", /Saved copy\. The live MAP data did not load\./.test(root.textContent));
}

// (j) ⚡ Quick Adopt intake — form, validation, POST payload, success/error
{
  const w = freshWindow();
  w.CPL_PATHWAYS = { programs: [PROGRAM_STUB] };
  w.CPL_TABS = { loadScript: function (s, g, cb) { w.CPL_CREDENTIAL_REFERENCE = CER_STUB; cb(); } };
  const calls = [];
  w.fetch = function (url, opts) {
    if (/cpl_adoption_interest/.test(String(url))) calls.push({ url, opts });
    return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
  };
  w.CPL_PATHWAYS_TAB.activate();
  const root = w.document.getElementById("cpl-pathways-root");
  const chipBtn = root.querySelector(".cplpw-course .cpladp-chip");
  chipBtn.dispatchEvent(new w.Event("click", { bubbles: true }));
  const side = w.document.getElementById("cplpw-panel");
  const form = side.querySelector("form.cpladp-form");
  check("the request form renders in the side panel", !!form);
  check("privacy note present (write-only intake)", /The public cannot read your contact details\./.test(side.textContent));
  side.querySelector("input[type=checkbox]").checked = true;
  form.querySelector("input[name=adopter_college]").value = "";
  form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  check("invalid submit blocked — no fetch fired", calls.length === 0);
  check("validation error shown", /required/.test(form.querySelector(".cpladp-err").textContent));
  form.querySelector("input[name=adopter_college]").value = "Foothill College";
  form.querySelector("input[name=contact_email]").value = "dean@foothill.edu";
  form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  check("valid submit fires ONE intake POST", calls.length === 1 && /cpl_adoption_interest/.test(calls[0].url));
  if (calls.length === 1) {
    const body = JSON.parse(calls[0].opts.body);
    check("payload stamped with pathway + precedent context",
      body.program_id === "test-prog" && /Registered Dental Hygienist/.test(body.credentials) &&
      /West Los Angeles/.test(body.precedent) && body.course_code === "DH 300", body);
    check("payload carries the requester", body.adopter_college === "Foothill College" && body.contact_email === "dean@foothill.edu");
    check("POST uses the public key + minimal return", calls[0].opts.headers.apikey === w.CPL_API.key && !calls[0].opts.headers.Authorization && calls[0].opts.headers.Prefer === "return=minimal");
  }
  Promise.resolve().then(() => {}).then(() => {
    check("success message replaces the form", /Request recorded/.test(side.textContent) && !side.contains(form));
  });
}
// (j2) intake failure keeps the form + shows the error
{
  const w = freshWindow();
  w.CPL_PATHWAYS = { programs: [PROGRAM_STUB] };
  w.CPL_TABS = { loadScript: function (s, g, cb) { w.CPL_CREDENTIAL_REFERENCE = CER_STUB; cb(); } };
  w.fetch = function () { return Promise.reject(new Error("down")); };
  w.CPL_PATHWAYS_TAB.activate();
  w.document.querySelector(".cplpw-course .cpladp-chip").dispatchEvent(new w.Event("click", { bubbles: true }));
  const side = w.document.getElementById("cplpw-panel");
  const form = side.querySelector("form.cpladp-form");
  side.querySelector("input[type=checkbox]").checked = true;
  form.querySelector("input[name=adopter_college]").value = "Foothill College";
  form.querySelector("input[name=contact_email]").value = "dean@foothill.edu";
  form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  Promise.resolve().then(() => {}).then(() => {}).then(() => {
    check("intake failure shows the error + keeps the form",
      /could not be recorded/.test(form.querySelector(".cpladp-err").textContent) && side.contains(form));
  });
}

// ── Directory tier — per-baccalaureate CPL-landscape cards ──
// CER stub with TOP-coded articulations across several colleges + a CLEP row.
const DIR_CER = {
  _generated_at: "2026-07-14T00:00:00+00:00",
  unified_titles: [
    // Respiratory (TOP 1210): Foothill's own → ✓ for Foothill
    { ut: "RCP License", cpl_types: ["Industry Certification"],
      articulations: [{ top: "1210.00", disc: "Respiratory Therapy", local: [
        { subj: "RSPT", num: "90", t: "RCP Credit", colleges: ["Foothill College"], u: 24 }] }] },
    // Respiratory (TOP 1210): El Camino peer → ⊕ pool for Foothill (Foothill lacks it)
    { ut: "NBRC CRT", cpl_types: ["Standardized Assessment"],
      articulations: [{ top: "1210.00", disc: "Respiratory Therapy", local: [
        { subj: "RESP", num: "12", t: "CRT Credit", colleges: ["El Camino College"], u: 3 }] }] },
    // Automotive (TOP 0948): Rio Hondo's own → ✓ for Rio Hondo
    { ut: "ASE Brakes", cpl_types: ["Industry Certification"],
      articulations: [{ top: "0948.00", disc: "Automotive Technology", local: [
        { subj: "AUTO", num: "50", t: "Brakes", colleges: ["Rio Hondo College"], u: 3 }] }] },
    // Automotive (TOP 0948): peers only → ⊕ pool for Rio Hondo (2 colleges)
    { ut: "ASE Engine", cpl_types: ["Industry Certification"],
      articulations: [{ top: "0948.00", disc: "Automotive Technology", local: [
        { subj: "AUTO", num: "60", t: "Engine", colleges: ["Long Beach City College"], u: 3 },
        { subj: "AT", num: "60", t: "Engine Perf", colleges: ["Cerritos College"], u: 3 }] }] },
    // Automotive (TOP 0948): Rio Hondo AND a peer have it → NOT in Rio Hondo's pool
    { ut: "ASE Electrical", cpl_types: ["Industry Certification"],
      articulations: [{ top: "0948.00", disc: "Automotive Technology", local: [
        { subj: "AUTO", num: "70", t: "Electrical", colleges: ["Rio Hondo College"], u: 3 },
        { subj: "AT", num: "70", t: "Electrical", colleges: ["Cerritos College"], u: 3 }] }] },
    { ut: "CLEP Bio", cpl_types: ["Standardized Assessment"],
      ge_credit: { program: "CLEP", exam: "Biology", areas: ["Natural Sciences"], units: 6, na: false },
      articulations: [] },
  ],
};
const BACC_STUB = [
  { id: "1210-foothill-resp", college: "Foothill College", cer_college: "Foothill College",
    coci_college: "FOOTHILL", program: "Respiratory Care", degree: "Bachelor of Science",
    degree_abbr: "B.S.", top: "1210.00", top4: "1210", field: "Respiratory Care/Therapy",
    units: 68, status: "Active" },
  { id: "1210-crafton-resp", college: "Crafton Hills", cer_college: null,
    coci_college: "CRAFTON HILLS", program: "Respiratory Care", degree: "Bachelor of Science",
    degree_abbr: "B.S.", top: "1210.00", top4: "1210", field: "Respiratory Care/Therapy",
    units: 40, status: "Active" },
  { id: "0948-rio-auto", college: "Rio Hondo College", cer_college: "Rio Hondo College",
    coci_college: "RIO HONDO", program: "Automotive Technology", degree: "Bachelor of Science",
    degree_abbr: "B.S.", top: "0948.00", top4: "0948", field: "Automotive Technology",
    units: 45, status: "Active" },
];

// (k) buildDirectoryIndex
{
  const w = freshWindow();
  const dir = w.CPL_PATHWAYS_TAB._buildDirectoryIndex(DIR_CER);
  check("directory index built", !!dir && !!dir.byTop4 && !!dir.byCollegeTop4);
  check("byCollegeTop4 buckets a college's in-field CPL",
    !!dir.byCollegeTop4["FOOTHILL COLLEGE"] && !!dir.byCollegeTop4["FOOTHILL COLLEGE"]["1210"]);
  check("byTop4 groups every college's CPL in a field",
    !!dir.byTop4["1210"] && !!dir.byTop4["1210"]["RCP License"] && !!dir.byTop4["1210"]["NBRC CRT"]);
  check("byTop4 credential carries per-college lines",
    Object.keys(dir.byTop4["0948"]["ASE Engine"].colleges).length === 2);
  check("byCollegeCount counts distinct credentials (all fields)",
    Object.keys(dir.byCollegeCount["RIO HONDO COLLEGE"]).length === 2);
  check("directory clepByArea populated", (dir.clepByArea["Natural Sciences"] || []).length === 1);
}

// (l) resolveDirectory — mine / pool / cohort / counts
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const dir = T._buildDirectoryIndex(DIR_CER);
  const foot = T._resolveDirectory(BACC_STUB[0], dir, BACC_STUB);
  check("mine = the college's in-field CPL", foot.mineCreds === 1 && foot.mineCourses === 1 && foot.mine[0].creds[0] === "RCP License");
  check("potentialCourses = current courses + adoptable credentials (1+1)", foot.potentialCourses === 2);
  check("pool = peer CPL not yet at this college", foot.poolCreds === 1 && foot.pool[0].credential === "NBRC CRT");
  check("pool excludes the home college", foot.pool[0].lines.every(l => !/Foothill/.test(l.college)));
  check("cohort = same-field baccalaureates", foot.cohort.length === 2);
  check("clepExams surfaced", foot.clepExams === 1);

  const rio = T._resolveDirectory(BACC_STUB[2], dir, BACC_STUB);
  check("Rio Hondo owns two in-field credentials", rio.mineCreds === 2);
  check("Rio Hondo distinct courses = 2", rio.mineCourses === 2);
  check("a credential the college ALREADY has is not an adoption gap",
    rio.pool.length === 1 && rio.pool[0].credential === "ASE Engine" &&
    !rio.pool.some(p => p.credential === "ASE Electrical"));
  check("pool credential counts its peer colleges", rio.pool[0].colleges === 2);
  check("potentialCourses = 2 courses + 1 adoptable credential", rio.potentialCourses === 3);

  const crafton = T._resolveDirectory(BACC_STUB[1], dir, BACC_STUB);
  check("frontier college (no CER match) → no own CPL", crafton.mineCreds === 0 && crafton.totalAtCollege === 0);
  check("frontier college still sees the whole field pool", crafton.poolCreds === 2);

  // a course articulated to MULTIPLE credentials counts once (units not doubled)
  const DUP_CER = { _generated_at: "2026-07-14T00:00:00+00:00", unified_titles: [
    { ut: "FAA Airframe", cpl_types: ["Industry Certification"], articulations: [{ top: "0950.00", disc: "Aviation", local: [
      { subj: "AVIA", num: "1", t: "Maintenance Procedures", colleges: ["West Los Angeles College"], u: 4 }] }] },
    { ut: "FAA Powerplant", cpl_types: ["Industry Certification"], articulations: [{ top: "0950.00", disc: "Aviation", local: [
      { subj: "AVIA", num: "1", t: "Maintenance Procedures", colleges: ["West Los Angeles College"], u: 4 }] }] },
  ] };
  const dupDir = T._buildDirectoryIndex(DUP_CER);
  const dupProg = { id: "0950-wla", college: "West Los Angeles College", cer_college: "West Los Angeles College",
    coci_college: "WEST L.A.", program: "Aviation", degree: "Bachelor of Science", degree_abbr: "B.S.",
    top: "0950.00", top4: "0950", field: "Aeronautical", units: 31, status: "Active" };
  const dup = T._resolveDirectory(dupProg, dupDir, [dupProg]);
  check("one course, two credentials → 1 course / 2 creds (course counted once)",
    dup.mineCourses === 1 && dup.mineCreds === 2);

  // null directory (CER unavailable) resolves to empty, no throw
  const none = T._resolveDirectory(BACC_STUB[0], null, BACC_STUB);
  check("null directory → empty landscape, cohort still computes", none.mineCreds === 0 && none.poolCreds === 0 && none.cohort.length === 2);
}

// (l2) current-course catalog filter — retired/renumbered course numbers drop
// from the ✓ list (the source of Santa Ana's inflated automotive count: MAP
// carries retired `AT 106` beside current `AUTO 118`, both mapping ASE A8).
const SA_CER = { _generated_at: "2026-07-14T00:00:00+00:00", unified_titles: [
  { ut: "ASE A8 — Engine Performance", cpl_types: ["Industry Certification"], articulations: [{ top: "0948.00", disc: "Automotive", local: [
    { subj: "AUTO", num: "118", t: "Engine Performance", colleges: ["Santa Ana College"], u: 4 },
    { subj: "AT", num: "106", t: "Engine Performance", colleges: ["Santa Ana College"], u: 4 }] }] },
  { ut: "ASE A5 — Brakes", cpl_types: ["Industry Certification"], articulations: [{ top: "0948.00", disc: "Automotive", local: [
    { subj: "AUTO", num: "115", t: "Brakes", colleges: ["Santa Ana College"], u: 3 },
    { subj: "AUTO", num: "54", t: "Brakes (old number)", colleges: ["Santa Ana College"], u: 3 }] }] },
]};
const SA_PROG = { id: "0948-santa-ana", college: "Santa Ana College", cer_college: "Santa Ana College",
  coci_college: "SANTA ANA", program: "Automotive Technology", degree: "Bachelor of Science",
  degree_abbr: "B.S.", top: "0948.00", top4: "0948", field: "Automotive Technology", units: 40, status: "Active" };
{
  // no catalog loaded → fail-open: all 4 distinct courses kept
  const T = freshWindow().CPL_PATHWAYS_TAB;
  const open = T._resolveDirectory(SA_PROG, T._buildDirectoryIndex(SA_CER), [SA_PROG]);
  check("no COCI catalog → fail-open (retired numbers kept, 4 courses)", open.mineCourses === 4);
}
{
  // catalog lists only the CURRENT numbers → retired AT 106 + old AUTO 54 drop
  const w = freshWindow();
  w.CPL_COCI_COURSE_KEYS = { _built_at: "2026-07-14", colleges: ["Santa Ana College"], keys: { "0": ["AUTO 118.00", "AUTO 115.00"] } };
  const T = w.CPL_PATHWAYS_TAB;
  const filt = T._resolveDirectory(SA_PROG, T._buildDirectoryIndex(SA_CER), [SA_PROG]);
  check("COCI catalog drops retired/renumbered courses from ✓ (4 → 2)",
    filt.mineCourses === 2 && filt.mine.every(m => m.code === "AUTO 118" || m.code === "AUTO 115"));
  check("credential coverage survives the course filter (both ASE areas kept)", filt.mineCreds === 2);
}
{
  // number normalization: catalog "AUTO 118.00" matches CER "118" (and "40.5" ≡ "40.50")
  const w = freshWindow();
  w.CPL_COCI_COURSE_KEYS = { colleges: ["Santa Ana College"], keys: { "0": ["AUTO 118", "AUTO 115"] } }; // un-normalized keys → no match
  const T = w.CPL_PATHWAYS_TAB;
  const filt = T._resolveDirectory(SA_PROG, T._buildDirectoryIndex(SA_CER), [SA_PROG]);
  check("catalog keys must be normalized (un-normalized 'AUTO 118' ≠ CER '118' → all drop)", filt.mineCourses === 0);
}
{
  // college absent from catalog → fail-open (never wrongly drop a whole college)
  const w = freshWindow();
  w.CPL_COCI_COURSE_KEYS = { colleges: ["Some Other College"], keys: { "0": ["X 1.00"] } };
  const T = w.CPL_PATHWAYS_TAB;
  const fo = T._resolveDirectory(SA_PROG, T._buildDirectoryIndex(SA_CER), [SA_PROG]);
  check("college not in catalog → fail-open (keeps all 4)", fo.mineCourses === 4);
}
check("boot lazy-loads the current-course catalog", /loadScript\("cpl_coci_course_keys\.js", "CPL_COCI_COURSE_KEYS"/.test(SRC));

// (m) full render — a college first, its List, then a pathway full width (Sam, 2026-11-06: "Require college first")
{
  const w = freshWindow();
  w.CPL_PATHWAYS = { programs: [PROGRAM_STUB] };
  w.CPL_BACCALAUREATES = { _as_of: "2026-06-17", programs: BACC_STUB };
  w.CPL_TABS = { loadScript: function (s, g, cb) { w.CPL_CREDENTIAL_REFERENCE = DIR_CER; cb(); } };
  w.CPL_PATHWAYS_TAB.activate();
  const root = w.document.getElementById("cpl-pathways-root");
  const col = DRIVE.colSelect(root);
  check("the College select renders (featured + directory > 1 item)", !!col);
  check("the Pathway select is retired", !root.querySelector("select.cplpw-select"));
  // Every college until one is picked (Sam, 2026-11-06): the state's List shows, and no pathway opens.
  check("⭐ no college chosen: the page shows every college and opens no pathway",
    !!col && col.value === "" && /Every college, every program/.test(root.textContent) && !!root.querySelector("#cplpw-list") && !root.querySelector(".cplpw-stagebanner"));
  check("the select lists each pathway's college", ["Cerritos College", "Foothill College", "Crafton Hills"].every(c => Array.from(col.options).some(o => o.value === c)));
  DRIVE.chooseCollege(w, root, "Foothill College");
  // Five cards: the Confirmed card is dropped, since a person's confirm is never a count on the front (Sam, 2026-11-30,
  // call 3; S758). Since 2026-12-30 the List says how sure the reading is (Confidence), and filters by it, never by a person.
  check("a college shows its head, five figure cards (no Confirmed card) and its List",
    /Foothill College/.test(root.querySelector(".cplpw-h").textContent) && root.querySelectorAll(".cplpw-card").length === 5 &&
    DRIVE.listTitles(root).join("|") === "Respiratory Care");
  check("directory row carries current and adoptable CPL courses (1 here, 1 more by adoption)", (function () {
    var tr = DRIVE.titleButtons(root)[0].closest("tr"), at = {};
    Array.from(tr.closest("table").querySelectorAll("thead th")).forEach(function (th, i) { at[th.textContent] = (tr.children[i] || {}).textContent; });
    return at["Award"] === "Bachelor of Science" && at["CPL here"] === "1" && at["Could adopt"] === "1" && at["Confidence"] === "";   // no record read, so no score
  })());
  DRIVE.openPathway(w, root, null, "Respiratory Care");
  const text = root.textContent;
  check("directory card renders full width on a press", !!root.querySelector(".cplpw-dirtag") && /Respiratory Care — Bachelor of Science/.test(text) && !root.querySelector("#cplpw-list"));
  check("directory card points to no control the page lacks (the Featured group left the tab)", !/Featured pathway/i.test(text));
  check("directory card shows the ✓ in-field CPL", /RCP License/.test(text) && root.querySelectorAll(".cplpw-course.done").length >= 1);
  check("directory card shows the ⊕ adoption pool", /NBRC CRT/.test(text) && !!root.querySelector("button.cplpw-dadopt"));
  check("directory card shows the field cohort", !!root.querySelector(".cplpw-cohort") && /Crafton Hills/.test(text));
  // One request for the section (Sam, 2026-11-28): the heading's Request Adopt (N) opens every credential unchecked;
  // a row's Request Adopt opens the same list with that one checked. No inline list, no per-row form.
  const dad = Array.from(root.querySelectorAll("button.cplpw-dadopt"));
  // S747: live, a directory card's Request Adopt controls and panel rows painted unstyled, because this page builds its
  // own cpladp-chip buttons and panel and so never reached adopt_panel.js's stylesheet.
  check("a directory card carries the adopt panel's stylesheet", !!w.document.getElementById("cpladp-css") &&
    /\.cpladp-chip \{[^}]*border:0/.test(w.document.getElementById("cpladp-css").textContent));
  check("the section heading carries Request Adopt (N)", dad.length >= 2 && /^Request Adopt \(\d+\)$/.test(dad[0].textContent) && !!dad[0].closest(".cplpw-sec-head"), dad.map(b => b.textContent));
  check("each row says where it is articulated, in words", /Articulated at \d+ college/.test(root.textContent));
  check("no inline college list and no per-row Quick Adopt form", !root.querySelector(".cplpw-adoptopts") && !root.querySelector("button.how.adopt"));
  dad[0].dispatchEvent(new w.Event("click", { bubbles: true }));
  let dside = w.document.getElementById("cplpw-panel");
  let boxes = dside ? Array.from(dside.querySelectorAll("input[type=checkbox]")) : [];
  check("the heading opens every credential, none checked", boxes.length === dad.length - 1 && boxes.every(b => !b.checked) && /NBRC CRT/.test(dside.textContent), boxes.length);
  check("the panel names El Camino as granting it", /El Camino College/.test(dside.textContent));
  // Beside the view, never over it (Sam, 2026-11-23): from 900px the page gives up the panel's width while it is open.
  // S747 found the live Request Adopt panel fixed over the right 520px, covering the rows' own Request Adopt buttons.
  const besideCss = Array.from(w.document.querySelectorAll("style")).map(st => st.textContent).join("\n");
  check("the open panel marks the page so it gives up the panel's width",
    w.document.body.classList.contains("cplpw-panel-on") &&
    /@media \(min-width: 900px\) \{ body\.cplpw-panel-on \{ margin-right:min\(520px, 100vw\); \} \}/.test(besideCss));
  dside.querySelector(".cplpw-panel-close").dispatchEvent(new w.Event("click", { bubbles: true }));
  check("Close gives the width back", !w.document.body.classList.contains("cplpw-panel-on") && dside.hidden);
  const rowBtn = dad.find((b, i) => i > 0 && /NBRC CRT/.test(b.getAttribute("aria-label") || ""));
  rowBtn.dispatchEvent(new w.Event("click", { bubbles: true }));
  dside = w.document.getElementById("cplpw-panel");
  boxes = Array.from(dside.querySelectorAll(".cpladp-row"));
  check("a row's Request Adopt opens the list with that credential checked",
    boxes.filter(r => r.querySelector("input").checked).map(r => r.querySelector("label").textContent).join("|") === "NBRC CRT" || boxes.some(r => r.querySelector("input").checked && /NBRC CRT/.test(r.textContent)));
  check("⭐ Back returns to the college's List", DRIVE.back(w, root) && DRIVE.listTitles(root).join("|") === "Respiratory Care");
  // the frontier college (Crafton) → the whole-field pool
  DRIVE.openPathway(w, root, "Crafton Hills", "Respiratory Care");
  check("frontier college shows the whole-field pool (no own CPL)",
    root.querySelectorAll(".cplpw-course.done").length === 0 && /NBRC CRT/.test(root.textContent));
  DRIVE.openPathway(w, root, "Cerritos College", "Field Ironworker Supervisor");
  check("the featured deep map opens from its college's List", /Field Ironworker Supervisor/.test(root.textContent) && !!root.querySelector(".cplpw-stagebanner"));
}

// (m2) committed directory data file parses + joins to the CER schema
{
  const dsrc = fs.readFileSync("cpl_baccalaureates_data.js", "utf8");
  const dom = new JSDOM("<body></body>", { runScripts: "outside-only" });
  dom.window.eval(dsrc);
  const b = dom.window.CPL_BACCALAUREATES;
  check("cpl_baccalaureates_data.js defines window.CPL_BACCALAUREATES", !!b && Array.isArray(b.programs));
  check("directory carries many baccalaureates", !!b && b.programs.length >= 30);
  check("every program has the join keys (top4 + degree + status)",
    !!b && b.programs.every(p => p.top4 && p.degree && p.status && p.program));
  check("directory boot present in BOTH HTMLs", /loadScript\('cpl_baccalaureates_data\.js', 'CPL_BACCALAUREATES'/.test(cpl) && /loadScript\('cpl_baccalaureates_data\.js', 'CPL_BACCALAUREATES'/.test(idx));
}

// (m3) large adoption pool caps to DIR_POOL_CAP with a Show-all toggle
{
  const w = freshWindow();
  const big = { _generated_at: "2026-07-14T00:00:00+00:00", unified_titles: [] };
  for (let i = 0; i < 25; i++) big.unified_titles.push({ ut: "Cred " + i, cpl_types: ["Industry Certification"],
    articulations: [{ top: "0948.00", disc: "Automotive Technology", local: [
      { subj: "AUTO", num: String(i), t: "c" + i, colleges: ["Peer College " + i], u: 3 }] }] });
  const bacc = [{ id: "0948-home-auto", college: "Home College", cer_college: "Home College", coci_college: "HOME",
    program: "Automotive Technology", degree: "Bachelor of Science", degree_abbr: "B.S.",
    top: "0948.00", top4: "0948", field: "Automotive Technology", units: 60, status: "Active" }];
  w.CPL_PATHWAYS = { programs: [PROGRAM_STUB] };
  w.CPL_BACCALAUREATES = { _as_of: "2026-06-17", programs: bacc };
  w.CPL_TABS = { loadScript: function (s, g, cb) { w.CPL_CREDENTIAL_REFERENCE = big; cb(); } };
  w.CPL_PATHWAYS_TAB.activate();
  const root = w.document.getElementById("cpl-pathways-root");
  DRIVE.openPathway(w, root, "Home College", "Automotive Technology");
  const showAll = Array.from(root.querySelectorAll("button")).find(b => /Show all 25/.test(b.textContent));
  check("large pool gets a Show-all toggle", !!showAll);
  const moreWrap = showAll ? showAll.nextSibling : null;
  check("overflow hidden initially", !!moreWrap && moreWrap.style.display === "none");
  if (showAll) showAll.dispatchEvent(new w.Event("click", { bubbles: true }));
  check("Show-all reveals the overflow", !!moreWrap && moreWrap.style.display !== "none" && /Show fewer/.test(showAll.textContent));
  check("all 25 adoption rows present in the DOM", root.querySelectorAll(".cplpw-course button.cplpw-dadopt").length === 25);
}

// ── Report (deferred one macrotask so the async intake checks land first) ──
setTimeout(() => {
  let fail = 0;
  results.forEach(([name, ok]) => { if (!ok) fail++; console.log((ok ? "  ✓ " : "  ✗ ") + name); });
  console.log(`cpl_pathways: ${results.length - fail}/${results.length} passed`);
  if (fail) process.exit(1);
}, 0);
