// The front page of CPL Pathways opens on the published list of programs (kb/_build_pathways_index.py), then asks the
// table only for what changed since. Before (2026-12-27) every visit read the table 82 times, about 25 seconds.
const fs = require("fs");
const { JSDOM } = require("jsdom");
const D = require("./cpl_pathways_drive.js");
const DATA = fs.readFileSync("cpl_pathways_data.js", "utf8"), ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8"), SRC = fs.readFileSync("cpl_pathways.js", "utf8");
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0)); };

const LIST = { at: "2026-12-27T14:00:00Z", n: 3, counted: 2, colleges: ["Cerritos College", "Norco College"], awards: ["", "A.S. Degree"], platforms: { "Norco College": "courseleaf" },
  rows: [[0, "42158", "Field Ironworkers", 1, 0, 24, 3, 0, 24], [0, "50001", "Welding", 1, 0, 0, 2, 1, 9], [1, "60001", "Uncounted Program", 0, 0]], bars: [70, 96, null] };
async function open(file, changes, state) {
  const w = new JSDOM('<body><div id="cpl-pathways-root"></div></body>', { runScripts: "outside-only", url: "https://example.org/#cpl-pathways" }).window, asked = [];
  w.eval(DATA); w.eval(ROEP); w.Element.prototype.scrollIntoView = function () {};
  const say = (body, ok) => Promise.resolve({ ok: ok !== false, status: ok === false ? 404 : 200, json: () => Promise.resolve(body) });
  w.fetch = (url) => {
    if (/pathways_index\.json/.test(url)) { asked.push("file"); return file ? say(file) : say(null, false); }
    if (/state_list_programs\/index\.json/.test(url)) return state ? say(state) : say(null, false);
    if (/program_requirement_records\?/.test(url) && !/college=eq/.test(url)) { asked.push(url); return changes === "down" ? say(null, false) : say(/loaded_at=gte/.test(url) ? changes || [] : []); }
    return say([]);
  };
  w.eval(SRC); D.withList(w);
  w.CPL_PATHWAYS_TAB.activate(); await settle();
  const root = w.document.getElementById("cpl-pathways-root");
  const cards = () => [...root.querySelectorAll(".cplpw-card-n")].map((n) => n.textContent);
  return { w, root, asked, cards, table: w.CPL_PATHWAYS_TAB._roepTable, reads: () => asked.filter((u) => u !== "file") };
}

(async () => {
  // Programs only the state lists join before the list lands; the table's record wins (Sam, 2026-12-30).
  const STATE = { programs: [["Norco College", "70001", "State Only", null, 5, 2, 1, 0], ["Norco College", "60001", "Held", null, 5, 1, 0, 0], ["Norco College", "70002", "No Course", null, 0, 0, 0, 0]] };
  const z = await open(LIST, undefined, STATE), only = z.table.index.filter((r) => r.state);
  check("a program the state alone lists joins, the table's own stays, and one with no course stays off", only.map((r) => r.control_number).join() === "70001", only);
  const a = await open(LIST);
  check("⭐ (a) the list and its counts come from the file, with one read of the table after it", a.asked[0] === "file" && a.reads().length === 1 && a.table.index.length === 3 && a.table.counted, a.asked);
  check("(a) that read asks for the rows loaded since the file was written, and never for a person's confirm (Sam, 2026-12-30)",
    decodeURIComponent(a.reads()[0]).includes('&loaded_at=gte."2026-12-27T14:00:00Z"') && !/checked/.test(a.reads()[0]), a.reads()[0]);
  check("(a) each program has its confidence from the file, and one with none says none", a.table.index.map((r) => r.bar).join() === "70,96,", a.table.index.map((r) => r.bar));
  // The second card, Credentials, reads a file of its own, closed in this test: it says TBA.
  check("⭐ (a) every program figure stands at once", a.cards().join() === "3,TBA,1,2,1", a.cards());
  D.chooseCollege(a.w, a.root, "Cerritos College"); await settle();
  check("(a) a college lists its own", D.listTitles(a.root).includes("Field Ironworkers") && !D.listTitles(a.root).includes("Uncounted Program"), D.listTitles(a.root));
  check("(a) a program with no counts yet has none, not zero", a.table.index[2].counts === undefined && a.table.index[2].award === null);

  // The table answers the counts in its own key order: equal figures are no change, and the page is not drawn again.
  const same = [{ college: "Cerritos College", control_number: "42158", program_title: "Field Ironworkers", award: "A.S. Degree", bar: 70, counts: { here: 24, adopt: 3, courses: 24, consider: 0 } }];
  const b = await open(LIST, same);
  check("(b) a row read again with the same figures changes nothing", b.table.index[0].counts.courses === 24 && b.table.index[0] !== same[0]);

  const c = await open(LIST, [Object.assign({}, same[0], { bar: 98, counts: { here: 20, adopt: 3, courses: 24, consider: 0 } }),
    { college: "Cerritos College", control_number: "49999", program_title: "Loaded a Minute Ago", award: "Certificate", counts: null }]);
  check("⭐ (c) a record changed since the file reads as it is now", c.table.index[0].bar === 98 && c.table.index[0].counts.here === 20);
  D.chooseCollege(c.w, c.root, "Cerritos College"); await settle();
  check("⭐ (c) a program loaded since is listed, in its place", c.table.index.length === 4 && c.table.index[1].program_title === "Loaded a Minute Ago" && D.listTitles(c.root).includes("Loaded a Minute Ago"));

  // A changed row is marked low by the file's own rule: under its line, or a flag it names, whatever the bar (Sam, 2026-12-28).
  const HAND = { code: "hand_filed_low_confidence", words: "Filed by hand." }, FEW = { code: "low_course_match", words: "Few of its courses match." };
  const row = (n, bar, flags) => ({ college: "Cerritos College", control_number: n, program_title: "Program " + n, award: "Certificate", counts: null, bar, flags });
  const marks = async (rule) => { const g = await open(Object.assign({}, LIST, rule), [row("70001", 75, [HAND, FEW]), row("70002", 75, [FEW]), row("70003", 69, null), row("70004", 70, null)]);
    const got = g.table.index.filter((r) => /^7000/.test(r.control_number)).map((r) => (r.low ? r.control_number + " " + r.low.bar + " " + r.low.says.join(" ") : "")).filter(Boolean); g.w.close(); return got; };
  const now = await marks({ low_under: 70, low_codes: ["hand_filed_low_confidence"] }), old = await marks({ low_under: 70 });
  check("⭐ (c) a record filed by hand under 80 is marked low at a bar of 75, with its flag; another at 75 is not", now.join("|") === "70001 75 Filed by hand. Few of its courses match.|70003 69 ", now);
  check("(c) a list written before the flag was named still marks by its line", old.join("|") === "70003 69 ", old);

  const d = await open(LIST, "down");
  check("⭐ (d) with the database closed the list still stands", d.table.index.length === 3 && !d.table.error, d.table.error);

  const e = await open(null), f = await open({ rows: "no" });
  check("⭐ (e) with no file, or a broken one, the table is read as before", [e, f].every((x) => x.reads().length && !/loaded_at/.test(x.reads()[0])), [e.reads()[0], f.reads()[0]]);

  // The full table says of a low record what the search page says, on screen and in the spreadsheet (2026-12-28).
  const t = await open(Object.assign({}, LIST, { low: [[0, 70, [0]]], flags: ["Filed by hand."] })), files = [];
  const heads = () => [...t.root.querySelectorAll(".cplpwl-table thead tr:first-child th")].map((h) => h.textContent.replace(/[^A-Za-z ]/g, "").trim());
  const cell = (title) => [...t.root.querySelectorAll(".cplpwl-table tbody tr")].find((r) => r.textContent.includes(title)).lastElementChild;
  const everywhere = heads(), chip = () => [...t.root.querySelectorAll("button")].find((n) => /^No credit yet/.test(n.textContent));
  // "how do i see the pathways that don't yet earn any credit?" (Sam, 2026-12-28)
  check("(h) statewide, the programs with no credit yet are counted, and one not counted is not among them", chip() && chip().textContent === "No credit yet (1)", chip() && chip().textContent);
  D.chooseCollege(t.w, t.root, "Cerritos College"); await settle();
  const low = cell("Field Ironworkers"), plain = cell("Welding"), mark = low.querySelector(".cplpwl-low");
  check("⭐ (f) a low record shows its confidence, with what its checks found a pointer away", low.textContent === "Confidence 70 of 100" && mark && mark.title === "Filed by hand.", low.outerHTML);
  check("⭐ (f) every other program shows its confidence too, and none reads Confirmed or Beta draft (Sam, 2026-12-30)", plain.textContent === "Confidence 96 of 100" && !plain.querySelector(".cplpwl-low") && !/Confirmed|Beta draft/.test(t.root.textContent), plain.outerHTML);
  check("(f) the total is a college's own read: its table has the column, the statewide one leaves it out", heads().includes("Total") && everywhere.some((h) => /^College/.test(h)) && !everywhere.includes("Total"), [everywhere, heads()]);
  t.w.URL.createObjectURL = (blob) => { files.push(blob); return "blob:x"; }; t.w.URL.revokeObjectURL = () => {};
  [...t.root.querySelectorAll("button")].find((n) => /^Download CSV \(/.test(n.textContent)).click(); await settle();
  const csv = files.length ? await new Promise((yes) => { const r = new t.w.FileReader(); r.onload = () => yes(r.result); r.readAsText(files[0]); }) : "";
  check("⭐ (f) the spreadsheet carries it as a number", /,Confidence\r?\n/.test(csv) && /Field Ironworkers.*,70\r?\n/.test(csv) && /Welding.*,96\r?\n/.test(csv), csv.slice(0, 400));
  // Its first column printed the list's own key, roep:Cerritos College|42158 (seen 2026-12-29).
  check("\u2b50 (f) the spreadsheet opens on each program's state number, never the list's own key", /^Control number,Program,Award,/.test(csv)
    && /\r\n42158,Field Ironworkers,/.test(csv) && !/roep:/.test(csv), csv.slice(0, 300));
  chip().click(); await settle();
  check("\u2b50 (h) one press lists a college's programs that earn no credit yet", D.listTitles(t.root).join() === "Welding", D.listTitles(t.root));
  // COCI prints some colleges' titles in capitals (568 of 20,114 on 2026-12-29). They read in title case in every view; the
  // record keeps COCI's print, and a title with a lower-case letter is left alone.
  const loud = await open(Object.assign({}, LIST, { rows: [LIST.rows[0], [0, "50001", "PARAPROFESSIONAL EDUCATOR/PRE-TEACHING", 1, 0, 0, 2, 1, 9], [0, "50002", "IGETC", 1, 0, 0, 0, 0, 9]], ge: [2] }));
  D.chooseCollege(loud.w, loud.root, "Cerritos College"); await settle();
  check("\u2b50 (i) a title printed in capitals reads in title case on the list, and the read list keeps it as printed", D.listTitles(loud.root).includes("Paraprofessional Educator/Pre-Teaching")
    && loud.table.index.some((r) => r.program_title === "PARAPROFESSIONAL EDUCATOR/PRE-TEACHING"), D.listTitles(loud.root));
  check("(i) a general education pattern keeps its initials, by the published mark", loud.w.CPL_PATHWAYS_TAB._roepPrograms().find((p) => p.control_number === "50002").title === "IGETC");
  const said = [["PK \u2013 3 PATHWAY FOR ELEMENTARY EDUCATORS", "PK \u2013 3 Pathway for Elementary Educators"], ["NONCREDIT ENGLISH AS A SECOND LANGUAGE - LEVEL IV", "Noncredit English as a Second Language - Level IV"],
    ["PHYSICAL THERAPIST ASSISTANT AS", "Physical Therapist Assistant A.S."], ["CAD/BIM TECHNICIAN - BUILDING DESIGN & ENVIRONMENT - LEVEL 1", "CAD/BIM Technician - Building Design & Environment - Level 1"],
    ["COMMERCIAL DRIVER'S LICENSE", "Commercial Driver's License"], ["COMPUTER INFORMATION SYSTEMS (CIS)", "Computer Information Systems (CIS)"], ["GOOGLE IT SUPPORT PROFESSIONAL", "Google IT Support Professional"],
    ["C++ PROGRAMMING", "C++ Programming"], ["BIOLOGICAL TECHNOLOGY - STEM CELL CULTURE", "Biological Technology - Stem Cell Culture"], ["STEM TRANSFER PATHWAY", "STEM Transfer Pathway"], ["LVN-RN", "LVN-RN"], ["ESL", "ESL"], ["CAF\u00c9 SERVICE: THE BASICS", "Caf\u00e9 Service: The Basics"],
    ["HiSET Preparation", "HiSET Preparation"], ["Welding", "Welding"], ["", ""]];
  const wrong = said.filter((x) => loud.w.CPL_PATHWAYS_TAB._shownTitle(x[0]) !== x[1]).map((x) => [x[1], loud.w.CPL_PATHWAYS_TAB._shownTitle(x[0])]);
  check("\u2b50 (i) initials, levels and joining words read right, and a title already in mixed case is left alone", !wrong.length, wrong);
  loud.w.close();
  // A blue word is enough to say "press here" (2026-12-27). What is switched on keeps its line: the list on screen.
  const css = t.w.document.getElementById("cpl-pathways-css").textContent.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g, "$1"), lined = [];
  css.replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => { if (/text-decoration(?:-line)?:\s*underline/.test(body)) lined.push(...sel.split(/,(?![^(]*\))/).map((x) => x.trim()).filter((x) => !/:hover|:focus/.test(x))); });
  check("⭐ (g) nothing is underlined at rest in the tab's own styles but the list that is on screen", lined.join() === ".cplpw-lens button[aria-pressed='true']", lined);
  check("(g) the shared table's own words follow, where nothing is switched on", /\.cplpw-list button\.cl-w:not\(\.cl-on\)[^{}]*\{ text-decoration:none; \}/.test(css));

  [a, b, c, d, e, f, t].forEach((x) => x.w.close());
  let bad = 0;
  for (const [n, ok, why] of results) if (!ok) { bad++; console.log("FAIL " + n + (why !== undefined ? "  [" + JSON.stringify(why).slice(0, 300) + "]" : "")); }
  console.log((results.length - bad) + "/" + results.length + " checks passed: CPL Pathways published list");
  process.exit(bad ? 1 : 0);
})();
