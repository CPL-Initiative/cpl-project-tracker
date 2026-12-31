// The words that find the credit courses teaching toward a certification no college gives credit for yet
// (kb/reference/certification_course_words.json, read by scripts/build_pathways_classes.js; Sam, 2026-12-30: "find and review
// and adopt or create a new exhibit"). A wrong course here sends a request to a college that does not teach it.
//
// WHAT THIS GUARDS: titles that share a word and not the work (each was found in the state's list on December 30, 2026), a
// noncredit course, and a rule that finds nothing. Counts are not pinned: the course list moves every night.
// Run from repo root: `npm test` (or `node tests/certification_course_words.test.js`).
const fs = require("fs");
const { teaching } = require("../scripts/build_pathways_classes.js");
const words = JSON.parse(fs.readFileSync("kb/reference/certification_course_words.json", "utf8")).words;
let bad = 0, n = 0;
function check(name, ok, why) { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  <- " + JSON.stringify(why))); }
const finds = (k, title, units) => Object.keys(teaching({ [k]: words[k] }, [{ college: "X", code: "A 1", title, units: units === undefined ? 3 : units }], new Set([k])).teach[k]).length === 1;
const YES = [["Phlebotomy technician (CPT1)", "Phlebotomy Technician"], ["EKG / ECG technician", "Introduction to EKG"], ["Medical assistant (CCMA)", "Clinical Medical Assisting I"],
  ["Teacher assistant / paraeducator", "Roles and Responsibilities of the Special Education Paraeducator"], ["Dental assistant (RDA)", "Introduction to Dental Assisting"], ["Forklift operator", "Forklift Operation"],
  ["Tax preparer", "Income Tax Preparation"], ["Healthcare interpreter", "Interpreting in Health Care I"], ["Emergency dispatcher", "Basic Public Safety Dispatcher"], ["Landscaping contractor (C-27)", "Landscape Construction"],
  ["Data cabling installer", "Voice and Data Cabling"], ["Dispensing optician (ABO)", "Optical Dispensing Theory I"], ["Home inspector", "Fundamentals of Home Inspections"]];
const NO = [["Teacher assistant / paraeducator", "Kickboxing with Jeet Kune Do Concepts-Level 1 Teaching Assistant"], ["Teacher assistant / paraeducator", "Case Management for Substance Abuse Paraprofessionals"],
  ["Heavy equipment (backhoe, scissor lift)", "Winery Laboratory Techniques and Equipment Operation"], ["Heavy equipment (backhoe, scissor lift)", "Logging Equipment Operations"], ["Landscaping contractor (C-27)", "Beginning Landscape Painting"],
  ["Tax preparer", "Taxation of Business Entities"], ["Medical administrative and office assistant", "Veterinary Medical Office Procedures"], ["Dental assistant (RDA)", "Veterinary Surgical and Dental Assistance"],
  ["Radiologic and X-ray technician", "Veterinary Radiography"], ["Physical therapy aide", "Introduction to Physical Therapist Assistant"], ["Emergency dispatcher", "Expanded Dispatch Support Dispatcher"], ["Security guard card", "Information Systems Security"]];
YES.forEach(([k, t]) => check("finds " + t + " for " + k, finds(k, t)));
NO.forEach(([k, t]) => check("passes over " + t + " for " + k, !finds(k, t)));
check("a noncredit course is not a college's credit course", !finds("Forklift operator", "Forklift Operation", 0));
Object.keys(words).forEach((k) => { try { new RegExp(words[k].title, "i"); new RegExp(words[k].not, "i"); } catch (e) { check("a rule that reads: " + k, false, String(e)); } });
const T = require("vm"), w = {}; T.runInNewContext(fs.readFileSync("unified_courses_members.js", "utf8"), { window: w });
const live = Object.values(w.CPL_UC_MEMBERS.members).flat().map((r) => ({ college: String(r.c), code: r.n, title: String(r.t || ""), units: r.u })), all = teaching(words, live, new Set(Object.keys(words))).teach;
const empty = Object.keys(all).filter((k) => !Object.keys(all[k]).length);
check("nearly every rule finds a course in tonight's list", empty.length <= 3, empty);
console.log(n - bad + "/" + n + " checks passed: the courses that teach toward a certification"); process.exit(bad ? 1 : 0);
