// A college's occupations on CPL Pathways (cpl_pathways_occupations.js): the List at #cpl-pathways/college/<name>/occupations,
// what stands behind a row, and the regions' files it reads. Sam, 2026-09-17, for the Bay Area's Strong Workforce consortium:
// no rows "where the college has no aligned course or program", the exhibits' names "above any of the aligned credit
// recommendations", a note on "any that are Statewide", and the field in words "rather than the numbered P chips". It stood
// on the My College tab until January 1, 2027.
//
// WHAT THIS GUARDS, each a way the List could mislead a room:
//   (a) a match made by computer read as a ruling: the List and the panel say faculty confirm it, and on what it was matched;
//   (b) an occupation the match missed left out in silence, listed as if it had a program, or read as a gap: the match finds
//       about half of what a college teaches, so the one word is "Not matched", and the lead says what that means in plain
//       sight (January 2, 2027: a college with an active Dental Hygiene degree read "Dental Hygienists: Not yours today");
//   (c) a credential without its credit recommendations, or one with none shown blank; Statewide and Already on it in words;
//   (d) "reading", "did not load" and "no list covers this college" taken for one another, or for an empty List;
//   (e) another region's file read for a college, or any file read before its List opens or for a student;
//   (f) the shipped files: a region or a college missing, a name the roster does not hold, a count the page prints wrong;
//   (g) text people typed in MAP and in catalogs run as markup;
//   (h) the List left behind when another college is chosen, its filter lost, or an address that does not open it again;
//   (i) a match that looks like today's: each lead gives the day it was made, once, as the region's file states it.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_occupations.test.js`).
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
const { txt } = V;
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const read = (f) => fs.readFileSync(f, "utf8"), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const NORCO = "Norco College", SANTA = "Santa Ana College", FOOT = "Foothill College";
const at = (college, more) => "#cpl-pathways/college/" + encodeURIComponent(college) + (more || "");

/* Two regions. Santa Ana has a row of every kind; Norco, one; Foothill stands in no list. */
const meta = (region, colleges, scored) => ({ region, colleges, source_generated_at: "2026-09-08T23:47:15", generated_at: "2026-10-02T02:09:37", cip_sector_labels: { 47: "Mechanic and Repair Technologies", 15: "Engineering Technologies" },
  accuracy: { rulings: 139, precision: "about nine in ten", recall: "roughly half", scored_at: scored || "San Joaquin Delta College" } });
const row = (occupation, priority, more) => Object.assign({ occupation, priority, soc: "", education: "", programs: [], courses: [], exhibits: [], program_evidence: "" }, more);
const BLOCK = { rows: [
  row("Automotive Mechanics", "P1", { soc: "49-3023", education: "Postsecondary nondegree award", exhibit_status: "exists", programs: ["Automotive Technology", "Shop Management"], cip_sectors: ["47", "15"], program_evidence: "automotive; engine",
    courses: ["AUTO 10 — Engine Repair (3 units)", "AUTO 11 — Brakes (1 unit)"], exhibits: ["OSHA 30", "Shop Badge", "Engine Card"],
    exhibit_detail: [{ cer: "OSHA 30", statewide: true, adopted: false, recs: [{ course: "CNST 1", credit: "1 hour in Construction Safety" }] },
      { cer: "Shop Badge", statewide: false, adopted: true, recs: [] }, { cer: "Engine Card", statewide: false, adopted: false, recs: [] }] }),
  row("Drafters", "P3", { exhibit_status: "on_it", courses: ["ARCH 10 — Drafting"], exhibits: ["Drafting Certificate"], exhibits_adopted: ["Drafting Certificate"] }),
  row("Drone Operators", "P2", { exhibit_status: "nowhere", programs: ["Environmental Science"], program_evidence: "environment" }),
  row("Rail Workers", "P4", { exhibit_status: "nowhere", courses: ["RAIL 1 — Track Work"] }),
  row("Firefighters", "P0", { exhibit_status: "on_it", programs: ["Automotive Service"], exhibits: ["Engine Card"], exhibits_adopted: ["Engine Card"], cip_sectors: ["99"] })],
  not_teaching: ["Radiologic Technologists", "Dental Hygienists"], adopted_no_program: ["Emergency Medical Technicians"], unmatched: ["Actuaries"] };
const JOBS = { at: { [SANTA]: ["oc", 5], [NORCO]: ["ied", 1] }, files: {
  oc: { meta: meta("the Orange County Region", [SANTA]), colleges: { [SANTA]: BLOCK } },
  ied: { meta: meta("the Inland Empire/Desert Region", [NORCO], NORCO), colleges: { [NORCO]: { rows: [row("Welders", "P1", { programs: ["Construction Technology"], exhibits: ["OSHA 30"] })] } } } } };

const open = async (hash, more) => {
  const p = await V.open(Object.assign({ hash, staff: {}, jobs: JOBS }, more));
  await V.tick(20); await p.settle();
  p.panel = () => { const d = p.w.document.querySelector("#cplpw-panel"); return d && !d.hidden ? d : null; };
  p.shut = async () => { [...p.panel().querySelectorAll("button")].find((b) => txt(b) === "Close").click(); await p.settle(); };
  p.list = () => p.root.querySelector("#cplpw-list");
  p.says = () => txt(p.list().querySelector(".cplpw-nopath"));
  p.filters = () => [...p.list().querySelectorAll("button, [aria-current]")].map(txt).filter((t) => / \(\d+\)$/.test(t) && !/^(Download|Show)/.test(t));
  p.cells = (t) => { const r = [...p.list().querySelectorAll("tbody tr")].find((x) => txt(x.querySelector(".cplpwo-open")) === t); return r ? [...r.children].map(txt) : null; };
  p.row = async (t) => { [...p.list().querySelectorAll("tbody .cplpwo-open")].find((b) => txt(b) === t).click(); await p.settle(); return p.panel(); };
  for (let i = 0; i < 6; i++) { await V.tick(10); await p.settle(); }
  return p;
};
const beside = (li) => [...li.children].map(txt);   // a credential of the panel: its name, its words, its recommendations
// What each lead adds to its count, whatever the filter.
const DAY = " as of September 8, 2026.", FINDS = " The match finds roughly half of what a college teaches", MEANS = FINDS + ". \u201cNot matched\u201d means no program was matched, and the college may still have one.";
/* The words that told a college it had no such program, or MAP no such exhibit, wherever a reader could meet one: the page
   and its panel, a spoken name, a hover, the tab's title and the file the List downloads. A match by title knows neither. */
const GAP = /not yours today|no program here|out of scope|no program at|does not teach|has no exhibit|no exhibit yet/i;
const words = (p) => [p.w.document.body.textContent, p.w.document.title].concat([...p.w.document.querySelectorAll("[aria-label], [title], [placeholder]")].map((n) => ["aria-label", "title", "placeholder"].map((a) => n.getAttribute(a) || "").join(" "))).join("\n");
const gaps = (p) => (words(p).match(new RegExp(".{0,40}(" + GAP.source + ").{0,40}", "gi")) || []);

(async () => {
  // ── (a) what a match is ──
  let p = await open(at(SANTA, "/occupations")), d;
  const O = p.w.CPL_PATHWAYS_OCCUPATIONS;
  check("⭐ (a) the List counts its rows, says what to adopt now, and that faculty confirm each match", p.title() === "Occupations" && p.lead() === "5 occupations line up with programs or courses at Santa Ana College" + DAY + " 1 has CPL to adopt now. Faculty confirm each match." + MEANS, [p.title(), p.lead()]);
  check("(a) what a college can act on first stands first", same(p.rows(), ["Automotive Mechanics", "Drafters", "Drone Operators", "Rail Workers", "Firefighters"]), p.rows());
  check("⭐ (a) each next step is its words, never a tier's number", same(p.filters(), ["All (5)", "Adopt now (1)", "Check the fit (1)", "Build first-in-state (1)", "Build later (1)", "Already yours (1)", "Not matched (4)"]) && !/\bP\d\b/.test(txt(p.list())), p.filters());
  check("⭐ (a) a row names the college's own programs and courses, its field in words, and the credentials", same(p.cells("Automotive Mechanics").slice(-5), ["Adopt now", "Mechanic and Repair Technologies; Engineering Technologies", "Automotive Technology; Shop Management", "AUTO 10, AUTO 11", "OSHA 30; Shop Badge; Engine Card"]), p.cells("Automotive Mechanics"));
  check("(a) a program with no field yet says so", p.cells("Drone Operators").includes("No CIP assigned yet") && !p.cells("Rail Workers").includes("No CIP assigned yet"), p.cells("Drone Operators"));
  d = await p.row("Automotive Mechanics");
  const why = [...d.querySelectorAll("p")].find((x) => /^Matched on/.test(txt(x)));
  check("⭐ (a) the panel says on what it was matched, and who confirms it", txt(why) === "Matched on \u201cautomotive\u201d, \u201cengine\u201d in the college\u2019s catalog. Faculty confirm it before the college acts.", txt(why));
  check("⭐ (a) the measured score stands behind it, and says it was measured elsewhere", why.title === "About nine in ten of these matches hold up, and the list finds roughly half of what a reviewer finds. Checked against 139 occupations reviewed by hand at San Joaquin Delta College, outside the Orange County Region.", why.title);
  check("(a) the college's own words: what it teaches, each course with its units", same([...d.querySelectorAll("h3")].map(txt), ["Credentials", "Programs", "Courses"]) && /AUTO 10: Engine Repair, 3 units ?AUTO 11: Brakes, 1 unit/.test(txt(d)) && /Typical entry education: postsecondary nondegree award\. SOC 49-3023\./.test(txt(d)), txt(d));
  // ── (c) its credentials ──
  const creds = [...d.querySelector("h3 + ul").children].map(beside);
  check("⭐ (c) a credential stands over its credit recommendations, Statewide and Already on it in words, and none is said", same(creds, [["OSHA 30", "Statewide", "CNST 1: 1 hour in Construction Safety"], ["Shop Badge", "Already on it", "No credit recommendation on file."], ["Engine Card", "No credit recommendation on file."]]), creds);
  check("(c) a program and a credential the page holds are a step to take, and any other is plain words", same([...d.querySelectorAll("li > button")].map(txt), ["OSHA 30", "Automotive Technology"]), [...d.querySelectorAll("li > button")].map(txt));
  check("⭐ (c) Request Adopt asks for the ones the college is not on", txt(d.querySelector("p > button")) === "Request Adopt (2)", txt(d.querySelector("p > button")));
  await p.shut();
  d = await p.row("Drafters");
  check("(c) where the college is on every exhibit there is nothing to ask for, and the panel says it is on one", /^The courses look close, and the college is on an exhibit for it\.$/.test(txt(d.querySelector(".cplpm > p"))) && !/Request Adopt/.test(txt(d)) && /Matched on its courses alone\./.test(txt(d)) && same(beside(d.querySelector("h3 + ul").children[0]), ["Drafting Certificate", "Already on it"]), txt(d));
  [...d.ownerDocument.querySelectorAll("#cplpw-panel button")].find((b) => txt(b) === "Close").click(); await p.settle();
  d = await p.row("Automotive Mechanics");
  [...d.querySelectorAll("li > button")].find((b) => txt(b) === "Automotive Technology").click(); await p.settle();
  check("(c) the program's own page opens", /\/record\/04207|\/04207/.test(p.at()) && p.title() === "Automotive Technology", [p.at(), p.title()]);

  // The request itself: both exhibits stand in the form, for this college and its course, and the one it holds does not.
  p = await open(at(SANTA, "/occupations"), { adopt: true });
  d = await p.row("Automotive Mechanics");
  d.querySelector("p > button").click(); await p.settle();
  d = p.panel();
  const wanted = d ? [...d.querySelectorAll(".cpladp-row")] : [];
  check("⭐ (c) the word opens the request beside the list: the two exhibits, this college, its course", !!d && !!d.querySelector(".cpladp-form") && wanted.length === 2 && /OSHA 30/.test(txt(wanted[0])) && /Engine Card/.test(txt(wanted[1])) && !/Shop Badge/.test(txt(d)) &&
    /AUTO 10/.test(txt(d)) && (d.querySelector("[name=adopter_college]") || {}).value === SANTA && p.rows().length === 5 && !p.errors.length, [d && txt(d).slice(0, 400), p.errors]);

  // ── (b) not matched ──
  p = await open(at(SANTA, "/occupations/not-matched"));
  check("⭐ (b) the occupations the match missed stand under their own filter, and the lead says the college may still teach them", p.title() === "Occupations not matched" &&
    p.lead() === "4 occupations of the Orange County Region are not matched to a program at Santa Ana College" + DAY + FINDS + ", so the college may still have one.", [p.title(), p.lead()]);
  check("⭐ (b) each says Not matched, and what MAP holds for it", same(["Radiologic Technologists", "Dental Hygienists", "Emergency Medical Technicians", "Actuaries"].map((t) => p.cells(t).slice(-5)),
    ["Exhibit in MAP", "Exhibit in MAP", "Already on its exhibit", "No exhibit matched"].map((m) => ["Not matched", "", "", "", m])), p.rows().map((t) => p.cells(t)));
  const kinds = [];
  for (const t of ["Radiologic Technologists", "Emergency Medical Technicians", "Actuaries"]) { kinds.push(txt((await p.row(t)).querySelector(".cplpm > p"))); await p.shut(); }
  check("⭐ (b) three facts, three sentences", same(kinds, ["MAP has an exhibit for it. No program was matched.", "The college is on its exhibit in MAP. No program was matched.", "No program and no exhibit was matched."]), kinds);
  d = await p.row("Actuaries");
  check("⭐ (b) and the college is asked, never told that it has none", / ?Someone who knows the catalog can say whether a program here teaches it\.$/.test(txt(d)) && /^The list finds roughly half of what a reviewer finds\./.test([...d.querySelectorAll("p")].map((x) => x.title).join("")), txt(d));

  // The caution is the lead's own words, in sight on every filter of the List, and none of the old labels is anywhere on it.
  const told = [], held = [];
  for (const [f] of O.FILTERS) {
    p = await open(at(SANTA, "/occupations" + (f ? "/" + f : "")));
    const lead = p.lead(), node = [...p.root.querySelectorAll("p")].find((x) => txt(x) === lead && p.shown(x));
    if (!node || !lead.includes("The match finds roughly half of what a college teaches") || !/the college may still have one\.$/.test(lead)) told.push([f || "all", lead]);
    if (!(f === "not-matched" ? /are not matched to a program/ : /\u201cNot matched\u201d means no program was matched/).test(lead)) told.push([f || "all", "the word goes unexplained", lead]);
    if (lead.split("as of September 8, 2026").length !== 2 || words(p).split("as of September").length !== 2) told.push([f || "all", "the day", lead]);
    held.push(...gaps(p));
    for (const t of p.rows()) { await p.row(t); held.push(...gaps(p)); await p.shut(); }
    const made = []; p.w.URL.createObjectURL = (b) => { made.push(b); return "blob:x"; }; p.w.URL.revokeObjectURL = () => {};
    const was = p.w.Blob; p.w.Blob = function (parts) { made.push(parts.join("")); return new was(parts); };
    p.w.HTMLAnchorElement.prototype.click = () => {};
    [...p.list().querySelectorAll("button")].find((b) => /^Download CSV/.test(txt(b))).click();
    if (typeof made[0] !== "string" || !/Occupation/.test(made[0])) held.push("no file came down"); else held.push(...(made[0].match(new RegExp(GAP.source, "gi")) || []));
  }
  check("⭐ (b) the caution stands in the lead of every filter, in sight and not on a hover", !told.length, told);
  check("⭐ (i) and so does the day of the match, once, from the region's own file", !told.some((x) => x[1] === "the day"), told);
  check("⭐ (b) no word on the List, behind a row, in a spoken name or in its download says that the college has no program, or MAP no exhibit", !held.length, held.slice(0, 6));
  check("(b) and none of the three stands in the file, for a later hand to show", !/Not yours today|No program here|Out of scope/.test(read("cpl_pathways_occupations.js")) && !/no program here/i.test(read("cpl_pathways.js")));
  p = await open(at(SANTA, "/occupations"), { jobs: { at: JOBS.at, files: { oc: { meta: Object.assign(meta("the Orange County Region", [SANTA]), { accuracy: {}, source_generated_at: "", generated_at: "" }), colleges: { [SANTA]: BLOCK } } } } });
  check("⭐ (b) (i) a file with no score still says the match misses some, and one with no day gives none", / at Santa Ana College\. 1 has CPL to adopt now\. Faculty confirm each match\. The match finds only part of what a college teaches\. \u201cNot matched\u201d means no program was matched, and the college may still have one\.$/.test(p.lead()), p.lead());

  // ── the briefing's steps, from the same rows ──
  check("the briefing names every next step's occupations, and last the ones not matched", same(O.steps(BLOCK, JOBS.files.oc.meta), [["adopt-now", "Adopt now", ["Automotive Mechanics"]], ["check-the-fit", "Check the fit", ["Drafters"]], ["build-first-in-state", "Build first-in-state", ["Drone Operators"]], ["build-later", "Build later", ["Rail Workers"]], ["already-yours", "Already yours", ["Firefighters"]], ["not-matched", "Not matched", ["Radiologic Technologists", "Dental Hygienists", "Emergency Medical Technicians", "Actuaries"]]]), O.steps(BLOCK, JOBS.files.oc.meta));

  // ── (d) three sentences, (e) one file ──
  p = await open(at(FOOT, "/occupations"));
  check("⭐ (d) a college no list covers is told so, and why", p.says() === "No list of occupations covers Foothill College. Each list follows a Strong Workforce region, and this college belongs to none." && !p.rows().length && !p.brought.length, [p.says(), p.brought]);
  p = await open(at(FOOT, "/mine"));
  check("⭐ (d) and its page has no word for one", !p.find(/occupation/i), p.buttons().map(txt));
  p = await open(at(SANTA, "/occupations"), { jobs: { at: JOBS.at, files: {} } });
  check("⭐ (d) a region's file that did not load says so, and is no empty List", p.says() === "The occupations did not load. Reload to try again." && !p.list().querySelector("table"), txt(p.list()));
  p = await open(at(SANTA, "/occupations"), { jobs: { at: "down" } });
  check("⭐ (d) nor is an index that did not", p.says() === "The occupations did not load. Reload to try again." && !p.list().querySelector("table"), txt(p.list()));
  p = await open(at(SANTA, "/mine"));
  check("⭐ (e) the staff's page says how many, from the index alone", !!p.find("By occupation (5)") && !p.brought.length, [p.buttons().map(txt).filter((t) => /occupation/i.test(t)), p.brought]);
  await p.press("By occupation (5)"); for (let i = 0; i < 6; i++) { await V.tick(10); await p.settle(); }
  check("⭐ (e) and opens the List, reading the college's own region and no other", p.at() === at(SANTA, "/occupations") && p.rows().length === 5 && same(p.brought, ["cpl_pathways_occupations.js", "regional_cpl_opportunity_oc.js"]), [p.at(), p.brought]);
  p = await open(at(SANTA));
  check("⭐ (e) a student's page has no such word, and asks for no such file", !p.find(/occupation/i) && !p.asked.some((a) => /regional_cpl/.test(a.url)) && !p.brought.length, p.brought);

  // ── (h) the next college ──
  p = await open(at(SANTA, "/occupations/adopt-now"));
  check("(h) a filter has its own title and lead", p.title() === "Occupations with CPL to adopt" && p.lead() === "1 of 5 occupations at Santa Ana College" + DAY + " Faculty confirm each match." + MEANS && same(p.rows(), ["Automotive Mechanics"]), [p.title(), p.lead(), p.rows()]);
  await p.choose(p.root.querySelector("#cplpw-college-select"), NORCO); for (let i = 0; i < 6; i++) { await V.tick(10); await p.settle(); }
  check("⭐ (h) another college keeps the List and its filter, on its own region's file", p.at() === at(NORCO, "/occupations/adopt-now") && same(p.rows(), ["Welders"]) && p.brought.slice(-1)[0] === "regional_cpl_opportunity_ied.js", [p.at(), p.rows(), p.brought]);
  check("(h) and the keyboard stays on the choice, for the college after it", p.w.document.activeElement === p.root.querySelector("#cplpw-college-select") && p.w.document.activeElement.value === NORCO, p.w.document.activeElement.outerHTML.slice(0, 120));
  d = await p.row("Welders");
  check("(h) where the score was measured in the region, nothing is said to be outside it", /reviewed by hand at Norco College\.$/.test([...d.querySelectorAll("p")].map((x) => x.title).join("")) && /No CIP assigned yet/.test(p.cells("Welders").join()), [...d.querySelectorAll("p")].map((x) => x.title));
  await p.shut(); await p.back(); for (let i = 0; i < 4; i++) { await V.tick(10); await p.settle(); }
  check("(h) Back is the first college's List again", p.at() === at(SANTA, "/occupations/adopt-now") && same(p.rows(), ["Automotive Mechanics"]), [p.at(), p.rows()]);

  // ── (g) typed text ──
  const BAD = '<img src=x onerror="alert(1)">';
  p = await open(at(SANTA, "/occupations"), { jobs: { at: JOBS.at, files: { oc: { meta: meta("<b>Region</b>", [SANTA]), colleges: { [SANTA]: { rows: [row(BAD, "P1", { programs: ["<script>alert(2)</script>"], courses: ['" onmouseover="alert(3)'], program_evidence: "<b>x</b>",
    exhibit_detail: [{ cer: BAD, recs: [{ course: "<i>A 1</i>", credit: "<u>3</u>" }] }] })] } } } } } });
  d = await p.row(BAD);
  check("⭐ (g) a name, a course, a match and a recommendation stay text", !p.root.querySelector("#cplpw-list img, #cplpw-list script") && !d.querySelector("img, script, b, i, u, [onmouseover], [onerror]") && txt(d).includes("<u>3</u>") && txt(d).includes("<script>alert(2)</script>"), d.innerHTML.slice(0, 600));

  // ── (f) the files the site ships ──
  const box = {};
  new Function("window", read("swp_region_data.js"))(box);
  const R = box.CPL_SWP_REGIONS.regions, INDEX = JSON.parse(read("regional_cpl_opportunity_index.json")).colleges, STEPS = ["P0", "P1", "P2", "P3", "P4"], wrong = [], seen = [], allow = read(".github/pages_allowlist.txt");
  Object.keys(R).forEach((code) => {
    const slug = code.toLowerCase().replace(/[^a-z0-9]/g, ""), file = "regional_cpl_opportunity_" + slug + ".js", w = {};
    if (!fs.existsSync(file)) { wrong.push(code + " has no file"); return; }
    new Function("window", read(file))(w);
    const D = w["CPL_REGIONAL_OPPS_" + slug.toUpperCase()];
    if (!D || !D.meta || !D.colleges) { wrong.push(file + " sets no data"); return; }
    if (D.meta.region_code !== code || !D.meta.region || !D.meta.accuracy.precision || !D.meta.accuracy.recall || !D.meta.accuracy.rulings || !D.meta.accuracy.scored_at) wrong.push(file + " lacks its region or its score");
    if (!same(D.meta.colleges.slice().sort(), Object.keys(D.colleges).sort())) wrong.push(file + ": its own list of colleges");
    R[code].colleges.filter((c) => !D.colleges[c]).forEach((c) => wrong.push(c + " is missing from " + file));
    Object.keys(D.colleges).forEach((c) => {
      const b = D.colleges[c], all = O.rows(b, D.meta), mine = all.filter((r) => !r.off);
      seen.push(c);
      if (R[code].colleges.indexOf(c) < 0) wrong.push(c + " is no name of the " + code + " roster");
      if (!same(INDEX[c], [slug, mine.length])) wrong.push(c + ": the index says " + INDEX[c] + ", the file " + [slug, mine.length]);
      if (b.rows.some((r) => STEPS.indexOf(r.priority) < 0) || mine.some((r) => !r.step || !r.says)) wrong.push(c + " has a row with no next step");
      if (!mine.some((r) => r.f === "adopt-now" || r.f === "already-yours")) wrong.push(c + " has nothing to act on");
      if (new Set(all.map((r) => r.t)).size !== all.length) wrong.push(c + " lists an occupation twice");
    });
  });
  check("⭐ (f) every region and every college has its list, by the roster's own names, and the index counts what is in it", seen.length === Object.keys(INDEX).length && seen.length > 110 && !wrong.length, [seen.length, wrong.slice(0, 8)]);
  // The roster the lists follow is the consortia's own, never the nearest colleges: by distance the Bay has 23.
  check("⭐ (f) nine consortia, 117 colleges, and the Bay's 28 with the five a distance rule drops", Object.keys(R).length === 9 && Object.keys(R).reduce((n, k) => n + R[k].colleges.length, 0) === 117 && R.Bay.colleges.length === 28 &&
    ["Berkeley City College", "Cabrillo College", "Cañada College", "Hartnell College", "Monterey Peninsula College"].every((c) => R.Bay.colleges.includes(c)), R.Bay.colleges);
  check("(f) the region's file is named by the rule the emitter writes it by", /return "".join\(ch for ch in \(code or ""\)\.lower\(\) if ch\.isalnum\(\)\)/.test(read("kb/_emit_regional_opps_data.py")));
  check("(f) the site serves the page's file, the index and every region's", ["publish cpl_pathways_occupations.js", "publish regional_cpl_opportunity_index.json"].every((l) => allow.includes(l)) && [...new Set(Object.values(INDEX).map((x) => x[0]))].every((s) => allow.includes("publish regional_cpl_opportunity_" + s + ".js") || /publish regional_cpl_opportunity_\*/.test(allow)), allow.split("\n").filter((l) => /regional_cpl|occupations/.test(l)));

  // ── the look ──
  const file = read("cpl_pathways_occupations.js");
  check("no raw color, no emoji, no browser storage and no address written in the file", !/#[0-9a-fA-F]{3,8}\b/.test(file.replace(/#[a-z-]+/g, "")) && !/\p{Extended_Pictographic}/u.test(file) && !/localStorage|sessionStorage|location\.hash|history\./.test(file));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || r[2] === undefined ? "" : "\n       " + JSON.stringify(r[2]).slice(0, 900))));
  console.log("\ncpl_pathways_occupations.test.js: " + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
