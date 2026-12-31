// CPL Pathways: a pathway, and any other program, on its own page (Sam, 2026-12-27, on the mock of the nine views:
// "looks beautiful! yes, matching the mock is good"). cpl_pathways_way.js draws it from the program's record.
//
// Guards the ways the page could mislead:
//   (a) a stop that says nothing, or offers a press that opens nothing;
//   (b) a figure nobody counted, printed as a zero; hours printed as units;
//   (c) Back that leaves the pathway instead of returning a stop;
//   (d) a shared course that claims an approval it has not, or hides one it has;
//   (e) the list of what a student has: a wrong count left, a mark on the wrong row, a tick that follows a student to a
//       college that does not honor it, or anything stored or sent;
//   (f) a contact, a class or a credit page that names nobody and says nothing;
//   (g) a file that lands late and moves what a reader has open;
//   (h) the catalog's headings, garbled or shouted;
//   (i) the look: a link underlined at rest, a raw color, a glyph for a word, a long title that cannot wrap;
//   (j) a panel that scrolls and that a keyboard cannot reach;
//   (k) a record marked low in the list that says nothing of it on its own page.
// The Cerritos ironworkers' pathway, with its hand-written stops and its pay, is tests/cpl_pathways_ladder.test.js's.
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
const DRIVE = require("./cpl_pathways_drive.js");
const { txt } = V;
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const { course, all, earns, record } = V;
const NORCO = "Norco College", SANTA = "Santa Ana College", CERR = "Cerritos College";
const DEGREE = "A.S. Degree", CERT = "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units";
const WELD = {
  "WEL 10": { title: "Welding One", ids: [{ kind: "M-ID", id: "WELD M1001", title: "Welding One" }], here: earns("OSHA 30", "x-osha") },
  "WEL 20": { title: "Welding Two", ids: [{ kind: "C-ID", id: "WELD 120", title: "Welding Two" }], here: earns("OSHA 30", "x-osha") },
  "WEL 30": { title: "Welding Three", ids: [{ kind: "M-ID", id: "WELD M1003", title: "Welding Three" }] },
  "MAT 5": { title: "Shop Math", ids: [], here: earns("CLEP College Mathematics", "x-clep", "Standardized Assessment") },
  "ENG 1": { title: "Writing" }, "ENG 2": { title: "Reports" }
};
const RECORDS = {};
const put = (r) => { RECORDS[r.college + "|" + r.control_number] = r; return r; };
// A degree with a choice: four required courses, then one of two.
put(record(NORCO, "50001", "Management for Welding Shops", DEGREE, [
  all("Required Courses: (12 units)", [course("WEL 10", 3), course("WEL 20", 3), course("WEL 30", 3), course("MAT 5", 3)]),
  { name: "ELECTIVES (Select 3 units from the following)", rule: "choose_units", minimum: 3, option_group: null, stated: {}, courses: [course("ENG 1", 3), course("ENG 2", 3)] }
], WELD, { total: 15, up: 9, program: { careers: ["Welding Shop Manager", "Welding Inspector"] } }));
// Its certificate: three of the same courses.
put(record(NORCO, "50003", "Ironworking Fundamentals", CERT, [all("Required Courses", [course("WEL 10", 3), course("WEL 20", 3), course("WEL 30", 3)])],
  { "WEL 10": WELD["WEL 10"], "WEL 20": WELD["WEL 20"], "WEL 30": WELD["WEL 30"] }, { total: 9, up: 6 }));
// The same course code at another college, where nothing has been said of it.
put(record(SANTA, "04207", "Automotive Technology", DEGREE, [all("Core", [course("WEL 10", 3), course("AUTO 1", 3)])],
  { "WEL 10": { title: "Welding One", here: earns("OSHA 30", "y-osha") }, "AUTO 1": { title: "Engines" } }, { total: 6, up: 3 }));
// A bachelor's degree, two courses and no credit on either.
put(record(SANTA, "46284", "Automotive Technology", "Baccalaureate of Science (B.S.) Degree.", [all("Upper Division", [course("AUTO 300", 3), course("AUTO 310", 3)])], { "AUTO 300": { title: "Shop Management" }, "AUTO 310": { title: "Diagnostics" } }, { total: 6 }));
// Hours, all of them earned; and a program nobody has counted.
put(record(CERR, "41001", "Pre-Apprenticeship", "Noncredit program", [all("Division/Department Requirements", [course("AED 1", 108), course("AED 2", 80)])],
  { "AED 1": { title: "Intro to Construction", here: earns("Construction Trades Pre-Apprenticeship", null, null) }, "AED 2": { title: "Hands-on Construction", here: earns("Construction Trades Pre-Apprenticeship", null, null) } }, { measure: "hours", total: 188, up: 188 }));
put(record(CERR, "41002", "Ironworker Safety", "Noncredit program", [all("Courses", [course("SAFE 1", 20)])], { "SAFE 1": { title: "Safety" } }, { measure: "hours", uncounted: true }));
const stop = (level, control, title, more) => Object.assign({ level, control_number: control, title, award: level === "bachelor" ? "Baccalaureate Degree" : level === "associate" ? DEGREE : CERT, units: null, record: true }, more);
const WAY = { "norco.json": { programs: { "50001": { comes_from: [{ control_number: "50003", record: true, title: "Ironworking Fundamentals", award: CERT, kind: "contains", shared: 3, of: 3, asks: 3, counts: 3 }] } },
  pathways: [{ id: "50001", title: "Welding Management", stops: [stop("noncredit", "50090", "Shop Skills", { record: false, award: "Noncredit program" }), stop("certificate", "50003", "Ironworking Fundamentals", { asks: 3, counts: 3 }), stop("associate", "50001", "Management for Welding Shops"),
    stop("bachelor", "50009", "Construction Management", { record: false, pathway: "t-cons" })] }] } };
const at = (college, control, more) => "#cpl-pathways/college/" + encodeURIComponent(college) + "/record/" + control + (more == null ? "/public" : more);
const parts = (p) => DRIVE.pageParts(p.root);
const names = (p) => parts(p).stops.map((s) => txt(s.querySelector("b")));
const side = (p) => p.root.querySelector(".cplpw-cside");
const word = (p, t, from) => [...(from || p.root).querySelectorAll("button, a")].find((b) => (typeof t === "string" ? txt(b) === t : t.test(txt(b))));
const click = async (p, n) => { n.dispatchEvent(new p.w.Event("click", { bubbles: true })); await p.settle(); };

(async () => {
  let p, s;
  // ── (a) the stops ──
  p = await V.open({ hash: at(NORCO, "50001"), records: RECORDS, ladders: WAY });
  s = parts(p).stops;
  check("⭐ (a) the pathway's stops, in order, named and never numbered", names(p).join() === "Before college,Certificate of achievement,Associate degree,Bachelor’s degree,Career" && s.every((x) => !/^\s*(\d+[.)\s]|step)/i.test(x.textContent)), names(p));
  check("⭐ (a) no stop is empty: each says what it is, and what credit does there or why nothing is said", s.every((x) => txt(x.querySelector("strong")).length > 2 && (txt(x.querySelector("em")) || txt(x.querySelector("span"))).length > 2), s.map(txt));
  const lost = s[0], first = p.at();
  check("⭐ (a) a stop whose record is not on file opens nothing, and says why", lost.tagName === "DIV" && /Courses not on file yet/.test(lost.textContent), [lost.tagName, txt(lost)]);
  check("(a) the others open", s.slice(1).filter((x) => !x.getAttribute("aria-current")).every((x) => x.tagName === "BUTTON"), s.map((x) => x.tagName));
  check("(a) the page opens on the program asked for", txt(p.root.querySelector(".cplpy-path [aria-current] b")) === "Associate degree" && parts(p).heading === "Associate degree in Management for Welding Shops", [parts(p).stop, parts(p).heading]);
  check("(a) the header names the pathway, and its line the college and each step of it", p.title() === "Welding Management" && parts(p).lead === "Norco College, from noncredit classes to a bachelor’s degree.", [p.title(), parts(p).lead]);
  check("(a) a bachelor's without its catalog record opens the degree's own page from the state's list", s[3].tagName === "BUTTON");
  // ── (c) between stops ──
  await click(p, s[1]);
  check("⭐ (c) a stop opens its program at its own address", p.at() === at(NORCO, "50003") && parts(p).heading === "Ironworking Fundamentals" && /^Certificate of achievement/.test(parts(p).stop), [p.at(), parts(p).heading, parts(p).stop]);
  check("(c) the pathway stays over it", p.title() === "Welding Management" && names(p).length === 5, [p.title(), names(p)]);
  await click(p, parts(p).stops[4]);
  check("⭐ (c) a stop with no record of its own has its address too", p.at() === "#cpl-pathways/college/Norco%20College/record/50003/career/public" && parts(p).heading === "Career" && /Welding Shop Manager/.test(txt(p.root.querySelector(".cplpy-main"))), [p.at(), txt(p.root.querySelector(".cplpy-main"))]);
  await p.back();
  check("⭐ (c) Back returns a stop, not out of the pathway", p.at() === at(NORCO, "50003") && parts(p).heading === "Ironworking Fundamentals", [p.at(), parts(p).heading]);
  await p.back();
  check("⭐ (c) and again to the stop it started from", p.at() === first && /^Associate degree/.test(parts(p).stop), [p.at(), parts(p).stop]);
  await p.forward();
  check("(c) Forward too", p.at() === at(NORCO, "50003") && /^Certificate/.test(parts(p).stop), [p.at(), parts(p).stop]);
  await click(p, parts(p).stops[3]);
  check("(c) the bachelor's opens its page, one step on", p.at() === "#cpl-pathways/college/Norco%20College/pathway/t-cons" && /Construction Management/.test(txt(p.root)), p.at());
  await p.back();
  check("(c) and Back from it is the stop", p.at() === at(NORCO, "50003") && names(p).length === 5, [p.at(), names(p)]);
  check("(a) none of it threw", !p.errors.length, p.errors);

  // A record the list marks low says so on its own page. What its checks found is the college's to read (Sam, 2026-12-30:
  // "I don't think we want the students viewing all the notes on what does and doesn't match up...but we do want the
  // citrus folks to see it").
  const SURE = /^Confidence 75 of 100\. Some details are still being matched with the catalog\. Confirm with the (\d{4}\u2013\d{4} )?catalog( \(opens in a new tab\))? and a counselor\.$/;
  const HAND = "This record was filed by hand from the college's catalog at a confidence of 75 of 100, so check it against the catalog.";
  const asLow = { hash: at(NORCO, "50001"), records: RECORDS, ladders: WAY, list: (l) => { l.low_under = 70; l.low_codes = ["hand_filed_low_confidence"]; l.flags = [HAND]; l.low = [[3, 75, [0]]]; return l; } };
  const low = (q) => q.root.querySelector(".cplpy-low"), sure = (q) => txt(q.root.querySelector(".cplpy-main .cplpy-sure")), source = (q) => txt(q.root.querySelector(".cplpy-source"));
  const sureWord = (q) => [...q.root.querySelectorAll(".cplpy-main .cplpy-sure button")].find((b) => txt(b) === "counselor");
  let q = await V.open(asLow);
  check("⭐ (k) a program filed by hand under 80 shows a student its low bar, that details are open, and who has the final word, never the note (Sam, 2026-12-30 and 12-31)", SURE.test(sure(q)) && !low(q) && txt(q.root).indexOf(HAND) < 0, sure(q));
  check("(k) and its confidence is said once", !/Confidence|counselor/.test(source(q)) && /control number 50001\.$/.test(source(q)), source(q));
  await click(q, word(q, "College"));
  check("⭐ (k) the college's line leads to the catalog check", low(q) && txt(low(q)) === "Confidence 75 of 100. Catalog check.", low(q) && txt(low(q)));
  low(q).querySelector("button").click();
  check("(k) with the keyboard on its heading", q.w.document.activeElement === q.root.querySelector(".cplpy-review h3"));
  q = await V.open(Object.assign({}, asLow, { hash: at(NORCO, "50003") }));
  check("⭐ (k) one with nothing open says its confidence and who has the final word, and nothing more", /^Confidence 88 of 100\. Confirm with the /.test(sure(q)) && !low(q), sure(q));
  sureWord(q).click(); await q.settle();
  check("(k) a counselor is one press away", /counselor/i.test(txt(q.root.querySelector(".cplpw-cside"))), txt(q.root.querySelector(".cplpw-cside")));
  await click(q, word(q, "College"));
  check("⭐ (k) the college reads its bar in the source's line, and no student's line", !sure(q) && /Confidence 88 of 100\./.test(source(q)), [sure(q), source(q)]);
  await click(q, word(q, "Partner"));
  check("⭐ (k) a partner reads the student's line, and no catalog check", /^Confidence 88 of 100\. Confirm with the /.test(sure(q)) && !q.root.querySelector(".cplpy-review"), sure(q));
  q = await V.open(Object.assign({ hold: true }, asLow)); await q.land();
  check("⭐ (k) a page opened before the list came says it once the list is in", SURE.test(sure(q)), [sure(q), source(q)]);
  p.w.close();

  // A certificate's stop and its degree's say how many of its courses count there, in the words of the fold below.
  for (const [counts, second, want] of [[3, false, "Every certificate course carries in"], [2, false, "2 of 3 certificate courses count"], [3, true, "Every course of the 2 certificates carries in"], [2, true, "Up to 9 units of credit"]]) {
    const certs = [stop("certificate", "50003", "Ironworking Fundamentals", { asks: 3, counts })].concat(second ? [stop("certificate", "50004", "Pipe Welding", { asks: 2, counts: 2 })] : []);
    p = await V.open({ hash: at(NORCO, "50001"), records: RECORDS, ladders: { "norco.json": { programs: {}, pathways: [{ id: "50001", title: "Welding Management", stops: certs.concat(stop("associate", "50001", "Management for Welding Shops")) }] } } });
    s = parts(p).stops;
    check("⭐ (a) " + counts + " of a certificate's 3 courses count" + (second ? ", beside a second certificate" : "") + ": the degree says \"" + want + "\"", txt(s[s.length - 2].querySelector("em")) === want && names(p)[1] === "Associate degree", s.map(txt));
    p.w.close();
  }

  p = await V.open({ hash: at(SANTA, "04207"), records: RECORDS, ladders: { "santa_ana.json": { programs: { "04207": {} }, pathways: [] } } });
  s = parts(p).stops;
  check("⭐ (a) a program that stands alone shows its one stop, with nothing to press", s.length === 1 && s[0].tagName === "DIV" && /^Associate degree/.test(txt(s[0])), s.map(txt));
  check("(a) and names itself in the header", p.title() === "Automotive Technology" && /Santa Ana College/.test(parts(p).lead), [p.title(), parts(p).lead]);
  p.w.close();

  // Arrived at by its own address, a stop opens: its program is known only once the table's list lands.
  p = await V.open({ hash: at(NORCO, "50003", "/career/public"), records: RECORDS, ladders: WAY });
  check("⭐ (a) a stop opens from its own address", p.at() === at(NORCO, "50003", "/career/public") && parts(p).heading === "Career" && /^Career/.test(parts(p).stop), [p.at(), parts(p).heading, parts(p).stop]);
  await click(p, parts(p).stops[1]);
  check("⭐ (a) and its program is a step from it", p.at() === at(NORCO, "50003") && parts(p).heading === "Ironworking Fundamentals", [p.at(), parts(p).heading]);
  p.w.close();
  // An address can name a stop its pathway lacks, or one that opens another page: the program itself, and its own address.
  for (const [college, control, stop, ladders] of [[NORCO, "50001", "bachelor", WAY], [NORCO, "50001", "apprenticeship", WAY], [SANTA, "04207", "career", null], [SANTA, "04207", "before", null]]) {
    p = await V.open({ hash: at(college, control, "/" + stop + "/public"), records: RECORDS, ladders: ladders || { "santa_ana.json": { programs: { "04207": {} }, pathways: [] } } });
    check("⭐ (a) /" + stop + " where the pathway has no such view opens the program, its dot and its address", p.at() === at(college, control) && /^Associate degree/.test(parts(p).stop) && /^Associate degree/.test(parts(p).heading) && parts(p).tiles.length > 1, [p.at(), parts(p).stop, parts(p).heading]);
    p.w.close();
  }

  // A training committee at the Apprenticeship stop: named with its courses while they are few, counted past five (the word
  // Trained by, beside the page, lists every one), and unsaid where the pathway's own cards already say it.
  const committee = async (college, slug, control, codes) => {
    const file = { college, slug, programs: {} }; file.programs[control] = { trained_by: [{ a: "Ironworker Joint Apprenticeship Training Committee", s: "Ironworker JATC", creds: [{ t: "Ironworker Apprenticeship", courses: codes }], courses: codes }] };
    p = await V.open({ hash: at(college, control, "/apprenticeship/public"), records: RECORDS, ladders: WAY, certs: { "index.json": { colleges: { [college]: slug } }, [slug + ".json"]: file } });
    const cards = [...p.root.querySelectorAll(".cplpy-ways li")].map(txt), beside = !!p.root.querySelector(".cplpy-side .cplpw-rtrained-open"), open = parts(p).stop;
    p.w.close(); return { cards, beside, open };
  };
  const six = ["WEL 10", "WEL 11", "WEL 12", "WEL 13", "WEL 14", "WEL 15"], few = await committee(NORCO, "norco", "50001", six.slice(0, 2)), lots = await committee(NORCO, "norco", "50001", six), own = await committee(CERR, "cerritos", "42158", six);
  check("⭐ (a) the Apprenticeship stop names the committee and its courses", few.cards.join() === "Ironworker Joint Apprenticeship Training CommitteeCredit for 2 courses: WEL 10 and WEL 11." && few.beside, few);
  check("(a) counts them past five", lots.cards.length === 1 && /Credit for 6 courses\.$/.test(lots.cards[0]) && lots.beside, lots);
  check("⭐ (a) and leaves it to the word beside the page where a person wrote the cards", own.cards.length > 2 && !own.cards.some((t) => /Training Committee/.test(t)) && own.beside && /^Apprenticeship/.test(own.open), own);

  // A bachelor's degree and the page that follows its credit: the state's list has a card for each, by control number.
  const auto = (more) => ({ "santa_ana.json": { programs: { "04207": {}, "46284": {} }, pathways: [{ id: "04207", title: "Automotive Technology", stops: [stop("associate", "04207", "Automotive Technology"), Object.assign(stop("bachelor", "46284", "Automotive Technology"), more)] }] } });
  p = await V.open({ hash: at(SANTA, "46284"), records: RECORDS, ladders: auto(), rows: [[2, "46284", "Automotive Technology", 4, 0, 0, 0, 0, 2]] });
  const degree = word(p, "See related credit");
  check("⭐ (a) a bachelor's own page leads to the credit in its field", !!degree && /^Bachelor’s degree/.test(parts(p).stop) && parts(p).tiles.length === 2, [parts(p).stop, parts(p).heading]);
  if (degree) await click(p, degree);
  check("⭐ (a) one step on, with Back to the degree", p.at() === "#cpl-pathways/college/Santa%20Ana%20College/pathway/t-auto", p.at());
  await p.back();
  check("(a) and the degree is there again", p.at() === at(SANTA, "46284") && parts(p).tiles.length === 2, p.at());
  p.w.close();
  p = await V.open({ hash: at(SANTA, "04207"), records: RECORDS, ladders: auto({ record: false }) });
  s = parts(p).stops;
  check("⭐ (a) a bachelor's whose record is not on file opens its card, though the pathway's file names none", s[1].tagName === "BUTTON" && !/not on file/.test(txt(s[1])), [s[1].tagName, txt(s[1])]);
  await click(p, s[1]);
  check("(a) at the card's own address", p.at() === "#cpl-pathways/college/Santa%20Ana%20College/pathway/t-auto", p.at());
  p.w.close();
  p = await V.open({ hash: at(SANTA, "04207"), records: RECORDS, ladders: auto({ record: false, control_number: "46999" }) });
  s = parts(p).stops;
  check("⭐ (a) and one with neither opens nothing, and says why", s[1].tagName === "DIV" && /Courses not on file yet/.test(txt(s[1])), [s[1].tagName, txt(s[1])]);
  p.w.close();

  // The college's own map is read for a few programs; for the rest there is none to show, and no address for one.
  p = await V.open({ hash: at(NORCO, "50001", "/term/public"), records: RECORDS, ladders: WAY });
  check("(a) no map term by term where none was read", ![...p.root.querySelectorAll("summary")].some((x) => /term.by.term/i.test(txt(x))));
  await click(p, word(p, "College"));
  check("⭐ (a) and the next address says nothing of terms", p.at() === at(NORCO, "50001", ""), p.at());
  p.w.close();
  // The catalog check is the college's, below the page's own part, signed in or not; a student never sees it, not even a
  // signed-in reviewer in the student's view (Sam, 2026-12-30).
  for (const reviewer of [false, true]) for (const who of ["/public", ""]) {
    p = await V.open({ hash: at(NORCO, "50001", who), records: RECORDS, ladders: WAY, reviewer });
    const rv = p.root.querySelector(".cplpy-review");
    check("⭐ (a) the catalog check: " + (who ? "none for a student" : "last on the page for a college") + (reviewer ? ", signed in" : ", signed out"), who
      ? !rv && !p.root.querySelector(".cplpw-rmeasures, .cplpw-rgaps") && !/Catalog check|Record checks/i.test(txt(p.root)) : rv && rv.previousElementSibling === p.root.querySelector(".cplpy-sheet") && txt(rv.querySelector("h3")) === "Catalog check", txt(p.root.querySelector(".cplpy")).slice(-300));
    if (rv) check("(a) who read it, and when, is said to a signed-in reviewer alone" + (reviewer ? ", signed in" : ", signed out"), /Display build/.test(txt(rv)) === reviewer, txt(rv).slice(-200));
    p.w.close();
  }

  // ── (b) hours, and what nobody has counted ──
  p = await V.open({ hash: at(CERR, "41001"), records: RECORDS, ladders: { "cerritos.json": { programs: {}, pathways: [] } } });
  let page = txt(p.root.querySelector(".cplpy"));
  check("⭐ (b) a program filed in hours says hours: 188 of them, and never units", /188 hours/.test(parts(p).says) && /188 hours/.test(parts(p).stop) && !/\b188 units|\b108 units|\b80 units/.test(page), [parts(p).says, parts(p).stop]);
  check("(b) on each course too", parts(p).tiles.map((t) => txt(t.querySelector(".u"))).join() === "108 hours,80 hours", parts(p).tiles.map((t) => txt(t.querySelector(".u"))));
  check("(b) hours toward a noncredit program transfer nowhere, so nothing offers it", !word(p, /Transfer to CSU or UC/));
  p.w.close();
  for (const who of ["/public", ""]) {
    p = await V.open({ hash: at(CERR, "41002", who), records: RECORDS, ladders: { "cerritos.json": { programs: {}, pathways: [] } } });
    page = txt(p.root.querySelector(".cplpy"));
    check("⭐ (b) a program nobody has counted never reads zero, " + (who ? "student" : "college"), !/\b0\b|\bzero\b|None of|No course here earns/i.test(page.replace(/20 hours|2026–2027|41002/g, "")), page.slice(0, 600));
    if (!who) check("⭐ (b) and says it has not been counted", /The record ?Credit not counted yet\./.test(page), page.slice(-500));
    p.w.close();
  }

  // ── (d) the course beside the page ──
  const shared = { colleges: ["Norco", "Santa Ana", "Cerritos", "El Camino"], by: { "WELD M1001": [["OSHA 30", [["x", "", "", "", [0, 1]], ["y", "", "", "", [1, 2]]]]], "WELD M1003": [["OSHA 30", [["x", "", "", "", [0]]]]] } };
  p = await V.open({ hash: at(NORCO, "50001"), records: RECORDS, ladders: WAY, shared });
  p.w.CPL_CB05_TRANSFER_STATUS = { status: {} };
  const keys = ["NORCO", "NORCO COLLEGE", "Norco", "Norco College", "norco"];
  keys.forEach((k) => { p.w.CPL_CB05_TRANSFER_STATUS.status[k] = { A: "WEL 10|WEL10", B: "WEL 20|WEL20", C: "WEL 30|WEL30" }; });
  const openCourse = async (code) => { await click(p, DRIVE.cardOf(p.w, p.root, code).querySelector("button.cplpw-rcode")); return txt(side(p)); };
  const one = await openCourse("WEL 10");
  check("⭐ (d) an M-ID names the other colleges with approved credit, never counting this one", /M-ID WELD M1001, Welding One\. 2 other colleges award credit for it\. No transfer guarantee\./.test(one), one);
  check("⭐ (d) a course both systems take says CSU and UC, the two words", same([...side(p).querySelectorAll(".cplpw-rto b")].map(txt), ["CSU", "UC"]), side(p).innerHTML.slice(0, 1500));
  check("⭐ (d) the sidebar stands beside the page, not over it: inside the same row", side(p).parentNode === p.root.querySelector(".cplpy-stop") && side(p).parentNode.classList.contains("open"));
  const two = await openCourse("WEL 20");
  check("⭐ (d) a C-ID is approved statewide", /C-ID WELD 120, Welding Two\. Approved statewide\./.test(two), two);
  check("(d) a course CSU alone takes says CSU alone", same([...side(p).querySelectorAll(".cplpw-rto b")].map(txt), ["CSU"]));
  const three = await openCourse("WEL 30");
  check("⭐ (d) an M-ID no other college credits says nothing of it", !/M-ID|award credit/.test([...side(p).querySelectorAll(".sid")].filter((x) => !x.hidden).map(txt).join(" ")) && /Welding Three/.test(three), three);
  check("⭐ (d) and a course that transfers to neither shows neither", !side(p).querySelector(".cplpw-rto"));
  p.w.close();

  // ── (e) what a student has ──
  p = await V.open({ hash: at(NORCO, "50001"), records: RECORDS, ladders: WAY, shared });
  const sent = p.asked.length;
  const have = () => txt(p.root.querySelector(".cplpy-have .left")), marked = () => [...p.root.querySelectorAll(".cplpy-main li.yours")].map((li) => li.getAttribute("data-code")).join();
  const tick = async (t) => { const l = [...side(p).querySelectorAll(".cplpy-ticks label")].find((x) => t.test(txt(x))), b = l.querySelector("input"); b.checked = !b.checked; b.dispatchEvent(new p.w.Event("change", { bubbles: true })); await p.settle(); return b; };
  check("(e) nothing is counted before a student says anything", p.root.querySelector(".cplpy-have .left").hidden && !marked());
  await click(p, word(p, "Add what you have"));
  const rest = () => txt(p.root.querySelector(".cplpy-have .rest"));
  check("⭐ (e) the list opens beside the courses, its count over it", !!side(p) && have() === "5courses left" && !/approved/.test(rest()), [have(), rest()]);
  check("⭐ (e) each credential once, with the courses it matches here", [...side(p).querySelectorAll(".cplpy-ticks label")].map(txt).join("|") === "OSHA 30Matches 2 courses here|CLEP College MathematicsMatches MAT 5", [...side(p).querySelectorAll(".cplpy-ticks label")].map(txt));
  await tick(/OSHA 30/);
  check("⭐ (e) one credential marks every course it earns, and the count follows", marked() === "WEL 10,WEL 20" && have() === "3courses left", [marked(), have()]);
  check("(e) and says where to ask for it, and what to bring", /^On your list\. ?Get this credit ?\. Bring your certificate or card, and its date\.$/.test(txt(side(p).querySelector(".cplpy-door"))), txt(side(p)));
  check("⭐ (e) each row a student has says so in words", [...p.root.querySelectorAll(".cplpy-main li.yours .cplpw-rgot")].every((b) => !b.hidden && txt(b) === "You have this") && [...p.root.querySelectorAll(".cplpy-main li:not(.yours) .cplpw-rgot")].every((b) => b.hidden));
  const pick = side(p).querySelector("select");
  pick.value = "ENG 1"; await click(p, word(p, "Add", side(p)));
  check("⭐ (e) a course finished there meets the choice of one, whole", have() === "2courses left" && /ENG 1/.test(marked()), [have(), marked()]);
  await (async () => { pick.value = "ENG 2"; await click(p, word(p, "Add", side(p))); })();
  check("⭐ (e) a second of the same choice takes no required course off the count", have() === "2courses left", have());
  check("⭐ (e) credit from another college is marked Planned, and sends the student to the college until then", /^Planned Ask your college to review it\.$/.test(txt(side(p).querySelector(".cplpy-far"))), txt(side(p).querySelector(".cplpy-far")));
  check("(e) the list says who decides, and the count says what is left", /Your college decides each one\./.test(txt(side(p))) && /^Once your credit is approved: 2 required/.test(rest()), [txt(side(p)).slice(0, 200), rest()]);
  await click(p, word(p, "Done", side(p)));
  check("(e) closed, the word that opens the list stands between the count and that line, which reads on its own", /^2courses left ?Add what you have ?Once your credit is approved: 2 required/.test(txt(p.root.querySelector(".cplpy-have"))), txt(p.root.querySelector(".cplpy-have")));
  check("(e) the list closes and the marks stay", !side(p) && /WEL 10,WEL 20/.test(marked()) && have() === "2courses left", [marked(), have()]);
  await click(p, parts(p).stops[1]);
  check("⭐ (e) what counts toward the degree counts toward its certificate", marked() === "WEL 10,WEL 20" && have() === "1course left", [marked(), have()]);
  p.w.location.hash = at(SANTA, "04207"); await V.tick(20); await p.settle();
  check("⭐ (e) and nothing follows the student to another college", parts(p).tiles.length === 2 && !marked() && p.root.querySelector(".cplpy-have .left").hidden, [marked(), have()]);
  p.w.location.hash = at(NORCO, "50003"); await V.tick(20); await p.settle();
  await click(p, word(p, "Clear"));
  check("⭐ (e) Clear takes every mark away", !marked() && p.root.querySelector(".cplpy-have .left").hidden, [marked(), have()]);
  await click(p, word(p, "Add what you have"));
  side(p).querySelector("select").value = "WEL 10"; await click(p, word(p, "Add", side(p)));
  check("(e) a course finished there waits on nobody, and the count says no more", marked() === "WEL 10" && !p.root.querySelector(".cplpy-have .left").hidden && !/approved/.test(rest()), [marked(), have(), rest()]);
  check("⭐ (e) nothing is stored in the browser, and every read is a read", !Object.keys(p.local).length && !Object.keys(p.per).some((k) => /tick|mine|have/i.test(k)) && !JSON.stringify([p.local, p.per]).match(/OSHA|WEL 10|ENG 1/) && p.asked.every((a) => a.method === "GET" && !a.body), [p.local, p.per, p.asked.filter((a) => a.method !== "GET")]);
  check("⭐ (e) and none of it names what the student ticked", p.asked.slice(sent).every((a) => !/OSHA|CLEP/i.test(decodeURIComponent(a.url))), p.asked.slice(sent).map((a) => a.url));
  p.w.close();

  // ── (f) the next step ──
  const contacts = [{ college: "Norco College", landing_page_url: "", cpl_counselor_email: "cpl.counselor@example.edu", cpl_coordinator_email: "not an address" }, { college: "Santa Ana College", landing_page_url: "", cpl_counselor_email: "", cpl_coordinator_email: "" }];
  p = await V.open({ hash: at(NORCO, "50001"), records: RECORDS, ladders: WAY, contacts });
  await click(p, word(p, "Ask a counselor"));
  check("⭐ (f) a counselor is named by position, with an address to write to", /^CPL counselor at Norco College: cpl\.counselor@example\.edu$/.test(txt(side(p).querySelector(".cplpw-cside-body p"))) && side(p).querySelector("a").getAttribute("href") === "mailto:cpl.counselor@example.edu", txt(side(p)));
  await click(p, word(p, "College"));
  await click(p, word(p, "CPL coordinator"));
  check("⭐ (f) an address that is none is never printed: the page says there is none on file", /No CPL coordinator on file at Norco College\. Ask the counseling office\./.test(txt(side(p))) && !/not an address/.test(txt(side(p))), txt(side(p)));
  await click(p, word(p, "Student"));
  await click(p, word(p, "Get credit"));
  const bar = p.root.querySelector(".cplpw-gbar"), shown = bar ? [...bar.querySelectorAll("li")].map(txt) : [];
  check("⭐ (f) Get credit opens in the bar below the page, on the college's own page or MAP's", !!bar && /Norco College/.test(txt(bar)) && p.root.querySelector(".cplpy > .cplpw-gbar-host").contains(bar), bar && txt(bar).slice(0, 300));
  check("⭐ (f) a credential that counts on two courses is listed once", shown.filter((x) => /OSHA 30/.test(x)).length === 1 && shown.filter((x) => /CLEP/.test(x)).length === 1, shown);
  p.w.close();
  p = await V.open({ hash: at(NORCO, "50001"), records: RECORDS, ladders: WAY, contacts: "down" });
  await click(p, word(p, "Ask a counselor"));
  check("⭐ (f) a contacts list that cannot be read says so, and never that nobody is on file", /The contacts did not load\. Close and reopen to try again\./.test(txt(side(p))) && !/on file/.test(txt(side(p))), txt(side(p)));
  p.w.close();
  p = await V.open({ hash: at(CERR, "41002"), records: RECORDS, ladders: { "cerritos.json": { programs: {}, pathways: [] } } });
  check("⭐ (f) a program with no credit there offers no credit page, and points to the college's programs that have some", !word(p, /^Get credit/) && !!word(p, "See programs with CPL"), txt(p.root.querySelector(".cplpy-side")));
  await click(p, word(p, "See programs with CPL"));
  check("(f) which opens them", p.at() === "#cpl-pathways/college/Cerritos%20College/programs/here" && p.rows().length === 2, [p.at(), p.rows()]);
  p.w.close();

  // ── (g) a file that lands late ──
  p = await V.open({ hash: at(NORCO, "50001"), records: RECORDS, ladders: WAY, slow: true });
  check("(g) the page waits a moment for its pathway, saying what it reads", /Reading the courses/.test(txt(p.root.querySelector(".cplpy-main"))) && parts(p).stops.length === 0, txt(p.root.querySelector(".cplpy-main")));
  await V.tick(2600); await p.settle();
  check("⭐ (g) and no longer than that: the courses stand without it", parts(p).tiles.length === 6 && names(p).join() === "Associate degree,Career", [parts(p).tiles.length, names(p)]);
  await click(p, word(p, "Add what you have"));
  await tick(/OSHA 30/);
  const list = side(p), rowOf = DRIVE.cardOf(p.w, p.root, "WEL 10");
  await p.landWays();
  check("⭐ (g) the stops join in", names(p).length === 5 && p.title() === "Welding Management", [names(p), p.title()]);
  check("⭐ (g) and nothing a reader has open moves: the same list, the same tick, the same rows", side(p) === list && list.querySelector("input:checked") && DRIVE.cardOf(p.w, p.root, "WEL 10") === rowOf && marked() === "WEL 10,WEL 20" && have() === "3courses left", [side(p) === list, marked(), have()]);
  p.w.close();
  p = await V.open({ hash: at(NORCO, "50001"), records: RECORDS, ladders: WAY, slowRecord: "50003" });
  await click(p, parts(p).stops[1]);
  check("⭐ (g) while a stop's record is read, the stops stay and the one pressed is marked", names(p).length === 5 && /^Certificate/.test(parts(p).stop) && /Reading the courses/.test(txt(p.root.querySelector(".cplpy-main"))), [names(p), parts(p).stop, txt(p.root.querySelector(".cplpy-main"))]);
  await click(p, parts(p).stops[2]);
  await p.landRecord();
  check("⭐ (g) a stop asked for since keeps the page when the first one's record lands", /^Associate degree/.test(parts(p).stop) && parts(p).tiles.length === 6 && p.at() === at(NORCO, "50001"), [parts(p).stop, parts(p).tiles.length, p.at()]);
  p.w.close();
  p = await V.open({ hash: at(NORCO, "50003", "/career/public"), records: RECORDS, ladders: WAY, slow: true });
  await V.tick(2600); await p.settle();
  check("(g) a stop its address names, still on the way: the program stands, and the address waits", parts(p).heading === "Certificate of achievement" && p.at() === at(NORCO, "50003", "/career/public"), [parts(p).heading, p.at()]);
  await p.landWays();
  check("⭐ (g) and the stop opens when its pathway lands", parts(p).heading === "Career" && /^Career/.test(parts(p).stop) && p.at() === at(NORCO, "50003", "/career/public"), [parts(p).heading, parts(p).stop, p.at()]);
  p.w.close();
  p = await V.open({ hash: at(NORCO, "50001"), records: {}, ladders: WAY });
  check("⭐ (g) a record that cannot be read says so, with a way to try again, and offers no stop", /This program’s record did not load\./.test(txt(p.root.querySelector(".cplpy-main"))) && !!word(p, "Try again") && !p.root.querySelector(".cplpy-path button"), txt(p.root.querySelector(".cplpy")));
  p.w.close();

  // ── (h) the catalog's own headings, made readable ──
  p = await V.open({ hash: at(NORCO, "50001"), records: RECORDS, ladders: WAY });
  check("⭐ (h) a heading keeps the catalog's words, said plainly, its units once", same(parts(p).groups.slice(0, 2), ["Required courses, 12 units", "Electives (Select 3 units from the following)"]), parts(p).groups);
  const T = p.w.CPL_PATHWAYS_WAY.words;
  const b = (name, rule, min, max, n) => ({ name, rule: rule || "all", minimum: n == null ? null : n, stated: { min: min == null ? null : min, max: max == null ? min == null ? null : min : max }, courses: [] });
  const HEADS = [   // the catalog's heading, its rule and its units, and what the page says
    [b("MAJOR REQUIREMENTS"), "Major requirements"],
    [b("Required Courses: (24 units)", "all", 24), "Required courses, 24 units"],
    [b("Required core courses (23 units):"), "Required core courses, 23 units"],
    [b("Electives (6-7 units)", "choose_units", 6, 7, 6), "Electives, choose 6 to 7 units"],
    [b("LIST A", "choose_courses", 3, 3, 1), "List A, choose 1 course, 3 units"],
    [b("LIST A (10 UNITS)", "all", 10), "List A, 10 units"],
    [b("List A: (Select one course)", "choose_courses", 3, 4, 1), "List A, select one course, 3 to 4 units"],
    [b("IN ADDITION, complete SIX (6) units from the following:", "choose_units", 6, 6, 6), "In addition, complete six (6) units from the following"],
    [b("LIST B: SELECT TWO COURSES", "choose_courses", 6, 6, 2), "List B: select two courses, 6 units"],
    [b("COURSES REQUIRED FOR THE MAJOR: HUMA 106 and HUMA 201"), "Courses required for the major: HUMA 106 and HUMA 201"],
    [b("Differential Equations and Linear Algebra (MATH 7 AND MATH 26)", "all", 7), "Differential Equations and Linear Algebra (MATH 7 and MATH 26), 7 units"],
    [b("OTHER LVN-RN Degree REQUIREMENTS"), "Other LVN-RN Degree requirements"],
    [b("ENGLISH AND SPANISH CORE"), "English and Spanish core"],
    [b("YEAR TWO (Semester 4, 10.5 units)", "all", 10.5), "Year two (Semester 4, 10.5 units)"],
    [b("Suggested Electives", "recommended"), "Suggested Electives, recommended, not required"],
    [b("", "all", 12), "Required courses, 12 units"]
  ];
  HEADS.forEach(([x, want]) => { const got = T.block(x, "units"); check("⭐ (h) \"" + x.name + "\" reads \"" + want + "\"", got === want, got); });
  check("⭐ (h) an amount reads as a person says it", T.amount(1, null, "units") === "1 unit" && T.amount(3, 4.5, "units") === "3 to 4.5 units" && T.amount(null, null, "units") === "" && T.amount(1188, 1188, "hours") === "1,188 hours", [T.amount(1, null, "units"), T.amount(3, 4.5, "units"), T.amount(1188, 1188, "hours")]);
  check("(h) an award by its level, blank or abbreviated as the state files it", ["A.S. Degree", "A.A- T Degree", "Baccalaureate Degree", CERT, "Noncredit program", ""].map(T.level).join() === "associate,associate,bachelor,certificate,before,other");

  // ── (i) the look ──
  const css = p.w.document.getElementById("cplpy-css").textContent, src = fs.readFileSync("cpl_pathways_way.js", "utf8").replace(/^\s*\/\/.*$|\/\*[^]*?\*\//gm, "");
  check("⭐ (i) no link or word is underlined at rest", css.split("\n").filter((l) => /text-decoration:underline/.test(l)).every((l) => l.slice(0, l.indexOf("{")).split(",").every((x) => /:hover|:focus-visible/.test(x))));
  check("⭐ (i) tokens, never a raw color", !/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(css));
  const ruleOf = (sel) => css.split("\n").find((l) => l.startsWith("#tab-cpl-pathways .cplpy " + sel + " {")) || "";
  check("⭐ (i) a long title, name or code wraps wherever it stands", [".cplpy-at", ".cplpy-ways b", ".cplpw-rcode", ".cplpw-rtile .ttl", ".cplpy-creds b", ".cplpy-ticks b"].every((x) => /overflow-wrap:anywhere/.test(ruleOf(x))) && /overflow-wrap:anywhere/.test(p.w.CPL_PATHWAYS_FRAME.CSS.split("\n").find((l) => /cplpf-title \{/.test(l)) || ""), [".cplpy-at", ".cplpy-ways b", ".cplpw-rcode", ".cplpw-rtile .ttl", ".cplpy-creds b", ".cplpy-ticks b"].filter((x) => !/overflow-wrap:anywhere/.test(ruleOf(x))));
  const HEAD = /^(How|What|Where|When|Why|Who|Which)\b/, words = txt(p.root);
  check("(i) no heading opens on How, What, Where, When, Why, Who or Which", [...p.root.querySelectorAll("h1,h2,h3,h4,summary")].every((h) => !HEAD.test(txt(h))), [...p.root.querySelectorAll("h1,h2,h3,h4,summary")].map(txt).filter((t) => HEAD.test(t)));
  check("(i) plain words, never an emoji or an icon", !/\p{Extended_Pictographic}|[✓✔⊕★]/u.test(words + src), (words + src).match(/\p{Extended_Pictographic}|[✓✔⊕★]/gu));
  check("(i) no page names the session tools", !/\bSky\b|COBIx/.test(words + src));
  check("(i) every word that opens something beside the page or under it says so to a screen reader", [...p.root.querySelectorAll(".cplpy-side button, .cplpy-have button")].filter((b) => !/Clear|Show|See programs|Print/.test(txt(b))).every((b) => b.getAttribute("aria-controls") || b.getAttribute("aria-haspopup")), [...p.root.querySelectorAll(".cplpy-side button, .cplpy-have button")].filter((b) => !b.getAttribute("aria-controls") && !b.getAttribute("aria-haspopup")).map(txt));
  // A title that joins its words with slashes turns after one, never inside a word; what it says is unchanged.
  const slashed = p.w.document.createElement("p"); p.w.CPL_PATHWAYS_FRAME.slashed("Alarms/Codes/Circuits").forEach((x) => slashed.append(x));
  check("⭐ (i) a title may turn after a slash", slashed.innerHTML === "Alarms/<wbr>Codes/<wbr>Circuits" && txt(slashed) === "Alarms/Codes/Circuits" && p.w.CPL_PATHWAYS_FRAME.slashed("Welding II").join() === "Welding II" && p.w.CPL_PATHWAYS_FRAME.slashed(null).length === 0, slashed.innerHTML);
  check("(i) on the course cards, the tab's and the page's own", /"ttl", window\.CPL_PATHWAYS_FRAME \? window\.CPL_PATHWAYS_FRAME\.slashed\(/.test(fs.readFileSync("cpl_pathways.js", "utf8")) && /"ttl", F\.slashed\(/.test(src));
  check("(i) and no pattern an older phone's browser cannot read", !/\(\?<[=!]/.test(src + fs.readFileSync("cpl_pathways_frame.js", "utf8") + fs.readFileSync("cpl_pathways.js", "utf8")));
  // What the page marks hidden is out of sight by the page's own rules, at rest and with each part open.
  const out = [], look = (when) => [...p.root.querySelectorAll("[hidden]")].filter((n) => DRIVE.shown(p.w, n)).forEach((n) => out.push([when, n.tagName + "." + n.className, txt(n).slice(0, 40)]));
  let parted = 0;
  // A panel's body scrolls inside the panel: it takes the keyboard's focus and says whose words it holds, link or no link.
  const stuck = [], reach = (when) => [...p.root.querySelectorAll(".cplpw-cside-body, .cplpw-gbar-body")].forEach((b) => {
    const by = b.getAttribute("aria-labelledby"), name = b.getAttribute("aria-label") || (by && p.w.document.getElementById(by) ? txt(p.w.document.getElementById(by)) : "");
    if (b.tabIndex !== 0 || b.getAttribute("tabindex") !== "0" || b.getAttribute("role") !== "group" || !name) stuck.push([when, b.className, b.getAttribute("tabindex"), name]);
  });
  for (const [who, presses] of [["Student", ["Add what you have", "Ask a counselor", "Find an online class", /^See all \d+ credentials/, "Get credit"]], ["College", ["CPL coordinator", "WEL 10"]]]) {
    await click(p, word(p, who)); look(who);
    for (const w of presses) { const b = word(p, w); if (!b) continue; parted++; await click(p, b); look(who + ", " + w); reach(who + ", " + w); }
  }
  check("⭐ (i) whatever the page marks hidden, a browser hides", parted > 4 && !out.length, [parted, out.slice(0, 6)]);
  check("⭐ (j) every panel's body takes the keyboard's focus, by its panel's name", !stuck.length, stuck.slice(0, 6));
  check("(i) the site's file list serves the page's file, and the tab loads it", fs.readFileSync(".github/pages_allowlist.txt", "utf8").includes("publish cpl_pathways_way.js") && /loadScript\("cpl_pathways_way\.js", "CPL_PATHWAYS_WAY"/.test(fs.readFileSync("cpl_pathways.js", "utf8")));
  p.w.close();

  // ── (z) the college's file in capitals, as COCI prints Cuesta's: the page's name, its stops and what leads to it (S880) ──
  {
    const loud = JSON.parse(JSON.stringify(WAY)), said = new Set();
    (function up(x) { if (x && typeof x === "object") for (const k of Object.keys(x)) if (k === "title") { x[k] = x[k].toUpperCase(); said.add(x[k]); } else up(x[k]); })(loud);
    p = await V.open({ hash: at(NORCO, "50001"), records: RECORDS, ladders: loud });
    check("⭐ (z) a pathway in capitals reads in title case on its program's page: the header, the stops and the rest of the page",
      said.size > 3 && p.title() === "Welding Management" && /Shop Skills/.test(p.root.textContent) && ![...said].some((t) => p.root.textContent.includes(t)), [p.title(), [...said].filter((t) => p.root.textContent.includes(t))]);
    p.w.close();
  }

  /* (aa) A long list to choose from (Citrus's Cal-GETC: 237 courses in 11 lists ran 28 screens on a phone). Sam, 2026-12-29:
     "do you think you could make the choice clear and easy?"; and of the page on a computer, 2026-12-30: "Cal-getc looks
     great!". So only a narrow page folds, and never a required course, one with credit, or one a student ticked. */
  const run = (at, n) => Array.from({ length: n }, (_, i) => course("ZED " + (at + i), 3)), pickOne = (name, cs, rule) => ({ name, rule: rule || "choose_courses", minimum: 1, option_group: null, stated: { min: 3, max: 3 }, courses: cs });
  const LISTS = [pickOne("Area 3: Arts", run(100, 20)), pickOne("Area 1: English", run(200, 16)), all("Core Courses", run(300, 20)), pickOne("Electives", run(400, 17), "choose_units")];
  const facts = {}; LISTS.forEach((b) => b.courses.forEach((c) => { facts[c.code] = { title: "Course " + c.code }; }));
  facts["ZED 115"].here = earns("Emergency Medical Technician", "77");
  p = await V.open({ hash: at(NORCO, "50003"), records: Object.assign({}, RECORDS, { [NORCO + "|50003"]: record(NORCO, "50003", "Ironworking Fundamentals", CERT, LISTS, facts, { total: 40 }) }), ladders: WAY });
  const cardsOf = (code) => [...p.root.querySelectorAll("ul.cplpy-cards")].filter((u) => u.querySelector('li[data-code="' + code + '"]'))[0], arts = cardsOf("ZED 100"), every = word(p, "All 20 courses"), kept = (u) => [...u.querySelectorAll("li.cplpw-rtile")].map((li) => li.getAttribute("data-code"));
  check("⭐ (aa) a list of more than 16 courses to choose from folds on a phone, and says which list it is", !!every && arts.classList.contains("long") && every.parentNode === arts.lastElementChild && every.getAttribute("aria-label") === "All 20 courses, Area 3: Arts" && !!word(p, "All 17 courses"), every && every.getAttribute("aria-label"));
  check("⭐ (aa) a list of 16 and a list of required courses never fold", !cardsOf("ZED 200").classList.contains("long") && !cardsOf("ZED 300").classList.contains("long") && p.root.querySelectorAll(".cplpy-every").length === 2);
  check("(aa) every course is on the page, in the catalog's order", same(kept(arts), LISTS[0].courses.map((c) => c.code)), kept(arts));
  const sheet = [...p.w.document.querySelectorAll("style")].map((x) => x.textContent).join(" "), narrow = (/@container cplpf \(max-width:560px\) \{([\s\S]*?)\} \}/.exec(sheet) || [])[1] || "";
  check("⭐ (aa) only a narrow page hides a card, and never one with credit or one ticked", /\.cplpy-cards\.long > \.cplpw-rtile:nth-child\(n\+9\):not\(\.here\):not\(\.yours\) \{ display:none; \}/.test(narrow) && (sheet.match(/\.cplpy-cards\.long/g) || []).length === 2 && arts.children[15].classList.contains("here"), narrow.slice(-300));
  check("(aa) a printed page shows every course and no word to press", /@media print \{[^@]*\.cplpy-cards\.long > \.cplpw-rtile \{ display:grid !important; \}[^@]*\.cplpy-every,/.test(sheet));
  await click(p, every);
  check("⭐ (aa) one press shows the rest and takes its own word away", !arts.classList.contains("long") && !word(p, "All 20 courses") && !!word(p, "All 17 courses"));

  let bad = 0;
  for (const [n, ok, why] of results) { if (!ok) bad++; console.log((ok ? "PASS  " : "FAIL  ") + n + (!ok && why !== undefined ? "  — " + JSON.stringify(why).slice(0, 900) : "")); }
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed: a pathway's own page");
  process.exit(bad ? 1 : 0);
})().catch((e) => { results.filter((r) => !r[1]).forEach((r) => console.log("FAIL  " + r[0], JSON.stringify(r[2] === undefined ? "" : r[2]).slice(0, 900))); console.error(e); process.exit(1); });
