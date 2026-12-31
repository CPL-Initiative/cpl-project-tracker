// Does the credential a question names count toward the program it names? (Sam, 2026-12-29: "can i get credit for my emt for
// a paramedic program at moreno valley?")
//
// Told the rule in words, Sierra still gave the EMT a Paramedic License's credit, live, at 22:55Z that day: her search reads
// emt as paramedic, so the license's exhibits stood in front of her. The answer is now worked out in code and handed to her.
// This file runs that code on Moreno Valley's live rows and guards the ways it could go wrong: a neighbor's credit handed
// over, a "none" from a read that failed or was cut short, a certification mistaken for its sibling (A+ for Security+), and
// a short name the page knows and she does not.
const fs = require("fs");
const { liftBlock } = require("./lib/lift_ts");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
async function block(label, fn) {
  try { await fn(); } catch (e) { check(label + " — driver threw: " + (e && e.message), false); }
}
const FN = fs.readFileSync("chatbox/supabase/functions/cpl-chat/index.ts", "utf8");
let M = null;

// The four Moreno Valley exhibits that name an EMT or a paramedic, and who lists what, as read 2026-12-29.
const MVC = "Moreno Valley College";
const PARA = ["EMS 60", "EMS 61", "EMS 62", "EMS 63", "EMS 70", "EMS 71", "EMS 80", "EMS 81", "EMS 82", "EMS 83", "EMS 91"];
const EXHIBITS = [
  { exhibit_title: "Paramedic License 2V(EMS-60/91)", cpl_type: "Industry Certification", courses: PARA },
  { exhibit_title: "EMERGENCY MEDICAL TECHNICIAN (EMS-50/51)", cpl_type: "Industry Certification", courses: ["EMS 50", "EMS 51"] },
  { exhibit_title: "Paramedic NCTI (EMS-60/91)", cpl_type: "Industry Certification", courses: PARA },
  { exhibit_title: "RCOE Emergency Medical Technician (HS: RCOE)", cpl_type: "Credit By Exam", courses: ["EMS 50", "EMS 51"] },
].map((r) => Object.assign({ college: MVC }, r));
const PROGRAMS = [["30142", "Paramedic", "A.S. Degree", PARA], ["30143", "Paramedic", "Certificate of Achievement", PARA],
  ["30158", "Fire Technology", "A.S. Degree", ["EMS 50", "EMS 51", "FIT 1"]], ["30160", "Firefighter Academy", "A.S. Degree", ["EMS 50", "FIT 7"]]];
const TABLES = {
  chatbox_exhibits: EXHIBITS,
  coci_program_courses: [].concat(...PROGRAMS.map(([n, , , cs]) => cs.map((c) => ({ college: MVC, course_code: c.replace(" ", "-"), program_control_number: n })))),
  coci_college_programs: PROGRAMS.map(([n, t, a]) => ({ college: MVC, control_number: n, program_title: t, award: a, status: "Active" })),
};
// A stand-in for the database client: the same calls, answered from the rows above.
function client(tables, fails) {
  return { from: (name) => {
    let rows = (tables[name] || []).slice();
    const q = {
      select: () => q,
      eq: (k, v) => { rows = rows.filter((r) => r[k] === v); return q; },
      in: (k, vs) => { rows = rows.filter((r) => vs.includes(r[k])); return q; },
      or: (s) => {
        const likes = s.split(",").map((x) => { const m = x.match(/^(\w+)\.ilike\."(.*)"$/); return [m[1], new RegExp("^" + m[2].replace(/[.+]/g, "\\$&").replace(/%/g, ".*") + "$", "i")]; });
        rows = rows.filter((r) => likes.some(([k, l]) => l.test(r[k]))); return q;
      },
      limit: (n) => Promise.resolve(fails === name ? { data: null, error: { message: "down" } } : { data: rows.slice(0, n), error: null }),
    };
    return q;
  } };
}
const listRows = (which) => [].concat(...PROGRAMS.filter(([n]) => which.includes(n)).map(([n, t, a, cs]) => cs.map((c) => ({
  program_title: t, award: a, status: "Active", control_number: n, list_size: cs.length, course_code: c, course_title: "x", units: 3 }))));

(async () => {
  await block("lift", async () => {
    M = liftBlock(FN, "// ── The courses a program lists, at the one college asked", "// ── Prospective credit: the courses a held credential could count toward",
      ["asksProgramCourses", "creditCredentials", "namesCredential", "withoutCredentials", "creditKey", "fetchCredentialCheck",
       "buildCredentialCheck", "programsShown", "buildProgramCoursesContext", "CREDENTIAL_SHORT", "fetchCredentialStatewide",
       "buildCredentialStatewide", "namesFurther", "plainTitle", "precedentNote"]);
    // The distance helpers stand elsewhere in the file; the block above finds them by name.
    Object.assign(global, liftBlock(FN, "const REGION_NEIGHBORS", "// ── One college under the course list's two spellings (S343)",
      ["proximityBand", "proximityKm", "distanceText", "geoLabel"]));
  });

  await block("1. the credential, in the visitor's own words", async () => {
    const ask = (q, want) => { const got = M.creditCredentials(q); check(`"${q.slice(0, 70)}" names ${want || "nothing"}`, got.join(";") === want, JSON.stringify(got)); };
    ask("can i get credit for my emt for a paramedic program at moreno valley? I am looking at Paramedic (Certificate of Achievement, 30 to 60 units) at Moreno Valley College.", "emt");
    ask("Can i get credit toward the paramedic program for my emt", "emt");
    ask("I am an EMT. Can I get credit toward the paramedic program at Moreno Valley?", "emt");
    ask("does my POST certificate count toward a degree at Chaffey", "post");
    ask("i have a cna cert, does it count toward the nursing program at Golden West", "cna");
    ask("Can I apply my LVN license to the RN program at Mt. SAC", "lvn");
    ask("will CompTIA A+ count toward the cybersecurity degree at Coastline", "comptia a+");
    ask("I have a CompTIA A+ cert and want credit toward the IT degree at Coastline", "comptia a+");
    ask("credit for being a certified nursing assistant toward the LVN program", "nursing assistant");
    ask("can my ASE A1 certification count toward the automotive degree", "ase a1");
    ask("does my AP Biology score count toward the biology degree at Woodland", "ap biology");
    ask("can I get credit for a paramedic program at moreno valley", "");
    ask("how do I apply to the nursing program at Chaffey", "");
    ask("what courses are in the LVN program at Mt. San Antonio College?", "");
    ask("credit for my work experience toward the business degree at Cerritos", "");
    ask("Would military training count toward a degree at Chaffey", "");
  });

  await block("2. an exhibit's title names the credential, or it does not", async () => {
    const t = (title, c, want) => check(`${title} ${want ? "is" : "is not"} ${c}`, M.namesCredential(title, c) === want);
    t("EMERGENCY MEDICAL TECHNICIAN (EMS-50/51)", "emt", true);
    t("National Registry of Emergency Medical Technicians", "emt", true);
    t("Current EMT Certification or Paramedic License", "emt", true);
    t("Paramedic License 2V(EMS-60/91)", "emt", false);
    t("Kern County EMT-Paramedic Training Program", "emt", false);
    t("Advanced Emergency Medical Technician", "emt", false);
    t("EMT Certification", "emergency medical technician", true);
    t("CompTIA A+ (220-1101)", "comptia a+", true);
    t("CompTIA Security+", "comptia a+", false);
    t("Acute Care Nursing Assistant", "cna", false);
    t("Certified Nurse Assistant", "cna", true);
    t("Avid Post Production", "post", false);
    t("OSHA 10", "osha 30", false);
  });

  await block("3. an EMT toward Paramedic at Moreno Valley", async () => {
    const c = await M.fetchCredentialCheck(MVC, ["emt"], client(TABLES));
    const { shown } = M.programsShown(listRows(["30142", "30143", "30158"]), ["paramedic", "emergency", "medical"], ["paramedic"]);
    check("only the program asked about is shown", shown.map((g) => g.title).join() === "Paramedic,Paramedic", shown.map((g) => g.title).join());
    const s = M.buildCredentialCheck(c, shown, null);
    check("it earns EMS 50 and EMS 51", /EMT earns EMS 50, EMS 51 at Moreno Valley College/.test(s), s);
    check("neither award of Paramedic counts it", (s.match(/Paramedic, [^:]+: NONE of these courses is on its list, so the credit does NOT count toward it/g) || []).length === 2, s);
    check("the programs that do list them are named", /whose list holds one or more of them: Fire Technology; Firefighter Academy\./.test(s), s);
    check("no course of the Paramedic License is offered", !/EMS 6\d|EMS 7\d|EMS 8\d|EMS 91|Paramedic License/.test(s), s);
    check("another credential's credit is called another person's", /belongs to a person who holds that one/.test(s));
    check("she says it first", /Say in the first sentence that this credit does not count/.test(s));
  });

  await block("4. a credential that does count reads as one", async () => {
    const c = await M.fetchCredentialCheck(MVC, ["paramedic"], client(TABLES));
    const s = M.buildCredentialCheck(c, M.programsShown(listRows(["30143"]), ["paramedic"], ["paramedic"]).shown, null);
    check("the license counts toward Paramedic", /Paramedic, Certificate of Achievement: EMS 60, .* are on its list, so the credit COUNTS there/.test(s), s);
    check("nothing says it does not", !/does NOT count/.test(s) && !/first sentence that this credit does not/.test(s));
  });

  await block("5. a course only the catalog's record holds counts, an alternative included", async () => {
    const c = await M.fetchCredentialCheck(MVC, ["emt"], client(TABLES));
    const recs = new Map([["30143", { record: { blocks: [{ courses: [{ code: "EMS-60", alternatives: [{ code: "EMS-050" }] }] }] } }]]);
    const s = M.buildCredentialCheck(c, M.programsShown(listRows(["30143"]), [], ["paramedic"]).shown, recs);
    check("EMS 50 counts as the record's alternative", /EMS 50 is on its list, so the credit COUNTS there/.test(s), s);
  });

  // Berkeley City College's exhibit says ASL 052 and its programs list ASL 52 (COBIx on #5809): at 29 colleges one side pads.
  await block("5b. a leading zero on either side is the same course", async () => {
    const BCC = "Berkeley City College";
    for (const [ex, list] of [["ASL 052", "ASL 52"], ["ASL 52", "ASL 052"], ["ASL 052", "ASL-052"], ["BUS 010.1", "BUS 10.1"]]) {
      const tables = {
        chatbox_exhibits: [{ college: BCC, exhibit_title: "American Sign Language Proficiency", cpl_type: "Credit By Exam", courses: [ex] }],
        coci_program_courses: [{ college: BCC, course_code: list, program_control_number: "1" }, { college: BCC, course_code: "ASL 152", program_control_number: "2" }, { college: BCC, course_code: "BUS 101", program_control_number: "2" }],
        coci_college_programs: [{ college: BCC, control_number: "1", program_title: "American Sign Language", award: "A.A. Degree", status: "Active" }, { college: BCC, control_number: "2", program_title: "Business", award: "A.A. Degree", status: "Active" }],
      };
      const s = M.buildCredentialCheck(await M.fetchCredentialCheck(BCC, ["american sign language"], client(tables)),
        [{ title: "American Sign Language", award: "A.A. Degree", control: "1" }, { title: "Business", award: "A.A. Degree", control: "2" }], null);
      check(`exhibit ${ex}, list ${list}: it counts`, s.includes(`American Sign Language, A.A. Degree: ${ex} is on its list, so the credit COUNTS there`), s);
      check(`exhibit ${ex}: a longer number is another course`, /Business, A\.A\. Degree: NONE/.test(s), s);
    }
  });

  // Live, 2026-12-29: 2,253 of the 7,567 courses and areas colleges credit stand on no program list of theirs. Many are
  // general education areas, and others look renumbered (Woodland credits BIOL C1000, which no list of its programs holds).
  await block("5c. an area of general education, and a course under another number", async () => {
    const W = "Woodland Community College";
    const tables = {
      chatbox_exhibits: [{ college: W, exhibit_title: "AP Biology", cpl_type: "Standardized Exam", courses: ["BIOL C1000", "Cal-GETC Area 5B"] }, { college: W, exhibit_title: "AP Psychology", cpl_type: "Standardized Exam", courses: ["Local GE Area 4", "Elective Units"] }],
      coci_program_courses: [{ college: W, course_code: "BIOL 1", program_control_number: "1" }],
      coci_college_programs: [{ college: W, control_number: "1", program_title: "Biology", award: "A.S. Degree", status: "Active" }],
    };
    const shown = [{ title: "Biology", award: "A.S. Degree", control: "1" }];
    const s = M.buildCredentialCheck(await M.fetchCredentialCheck(W, ["ap biology"], client(tables)), shown, null);
    check("a course on no list here is not settled", /could not be checked \(no program list at Woodland Community College holds BIOL C1000/.test(s) && !/NONE of these|does NOT count/.test(s), s);
    check("the area is general education credit", /also earns general education or elective credit there: Cal-GETC Area 5B/.test(s), s);
    const g = M.buildCredentialCheck(await M.fetchCredentialCheck(W, ["ap psychology"], client(tables)), shown, null);
    check("areas alone read as general education", /AP PSYCHOLOGY at Woodland/.test(g) && /It earns general education or elective credit there: Local GE Area 4, Elective Units/.test(g) && !/no exhibit|NONE of these/.test(g), g);
  });

  await block("6. no answer is never a none", async () => {
    check("exhibits unread: no block", await M.fetchCredentialCheck(MVC, ["emt"], client(TABLES, "chatbox_exhibits")) === null);
    check("lists unread: no block", await M.fetchCredentialCheck(MVC, ["emt"], client(TABLES, "coci_program_courses")) === null);
    check("no check, no text", M.buildCredentialCheck(null, [], null) === "");
    const many = Object.assign({}, TABLES, { coci_program_courses: Array.from({ length: 1000 }, (_, i) => ({ college: MVC, course_code: "EMS 50", program_control_number: "9" + i })) });
    const cut = M.buildCredentialCheck(await M.fetchCredentialCheck(MVC, ["emt"], client(many)), M.programsShown(listRows(["30143"]), [], ["paramedic"]).shown, null);
    check("a read at its limit says it could not be checked", /could not be checked/.test(cut) && !/NONE/.test(cut), cut);
    const nobody = M.buildCredentialCheck(await M.fetchCredentialCheck(MVC, ["comptia a+"], client(TABLES)), [], null);
    check("no exhibit is not a refusal", /COMPTIA A\+: no exhibit at Moreno Valley College names it/.test(nobody) && /That is not a refusal/.test(nobody), nobody);
  });

  await block("7. codes", async () => {
    check("EMS-050 is EMS 50", M.creditKey("EMS-050") === M.creditKey("EMS 50"));
    check("BUS 10.1 is not BUS 101", M.creditKey("BUS 10.1") !== M.creditKey("BUS 101"));
    check("the program is looked up without the credential's word", !/emt/i.test(M.withoutCredentials("credit for my EMT for a paramedic program", ["emt"])));
  });

  await block("8. an application is not credit", async () => {
    check("applying to a program does not fire", !M.asksProgramCourses("how do I apply to the nursing program at Chaffey"));
    check("applying a license to a program does", M.asksProgramCourses("can I apply my LVN license to the RN program at Mt. SAC"));
    check("credit toward a program I apply to does", M.asksProgramCourses("if I apply to the nursing program will I get credit for the degree"));
  });

  await block("9. she reads it last, and only the visitor's own exhibits", async () => {
    check("the check closes the prompt", FN.includes("${audienceRule}${teamGuidance}${credentialCheck}`;"));
    check("it is passed in", /libraryContext, faqContext, credentialCheck\);/.test(FN));
    check("the college's exhibits are the credential's own", /named\.length \? named : allAtCollege/.test(FN));
    check("other credentials' marks leave the list", /display: null/.test(FN));
  });

  await block("10. the page and Sierra know the same short names", async () => {
    const page = fs.readFileSync("cpl_pathways_frame.js", "utf8").match(/var SHORT = (\{[\s\S]*?\});/);
    const theirs = new Function("return " + page[1])();
    for (const k of Object.keys(M.CREDENTIAL_SHORT)) check(`${k} reads alike`, JSON.stringify(theirs[k]) === JSON.stringify(M.CREDENTIAL_SHORT[k]), JSON.stringify(theirs[k]));
    check("each credential the page shortens is here", ["emt", "aemt", "cna", "lvn", "rn", "hha", "rda", "cpr", "cdl", "post", "hvac", "ece"].every((k) => theirs[k] && M.CREDENTIAL_SHORT[k]));
  });

  // "I have a CNA certificate, which courses near me could I ask credit for?" names no college. What one has already approved is
  // the precedent, and the live answer of 2026-12-30 left out the only one (Chaffey's NURVN 414).
  await block("11. no one college asked: the credit already approved across the state", async () => {
    const OC = "I have a cna cert and I want to go to a college in orange county. What CNA courses at the colleges match LVN courses so I can ask for credit?";
    const geo = new Map([["Chaffey College", { county: "San Bernardino", region: "Inland Empire" }], ["Mission College", { county: "Santa Clara", region: "Bay Area" }],
      ["Los Angeles Pierce College", { county: "Los Angeles", region: "Los Angeles" }], ["Lemoore College", { county: "Kings", region: "Central Valley" }]]);
    const near = { county: "Orange", region: "Orange County", label: "Orange County" };
    const rows = [["Mission College", "HS Credit by Exam - Nursing Assistant Fundamentals", "Credit By Exam", ["HOC 019A"]],
      ["Chaffey College", "Acute Care Nursing Assistant: Vocational Nursing Foundations", "Credit By Exam", ["NURVN 414"]],
      ["Los Angeles Pierce College", "Certified Nursing Assistant (CNA)", "Industry Certification", ["LACCD GE Area 7"]],
      ["Lemoore College", "LC Faculty: Pat Example. CNA end of course", "Credit By Exam", ["HS 061"]],
      ["Chaffey College", "Emergency Medical Technician", "Industry Certification", ["EMT 1"]]]
      .map(([college, exhibit_title, cpl_type, courses]) => ({ college, exhibit_title, cpl_type, courses }));
    const db = (r, fails) => client({ chatbox_exhibits: r }, fails);
    check("the question names the credential", M.creditCredentials(OC).join() === "cna", M.creditCredentials(OC).join());
    const got = await M.fetchCredentialStatewide(["cna"], near, geo, db(rows));
    const text = M.buildCredentialStatewide(got, near, geo);
    check("who gives a CNA credit, and who gives it one step on", got.own.length === 3 && got.further.map((r) => r.college).join() === "Chaffey College", JSON.stringify(got.own.map((r) => r.college)));
    const list = text.split("NAME THIS ONE")[1].split("\n").slice(1).join("\n"), own = list.split("FURTHER credential")[0], further = list.split("FURTHER credential")[1] || "";
    check("a course for it: the colleges and their courses", /2 colleges give a course for it:/.test(own) && /Mission College[^\n]*: HOC 019A/.test(own) && /Lemoore College[^\n]*: HS 061/.test(own), text);
    check("the acute care credit is named, for those who hold it", /Chaffey College \(San Bernardino County, Inland Empire[^)]*\): NURVN 414 \(Acute Care Nursing Assistant/.test(further) && !/Chaffey/.test(own), text);
    check("general education credit stands apart", /General education or elective credit only, no course:\n  - Los Angeles Pierce College[^\n]*LACCD GE Area 7/.test(text), text);
    check("a teacher's name in a title is never passed on", !/Pat Example|LC Faculty/.test(text) && M.plainTitle("Ms. Example, Medical Terminology") === "" && M.plainTitle("AP Art History") === "AP Art History", text);
    check("another credential's exhibit stays out", !/EMT 1/.test(text));
    check("the one to name is the nearest, with who it is for", /NAME THIS ONE, in one sentence after the courses: Chaffey College \(San Bernardino County[^)]*\) has already approved NURVN 414 for people who hold the further credential Acute Care Nursing Assistant: Vocational Nursing Foundations, a step past CNA\./.test(text), text);
    // Said only among the instructions, the sentence was passed over in two live answers of two (December 30, 2026).
    const note = M.precedentNote(got, near, geo);
    check("the same sentence stands beside the question", /^\n\n\(COBI's records, to include in one sentence after the courses to ask about: Chaffey College \(San Bernardino County[^)]*\) has already approved NURVN 414 for people who hold the further credential/.test(note) && note.length < 420, note);
    check("nothing on record: no note", M.precedentNote(null, near, geo) === "" && M.precedentNote({ credentials: ["cna"], own: [], further: [], whole: true }, near, geo) === "");
    check("it goes with the question to the model, and the log keeps the question alone", /messages: \[\.\.\.convo, \{ role: "user", content: trimmedQuery \+ precedentNote\(statewideCredit, askedGeo, geoMap\) \}\]/.test(FN) && (FN.match(/precedentNote\(/g) || []).length === 2);
    check("the precedent has one place: the prospective block, or last where that block is empty", /if \(extras && extras\.settled\) \{\s*out \+= extras\.settled;\s*\} else if \(extras && extras\.recs/.test(FN)
      && /settled: buildCredentialStatewide\(statewideCredit, askedGeo, geoMap\) \}\);/.test(FN) && /if \(statewideCredit && !prospectiveContext\) credentialCheck = buildCredentialStatewide\(/.test(FN));
    check("POST's other words are another thing, not a further credential", !M.namesFurther("Post Production Certificate", "post") && !M.namesFurther("Post-Secondary Teaching", "post certificate") && M.namesFurther("Advanced EMT", "emt") && M.namesFurther("Acute Care Nursing Assistant", "cna"));
    const two = await M.fetchCredentialStatewide(["cna", "emt"], near, geo, db(rows));
    check("two credentials, two reads, each college once", two.own.length === 4 && two.whole === true && /for \(const r of rows\)/.test(FN) && /credentials\.slice\(0, 3\)\.map/.test(FN), JSON.stringify(two.own.map((r) => r.college)));
    const anywhere = M.buildCredentialStatewide(await M.fetchCredentialStatewide(["cna"], null, geo, db(rows)), null, geo);
    check("no place asked: the visitor's own credential comes first", /NAME THIS ONE[^\n]*: Lemoore College \(Kings County[^)]*\) has already approved HS 061 for people who hold CNA\./.test(anywhere), anywhere);
    const only = M.buildCredentialStatewide(await M.fetchCredentialStatewide(["cna"], near, geo, db(rows.filter((r) => /Pierce/.test(r.college)))), near, geo);
    check("general education credit alone is named as that", /NAME THIS ONE[^\n]*: Los Angeles Pierce College[^\n]* has already approved general education credit \(LACCD GE Area 7\), and no course, for people who hold CNA\./.test(only), only);
    check("the courses lead, then the precedent", /in one sentence after the courses/.test(text) && /Never say that no college has done it/.test(text) && /not a refusal/.test(text), text);
    const emt = ["A", "B", "C"].map((x) => ({ college: x + " College", exhibit_title: "EMT Certification", cpl_type: "Industry Certification", courses: ["EMS 1"] }))
      .concat({ college: "D College", exhibit_title: "Advanced EMT", cpl_type: "Industry Certification", courses: ["EMS 9"] });
    const three = M.buildCredentialStatewide(await M.fetchCredentialStatewide(["emt"], null, null, db(emt)), null, null);
    check("three colleges give it: the further one is left out", /3 colleges give a course for it/.test(three) && !/FURTHER|EMS 9/.test(three), three);
    check("no place asked, none named", !/nearest/.test(three.split("PRECEDENT ON RECORD")[1].split("\n")[0]), three);
    const many = Array.from({ length: 1000 }, (_, i) => ({ college: "College " + (i % 7), exhibit_title: "EMT", cpl_type: "Industry Certification", courses: ["EMS 1"] }));
    check("a read at its limit says at least", /At least 7 colleges give/.test(M.buildCredentialStatewide(await M.fetchCredentialStatewide(["emt"], null, null, db(many)), null, null)));
    check("exhibits unread: no block", await M.fetchCredentialStatewide(["cna"], near, geo, db(rows, "chatbox_exhibits")) === null && M.buildCredentialStatewide(null, near, geo) === "");
    check("nothing on record: no block", M.buildCredentialStatewide(await M.fetchCredentialStatewide(["welding certification"], near, geo, db(rows)), near, geo) === "");
    check("it fires only when no one college is asked", /\} else if \(!singleProfile\?\.college\) \{\s*const credentials = creditCredentials\(routeText\);/.test(FN));
  });

  let bad = 0;
  for (const [n, ok, why] of results) { if (!ok) bad++; console.log((ok ? "  ok   " : "  FAIL ") + n + (ok || !why ? "" : "\n         " + String(why).slice(0, 900))); }
  console.log(`\n${results.length - bad}/${results.length} passed`);
  process.exit(bad ? 1 : 0);
})();
