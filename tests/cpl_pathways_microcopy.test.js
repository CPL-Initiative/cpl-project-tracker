// The words of CPL Pathways (Sam, 2026-12-29: "Most things should be understood from a simple, minimal label. [...] A button
// names the action and its object in 1 to 3 words"; "Cut text that narrates the controls").
//
// WHAT THIS GUARDS, on every view, for a student and for a college:
//   (a) a control that grows back into a sentence: no button and no fold's title carries more than four words of ours. A
//       name from the data (a program, a college, a credential, a course) is not ours, and a card that opens what it
//       counts is held to its label;
//   (b) a short label whose spoken name says something else: the name holds the words the control shows;
//   (c) a cut sentence that comes back in the page's files;
//   (d) a short name typed in small letters that titles its page as a word: POST, never Post, once the credentials that
//       carry it are read, and never in a word of another meaning (Post tensioning);
//   (e) a heading the catalog ends in a colon, read with a comma after it;
//   (f) a cut that goes too far: Before college says that the class can earn credit, and where. (That the courses left
//       wait on the college's approval is held by tests/cpl_pathways_way.test.js.)
// Run from repo root: `npm test` (or `node tests/cpl_pathways_microcopy.test.js`).
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
const { txt } = V;
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const HOME = "#cpl-pathways", CERR = HOME + "/college/Cerritos%20College", WAY = CERR + "/record/42158", COURSE = "/course/IWAP%2040.63";

// Every string of the data a view can print: what is left of a control's words is ours.
function strings(x, into) {
  if (typeof x === "string") { if (/[a-z]/i.test(x)) [x, x.replace(/\s*—\s*|:\s+/g, ", ")].forEach((y) => into.add(y.replace(/\s+/g, " ").trim())); }   // as filed, and as a view prints a title
  else if (x && typeof x === "object") Object.values(x).forEach((y) => strings(y, into));
  return into;
}
const elsewhere = (b) => !!b.closest(".cpladp-form");   // Request Adopt's own form, which other tabs share (adopt_panel.js)
// A college's own staff: figures on every card, and occupations of each kind its page lists.
const JOB = (occupation, priority, more) => Object.assign({ occupation, priority, soc: "49-3023", programs: [], courses: [], exhibits: [] }, more);
const JOBS = { at: { "Cerritos College": ["la", 2] }, files: { la: { meta: { region: "the Los Angeles Region", colleges: ["Cerritos College"], cip_sector_labels: { 47: "Mechanic and Repair Technologies" } }, colleges: { "Cerritos College": {
  rows: [JOB("Automotive Mechanics", "P1", { programs: ["Field Ironworkers"], courses: ["IWAP 40.63 — Welding (3 units)"], exhibits: ["OSHA 30", "Shop Badge"] }), JOB("Rail Workers", "P4", { courses: ["RAIL 1 — Track Work"] })],
  not_teaching: ["Dental Hygienists"], adopted_no_program: ["Emergency Medical Technicians"], unmatched: ["Actuaries"] } } } } };
const STAFF = { summary: [{ college_id: 901, month: "2026-12-01", students: 412, dormant_credits: 5161, articulated_waiting: 126, applied_credits: 318, transcribed_credits: 84 }],
  contacts: [{ college: "Cerritos College", landing_page_url: "https://example.org/cpl", cpl_coordinator: "Name on file", cpl_coordinator_email: "name@example.org" }],
  waiting: [{ college_id: 901, course_type: "Area Credit", credit_rec: "Physical education", sum_articulated_credits: 84, distinct_students: 28 }],
  items: [{ college: "Cerritos College", program_title: "Field Ironworkers", control_number: "42158", award: "A.S. Degree", catalog_year: "2026-2027", n: 1, kind: "Catalog and state file differ", text: "The catalog prints one course more." }],
  activity: [{ college: "Cerritos College", vets: 315, jst: 179, default_credit_units: 0, no_default_credit: true, default_credit_status: "none" }] };
const FILES = fs.readdirSync(".").filter((f) => /^cpl_pathways(_[a-z]+)?\.js$/.test(f) && !/_data\.js$/.test(f));

(async () => {
  const seen = [], spoken = [];
  let names = null;
  // The words a control shows, without the ones only a screen reader hears.
  const shows = (b) => { const c = b.cloneNode(true); c.querySelectorAll("[class*=sr], [aria-hidden=true]").forEach((x) => x.remove()); return txt(c); };
  const ours = (words) => { names.forEach((n) => { if (words.includes(n)) words = words.split(n).join(" 0 "); }); return (words.match(/[A-Za-z][A-Za-z’'.-]*/g) || []).length; };
  function gather(p, view) {
    if (!names) names = [...strings([JOBS, V.ROWS.map((r) => r[2]), V.COLLEGES, V.BACHELORS, V.CREDENTIALS, V.SEARCH, p.w.CPL_PATHWAYS_ROEP.programs.find((x) => x.key === "cerritos_42158")], new Set())]
      .concat(V.COLLEGES.map((c) => c.replace(/ College$/, ""))).filter((x) => x.length > 2).sort((a, b) => b.length - a.length);
    const beside = p.w.document.querySelector("#cplpw-panel:not([hidden])");   // what a figure opens beside the page
    [...p.root.querySelectorAll("button, summary")].filter(p.shown).concat(beside && !p.root.contains(beside) ? [...beside.querySelectorAll("button, summary")] : []).forEach((b) => {
      const words = shows(b), label = b.children.length > 1 ? txt(b.children[0]) || txt(b.children[1]) : words, said = b.getAttribute("aria-label");
      if (words && !elsewhere(b)) seen.push({ view, words, n: ours(label) });
      if (words && said && !b.children.length) spoken.push({ view, words, said });
    });
  }
  async function view(name, hash, opts, as, open) {
    const p = await V.open(Object.assign({ hash }, opts));
    if (as) await p.press(as);
    if (open) p.root.querySelector(open).click();
    await p.settle();
    gather(p, name);
    if (p.errors.length) seen.push({ view: name, words: "error: " + p.errors[0], n: 99 });
    p.w.close();
  }

  for (const as of ["Student", "College"]) {
    await view("home, " + as, HOME, {}, as);
    await view("a search, " + as, HOME + "/search/ironworker", {}, as);
    await view("a search that finds credentials, " + as, HOME + "/search/welding", {}, as);
    await view("a search that finds nothing, " + as, HOME + "/search/underwater", {}, as);
    await view("a college, " + as, CERR, {}, as);
    await view("a program, " + as, WAY + (as === "Student" ? "/public" : ""), { adopt: true });
    for (const part of [COURSE, COURSE + "/credit", "/credit", "/list", "/bachelor", "/career"]) await view("a program" + part + ", " + as, WAY + part + (as === "Student" ? "/public" : ""), { adopt: true });
  }
  // A college's page as its own staff read it, each card's panel, its occupations and what stands behind one.
  const own = await V.open({ hash: CERR + "/mine", staff: STAFF, jobs: JOBS });
  await V.tick(20); await own.settle();
  gather(own, "a college, its staff");
  for (let i = 0, n = [...own.root.querySelectorAll(".cplpm-fig")].filter(own.shown).length; i < n; i++) { [...own.root.querySelectorAll(".cplpm-fig")].filter(own.shown)[i].click(); await own.settle(); gather(own, "a college, its staff, card " + (i + 1)); }
  check("(a) a staff's cards open beside the page", seen.filter((x) => /card \d/.test(x.view) && x.words === "Close").length > 4, seen.filter((x) => /card/.test(x.view)).map((x) => x.words).slice(0, 40));
  own.w.close();
  for (const f of ["", "/adopt-now", "/not-matched"]) await view("a college's occupations" + f, CERR + "/occupations" + f, { staff: STAFF, jobs: JOBS });
  const job = await V.open({ hash: CERR + "/occupations", staff: STAFF, jobs: JOBS });
  await V.tick(20); await job.settle();
  const jobs = () => [...job.root.querySelectorAll("tbody .cplpwo-open")];
  for (let i = 0; i < jobs().length; i++) { jobs()[i].click(); await job.settle(); gather(job, "an occupation, " + (i + 1)); }
  check("(a) and so does an occupation", seen.some((x) => /^an occupation/.test(x.view) && /^Request Adopt/.test(x.words)) && jobs().length === 2, jobs().map(txt));
  job.w.close();
  await view("every program", HOME + "/programs", {});
  await view("every credential", HOME + "/credentials", {});
  await view("a college's programs", CERR + "/programs", {});
  await view("a program, what a student has", WAY + "/public", {}, "", ".cplpy-have .cplpf-word");
  await view("Request Adopt", WAY + COURSE + "/adopt", { adopt: true });
  await view("Request recorded", WAY + COURSE + "/sent", { adopt: true });
  // The guide: each reader's way through, by the first answer at every step.
  for (let who = 0; who < 4; who++) {
    const p = await V.open({ hash: HOME + "/guide" }), picks = () => [...p.root.querySelectorAll(".cplpf-picks button")].filter(p.shown);
    for (let step = 0; step < 6; step++) {
      gather(p, "the guide, reader " + (who + 1) + ", step " + (step + 1));
      const next = picks()[step ? 0 : who];
      if (!next) break;
      next.click(); await p.settle();
    }
    p.w.close();
  }

  const long = [...new Set(seen.filter((x) => x.n > 4).map((x) => x.view + ": " + x.words))];
  if (process.env.LIST) { console.log([...new Set(seen.filter((x) => x.n > 3).map((x) => x.n + " " + x.view + ": " + x.words))].join("\n")); console.log("--"); }
  check("⭐ (a) no control on any view carries more than four words of ours", !long.length, long.slice(0, 12));
  check("(a) and the views were there to count", new Set(seen.map((x) => x.view)).size > 28 && seen.length > 400, [new Set(seen.map((x) => x.view)).size, seen.length]);
  const flat = (s) => s.replace(/[^A-Za-z0-9]+/g, " ").trim().toLowerCase(), unlike = [...new Set(spoken.filter((x) => !flat(x.said).includes(flat(x.words))).map((x) => x.view + ": " + x.words + " / " + x.said))];
  check("⭐ (b) a control's spoken name holds the words it shows", spoken.length > 100 && !unlike.length, [spoken.length, unlike.slice(0, 8)]);

  // (c) the cut sentences, in the files as a browser runs them
  const code = FILES.map((f) => fs.readFileSync(f, "utf8").replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1")).join("\n");
  const CUT = [
    "could not be read just now", "so this is a saved copy", "could not be drawn just now", "Close this and open it again to retry",
    "Tap a few choices", "A student, or thinking about college", "and I’ll open the page that fits you", "No sign-in needed",
    "Each row is one whole pathway", "comes first, then the most courses", "join this list as they are read", "Each course sits in the term",
    "The page marks the rows", "Nothing here is stored or sent", "Start with the first credential", "a match like this one was right for",
    "by the skill areas they share", "in this program’s field that California community colleges can still evaluate", "MAP cannot open",
    "read from its catalog", "without repeating training you already have", "The peer network", "a field-level view", "Curate & validate",
    "Open the full course map", "Print or save this list", "Find an online class for a course", "Get credit for this course",
    "Get credit on this exhibit", "Request this certification", "See the programs it counts toward", "See every program as a list",
    "See every credential as a list", "Shall we look at the next one"
  ];
  const back = CUT.filter((s) => code.includes(s));
  check("⭐ (c) no cut sentence is back", FILES.length === 21 && !back.length, [FILES.length, back]);

  // (d) a short name as the credentials write it
  const POLICE = { colleges: [["Cerritos College", "Cerritos"], ["Norco College", "Norco"]], sectors: { "43": "Protective Services", "46": "Construction Trades" }, credentials: [
    { t: "POST Basic Certificate", i: "Commission on Peace Officer Standards and Training (POST)", s: "43", p: 6, a: [[0, 6, "WELD 10"]], c: [] },
    { t: "POST Intermediate Certificate", i: "Commission on Peace Officer Standards and Training (POST)", s: "43", p: 3, a: [[1, 3, ""]], c: [] },
    { t: "Post Tensioning 3", i: "Ironworkers", s: "46", p: 2, a: [[0, 2, "WELD 10"]], c: [] }] };
  let p = await V.open({ hash: HOME + "/search/post", credentials: POLICE, slowCredentials: true });
  const before = p.title();
  await p.landCredentials();
  check("⭐ (d) post, typed in small letters, titles its page POST, and its trail", before === "Post" && p.title() === "POST" && / \/ POST$/.test(p.trail()), [before, p.title(), p.trail()]);
  p.w.close();
  for (const [typed, title] of [["post certificate", "POST certificate"], ["post tensioning", "Post tensioning"], ["a job", "A job"]]) {
    p = await V.open({ hash: HOME + "/search/" + encodeURIComponent(typed), credentials: POLICE });
    check("(d) " + typed + " reads " + title, p.title() === title && !p.errors.length, [p.title(), p.errors]);
    p.w.close();
  }

  // (e) a heading the catalog ends in a colon, inside a sentence of ours
  const CA = V.record("Cerritos College", "41002", "Fire Technology", "Certificate of Achievement", [V.all("Requirements for the Certificate of Achievement (CA):", [V.course("FIRETEC 1", 3)])], { "FIRETEC 1": {} });
  p = await V.open({ hash: CERR + "/record/41002/course/FIRETEC%201/public", records: { "Cerritos College|41002": CA } });
  await p.settle();
  const said = txt(p.root.querySelector(".grp"));
  check("(e) a heading that ends in a colon keeps it out of the course's line", said === "Requirements for the Certificate of Achievement (CA), all of these", said);
  p.w.close();

  // (f) the two lines that change what a student does next, back in their short form (2026-12-29)
  const HS = V.record("Cerritos College", "41001", "Welding", "Certificate of Achievement", [V.all("Required", [V.course("FIR 1", 3)])], { "FIR 1": { here: V.earns("Baldy View Regional Occupational Program Firefighting Technology", "MAPCXH-1", "Credit by Exam") } });
  p = await V.open({ hash: CERR + "/record/41001/before/public", records: { "Cerritos College|41001": HS } });
  await p.settle();
  const lead = txt(p.root.querySelector(".cplpy-main .cplpf-big"));
  check("(f) Before college says what the class can earn, and where", lead === "Tick the class you took. It can earn CPL at Cerritos College.", lead);
  p.w.close();

  let bad = 0;
  for (const [n, ok, why] of results) { if (!ok) bad++; console.log((ok ? "PASS  " : "FAIL  ") + n + (!ok && why !== undefined ? "  — " + JSON.stringify(why).slice(0, 1800) : "")); }
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed: the words of CPL Pathways");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
