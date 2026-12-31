// One credential on CPL Pathways, with the best of every view on one page (Sam, 2026-12-30: "one pathway looks like the
// right idea" and "pick the best features from each view and make sure a version of those are on our views").
//
// WHAT THIS GUARDS, each a way the page could mislead:
//   (a) a college that gives credit left out, counted twice, or a figure that is not the Catalog's own;
//   (b) a college told it gives credit when it does not, or not told which course the credential fits;
//   (c) a class an adult school teaches standing behind a college's, or far from the reader;
//   (d) skills in our words, or a page that waits on a file that never comes;
//   (e) typed names that become markup, and a name the Catalog does not hold;
//   (f) a route with a stop nobody can stand behind: a program that does not list the credit, a degree its pathway does not
//       reach, or a college never picked.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_credential.test.js`).
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
const { txt } = V;
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const D = JSON.parse(fs.readFileSync("library/adopt/adopt_data.json", "utf8")), EMT = D.credentials.find((c) => c.t === "Emergency Medical Technician");
const name = (k) => D.colleges[k][0], NEAR = new Set(["Moreno Valley College", "Norco College", "Riverside City College", "Chaffey College", "Crafton Hills College"]);
const CLASSES = { programs: [
  { adult: false, school: "Chaffey College", name: "EMT Preparation", region: "Inland Empire", course: "EMT 501" },
  { adult: true, school: "Fresno Adult School", name: "EMT", region: "Central Valley" },
  { adult: true, school: "Chino Valley Adult School", name: "Emergency Medical Technician", region: "Inland Empire" }] };
function ctxOf(p, o) {
  const went = [], done = (x) => Promise.resolve(x);
  return Object.assign({ name: EMT.t, college: "", went, trail: [], tools: null,
    credential: (n) => D.credentials.find((c) => c.t === n) || null, collegeName: name, same: (a, b) => a === b, file: () => done(null), seat() {}, pick: () => went.push(["pick"]), request: (c) => went.push(["request", c.t]), region: (c) => (NEAR.has(c) ? "Inland Empire" : c === "Fresno City College" ? "Central Valley" : "Elsewhere"),
    classes: () => CLASSES, skills: () => done({ u: "https://www.nremt.org/", s: [["Airway, Respiration & Ventilation", "domain", "8% - 12%"], ["<b>Trauma</b>", "domain", ""]] }),
    countsIn: () => done([{ control: "1", title: "Emergency Medical Services", award: "Certificate of Achievement", codes: ["EMS 50", "EMS 51"] }]), listing: () => done([]),
    credit: (c, b) => went.push(["credit", c.t]), adopt: (c, b) => went.push(["adopt", c.t]), evidence: (c, course) => went.push(["evidence", course]), go: (to) => went.push(["go", to]), again() {} }, o);
}
const part = (page, i) => page.querySelectorAll(".cplpf-box")[i], body = (page, i, t) => [...part(page, i).querySelectorAll("table")[t || 0].querySelectorAll("tbody tr")], stops = (page) => [...page.querySelectorAll(".cplpcr-route li")].map(txt);
const press = (page, t) => [...page.querySelectorAll("button")].find((b) => txt(b) === t).click(), tick = () => new Promise((r) => setTimeout(r, 0));

(async () => {
  const p = await V.open(); p.w.eval(fs.readFileSync("cpl_pathways_credential.js", "utf8"));
  const C = p.w.CPL_PATHWAYS_CREDENTIAL;
  check("(a) the codes alone are read from the Catalog's two lists", C.codes("EMS 50: 3 hours in A, with labs; EMS 51: 4 hours; and 2 more").join() === "EMS 50,EMS 51" && C.codes("EMS 102, EMS 306, EMSP 302").join() === "EMS 102,EMS 306,EMSP 302", C.codes("EMS 50: 3 hours in A, with labs; EMS 51: 4 hours; and 2 more"));

  let c = ctxOf(p), m = C.model(c, EMT), page = C.draw(c); await tick();
  check("⭐ (a) every college that gives credit stands once, with the Catalog's units", m.credit.length === EMT.a.length && new Set(m.credit.map((r) => r.college)).size === new Set(EMT.a.map((a) => name(a[0]))).size && EMT.a.every((a) => m.credit.some((r) => r.college === name(a[0]) && r.units === Number(a[1]))), [m.credit.length, EMT.a.length]);
  check("(a) six rows show, and the rest are one press away", body(page, 0).length === 6 && (press(part(page, 0), "See all " + EMT.a.length), body(page, 0).length === EMT.a.length), body(page, 0).length);
  check("(b) with no college picked, no program is claimed", part(page, 1).hidden && !/Get credit|Request/.test(txt(page)), txt(part(page, 1)));

  c = ctxOf(p, { college: "Moreno Valley College" }); page = C.draw(c); await tick(); m = C.model(c, EMT);
  check("⭐ (b) a college that gives credit reads first, with its courses and Get credit", /^CreditUp to [\d.]+ units at Moreno Valley College: /.test(txt(part(page, 0))) && txt(body(page, 0)[0]).startsWith("Moreno Valley College") && !!m.here, txt(part(page, 0)).slice(0, 160));
  press(page, "Get credit"); check("(b) and Get credit opens it", c.went[0][0] === "credit", c.went);
  check("(b) the programs its credit counts in, each a way in", /Counts in 1 program at Moreno Valley College\./.test(txt(part(page, 1))) && (press(page, "Emergency Medical Services"), c.went[1][1].control === "1"), txt(part(page, 1)));
  check("⭐ (c) an adult school in the college's region leads the classes, then the region's noncredit, then the rest", body(page, 2).map((r) => txt(r.cells[0])).join() === "Chino Valley Adult School,Chaffey College,Fresno Adult School", body(page, 2).map((r) => txt(r.cells[0])));
  check("(c) with how many of each", /2 adult ed programs and 1 noncredit program teach toward it, Inland Empire first\./.test(txt(part(page, 2))), txt(part(page, 2)).slice(0, 140));
  check("⭐ (d) the issuer's skills stand in its own words, linked, and never as markup", /SkillsAirway, Respiration & Ventilation8% - 12%<b>Trauma<\/b>/.test(txt(part(page, 4))) && !part(page, 4).querySelector("li b") && part(page, 4).querySelector("a").href === "https://www.nremt.org/", txt(part(page, 4)));

  // ── (g) no college credits it yet ── the colleges that teach it can each be asked, and credit in the same work stands under them
  const NONE = { t: "Forklift operator", i: "", a: [], c: [], ask: { credential: "Forklift operator", issuer: "" } }, askedOf = [];
  p.w.CPL_PATHWAYS_TAUGHT = Object.assign({}, p.w.CPL_PATHWAYS_TAUGHT, { RELATED: { "Forklift operator": ["Emergency Medical Technician", "A title the Catalog lost"] } });
  c = ctxOf(p, { name: NONE.t, college: "Chaffey College", credential: (n) => (n === NONE.t ? NONE : D.credentials.find((x) => x.t === n) || null), classes: () => null,
    teaches: () => Promise.resolve([{ college: "Chaffey College", codes: ["WHSE 10"] }, { college: "Norco College", codes: ["A 1", "A 2", "A 3", "A 4", "A 5"] }]), request: (x, by, at) => askedOf.push([x.t, at]) });
  page = C.draw(c); await tick(); await tick();
  const heads = [...part(page, 0).querySelectorAll("h4")].map(txt);
  check("⭐ (g) the colleges that teach it stand first, then related credit", heads.join() === "Colleges that teach it,Related credit", heads);
  check("(g) each with its courses, three and a count where there are many", body(page, 0).map((r) => [...r.cells].map(txt).join(" / ")).join(" | ") === "Chaffey College / WHSE 10 / Request | Norco College / A 1, A 2, A 3 and 2 more / Request", body(page, 0).map(txt));
  body(page, 0)[1].querySelector("td button").click();
  check("⭐ (g) and its own Request, spoken with the college", JSON.stringify(askedOf) === JSON.stringify([["Forklift operator", "Norco College"]]) && body(page, 0)[1].querySelector("td button").getAttribute("aria-label") === "Request: Forklift operator at Norco College", askedOf);
  const rel = body(page, 0, 1).map((r) => txt(r.cells[0]));
  check("(g) related credit lists the Catalog's colleges, the picked one first, and passes over a title the Catalog lost", rel[0] === "Chaffey College" && !/lost/.test(txt(part(page, 0))), rel);
  for (const [name, teaches, want] of [["could not be read", () => Promise.resolve(null), true], ["was refused", () => Promise.reject(new Error("no file")), true], ["names no college", () => Promise.resolve([]), false]]) {
    page = C.draw(Object.assign(ctxOf(p, c), { name: NONE.t, college: "Norco College " + name, teaches })); await tick(); await tick();
    const said = /Colleges that teach it ?The colleges did not load\. Reload to try again\./.test(txt(part(page, 0)));
    check("⭐ (g) a list whose file " + name + (want ? " says so under its heading" : " leaves no heading and no message"), said === want && /Colleges that teach it/.test(txt(part(page, 0))) === want && /Related credit/.test(txt(part(page, 0))), txt(part(page, 0)).slice(0, 220));
  }
  m = C.model(ctxOf(p), EMT); check("(g) a credential with credit has no related list", m.related.length === 0);

  const could = EMT.c.find((x) => name(x[0]) === "Crafton Hills College");
  c = ctxOf(p, { college: "Crafton Hills College", skills: () => Promise.reject(new Error("no file")) }); page = C.draw(c); await tick();
  check("⭐ (b) a college that gives none is told so, with the course it teaches", !!could && /Crafton Hills College gives no credit for it yet\. It teaches /.test(txt(part(page, 0))) && C.codes(could[1]).every((x) => txt(part(page, 0)).includes(x)), txt(part(page, 0)).slice(0, 160));
  check("(b) a student is not shown the evidence, which is the college's", ![...page.querySelectorAll("button")].some((b) => txt(b) === "Evidence"));
  p.w.CPL_PATHWAYS_FRAME.say.view = "college"; page = C.draw(c); await tick();
  press(page, "Request Adopt"); press(page, "Evidence"); p.w.CPL_PATHWAYS_FRAME.say.view = "student";
  check("(b) and can request it, or read the evidence for that course", c.went[0][0] === "adopt" && c.went[1].join() === "evidence," + C.codes(could[1])[0], c.went);
  check("(d) skills that never come leave no empty heading", part(page, 4).hidden, txt(part(page, 4)));

  c = ctxOf(p, { name: "<img src=x onerror=alert(1)>" }); page = C.draw(c); await tick();
  check("(e) a name the Catalog does not hold says so in one line, with nothing run", /holds no credential by this name/.test(txt(page)) && !p.w.document.querySelector("img[src=x]") && [1, 2, 3, 4].every((i) => part(page, i).hidden), txt(page));

  // ── (f) the route, on the pathway file and Moreno Valley's own 13 programs for this credit (read 2026-12-30) ──
  const FILE = JSON.parse(fs.readFileSync("kb/status/program_ladders/search.json", "utf8")), MVC = "Moreno Valley College", two = ["EMS-50", "EMS-51"], of = (control, title, award, codes) => ({ control, title, award, codes });
  const LIST = [of("30158", "Fire Technology", "A.S. Degree", two), of("30159", "Fire Technology", "Certificate of Achievement", two), of("41544", "Emergency Management and Homeland Security - Emergency Medical Services", "A.S. Degree", two),
    of("41752", "Emergency Management and Homeland Security - Emergency Medical Services", "Certificate of Achievement", two), of("41738", "Emergency Management and Homeland Security", "Certificate of Achievement", two), of("40586", "Fitness Professionals", "Certificate of Achievement", ["KIN-30"])];
  const far = C.reach(FILE, MVC, LIST, EMT.t);
  check("⭐ (f) the credit leads to the program nearest its name, from its certificate, and on to the bachelor's its pathway reaches", far.program.control === "41752" && far.top.level === "bachelor" && far.top.control === "46215", far && [far.program.control, far.top && far.top.control]);
  check("(f) a program the file does not hold leads nowhere it cannot show", C.reach(FILE, MVC, [of("1", "A New One", "A.S. Degree", two)], EMT.t).top === null && C.reach(null, MVC, LIST, EMT.t).top === null && C.reach(FILE, MVC, [], EMT.t) === null);
  c = ctxOf(p, { college: MVC, file: () => Promise.resolve(FILE), countsIn: () => Promise.resolve(LIST) }); page = C.draw(c); await tick(); await tick();
  check("⭐ (f) the route reads Class, Certification, Credit, Program, Degree, each with what stands there", stops(page).map((t) => (/^(Class|Certification|Credit|Program|Degree)/.exec(t) || [])[1]).join() === "Class,Certification,Credit,Program,Degree" && /Chino Valley Adult School/.test(stops(page)[0]) && /^CreditUp to 9 units/.test(stops(page)[2]) && /Certificate, then the associate degree$/.test(stops(page)[3]) && /^DegreeEmergency ManagementBachelor/.test(stops(page)[4]), stops(page));
  page.querySelectorAll(".cplpcr-route button")[3].click(); check("(f) and a stop opens what it names", c.went.pop()[1].control === "46215", c.went);
  c = ctxOf(p); page = C.draw(c); await tick();
  check("(f) with no college picked, the route asks for one and names no degree", stops(page).length === 4 && /^Credit37 colleges/.test(stops(page)[2]) && /^ProgramPick a college/.test(stops(page)[3]), stops(page));

  // ── (g) a school's own route: its name first, on the page and on paper; a school that does not teach it changes nothing ──
  c = ctxOf(p, { school: "Fresno Adult School" }); page = C.draw(c); await tick();
  const first = stops(page)[0], near = body(page, 0).map((r) => txt(r.cells[0]));
  check("⭐ (g) the school leads the route and the page's title", /^ClassFresno\ Adult\ School/.test(first) && c.trail !== undefined && /^Fresno\ Adult\ School: Emergency Medical Technician$/.test(txt(p.w.document.querySelector(".cplpf-head h1, .cplpf-head h2") || p.w.document.body).trim().slice(0, 60)) , [first, txt(p.w.document.querySelector(".cplpf-head") || p.w.document.body).slice(0, 120)]);
  check("⭐ (g) with no college picked, the colleges in its region come first", near.length > 0 && c.region(near[0]) === "Central Valley", near);
  check("(g) its page is marked, so that paper leaves the other schools out", page.classList.contains("cplpcr-own"));
  const css = p.w.document.getElementById("cplpcr-css").textContent, paper = css.slice(css.indexOf("@media print"));
  check("(g) and paper leaves out the controls, the colleges that could adopt it and the regions", ["cplpcr-share", "cplpcr-could", "cplps-acts", "cplpcr-regions", "cplpf-guide", "cplpf-trail"].every((x) => paper.includes(x)) && paper.includes(".cplpcr-own :is(.cplpcr-classes"));
  let sent = ""; Object.defineProperty(p.w.navigator, "clipboard", { configurable: true, value: { writeText: (t) => { sent = t; return Promise.resolve(); } } });
  press(page, "Copy link"); await tick(); check("⭐ (g) Copy link copies this page's address and says so", sent === p.w.location.href && txt(page.querySelector(".cplpcr-said")) === "Copied", [sent]);
  Object.defineProperty(p.w.navigator, "clipboard", { configurable: true, value: undefined });
  press(page, "Copy link"); await tick(); check("(g) where the browser refuses, the address stands there to select", txt(page.querySelector(".cplpcr-said")) === p.w.location.href);
  c = ctxOf(p, { school: "No Such School" }); page = C.draw(c); await tick();
  check("(g) a school that teaches nothing toward it leaves the route as every reader sees it", !page.classList.contains("cplpcr-own") && !stops(page).join().includes("No Such School"), stops(page)[0]);
  c = ctxOf(p); page = C.draw(c); await tick(); part(page, 2).querySelector("tbody button").click();
  check("⭐ (g) a school's name in Classes opens its own route", c.went.pop()[1].school === txt(part(page, 2).querySelector("tbody button")), c.went);

  // ── from a school's own route, the closest college first ── Antelope Valley's EMT class named West Los Angeles College
  const from = (o) => C.model(ctxOf(p, Object.assign({ school: "Fresno Adult School" }, o)), EMT), by = from({}).credit.map((r) => r.college), close = by[by.length - 1], dist = (n) => (n === close ? 0 : 50);
  check("⭐ the college closest to the school stands first, and the rest keep their order", from({ far: dist }).credit.map((r) => r.college).join() === [close].concat(by.slice(0, -1)).join(), from({ far: dist }).credit.slice(0, 3).map((r) => r.college));
  check("(g) a picked college still comes before the closest, and a page from no school measures nothing", from({ far: dist, college: by[1] }).credit[0].college === by[1] && C.model(ctxOf(p, { far: dist }), EMT).credit[0].college !== close, close);
  c = ctxOf(p, { school: "Fresno Adult School" }); page = C.draw(c); await tick(); const before = stops(page)[2]; c = ctxOf(p, { school: "Fresno Adult School", far: dist }); page = C.draw(c); await tick();
  check("⭐ the page is drawn again once the distances are in, and its Credit stop names the closest", stops(page)[2] !== before && stops(page)[2].includes(p.w.CPL_PATHWAYS_WAY.words.short(close)), [before, stops(page)[2]]);

  // ── a college's course list the Catalog shortened ── what it left out is counted wherever the list is said
  const at = D.colleges.findIndex((x) => x[0] === "Cabrillo College"), LONG = { t: "A Long List", i: "", c: [], a: [[at, 27.5, "KIN 13: 3 hours in Health; FT 183: 7 hours in Fire; FT 183L: 1 hour in Fire; and 3 more"]] };
  c = ctxOf(p, { name: LONG.t, college: "Cabrillo College", credential: () => LONG, classes: () => null, skills: () => Promise.resolve(null) }); page = C.draw(c); await tick();
  check("⭐ the credit names its first courses and how many more", /27\.5 units at Cabrillo College: FT 183, FT 183L, KIN 13 and 3 more\./.test(txt(part(page, 0))), txt(part(page, 0)).slice(0, 200));
  check("⭐ and so do the route's stop and the list of colleges", stops(page).some((t) => /FT 183, FT 183L, KIN 13 and 3 more at /.test(t)), stops(page));
  c = ctxOf(p, { name: LONG.t, credential: () => LONG, classes: () => null, skills: () => Promise.resolve(null) }); page = C.draw(c); await tick();
  check("⭐ and a row of the list", txt(body(page, 0)[0].cells[1]) === "FT 183, FT 183L, KIN 13 and 3 more", txt(part(page, 0)).slice(0, 200));

  const bad = results.filter((r) => !r[1]);
  bad.forEach((r) => console.log("FAIL  " + r[0] + "  " + JSON.stringify(r[2])));
  console.log((results.length - bad.length) + "/" + results.length + " checks passed: one credential on CPL Pathways");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
