// CPL Pathways: a program read from its college's catalog (a ROEP record), on the page cpl_pathways_way.js draws.
//
// Sam, 2026-10-04 ~17:20Z: the harvest tab runs the reading and CPL Pathways shows it "graphically to the colleges and
// public". The page took the approved mock's shape on 2026-12-27 ("looks beautiful! yes, matching the mock is good").
//
// Guards the failure modes that would let the view look right and be wrong:
//   (a) every record in the display build is listed in its college's List with its
//       confidence, and its title opens it (Sam, 2026-11-06:
//       a college first, then its List);
//   (b) the figure is the display build's, never one recomputed here (the
//       page and Sierra must give one answer: methodology-one-build-two-readers);
//   (c) every course of every block is a card once, a one-of-several choice shows
//       one option at a time and names them all, and the CPL marks come from
//       display.courses in words, never color alone;
//   (d) the college's map, term by term, is offered only where it has been read;
//   (e) the catalog check shows to a college and never to a student (Sam, 2026-12-30),
//       below the page's own part, and carries no button: filing is the harvest tab's write;
//   (f) no link is a bare "#" (the dashboard routes tabs on location.hash), and
//       the toggles are labeled groups of aria-pressed buttons;
//   (g) outcomes (record shape 3) show as printed, and a record without them
//       shows no empty section;
//   (h) a read map places each course in the term the display build gave it,
//       and the tray keeps only the courses the map never names;
//   (i) a card marks the map's pick inside a choice, On the college's map with
//       its term, and never a required course, a choice left open, or a choice
//       whose options the map names more than one of;
//   (j) a map's course off the program's list shows in its term as recommended
//       by the college outside the program (sheet 50 card 4).

const fs = require("fs");
const { JSDOM } = require("jsdom");
const DRIVE = require("./cpl_pathways_drive.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const DATA = fs.readFileSync("cpl_pathways_data.js", "utf8");
const ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8");
const SRC = fs.readFileSync("cpl_pathways.js", "utf8");

function freshWindow(reviewer) {
  const dom = new JSDOM(`<body><div id="cpl-pathways-root"></div></body>`, { runScripts: "outside-only" });
  const w = dom.window;
  if (reviewer) w.CPL_SESSION = { get: () => ({ email: "reviewer@example.edu" }), isFresh: () => true, authHeaders: () => ({}) };
  w.eval(DATA);
  w.eval(ROEP);
  w.eval(SRC);
  DRIVE.withPage(w);
  w.Element.prototype.scrollIntoView = function () {};
  w.scrollTo = function () {};
  return w;
}
const { press, allCards } = DRIVE;
const words = (root, text) => [...root.querySelectorAll("button, a")].find((b) => b.textContent.trim() === text);

let opened = null;
// ── (a) each college's List holds its records ──
{
  const w = freshWindow();
  DRIVE.withList(w);
  const progs = w.CPL_PATHWAYS_ROEP.programs;
  w.CPL_PATHWAYS_TAB.activate();
  const root = w.document.getElementById("cpl-pathways-root");
  const colleges = [...new Set(progs.map((p) => p.college))];
  let listed = 0;
  colleges.forEach((c) => {
    DRIVE.chooseCollege(w, root, c);
    const rows = DRIVE.titleButtons(root).map((b) => b.closest("tr"));
    progs.filter((p) => p.college === c).forEach((p) => {
      if (rows.some((r) => r.querySelector("button.cplpwl-open").textContent === p.title)) listed++;
    });
  });
  check("(a) every record in the display build is in its college's List", listed === progs.length && progs.length >= 20, listed + " of " + progs.length);
  // "we moved away from defining confirmed programs as human curated and somehow confirmed" (Sam, 2026-12-30)
  check("(a) no row says Confirmed or Beta draft: its last column is its confidence", !/Confirmed|Beta draft/.test(root.textContent)
    && /^Confidence/.test([...root.querySelectorAll(".cplpwl-table thead tr:first-child th")].pop().textContent), [...root.querySelectorAll(".cplpwl-table thead tr:first-child th")].map((h) => h.textContent));
  DRIVE.openPathway(w, root, "Cerritos College", "Apprenticeship: Field Ironworkers");
  // The college's pathways are read beside the record, so the courses follow the header.
  opened = new Promise((done) => setTimeout(done, 20)).then(() => {
    const p = DRIVE.pageParts(root);
    check("(a) its title opens its page, under the header with its name",
      p.title === "Field Ironworkers" && p.heading === "Associate degree in Field Ironworkers" && p.tiles.length > 10, JSON.stringify([p.title, p.heading, p.tiles.length]));
  });
}

// ── (b)-(g) every record, and one of them closely ──
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  // The sentence over the courses states the display build's own figures.
  const amt = (a, b, unit) => a + (b != null && b !== a ? " to " + b : "") + " " + (a === 1 && (b == null || b === a) ? unit.replace(/s$/, "") : unit);
  const wrong = [], kinds = { each: 0, some: 0, none: 0 };
  w.CPL_PATHWAYS_ROEP.programs.forEach((p) => {
    T._renderRoepProgram(root, p);
    const f = p.display.figure, c = p.display.counts, says = DRIVE.pageParts(root).says, unit = p.measure === "hours" ? "hours" : "units";
    const size = f.total && f.total.min > 0 ? amt(f.total.min, f.total.max, unit) : "";
    let want;
    if (c.here && c.here >= c.courses) { kinds.each++; want = c.courses === 1 ? "the one course" : "all " + c.courses + " courses"; }
    else if (f.up_to) { kinds.some++; want = size ? "can earn up to " + f.up_to + " of its " + size : "can earn up to " + amt(f.up_to, null, unit); }
    else { kinds.none++; want = "No course here earns credit yet."; }
    if (!says.includes(want) || (size && !says.includes(size))) wrong.push(p.key + ": " + says);
  });
  check("(b) every record's sentence states the display build's figures", !wrong.length && kinds.each && kinds.some && kinds.none, wrong.join(" | ") || JSON.stringify(kinds));
  check("(b) the view never recomputes the figure (no plan() of its own)",
    !/function\s+roepPlan|function\s+plan\s*\(/.test(SRC + ["way", "course", "list"].map((f) => fs.readFileSync("cpl_pathways_" + f + ".js", "utf8")).join("")));

  const rec = w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158");
  T._roepView.who = "college";
  T._renderRoepProgram(root, rec);
  const blocks = rec.record.blocks, courses = rec.display.courses;
  const groups = [...new Set(blocks.filter((b) => b.option_group).map((b) => b.option_group))];
  const rows = [...root.querySelectorAll(".cplpy-main .cplpy-pick:not(.cplpy-with)")];
  check("(c) a one-of-several choice is one row, naming each option as a button",
    rows.length === groups.length && groups.every((g, i) => rows[i].querySelectorAll("button").length === blocks.filter((b) => b.option_group === g).length), rows.length + " vs " + groups.length);
  check("(c) one option shows at a time, and its button says so", rows.every((r) => r.querySelectorAll('button[aria-pressed="true"]').length === 1));
  const tiles = allCards(w, root), want = blocks.reduce((n, b) => n + b.courses.length, 0);
  check("(c) every course of every block is a card, once per block", tiles.length === want && want > 0, tiles.length + " vs " + want);
  const hereCodes = Object.keys(courses).filter((k) => courses[k].here && blocks.some((b) => b.courses.some((c) => c.code === k)));
  const marked = tiles.filter((t) => t.querySelector("button.cplpw-rcpl"));
  check("(c) a course that earns credit here carries the CPL mark, and only those",
    new Set(marked.map((t) => t.getAttribute("data-code"))).size === hereCodes.length && marked.every((t) => hereCodes.includes(t.getAttribute("data-code"))), marked.length + " vs " + hereCodes.length);
  check("(c) the mark is a word, and its name says what it does",
    marked.every((t) => t.querySelector(".cplpw-rcpl .w").textContent === "CPL" && /^CPL: get credit for /.test(t.querySelector(".cplpw-rcpl").getAttribute("aria-label"))));
  const adoptCode = Object.keys(courses).find((k) => courses[k].adopt);
  const adoptTile = adoptCode && tiles.find((t) => t.getAttribute("data-code") === adoptCode);
  // The course's own panel says it (the card's word, Adopt, is tests/cpl_pathways_adopt_word.test.js's).
  press(w, adoptTile.querySelector(".cplpw-rcode"));
  const could = root.querySelector(".cplpw-cside .could"), letters = (x) => String(x).replace(/[^a-z0-9]/gi, "");
  check("(c) a could-adopt lead is named in words", could && /could also earn it$|could earn it$/.test(could.querySelector("h4").textContent) &&
    letters(could.textContent).includes(letters(courses[adoptCode].adopt.credentials[0].credential)), [adoptCode, could && could.textContent]);
  press(w, root.querySelector(".cplpw-cside-close"));
  check("(c) each group of courses is headed by the catalog's own words", DRIVE.pageParts(root).groups.some((g) => /^Core Requirements: Field Ironworkers Essential Classes/.test(g)), DRIVE.pageParts(root).groups.join(" | "));
  check("(c) the cards are list items in a list", tiles.every((t) => t.parentNode === null || t.parentNode.tagName === "UL"));

  // (d) a program whose map has not been read offers none, and says nothing of it
  check("(d) no fold for a map nobody has read, and none of the build's note about it",
    ![...root.querySelectorAll("summary")].some((s2) => /term.by.term/i.test(s2.textContent)) && rec.display.map.text && !root.textContent.includes(rec.display.map.text));

  // (e) the catalog check
  check("(e) signed out, a college sees the catalog check, and not who read the page", root.querySelector(".cplpy-review .cplpw-rmeasures") && !root.querySelector(".cplpw-rfoot"));
  T._roepView.who = "public";
  T._renderRoepProgram(root, rec);
  check("(e) a student sees none of it", !root.querySelector(".cplpw-rgaps, .cplpw-rmeasures, .cplpy-review"));
  check("(e) and the page tells the reader to confirm with a counselor", /Confirm with the .* and a counselor\./.test(root.querySelector(".cplpy-main .cplpy-sure").textContent));

  // (f) links and toggles
  check("(f) no link is a bare #", [...root.querySelectorAll("a")].every((a) => a.getAttribute("href") && a.getAttribute("href") !== "#"));
  check("(f) the catalog link opens the source, in a new tab, and says so", (() => {
    const a = root.querySelector(".cplpy-source a");
    return a.getAttribute("href") === rec.source_url && a.target === "_blank" && /opens in a new tab/.test(a.textContent);
  })());
  check("(f) each choice is a labeled group", [...root.querySelectorAll(".cplpy-pick")].every((g) => g.getAttribute("role") === "group" && g.getAttribute("aria-label")));
  const ask = root.querySelector("a.cplpw-rask");
  check("(f) Ask Sierra carries the program's question", ask && /^sierra\/\?ask=/.test(ask.getAttribute("href")) && decodeURIComponent(ask.getAttribute("href")).includes(rec.college));
  check("(f) no emoji or icon stands in for a label", !/[\u{1F300}-\u{1FAFF}✅✔◆]/u.test(root.textContent));
}
// ── (e) signed in ──
{
  const w = freshWindow(true);
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  const rec = w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158");
  T._roepView.who = "college";
  T._renderRoepProgram(root, rec);
  const sec = root.querySelector(".cplpy-review"), gaps = root.querySelector(".cplpw-rgaps");
  const measures = () => [...root.querySelectorAll(".cplpw-rmeasures tbody tr")].map((r) => [...r.children].map((c) => c.textContent));
  check("(e) a signed-in reviewer's check stands below the public part, each measure with its finding", !!sec && root.querySelector(".cplpy-sheet").compareDocumentPosition(sec) === w.Node.DOCUMENT_POSITION_FOLLOWING
    && measures().some((m) => m[0] === "Courses" && /the state lists/.test(m[1])) && measures().some((m) => m[0] === "Units") && [...root.querySelectorAll(".cplpw-rmeasures th")].every((h) => /^(col|row)$/.test(h.scope)), measures());
  check("(e) a note carries no button (filing is the harvest tab's write)", gaps && gaps.querySelectorAll("button").length === 0);
  check("(d) and where the college's map stands", sec.textContent.includes(rec.display.map.text));
  const to = words(root, "Catalog check");
  press(w, to);
  check("(e) the college's side leads there", w.document.activeElement === sec.querySelector("h3"));

  /* A record that found none of the 235 courses the state lists read as 235 notes (Citrus College's Cal-GETC, 45031; Sam,
     2026-12-30). Each reason is one line now, with its count, and its courses in a fold; the measures stand first, the
     lowest first. */
  const many = [...Array(235)].map((_, i) => "TST " + (100 + i)), c = JSON.parse(JSON.stringify(rec)), state = "Citrus College's program record in the state's curriculum inventory";
  const gap = (text, coci) => ({ kind: "Catalog and state file differ", owner: "college", where: state, text, coci });
  c.source_url = "https://catalog.example.edu/ge"; c.catalog_year = "2026-2027";
  c.display.checks = { coverage: { placed: 0, listed: 235 }, arithmetic: "incomplete", additions: 0, reviewer: null, checked: null, flags: [{ code: "units_dont_add_up", words: "Measured above." }, { code: "text_truncated", words: "The page's text ran past the reader's limit." }],
    confidence_bar: { value: 9, factors: { source: 100, catalog_year: 100, heading_match: 20, unit_arithmetic: 30, course_list_match: 10 }, discounts: { text_truncated: 0.9 } } };
  c.display.figure = Object.assign({}, c.display.figure, { total: { min: null, max: null } });
  c.display.gaps = many.map((code) => gap("The state's Program Course File lists " + code + "; the reader found it Cal-GETC section not in the text. The program points at " + code + " CCC000399665, Active in COCI."))
    .concat(gap("The state's Program Course File lists ECON 101; the reader found it not in the text; catalog lists ECON C2002 Principles of Macroeconomics instead."),
      gap("The catalog prints EAR-41 for this program, and the state's Program Course File carries it there: the program points at EAR-41 CCC000123456, Inactive in COCI; COCI's current EAR-41 is CCC000654321.", [{ code: "EAR-41", status: "Inactive", program_ccn: "CCC000123456", current_ccn: "CCC000654321" }]),
      gap("The catalog prints ART 1, ART 2 for this program; the state's Program Course File does not list them."),
      { kind: "No printed total", owner: "procedure", where: "x", text: "The catalog prints no program total, so the units cannot be checked against one." },
      { kind: "Reader's note", owner: "procedure", where: "x", text: "The source page is Option I." });
  T._roepView.who = "college";
  T._renderRoepProgram(root, c);
  const rows = [...root.querySelectorAll(".cplpw-rgaps ul")].map((u) => [...u.children].map((l) => l.textContent.replace(/\s+/g, " ")));
  check("⭐ (e) 235 courses the page does not print are one line, with the courses in a fold", rows[0].length === 4 && /^Only in the state’s list: 235 courses\. Cal-GETC section not on the catalog page\./.test(rows[0][0])
    && root.querySelectorAll(".cplpw-rgap details").length === 1 && root.querySelector(".cplpw-rgap details").textContent.includes("TST 100, TST 101") && root.querySelector(".cplpw-rgap details").textContent.includes("TST 334"), rows[0].map((r) => r.slice(0, 120)));
  check("(e) a course the catalog prints under another number says which", rows[0][1] === "Only in the state’s list: ECON 101. Not on the catalog page; catalog lists ECON C2002 Principles of Macroeconomics instead.", rows[0][1]);
  check("(e) an old course record names the current one", rows[0][2] === "Inactive course record in COCI: EAR-41 (CCC000123456, now CCC000654321).", rows[0][2]);
  check("(e) and the catalog's own additions stand by code", rows[0][3] === "Only in the catalog: ART 1, ART 2.", rows[0][3]);
  check("⭐ (e) the measures come first, the lowest first, each with its score", measures().map((m) => m[0] + " " + m[2]).join("|") === "Courses 10|Page heading 20|Units 30|Catalog page 100|Catalog year 100"
    && measures()[0][1] === "None of the 235 the state lists" && measures()[2][1] === "No printed total", measures());
  check("(e) what a measure says is not said again among the notes", rows[1].join("|") === "The page's text ran past the reader's limit.|The source page is Option I.", rows[1]);
  check("(e) the page read is a link", root.querySelector(".cplpw-rmeasures a").href === "https://catalog.example.edu/ge");

  /* The same record once the build hands over the state's own list (display.state_blocks; Sam, 2026-12-30: "shouldn't we
     list the course cards from coci but note that they aren't matched with the catalog yet?"). */
  const row = { college: c.college, control_number: c.control_number, program_title: c.title, award: c.award, measure: "units",
    record: Object.assign({}, c.record, { blocks: [{ name: "Cal-GETC", rule: "all", courses: [] }] }),
    display: Object.assign({}, c.display, { courses: Object.fromEntries(many.map((code) => [code, { title: "Course " + code }])),
      state_blocks: [{ name: "Courses on the state's list", kind: "state_list", rule: null, courses: many.map((code) => ({ code, units: null })) }] }) };
  row.display.courses["TST 300"].here = { credentials: ["Emergency Medical Technician"], exhibits: [], recs_n: 1 };
  row.display.courses["TST 299"].adopt = { credentials_n: 1, colleges_n: 1, credentials: [{ credential: "Emergency Medical Technician", colleges: ["Norco College"] }] };
  const cardsOn = () => [...root.querySelectorAll("li.cplpw-rtile")].map((li) => (/TST \d+/.exec(li.textContent) || [""])[0]).filter(Boolean);   // Cal-GETC's own area cards stand below them
  ["student", "college"].forEach((who) => {
    T._roepView.who = who;
    T._renderRoepProgram(root, T._roepFromRow(row));
    const said = root.textContent.replace(/\s+/g, " ");
    check("⭐ (e) " + who + ": the state's courses stand as cards, said to be not matched yet", cardsOn().length === 24 && /Courses on the state's list ?Not matched with the catalog yet\./.test(said), cardsOn().length);
    check("(e) " + who + ": the courses with credit come first, then the ones that could have it", cardsOn().slice(0, 3).join("|") === "TST 300|TST 299|TST 100", cardsOn().slice(0, 3));
    check("(e) " + who + ": no rule is claimed for them", !/All of these|Choose 1 course|Required courses/.test(said));
  });
  const all = [...root.querySelectorAll("button")].filter((b) => b.textContent === "All 235 courses")[0];
  check("(e) one press shows the rest", !!all && (all.click(), cardsOn().length === 235) && ![...root.querySelectorAll("button")].some((b) => b.textContent === "All 235 courses"), cardsOn().length);
  check("(e) the record itself stays as it was filed", row.record.blocks.length === 1 && !row.record.blocks[0].courses.length);
}

// ── (b) a record with no CPL, and (g) outcomes ──
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  const none = w.CPL_PATHWAYS_ROEP.programs.find((p) => !p.display.figure.up_to);
  T._renderRoepProgram(root, none);
  check("(b) a program with no CPL says so instead of printing zero",
    DRIVE.pageParts(root).says.includes("No course here earns credit yet.") && !/up to 0|\b0 units|0 of \d+ courses/i.test(root.textContent), DRIVE.pageParts(root).says);
  check("(g) a record without outcomes shows no outcomes section",
    (none.record.program.outcomes || []).length > 0 || !root.querySelector(".cplpw-routcomes"));

  const withOut = JSON.parse(JSON.stringify(none));
  withOut.record.program.outcomes = ["Demonstrate knowledge of safety guidelines for ironworkers.", "Explain job function differences between structural and reinforcing."];
  T._renderRoepProgram(root, withOut);
  const det = root.querySelector("details.cplpw-routcomes");
  check("(g) outcomes show as printed, one per item",
    det && [...det.querySelectorAll("li")].map((li) => li.textContent).join("|") === withOut.record.program.outcomes.join("|"));
  check("(g) the summary counts them", det && /\(2\)/.test(det.querySelector("summary").textContent));
  // Outcomes added from another page than the program's own (checks.plo_handover, S880) never say the catalog.
  const said = (application) => {
    T._renderRoepProgram(root, Object.assign({}, withOut, { plo: application ? { application } : null }));
    return root.querySelector("details.cplpw-routcomes").textContent;
  };
  check("(g) the catalog's own outcomes say the catalog, and nothing about a department",
    [null, "own_page", "catalog_section"].every((a) => /^Program learning outcomes \(2\)/.test(said(a)) && /Copied word for word from the \S* ?catalog\./.test(said(a)) && !/department/.test(said(a))), said(null));
  check("(g) a department's list says who set it, and names the college's outcomes page instead of the catalog",
    /^Program learning outcomes \(2\)/.test(said("department_set")) && /Set by the department for all its programs\./.test(said("department_set"))
    && /from the college’s learning outcomes page\./.test(said("department_set")) && !/catalog/.test(said("department_set")), said("department_set"));
  check("(g) outcomes from the public curriculum view name it instead of the catalog",
    /from the college’s public curriculum view\./.test(said("public_view")) && !/catalog|department/.test(said("public_view")), said("public_view"));

  const broken = { key: "x", college: "X", title: "Y" };
  T._renderRoepProgram(root, broken);
  check("(b) a record the build lacks says so", /This program’s catalog record did not load\./.test(root.textContent));

  // Record shape 5 (Sam, Open Asks Sheet 78 card 2): a page that prints the degree total with
  // general education and no major total names both figures, and the bar stays off.
  const some = w.CPL_PATHWAYS_ROEP.programs.find((p) => p.display.figure.up_to);
  const deg = JSON.parse(JSON.stringify(some));
  deg.measure = "units";
  deg.display.figure.measure = "units";
  deg.display.figure.total = { min: null, max: null };
  deg.display.figure.degree = { total: { min: 64, max: 68 }, ge: { min: 34, max: 38 }, ge_pattern: "CalGETC", electives_fill: false };
  deg.display.checks = Object.assign({}, deg.display.checks, { arithmetic: "equal", against: "degree" });
  T._renderRoepProgram(root, deg);
  const dsays = DRIVE.pageParts(root).says;
  check("(b) a degree total printed with general education is named as that, and no major total is made up",
    /^64 to 68 units with general education\. /.test(dsays) && !/in the major|undefined|null/.test(dsays), dsays);
}

// ── (h) a read map places each course in its term (S340) ──
// Santa Monica's Barbering map is read: every course the map names sits in the term the
// display build placed it in (display.map.placed, never matched on the page), a course
// it never names waits in the tray, and CPL here is said in words.
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  const rec = w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "smc_43767");
  check("(h) the build holds Santa Monica's read map", rec && rec.display.map.status === "read");
  if (rec) {
    T._roepView.lay = "term"; T._roepView.who = "college";
    T._renderRoepProgram(root, rec);
    const m = rec.display.map;
    const fold = root.querySelector(".cplpw-rmap").closest("details");
    check("(h) the map is one fold, open where the address says by term", fold.open && fold.querySelector("summary").textContent === "Term-by-term map");
    const terms = [...root.querySelectorAll(".cplpw-rterm")];
    check("(h) one box per term the map prints, labeled as printed",
      terms.length === m.terms.length && terms.every((t, i) => t.querySelector("h4").textContent.startsWith(m.terms[i].label)),
      terms.length + " vs " + m.terms.length);
    const bad = Object.keys(m.placed).filter((code) => {
      const t = terms[m.placed[code]];
      return !t || ![...t.querySelectorAll("li")].some((li) =>
        li.getAttribute("data-code") === code || (li.getAttribute("data-codes") || "").split(",").includes(code));
    });
    check("(h) every placed course is in the term the build placed it in", !bad.length, bad.join(","));
    const tray = [...root.querySelectorAll(".cplpw-rtray li")].map((li) => li.firstChild.textContent);
    check("(h) the tray holds only the courses the map never names", JSON.stringify(tray) === JSON.stringify(m.not_placed), tray.join(","));
    const here = [...root.querySelectorAll(".cplpw-rterm li.here")];
    check("(h) a term's CPL mark is said in words", here.length > 0 && here.every((li) => /\bCPL\b/.test(li.querySelector(".cpl").textContent)));
    check("(h) the map's GE and elective slots show as printed, never as a course",
      [...root.querySelectorAll(".cplpw-rterm li.slot")].some((li) => /SMC GE Area/.test(li.textContent)));
    const link = root.querySelector(".cplpw-rmap a");
    check("(h) the fold links the college's map", link && link.getAttribute("href") === m.url);
    check("(h) and keeps the build's own note about it for reviewers", !root.textContent.includes(m.text));
    // Sheet 47 card 9: the figure along a read map, stated from the build.
    check("(h) the fold states the figure along the college's map, from the build",
      root.querySelector(".cplpw-rmap").textContent.includes("Up to " + rec.display.figure.path + " units of credit along this map."), root.querySelector(".cplpw-rmap").textContent.slice(0, 200));
    const cer = w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158");
    T._renderRoepProgram(root, cer);
    check("(h) a program with no read map states no figure along one", !root.querySelector(".cplpw-rmap") && !/along this map/i.test(root.textContent));
    T._roepView.lay = "req";
    T._renderRoepProgram(root, rec);
    check("(h) the fold starts closed otherwise", !root.querySelector(".cplpw-rmap").closest("details").open);
  }
}

// ── (i) the map's pick inside a choice, on its card (S341) ──
// Neither read map names a pick today: Irvine Valley's leaves its Art lists as open slots
// and requires ART 85 (which its electives list again), and Santa Monica's prints Salon
// Experience as a choice of all four courses. A fixture map that names one stands in.
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  T._roepView.lay = "req"; T._roepView.who = "college";
  // The cards of one course; the second is the one a later group lists again.
  const tileOf = (code) => allCards(w, root).filter((t) => t.getAttribute("data-code") === code);
  const marked = () => allCards(w, root).flatMap((t) => [...t.querySelectorAll(".cplpw-rmark")]).filter((n) => /On the college's map/.test(n.textContent));

  const real = w.CPL_PATHWAYS_ROEP.programs.filter((p) => p.display.map && p.display.map.status === "read");
  check("(i) the build holds four read maps", real.length === 4, real.map((p) => p.key).join(","));
  // Mt. San Antonio's Fire Technology map names the academy route inside the choose
  // block (FIRE 86 and KINF 53, Fall of Year 2): the first real pick on a read map.
  const fireRec = real.find((p) => p.key === "mtsac_03086");
  if (fireRec) {
    T._renderRoepProgram(root, fireRec);
    check("(i) Fire Technology's map marks FIRE 86 and KINF 53 as its pick, with their term",
      JSON.stringify(marked().map((n) => n.closest(".cplpw-rtile").getAttribute("data-code"))) === JSON.stringify(["FIRE 86", "KINF 53"])
      && marked().every((n) => /Fall Semester \(Year 2\)/.test(n.textContent)), marked().map((n) => n.textContent).join(" | "));
  }
  // Its Early Childhood Education map prints both practicum sequences in one term, so
  // it recommends neither (roepGroupSplit).
  const eceRec = real.find((p) => p.key === "mtsac_33876");
  if (eceRec) {
    T._renderRoepProgram(root, eceRec);
    check("(i) a map naming both options of one choice marks no pick in either", marked().length === 0,
      marked().map((n) => n.closest(".cplpw-rtile").getAttribute("data-code")).join(","));
  }
  real.filter((p) => p.key !== "mtsac_03086" && p.key !== "mtsac_33876").forEach((p) => {
    T._renderRoepProgram(root, p);
    check("(i) " + p.key + " marks no pick, since its map names none inside a choice", marked().length === 0
      && !/On the college's map/.test(allCards(w, root).flatMap((t) => [...t.querySelectorAll(".cplpw-ralt")]).map((n) => n.textContent).join("")));
  });

  const smc = JSON.parse(JSON.stringify(real.find((p) => p.key === "smc_43767")));
  const term = smc.display.map.terms.find((t) => t.items.some((it) => it.kind === "choice"));
  term.items = term.items.map((it) => it.kind === "choice"
    ? { kind: "course", codes: ["COSM 95B"], units: "2", text: "COSM 95B · Salon Experience · 2 units" } : it);
  T._renderRoepProgram(root, smc);
  const pick = tileOf("COSM 95B")[0];
  check("(i) a course the map names inside a choice says so in words, with its term",
    pick && /On the college's map/.test(pick.textContent) && pick.textContent.includes(term.label), pick && pick.textContent);
  check("(i) the other courses of that choice carry no mark",
    ["COSM 95A", "COSM 95C"].every((k) => !/On the college's map/.test((tileOf(k)[0] || {}).textContent || "x")));
  check("(i) a required course the map places carries no pick mark",
    !/On the college's map/.test((tileOf("COSM 77")[0] || {}).textContent || "x"));

  const ivc = JSON.parse(JSON.stringify(real.find((p) => p.key === "ivc_10265")));
  const req = ivc.record.blocks.find((b) => b.rule === "all");
  const c40 = req.courses.find((c) => c.code === "ART 40");
  c40.alternatives = [{ code: "ART 99", units: 3 }];
  ivc.display.map.terms[0].items = ivc.display.map.terms[0].items.map((it) => it.codes[0] === "ART 40"
    ? { kind: "course", codes: ["ART 99"], units: "3", text: "ART 99 | Fixture | Major | 3" } : it);
  T._renderRoepProgram(root, ivc);
  const alt = tileOf("ART 40")[0] && tileOf("ART 40")[0].querySelector(".cplpw-ralt");
  check("(i) the map's pick between two courses joined by or is marked on that course",
    alt && /ART 99[^]*On the college's map, Semester 1/.test(alt.textContent), alt && alt.textContent);
  check("(i) and the course the map passes over carries no mark",
    !/On the college's map/.test([...tileOf("ART 40")[0].querySelectorAll(".cplpw-rmark")].map((n) => n.textContent).join("")));
  const art85 = tileOf("ART 85").find((t) => /additional 6 units/i.test(((t.parentNode.previousElementSibling || {}).textContent) || ""));
  check("(i) a course a required block holds is no pick where an elective list repeats it",
    art85 && !/On the college's map/.test(art85.textContent), art85 && art85.textContent);
}

// ── (j) a map's courses off the program's list (sheet 50 card 4, S346) ──
// A map is accepted when the listed courses it names outnumber its off-list ones; each
// off-list course stays in its term and says, in words, that the college recommends it
// outside the program. Mt. San Antonio's Fire Technology map names KINF 51A, 51B, 52A.
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  const rec = w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "mtsac_03086");
  check("(j) the build holds Fire Technology's read map", rec && rec.display.map.status === "read");
  if (rec) {
    T._roepView.lay = "term"; T._roepView.who = "college";
    T._renderRoepProgram(root, rec);
    const outs = [...root.querySelectorAll(".cplpw-rterm li.outside")];
    check("(j) each off-list course shows in its term", JSON.stringify(outs.map((li) => li.getAttribute("data-codes")))
      === JSON.stringify(["KINF 51A", "KINF 51B", "KINF 52A"]), outs.map((li) => li.getAttribute("data-codes")).join(","));
    check("(j) each says in words that the college recommends it outside the program",
      outs.every((li) => /Recommended, outside the program/.test(li.textContent)));
    check("(j) the note names the off-list courses once",
      /The map also names 3 courses outside the program: KINF 51A, KINF 51B, KINF 52A\./.test(root.querySelector(".cplpw-rmap").textContent));
    check("(j) a listed course carries no outside mark",
      ![...root.querySelectorAll(".cplpw-rterm li.outside")].some((li) => /FIRE/.test(li.getAttribute("data-codes") || "")));
    const smc = w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "smc_43767");
    T._renderRoepProgram(root, smc);
    check("(j) a map with nothing off the list shows no outside mark and no such note",
      !root.querySelector("li.outside") && !/also names/.test(root.querySelector(".cplpw-rmap").textContent));
    T._roepView.lay = "req";
  }
}

// ── (k) COCI's word on a mismatched course, COCI's units, and a unit difference kept (Sam, 2026-10-11) ──
// "list them with a chip noting the Coci status so the college can follow up if needed";
// "State the units from COCI when the program at the college does not"; "Preserve the unit
// difference and highlight with a chip". The failures this guards: a course COCI carries on the
// program Inactive shown only as off the list; a blank where the catalog prints no units; a unit
// difference the page hides.
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  const rec = JSON.parse(JSON.stringify(w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158")));
  rec.record.blocks[0].courses.push({ code: "EMS 80", units: null, alternatives: [], catalog_addition: true });
  rec.display.courses["EMS 80"] = { title: "Paramedic Field Externship", units_from_state_file: 9,
    coci: { status: "Inactive", program_ccn: "CCC000584685", current_ccn: "CCC000616276" } };
  rec.display.checks.units_differ = { blocks: [29.5, 31.5], printed: [30.5, 30.5] };
  T._roepView.lay = "req"; T._roepView.who = "college";
  T._renderRoepProgram(root, rec);
  const tile = root.querySelector('.cplpy-main .cplpw-rtile[data-code="EMS 80"]');
  check("(k) a course COCI carries on the program under another status names it in words, with both control numbers",
    !!tile && /In COCI\s*Inactive on this program \(CCC000584685\); current version CCC000616276/.test(tile.textContent), tile && tile.textContent);
  check("(k) where the catalog prints no units, COCI's show", !!tile && tile.querySelector(".u").textContent === "9 units",
    tile && tile.querySelector(".u") && tile.querySelector(".u").textContent);
  press(w, tile.querySelector(".cplpw-rcode"));
  check("(k) and the course's sidebar says they are COCI's", root.querySelector(".cplpw-cside-head .u").textContent === "9 units (COCI)", root.querySelector(".cplpw-cside-head .u").textContent);
  const differ = root.querySelector(".cplpy-main .cplpw-rdiffer");
  check("(k) a unit difference is kept, and said above the requirements",
    !!differ && /^Units differ/.test(differ.textContent) && /The blocks add to 29\.5–31\.5 units; the catalog prints 30\.5 units\./.test(differ.textContent),
    differ && differ.textContent);
  check("(k) the chips are drawn on tokens, never a raw color", !/\.cplpw-rdiffer[^"]*#[0-9a-fA-F]{3,6}/.test(SRC));
  // Sam, 2026-10-11, Cerritos 02226: a program pointing at a retired version of a course the
  // college still offers lists it ("it shouldn't matter that they have older inactive versions").
  rec.display.courses["EMS 80"].coci.listed = true;
  T._renderRoepProgram(root, rec);
  // The course is open beside the page, so its card's own details are in its panel.
  const side2 = root.querySelector(".cplpw-cside");
  check("(k) a course listed through an older version says so, naming both versions",
    !!side2 && /In COCI\s*the program lists an older version \(CCC000584685, Inactive\); current version CCC000616276/.test(side2.textContent) &&
    !/Inactive on this program/.test(side2.textContent), side2 && side2.textContent);
  T._roepView.who = "public";
  T._renderRoepProgram(root, rec);
  check("(k) a student's page leaves COCI's word to the college", root.querySelector(".cplpw-cside h3").textContent === "EMS 80" && !/In COCI/.test(root.textContent));
  T._roepView.who = "college";
}

// ── (m) A noncredit program's hours as estimated equivalent units (Sam, 2026-10-11) ──
// "apply a carnegy unit conversion to list equivalent units and note they are equivalent, not awarded
// units"; then "I'm a little afraid they'll be misconstrued as real units rather than estimated
// equivalents"; "Let's use lecture rate". The display build converts (16-18 hours a unit, in half units);
// the page only reads it.
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  const rec = w.CPL_PATHWAYS_ROEP.programs.find((p) => p.measure === "hours" && p.display.equivalent_units &&
    p.display.equivalent_units.total.min != null);
  T._roepView.lay = "req"; T._roepView.who = "college";
  if (rec) T._renderRoepProgram(root, rec);
  const line = root.querySelector(".cplpy-main .cplpw-requiv");
  const e = rec && rec.display.equivalent_units;
  check("(m) a noncredit program states its hours as estimated equivalent units, not awarded units",
    !!line && /^About [0-9.]+ equivalent units?\. An estimate, not awarded units\.$/.test(line.textContent) && line.title.indexOf("at the lecture rate, 16–18 hours a unit (Title 5 section 55002.5)") > -1 &&
    Math.abs(Number((line.textContent.match(/^About ([0-9.]+) equivalent units?/) || [])[1]) - e.total.min) < 0.05,
    line && line.textContent);
  const hourly = rec && allCards(w, root).find((t) => ((rec.display.courses[t.getAttribute("data-code")] || {}).equivalent_units || [])[0]);
  check("(m) a course's card states its printed hours alone", !!hourly && /^[0-9.,]+( to [0-9.,]+)? hours$/.test(hourly.querySelector(".u").textContent), hourly && hourly.querySelector(".u").textContent);
  if (hourly) press(w, hourly.querySelector(".cplpw-rcode"));
  const eqTile = root.querySelector(".cplpw-cside-head .u");
  check("(m) and its sidebar carries the estimated equivalent beside them", !!eqTile && /hours \(about [0-9.]+ units?, estimated equivalent\)$/.test(eqTile.textContent),
    eqTile && eqTile.textContent);
  const w2 = freshWindow();
  const root2 = w2.document.getElementById("cpl-pathways-root");
  w2.CPL_PATHWAYS_TAB._roepView.lay = "req";
  w2.CPL_PATHWAYS_TAB._renderRoepProgram(root2, w2.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158"));
  check("(m) a units program shows no equivalent line", !root2.querySelector(".cplpw-requiv") && !/estimated equivalent|equivalent units/.test(root2.textContent));
}

// ── (l) Recommended electives as their own block, and the careers the catalog names (Sam, 2026-10-11) ──
{
  const w = freshWindow();
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  const rec = JSON.parse(JSON.stringify(w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158")));
  rec.record.blocks.push({ name: "Recommended Electives", rule: "recommended", minimum: null, option_group: null,
    stated: { min: null, max: null }, courses: [{ code: "WELD 100", units: 3, alternatives: [] }] });
  rec.record.program.careers = ["ironworker", "rigger"];
  T._roepView.lay = "req"; T._roepView.who = "college";
  T._renderRoepProgram(root, rec);
  check("(l) a recommended block reads as recommended, never as required",
    DRIVE.pageParts(root).groups.includes("Recommended electives") && !/Recommended electives, choose/.test(root.textContent), DRIVE.pageParts(root).groups.join(" | "));
  rec.record.blocks[rec.record.blocks.length - 1].name = "Electives";
  T._renderRoepProgram(root, rec);
  check("(l) and says so where its heading does not", DRIVE.pageParts(root).groups.includes("Electives, recommended, not required"), DRIVE.pageParts(root).groups.join(" | "));
  // The careers are a stop of their own, except on the pathway whose careers are written by hand with their pay.
  const lone = Object.assign({}, rec, { college: "Example College", control_number: "99999" });
  T._renderRoepProgram(root, lone);
  const last = DRIVE.pageParts(root).stops.pop();
  check("(l) the careers the catalog names are the page's last stop", !!last && last.textContent === "CareerIronworkerand 1 more career", last && last.textContent);
}

opened.then(() => {
  let failed = 0;
  for (const [name, ok, why] of results) {
    if (!ok) { failed++; console.log("FAIL " + name + (why !== undefined ? "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]" : "")); }
  }
  console.log((results.length - failed) + "/" + results.length + " CPL Pathways catalog-record view checks passed");
  if (failed) process.exit(1);
});
