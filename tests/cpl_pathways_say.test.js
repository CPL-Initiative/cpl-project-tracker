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
  ["I passed the A+ exam and I'd like to get into cybersecurity at Coastline College", "Coastline Community College", "a+ exam", "cybersecurity"],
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
  // No word such as want or going: "for" or "toward" a program says where they are headed (Sam's own question, 2026-12-29).
  ["can i get credit for my emt for a paramedic program at moreno valley?", "Moreno Valley College", "emt", "paramedic"],
  ["does my POST certificate count toward a fire degree at Chaffey", "Chaffey College", "post", "fire"],
  ["can I use my CNA for the LVN program at Mt. SAC", "Mt. San Antonio College", "cna", "lvn"],
  ["can my EMT count toward paramedic at Moreno Valley College", "Moreno Valley College", "emt", "paramedic"],
  ["can I apply my EMT to a paramedic program", "", "emt", "paramedic"],
  ["can i get credit for my welding certificate at Cerritos", "Cerritos College", "welding", ""],
  ["what is my EMT worth for credit at Moreno Valley College", "Moreno Valley College", "emt worth", ""],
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
check("every college is found by its own full name", COLLEGES.every((c) => SAY.collegeIn("I want to go to " + c, COLLEGES) === c), COLLEGES.filter((c) => SAY.collegeIn("I want to go to " + c, COLLEGES) !== c));
console.log("\n" + results.filter(Boolean).length + "/" + results.length + " checks passed: a sentence typed to Sierra");
process.exitCode = results.every(Boolean) ? 0 : 1;
