// The school behind an exhibit, and one line for each credential (Sam, 2026-12-29: "if I'm a student coming from baldyview
// hs, its not completely clear what I'm getting credit for and what to do next. see also the duplicates on the cpl chip").
// The fixture holds every title in kb/coci_articulations.json that names a school or carries a high school exhibit code,
// read December 29, 2026, with the answer a person read beside it. Teachers' names are taken out of it.
"use strict";
const assert = require("assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const w = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, "cpl_pathways_schools.js"), "utf8"), { window: w });
const S = w.CPL_PATHWAYS_SCHOOLS, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; } catch (e) { fail++; console.log("FAIL  " + name + "\n      " + String(e.message).slice(0, 400)); } }

const TITLES = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "school_exhibit_titles.json"), "utf8"));
check("every title gives the school and the class a person reads in it", () => {
  const wrong = TITLES.filter(([code, t, schools, name]) => { const a = S.of({ exhibit: code, title: t }); return !same(a && a.schools, schools) || !same(a && a.name, name); });
  assert.deepStrictEqual(wrong.map((x) => x[1]), []);
  assert.ok(TITLES.length > 115 && TITLES.filter((x) => x[2]).length > 110, "the fixture lost its titles: " + TITLES.length);
});
check("a teacher named in a title is never returned", () => {
  const said = TITLES.map(([code, t]) => JSON.stringify(S.of({ exhibit: code, title: t }))).join(" ");
  assert.ok(!/Teacher|Faculty|\bM(r|s|rs)\./.test(said), said.match(/.{30}(Teacher|Faculty|\bM(r|s|rs)\.).{20}/));
  assert.strictEqual(S.of({ exhibit: "MAPCXH-X", title: "LC Faculty: A Teacher. Approved assessment" }), null);
});
check("a health science course number is no high school, and an agency is no school", () => {
  ["Medical Terminology HS 061 Cx", "Emergency Medical Technician ROP", "Inland Counties Emergency Medical Agency", "Emergency Care and Safety Institute",
    "Fire Fighter Paramedic Journeyperson Certificate", "Paramedic License", "Firefighter 1A"].forEach((t) => assert.strictEqual(S.of({ title: t }), null, t));
});
check("Las Positas's titles name the school in parentheses", () => {
  assert.ok(same(S.of({ exhibit: "MAPCXH-H", title: "High School Articulation (Granada)- Introduction to Athletic Training" }), { schools: ["Granada High School"], name: "Introduction to Athletic Training" }));
  assert.ok(same(S.of({ exhibit: "MAPCXH-H", title: "High School Articulation ( Tri Valley ROP)- Developmental Psychology of Children I" }).schools, ["Tri Valley ROP"]));
});
// Moreno Valley and Norco mark a high school class after its name, as MAP held them on December 31, 2026. The mark was read
// as two schools, "High School" and "Ce", or not at all, and the pathway's Before college stop then showed no high school.
check("the high school mark after a class gives High school with the letters of the district or the ROP", () => {
  [["Accounting 1- HS CE(MVUSD)", "High school (MVUSD)", "Accounting 1"], ["Criminal Investigation- HS CE(CRYROP)", "High school (CRYROP)", "Criminal Investigation"],
    ["RCOE Emergency Medical Technician (HS: RCOE)", "High school (RCOE)", "RCOE Emergency Medical Technician"], ["RCOE Intermediate Cybersecurity -ITF+ HS/CE", "High school", "RCOE Intermediate Cybersecurity -ITF+"],
    ["Digital Electronics HS-CNUSD", "High school (CNUSD)", "Digital Electronics"], ["Video Gaming 1/Computer Programming & Game Design HSCE-MVUSD", "High school (MVUSD)", "Video Gaming 1/Computer Programming & Game Design"]]
    .forEach(([t, where, name]) => assert.ok(same(S.of({ title: t }), { schools: [where], name }), t + " " + JSON.stringify(S.of({ title: t }))));
  assert.ok(same(S.of({ exhibit: "MAPCxH-RATI-1-001", title: "RCOE Audio Technology I HS" }), { schools: ["High school"], name: "RCOE Audio Technology I" }), "MAP's id in small letters");
  assert.ok(same(S.of({ title: "LAS PLUMAS HS - WELDING" }), { schools: ["Las Plumas High School"], name: "Welding" }), "a school before its class: " + JSON.stringify(S.of({ title: "LAS PLUMAS HS - WELDING" })));
});
// EMT 405 at Chaffey College, as its record held it on December 29, 2026.
const EMT = [["", "", "Emergency Care and Safety Institute"], ["", "", "EMT-405 Kaiser High School"], ["", "", "Inland Counties Emergency Medical Agency"],
  ["MAPCXH-BVR-5-1-001", "Emergency Medical Responder", "Baldy View ROP - EMERGENCY MEDICAL RESPONDER 1"], ["MAPCXH-FHSE-1-001", "Emergency Medical Technician", "FONTANA HIGH SCHOOL- Emergency Medical Technician"],
  ["MAPCXH-FHSE1-1-001", "Emergency Medical Responder", "FONTANA HIGH SCHOOL- Emergency Medical Responder"], ["MAPCXH-FU-F-1-001", "Emergency Medical Responder", "Fontana Unified - Fontana HS  Kaiser HS - Emergency Medical Responder"],
  ["MAPCXH-FU-F1-1-001", "Emergency Medical Technician", "Fontana Unified - Fontana Adult School - EMT Bridge"], ["MAPCXH-FU-H-1-001", "Emergency Medical Technician", "Fontana Unified -Fontana HS Kaiser HS - EMT Fundamental"],
  ["MAPCXH-L4L--1-001", "Emergency Medical Responder (EMR)", "Learn 4 Life - Emergency Medical Responder"], ["MAPCXS-EMTP-1-001", "Emergency Medical Technician", "Emergency Medical Technician Preparation"],
  ["MAPICA-EMT(-1-001", "Emergency Medical Technician", "Emergency Medical Technician (EMT)", "Industry certification"]].map(([exhibit, credential, title, type]) => ({ exhibit, credential, title, type: type || (exhibit ? "Credit by exam" : "") }));
check("one credential is one line, with its schools and its types", () => {
  const rows = S.lines(EMT, (e) => e.credential || e.title, (e) => e.type), by = (n) => rows.filter((r) => r.name === n);
  assert.strictEqual(new Set(rows.map((r) => S.key(r.name))).size, rows.length, "a name stands twice");
  assert.strictEqual(by("Emergency Medical Responder").length, 1);
  assert.ok(same(by("Emergency Medical Responder")[0].schools, ["Baldy View ROP", "Fontana High School", "Kaiser High School", "Learn 4 Life"]), by("Emergency Medical Responder")[0].schools);
  assert.ok(same(by("Emergency Medical Technician")[0].types, ["Credit by exam", "Industry certification"]));
  assert.strictEqual(rows.reduce((n, r) => n + r.exhibits.length, 0), EMT.length, "an exhibit was dropped");
});
console.log("cpl_pathways_schools.test.js: " + pass + "/" + (pass + fail) + " checks passed");
process.exit(fail ? 1 : 0);
