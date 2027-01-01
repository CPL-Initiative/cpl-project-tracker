// Sierra's program-course route (S318, 2026-10-02): the courses a program LISTS
// at the one college asked, from coci_program_courses through the
// college_program_courses RPC — never the TOP-code proxy.
//
// Lifts the real block out of index.ts (tests/lib/lift_ts.js) and checks the
// failure modes it exists to prevent: a false absence before the key is loaded,
// "required" or a unit total in the rules, the asked program losing to a
// neighbour the matcher ranked higher, the college's own name steering the
// search, and the intent firing on a bare program question.
const fs = require("fs");
const { liftBlock } = require("./lib/lift_ts");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function block(label, fn) {
  try { fn(); } catch (e) { check(label + " — driver threw: " + (e && e.message), false); }
}

const FN = fs.readFileSync("chatbox/supabase/functions/cpl-chat/index.ts", "utf8");
const SQL = fs.readFileSync("chatbox/supabase_college_program_courses.sql", "utf8");

let M = null;
block("lift", () => {
  M = liftBlock(FN, "// ── The courses a program lists, at the one college asked",
    "// ── Prospective credit: the courses a held credential could count toward",
    ["asksProgramCourses", "programTerms", "titleCoverage", "buildProgramCoursesContext",
     "PROGRAM_COURSES_LISTED", "PROGRAM_COURSES_PER_LIST", "requirementLines", "fmtAmount", "courseKey", "fromCollege"]);
});

const MTSAC = "Mt. San Antonio College";
function row(title, award, ctl, size, course) {
  return Object.assign({ program_title: title, award, status: "Active", matched_via: "title+code",
    control_number: ctl, list_size: size, course_code: null, course_title: null, units: null,
    cid: null, course_college: null }, course || {});
}

block("1. intent", () => {
  check("a course question fires", M.asksProgramCourses("What courses are in the LVN program at Mt. San Antonio College?"));
  check("'what do I need to take' fires", M.asksProgramCourses("what do I need to take for welding at Cerritos"));
  check("a bare program question does not fire",
    !M.asksProgramCourses("Does Cerritos College have a welding program?"));
  check("credit toward a program fires (Sam, 2026-12-29)", M.asksProgramCourses("can i get credit for my emt for a paramedic program at moreno valley?"));
  check("a certificate toward a degree fires", M.asksProgramCourses("does my POST certificate count toward a degree at Chaffey"));
  check("a certificate the visitor holds is no program", !M.asksProgramCourses("who gives credit for a welding certificate at Cerritos"));
  check("a program with no word on credit does not fire", !M.asksProgramCourses("does Cerritos have a welding program"));
  check("'discourse' is not 'course'", !M.asksProgramCourses("discourse analysis at Pasadena"));
});

block("2. program terms drop ask words and the college's own name", () => {
  const t = M.programTerms(["classes", "need", "welding", "cerritos"], "Cerritos College");
  check("welding survives; classes, need and cerritos go", JSON.stringify(t) === '["welding"]', JSON.stringify(t));
  const t2 = M.programTerms(["list", "fire", "technology", "degree", "santa", "ana"], "Santa Ana College");
  check("fire technology survives; list, degree, santa, ana go",
    JSON.stringify(t2) === '["fire","technology"]', JSON.stringify(t2));
});

block("3. before the key is loaded, nothing about courses renders", () => {
  const rows = [row("Vocational Nursing", "Noncredit program", null, null)];
  check("all controls null -> empty block", M.buildProgramCoursesContext(MTSAC, rows, ["lvn"]) === "");
});

block("4. a known program with no list is an absence in the data, not of courses", () => {
  const ctx = M.buildProgramCoursesContext(MTSAC, [row("Vocational Nursing", "Noncredit program", "42916", 0)], ["lvn"]);
  check("says the catalog data carries no course list", /carries no course list for this program/.test(ctx), ctx);
  check("forbids 'has no courses'", /never say the program has no courses/.test(ctx), ctx);
});

block("5. the lists render with the rules that keep them honest", () => {
  const rows = [
    row("Nursing- Licensed Vocational Nurse (LVN) to Registered Nurse (RN) Option", "A.S. Degree", "08086", 27,
      { course_code: "ANAT 35", course_title: "Human Anatomy", units: 5, cid: "BIOL 110 B" }),
    row("Nursing- Licensed Vocational Nurse (LVN) to Registered Nurse (RN) Option", "A.S. Degree", "08086", 27,
      { course_code: "NURS 114", course_title: "Maternal-Newborn Nursing", units: 4.5 }),
    row("Kinesiology", "A.A. Degree", "11111", 1,
      { course_code: "MAT 12", course_title: "Statistics", units: 1, course_college: "Norco College" }),
  ];
  const ctx = M.buildProgramCoursesContext(MTSAC, rows, ["lvn", "kinesiology"]);
  check("a course line carries number, title, units and C-ID",
    ctx.includes("  - ANAT 35 — Human Anatomy (5 units) [C-ID BIOL 110 B]"), ctx);
  check("fractional and singular units read right",
    ctx.includes("(4.5 units)") && ctx.includes("(1 unit)"), ctx);
  check("a sister college's course names that college", ctx.includes("(a Norco College course)"), ctx);
  check("the list says how many it left out", /and 25 more course\(s\) the program lists/.test(ctx), ctx);
  check("the rules forbid 'required' and a unit total",
    /never call a course required and never add up the units/.test(ctx), ctx);
  // The S319 A/B: the old rule ("honors versions and alternatives appear side by
  // side") came back as "side by side rather than as substitutes you'd choose
  // between", which tells a student to take ENGL C1000 and C1000H both.
  check("a credential counts only by the program's own list, and a miss is said first (EMT and Paramedic, 2026-12-29)",
    /counts toward a program only where that program's list below holds a course the credential earns/.test(ctx) && /When it holds none, say so first/.test(ctx) && /Never say such credit maps onto, applies to or counts toward the program/.test(ctx), ctx);
  check("what a program asks for at entry is the college's to say", /does not show what a program asks for at entry/.test(ctx), ctx);
  check("the rules say a student takes one course of each honors pair",
    /a student takes one course of each honors pair/.test(ctx), ctx);
  check("the rules route alternatives to the catalog or a counselor",
    /look like alternatives, say the catalog or a counselor confirms which ones count/.test(ctx), ctx);
  check("the block says catalog data and its date, never COCI",
    /catalog data, as of July 2026/.test(ctx) && !/COCI/.test(ctx), ctx);
});

block("6. the visitor's words outrank the matcher's loose order inside one college", () => {
  // search_college_programs order at Mt. SAC for "lvn vocational nursing" (live, 2026-10-02):
  // LVN-to-RN 1, CNA 2, RN Generic 3, LPT-to-RN 4, Vocational Nursing 5.
  const order = ["Nursing- Licensed Vocational Nurse (LVN) to Registered Nurse (RN) Option",
    "Certified Nursing and Acute Care Nursing Assistant", "Nursing - Registered Nursing (RN) Generic Option",
    "Nursing- Licensed Psychiatric Technician (LPT) to Registered Nurse (RN) Option", "Vocational Nursing"];
  const rows = order.map((t, i) => row(t, "x", String(100 + i), 1, { course_code: "C " + i, course_title: "T" }));
  const terms = ["lvn", "practical nursing", "vocational nursing"];
  const ctx = M.buildProgramCoursesContext(MTSAC, rows, terms);
  const shown = ctx.split("\n").filter((l) => l.startsWith("### ")).map((l) => l.slice(4));
  check("Vocational Nursing is listed among the first three",
    shown.some((s) => s.startsWith("Vocational Nursing")), JSON.stringify(shown));
  check("exactly three lists, the rest named", shown.length === M.PROGRAM_COURSES_LISTED
    && /Other matching programs at Mt\. San Antonio College/.test(ctx), JSON.stringify(shown));
  check("a term matches at a word start only ('nurs' in 'nursery' is no 'lvn')",
    M.titleCoverage("Nursery Management", ["lvn", "vocational nursing"]) === 0);
});

block("7. the SQL reuses the one program matcher", () => {
  check("college_program_courses calls search_college_programs",
    /from public\.search_college_programs\(search_terms, p_college, 40\)/.test(SQL));
  check("no definer function (reads as the caller)", !/security definer/i.test(SQL));
  check("a null control yields a null list_size",
    /case when l\.control_number is null then null else l\.n::integer end as list_size/.test(SQL));
});

block("8. wired in the handler behind the intent and one college", () => {
  check("the handler calls the route only for one college and a course question",
    /if \(singleProfile\?\.college && asksProgramCourses\(routeText\)\)/.test(FN));
  check("the block appends to the program context",
    /programsContext \+= buildProgramCoursesContext\(/.test(FN));
});

// Sam, open-asks sheet 29 card 4 (2026-10-04, "yes"): a program whose record
// passed all four checks renders as CATALOG REQUIREMENTS, and Sierra may say
// required and give the total the catalog prints. Every other program keeps
// "lists". The records are the harvest's own files, rendered for real here.
const RECDIR = "kb/program_requirements_pilot/records/";
function recOf(key) {
  const d = JSON.parse(fs.readFileSync(RECDIR + key + ".json", "utf8"));
  const src = JSON.parse(fs.readFileSync(d.source_file, "utf8"));
  const p = d.record.program;
  return { d, src, rec: { control_number: d.control_number, catalog_year: src.catalog_year, measure: p.measure,
    total_min: (p.total_units || {}).min, total_max: (p.total_units || {}).max, record: d.record } };
}
function rowsOf(src, ctl) {
  return src.closed_list.map((c) => row(src.title, src.award, ctl, src.closed_list.length,
    { course_code: c.code, course_title: c.title, units: c.units }));
}

block("10. a checked record renders the catalog's rules, and only for its own program", () => {
  const { d, src, rec } = recOf("cerritos_42158");          // Ironworker: an option group, a range total
  const other = row("Welding Technology", "A.S. Degree", "99999", 1, { course_code: "WELD 100", course_title: "Welding I", units: 3 });
  const rows = rowsOf(src, d.control_number).concat([other]);
  const ctx = M.buildProgramCoursesContext("Cerritos College", rows, ["ironworkers", "welding"],
    new Map([[d.control_number, rec]]));
  check("the checked program is marked, naming the catalog and its year",
    ctx.includes("CATALOG REQUIREMENTS, from Cerritos College's 2026-2027 catalog"), ctx);
  check("the option group renders once, as one choice among its options",
    (ctx.match(/Complete ONE of these 2 options \(Reinforcing or Structural option\)/g) || []).length === 1
    && (ctx.match(/Option 2: Structural Program/g) || []).length === 1, ctx);
  check("the total is the one the catalog prints, as a range",
    ctx.includes("Program total, as the catalog prints it: 34-38 units."), ctx);
  check("the rule permits 'required' and the printed total for the marked program only",
    /A program marked CATALOG REQUIREMENTS/.test(ctx) && /never add units up yourself/.test(ctx), ctx);
  check("every other program keeps 'lists'",
    /Every other program below only LISTS its courses/.test(ctx) && ctx.includes("  - WELD 100 — Welding I (3 units)"), ctx);
  check("a course in the record carries its title from the state list",
    /IWAP 40\.07 — \S/.test(ctx), ctx);
});

block("11. without a checked record, nothing changes", () => {
  const { d, src } = recOf("cerritos_42158");
  const ctx = M.buildProgramCoursesContext("Cerritos College", rowsOf(src, d.control_number), ["ironworkers"]);
  check("no marker", !/CATALOG REQUIREMENTS/.test(ctx), ctx);
  check("the old rule stands word for word",
    /never call a course required and never add up the units/.test(ctx), ctx);
  const elsewhere = M.buildProgramCoursesContext("Cerritos College", rowsOf(src, d.control_number), ["ironworkers"],
    new Map([["00000", recOf("cerritos_42158").rec]]));
  check("a record for a program not shown marks nothing", !/CATALOG REQUIREMENTS/.test(elsewhere), elsewhere);
});

block("12. the record's own shapes read right", () => {
  const { rec } = recOf("mtsac_42916");                    // Vocational Nursing: the catalog prints no total
  check("no printed total says so and forbids adding one",
    /The catalog prints no program total\. Say so; never add one up\./.test(M.requirementLines(rec, new Map())));
  // Record shape 5 (Sam, Open Asks Sheet 78 card 2): the page prints the degree total with general
  // education and no major total (Palo Verde Automotive Technology A.S.: Total 64 - 68, CalGETC 34 - 38).
  const degRec = { ...rec, measure: "units", total_min: null, total_max: null,
    record: { ...rec.record, program: { ...rec.record.program, measure: "units", total_units: { min: null, max: null },
      degree_total: { min: 64, max: 68 }, ge_units: { min: 34, max: 38 }, ge_pattern: "CalGETC" } } };
  const degLines = M.requirementLines(degRec, new Map());
  check("a degree total printed with general education is named, both figures as printed",
    /The catalog prints no major total\. It prints the degree total with general education: 64-68 units, of which general education is 34-38 units\. Say so; never add up a major total\./.test(degLines), degLines);
  check("and it never reads as a page with no total", !/no program total/.test(degLines), degLines);
  const pub = recOf("cerritos_45549").rec;                  // Public Health: choose blocks, alternatives
  const lines = M.requirementLines(pub, new Map([["HO102", "Introduction to Public Health"]]));
  check("a choose block carries the catalog's words and the rule",
    lines.includes("List A (Select one course for 4-5 units) [choose 1 course; the catalog prints 4-5 units]"), lines);
  check("alternatives join with 'or' and carry their own titles",
    lines.includes("or HO 102 — Introduction to Public Health"), lines);
  check("hours read as hours", M.fmtAmount(136, 136, "hours") === "136 hours");
  check("a course number matches across spacing", M.courseKey("ANAT 10A") === M.courseKey("anat-10a"));
});

block("13. Sierra reads complete records only, by her own filter", () => {
  // Since Sam's Open Asks Sheet 67 (2026-10-12) the table's public read shows every row, each
  // unchecked one marked on the pages, so Sierra's own filter below is the one thing keeping
  // an incomplete record out of her answers. Since Sheet 95 card 2 (2026-10-18) complete means
  // the record passes the three machine checks (program_record_machine_pass, written as filters
  // on the checks column because the anon key cannot call the function), for an Active program.
  const RSQL = fs.readFileSync("chatbox/supabase_program_requirement_records.sql", "utf8");
  check("the public read policy shows every row (Sheet 67), so the filter below carries the gate",
    /for select to anon, authenticated using \(true\)/.test(RSQL));
  check("index.ts asks for rows passing the three machine checks, by college and control number",
    /\.from\("program_requirement_records"\)[\s\S]{0,300}\.eq\("college", college\)\s*\.eq\("checks->>coverage", "true"\)\.eq\("checks->>invented", "true"\)\.in\("checks->>arithmetic", \["equal", "unstated"\]\)\s*\.in\("control_number", controls\)/.test(FN));
  const VSQL = fs.readFileSync("chatbox/supabase_program_record_verdicts.sql", "utf8");
  check("the filter is the machine-pass function's own three tests",
    /coverage', ''\) = 'true'/.test(VSQL) && /invented', ''\) = 'true'/.test(VSQL)
    && /arithmetic', ''\) in \('equal', 'unstated'\)/.test(VSQL));
  // The gate's statuses are the harvest's (STATUS_FILTER in kb/_program_requirements_college.py:
  // Active, Active - Teachout Only, Approved). COCI marks most credit programs Approved; the first
  // A/B of this change (run 39142613772, 2026-10-18) gated on Active alone and dropped Mt. SAC's
  // complete LVN-to-RN record, so smoke 7l lost the catalog year.
  check("a complete record speaks for a live program only",
    /const checked = \(g: any\) => !!\(recs && g\.control && recs\.get\(String\(g\.control\)\) && liveProgram\(g\.status\)\);/.test(FN));
  const gate = /const liveProgram = \(s: any\) => (.+);\n/.exec(FN);
  const liveProgram = gate ? new Function("s", "return " + gate[1] + ";") : null;
  check("the gate admits Approved, Active and Active - Teachout Only, a missing status, and refuses Inactive",
    !!liveProgram && liveProgram("Approved") && liveProgram("Active") && liveProgram("Active - Teachout Only")
    && liveProgram(undefined) && liveProgram(null) && !liveProgram("Inactive") && !liveProgram("Proposed"));
  const HARVEST = fs.readFileSync("kb/_program_requirements_college.py", "utf8");
  check("those are the statuses the harvest reads (STATUS_FILTER)",
    /STATUS_FILTER = "or=\(status\.like\.Active\*,status\.eq\.Approved\)"/.test(HARVEST));
  check("the block says the record was read from the catalog and checked against the state's file",
    /read from the catalog and checked against the state's Program Course File/.test(FN));
  check("the handler passes the records into the block",
    /fetchCheckedRequirements\(singleProfile\.college, listRows, sb\),/.test(FN)
    && /const plain = settled && reqs \? new Map\(.*\) : reqs;/.test(FN)
    && /singleProfile\.college, listRows, expandWithSynonyms\(asked\), plain as any, named,\s+fromCollege\(/.test(FN));
  const { execFileSync } = require("child_process");
  let out = "";
  try { out = execFileSync("python3", ["kb/_program_requirements_load.py", "--check"], { encoding: "utf8" }); }
  catch (e) { out = String(e.stdout || e.message); }
  // Sam loaded Irvine Valley 10265 and Santa Monica 43767 on open-asks sheet 47 card 8 (2026-10-07):
  // 22 records, the pilot's 20 checked and the two unchecked until he reads them.
  check("the committed load matches the record files", /current \(22 records\)/.test(out), out);
  const LOAD = fs.readFileSync("kb/receipts/program_requirement_records_load_2026-10-04.sql", "utf8");
  check("the 20 pilot records load checked, the two map programs unchecked", /\(22 records, 20 checked\)/.test(LOAD));
});

block("9. smoke mode 7l asks what index.ts would build", () => {
  const SMOKE = fs.readFileSync("chatbox/smoke_test.sh", "utf8");
  const V = liftBlock(FN, "const TOPIC_SYNONYMS", "// ── Topic-based exhibit search",
    ["extractTopicKeywords", "expandWithSynonyms"]);
  const college = (SMOKE.match(/^PL_COLLEGE='([^']+)'/m) || [])[1];
  const q = (SMOKE.match(/^PL_QUESTION='([^']+)'/m) || [])[1];
  const terms = (SMOKE.match(/^PL_TERMS='([^']+)'/m) || [])[1];
  check("7l pins its college, question and terms", !!college && !!q && !!terms);
  if (!college || !q || !terms) return;
  check("the 7l question names the 7l college", q.includes(college));
  check("the 7l question fires the course intent", M.asksProgramCourses(q));
  const derived = V.expandWithSynonyms(M.programTerms(V.extractTopicKeywords(q), college));
  check("⭐ PL_TERMS is what index.ts builds for the 7l question",
    JSON.stringify(derived) === JSON.stringify(JSON.parse(terms)),
    "index.ts builds " + JSON.stringify(derived) + " — re-derive the smoke literal");
  check("index.ts reads 8 programs and PROGRAM_COURSES_PER_LIST courses",
    /program_limit: 8,\s*course_limit: PROGRAM_COURSES_PER_LIST,/.test(FN) && M.PROGRAM_COURSES_PER_LIST === 40);
  const CODE = SMOKE.split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
  check("7l calls the RPC with the same limits", /"program_limit":8,"course_limit":40/.test(CODE));
  check("7l asks the question of the function", /run "7l program course list/.test(CODE));
  check("7l asserts a course outside nursing, by number", /7l ⭐ names a course the LVN-to-RN program lists outside nursing/.test(CODE));
});

// S327: the ROEP display facts (kb/_build_roep_display.py) ride the checked
// record. Sierra quotes them and computes nothing; the page reads the same build
// from cpl_pathways_roep_data.js, so these checks render the page's own file.
global.window = global.window || {};
require("../cpl_pathways_roep_data.js");
const ROEP = global.window.CPL_PATHWAYS_ROEP;
function withDisplay(key) {
  const x = recOf(key);
  const p = ROEP.programs.find((q) => q.key === key);
  return Object.assign({}, x, { rec: Object.assign({}, x.rec, { display: p.display }), p });
}

block("14. the display facts render on a checked program, quoted, never recomputed", () => {
  const { d, src, rec, p } = withDisplay("cerritos_42158");
  const ctx = M.buildProgramCoursesContext("Cerritos College", rowsOf(src, d.control_number), ["ironworkers"],
    new Map([[d.control_number, rec]]));
  check("a course with CPL here names its credential on its own line",
    /IWAP 40\.07 — [^\n]*\(4 units\) \[CPL here: FIW Orientation[;\]]/.test(ctx), ctx);
  // S746: 38, MAP's live view carrying the apprenticeship period credentials to every IWAP course.
  check("the figure is the page's: up to 38 of the 34-38 units the catalog prints",
    p.display.figure.up_to === 38
    && ctx.includes("CPL figure: up to 38 units of the 34-38 units the catalog prints can be met through CPL Cerritos College has articulated"), ctx);
  check("the recommended-path figure reads TBA while no map is read",
    ctx.includes("Recommended-path figure: TBA. No pathway map has been read for this program."), ctx);
  check("the map line says no map was found", /Term-by-term map: no term-by-term program map found/.test(ctx), ctx);
  // S340: a read map (Santa Monica's Barbering) has its own line.
  const smc = ROEP.programs.find((q) => q.key === "smc_43767");
  const readRec = Object.assign({}, rec, { display: Object.assign({}, p.display, { map: smc.display.map, figure: smc.display.figure }) });
  const rctx0 = M.buildProgramCoursesContext("Cerritos College", rowsOf(src, d.control_number), ["ironworkers"],
    new Map([[d.control_number, readRec]]));
  check("a read map says the harvest read it, with its host",
    rctx0.includes("Term-by-term map: the harvest has read the college's term-by-term map for this program (www.smc.edu)."), rctx0);
  // Sheet 47 card 9: a read map gives the figure along it, quoted from the build, never TBA.
  check("a read map gives the figure along it, never TBA",
    smc.display.figure.path > 0 && rctx0.includes("Figure along the college's map: " + smc.display.figure.path + " units of the 34-38 units the catalog prints can be met through CPL Cerritos College has articulated, taking the course the map names inside a choice")
    && !/Recommended-path figure: TBA/.test(rctx0), rctx0);
  check("the rules name the three kinds and keep the leads leads",
    /marked "CPL here" is credit for prior learning Cerritos College has articulated/.test(ctx)
    && /never say a learner will receive that credit at Cerritos College/.test(ctx)
    && /Give the figure as the line states it; never compute another/.test(ctx), ctx);
  check("a reader's working note never reaches Sierra", !/Reader's note|URL slug reads/.test(ctx), ctx);

  const rv = withDisplay("riverside_31456");
  const rctx = M.buildProgramCoursesContext("Riverside City College", rowsOf(rv.src, rv.d.control_number), ["justice"],
    new Map([[rv.d.control_number, rv.rec]]));
  // S332: ADJ-3's identity is now C-ID AJ 120 (the live CCR), so its leads span every college
  // on that C-ID; Norco's Criminal Law (the S327 pin) is fifth of five, past the four shown.
  check("a could-adopt lead names the credential and the college that articulated it",
    /ADJ-3 — [^\n]*could adopt: Basic Correctional Officer Academy at Bakersfield College, /.test(rctx), rctx);

  const mi = withDisplay("miramar_41496");
  const mctx = M.buildProgramCoursesContext("San Diego Miramar College", rowsOf(mi.src, mi.d.control_number), ["business"],
    new Map([[mi.d.control_number, mi.rec]]));
  // Sam, 2026-12-30: "I don't think we want the students viewing all the notes on what does and doesn't match up...but we
  // do want the citrus folks to see it."
  const forCollege = (r, terms) => M.buildProgramCoursesContext("San Diego Miramar College", rowsOf(r.src, r.d.control_number), terms,
    new Map([[r.d.control_number, r.rec]]), undefined, true);
  const mcol = forCollege(mi, ["business"]);
  check("⭐ a student's lists carry no note on what a college has yet to match, and no word of one", !/to reconcile/.test(mctx)
    && /the catalog's version stands\. Answer from the catalog's version and leave any difference out\./.test(mctx), mctx);
  check("⭐ a visitor from a college has the notes, and the rule that says when to tell one",
    /This visitor works at a college: when they ask about a course that a line marked "to reconcile" touches, tell them what the line says\./.test(mcol), mcol);
  check("a catalog and state-file difference is the college's to reconcile",
    mcol.includes("Catalog and state file differ (San Diego Miramar College's to reconcile): The state's Program Course File lists ECON 120"), mcol);

  // S335: a MAP articulation that names a second course is the college's too, under its own name.
  const en = withDisplay("miramar_35030");
  const ectx = forCollege(en, ["entrepreneurship"]);
  check("⭐ a second course MAP names stays out of a student's lists too", !/MAP names a second course|to reconcile/.test(
    M.buildProgramCoursesContext("San Diego Miramar College", rowsOf(en.src, en.d.control_number), ["entrepreneurship"], new Map([[en.d.control_number, en.rec]]))));
  check("a second course MAP names is labeled as that, never as a catalog difference",
    ectx.includes("MAP names a second course (San Diego Miramar College's to reconcile): MAP lists AUTO 156G")
    && !/Catalog and state file differ[^\n]*MAP lists AUTO 156G/.test(ectx), ectx);
});

block("14b. a visitor from a college is known by the audience they chose or by their own words", () => {
  const yes = (w, a) => M.fromCollege(a || null, w, "Citrus College");
  for (const w of ["I'm a counselor at Citrus. Which courses does Cal-GETC list?", "As the articulation officer, I want to check BIOL 105",
    "We are faculty in the nursing department", "I\u2019m the CPL coordinator", "I am a full-time welding instructor", "I teach welding at Citrus",
    "I work at Citrus College in the records office", "does our catalog match the state's list for BIOL 105?"])
    check("a college: " + w, yes(w));
  for (const w of ["What courses are in Cal-GETC at Citrus College?", "I work at Walmart and want to go to Citrus College", "I am a student and my counselor sent me here",
    "I'm talking to a counselor tomorrow", "I work full time and go to Citrus", "my catalog says BIOL 105", "I want to be a dean", "I'm studying to be an instructor", ""])
    check("not a college: " + w, !yes(w));
  check("the audience a visitor chose settles it", yes("", "faculty") && yes("", "administrator") && !yes("", "student") && !yes("", "employer") && !yes("", "civic"));
  check("the live answer passes the visitor's words and audience", /fromCollege\(audienceKey, `\$\{trimmedQuery\}\. \$\{priorUserText\}`, singleProfile\.college\)/.test(FN));
});

block("15. without display facts the block is unchanged, and the read asks for them", () => {
  const { d, src, rec } = recOf("cerritos_42158");
  const ctx = M.buildProgramCoursesContext("Cerritos College", rowsOf(src, d.control_number), ["ironworkers"],
    new Map([[d.control_number, rec]]));
  check("no figure, no CPL rule", !/CPL figure|could adopt|CPL here/.test(ctx), ctx);
  check("fetchCheckedRequirements selects display",
    /\.select\("control_number,catalog_year,source_url,measure,total_min,total_max,record,display"\)/.test(FN));
  const SMOKE = fs.readFileSync("chatbox/smoke_test.sh", "utf8");
  check("smoke 7t holds the answer to the page's figure",
    /run "7t CPL on a checked program/.test(SMOKE) && /answer_must_match "\(\^\|\[\^0-9\.–-\]\)\$\{WHOLE_FROM:\+[^\n]*?\}\$\(printf '%s' "\$\{EXPECT_UP_TO[^\n]*\(\[\^0-9\.\]\|\$\)"/.test(SMOKE));
  // COBIx on #4468: the figure stands alone, so a longer number ("138") or a range does not satisfy it, but for
  // the catalog's own range where the figure reaches its top (tests/smoke_answer_checks.test.js runs both).
  // S788: the figure comes from the page's data file, never a typed-in number (31.5 went stale at S746's 38).
  check("smoke 7t reads its figure from cpl_pathways_roep_data.js and types none in",
    /ROEP_JS="\$\(dirname "\$0"\)\/\.\.\/cpl_pathways_roep_data\.js"/.test(SMOKE) && !/"up_to":"3\d\.\d"/.test(SMOKE));
});

// S341: a read map places each course in a term; Sierra names the term as the map prints it.
// Santa Monica's Barbering A.S. joined the live records on Sam's go (sheet 47 card 8).
block("16. a read map names each course's term, and only a placed course gets one", () => {
  const d = JSON.parse(fs.readFileSync(RECDIR + "smc_43767.json", "utf8"));
  const src = JSON.parse(fs.readFileSync(d.source_file, "utf8"));
  const prog = d.record.program;
  const p = ROEP.programs.find((q) => q.key === "smc_43767");
  check("the page's build reads Santa Monica's map", p && p.display.map.status === "read");
  const rec = { control_number: d.control_number, catalog_year: src.catalog_year, measure: prog.measure,
    total_min: (prog.total_units || {}).min, total_max: (prog.total_units || {}).max, record: d.record, display: p.display };
  const ctx = M.buildProgramCoursesContext("Santa Monica College", rowsOf(src, d.control_number), ["barbering"],
    new Map([[d.control_number, rec]]));
  check("a required course names the term its map gives it",
    /COSM 77 — [^\n]*\{the college's map: Semester 2 \(First 8 weeks\)\}/.test(ctx), ctx);
  check("a course inside the map's Salon Experience choice names that choice's term",
    /COSM 95A — [^\n]*\{the college's map: Semester 2 \(Second 8 weeks\)\}/.test(ctx), ctx);
  // S880: both figures are the page file's own, so new credit at the college moves the page and Sierra together;
  // tests/roep_display_test.py pins the number and what it counts (sheet 47 card 9).
  const fig = p.display.figure;
  check("Santa Monica's figures are the page's: the most of the program, and the part along its map",
    fig.up_to > 0 && fig.path > 0 && ctx.includes("CPL figure: up to " + fig.up_to + " units of the 26.5 units the catalog prints")
    && ctx.includes("Figure along the college's map: " + fig.path + " units of the 26.5 units the catalog prints"), ctx);
  check("a course the map never names gets no term (COSM 49R)",
    /COSM 49R[^\n]*\n/.test(ctx) && !/COSM 49R[^\n]*the college's map/.test(ctx), ctx);
  check("the rule says to quote the map's term and never give one to an unplaced course",
    /a course's line names the term the college's map gives it/.test(ctx) && /never give it one/.test(ctx), ctx);
  const cer = withDisplay("cerritos_42158");
  const cctx = M.buildProgramCoursesContext("Cerritos College", rowsOf(cer.src, cer.d.control_number), ["ironworkers"],
    new Map([[cer.d.control_number, cer.rec]]));
  check("a program with no read map carries no term and no term rule",
    !/the college's map:/.test(cctx) && !/a course's line names the term/.test(cctx), cctx);
});

const failed = results.filter((r) => !r[1]);
for (const [name, ok, why] of results) console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !why ? "" : " — " + String(why).slice(0, 400)}`);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
