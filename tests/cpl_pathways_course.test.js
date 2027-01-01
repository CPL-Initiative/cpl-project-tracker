// CPL Pathways: a course beside its program's page, and Get credit below it (Sam, 2026-12-27, on the mock of the nine
// views: "looks beautiful! yes, matching the mock is good"). cpl_pathways_course.js draws both.
//
// Guards the ways they could mislead:
//   (a) an address that opens the wrong thing, or a Close that leaves its own step behind for Back to stop on;
//   (b) a read of the learning outcomes that failed, passed off as none collected; an older read shown for the newest;
//   (c) a credential that earns the course, dropped because MAP cannot open its exhibit by its code; or one such code, or
//       too many of them, that keeps the rest from opening the college's page;
//   (d) a match at other colleges where no other college is on the shared ID (INDT M1152: four Cerritos courses), or a
//       shared ID that promises transfer;
//   (e) an official course number beside any text but the state's own;
//   (f) a student's own next step behind what a college could do, or a request sent by opening the form;
//   (g) what a student has, said wrong once they change it;
//   (h) Sierra's floating button over the page, whose header already offers her;
//   (i) the look: a link underlined at rest, a raw color, a glyph for a word, a label that opens on a question;
//   (j) a sister college's outcomes shown as this college's own, or where it has its own.
// The bar's frame and the card's marks are tests/cpl_pathways_get_credit.test.js's and _compact_cards'.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_course.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const V = require("./cpl_pathways_views_page.js");
const DRIVE = require("./cpl_pathways_drive.js");
const { txt, course, all, earns, record } = V;
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const CER = "Cerritos College", NORCO = "Norco College", DEGREE = "A.S. Degree";
const at = (college, control, more) => "#cpl-pathways/college/" + encodeURIComponent(college) + "/record/" + control + (more == null ? "/public" : more);
const COURSE = "/course/IWAP%2040.63", iron = (more) => at(CER, "42158", more);
const REAL = (() => { const w = new JSDOM("", { runScripts: "outside-only" }).window; w.eval(fs.readFileSync("cpl_pathways_roep_data.js", "utf8")); return JSON.parse(JSON.stringify(w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158"))); })();
// Every kind of number a course can carry, a code MAP cannot open beside one it can, and more exhibits than it opens at once.
const many = { credentials: [], exhibits: [] };
for (let i = 1; i <= 11; i++) many.exhibits.push({ exhibit: "MAPX-A" + i + "-1-001", title: "Card " + i, credential: "Card " + i, type: "Industry Certification", recs: [] });
const two = earns("Rigging Card", "MAPX-R&G-1-001"); two.exhibits.push({ exhibit: "MAPX-RIG-1-001", title: "Rigging Exam", credential: "Rigging Exam", type: "CREDIT BY EXAM", recs: [] }, { exhibit: "", title: "Rigging Portfolio", credential: "Rigging Portfolio", type: "Portfolio Review", recs: [] });
const KINDS = record(NORCO, "50001", "Management for Welding Shops", DEGREE, [all("Required Courses", ["CID 1", "CCN 1", "MID 1", "BARE 1", "RIG 1", "TEN 1"].map((c) => course(c, 3)))], {
  "CID 1": { title: "Weld Basics", ids: [{ kind: "C-ID", id: "WELD 120", title: "Introduction to Welding" }], identity: { kind: "CCR", id: "WELD 120" }, here: earns("OSHA 30", "x-osha") },
  "CCN 1": { title: "Statistics", ids: [{ kind: "CCN", id: "STAT C1000", title: "Introduction to Statistics" }, { kind: "C-ID", id: "MATH 110", title: "Introduction to Statistics" }] },
  "MID 1": { title: "Shop Layout", ids: [{ kind: "M-ID", id: "WELD M1001", title: "Shop Layout" }], identity: { kind: "CCR", id: "WELD M1001" } },
  "BARE 1": { title: "Writing" }, "RIG 1": { title: "Rigging", here: two }, "TEN 1": { title: "Cards", here: many }
}, { total: 18, up: 9 });
const RECORDS = { [CER + "|42158"]: REAL, [NORCO + "|50001"]: KINDS };
// The shared courses as kb/_build_pathways_index.py cuts them: only an ID that two colleges or more are on is in the file.
const INDT = { at: "2026-12-28", colleges: ["American River College", CER, "San Jose City College"], courses: { "INDT M1149": [[0, "IW 160", "Lead Hazard", 2], [1, "IWAP 40.63", "IW - Structural Lead Hazard", 2], [2, "IRON 160", "Lead Hazard, First Aid", 1.5]] } };
const WELD = { at: "2026-12-28", colleges: [NORCO, "Santa Ana College", "Chaffey College", "Butte College", "Citrus College"], courses: { "WELD 120": [[1, "WELD 5", "Welding Basics", 3], [0, "CID 1", "Weld Basics", 3]], "WELD M1001": [[1, "WELD 7", "Layout", 1], [2, "WELD 8", "", null], [3, "WLD 9", "Layout", 2], [4, "WLD 10", "Layout", 2], [4, "WLD 11", "Layout Lab", 1]] } };
const STATE = { cid: [{ descriptor: "WELD 120", description: "The state’s text on welding, whole and unchanged; it runs to two clauses." }], ccn: [{ ccn: "STAT C1000", description: "The state’s text on statistics." }] };
const read = (run, kind, outcomes, more) => Object.assign({ course_code: "IWAP 40.63", kind, heading: "", outcomes, fingerprint: run + kind, read_run: run, source_kind: "course_outline", source_url: "https://example.org/cor/" + run, loaded_at: "2026-11-10T12:00:00Z" }, more);
const OUTCOMES = [read(2, "slo", ["An older outcome."]), read(3, "slo", ["Identify lead on a job site.", "Choose the respirator the work asks for."]), read(3, "objective", ["Describe the rule on lead."])];
const LANDING = "https://cpldashboardcccco.azurewebsites.net/www.cerritos.edu", CONTACTS = [{ college: CER, landing_page_url: LANDING }, { college: NORCO, landing_page_url: LANDING }];

const panel = (p) => p.root.querySelector(".cplpw-cside"), bar = (p) => p.root.querySelector(".cplpw-gbar");
const card = (p, code) => DRIVE.cardOf(p.w, p.root, code);   // its option opened, where it stands in one
const code = (p, c) => card(p, c).querySelector("button.cplpw-rcode");
const word = (from, t) => [...from.querySelectorAll("button, a")].find((b) => (typeof t === "string" ? txt(b) === t : t.test(txt(b))));
const click = async (p, n) => { n.dispatchEvent(new p.w.Event("click", { bubbles: true })); await p.settle(); await V.tick(20); await p.settle(); };
const open = (more, o) => V.open(Object.assign({ hash: iron(more), records: RECORDS, outcomes: OUTCOMES, elsewhere: { INDT, WELD }, official: STATE, contacts: CONTACTS }, o));
const heads = (n) => [...n.querySelectorAll("h4")].filter((h) => { for (let x = h; x && x !== n; x = x.parentNode) if (x.hidden) return false; return true; }).map(txt);
const src = (p) => { const f = bar(p) && bar(p).querySelector("iframe"); return f && f.getAttribute("src"); };
const collected = /collected/i;

(async () => {
  let p, s;
  // ── (a) the address, and the way back ──
  p = await open(COURSE + "/public");
  s = panel(p);
  check("⭐ (a) a course opens from its own address, beside the page and never over it", !!s && txt(s.querySelector("h3")) === "IWAP 40.63" && s.parentNode === p.root.querySelector(".cplpw-rsplit") && s.previousElementSibling && p.at() === iron(COURSE + "/public"), [p.at(), !!s]);
  check("(a) under its code, its name and its units", txt(s.querySelector(".cplpyc-sub")) === "IW - Structural Lead Hazard, 2 units", txt(s.querySelector(".cplpyc-sub")));
  check("(a) its card says so, and an arrival takes nobody's place on the page", card(p, "IWAP 40.63").classList.contains("open") && code(p, "IWAP 40.63").getAttribute("aria-expanded") === "true" && !s.contains(p.w.document.activeElement));
  check("(a) the trail names the course, after its program", txt(p.root.querySelector(".cplpf-trail")) === "CPL PathwaysCerritos CollegeField IronworkersIWAP 40.63", txt(p.root.querySelector(".cplpf-trail")));
  await click(p, word(s, "Close"));
  check("⭐ (a) Close leaves the program's own address, and the keyboard on the course's code", !panel(p) && p.at() === iron() && p.w.document.activeElement === code(p, "IWAP 40.63"), p.at());
  p.w.close();

  // On the site a step back is told as popstate, on which the tab opens again and its page goes to the top (tabs.js), and
  // only then as hashchange. Until S880 (2026-12-29) the reader's place was read on the second alone, so Close sent the
  // page to its top (live: 1166 to 0 on a phone, 591 to 0 on a wide screen).
  p = await open("/public");
  let stood = 0;
  Object.defineProperty(p.w, "pageYOffset", { configurable: true, get: () => stood });
  p.w.scrollTo = (x, y) => { stood = typeof x === "object" ? x.top : y; };
  let topped = 0;
  p.w.addEventListener("popstate", () => { topped++; p.w.scrollTo(0, 0); p.w.dispatchEvent(new p.w.CustomEvent("cpl-tab-activated", { detail: { tab: "cpl-pathways" } })); });
  await click(p, code(p, "IWAP 40.63"));
  stood = 700;
  await click(p, word(panel(p), "Close"));
  for (let k = 0; k < 8 && !topped; k++) await new Promise((r) => setTimeout(r, 60));
  await new Promise((r) => setTimeout(r, 60));
  check("⭐ (a) Close leaves the page where the reader stood, though the step back sends it to its top", topped === 1 && !panel(p) && stood === 700, topped + " " + stood);
  p.w.close();

  p = await open("/public");
  const steps = p.w.history.length;
  await click(p, code(p, "IWAP 40.63"));
  check("⭐ (a) a code pressed is one step, with the keyboard in the panel", p.at() === iron(COURSE + "/public") && p.w.history.length === steps + 1 && p.w.document.activeElement === panel(p).querySelector("h3"), [p.at(), p.w.history.length - steps]);
  await click(p, code(p, "IWAP 40.50"));
  check("(a) the next course takes the same step", p.at() === iron("/course/IWAP%2040.50/public") && p.w.history.length === steps + 1 && txt(panel(p).querySelector("h3")) === "IWAP 40.50" && !card(p, "IWAP 40.63").classList.contains("open"), [p.at(), p.w.history.length - steps]);
  await p.back();
  check("⭐ (a) so Back is the program, with no course open", p.at() === iron() && !panel(p), p.at());
  await p.forward();
  check("(a) and Forward the course again", p.at() === iron("/course/IWAP%2040.50/public") && !!panel(p) && txt(panel(p).querySelector("h3")) === "IWAP 40.50", p.at());
  await click(p, code(p, "IWAP 40.50"));
  await p.settle();
  check("(a) its own code closes it", !panel(p) && p.at() === iron(), p.at());
  p.w.close();
  // From the college's own page: a course opened and closed leaves no step of its own on the way back.
  p = await open("", { hash: "#cpl-pathways/college/Cerritos%20College" });
  const from = p.at();
  await click(p, [...p.root.querySelectorAll(".cplpc .cplps-t")].find((b) => /Ironworkers/.test(txt(b))));
  await click(p, code(p, "IWAP 40.63"));
  await click(p, word(panel(p), "Close"));
  await p.back();
  check("⭐ (a) a course closed leaves no step for Back to stop on", p.at() === from && !p.root.querySelector(".cplpy"), [from, p.at()]);
  p.w.close();
  p = await open("/course/iwap40.63/public");
  check("(a) a code typed loosely opens the course and takes its spelling", !!panel(p) && p.at() === iron(COURSE + "/public"), p.at());
  p.w.close();
  p = await open("/course/XYZ%201/credit/public");
  check("⭐ (a) a course the program does not list opens the program, at its own address", !panel(p) && !bar(p) && p.at() === iron() && p.root.querySelectorAll(".cplpy-main .cplpw-rtile").length > 5, p.at());
  p.w.close();

  // ── (b) the learning outcomes ──
  for (const [who, more] of [["student", "/public"], ["college", ""]]) {
    p = await open(COURSE + more, { outcomes: "down" });
    s = panel(p).querySelector(".learn");
    check("⭐ (b) " + who + ": a read that failed says so, and never that none were collected", /The learning outcomes did not load\./.test(txt(s)) && !collected.test(txt(panel(p))), txt(s));
    p.answer.outcomes = OUTCOMES;
    await click(p, word(s, "Try again"));
    check("(b) " + who + ": and Try again reads them", s.querySelectorAll("li").length === 2 && !/did not load/.test(txt(s)), txt(s));
    p.w.close();
  }
  p = await open(COURSE + "/public");
  s = panel(p);
  check("⭐ (b) the newest read alone, with where and when it was printed", [...s.querySelectorAll(".learn li")].map(txt).join("|") === "Identify lead on a job site.|Choose the respirator the work asks for." && !/An older outcome/.test(txt(s)) && /read 11\/10\/2026\.$/.test(txt(s.querySelector(".learn .src"))) && s.querySelector(".learn .src a").href === "https://example.org/cor/3", txt(s.querySelector(".learn")));
  check("(b) the objectives are folded, last, and counted", !s.querySelector(".aims details").open && txt(s.querySelector(".aims summary")) === "Course objectives (1)" && s.querySelector(".cplpw-cside-body").lastElementChild === s.querySelector(".aims"));
  await click(p, code(p, "IWAP 40.50"));
  check("(b) a course with none collected says so in one line", txt(panel(p).querySelector(".learn")) === "Learning outcomesNot collected for this course yet.", txt(panel(p).querySelector(".learn")));
  p.w.close();
  /* A sister college's outcomes (Sam, 2026-12-29). Guards: them shown as this college's own; them shown where the college
     has its own; a list that will not open passed off as anything but none on file. */
  const theirs = { college: NORCO, course_code: "IWAP-40.50", kind: "slo", outcomes: ["Mix a base to a printed ratio."], read_run: 9, loaded_at: "2026-12-14T00:00:00Z", source_url: "https://example.org/norco", source_kind: "course_outline" },
    list = (agree, alike) => ({ courses: { [CER]: { "IWAP 40.50": { from: NORCO, alike, agree }, "IWAP 40.63": { from: NORCO, alike: 100, agree: 99 } } } });
  p = await open("/course/IWAP%2040.50/public", { outcomes: OUTCOMES.concat([theirs]), sisters: list(77, 100) });
  let mine = txt(panel(p).querySelector(".learn"));
  check("⭐ (j) none on file here: a sister college's outcomes stand under its own name, with where they are printed", /None on file for Cerritos yet\. Norco College, in the same district, teaches this course with the same description, word for word\./.test(mine) &&
    txt(panel(p).querySelector(".learn h4.cplpyc-sister")) === "Learning outcomes at Norco College" && /Mix a base to a printed ratio\./.test(mine) && /As printed in the course outline of record, read 12\/1[34]\/2026/.test(mine), mine);
  check("(j) and the page says how often the two colleges' outcomes agree", /describe a course this alike, their outcomes agree 77 times in 100\./.test(mine) && /Confidence/.test(mine) && !/Not collected/.test(mine), mine);
  check("(i) the link to where they are printed rests without an underline", p.w.getComputedStyle(panel(p).querySelector(".learn .src a")).textDecoration === "none", p.w.getComputedStyle(panel(p).querySelector(".learn .src a")).textDecoration);
  await click(p, code(p, "IWAP 40.63"));
  mine = txt(panel(p).querySelector(".learn"));
  check("⭐ (j) a course with outcomes of its own shows its own alone", /Identify lead on a job site\./.test(mine) && !/Norco/.test(mine), mine);
  p.w.close();
  /* A report its site does not mark public is named, never linked (outline_links.js, S881). */
  p = await open("/course/IWAP%2040.50/public", { outcomes: OUTCOMES.concat([Object.assign({}, theirs, { source_url: "https://outlines.example.org/DynamicReports/AllFieldsReportByEntity/4?entityType=Course&reportId=9" })]), sisters: list(77, 100) });
  mine = txt(panel(p).querySelector(".learn"));
  check("⭐ (j) a report no list marks public is named without a link", /As printed in the course outline of record, read 12\/1[34]\/2026/.test(mine) && !panel(p).querySelector('.learn .src a'), mine);
  p.w.close();
  /* A common course with no objectives of its own shows the statewide outline's (S881). Guards: them shown as the college's
     own; them left folded where the course has nothing else; them in place of a sister college's outcomes. */
  const state = { college: CER, course_code: "IWAP 40.50", kind: "objective", outcomes: ["Explain a sound argument."], read_run: 20261231, loaded_at: "2026-12-31T12:00:00Z",
    source_url: "https://www.cccco.edu/template.pdf", source_kind: "other", source_system: "ccn_template" };
  p = await open("/course/IWAP%2040.50/public", { outcomes: OUTCOMES.concat([state]) });
  let aims = panel(p).querySelector(".aims");
  check("⭐ (k) the statewide outline's objectives name it as their source, with its address", !aims.hidden && /Explain a sound argument\.As printed in the statewide course outline, read 12\/3[01]\/2026\./.test(txt(aims)) &&
    aims.querySelector(".src a").href === state.source_url && !/ccn_template|college.s page/.test(txt(aims)), txt(aims));
  check("(k) and stand open where the course has no outcomes on file", aims.querySelector("details").open && /Not collected/.test(txt(panel(p).querySelector(".learn"))), txt(panel(p).querySelector(".learn")));
  p.w.close();
  p = await open("/course/IWAP%2040.50/public", { outcomes: OUTCOMES.concat([theirs, state]), sisters: list(77, 100) });
  aims = panel(p).querySelector(".aims");
  check("⭐ (k) a sister college's outcomes still stand above them", /Mix a base to a printed ratio\./.test(txt(panel(p).querySelector(".learn"))) && !aims.hidden && !aims.querySelector("details").open, txt(aims));
  p.w.close();
  p = await open("/course/IWAP%2040.50/public", { outcomes: OUTCOMES.concat([theirs]), sisters: list(58, 93) });
  check("(j) a description that is not word for word is said with its likeness", /with a description 93% the same\./.test(txt(panel(p).querySelector(".learn"))), txt(panel(p).querySelector(".learn")));
  p.w.close();
  for (const [why, more] of [["the list will not open", {}], ["the sister college's row is gone", { sisters: list(77, 100) }]]) {
    p = await open("/course/IWAP%2040.50/public", more);
    check("(j) " + why + ": the page says none collected, as before", txt(panel(p).querySelector(".learn")) === "Learning outcomesNot collected for this course yet.", txt(panel(p).querySelector(".learn")));
    p.w.close();
  }
  const printed = JSON.parse(JSON.stringify(REAL));
  printed.record.course_outcomes = [{ code: "IWAP 40.50", outcomes: ["Set a mixed base."], source_url: "https://example.org/catalog" }];
  p = await open("/course/IWAP%2040.50/public", { records: { [CER + "|42158"]: printed } });
  s = panel(p).querySelector(".learn");
  check("(b) and one whose outcomes the catalog's record prints shows those", /Set a mixed base\./.test(txt(s)) && /Copied word for word/.test(txt(s)), txt(s));
  p.w.close();

  // ── (c) what earns it ──
  p = await open(COURSE + "/public");
  s = panel(p).querySelector(".cplpw-rhere");
  check("⭐ (c) a student reads each credential that earns the course, once, and no code", txt(s.querySelector("h4")) === "Credentials that earn it at Cerritos" && [...s.querySelectorAll("li")].map(txt).join("|") === "Ironworker Apprenticeship, Lead Hazard|Ironworker Apprenticeship, Reinforcing, Period 4|Ironworker Apprenticeship, Structural, Period 4", [...s.querySelectorAll("li")].map(txt));
  await click(p, code(p, "IWAP 41.09"));
  await click(p, word(panel(p), "Get credit"));
  check("⭐ (c) a code MAP cannot open keeps its credential on the list, and the rest open the page", /OSHA 30/.test(txt(bar(p).querySelector(".list"))) && /Find MAP exhibit MAPCXA-E&R-1-001 on the college’s page\./.test(txt(bar(p).querySelector(".list"))) && src(p) === LANDING + "?Exhibit=MAPICA-RA4P7-1-001", [txt(bar(p).querySelector(".list")), src(p)]);
  p.w.close();
  p = await open("", { hash: at(NORCO, "50001", "/course/RIG%201") });
  s = [...panel(p).querySelectorAll(".cplpw-rhere li")];
  check("⭐ (c) a college reads each one's type and exhibit, and where to find one MAP cannot open", s.length === 3 && txt(s[0]) === "Rigging CardIndustry certification · MAP exhibit MAPX-R&G-1-001Find it on the college’s CPL page." && txt(s[1]) === "Rigging ExamCredit by exam · MAP exhibit MAPX-RIG-1-001Get credit" && txt(s[2]) === "Rigging PortfolioPortfolio review", s.map(txt));
  check("(c) and its button says which exhibit to a screen reader", word(s[1], "Get credit").getAttribute("aria-label") === "Get credit on MAP exhibit MAPX-RIG-1-001", s[1].innerHTML);
  await click(p, word(s[1], "Get credit"));
  check("(c) one exhibit opens the page on itself", src(p) === LANDING + "?Exhibit=MAPX-RIG-1-001", src(p));
  await click(p, code(p, "TEN 1"));
  s = panel(p).querySelector(".cplpw-rhere");
  check("(c) five of a long list show, and one word opens the rest", s.querySelectorAll("li:not([hidden])").length === 5 && !!word(s, "See all 11 credentials"));
  await click(p, card(p, "TEN 1").querySelector(".cplpw-rcpl"));
  check("⭐ (c) more exhibits than MAP opens at once still open the page, on every course, and the line says so", src(p) === LANDING && txt(bar(p).querySelector(".via")) === "Norco College’s CPL page, all courses" && bar(p).querySelectorAll(".list li").length === 11, [src(p), txt(bar(p).querySelector(".via"))]);
  p.w.close();

  // ── (d) the same course at other colleges ──
  p = await open(COURSE + "/public");
  s = panel(p).querySelector(".same");
  check("⭐ (d) the same course elsewhere, by college, never this one's own", [...s.querySelectorAll("li")].map(txt).join("|") === "American River CollegeIW 160, Lead Hazard, 2 units|San Jose City CollegeIRON 160, Lead Hazard, First Aid, 1.5 units", txt(s));
  check("⭐ (d) as evidence, on its shared ID, with no transfer guarantee", /^Planned Shared ID INDT M1149\. An evaluator decides\. No transfer guarantee\.$/.test(txt(s.querySelector(".src"))), txt(s.querySelector(".src")));
  for (const c of ["IWAP 40.11", "IWAP 41.03"]) {
    await click(p, code(p, c));
    check("⭐ (d) " + c + ", whose shared ID no other college is on, prints no line", !!panel(p) && txt(panel(p).querySelector("h3")) === c && !txt(panel(p).querySelector(".same")) && !/other colleges/i.test(txt(panel(p))), txt(panel(p).querySelector(".same")));
  }
  p.w.close();
  p = await open("/course/IWAP%2040.11/public", { elsewhere: { INDT: { at: "", colleges: [CER], courses: { "INDT M1152": [[0, "IWAP 40.11", "Welding", 2], [0, "IWAP 41.03", "Reinforcing", 2]] } } } });
  check("⭐ (d) nor would a file that listed only this college's own", !txt(panel(p).querySelector(".same")), txt(panel(p).querySelector(".same")));
  p.w.close();
  p = await open(COURSE + "/public", { elsewhere: "down" });
  check("(d) a file that did not come says so, and names no college", txt(panel(p).querySelector(".same")) === "Matches at other collegesThe other colleges’ courses did not load.", txt(panel(p).querySelector(".same")));
  p.w.close();
  p = await open("", { hash: at(NORCO, "50001", "/course/MID%201") });
  s = panel(p).querySelector(".same");
  check("(d) three show, one word opens the rest, and a missing title or unit leaves no gap", s.querySelectorAll("li:not([hidden])").length === 3 && !!word(s, "See all 4 colleges") && txt(s.querySelectorAll("li")[1]) === "Chaffey CollegeWELD 8" && txt(s.querySelectorAll("li")[3]) === "Citrus CollegeWLD 10, Layout, 2 unitsWLD 11, Layout Lab, 1 unit", [...s.querySelectorAll("li")].map(txt));
  await click(p, code(p, "CID 1"));
  s = panel(p).querySelector(".same");
  check("⭐ (d) a C-ID is the state's own number, so the line on transfer is an M-ID's alone", /Shared ID WELD 120\./.test(txt(s)) && !/transfer/.test(txt(s)), txt(s));

  // ── (e) its description ──
  s = panel(p).querySelector(".desc");
  check("⭐ (e) a course with a C-ID shows the state's text word for word, under its own heading", txt(s.querySelector("h4")) === "Official description" && txt(s.querySelector(".dtext")) === STATE.cid[0].description && /The state’s text for C-ID WELD 120, word for word\./.test(txt(s)), txt(s));
  await click(p, code(p, "CCN 1"));
  s = panel(p).querySelector(".desc");
  check("⭐ (e) with a common course number, that number's", txt(s.querySelector(".dtext")) === STATE.ccn[0].description && /common course number STAT C1000, word for word/.test(txt(s)) && !/MATH 110, word/.test(txt(s)), txt(s));
  await click(p, code(p, "MID 1"));
  s = panel(p).querySelector(".desc");
  check("(e) and an M-ID the college's own", txt(s.querySelector("h4")) === "Catalog description" && !/The state’s text/.test(txt(s)), txt(s));
  p.answer.official = "down";
  p.w.close();
  p = await open("", { hash: at(NORCO, "50001", "/course/CID%201"), official: "down" });
  s = panel(p).querySelector(".desc");
  check("⭐ (e) the state's file not read says so, and no other text takes its place", /The official description did not load\./.test(txt(s)) && !/COCI/.test(txt(s)), txt(s));
  p.w.close();

  // ── (f) the college's side, and the student's ──
  p = await open(COURSE);
  s = panel(p);
  check("⭐ (f) a college sees what else could earn it, who credits it, and one Request Adopt", heads(s).includes("Credentials that could earn it") && /Iron Workers Apprenticeship, H07\/H47\/H75\/H77Credited at American River College/.test(txt(s.querySelector(".could"))) && s.querySelectorAll(".could .cplpf-go").length === 1 && txt(s.querySelector(".could .cplpf-go")) === "Request Adopt", txt(s.querySelector(".could")));
  check("(f) and no ask of its own", ![...s.querySelectorAll("button")].some((b) => /^Get credit for/.test(b.getAttribute("aria-label"))) && !s.querySelector(".ask"));
  await click(p, code(p, "IWAP 40.50"));
  check("(f) a course nothing else could earn offers none", !panel(p).querySelector(".could"));
  await click(p, word(p.root.querySelector(".cplpf-who"), "Student"));
  await click(p, code(p, "IWAP 40.63"));
  // Sam, 2026-12-28: "should be an opportunity for everyone to see what's already approved and what could be adopted or requested".
  s = panel(p);
  check("⭐ (f) a student sees what else could earn it too, after their own next step, and asks for it with a quiet word", txt(s.querySelector(".ask .cplpf-go")) === "Get credit" && s.querySelector(".ask .cplpf-go").getAttribute("aria-label") === "Get credit for IWAP 40.63" && !!(s.querySelector(".ask").compareDocumentPosition(s.querySelector(".could")) & 4)
    && /Credited at American River College/.test(txt(s.querySelector(".could"))) && !s.querySelector(".could .cplpf-go") && !!word(s.querySelector(".could"), "Request Adopt"), txt(s));
  p.w.close();
  p = await open("", { hash: at(NORCO, "50001", "/course/BARE%201/public") });
  s = panel(p).querySelector(".ask");
  check("(f) a course nothing earns yet points to a person", /Ask the college what your training can earn here\./.test(txt(s)) && !!word(s, "Ask a counselor") && !panel(p).querySelector(".cplpw-rhere"), txt(s));
  p.w.close();

  // ── Get credit ──
  p = await open(COURSE + "/public");
  await click(p, word(panel(p), "Get credit"));
  s = bar(p);
  check("⭐ (a) Get credit takes the panel's place, below the page, at its own address", !panel(p) && !!s && p.at() === iron(COURSE + "/credit/public") && txt(s.querySelector(".cplpw-gbar-top h3")) + " " + txt(s.querySelector(".what")) === "Get credit at Cerritos College for IWAP 40.63", p.at());
  check("(c) the list to bring, the next step, and the college's own page", heads(s).join("|") === "Your list to bring|Your next step|Not enrolled yet?|Still choosing?" && s.querySelectorAll(".list li").length === 3 && src(p) === LANDING + "?Exhibit=MAPCXA-ILH-1-001,MAPICA-RA4P3-1-001,MAPICA-SA4P3-1-001", [heads(s), src(p)]);
  check("(c) a student's line on the page holds no code", txt(s.querySelector(".via")) === "Cerritos College’s CPL page", txt(s.querySelector(".via")));
  // Sam, 2026-12-29: "it's not really clear from a student point of view what to do--go to cfby.org or go to the college landing page."
  check("⭐ (c) one filled button, the college's own page, opened on what earns the course", s.querySelectorAll(".steps .cplpf-go").length === 1 && /^Request credit ?\(opens in a new tab\)$/.test(txt(s.querySelector(".steps .cplpf-go"))) && s.querySelector(".steps .cplpf-go").getAttribute("aria-label") === "Request credit at Cerritos College (opens in a new tab)" && s.querySelector(".steps .cplpf-go").href === src(p), txt(s.querySelector(".steps")));
  check("⭐ (c) the statewide site is a quiet word, for a student who has not picked a college", word(s, /^Credit for Being You/).href === "https://creditforbeingyou.org/main/student" && !word(s, /^Credit for Being You/).classList.contains("cplpf-go") &&
    /Still choosing\? ?Compare every college at Credit for Being You/.test(txt(s.querySelector(".steps")).replace(/\(opens in a new tab\)/g, "").replace(/\s+/g, " ")), txt(s.querySelector(".steps")));
  check("(c) the way to enroll is there, and the decision stays with the college", word(s, /^Apply through CCCApply/).href === "https://cccapply.org/us/" && /The college decides\./.test(txt(s.querySelector(".steps"))), txt(s.querySelector(".steps")));
  await click(p, word(s, "Close"));
  check("⭐ (a) Close goes back to the course it came from", !bar(p) && !!panel(p) && p.at() === iron(COURSE + "/public") && p.w.document.activeElement === panel(p).querySelector("h3"), p.at());
  await click(p, word(panel(p), "Close"));
  await click(p, card(p, "IWAP 40.63").querySelector(".cplpw-rcpl"));
  check("(a) the CPL mark on a card opens it too", !!bar(p) && p.at() === iron(COURSE + "/credit/public"), p.at());
  await click(p, word(bar(p), "Close"));
  check("⭐ (a) and from there Close is the program", !bar(p) && !panel(p) && p.at() === iron() && p.w.document.activeElement === card(p, "IWAP 40.63").querySelector(".cplpw-rcpl"), p.at());
  await p.press("Get credit");
  s = bar(p);
  check("⭐ (a) Get credit for the whole program, at its address", p.at() === iron("/credit/public") && !s.querySelector(".what") && /These count for the most courses here\./.test(txt(s.querySelector(".list"))) && src(p) === LANDING, [p.at(), src(p)]);
  p.w.close();
  p = await open(COURSE + "/credit/public");
  check("⭐ (a) and an address opens it the same", !!bar(p) && !panel(p) && /for IWAP 40\.63$/.test(txt(bar(p).querySelector(".w"))) && !bar(p).contains(p.w.document.activeElement), p.at());

  // ── (g) what a student has ──
  await click(p, word(bar(p), "Add what you have"));
  s = panel(p);
  check("⭐ (g) the list to tick takes Get credit's place, so neither covers the other", !!s && s.classList.contains("cplpy-adds") && !bar(p) && p.at() === iron(), p.at());
  const box = [...s.querySelectorAll(".cplpy-ticks input")][0];
  box.checked = true; box.dispatchEvent(new p.w.Event("change", { bubbles: true })); await p.settle();
  await click(p, word(s, "Get credit"));
  s = bar(p);
  check("⭐ (g) and Get credit brings what was ticked, with what each asks for", !!s && !panel(p) && [...s.querySelectorAll(".list li")].map(txt).join() === "Ironworker Apprenticeship, ReinforcingBring your certificate, a transcript of the training and the dates." && !p.root.querySelector(".cplpy.adding"), [...s.querySelectorAll(".list li")].map(txt));
  await click(p, word(p.root.querySelector(".cplpy-have"), "Clear"));
  check("⭐ (g) cleared, the open list says so at once", /Nothing yet\./.test(txt(bar(p).querySelector(".list"))), txt(bar(p).querySelector(".list")));
  await click(p, word(bar(p), "Close"));
  await p.press("Add what you have");
  const b2 = [...panel(p).querySelectorAll(".cplpy-ticks input")][0];
  b2.checked = true; b2.dispatchEvent(new p.w.Event("change", { bubbles: true })); await p.settle();
  await click(p, code(p, "IWAP 40.63"));
  check("⭐ (g) a course what they have earns says so, and through what", txt(panel(p).querySelector(".got")) === "You have this, through Ironworker Apprenticeship, Reinforcing", txt(panel(p).querySelector(".who")));
  await click(p, code(p, "IWAP 41.06"));
  check("(g) a course theirs does not earn says nothing", txt(panel(p).querySelector("h3")) === "IWAP 41.06" && !panel(p).querySelector(".got"));
  await click(p, code(p, "IWAP 40.63"));
  await click(p, word(p.root.querySelector(".cplpy-have"), "Clear"));
  check("⭐ (g) and stops saying it once cleared", !panel(p).querySelector(".got"), txt(panel(p).querySelector(".who")));
  const sent = p.asked.filter((a) => a.method !== "GET");
  check("⭐ (f) none of it sent anything", !sent.length, sent);
  check("(a) and nothing threw", !p.errors.length, p.errors);
  p.w.close();

  // ── (h) Sierra's floating button ──
  p = await open("/public", { sierra: true });
  const floats = () => p.chips[p.chips.length - 1];
  const pages = { program: floats() };
  await click(p, code(p, "IWAP 40.63")); pages.course = floats();
  await click(p, word(panel(p), "Get credit")); pages.credit = floats();
  await click(p, word(bar(p), "Open the list")); pages.list = floats();
  check("⭐ (h) no floating button over a pathway, a course, Get credit or the list", Object.values(pages).every((x) => x === false) && p.at() === iron("/list/public"), [pages, p.at()]);
  check("(h) her line stands on the page, and the bar that asks her in its header (Sam, 2026-12-29 and 2027-01-01)", !!p.root.querySelector(".cplpf-guide .cplpf-gline") && !!p.root.querySelector(".cplpf-band .cplpf-find input"));
  await p.back(); await p.back(); await p.back();
  p.w.location.hash = "#cpl-pathways/college/Cerritos%20College"; await V.tick(30); await p.settle();
  const onList = floats();
  p.w.location.hash = "#cpl-pathways"; await V.tick(30); await p.settle();
  check("⭐ (h) nor over a page that holds her line, or her box", onList === false && floats() === false, [onList, floats(), p.chips]);
  p.w.location.hash = "#cpl-pathways/college/Cerritos%20College"; await V.tick(30); await p.settle();
  p.w.location.hash = iron("/list/public"); await V.tick(30); await p.settle();
  [...p.root.querySelectorAll(".cplpf-guide button")].find((b) => txt(b) === "Hide").click(); await p.settle();
  const hid = [floats(), !!p.bar(), !!p.root.querySelector(".cplpf-guide")];
  p.w.location.hash = "#cpl-pathways/college/Cerritos%20College"; await V.tick(30); await p.settle();
  check("⭐ (h) nor once her line is hidden: the bar in the header asks her (Sam, 2027-01-01)", hid.join() === "false,true,false" && floats() === false && !!p.bar(), [hid, p.chips]);
  p.w.close();

  // ── (i) the look and the words ──
  const own = ["cpl_pathways_course.js", "cpl_pathways_list.js"].map((f) => fs.readFileSync(f, "utf8"));
  const css = own.join("\n").split("\n").filter((l) => /^\s*("|IN \+|"@)/.test(l)).join("\n");
  check("(i) tokens, never a raw color", css.length > 2000 && !/#[0-9a-f]{3,8}\b(?![\w-]*[\s.{,])|rgba?\(/i.test(css.replace(/#tab-cpl-pathways/g, "")), (css.replace(/#tab-cpl-pathways/g, "").match(/.{20}(#[0-9a-f]{3,8}\b|rgba?\().{10}/i) || [])[0]);
  // An underline is allowed where every selector of its rule is a hover or a focus.
  const lined = css.split("\n").filter((l) => /text-decoration:\s*underline/.test(l) && !l.split("{")[0].split(",").every((x) => /:(hover|focus-visible)\b/.test(x)));
  check("(i) nothing is underlined at rest", !lined.length, lined[0]);
  check("(i) and no pattern an older phone's browser cannot read", !/\(\?<[=!]/.test(own.join("\n")));
  const LISTED = fs.readFileSync(".github/pages_allowlist.txt", "utf8"), TAB = fs.readFileSync("cpl_pathways.js", "utf8");
  check("⭐ (i) the site's file list serves both files, and the tab loads them before it draws a program's page", ["course", "list"].every((f) => LISTED.includes("\npublish cpl_pathways_" + f + ".js\n") && TAB.includes('loadScript("cpl_pathways_' + f + '.js", "CPL_PATHWAYS_' + f.toUpperCase() + '"')) &&
    /function wayPage\(\) \{ return [^;]*CPL_PATHWAYS_COURSE && [^;]*CPL_PATHWAYS_LIST && /.test(TAB));
  p = await open(COURSE + "/public");
  const said = [];
  const gather = (n) => n && n.querySelectorAll("h3, h4, button, a, summary, b").forEach((x) => said.push(txt(x)));
  gather(panel(p)); await click(p, word(panel(p), "Get credit")); gather(bar(p));
  await click(p, word(bar(p), "Open the list")); gather(p.root.querySelector(".cplpyl"));
  const asks = said.filter((x) => /^(how|what|where|when|why|who|which)\b/i.test(x)), marks = said.filter((x) => /[^\x20-\x7e’“”–—·…]/.test(x));
  check("⭐ (i) no label opens on a question word, and none is a glyph", said.length > 25 && !asks.length && !marks.length, [said.length, asks, marks]);
  check("(i) the panel and the bar take the keyboard's focus by name", (() => { const n = p.root.querySelectorAll(".cplpw-cside-body, .cplpw-gbar-body"); return [...n].every((x) => x.tabIndex === 0 && (x.getAttribute("aria-label") || x.getAttribute("aria-labelledby"))); })());
  p.w.close();

  let failed = 0;
  for (const [name, ok, why] of results) if (!ok) { failed++; console.log("FAIL " + name + (why !== undefined ? "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]" : "")); }
  console.log((results.length - failed) + "/" + results.length + " checks passed: a course's page, and Get credit");
  if (failed) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
