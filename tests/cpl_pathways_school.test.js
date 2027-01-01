// The classes adult schools and college noncredit programs teach, and where each one leads (cpl_pathways_school.js; Sam,
// 2026-12-30, on One pathway, five views). THE FAILURE MODE THIS GUARDS: a pathway that gives credit for a certification
// and never says that a school down the road teaches toward it, or one that sends a student to a class in another region,
// to a college before the adult school, or to a class that leads to nothing the program counts.
//   node tests/cpl_pathways_school.test.js
const V = require("./cpl_pathways_views_page.js");
const DRIVE = require("./cpl_pathways_drive.js");
const { txt, course, all, earns, record } = V;
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const NORCO = "Norco College", SANTA = "Santa Ana College", CERT = "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units";
const at = (college, control, more) => "#cpl-pathways/college/" + encodeURIComponent(college) + "/record/" + control + (more == null ? "/public" : more);
const parts = (p) => DRIVE.pageParts(p.root), names = (p) => parts(p).stops.map((s) => txt(s.querySelector("b")));
const click = async (p, n) => { n.dispatchEvent(new p.w.Event("click", { bubbles: true })); await p.settle(); };
const word = (p, t, from) => [...(from || p.root).querySelectorAll("button, a")].find((b) => (typeof t === "string" ? txt(b) === t : t.test(txt(b))));
const WELD = { "WEL 10": { title: "Welding One", ids: [], here: earns("OSHA 30", "x-osha") }, "WEL 20": { title: "Welding Two", ids: [], here: earns("OSHA 30", "x-osha") }, "ENG 1": { title: "Writing" } };
const RECORDS = {};
const put = (r) => { RECORDS[r.college + "|" + r.control_number] = r; };
put(record(NORCO, "50003", "Ironworking Fundamentals", CERT, [all("Required", [course("WEL 10", 3), course("WEL 20", 3), course("ENG 1", 3)])], WELD, { total: 9, up: 6 }));
put(record(SANTA, "04207", "Automotive Technology", CERT, [all("Required", [course("WEL 10", 3), course("ENG 1", 3)])], WELD, { total: 6, up: 3 }));
// Two regions. OSHA 30 is taught by four schools of Norco's, by Norco itself and by its neighbor, and by one school elsewhere.
const CLASSES = { regions: ["Inland Empire/Desert", "Los Angeles"], colleges: { [NORCO]: 0, "Chaffey College": 0, [SANTA]: 1 },
  schools: [["Zanja Adult School", 0, 1], ["Alvord Adult School", 0, 1], ["Chaffey College", 0, 0], [NORCO, 0, 0], ["Moreno Adult School", 0, 1], ["Far Adult School", 1, 1], ["Perris Adult School", 0, 1]],
  classes: { "OSHA 30": [[2, "Safety for Trades"], [0, "Construction Safety"], [3, "Job Site Safety"], [1, "OSHA 30 Class"], [1, "Trades Safety"], [4, "Safety"], [6, "Safety Basics"]], "Forklift Operator": [[5, "Forklift"]] } };

(async () => {
  let p, li, S;
  // ── (a) the stop ──
  p = await V.open({ hash: at(NORCO, "50003"), records: RECORDS, classes: CLASSES });
  let s = parts(p).stops[0];
  check("⭐ (a) a pathway that gives credit for a certification taught nearby opens on Before college", names(p)[0] === "Before college" && /Adult school and noncredit/.test(txt(s)) && /OSHA 30/.test(txt(s)) && /CPL for 2 courses/.test(txt(s)), names(p).concat(s && txt(s)));
  p = await V.open({ hash: at(SANTA, "04207"), records: RECORDS, classes: CLASSES });
  check("⭐ (a) a college whose region has no such class shows no stop", names(p).indexOf("Before college") < 0, names(p));
  p = await V.open({ hash: at(NORCO, "50003"), records: RECORDS });
  check("(a) without the file the pathway stands as it did, with no error", names(p).indexOf("Before college") < 0 && names(p).length && !p.errors.length, [names(p), p.errors]);

  // ── (b) the stop's own page ──
  p = await V.open({ hash: at(NORCO, "50003", "/before/public"), records: RECORDS, classes: CLASSES });
  li = p.root.querySelector(".cplpy-main .cplpy-schools > li");
  check("⭐ (b) the certification, and what it earns at this college", li && txt(li.querySelector("h4")) === "OSHA 30" && /^Earns up to 6 units: WEL 10 and WEL 20\.$/.test(txt(li.querySelector(".sum"))), li && txt(li));
  check("(b) the page says in one line what the classes are for", parts(p).heading === "Before college" && parts(p).says === "A certification from these classes earns CPL at Norco College.", [parts(p).heading, parts(p).says]);
  let rows = li ? [...li.querySelectorAll("ul.cplpy-near > li")] : [];
  check("⭐ (b) adult schools of the college's own region come first, by name, three of them", rows.map((x) => txt(x.querySelector("button, a"))).join() === "Alvord Adult School,Moreno Adult School,Perris Adult School", rows.map(txt));
  check("(b) a school with two such classes stands once, with the second counted", /^Alvord Adult School/.test(txt(rows[0])) && /OSHA 30 Class and 1 more class$/.test(txt(rows[0])), rows.map(txt));
  check("(b) no school of another region is named", !/Far Adult/.test(p.root.textContent));
  check("(b) every class in the state is one word away", !!word(p, "All 7 classes", li), li && txt(li));
  // ── (c) where the words lead ──
  await click(p, word(p, "Alvord Adult School", li));
  check("⭐ (c) a school's name opens the route from its class, at this college", /#cpl-pathways\/college\/Norco%20College\/credential\/OSHA%2030\/class\/Alvord%20Adult%20School/.test(p.w.location.hash), p.w.location.hash);
  p = await V.open({ hash: at(NORCO, "50003", "/before/public"), records: RECORDS, classes: CLASSES });
  await click(p, word(p, "All 7 classes"));
  check("(c) All opens the certification's own page", /#cpl-pathways\/college\/Norco%20College\/credential\/OSHA%2030$/.test(p.w.location.hash), p.w.location.hash);
  // ── (d) a student who has it ──
  p = await V.open({ hash: at(NORCO, "50003", "/before/public"), records: RECORDS, classes: CLASSES });
  const box = p.root.querySelector(".cplpy-main .cplpy-ticks input");
  check("(d) a student can say they have it", !!box && !box.checked && txt(box.closest("label")) === "I have it");
  if (box) { box.checked = true; box.dispatchEvent(new p.w.Event("change", { bubbles: true })); await p.settle(); }
  check("⭐ (d) and the way to its credit stands under it", box && /On your list\. Get this credit/.test(txt(box.closest("li"))) && !box.closest("li").querySelector(".cplpy-door").hidden, box && txt(box.closest("li")));
  p = await V.open({ hash: at(NORCO, "50003", "/before"), records: RECORDS, classes: CLASSES });
  check("(d) a college reads the same schools with no tick", !!p.root.querySelector(".cplpy-main ul.cplpy-near") && !p.root.querySelector(".cplpy-main .cplpy-ticks input"));

  // ── (g) one class, several certifications ── the ten ASE tests of one automotive class stand together
  const both = { credentials: ["OSHA 30", "OSHA 10"], exhibits: [{ exhibit: "a", title: "OSHA 30", credential: "OSHA 30", type: "Industry Certification", recs: [] }, { exhibit: "b", title: "OSHA 10", credential: "OSHA 10", type: "Industry Certification", recs: [] }] };
  const TWO = record(NORCO, "50003", "Ironworking Fundamentals", CERT, [all("Required", [course("WEL 10", 3), course("ENG 1", 3)])], { "WEL 10": { title: "Welding One", ids: [], here: both }, "ENG 1": { title: "Writing" } }, { total: 6, up: 3 });
  p = await V.open({ hash: at(NORCO, "50003", "/before/public"), records: { [NORCO + "|50003"]: TWO }, classes: Object.assign({}, CLASSES, { classes: Object.assign({ "OSHA 10": CLASSES.classes["OSHA 30"] }, CLASSES.classes) }) });
  const cards = [...p.root.querySelectorAll(".cplpy-main .cplpy-schools > li")];
  check("⭐ (g) certifications the same classes lead to share one card, each with its own tick and credit", cards.length === 1 && txt(cards[0].querySelector("h4")) === "2 certifications" && [...cards[0].querySelectorAll(".cplpy-ticks label")].map(txt).join("|") === "OSHA 10Earns 3 units: WEL 10.|OSHA 30Earns 3 units: WEL 10.", cards.map(txt));
  check("(g) and the schools stand once", cards[0].querySelectorAll("ul.cplpy-near > li").length === 3);

  // ── (e) the reader ──
  S = p.w.CPL_PATHWAYS_SCHOOL;
  const near = S.near("OSHA 30", NORCO), told = near.here.map((x) => x.school);
  check("⭐ (e) after the adult schools, the college's own noncredit class, then its neighbor's", told.slice(-2).join() === NORCO + ",Chaffey College" && near.here[4].own && !near.here[5].own, told);
  check("(e) every class in the state is counted, and a credential no class leads to is null", near.all === 7 && S.near("CLEP College Mathematics", NORCO) === null && S.near("constructor", NORCO) === null && S.near("Forklift Operator", NORCO).here.length === 0);
  check("(e) a college with no region finds no school", S.near("OSHA 30", "Calbright College").here.length === 0);

  // ── (f) loaded the way the site does ── the page's own files come one by one, and this one is asked for with the pathway
  const drain = async (q) => { for (let i = 0; q.queue.length && i < 60; i++) { q.queue.shift().run(); await q.settle(); } };
  p = await V.open({ hash: at(NORCO, "50003", "/before/public"), records: RECORDS, classes: CLASSES, loader: "late" });
  await drain(p);
  check("⭐ (f) the site's own loading brings the classes, and an address that names the stop keeps it", !!p.w.CPL_PATHWAYS_SCHOOL && parts(p).heading === "Before college" && !!word(p, "Alvord Adult School") && /\/before/.test(p.w.location.hash) && !p.errors.length, [parts(p).heading, p.w.location.hash, p.errors]);
  p = await V.open({ hash: at(NORCO, "50003", "/before/public"), records: RECORDS, classes: CLASSES, loader: "late", without: "cpl_pathways_school.js" });
  await drain(p);
  check("(f) where that file does not load, the pathway stands without the stop", names(p).length > 0 && names(p).indexOf("Before college") < 0 && !/\/before/.test(p.w.location.hash) && !p.errors.length, [names(p), p.w.location.hash, p.errors]);

  let bad = 0;
  // ── (h) a school's own page ── every class it teaches once, with where it leads; its consortium's college before a richer one
  p = await V.open(); p.w.eval(require("fs").readFileSync("cpl_pathways_credential.js", "utf8"));
  if (!p.w.CPL_PATHWAYS_SCHOOL) p.w.eval(require("fs").readFileSync("cpl_pathways_school.js", "utf8"));
  const SW = p.w, T = { rows: {
      "AWS Welder": { programs: [{ adult: true, school: "Norco Adult School", name: "AE: Welding", region: "Inland Empire", county: "Riverside", joint: "River Consortium" }] },
      "Forklift operator": { programs: [{ adult: true, school: "Norco Adult School", name: "Forklift", region: "Inland Empire", county: "Riverside", joint: "River Consortium" }] } },
    asks: [{ t: "Forklift operator", ask: { credential: "Forklift operator", issuer: "" } }],
    rest: [{ programs: [{ adult: true, school: "Norco Adult School", name: "Keyboarding", region: "Inland Empire", county: "Riverside", joint: "River Consortium" }, { adult: false, school: "Cabrillo College", name: "Sewing", region: "Bay Area" }] }],
    region: (c) => ({ "Norco College": "Inland Empire", "Chaffey College": "Inland Empire" })[c] || "Bay Area", joint: (c) => c === "Norco College" ? "River Consortium" : "" };
  const DATA = { colleges: [["Norco College"], ["Chaffey College"], ["Foothill College"]], credentials: [{ t: "AWS Welder", a: [[2, 20, []], [1, 9, []], [0, 3, []]] }] };
  const went = [], sctx = (site) => ({ site, rows: T, data: DATA, trail: [], tools: null, collegeName: (k) => DATA.colleges[k][0], seat() {}, go: (to) => went.push(to), request: (c) => went.push(["request", c.t]), again() {} });
  await SW.CPL_PATHWAYS_SCHOOL.load();
  let page = SW.CPL_PATHWAYS_SCHOOL.draw(sctx("Norco Adult School"));
  const tables = [...page.querySelectorAll("table")].map((t) => [t.caption.textContent, [...t.tBodies[0].rows].map((r) => [...r.cells].map(txt).join(" / "))]);
  check("⭐ (h) a class that leads to credit names its certification and its own consortium's college, not the one with more units", tables[0][1].join() === "Welding / AWS Welder / Up to 3 units at Norco CollegeSame consortium", tables[0]);
  check("(h) a certification with no credit yet offers Request, and a class of neither still stands", tables[1][1].join() === "Forklift operator / Forklift / Request" && tables[3][1].join() === "Keyboarding", tables);
  check("(h) the colleges close to the school, its consortium's first, and none from elsewhere", tables[2][1].map((r) => r.split(" / ")[0]).join() === "Norco College,Chaffey College", tables[2]);
  [...page.querySelectorAll("button")].forEach((b) => { if (/^(AWS Welder|Request)$/.test(b.textContent)) b.click(); });
  check("(h) the certification opens the route from this school, and Request the request", JSON.stringify(went) === JSON.stringify([{ college: "", cred: "AWS Welder", school: "Norco Adult School" }, ["request", "Forklift operator"]]), went);
  // ── (i) a certification no college credits yet names the closest college that teaches it, and the request goes there ──
  const TEACH = Object.assign({}, CLASSES, { teach: { "Forklift operator": { "Foothill College": ["WH 1"], "Chaffey College": ["WHSE 10", "WHSE 11"] } },
    points: { "Norco Adult School": [33.9, -117.5], "Chaffey College": [34.1, -117.6], "Foothill College": [37.4, -122.1] } });
  const q2 = await V.open({ classes: TEACH }); q2.w.eval(require("fs").readFileSync("cpl_pathways_credential.js", "utf8"));
  if (!q2.w.CPL_PATHWAYS_SCHOOL) q2.w.eval(require("fs").readFileSync("cpl_pathways_school.js", "utf8"));
  const S2 = q2.w.CPL_PATHWAYS_SCHOOL, asked = []; await S2.load();
  check("⭐ (i) the closest college that teaches it comes first, or the reader's own", S2.teaches("Forklift operator", "Norco Adult School").map((x) => x.college).join() === "Chaffey College,Foothill College" && S2.teaches("Forklift operator", "Foothill College")[0].college === "Foothill College", S2.teaches("Forklift operator", "Norco Adult School"));
  check("(i) a certification with no such course, and a name that is no certification, find none", S2.teaches("Notary public", "").length === 0 && S2.teaches("constructor", "").length === 0);
  const pg = S2.draw(Object.assign(sctx("Norco Adult School"), { request: (c, by, at) => asked.push([c.t, at]) })), row = [...pg.querySelectorAll("table")].find((t) => /no CPL yet/.test(t.caption.textContent));
  check("⭐ (i) the school's page names that college and its courses", [...row.tBodies[0].rows].map((r) => [...r.cells].map(txt).join(" / ")).join() === "Forklift operator / Forklift / Chaffey CollegeWHSE 10 and WHSE 11 / Request" && txt(row.tHead).includes("Taught at"), txt(row));
  const ask = [...row.querySelectorAll("button")].find((b) => txt(b) === "Request"); ask.click();
  check("⭐ (i) Request goes to that college, and says so", JSON.stringify(asked) === JSON.stringify([["Forklift operator", "Chaffey College"]]) && ask.getAttribute("aria-label") === "Request: Forklift operator at Chaffey College", [asked, ask.getAttribute("aria-label")]);
  page = SW.CPL_PATHWAYS_SCHOOL.draw(sctx("Cabrillo"));
  check("(h) the Adult Ed page's short name for a college finds its page", /Sewing/.test(txt(page)), txt(page));
  page = SW.CPL_PATHWAYS_SCHOOL.draw(sctx("Nowhere School"));
  check("(h) a name no school has says so", /No school by this name/.test(txt(page)), txt(page));
  page = SW.CPL_PATHWAYS_SCHOOL.draw(sctx(""));
  const q = page.querySelector("input[type=search]"); q.value = "riverside"; q.dispatchEvent(new SW.Event("input"));
  check("(h) the list of schools narrows by county", [...page.querySelectorAll(".cplpsc-list button")].map(txt).join() === "Norco Adult School" && txt(page.querySelector("[role=status]")) === "1 school", txt(page));

  // ── (i) its address ── read as a visit starts, written as the reader moves, and a search finds the school
  const CORE = { fams: [{ id: "1", name: "Welding certification", builders: [], progs: [["Norco Adult School", "Welding", "Riverside", "Inland Empire", "River Consortium", null, null, "", "", "", "", "", "", "", "", "ae"]] }], regionColleges: {}, noncredit: { colleges: {} } };
  p = await V.open({ hash: "#cpl-pathways/schools", taught: CORE, classes: CLASSES }); await p.settle();
  check("(i) /schools opens the list of schools", /Adult schools and noncredit programs/.test(txt(p.root)) && !!p.root.querySelector(".cplpsc-list"), txt(p.root).slice(0, 300));
  await click(p, [...p.root.querySelectorAll(".cplpsc-list button")].find((b) => txt(b) === "Norco Adult School"));
  check("⭐ (i) a school's name opens its page at its own address", p.w.location.hash === "#cpl-pathways/schools/Norco%20Adult%20School" && p.trail() === "CPL Pathways / Schools / Norco Adult School", [p.w.location.hash, p.trail()]);
  p = await V.open({ hash: "#cpl-pathways/schools/Norco%20Adult%20School", taught: CORE, classes: CLASSES }); await p.settle();
  check("(i) and the address opens it again", /Welding/.test(txt(p.root.querySelector(".cplpsc"))), txt(p.root).slice(0, 300));

  // ── (j) the nearest is measured ── a San Diego class once named a college in Lemoore while two in Los Angeles gave the same credit
  const REAL = JSON.parse(require("fs").readFileSync("library/adult-ed-cpl-starting-points/classes_by_credential.json", "utf8"));
  const CNA = "Certified Nurse Assistant (CNA)", three = [["Lemoore College"], ["Los Angeles Pierce College"], ["Los Angeles Mission College"]];
  p = await V.open({ classes: REAL }); p.w.eval(require("fs").readFileSync("cpl_pathways_credential.js", "utf8"));
  if (!p.w.CPL_PATHWAYS_SCHOOL) p.w.eval(require("fs").readFileSync("cpl_pathways_school.js", "utf8"));
  const SC = p.w.CPL_PATHWAYS_SCHOOL; await SC.load();
  const G = { rows: { [CNA]: { programs: [{ adult: true, school: "Grossmont Adult School", name: "CNA", region: "San Diego/Imperial", county: "San Diego" }] } }, asks: [], rest: [], region: (c) => (/Los Angeles/.test(c) ? "Los Angeles" : "Central Valley/Mother Lode"), joint: () => "" };
  page = SC.draw(Object.assign(sctx("Grossmont Adult School"), { rows: G, data: { colleges: three, credentials: [{ t: CNA, a: [[0, 6, []], [1, 3, []], [2, 3, []]] }] }, collegeName: (k) => three[k][0] }));
  check("⭐ (j) the closest college is the nearest one, not the one with more units", /Los Angeles (Pierce|Mission) College/.test(txt(page.querySelector("tbody tr"))) && !/Lemoore/.test(txt(page.querySelector("tbody tr"))), txt(page).slice(0, 300));
  check("(j) every school in the index has a place to measure from", REAL.schools.every((x) => (REAL.points || {})[x[0]]), REAL.schools.filter((x) => !(REAL.points || {})[x[0]]).map((x) => x[0]));
  const tools = page.querySelectorAll(".cplpcr-share"), firstCard = Array.from(page.querySelectorAll(".cplpf-box")).find((b) => b.querySelector("h3"));
  check("(k) Copy link and Print stand once, in the page's first card: above it runs the header's blue, where a blue word is faint in dark mode", tools.length === 1 && !!firstCard && firstCard.contains(tools[0]) && /Copy link.*Print/.test(txt(tools[0])), tools.length);
  const far = SC.near(CNA, "Palo Verde College"), chaffey = SC.near("Emergency Medical Technician", "Chaffey College");
  check("(j) a class across the region is not nearby: Palo Verde lists none from the Inland Empire's cities", far && !far.here.some((x) => /Chino|Corona|Riverside|San Bernardino|Fontana/.test(x.school)), far && far.here.map((x) => x.school));
  check("(j) and Chaffey still lists Chino Valley's EMT class", chaffey.here.some((x) => x.school === "Chino Valley Adult School"), chaffey.here.map((x) => x.school));

  results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why === undefined ? "" : "  <- " + JSON.stringify(why).slice(0, 420))); });
  console.log(`\n${results.length - bad}/${results.length} checks passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { results.filter((r) => !r[1]).forEach((r) => console.log("FAIL " + r[0] + "  <- " + JSON.stringify(r[2]).slice(0, 300))); console.error(e.stack || String(e)); process.exit(2); });
