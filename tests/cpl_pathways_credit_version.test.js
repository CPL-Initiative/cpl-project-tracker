// CPL Pathways: the credit version of a noncredit course (PR B of the noncredit mirror chip).
//
// Sam approved Dec 3, 2026, 1:26 PM PT (docs/notes/noncredit-mirror-chip-2026-12-03.md, section B). The display build
// copies a same-title credit course's Credit-by-Exam and noncredit-sourced exhibits onto the noncredit course, flagged
// through_credit_version with the credit course's code. Clarity's words (Dec 2):
//   (a) the chip stays the one CPL tile: no label on it and no second chip style;
//   (b) on hover a copied line ends "through <CREDIT COURSE>, the credit version of this course"; an exhibit that
//       belongs to the course keeps today's line;
//   (c) the Get credit bar adds, under each copied exhibit, one sentence that follows the official exhibit type;
//   (d) under a pair score of 100 it also says "Matched by course title; the college hasn't confirmed this match yet."
//   (e) "mirror" and "twin" never appear on the page.
// The Cabrillo programs are in the display column, not the page's pilot file, so this renders a pilot program
// (Cerritos's Field Ironworkers A.S.) with copied exhibits set on one of its courses.

const fs = require("fs");
const { JSDOM } = require("jsdom");
const DRIVE = require("./cpl_pathways_drive.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const DATA = fs.readFileSync("cpl_pathways_data.js", "utf8");
const ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8");
const SRC = fs.readFileSync("cpl_pathways.js", "utf8");
const tick = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0)); };

const COPY_CBE = {
  exhibit: "MAPCBEN-ITAB-1-001", title: "Introduction to Accounting: Bookkeeping Concepts",
  credential: "Introduction to Accounting", type: "Credit By Exam", recs: ["4 hours"],
  flags: ["through_credit_version"], credit_course: "ACCT 151A", pair_score: 100, match_basis: "title_exact",
};
const COPY_IC = {
  exhibit: "MAPICN-9EM-1-001", title: "EMT", credential: "Emergency Medical Technician",
  type: "Industry Certification", recs: [], flags: ["through_credit_version"], credit_course: "EMT 90",
  pair_score: 100, match_basis: "title_exact",
};
const COPY_OTHER_GENERIC = {
  exhibit: "MAPCXN-IAWE-1-001", title: "Internship and Work Experience", credential: "Internship and Work Experience",
  type: "Other", recs: [], flags: ["through_credit_version", "match_score_70_89", "generic_title"],
  credit_course: "WORK 99", pair_score: 75, match_basis: "title_stopwords",
};
// A title_fuzzy pair (COBIx's non-blocking note on #4163): the second "nearly" key.
const COPY_FUZZY = {
  exhibit: "MAPCBEN-FZY-1-001", title: "Medical Terminology", credential: "Medical Terminology",
  type: "Credit By Exam", recs: [], flags: ["through_credit_version"], credit_course: "HLTH 50",
  pair_score: 80, match_basis: "title_fuzzy",
};
const COPY_PORTFOLIO = {
  exhibit: "MAPPRN-CCD-1-001", title: "Creative Careers", credential: "Creative Careers", type: "Portfolio Review",
  recs: [], flags: ["through_credit_version", "low_confidence"], credit_course: "ART 60", pair_score: 55,
};
const COPY_ASSESS = {
  exhibit: "MAPCXS-CBEE6-1-001", title: "ESL", credential: "Beginning Reading and Writing",
  type: "Standardized Assessment", recs: [], flags: ["through_credit_version"], credit_course: "ESL 131A",
  pair_score: 100,
};

async function render(college, exhibits) {
  const dom = new JSDOM(`<body><div id="cpl-pathways-root"></div></body>`, { runScripts: "outside-only" });
  const w = dom.window;
  w.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
  w.eval(DATA);
  w.eval(ROEP);
  w.eval(SRC);
  DRIVE.withPage(w);
  w.Element.prototype.scrollIntoView = function () {};
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  const rec = JSON.parse(JSON.stringify(w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158")));
  rec.college = college;
  // Every course of this program holds CPL here; the first one's exhibits are replaced by the fixture's.
  const code = Object.keys(rec.display.courses)[0];
  rec.display.courses[code].here = { recs: 0, credentials_n: exhibits.length, credentials: exhibits.map((e) => e.credential),
    exhibits_n: exhibits.length, untitled_n: 0, exhibits, through_credit_version_n: exhibits.filter((e) => e.flags).length };
  T._roepView.lay = "req"; T._roepView.who = "college";
  T._renderRoepProgram(root, rec);
  await tick();
  const tile = DRIVE.cardOf(w, root, code);
  return { w, root, rec, code, tile };
}
async function openBar(r) {
  const b = r.tile && r.tile.querySelector(".cplpw-rcpl");
  b.dispatchEvent(new r.w.Event("click", { bubbles: true }));
  await tick();
  return r.root.querySelector(".cplpw-gbar");
}
const text = (n) => (n ? n.textContent.replace(/\s+/g, " ").trim() : "");
const lines = (node) => [...node.querySelectorAll("li")].map(text);
const sentences = (bar) => [...bar.querySelectorAll(".list .cv")].map(text);

(async () => {
  // Credit By Exam, score 100: the Cabrillo ACCT 151A / ACCT 451A pattern.
  const a = await render("Cabrillo College", [COPY_CBE]);
  check("(a) the course with a copied exhibit carries the CPL tile and control", a.tile && a.tile.classList.contains("here")
    && a.tile.querySelector("button.cplpw-rcpl"), a.code);
  const btn = a.tile.querySelector("button.cplpw-rcpl");
  check("(a) the chip carries no new label: it reads CPL alone", text(btn) === "CPL", text(btn));
  check("(a) no second chip style", btn.className === "cplpw-rcpl cplchip", btn.className);
  const tip = a.tile.querySelector(".cplpw-rtip");
  check("(b) the hover line ends with the credit version",
    lines(tip).some((l) => l.endsWith(", through ACCT 151A, the credit version of this course")), lines(tip));
  const bar = await openBar(a);
  check("(c) Credit By Exam: Clarity's sentence under the exhibit",
    sentences(bar).includes("This course has the same title as ACCT 151A at Cabrillo College. Passing the exam earns credit for ACCT 151A."),
    sentences(bar));
  check("(d) a pair at 100 carries no unconfirmed line",
    !text(bar).includes("Matched by course title"), sentences(bar));
  check("(c) the bar still opens on the copied exhibit's code",
    /MAP exhibit MAPCBEN-ITAB-1-001/.test(text(bar.querySelector(".via"))), text(bar.querySelector(".via")));
  check("(e) the page never says mirror or twin", !/\bmirror|\btwin/i.test(text(a.root)), "");

  // Industry Certification at 100 (Mt. SAC EMT 90 / VOC EMT90) beside the course's own exhibit, which keeps its line.
  const own = { exhibit: "MAPICA-RA4P-1-001", title: "Rigging", credential: "Rigging", type: "Industry Certification", recs: [] };
  const b = await render("Mt. San Antonio College", [own, COPY_IC]);
  const btip = lines(b.tile.querySelector(".cplpw-rtip"));
  check("(b) the course's own exhibit keeps today's hover line", btip.includes("Rigging · Industry certification"), btip);
  check("(b) only the copied line names the credit version",
    btip.filter((l) => /credit version/.test(l)).length === 1, btip);
  const bbar = await openBar(b);
  check("(c) Industry Certification: Clarity's sentence",
    sentences(bbar).join("|") === "This course has the same title as EMT 90 at Mt. San Antonio College. This industry certification can earn credit for EMT 90.",
    sentences(bbar));

  // Other at 75, generic title (Cuesta WELD 270B's type; Cabrillo WORK 99 / WORK 499's score): the unconfirmed line.
  const c = await render("Cabrillo College", [COPY_OTHER_GENERIC]);
  const cbar = await openBar(c);
  check("(c) Other, a title_stopwords pair: Clarity's sentence says nearly the same title", sentences(cbar)[0] ===
    "This course has nearly the same title as WORK 99 at Cabrillo College. This exhibit can earn credit for WORK 99.", sentences(cbar));
  check("(d) under 100 the bar adds the unconfirmed line",
    sentences(cbar)[1] === "Matched by course title; the college hasn't confirmed this match yet.", sentences(cbar));

  // A title_fuzzy pair also says "nearly".
  const f = await render("Cabrillo College", [COPY_FUZZY]);
  const fbar = await openBar(f);
  check("(c2) a title_fuzzy pair says nearly the same title", sentences(fbar)[0] ===
    "This course has nearly the same title as HLTH 50 at Cabrillo College. Passing the exam earns credit for HLTH 50.", sentences(fbar));

  // Portfolio Review and Standardized Assessment.
  const d = await render("Cabrillo College", [COPY_PORTFOLIO, COPY_ASSESS]);
  const dbar = await openBar(d);
  const ds = sentences(dbar);
  check("(c) Portfolio Review: Clarity's sentence",
    ds.includes("This course has the same title as ART 60 at Cabrillo College. A portfolio review can earn credit for ART 60."), ds);
  check("(c) Standardized Assessment: Clarity's sentence",
    ds.includes("This course has the same title as ESL 131A at Cabrillo College. This assessment can earn credit for ESL 131A."), ds);
  check("(d) the unconfirmed line follows only the pair under 100",
    ds.filter((s) => s.startsWith("Matched by course title")).length === 1, ds);

  // An exhibit that belongs to the course: no credit-version words anywhere.
  const e = await render("Cerritos College", [own]);
  const ebar = await openBar(e);
  check("(b) a course's own exhibit adds no sentence to the bar", sentences(ebar).length === 0, sentences(ebar));

  let failed = 0;
  for (const [name, ok, why] of results) {
    console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : "  -> " + JSON.stringify(why)));
    if (!ok) failed++;
  }
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
