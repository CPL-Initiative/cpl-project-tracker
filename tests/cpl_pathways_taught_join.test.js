// The join behind Also taught in, scored (cpl_pathways_taught.js; Sam, 2026-12-28: "are the adult ed and noncredit
// credentials also on the credentials table of the pathways?").
//
// Six of the 68 credentials adult schools and noncredit programs teach toward carry the very name the credentials list
// gives them, so the join reads names: EKG / ECG technician, Cisco CCNA, CPR, BLS and first aid. This is its self-recall
// check: the 68 against the published files, beside a list read by hand (tests/fixtures/adult_ed_credential_names_key.json),
// with the right and the wrong counts printed.
//
// WHAT FAILS IT: a tie the key holds that the join no longer finds (four it has always missed are named below), or a tie to
// a title that shares a certification's words and is something else (AWS is Amazon's too). The two files are rebuilt every
// night, so a title or a group the key has not read is printed and fails nothing, until the unread outnumber the read.
// Run from the repo root: node tests/cpl_pathways_taught_join.test.js
const fs = require("fs");
const vm = require("vm");

const results = [];
const check = (name, ok, why) => results.push([name, !!ok, why]);
const json = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const LIST = json("library/adopt/adopt_data.json").credentials, FAMS = json("library/adult-ed-cpl-starting-points/caep_core.json").fams;
const KEY = json("tests/fixtures/adult_ed_credential_names_key.json");
// Names the join does not reach, and says so by leaving the row without a label.
const MISSED = ["Light Gage Welding: AWS A", "Light Gage Welding: AWS B", "Light Gage Welding: LAC", "OSHA 035: General Industry Outreach (30-hour)"];

const box = { window: {} };
box.window.window = box.window;
vm.createContext(box);
vm.runInContext(fs.readFileSync("cpl_pathways_taught.js", "utf8"), box);
const join = box.window.CPL_PATHWAYS_TAUGHT.join;

const began = Date.now(), got = join(LIST, FAMS), took = Date.now() - began;
const listed = new Set(LIST.map((c) => c.t)), either = new Set(KEY.either_way), never = new Set(KEY.never);
const right = [], wrong = [], missed = [], unread = [], taken = {}, gone = [];
let whole = 0;
FAMS.forEach((f) => {
  const read = Object.prototype.hasOwnProperty.call(KEY.ties, f.id), key = (KEY.ties[f.id] || []).filter((t) => listed.has(t)), ties = Array.from(got[f.id]);
  const before = wrong.length + missed.length + unread.length;
  ties.forEach((t) => {
    (taken[t] = taken[t] || []).push(f.id);
    if (key.includes(t)) right.push(t);
    else if (never.has(t) || (read && KEY.ties[f.id] === null)) wrong.push(f.name + " | " + t);
    else if (!either.has(t)) unread.push(f.name + " | " + t);
  });
  key.forEach((t) => { if (!ties.includes(t)) missed.push(t); });
  (KEY.ties[f.id] || []).forEach((t) => { if (!listed.has(t)) gone.push(t); });
  if (!read) unread.push(f.name + " | a group the key has not read");
  if (wrong.length + missed.length + unread.length === before) whole++;
});

console.log("The join: " + right.length + " right, " + wrong.length + " wrong, " + missed.length + " missed; " + whole + " of " + FAMS.length + " groups whole; " + took + " ms.");
if (missed.length) console.log("  missed: " + missed.join("; "));
if (wrong.length) console.log("  wrong: " + wrong.join("; "));
if (unread.length) console.log("  not in the key yet, read these into it: " + unread.join("; "));
if (gone.length) console.log("  in the key and no longer in the list: " + gone.join("; "));
console.log("");

const lost = missed.filter((t) => !MISSED.includes(t));
check("(1) every tie the key holds is found, but for the four named here", !lost.length && right.length > 0, "lost: " + lost.join("; "));
check("(2) ⭐ no tie is to a title that shares the words and is something else", !wrong.length, wrong.join("; "));
check("(3) the key holds more than the join finds beyond it", unread.length < right.length, unread.length + " unread");
check("(4) a credential is tied to one group, never two", Object.keys(taken).every((t) => taken[t].length === 1), JSON.stringify(Object.keys(taken).filter((t) => taken[t].length > 1)));
check("(5) a group that names no single certification keeps none", Object.keys(KEY.ties).filter((id) => KEY.ties[id] === null).every((id) => !got[id] || !got[id].length));
check("(6) it is quick enough to run as the list opens", took < 3000, took + " ms");

// The rules, one pair of names each, so a broken one is named here and not read out of a count.
const one = (group, titles, more) => {
  const f = Object.assign({ id: "g", name: group, builders: [], progs: [] }, more), rows = titles.map((t) => (typeof t === "string" ? { t, i: "" } : t));
  return Array.from(join(rows, [f]).g).join(" | ");
};
const rule = (name, group, titles, want, more) => { const has = one(group, titles, more); check("(7) " + name, has === want, "got: " + (has || "none")); };
rule("the words a certificate always has are set aside", "Cosmetology and barbering license", ["Cosmetology License", "Cosmetology 1"], "Cosmetology License");
rule("one everyday word alone is no certification, and a college's own exhibit of it is", "Intuit bookkeeping", ["Bookkeeping", { t: "Intuit Certified Bookkeeping Professional", i: "Intuit", m: [["MAPICI-ICBP-1-001", 0]] }],
  "Intuit Certified Bookkeeping Professional", { builders: [["Norco", "Inland Empire/Desert", "", "Intuit Certified Bookkeeping Professional", "MAPICI-ICBP-1-001"]] });
rule("letters in parentheses are the certification's own", "Commercial driver (CDL)", ["Commercial Driver's License (CDL) Permit", "Driver Education"], "Commercial Driver's License (CDL) Permit");
rule("the same letters from another issuer's words are not", "AWS and LA City welder certification", [{ t: "AWS Certified Cloud Practitioner", i: "Amazon Web Services (AWS)" }], "");
rule("a contractor's number is", "Plumbing (C-36, journeyman)", ["C-36 Plumbing Contractor", "C-46 Solar Contractor"], "C-36 Plumbing Contractor");
rule("a name that joins several is each of them", "CPR, BLS and first aid", ["First Aid", { t: "CPR for Healthcare Providers", i: "", aka: ["CPR for Healthcare Providers (BLS)"] }, "Basic Life Support (BLS) Certification", "Water Safety"],
  "First Aid | CPR for Healthcare Providers | Basic Life Support (BLS) Certification");
rule("a grade tells no certification apart, and a course's own number does", "Water distribution and treatment operator", ["Water Distribution Operator Grade D2", "Water Distribution 1"], "Water Distribution Operator Grade D2");
rule("the rest of a series comes with one of it", "ASE automotive certifications", [{ t: "ASE A1: Engine Repair", i: "", m: [["MAPICI-ASE1-1-001", 0]] }, "ASE A5: Brakes", "ASE C1: Service Consultant"], "ASE A1: Engine Repair | ASE A5: Brakes",
  { builders: [["Bakersfield", "Central Valley/Mother Lode", "", "ASE A1 \u2014 Engine Repair", "MAPICI-ASE1-1-001"]] });
rule("a group that names no one certification takes none", "IT support (no single CompTIA certification named)", ["Google IT Support Professional Certificate", "CompTIA A+"], "");

// Where each group opens on CPL Pathways, as the Adult Ed page's own links name it (Sam, 2026-12-30: "pick the best features
// from each view and make sure a version of those are on our views").
const opensAt = box.window.CPL_PATHWAYS_TAUGHT.opensAt, held = {}, UNNAMED = /not named|no single/i;
LIST.forEach((c) => { held[c.t] = (c.a || []).length; });
const spots = FAMS.map((f) => [f.name, opensAt(f.name, Array.from(got[f.id]), held, !UNNAMED.test(f.name))]);
const spot = (n) => JSON.stringify((spots.find((x) => x[0] === n) || [])[1]);
check("⭐ every group opens a credential the list holds, or words that find two of them; only one that names no certification opens nothing",
  spots.every(([n, to]) => (to ? (to.cred ? listed.has(to.cred) || to.cred === n : LIST.filter((c) => to.words.toLowerCase().split(" ").every((w) => c.t.toLowerCase().includes(w))).length > 1) : UNNAMED.test(n))),
  spots.filter(([n, to]) => !to || to.cred && !listed.has(to.cred) && to.cred !== n).map((x) => x[0]).join("; "));
check("⭐ EMT opens its credential, and ASE, which is many, opens the list of them", spot("EMT certification") === '{"cred":"Emergency Medical Technician"}' && spot("ASE automotive certifications") === '{"words":"ASE"}', spot("EMT certification") + spot("ASE automotive certifications"));

let pass = 0;
results.forEach(([n, ok, why]) => { console.log((ok ? "PASS" : "FAIL") + "  " + n + (!ok && why ? "  (" + why + ")" : "")); if (ok) pass++; });
console.log("\n" + pass + "/" + results.length + " checks passed: the join behind Also taught in");
process.exit(pass === results.length ? 0 : 1);
