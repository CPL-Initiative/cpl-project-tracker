// A college's page in CPL Pathways (Sam, 2026-12-27, on the mock of the nine views: "looks beautiful! yes, matching the
// mock is good"). cpl_pathways_college.js draws it at #cpl-pathways/college/<name>.
//
// WHAT THIS GUARDS, each a way the page could mislead:
//   (a) a figure that is not the rows it opens. The card before this page said 308 where 305 were records: it counted the
//       course maps as programs. Every figure, on both sides and signed in, is pressed here and its rows are counted;
//   (b) a general education pattern counted as a program, or a program taken for one (Sam, 2026-11-28): San Francisco's
//       45768 is a pattern and moves no count anywhere, its high school diploma, 31602, is a program;
//   (c) a program dropped, or shown as if it were certain: a low bar is said on its row, a program out of the current
//       catalog stands apart with its bar, and nothing is called taught out;
//   (d) the college's side without its work: its CPL plan, its extract and its briefing in sight, the next steps, the
//       credentials to adopt first, and Request Adopt opening the one form there is, with nothing sent. The cards of the
//       college's staff beside those two lists are held by tests/cpl_pathways_mine.test.js;
//   (e) an address that worked before this page and does not now;
//   (f) a reviewer's checks on the public page, or left behind at sign-out;
//   (g) a late or a failed read shown as zero, or as a college with no programs;
//   (h) a page redrawn under a reader's hand;
//   (i) a pathway's programs in several rows, or an order that is not what the page says;
//   (j) the look: plain words, tokens, headings, a control's own name.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_college.test.js`).
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
const { txt } = V;
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const SF = "City College of San Francisco", CERR = "Cerritos College", NORCO = "Norco College", SANTA = "Santa Ana College";
const at = (college, more) => "#cpl-pathways/college/" + encodeURIComponent(college) + (more || "");
const FLAG = "The page prints only some of the courses the state lists for this program.", GONE = "A read of the college's whole catalog listing found no page for this program.";
/* San Francisco as the publish step marks it (kb/_build_pathways_index.py): two programs, a pattern, a low bar and a
   program its current catalog does not print. */
const withSF = (l) => {
  l.colleges.push(SF);
  l.rows.push([5, "31000", "Registered Nursing", 1, 0, 4, 1, 0, 20], [5, "31602", "High School Diploma", 3, 0, 0, 2, 0, 20], [5, "45768", "Cal-GETC", 2, 0, 12, 3, 0, 60]);
  l.n = l.rows.length; l.ge = [l.n - 1]; l.low_under = 70; l.flags = [FLAG, GONE]; l.low = [[l.n - 3, 45, [0]]]; l.absent = [[5, "16000", "Office Skills, Old Form", 2, 20, 1]];
  return l;
};
// Two colleges' pathways as kb/_build_program_ladders.py files them: the pathway a person drew, and one of three programs.
const stop = (level, control, title) => ({ level, control_number: control, title });
const WAYS = {
  "cerritos.json": Object.assign({}, V.LADDERS["cerritos.json"], { pathways: [{ id: "42158", title: "Apprenticeship: Field Ironworkers", stops: [stop("associate", "42158", "Apprenticeship: Field Ironworkers"), stop("bachelor", null, "B.S., Field Ironworker Supervisor")] }] }),
  "norco.json": Object.assign({}, V.LADDERS["norco.json"], { pathways: [{ id: "50002", title: "Construction Technology", stops: [stop("certificate", "50003", "Ironworking Fundamentals"), stop("associate", "50002", "Construction Technology"), stop("bachelor", "50009", "Construction Management")] }] })
};
const recs = (n) => ({ colleges: V.CREDENTIALS.colleges, sectors: V.CREDENTIALS.sectors, credentials: V.CREDENTIALS.credentials.concat(Array.from({ length: n }, (_, i) => (
  { t: "Trade Card " + String.fromCharCode(65 + i), i: "State Board", s: "46", p: 2, ai: 1, a: Array.from({ length: 1 + (i % 2) }, (_, k) => [k ? 3 : 1, 2, ""]), c: [[2, i ? "AUTO " + (10 + i) : "AUTO 1, AUTO 2, AUTO 3"]] }))) });
const figures = (p) => [...p.root.querySelectorAll(".cplpf-lead button, .cplpc .cplpf-fig, .cplpc .cplpm-fig, .cplpc .cplps-more button")].filter(p.shown);
const count = (t) => Number((/\d[\d,]*/.exec(t) || ["NaN"])[0].replace(/,/g, ""));

(async () => {
  // ── (a) every figure is the rows it opens ──
  let p, tried = 0, off = [];
  for (const college of [CERR, NORCO, SANTA, SF]) for (const side of ["Student", "College"]) {
    p = await V.open({ hash: at(college), list: withSF, credentials: recs(5), ladders: WAYS });
    await p.press(side);
    const here = at(college) + (side === "College" ? "/mine" : ""), names = figures(p).map(txt).filter((t) => /\d/.test(t));
    for (const t of names) {
      const b = figures(p).find((x) => txt(x) === t), n = count(t);
      b.click(); await p.settle();
      const panel = p.w.document.querySelector("#cplpw-panel:not([hidden])");   // a figure of the staff's cards opens there
      const rows = panel ? [...panel.querySelectorAll(".cplps-rows > li")] : p.at() === here ? p.ways(p.part("Credentials to adopt first")) : p.rows(); tried++;
      if (rows.length !== n) off.push([college, side, t, p.at(), rows.length]);
      if (panel) { [...panel.querySelectorAll("button")].find((x) => txt(x) === "Close").click(); await p.settle(); }
      if (p.at() !== here) await p.back();
      if (p.at() !== here) off.push(["Back from " + t, p.at()]);
    }
    p.w.close();
  }
  check("⭐ (a) every figure on four colleges' pages, on both sides, opens exactly the rows it counts, and Back returns", tried >= 24 && !off.length, [tried, off]);
  p = await V.open({ hash: at(NORCO) });
  check("⭐ (a) the programs in all are the records: a degree from the state's own list is no program record", p.lead() === "3 programs. CPL counts in 2 of them." && /^All \(3\)/.test((await p.press("See all 3 programs"), txt(p.root.querySelector("#cplpwl-filters")))), [p.lead(), txt(p.root.querySelector("#cplpwl-filters"))]);
  const maps = p.buttons().find((b) => /^Course maps \(/.test(txt(b)));
  maps.click(); await p.settle();
  check("(a) and it stands under Course maps, with its own count", txt(maps) === "Course maps (1)" && p.at() === at(NORCO, "/programs/map") && p.rows().length === 1, [txt(maps), p.at(), p.rows()]);
  const none = p.buttons().find((b) => /^No CPL yet \(/.test(txt(b)));
  none.click(); await p.settle();
  check("\u2b50 (a) the programs that earn no credit yet are one press away, at an address of their own (Sam, 2026-12-28)", txt(none) === "No CPL yet (1)" && p.at() === at(NORCO, "/programs/none") && p.rows().length === 1, [txt(none), p.at(), p.rows()]);
  p.w.close();

  // ── (b) the general education patterns ──
  const before = V.ROWS.length + 3, above0 = V.ROWS.filter((r) => r[5] > 0).length;
  p = await V.open({ list: withSF });
  check("⭐ (b) the front page counts one program fewer than the file has rows, the pattern, and nothing else moves", txt(p.figure(/^programs at /)) === String(before - 1) && txt(p.figure("programs where CPL counts")) === String(above0 + 1) && txt(p.figure("colleges")) === "6", [txt(p.figure(/^programs at /)), txt(p.figure("programs where CPL counts")), txt(p.figure("colleges"))]);
  p.figure(/^programs at /).click(); await p.settle();
  check("⭐ (b) the list of every program leaves it out, and keeps the high school diploma", p.rows().length === before - 1 && !p.rows().includes("Cal-GETC") && p.rows().includes("High School Diploma"), p.rows());
  p.w.location.hash = "#cpl-pathways/search/cal-getc"; await V.tick(20); await p.settle();
  check("(b) so does a search", !p.ways().length && /No program is named “cal-getc”/.test(txt(p.root)), p.ways());
  p.w.location.hash = at(SF); await V.tick(20); await p.settle();
  const ge = p.part("General education patterns");
  check("⭐ (b) 45768 moves no figure of its college's, and 31602 is one of its programs", p.lead() === "2 programs. CPL counts in 1 of them.", p.lead());
  check("⭐ (b) and it stands on that page under its own heading, said to be in no figure", ge && p.ways(ge).join() === "Cal-GETC" && ge.querySelector("h3").title === "In no figure on this page." && !p.ways(p.part("Programs where CPL counts")).includes("Cal-GETC"), ge && txt(ge));
  await p.press("Cal-GETC");
  check("⭐ (b) where it opens its record", p.at() === at(SF, "/record/45768/public"), p.at());
  p.w.close();
  p = await V.open({ hash: at(NORCO), list: withSF });
  check("(b) a college with none says nothing of them", !p.part("General education patterns"));
  p.w.close();
  const src = ["", "_front", "_guide", "_search", "_college"].map((f) => fs.readFileSync("cpl_pathways" + f + ".js", "utf8")).join("\n").replace(/^\s*\/\/.*$|\/\*[^]*?\*\//gm, "");
  check("⭐ (b) no page holds a copy of the rule that knows a pattern: the published list marks it", !/IGETC|Cal-GETC|GE-Breadth/i.test(src));

  // ── (c) what is not certain ──
  p = await V.open({ hash: at(SF), list: withSF });
  const nurse = [...p.root.querySelectorAll(".cplpc .cplps-rows > li")].find((li) => /Registered Nursing/.test(txt(li))), fold = p.root.querySelector("details.cplps-gone");
  check("⭐ (c) a student reads a low bar in its place, and who has the final word, never what the checks found", txt(nurse.querySelector(".cplps-low")) === "Confidence 45 of 100. Confirm with the college's catalog and a counselor.", txt(nurse));
  check("⭐ (c) a program out of the current catalog is shown apart, folded, with its low bar and the reason, and no figure counts it", fold && !fold.open && txt(fold.querySelector("summary")) === "Not in current catalog (1)" && [...fold.querySelector("li").children[0].children].map(txt).join("|") === "Office Skills, Old Form|Certificate, control number 16000.|Confidence 20 of 100. " + GONE && fold.querySelector("summary").title === "Active on the state’s list, and in no figure on this page.", fold && [txt(fold), fold.querySelector("summary").title]);
  const viewAs = async (who) => { p.w.CPL_PATHWAYS_FRAME.parts()[who].click(); await new Promise((r) => setTimeout(r, 80)); };
  await viewAs("college");
  const asCollege = [...p.root.querySelectorAll(".cplpc .cplps-rows > li")].find((li) => /Registered Nursing/.test(txt(li)));
  check("⭐ (c) the college reads what its checks found beside the same bar", !!asCollege && txt(asCollege.querySelector(".cplps-low")) === "Confidence 45 of 100. " + FLAG, asCollege && txt(asCollege));
  await viewAs("student");
  check("⭐ (c) nothing says a program is taught out: that is the college's word alone", !/teach\s*-?\s*out|taught out/i.test(txt(p.root)) && !/Mark Teachout|teachout/i.test(src));
  p.w.close();
  p = await V.open({ list: withSF });
  p.w.CPL_COMMONS = { confBar: (x) => { const b = p.w.document.createElement("span"); b.className = "cmn-cbar"; b.textContent = String(Math.round(x * 100)); return b; } };
  p.w.location.hash = at(SF); await V.tick(20); await p.settle();
  check("(c) the bar is the one every COBI view shares, with its number beside it", [...p.root.querySelectorAll(".cplpc .cmn-cbar")].map(txt).join() === "45,20", [...p.root.querySelectorAll(".cplpc .cmn-cbar")].map(txt));
  p.w.close();

  // ── (d) as a college ──
  p = await V.open({ hash: at(SANTA), credentials: recs(5), adopt: true });
  const boxes = () => [...p.root.querySelectorAll(".cplpc > .cplpf-box")].filter(p.shown).map((b) => txt(b.querySelector("h3, summary")));
  const tools = () => [...p.root.querySelectorAll(".cplpf-tools button, .cplpf-tools a")].filter(p.shown).map(txt);
  check("(d) a student sees the programs where CPL counts, and none of the college's work", boxes().join() === "Programs where CPL counts" && !tools().length && !/Adopt/.test(txt(p.root)), [boxes(), tools()]);
  await p.press("College");
  check("⭐ (d) a college sees its next steps, the credentials to adopt first, its programs, then its own cards, and nothing after them", boxes().join("|") === "Next steps|Credentials to adopt first|Programs with CPL to adopt|Records to review|Progress" && !p.root.querySelector(".cplpc > details"), boxes());
  check("⭐ (d) with its CPL plan, its extract and its briefing in sight at the top", tools().join("|") === "Create My College CPL Plan|Download CPL Extract|Briefing", tools());
  const creds = p.part("Credentials to adopt first"), said = [...creds.querySelectorAll(".cplps-rows > li")].map(txt);
  const step = p.part("Next steps"), top = txt(step.querySelector(".cplps-rows > li"));
  check("⭐ (d) the strongest is the first step, with the college's own course and the colleges that give CPL, and stands nowhere else", /^Adopt OSHA 30/.test(top) && /Santa Ana teaches CNST 1\. 2 colleges give CPL\./.test(top) && !/OSHA 30/.test(txt(creds)), [top, txt(creds)]);
  check("⭐ (d) the list goes on from it, two of them, each with the same", said.length === 2 && said.every((t) => /Santa Ana teaches AUTO 1\d\. 2 colleges give CPL\./.test(t)) && [...creds.querySelectorAll("button")].some((b) => txt(b) === "See all 5"), said);
  await p.press("See all 5");
  check("⭐ (d) See all opens the rest in place, the keyboard on the first of them", p.ways(creds).length === 5 && creds.querySelectorAll(".cplps-rows > li")[2].contains(p.w.document.activeElement) && p.at() === at(SANTA, "/mine"), [p.ways(creds), p.at()]);
  check("(d) a long list of courses is cut in words, and a course is never cut in half", /Santa Ana teaches AUTO 1, AUTO 2 and AUTO 3\./.test(txt(creds)) && p.w.CPL_PATHWAYS_SEARCH.rows.taught("A 1, B 2, C 3, D 4, E 5, F 6") === "A 1, B 2, C 3 and 3 more courses", p.w.CPL_PATHWAYS_SEARCH.rows.taught("A 1, B 2, C 3, D 4, E 5, F 6"));
  const ask = [...step.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Request Adopt: OSHA 30");
  ask.click(); await p.settle();
  const panel = p.w.document.querySelector("#cplpw-panel");
  check("⭐ (d) Request Adopt opens the one form beside the page, on that credential, its course and this college", panel && !panel.hidden && ask.getAttribute("aria-controls") === "cplpw-panel" && ask.getAttribute("aria-expanded") === "true" && /^Request Adopt ?CNST 1/.test(txt(panel)) && /OSHA 30/.test(txt(panel)) && panel.querySelector("input[type=checkbox]").checked && [...panel.querySelectorAll("input")].some((i) => i.value === SANTA), panel && txt(panel).slice(0, 300));
  check("⭐ (d) and nothing is sent, nor stored", p.asked.every((a) => a.method === "GET") && !Object.keys(p.local).length && !Object.keys(p.per).length, [p.asked.filter((a) => a.method !== "GET"), p.local, p.per]);
  check("⭐ (d) the college's side has its own address, which a bookmark and a sign-in come back to", p.at() === at(SANTA, "/mine"), p.at());
  await p.press("Student");
  check("(d) a student's side leaves the work out, and its address too", boxes().join() === "Programs where CPL counts" && p.at() === at(SANTA), [boxes(), p.at()]);
  await p.press("College");
  await p.choose(p.root.querySelector(".cplpf-tools select"), NORCO);
  check("⭐ (d) another college opens its own page, on the same side", p.at() === at(NORCO, "/mine") && p.title() === NORCO && tools().join("|") === "Create My College CPL Plan|Download CPL Extract|Briefing", [p.at(), p.title(), tools()]);
  check("(d) one with no credential to adopt first says nothing of them", !p.part("Credentials to adopt first") && /^2 of 3 programs|^3 of 3 programs|^All 3/.test(p.lead()), p.lead());
  // jsdom lays nothing out: that no name is cut was measured in a browser over every college's name; this holds the rule it was measured on.
  const menu = p.root.querySelector(".cplpf-tools select");
  check("(d) the menu of colleges is as wide as the name it shows, so none is cut", menu.value === NORCO && menu.style.getPropertyValue("--cplpf-name") === String(NORCO.length) && /select \{ width:max\(250px, calc\(var\(--cplpf-name, 0\) \* \.54em \+ 48px\)\); max-width:100%;/.test(p.w.CPL_PATHWAYS_FRAME.CSS), [menu.value, menu.style.cssText]);
  await p.choose(p.root.querySelector(".cplpf-tools select"), "");
  check("(d) and Every college opens every program", p.at() === "#cpl-pathways/programs" && p.rows().length === V.ROWS.length, p.at());
  check("(d) the page threw nothing", !p.errors.length, p.errors);
  p.w.close();

  // ── (e) every address that worked still opens, and says its own name ──
  const old = ["", "/programs", "/programs/degree", "/programs/cert", "/programs/noncredit", "/programs/map", "/programs/here", "/programs/adopt", "/programs/consider", "/credentials", "/search/welding", "/search/welding/credentials", "/mine"], lost = [];
  for (const o of old) {
    p = await V.open({ hash: at(CERR, o) });
    p.w.CPL_SESSION.stashReturnTab("cpl-pathways");
    const reports = JSON.parse(p.local.cpl_sb_return_tab).tab, page = p.root.querySelector(o === "" || o === "/mine" ? ".cplpc" : /^\/search\/[a-z]+$/.test(o) ? ".cplps" : "#cplpw-list");
    if (p.at() !== at(CERR, o) || "#" + reports !== at(CERR, o) || !page || p.errors.length) lost.push([o, p.at(), reports, !!page, p.errors]);
    p.w.close();
  }
  check("⭐ (e) what the five old cards, their filters, a search and the college's own staff opened keeps its address", !lost.length, lost);
  p = await V.open({ hash: at(CERR, "/none") });
  check("(e) the old word for no pathway chosen opens the page", !!p.root.querySelector(".cplpc") && p.title() === CERR);
  p.w.close();
  p = await V.open({ hash: at("El Camino") });
  check("⭐ (e) a college asked for by the state's spelling opens under the catalog's", p.title() === "El Camino College" && p.lead() === "2 programs. CPL counts in all of them.", [p.title(), p.lead()]);
  p.w.close();

  // ── (f) the records to review: the College view's, for anyone; a signed-in reviewer also sees those that fail a check ──
  const lowOne = (l) => { l.low = [[2, 62, [0]]]; l.flags = ["Few of its courses match."]; return l; };
  const PASS = { coverage: true, invented: true, arithmetic: "equal" }, bad = { coverage: false, invented: true, arithmetic: "equal" };
  const checks = { [CERR]: [{ control_number: "42158", checks: PASS, loaded_at: "2026-12-20T00:00:00Z" }, { control_number: "41001", checks: bad, loaded_at: "2026-12-20T00:00:00Z" }, { control_number: "41002", checks: PASS, loaded_at: "2026-12-20T00:00:00Z" }] };
  const beside = () => p.w.document.querySelector("#cplpw-panel:not([hidden])"), asList = async () => { [...beside().querySelectorAll("button")].find((b) => txt(b) === "See as a list").click(); await p.settle(); };
  const counted = (label) => p.fig(label) && txt(p.fig(label).querySelector("b"));
  p = await V.open({ hash: at(CERR), checks, list: lowOne });
  check("⭐ (f) a student sees no record to review on the page, and none is asked for (Sam, 2026-12-30)", !/Records to review|Catalog check|low confidence|confirmed|fail a check/i.test(txt(p.root)) && !p.asked.some((a) => /select=control_number,checks/.test(a.url)));
  await p.press("College");
  check("⭐ (f) a college sees them with no sign-in: its programs with low confidence, and none that a reviewer alone sees",
    !!p.part("Records to review") && counted("program with low confidence") === "1" && !/fails? a check/.test(txt(p.root)), txt(p.root).slice(-300));
  p.fig("program with low confidence").click(); await p.settle(); await asList();
  check("⭐ (f) and the figure leads to them, in the panel and as a list", p.at() === at(CERR, "/programs/low") && p.rows().join() === "Ironworker Safety", [p.at(), p.rows()]);
  p.w.close();
  p = await V.open({ hash: at(CERR), checks, reviewer: true, list: lowOne });
  check("⭐ (f) a signed-in reviewer in the student's view sees the student's page", !/Records to review|Catalog check/.test(txt(p.root)));
  await p.press("College");
  check("⭐ (f) signed in both figures stand, below the programs", counted("program with low confidence") === "1" && counted("program that fails a check") === "1" && !!(p.part("Programs with CPL to adopt").compareDocumentPosition(p.part("Records to review")) & 4), txt(p.part("Records to review")));
  for (const [label, to, title] of [["program with low confidence", "/programs/low", "Ironworker Safety"], ["program that fails a check", "/programs/fail", "Welding"]]) {
    p.fig(label).click(); await p.settle();
    if (/check/.test(label)) check("(f) with the line on the college's program data", /disagrees with the state's course list/.test(txt(beside().querySelector(".cplpw-colstat"))), txt(beside()));
    await asList();
    check("⭐ (f) " + label + ": the figure leads to them", p.at() === at(CERR, to) && p.rows().join() === title, [p.at(), p.rows()]);
    await p.back();
  }
  p.who.current = null; p.w.dispatchEvent(new p.w.CustomEvent("cpl-session-changed")); await p.settle();
  check("⭐ (f) signing out takes the reviewer's figure away", !/fails? a check/.test(txt(p.root)) && !!p.part("Records to review"));
  p.w.close();
  p = await V.open({ hash: at(CERR), checks: "down", reviewer: true });
  await p.press("College");
  check("(f) checks that could not be read say so, and count nothing", !p.fig(/check/) && /did not load\. Reload to try again\./.test(txt(p.part("Records to review"))), txt(p.part("Records to review")));
  p.w.close();

  // ── (g) late, failed, empty ──
  p = await V.open({ hash: at(NORCO), hold: true });
  check("(g) while the list is read the page says so, with no figure", p.title() === NORCO && p.lead() === "Reading the programs…" && !/\b0\b/.test(txt(p.root.querySelector(".cplpc"))) && !p.ways().length, [p.title(), p.lead(), txt(p.root.querySelector(".cplpc"))]);
  await p.land();
  check("⭐ (g) and stands once it lands, at the address it was opened by", /^3 programs\./.test(p.lead()) && p.at() === at(NORCO), [p.lead(), p.at()]);
  p.w.close();
  p = await V.open({ hash: at(NORCO), table: true });
  check("⭐ (g) programs in and their credit not yet: the count of programs stands, and no credit is given as none", p.lead() === "3 programs. Counting CPL…" && !/No course has CPL/.test(txt(p.root)), [p.lead(), txt(p.root).slice(0, 300)]);
  await p.land();
  check("(g) then the credit", p.lead() === "3 programs. CPL counts in 2 of them.", p.lead());
  p.w.close();
  p = await V.open({ hash: at(NORCO), down: true });
  check("⭐ (g) with the database out of reach the page says the live record did not load, never that the college has no program", p.title() === NORCO && /The live record did not load\. Reload to try again\./.test(txt(p.root)) && !/is not read yet/.test(txt(p.root)) && p.lead() === "" && p.at() === at(NORCO), [p.title(), p.lead(), txt(p.root).slice(0, 300), p.at()]);
  p.w.close();
  p = await V.open({ hash: at("Taft College") });
  check("(g) a college whose catalog has not been read says that, and not zero", /The catalog at Taft College is not read yet\./.test(txt(p.root)) && p.lead() === "" && p.title() === "Taft College", [p.title(), p.lead()]);
  p.w.close();
  p = await V.open({ hash: at("Taft College"), rows: [], list: (l) => { l.colleges.push("Taft College"); l.rows.push([5, "61000", "Welding", 1, 0, 0, 3, 0, 12], [5, "61001", "History", 1, 0, 0, 0, 0, 20]); l.n = l.rows.length; return l; } });
  check("⭐ (g) where no course earns credit yet, a student sees what already earns it at another college", p.lead() === "2 programs. Another college gives CPL for a course in 1 of them." && /3 of 12 courses have CPL at another college/.test(txt(p.root)) && p.ways().join() === "Welding", [p.lead(), p.ways()]);
  p.w.close();
  p = await V.open({ hash: at(NORCO), slow: true, ladders: WAYS });
  check("(g) while the college's own pathways are read no row stands, and the figures do", !p.ways().length && /^3 programs\./.test(p.lead()), [p.ways(), p.lead()]);
  await p.landWays();
  check("(g) and each stands once they are", p.ways().join("|") === "Management for Welding Shops|Construction Technology", p.ways());
  p.w.close();
  p = await V.open({ hash: at(CERR), loader: "late" });
  while (p.queue.length) await p.next();
  check("⭐ (g) an address opened while the files are still on their way opens the page", p.title() === CERR && !!p.root.querySelector(".cplpc") && p.at() === at(CERR) && !p.errors.length, [p.title(), p.at(), p.errors]);
  p.w.close();
  p = await V.open({ hash: at(CERR), loader: "late", without: "cpl_pathways_college.js" });
  while (p.queue.length) await p.next();
  check("⭐ (g) and where its own file never comes, the college's List stands in its place", txt(p.root.querySelector(".cplpw-h")) === CERR && p.rows().length >= 3 && p.at() === at(CERR) && !p.errors.length, [txt(p.root).slice(0, 200), p.at(), p.errors]);
  p.w.close();

  // ── (h) the reader's hand ──
  p = await V.open({ hash: at(SANTA), credentials: recs(5), slowCredentials: true });
  await p.press("College");
  const programs = p.part("Programs with CPL to adopt"), held = programs.querySelector("button"); held.focus();
  held.dispatchEvent(new p.w.Event("pointerdown", { bubbles: true }));
  await p.landCredentials();
  check("⭐ (h) what lands while a finger is down waits for it to lift", !p.part("Credentials to adopt first") && programs.contains(held));
  p.w.dispatchEvent(new p.w.Event("pointerup")); await p.settle();
  check("⭐ (h) then it is drawn, and the programs stay as they were, the keyboard with them", !!p.part("Credentials to adopt first") && p.part("Programs with CPL to adopt") === programs && programs.contains(held) && p.w.document.activeElement === held);
  p.w.close();

  // ── (i) one row a pathway ──
  p = await V.open({ hash: at(NORCO), ladders: WAYS });
  const li = [...p.root.querySelectorAll(".cplpc .cplps-rows > li")].map(txt);
  check("⭐ (i) a pathway's programs share a row, most credit first", li.length === 2 && /^Management for Welding Shops.*20 of 21 courses have CPL/.test(li[0]) && /^Construction TechnologyA certificate, an associate degree and a bachelor’s degree3 of 12 courses have CPL/.test(li[1]), li);
  const tops = p.root.querySelector(".cplpc .cplps-top"), card = p.part("Programs where CPL counts"), above = (a, b) => !!(a && b && a.compareDocumentPosition(b) & 4);
  check("⭐ (i) every program is behind the page's one filled button, beside the heading and above the rows (Sam, 2027-01-01)", p.root.querySelectorAll(".cplpc .cplpf-go:not(.second)").length === 1 && txt(tops && tops.querySelector(".cplpf-go:not(.second)")) === "See all 3 programs" && txt(tops.firstElementChild) === "Programs where CPL counts" && above(tops, card.querySelector(".cplps-rows")), [...p.root.querySelectorAll(".cplpc .cplpf-go")].map(txt));
  check("⭐ (i) the ones with CPL are behind an outlined button in the same row, and no row carries a button of its own", txt(tops.querySelector("button.cplpf-go.second")) === "See all 2 with CPL" && !card.querySelector(".cplps-rows .cplpf-go") && !card.querySelector(":scope > .cplps-more"), txt(tops));
  await p.press("College");
  const adopt = p.part("Programs with CPL to adopt");
  check("⭐ (i) as a college, the one with the most credit first, then the most to adopt, and its title says so", p.ways(adopt).join("|") === "Management for Welding Shops|Construction Technology" && adopt.querySelector("h3").title === "Most CPL first, then most to adopt", [p.ways(adopt), txt(adopt)]);
  p.w.close();
  p = await V.open({ hash: at(CERR), ladders: WAYS });
  await p.press("Field Ironworkers");
  check("⭐ (i) the pathway a person drew opens at its degree, and the trail leads back to the college", p.at() === at(CERR, "/record/42158/public") && p.trail() === "CPL Pathways / Cerritos College / Field Ironworkers", [p.at(), p.trail()]);
  await p.press(CERR);
  check("(i) which is the page it was", p.at() === at(CERR) && p.ways().length > 0, p.at());

  // ── (j) the look ──
  const file = fs.readFileSync("cpl_pathways_college.js", "utf8"), code = file.replace(/^\s*\/\/.*$|\/\*[^]*?\*\//gm, "");
  await p.press("College");
  check("(j) tokens, never a raw hex, and no typed-in college or figure", !/#[0-9a-fA-F]{3,8}\b/.test(code) && !p.w.CPL_COLLEGE_SHORT.some((r) => code.includes(r.canonical)));
  check("(j) plain words, never an emoji or an icon", !/\p{Extended_Pictographic}/u.test(txt(p.root)));
  check("(j) no heading opens on How, What, Where, When, Why, Who or Which", [...p.root.querySelectorAll("h1,h2,h3,h4,summary")].every((h) => !/^(How|What|Where|When|Why|Who|Which)\b/.test(txt(h))));
  check("(j) one title, then headings a level down", p.root.querySelectorAll("h2").length === 1 && [...p.root.querySelectorAll(".cplpc h1, .cplpc h2")].length === 0);
  check("⭐ (j) a control's spoken name starts with the words on it", p.buttons().every((b) => !b.getAttribute("aria-label") || b.getAttribute("aria-label").startsWith(txt(b))), p.buttons().filter((b) => b.getAttribute("aria-label") && !b.getAttribute("aria-label").startsWith(txt(b))).map((b) => [txt(b), b.getAttribute("aria-label")]));
  const sides = [p.barAlone()];
  await p.press("Student"); sides.push(p.barAlone());
  check("(j) the one bar stands in each side's header, with nothing of hers under it", sides.join() === "true,true", sides);
  check("(j) the site's file list serves it", fs.readFileSync(".github/pages_allowlist.txt", "utf8").includes("publish cpl_pathways_college.js"));
  p.w.close();

  // ── (q) a question another tab hands over (Sierra Training, "Try it in: My College") ──
  {
    const Q = "How many of our courses take CPL for welding?";
    for (const [where, hash, box] of [["a college's page", at(CERR, "/mine"), ".cplpf-find input"], ["the front page", "#cpl-pathways/mine", "#cplpf-words"]]) {
      const q = await V.open({ hash: "#dashboard", credentials: recs(5), sierra: true }), sent = [];
      q.w.CPL_SIERRA_BAR.ask = (x) => sent.push(x);
      q.w.CPL_PATHWAYS_QUESTION = Q; q.w.location.hash = hash; await q.settle();
      const held = q.w.document.querySelector(box);
      check("⭐ (q) " + where + " holds the question in its own box, the keyboard with it, and sends nothing", !!held && held.value === Q && q.w.document.activeElement === held && !sent.length && q.at() === hash, [held && held.value, q.w.document.activeElement.className, sent, q.at()]);
      held.form.dispatchEvent(new q.w.Event("submit", { bubbles: true, cancelable: true })); await q.settle();
      check("(q) the reader sends it from there: " + where, sent.length === 1, sent.length);
      await q.leave("dashboard"); await q.leave("cpl-pathways");
      const boxes = [...q.w.document.querySelectorAll("#cplpf-words, .cplpf-find input")];
      check("⭐ (q) it is read once: the tab opened again holds no question", q.w.CPL_PATHWAYS_QUESTION === null && boxes.length > 0 && boxes.every((x) => x.value === ""), [q.w.CPL_PATHWAYS_QUESTION, boxes.map((x) => x.value)]);
      q.w.close();
    }
  }

  // ── (z) COCI prints some colleges' programs in capitals; the college's own file reads in title case on its page (S880).
  // #5734 and #5737 each mended one reader and left this page in capitals, so this opens the page itself. ──
  {
    const loud = JSON.parse(JSON.stringify(WAYS["norco.json"])), said = new Set();
    (function up(x) { if (x && typeof x === "object") for (const k of Object.keys(x)) if (k === "title") { x[k] = x[k].toUpperCase(); said.add(x[k]); } else up(x[k]); })(loud);
    const q = await V.open({ hash: at(NORCO), ladders: Object.assign({}, WAYS, { "norco.json": loud }) }), found = [];
    for (const side of ["Student", "College"]) { await q.press(side); found.push([side, [...said].filter((t) => q.root.textContent.includes(t)), q.root.textContent.includes("Construction Technology")]); }
    check("⭐ (z) a college's file in capitals reads in title case on its page, for a student and for the college", said.size === 3 && found.every((f) => !f[1].length && f[2]), found);
    q.w.close();
  }

  let wrong = 0;
  for (const [n, ok, why] of results) { if (!ok) wrong++; console.log((ok ? "PASS  " : "FAIL  ") + n + (!ok && why !== undefined ? "  — " + JSON.stringify(why).slice(0, 900) : "")); }
  console.log("\n" + (results.length - wrong) + "/" + results.length + " checks passed: a college's page in CPL Pathways");
  process.exit(wrong ? 1 : 0);
})().catch((e) => { results.filter((r) => !r[1]).forEach((r) => console.log("FAIL  " + r[0], r[2])); console.error(e); process.exit(1); });
