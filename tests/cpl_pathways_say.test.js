// A sentence typed to Sierra on CPL Pathways, read into a college, what the reader has and where they are headed
// (cpl_pathways_say.js; Sam, 2026-12-29: "I have a post cert and want to go to chaffey college"). The sentences are written
// as students write them; each line is [sentence, college, have, want].
const fs = require("fs"), path = require("path");
process.chdir(path.join(__dirname, ".."));
global.window = {};
require(path.join(process.cwd(), "cpl_pathways_say.js"));
const SAY = window.CPL_PATHWAYS_SAY, COLLEGES = JSON.parse(fs.readFileSync("library/adopt/adopt_data.json", "utf8")).colleges.map((c) => c[0]);
const CASES = [
  ["I have a post cert and want to go to chaffey college", "Chaffey College", "post", ""],
  ["I was a Navy corpsman and want to study nursing at Palomar", "Palomar College", "navy corpsman", "nursing"],
  ["Hi Sierra, I took EMT and I'm going to Chaffey", "Chaffey College", "emt", ""],
  ["journeyman electrician looking for a degree at Mt. SAC", "Mt. San Antonio College", "journeyman electrician", ""],
  ["I want to be a welder in Long Beach", "Long Beach City College", "", "welder"],
  ["welding Cerritos", "Cerritos College", "", "welding"],
  ["I have a real estate license", "", "real estate", ""],
  ["what can my CompTIA Security Plus count for at Sierra College", "Sierra College", "comptia security+", ""],
  ["I want nursing and I have an LVN license, LA Mission", "Los Angeles Mission College", "lvn", "nursing"],
  ["AP Biology at Cañada College", "Cañada College", "", "ap biology"],
  ["city college of san francisco culinary", "City College of San Francisco", "", "culinary"],
  ["I'm a firefighter with a Firefighter 1 certificate", "", "firefighter 1", ""],
  ["I served in the Army as a combat medic, hoping to become a paramedic", "", "army combat medic", "paramedic"],
  ["I passed the A+ exam and I'd like to get into cybersecurity at Coastline College", "Coastline Community College", "a+", "cybersecurity"],
  ["dental assistant who wants dental hygiene at Riverside City College", "Riverside City College", "dental assistant", "dental hygiene"],
  ["I have a commercial driver license", "", "commercial driver", ""],
  ["my ServSafe card at Orange Coast College", "Orange Coast College", "servsafe", ""],
  ["Sierra, what counts for early childhood education?", "", "", "early childhood education"],
  ["I finished an ironworker apprenticeship and want a degree at Cerritos College", "Cerritos College", "ironworker apprenticeship", ""],
  ["San Diego Mesa College radiology", "San Diego Mesa College", "", "radiology"],
  ["Mission College fire technology", "Mission College", "", "fire technology"],
  ["my mission is to become a teacher", "", "mission", "teacher"],
  ["I took automotive in high school and want to go to Fresno City College", "Fresno City College", "automotive", ""],
  ["I have ASE A1 and plan to study at West Los Angeles College", "West Los Angeles College", "ase a1", ""],
  // A follow-up (Sam's own, 2026-12-30): "also" and "stay" say nothing of the certificate or the program.
  ["I also have firefighter 1A and want to stay at moreno valley", "Moreno Valley College", "firefighter 1a", ""],
  ["I also have firefighter 1A", "", "firefighter 1a", ""],
  ["I already have my EMT", "", "emt", ""],
  ["I'm also a dental assistant and want to stay in Fresno", "Fresno City College", "dental assistant", ""],
  // No word such as want or going: "for" or "toward" a program says where they are headed (Sam's own question, 2026-12-29).
  ["can i get credit for my emt for a paramedic program at moreno valley?", "Moreno Valley College", "emt", "paramedic"],
  ["does my POST certificate count toward a fire degree at Chaffey", "Chaffey College", "post", "fire"],
  ["can I use my CNA for the LVN program at Mt. SAC", "Mt. San Antonio College", "cna", "lvn"],
  ["can my EMT count toward paramedic at Moreno Valley College", "Moreno Valley College", "emt", "paramedic"],
  ["can I apply my EMT to a paramedic program", "", "emt", "paramedic"],
  ["can i get credit for my welding certificate at Cerritos", "Cerritos College", "welding", ""],
  ["what is my EMT worth for credit at Moreno Valley College", "Moreno Valley College", "emt", ""],
  ["Chaffey College", "Chaffey College", "", ""],
  ["", "", "", ""]
];
const results = [];
function check(name, ok, got) { results.push(ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "\n  got: " + JSON.stringify(got))); }
CASES.forEach(([said, college, have, want]) => {
  const r = SAY.read(said, { colleges: COLLEGES });
  check((said || "nothing typed") + " → " + [college || "no college", have || "–", want || "–"].join(" | "), r.college === college && r.have === have && r.want === want, r);
});
// With the page's own rows to ask, the words shrink to the longest run that names something there; a run that names nothing is left for Sierra.
const names = ["POST Basic Academy", "Emergency Medical Technician (EMT)", "Journeyman Electrician"], finds = (w) => names.filter((n) => w.split(" ").every((x) => (" " + SAY.plain(n) + " ").indexOf(" " + x + " ") >= 0)).length;
let r = SAY.read("I have a California POST cert from the sheriff and want to go to Chaffey", { colleges: COLLEGES, finds });
check("the words shrink to the run that names something", r.have === "post" && r.college === "Chaffey College", r);
r = SAY.read("I juggle at parties and want to go to Chaffey", { colleges: COLLEGES, finds });
check("a sentence that names nothing here opens the college alone", r.have === "" && r.want === "" && r.college === "Chaffey College", r);
r = SAY.read("How many units can I bring?", { colleges: COLLEGES });
check("a plain question is hers to answer, and names no page", r.asks && !r.have && !r.want && !r.college, r);
r = SAY.read("Is this program online?", { colleges: COLLEGES, finds });
check("nor does one whose words name nothing here", r.asks && !r.want, r);
/* Plain questions beside a program (2026-12-29): on three live pages 20 of the first 37 had drawn an offer, such as a search for
   "aid" at "Is financial aid available?". The names below are real ones of the kinds they had met; the words are matched by the
   page's own rule (cpl_pathways_frame.js, seek). A question that asks for a credential or a program still names it. */
require(path.join(process.cwd(), "cpl_pathways_frame.js"));
const seek = window.CPL_PATHWAYS_FRAME.seek, wordsOf = window.CPL_PATHWAYS_FRAME.wordsOf;
const TITLES = ["Online Teaching", "High School Diploma", "Nurse Aide", "Payroll Clerk", "Medical Billing", "Real Time Captioning", "Software Test Engineer", "Accredited Financial Examiner", "University Studies", "Job Placement Specialist",
  "Child Care Aide", "Medical Transcription", "Student Services Specialist", "Spring Crop Production", "Step Aerobics Instructor", "People Management", "ID Card Technician", "English", "Mathematics", "Routing and Switching", "First Aid",
  "Clinical Laboratory Science", "Tool and Die Making", "Grant Writing", "Parks and Recreation", "Cal Fire Basic", "Nursing", "Welding Technology", "Automotive Technology", "Child Development", "Paramedic", "Adult Education"],
  HELD = ["Emergency Medical Technician", "OSHA 30", "AP Biology", "AP Psychology", "CLEP Spanish Language", "CompTIA Security+", "Certified Nursing Assistant"];
/* A word that every JavaScript object already answers to is still a word a reader types: a search for "constructor" broke the page. */
r = SAY.read("I want to be a constructor", { colleges: COLLEGES });
check("\u2b50 the word constructor stays in a reader's sentence", /constructor/.test(r.want), r);
let built = null; try { built = seek("constructor").finds({ words: wordsOf("Construction Technology"), whole: [] }); } catch (e) { built = String(e); }
check("\u2b50 and a search for constructor meets Construction Technology", built === true, built);
const live = (w, college, full) => { const S = seek(w, full); return TITLES.concat(HELD).filter((t) => S.finds({ words: wordsOf(t), whole: [] })).length; };
const PLAIN = ["Is this program online?", "Do I need a high school diploma?", "Is financial aid available?", "What does this job pay?", "Can I do this part time?", "Is there a test to get in?", "Do I need a background check?", "Can veterans use the GI Bill?", "Is it accredited?",
  "Will my units transfer to a four year university?", "Do they help with job placement?", "Is there child care on campus?", "Can I start in the spring?", "What is the next step?", "How do I send my transcript?", "Can undocumented students enroll?", "Is there a fee for the exam?",
  "How many people finish?", "How do I get a student ID?", "Is English required?", "Do I need math?", "Do I have to buy tools?", "Do you accept the Cal Grant?", "Can I switch majors later?", "Do I have to do clinicals?", "Do I need to take English first?", "Is parking free?", "Is this a good program for working adults?",
  "Can I take classes at night?", "How do I pay for books?", "Where do I sign up?", "Do veterans get credit?"];
PLAIN.forEach((q) => { r = SAY.read(q, { colleges: COLLEGES, finds: live }); check("names nothing: " + q, !r.have && !r.want && !r.college, r); });
[["Does EMT count here?", "", "emt", ""], ["What can I get for OSHA 30?", "", "osha 30", ""], ["What do I get for signing up?", "", "", ""], ["Is OSHA 30 accepted?", "", "osha 30", ""], ["Do you give credit for AP exams?", "", "ap", ""], ["Do you accept CLEP?", "", "clep", ""], ["Can I use my EMT for the paramedic program?", "", "emt", "paramedic"],
  ["I have a CNA, can I get into the nursing program?", "", "cna", "nursing"], ["Is there a welding program?", "", "", "welding"], ["What programs do you have in nursing?", "", "", "nursing"], ["Which colleges have an auto program?", "", "", "auto"],
  ["Does Cerritos offer welding?", "Cerritos College", "", "welding"], ["What counts toward nursing?", "", "", "nursing"], ["What do I need to become a nurse?", "", "", "nurse"], ["Are there any degrees in child development?", "", "", "child development"], ["nursing?", "", "", "nursing"]
].forEach(([q, college, have, want]) => { r = SAY.read(q, { colleges: COLLEGES, finds: live }); check("asks for it: " + q, r.college === college && r.have === have && r.want === want, r); });
// Asked on the Credential Catalog, 2026-12-31: "live" was read as what the reader holds, since it stands last.
r = SAY.read("I have Security+ and live near Chaffey College", { colleges: COLLEGES, finds: (w) => live(w) || (/live/.test(w) ? 6 : 0) });
check("where a reader lives is not what they hold", r.have === "security+" && r.college === "Chaffey College" && !r.want, r);
check("every college is found by its own full name", COLLEGES.every((c) => SAY.collegeIn("I want to go to " + c, COLLEGES) === c), COLLEGES.filter((c) => SAY.collegeIn("I want to go to " + c, COLLEGES) !== c));
// One box for a search and a question (Sam, 2027-01-01): bare words are a search the page answers alone; anything more is hers too.
const held = (w) => ["welding", "emt", "comptia security+", "41745"].indexOf(w) >= 0 ? 3 : 0;
const marks = (t) => { const x = SAY.read(t, { colleges: COLLEGES, finds: held }); return (x.bare ? "page" : "hers") + (x.search ? " search" : ""); };
[["welding", "page search"], ["Welding at Cerritos", "page search"], ["CompTIA Security Plus", "page search"], ["41745", "page search"], ["Chaffey College", "page search"],
  ["underwater welding", "hers search"], ["basket weaving", "hers search"], ["Is there a welding program?", "hers"], ["I have an EMT card", "hers"], ["I want to be a welder", "hers"], ["", "hers"]]
  .forEach(([t, want]) => check("⭐ one box: " + JSON.stringify(t) + " reads as " + want, marks(t) === want, marks(t)));
console.log("\n" + results.filter(Boolean).length + "/" + results.length + " checks passed: a sentence typed to Sierra");
process.exitCode = results.every(Boolean) ? 0 : 1;
