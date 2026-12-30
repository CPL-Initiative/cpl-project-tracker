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
  check("⭐ (a) a pathway that gives credit for a certification taught nearby opens on Before college", names(p)[0] === "Before college" && /Adult school and noncredit/.test(txt(s)) && /OSHA 30/.test(txt(s)) && /Credit for 2 courses/.test(txt(s)), names(p).concat(s && txt(s)));
  p = await V.open({ hash: at(SANTA, "04207"), records: RECORDS, classes: CLASSES });
  check("⭐ (a) a college whose region has no such class shows no stop", names(p).indexOf("Before college") < 0, names(p));
  p = await V.open({ hash: at(NORCO, "50003"), records: RECORDS });
  check("(a) without the file the pathway stands as it did, with no error", names(p).indexOf("Before college") < 0 && names(p).length && !p.errors.length, [names(p), p.errors]);

  // ── (b) the stop's own page ──
  p = await V.open({ hash: at(NORCO, "50003", "/before/public"), records: RECORDS, classes: CLASSES });
  li = p.root.querySelector(".cplpy-main .cplpy-schools > li");
  check("⭐ (b) the certification, and what it earns at this college", li && txt(li.querySelector("h4")) === "OSHA 30" && /^Earns up to 6 units: WEL 10 and WEL 20\.$/.test(txt(li.querySelector(".sum"))), li && txt(li));
  check("(b) the page says in one line what the classes are for", parts(p).heading === "Before college" && parts(p).says === "A certification from these classes earns credit at Norco College.", [parts(p).heading, parts(p).says]);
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
  results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why === undefined ? "" : "  <- " + JSON.stringify(why).slice(0, 420))); });
  console.log(`\n${results.length - bad}/${results.length} checks passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { results.filter((r) => !r[1]).forEach((r) => console.log("FAIL " + r[0] + "  <- " + JSON.stringify(r[2]).slice(0, 300))); console.error(e.stack || String(e)); process.exit(2); });
