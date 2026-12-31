// The CPL Pathways candidate list and the complete families the front page features (kb/_build_cpl_pathways_candidates.py).
//
// WHAT THIS GUARDS:
//   the list's shape: every empty stage names one official public URL, or the words "none found", and a held stage none;
//   the rules, on small made-up inputs, since the class list is rebuilt every night and a class can leave it: a school step
//   counts only in the pathway's own field, only in the college's own region, an adult school before a college's noncredit,
//   and in a transfer pathway only through the transfer degree's own courses;
//   the families file: the complete families and no other, each stage with a page of CPL Pathways that can show it.
// Run: node tests/cpl_pathways_candidates.test.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const FILE = path.join(ROOT, "kb/reference/cpl_pathways_candidates.json");
const STAGES = ["high_school", "adult_school", "certificate", "associate", "bachelor", "career"];

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const raw = fs.readFileSync(FILE, "utf8");
const data = JSON.parse(raw);

check("file parses", data && Array.isArray(data.candidates), "candidates missing");
check("six stages named", JSON.stringify(data.stages) === JSON.stringify(STAGES), String(data.stages));
check("about note present", typeof data._about === "string" && data._about.length > 40, data._about);

const cands = data.candidates || [];
check("at least the bachelor's directory", cands.filter((c) => c.kind === "ccc_bachelor").length >= 45,
  String(cands.filter((c) => c.kind === "ccc_bachelor").length));

let emptyMissing = 0;
let heldWithSource = 0;
let badHeldCount = 0;
let unsorted = 0;
for (let i = 0; i < cands.length; i++) {
  const c = cands[i];
  const stages = c.stages || {};
  let held = 0;
  for (const s of STAGES) {
    const cell = stages[s];
    if (!cell || typeof cell.held !== "boolean") { emptyMissing++; continue; }
    if (cell.held) {
      held++;
      if (cell.source) heldWithSource++;
    } else {
      const src = cell.source;
      const ok = src === "none found" || (typeof src === "string" && /^https?:\/\//.test(src));
      if (!ok) emptyMissing++;
    }
  }
  if (c.stages_held !== held) badHeldCount++;
  if (i > 0) {
    const p = cands[i - 1];
    if (p.stages_held < c.stages_held) unsorted++;
  }
}

check("every empty stage has a URL or none found", emptyMissing === 0, String(emptyMissing));
check("held stages carry no fill-in source", heldWithSource === 0, String(heldWithSource));
check("stages_held matches the six flags", badHeldCount === 0, String(badHeldCount));
check("nearest-to-complete first", unsorted === 0, String(unsorted));
check("counts.candidates matches the list", data.counts && data.counts.candidates === cands.length,
  data.counts && data.counts.candidates);
check("complete count matches", data.counts && data.counts.complete === cands.filter((c) => c.stages_held === 6).length,
  data.counts && data.counts.complete);
check("one_short count matches", data.counts && data.counts.one_short === cands.filter((c) => c.stages_held === 5).length,
  data.counts && data.counts.one_short);

const allow = fs.readFileSync(path.join(ROOT, ".github/pages_allowlist.txt"), "utf8");
check("Pages publishes the candidate file", /^publish kb\/reference\/cpl_pathways_candidates\.json$/m.test(allow),
  "allowlist line missing");
check("Pages publishes the families file", /^publish kb\/reference\/cpl_pathways_families\.json$/m.test(allow),
  "allowlist line missing");

// ── the rules, on made-up inputs ──
const RULES = JSON.parse(execFileSync("python3", ["-c", `
import json, sys
sys.path.insert(0, "kb")
import _build_cpl_pathways_candidates as b
ck = b.roep.ck

def rec(*blocks):
    return {"record": {"blocks": [{"rule": rule, "courses": [{"code": c} for c in codes]} for rule, codes in blocks]}}

def program(level, title, r=None, control="1", into="", careers=(), award=""):
    return {"control": control, "level": level, "title": title, "award": award, "into": into, "courses": b.courses_of(r)[0],
            "field": b.field_of(r), "careers": list(careers), "url": "", "named": title}

def steps(programs, held, classes=None, region=4, stage=None):
    held = {ck(k): v for k, v in held.items()}
    return b.once(x["text"] for x in b.school_steps(programs, held, {k.lower(): v for k, v in (classes or {}).items()}, region) if stage in (None, x["stage"]))

ASE = "ASE G1: Auto Maintenance and Light Repair"
auto = program("certificate", "Automotive Technology", rec(("all", ["AUTO 102", "AUTO 112", "AUTO 113", "AUTO 116"])), "17343", "04209")
car = {"AUTO 102": [("Auto LMR I & II (UC) -Rancho Alamitos High School", "Automotive Technology", "MAPCXH-ALIU-1-001"), ("", ASE, "MAPICA-ASEG-1-001")]}
near = {ASE: [(0, "Golden West College", "Automotive Lube Technician", 4), (1, "An Adult School", "Auto Repair", 4)]}
child = rec(("all", ["EAR 19", "EAR 20", "EAR 24", "EAR 25", "EAR 26", "EAR 28", "EAR 30", "EAR 42"]), ("choose", ["KIN 30", "PSY 9"]))
emt = [("RCOE Emergency Medical Technician (HS: RCOE)", "Emergency Medical Technician", "MAPCXH-REMT-1-001"), ("Fontana Unified - Fontana Adult School - EMT Bridge", "Emergency Medical Technician", "")]
teach = {"Emergency Medical Technician": [(1, "Chino Valley Adult School", "EMT Classes", 4)]}
rescue = program("certificate", "Emergency Medical Services", rec(("all", ["EMS-50", "EMS-51", "EMG-1", "EMG-2", "EMG-3", "HMS-1", "HMS-2"])), "41752", "41544")
rescued = program("associate", "Emergency Medical Services", rec(("all", ["EMS-50", "EMS-51", "EMG-1", "EMG-2", "EMG-3", "HMS-1", "HMS-2"])), "41544")
cook = [("Culinary Arts - Garden Grove High School", "Culinary Arts 1", ""), ("VFOOD 210: Food Safety", "ServSafe", "MAPCXN-VFOO-1-001")]
cert = program("certificate", "Hospitality Foundation", rec(("all", ["CULN 101", "CULN 110", "CULN 201"])), "10668", "40653")
with110 = program("associate", "Hospitality Management", rec(("all", ["CULN 101"]), ("choose", ["CULN 110", "CULN 120", "ECON C2001"])), "40653")
without = program("associate", "Hospitality Management", rec(("all", ["CULN 101"]), ("choose", ["CULN 120", "ECON C2001"])), "40653")
jobs = {"emergency medical technician": "Emergency Medical Technicians"}

def stages(programs, held, through=None, classes=None):
    return {k: v["held"] for k, v in b.stages_of(programs, {ck(c): r for c, r in held.items()}, {k.lower(): v for k, v in (classes or {}).items()}, 4, jobs, through)[0].items()}

degree = program("associate", "Automotive Technology", rec(("all", ["AUTO 102", "AUTO 105"]), ("choose", ["AUTO 111", "AUTO 112"])), "04209", careers=["Smog technician"])
top = program("bachelor", "Automotive Technology", rec(("all", ["AUTO 301", "AUTO 302"])), "46284")
whole = {ck(k): v for k, v in car.items()}
first, last = b.stages_of([auto, degree, top], whole, {k.lower(): v for k, v in near.items()}, 4, jobs)[1:]
ems = {ck(k): v for k, v in {"EMS-50": emt, "EMS-51": emt[:1]}.items()}
hand = """x = [{ kind: "ladder", college: "Cerritos College",
  way: { control: "42158", title: "Field Ironworkers", before: { ways: [["OSHA 30 safety card", "The training prepares a student for IWAP 41.09, through its own exam."], ["Dual enrollment", "Students take courses on campus."]] }, apprenticeship: {} },
  career: { text: "Ironworker, then supervisor" }, steps: [{ id: "start", points: [{ t: "Columbus High's welding pathway teaches OSHA 30 Construction.", s: "data" }, { t: "Warren High has dual enrollment.", s: "data" }] }, { id: "noncredit" }] }]"""
iron = program("certificate", "Field Ironworkers", rec(("all", ["IWAP 41.09", "IWAP 41.10"])), "36002", "42158")
print(json.dumps({
    "auto_adult": steps([auto], car, near, stage="adult_school"),
    "auto_far": steps([auto], car, near, 3, "adult_school"),
    "auto_no_region": steps([auto], car, near, None, "adult_school"),
    "auto_high": steps([auto], car, near, stage="high_school"),
    "auto_elsewhere": steps([auto], {"WELD 1": car["AUTO 102"]}, near),
    "child_subjects": sorted({b.subject(c) for c in b.field_of(child).values()}),
    "child": steps([program("associate", "Early Childhood Education", child)], {"KIN 30": emt}, teach),
    "rescue": steps([rescue], {"EMS-50": emt}, teach),
    "noncredit": steps([program("noncredit", "Auto Basics")], {}, stage="adult_school"),
    "transfer_with": stages([cert, with110], {"CULN 110": cook}, "40653"),
    "transfer_without": stages([cert, without], {"CULN 110": cook}, "40653"),
    "same_not_transfer": stages([cert, without], {"CULN 110": cook}),
    "letter_alone": steps([auto], {"AUTO 102": [("Automotive Technology MLR I", "", "MAPCXH-AT-1-001")]}, stage="high_school"),
    "letter_beside_title": steps([auto], {"AUTO 102": [("Center's own class", "", "MAPCXH-AT-1-001"), car["AUTO 102"][0]]}, stage="high_school"),
    "ap_exam": steps([auto], {"AUTO 102": [("AP Art History", "AP Art History", "MAPSAH-AAH-1-001")]}),
    "course_number": steps([auto], {"AUTO 102": [("Medical Terminology HS 061 Cx", "", "")]}),
    "job": b.once(x.get("cred") for x in b.career_steps([rescue], ems, jobs)),
    "job_course": b.career_steps([auto], {ck("AUTO 102"): [("", "AP Art History", "")]}, jobs),
    "job_out_of_field": b.career_steps([program("associate", "Early Childhood Education", child)], {ck("KIN 30"): emt}, jobs),
    "pages": b.pages_of([auto, degree, top], first, last),
    "pages_job": b.pages_of([rescue, rescued, program("bachelor", "Emergency Management", None, "46215")], *b.stages_of([rescue, rescued], ems, {}, 4, jobs)[1:]),
    "hand": [[x["stage"] + ": " + x["text"] for x in part] if i == 0 else part for i, part in enumerate(b.by_hand("Cerritos College", [iron], {"osha 30: construction": [(1, "Monrovia Adult School", "Construction Training", 4), (1, "Far Adult School", "OSHA", 2)]}, 4, hand))],
    "hand_other": b.by_hand("Norco College", [iron], {}, 4, hand),
}))
`], { cwd: ROOT, encoding: "utf8" }));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rule = (name, ok, of) => check(name, ok, JSON.stringify(RULES[of]));

rule("Santa Ana's bachelor's in Automotive Technology (46284) fills its adult stage from the class list, an adult school before a college's noncredit",
  same(RULES.auto_adult, ["An Adult School: Auto Repair, for ASE G1: Auto Maintenance and Light Repair \u2192 AUTO 102", "Golden West College: Automotive Lube Technician, for ASE G1: Auto Maintenance and Light Repair \u2192 AUTO 102"]), "auto_adult");
rule("a class in another region fills nothing", same(RULES.auto_far, []), "auto_far");
rule("a college with no region on the class list takes no class from it", same(RULES.auto_no_region, []), "auto_no_region");
rule("a high school's class counts on the pathway's own course", same(RULES.auto_high, ["Auto LMR I & II (UC) -Rancho Alamitos High School \u2192 AUTO 102"]), "auto_high");
rule("and not where the college gives credit for it on a course outside the pathway", same(RULES.auto_elsewhere, []), "auto_elsewhere");
rule("early childhood education is built on its own subject, and a first aid course on its list of choices is not in its field", same(RULES.child_subjects, ["EAR"]), "child_subjects");
rule("so Riverside's early childhood pathway (04492) holds no school stage through KIN 30", same(RULES.child, []), "child");
rule("while the same classes count in a pathway built on emergency medical services", RULES.rescue.length === 3 && RULES.rescue.every((t) => / \u2192 EMS-50$/.test(t)), "rescue");
rule("the pathway's own noncredit program is an adult stage", same(RULES.noncredit, ["noncredit: Auto Basics"]), "noncredit");
rule("a transfer pathway holds its school stages through a course the transfer degree lists", RULES.transfer_with.high_school && RULES.transfer_with.adult_school, "transfer_with");
rule("and not through one its certificate alone asks for", !RULES.transfer_without.high_school && !RULES.transfer_without.adult_school && RULES.same_not_transfer.high_school, "transfer_without");
rule("MAP's letter for high school coursework counts where no title names a school", same(RULES.letter_alone, ["Automotive Technology MLR I \u2192 AUTO 102"]), "letter_alone");
rule("and not beside a title that does", same(RULES.letter_beside_title, RULES.auto_high), "letter_beside_title");
rule("an AP exam is no class, and a health science course number is no high school", same(RULES.ap_exam, []) && same(RULES.course_number, []), "ap_exam");
rule("a credential that is an occupation's own name is a career", same(RULES.job, ["Emergency Medical Technician"]), "job");
rule("any other credential is not, nor one on a course outside the field", same(RULES.job_course, []) && same(RULES.job_out_of_field, []), "job_course");
rule("each stage opens the page that shows it, on one way through", same(RULES.pages, { high_school: { control: "04209", at: "before" }, adult_school: { control: "04209", at: "before" }, certificate: { control: "17343" },
  associate: { control: "04209" }, bachelor: { control: "46284" }, career: { control: "04209", at: "career" } }), "pages");
rule("a career that rests on a credential opens the credential's page", same(RULES.pages_job.career, { cred: "Emergency Medical Technician" }), "pages_job");
rule("a pathway a person wrote brings its card's high school and adult school, and the work at its end", same(RULES.hand, [["high_school: Columbus High's welding pathway teaches OSHA 30 Construction.", "adult_school: Monrovia Adult School: Construction Training, for the OSHA 30 safety card \u2192 IWAP 41.09"],
  [{ text: "Ironworker, then supervisor", control: "42158" }], "Field Ironworkers"]), "hand");
rule("and nothing to another college", same(RULES.hand_other, [[], [], ""]), "hand_other");

// ── the committed list and its families ──
const byFamily = {};
cands.forEach((c) => { (byFamily[c.family] = byFamily[c.family] || []).push(c); });
check("every row names its family, the college first", cands.every((c) => typeof c.family === "string" && c.family.startsWith(c.college + ": ")), (cands.find((c) => !c.family) || {}).id);
const split = Object.keys(byFamily).filter((f) => new Set(byFamily[f].map((c) => JSON.stringify(STAGES.map((s) => [c.stages[s].held, c.stages[s].evidence])))).size > 1);
check("the rows of a family share its stages", !split.length, split.slice(0, 3).join("; "));
check("the count of families matches", data.counts.families === Object.keys(byFamily).length, data.counts.families);
check("the note names the rule for the field", /a quarter of the courses/.test(data._about), data._about);
const firstAid = cands.filter((c) => /early childhood|child development/i.test(c.title || "") && ["high_school", "adult_school", "career"].some((s) => c.stages[s].evidence.some((e) => /\u2192 KIN/.test(e))));
check("no early childhood pathway holds a stage through a first aid course", !firstAid.length, firstAid.map((c) => c.id).join());
const lent = cands.filter((c) => c.college !== "Chaffey College" && STAGES.some((s) => c.stages[s].evidence.some((e) => /Fontana Adult School - /.test(e))));
check("a school's class is evidence at the college that holds its exhibit alone", !lent.length, lent.map((c) => c.id).slice(0, 4).join());

const FAMILIES = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/reference/cpl_pathways_families.json"), "utf8")).families;
const complete = Object.keys(byFamily).filter((f) => byFamily[f][0].stages_held === 6);
check("the families file holds the complete families, each once", FAMILIES.length > 0 && FAMILIES.length === complete.length && data.counts.complete_families === FAMILIES.length
  && FAMILIES.every((f) => complete.some((n) => n.startsWith(f.college + ": ") && n.endsWith(f.transfer ? ", transfer" : ", bachelor's degree"))), complete.join("; "));
check("the most courses with CPL come first", FAMILIES.every((f, i) => !i || FAMILIES[i - 1].cpl_courses >= f.cpl_courses), FAMILIES.map((f) => f.cpl_courses).join());
const LADDERS = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/status/program_ladders/index.json"), "utf8")).colleges;
const known = (f, to) => {
  if (to.cred) return same(Object.keys(to), ["cred"]);
  const file = path.join(ROOT, "kb/program_requirements_college", LADDERS[f.college] || "", "records", to.control + ".json");
  return /^\d{5}$/.test(to.control) && fs.existsSync(file) && [undefined, "before", "bachelor", "career"].includes(to.at);
};
const lost = [];
FAMILIES.forEach((f) => STAGES.forEach((s) => { if (!f.stages[s] || !known(f, f.stages[s])) lost.push(f.title + " " + s); }));
check("each stage of a complete family opens a page of its own college's program, or of a credential", !lost.length && FAMILIES.every((f) => known(f, f.open)), lost.join());
// The page a high school stage opens reads the school from the exhibit's title, so the two must read a title alike.
const box = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, "cpl_pathways_schools.js"), "utf8"), { window: box });
const unread = complete.map((n) => byFamily[n]).filter((rows) => !rows.some((c) => c.hand_ladder)).filter((rows) => !rows[0].stages.high_school.evidence.some((e) => box.CPL_PATHWAYS_SCHOOLS.of({ title: e.replace(/ \u2192 .*$/, "") })));
check("and the high school it stands on is one the page can name", !unread.length, unread.map((r) => r[0].family).join());

let failed = 0;
for (const [name, ok, why] of results) {
  console.log((ok ? "PASS" : "FAIL") + "  " + name + (ok ? "" : "  — " + why));
  if (!ok) failed++;
}
console.log("\ncpl_pathways_candidates.test.js: " + (results.length - failed) + "/" + results.length + " checks passed");
process.exit(failed ? 1 : 0);
