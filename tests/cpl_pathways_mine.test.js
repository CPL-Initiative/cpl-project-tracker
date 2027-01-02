// The cards of a college's own staff, on its page in CPL Pathways (Sam, 2027-01-01, on My College: "originally intended to
// serve as a homepage for college staff to work on cpl"). cpl_pathways_mine.js draws them from the page's own lists and from
// what college_briefing.js reads of it (facts).
//
// WHAT THIS GUARDS, each a way the page could mislead a college:
//   (a) a next step shown to a college it does not fit, or left out where it does; more than five; another order than ruled;
//   (b) a figure typed in, or one that is not what its panel holds: every figure of every college here is pressed and counted;
//   (c) "nothing left" said of a source that did not answer, or a read on its way shown as a zero;
//   (d) a figure of fewer than 10 students printed, or read as 0;
//   (e) a dead link: every link and every control of every card and panel is followed;
//   (f) a second ask box, a question that reaches Sierra without the college the page shows, or what only the draft star
//       system prints: a star, a target, "one of N colleges";
//   (g) the cards on a student's or a partner's page, or their tables read for one;
//   (h) a name, an email or a gated table on a public page, and a role only signed-in staff see given to them as open;
//   (i) a panel left standing beside another college, another side or another reader; the keyboard's place lost as a figure lands;
//   (j) the page without this file, or without the one that holds the college's facts;
//   (k) the look: plain words, tokens, titles that are nouns, a control's own name;
//   (l) a way into the college's credentials that opens on nothing, or stands where the college has none of its kind.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_mine.test.js`).
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
const { txt } = V;
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const CERR = "Cerritos College", NORCO = "Norco College", SANTA = "Santa Ana College", ELCO = "El Camino College", FOOT = "Foothill College";
const at = (college, more) => "#cpl-pathways/college/" + encodeURIComponent(college) + (more || "");
const clone = (x) => JSON.parse(JSON.stringify(x));

/* Four colleges, each its own case: Santa Ana has work of every kind; Norco has none left; El Camino's students are too few
   to print; Cerritos is in no table of MAP's. */
const row = (id, more) => Object.assign({ college_id: id, suppressed: false, students: 0, dormant_credits: 0, articulated_waiting: 0, applied_credits: 0, transcribed_credits: 0 }, more);
const item = (title, control, n) => Array.from({ length: n }, (_, i) => ({ college: SANTA, program_title: title, control_number: control, award: "A.S. Degree", catalog_year: "2026-2027", n: i + 1, kind: "Catalog and state file differ", text: "The catalog prints course " + "ABC"[i] + ", and the state's file does not." }));
const mark = (college, students, units, each, transcribed, rate, per, met) => ({ college, students, units, avgUnits: each, transcribedUnits: transcribed, transcriptionRate: rate, avgTranscribed: per, criteriaMetCount: met });
const person = (k) => ({ [k]: "Name on file", [k + "_email"]: "name@example.org" });
const STAFF = {
  summary: [row(903, { students: 412, dormant_credits: 5161, articulated_waiting: 126, applied_credits: 318, transcribed_credits: 84 }),
    row(902, { students: 57, dormant_credits: 900, applied_credits: 40, transcribed_credits: 31 }),
    row(904, { suppressed: true, students: null, dormant_credits: null, articulated_waiting: null, applied_credits: null, transcribed_credits: null })],
  contacts: [Object.assign({ college: SANTA, landing_page_url: "https://example.org/santa-ana" }, person("cpl_coordinator"), person("cpl_counselor")), Object.assign({ college: NORCO }, person("cpl_coordinator"))],
  waiting: [{ college_id: 903, course_type: "Area Credit", credit_rec: "Physical education", sum_articulated_credits: 84, distinct_students: 28 },
    { college_id: 903, course_type: "Elective Credit", credit_rec: "Leadership", sum_articulated_credits: 30, distinct_students: 14 },
    { college_id: 903, sum_articulated_credits: 12, withheld_recommendations: 3 }],
  share: [["COURSE", 210], ["AREA", 450], ["ELECTIVE", 90]].map(([dest, n]) => ({ college_id: 903, dest, rows_n: n, suppressed: false }))
    .concat([["COURSE", 31], ["AREA", null]].map(([dest, n]) => ({ college_id: 902, dest, rows_n: n, suppressed: n === null }))),
  items: item("Automotive Technology", "04207", 3).concat(item("Automotive Service", "04208", 2)),
  live: { scraped_at: "2026-12-31T17:07:50Z", tiers: { leading: { colleges: [] }, advancing: { colleges: [mark(SANTA, 412, 5600, 13.6, 84, 1.5, 0.2, 2), mark(NORCO, 57, 940, 16.5, 31, 3.3, 0.5, 1)] }, inactive: { colleges: [mark(ELCO, 4, 30, 7.5, 0, 0, 0, 1)] } } },
  activity: [{ college: SANTA, vets: 315, jst: 179, default_credit_units: 0, no_default_credit: true, default_credit_status: "none" },
    { college: NORCO, vets: 40, jst: 40, default_credit_units: 3, no_default_credit: false, default_credit_status: "set_up" },
    { college: ELCO, vets: 6, jst: 2, default_credit_units: 3, no_default_credit: false, default_credit_status: "set_up" }]
};
// Signed in, the tables themselves: what stands on the students' plans, and all eight roles.
const SIGNED = Object.assign(clone(STAFF), {
  summary: clone(STAFF.summary).map((r) => Object.assign(r, r.suppressed ? { applied_in_plan: 3, students: 4, dormant_credits: 30, articulated_waiting: 0, applied_credits: 3, transcribed_credits: 0 } : { applied_in_plan: Math.round(r.applied_credits / 2) })),
  contacts: [Object.assign({ college: SANTA }, ...["primary_contact", "cpl_coordinator", "cpl_counselor", "articulation_officer", "vpaa", "vpss"].map(person)),
    Object.assign({ college: NORCO }, ...["cpl_coordinator", "cpl_counselor", "articulation_officer", "faculty_lead", "certifying_official", "vpaa", "vpss"].map(person))]
});
const FLAG = "The page prints only some of the courses the state lists for this program.", GONE = "A read of the college's whole catalog listing found no page for this program.";
const listed = (l) => { l.low_under = 70; l.flags = [FLAG, GONE]; l.low = [[7, 45, [0]], [8, 62, [0]]]; l.absent = [[2, "16000", "Office Skills", 2, 20, 1]]; return l; };
const CREDS = { colleges: V.CREDENTIALS.colleges, sectors: V.CREDENTIALS.sectors, credentials: V.CREDENTIALS.credentials.concat(
  [["Trade Card A", "AUTO 1"], ["Trade Card B", "AUTO 2"], ["Trade Card C", "AUTO 3"]].map(([t, c], i) => ({ t, i: "State Board", s: "46", p: 2, ai: 1, a: (i ? [3] : [0, 1]).map((k) => [k, 2, ""]), c: [[2, c]] })),
  [{ t: "State Refrigerant License", i: "State Board", s: "46", p: 2, a: [[2, 2, "AUTO 9"]], c: [] }]) };

const open = async (college, more, side) => {
  const p = await V.open(Object.assign({ hash: at(college), list: listed, credentials: CREDS, staff: STAFF }, more));
  if (side !== "Student") await p.press(side || "College");
  await V.tick(10); await p.settle();
  p.panel = () => { const d = p.w.document.querySelector("#cplpw-panel"); return d && !d.hidden ? d : null; };
  p.shut = async () => { if (p.panel()) { [...p.panel().querySelectorAll("button")].find((b) => txt(b) === "Close").click(); await p.settle(); } };
  p.boxes = () => [...p.root.querySelectorAll(".cplpc .cplpf-box")].filter(p.shown).map((b) => txt(b.querySelector("h3, summary")));
  p.steps = () => (p.part("Next steps") ? [...p.part("Next steps").querySelectorAll(".cplps-t")].map(txt) : []);
  p.figs = () => [...p.root.querySelectorAll(".cplpm-fig")].filter(p.shown);
  p.says = (card) => txt(p.part(card) && p.part(card).querySelector(".cplpm-says:not([hidden])"));
  p.cards = () => ["Next steps", "Records to review", "Progress", "CPL funding", "MAP contacts"].map(p.part).filter(Boolean);
  return p;
};
// A panel's list of what is counted, each in its own words.
const counts = (d) => Object.fromEntries([...d.querySelectorAll("dl > div")].map((r) => [txt(r.querySelector("dt")), txt(r.querySelector("dd"))]));
const number = (s) => Number(String(s).replace(/[^\d.]/g, ""));

(async () => {
  let p = await open(SANTA);

  // ── (a) the next steps ──
  const M = p.w.CPL_PATHWAYS_MINE, role = (label) => ({ label, lead: false }), cred = p.w.CPL_PATHWAYS_SEARCH && { t: "OSHA 30", i: "OSHA", course: "CNST 1", n: 2 };
  const NONE = { signedIn: true, credit: { none: true }, military: { vets: 0, jst: 0, basic: "set" }, drafts: [], contacts: { filled: [], blank: [], heldBack: [] } };
  const titles = (o, facts) => M._steps(Object.assign({ college: SANTA, rows: [], absent: [], recs: [], low: 0 }, o, { facts: facts === null ? null : Object.assign({}, NONE, facts) })).map((s) => s.t).join("|");
  const draft = [{ program: "Welding", items: [{ text: "x" }] }];
  const RULES = [
    ["Adopt OSHA 30", [[{ recs: [cred] }, {}]], [[{ recs: [] }, {}]]],
    ["Review waiting credit", [[{}, { credit: { waiting: 126 } }]], [[{}, { credit: { waiting: 0 } }], [{}, { credit: { waiting: null } }], [{}, { credit: null }], [{}, { credit: { none: true } }]]],
    ["Upload Joint Services Transcripts", [[{}, { military: { vets: 315, jst: 179, basic: "set" } }], [{}, { military: { vets: 12, jst: 0, basic: "set" } }]],
      [[{}, { military: { vets: 179, jst: 179, basic: "set" } }], [{}, { military: { vets: 207, jst: 443, basic: "set" } }], [{}, { military: { vets: null, jst: 20, basic: "set" } }], [{}, { military: { vets: 20, jst: null, basic: "set" } }], [{}, { military: null }]]],
    ["Set the basic training default", [[{}, { military: { vets: 0, jst: 0, basic: "not" } }]], [[{}, { military: { vets: 0, jst: 0, basic: "unknown" } }], [{}, { military: null }]]],
    ["Review program records", [[{ low: 1 }, {}], [{ absent: [{}] }, {}], [{}, { drafts: draft }]], [[{}, { drafts: null }]]],
    ["Fill open MAP roles", [[{}, { contacts: { blank: [role("CPL counselor")] } }]], [[{}, { signedIn: false, contacts: { blank: [role("CPL counselor")] } }], [{}, { contacts: null }], [{}, { contacts: { none: true } }]]]
  ], astray = [];
  RULES.forEach(([t, fits, not]) => { fits.forEach(([o, f]) => { if (titles(o, f) !== t) astray.push(["fits", t, titles(o, f)]); }); not.forEach(([o, f]) => { if (titles(o, f) !== "") astray.push(["does not fit", t, titles(o, f)]); }); });
  check("⭐ (a) each of the six steps shows where it fits the college, and nowhere else", RULES.length === 6 && !astray.length, astray);
  const every = { recs: [cred], low: 17, absent: [{}] }, all = { credit: { waiting: 126 }, military: { vets: 315, jst: 179, basic: "not" }, contacts: { blank: [role("CPL counselor")] }, drafts: draft };
  check("⭐ (a) five at most, in the order ruled, the credential to adopt first", titles(every, all) === RULES.slice(0, 5).map((r) => r[0]).join("|"), titles(every, all));
  check("(a) a college with no program of low confidence is asked about the next kind of record, never twice", M._steps({ college: SANTA, rows: [], recs: [], low: 0, absent: [{}, {}], facts: Object.assign({}, NONE, { drafts: draft }) }).map((s) => s.says.flat().join("")).join("|") === "2 programs are not in the current catalog.");
  check("⭐ (a) on the page, a college with work of every kind reads its own, and the credential to adopt leaves the list below", p.steps().join("|") === "Adopt OSHA 30|Review waiting credit|Upload Joint Services Transcripts|Set the basic training default|Review program records" && p.ways(p.part("Credentials to adopt first")).join("|") === "Trade Card A|Trade Card B", [p.steps(), p.ways(p.part("Credentials to adopt first"))]);
  const rows = [...p.part("Next steps").querySelectorAll(".cplps-rows > li")].map((li) => txt(li.children[1]));
  check("⭐ (a) each step says the college's own figures", rows.join("|") === "Santa Ana teaches CNST 1. 2 colleges give CPL.|126 units for at least 28 students need a decision.|179 of 315 veterans have one in MAP.|Not set up yet.|2 programs have low confidence.", rows);
  check("(a) the first carries the page's one filled button", [...p.root.querySelectorAll(".cplpc .cplpf-go:not(.second)")].filter(p.shown).map(txt).join() === "Request Adopt" && p.part("Next steps").querySelector(".cplpf-go") !== null);

  // ── (b) the figures ──
  async function press(p, fig) {
    const t = txt(fig), n = txt(fig.querySelector("b")), label = txt(fig.querySelector("span"));
    fig.click(); await p.settle();
    const d = p.panel();
    if (!d) return [t, "no panel"];
    for (let b; (b = [...d.querySelectorAll("button")].find((x) => !x.hidden && /^Show /.test(txt(x)))); ) { b.click(); await p.settle(); }
    const list = d.querySelectorAll(".cplps-rows > li").length, c = counts(d), held = (k) => c[k] === n;
    const ok = /^items? in/.test(label) ? d.querySelectorAll(".cplps-rows li li").length === number(n) && list === number(label)
      : /^(programs?|credentials?) /.test(label) || label === "not in the current catalog" ? list === number(n)
      : /^CPL students?$/.test(label) ? held("CPL students")
      : /waiting$/.test(label) ? held("Units waiting for a decision") : /given$/.test(label) ? held("Units given") || held("Units given or in process")
      : label === "veterans with a transcript" ? n === "<10" && c["Joint Services Transcripts in MAP"] === "<10" || n === Math.round(100 * number(c["Joint Services Transcripts in MAP"]) / number(c.Veterans)) + "%"
      : label === "Joint Services Transcripts" ? held("Joint Services Transcripts in MAP") : label === "statewide benchmarks" ? txt(d.querySelector("b")) === n : false;
    const expanded = fig.getAttribute("aria-expanded") === "true";
    await p.shut();
    return ok && expanded && fig.getAttribute("aria-expanded") === "false" ? null : [t, list, c, expanded];
  }
  const printed = {}, off = [];
  let tried = 0, none = "";
  for (const [college, more] of [[SANTA, {}], [NORCO, {}], [ELCO, {}], [CERR, {}], [FOOT, {}], [SANTA, { staff: SIGNED, reviewer: true }], [NORCO, { staff: SIGNED, reviewer: true }]]) {
    const q = await open(college, more), who = college + (more.reviewer ? ", signed in" : "");
    printed[who] = q.figs().map(txt);
    for (const t of printed[who]) { const wrong = await press(q, q.figs().find((f) => txt(f) === t)); tried++; if (wrong) off.push([who, wrong]); }
    if (college === FOOT) { q.fig("credentials with CPL").click(); await q.settle(); none = txt(q.panel().querySelector(".cplpm p")); }
    if (q.errors.length) off.push([who, q.errors]);
    q.w.close();
  }
  check("⭐ (b) every figure opens, in the side panel, what it counts, on five colleges' pages and signed in", tried >= 30 && !off.length, [tried, off]);
  check("⭐ (b) Records to review and Progress, as Santa Ana's own data gives them", printed[SANTA].join("|") === "2 programs with low confidence|1 not in the current catalog|5 items in 2 programs|412 CPL students|1 credential with CPL|126 units waiting|192 units given|57% veterans with a transcript|Advancing statewide benchmarks", printed[SANTA]);
  check("⭐ (b) another college's figures are its own", printed[NORCO].join("|") === "57 CPL students|3 credentials with CPL|0 units waiting|40 units given|40 Joint Services Transcripts|Advancing statewide benchmarks", printed[NORCO]);
  check("(b) a college with no credential yet reads 0, and its panel says so", printed[FOOT].includes("0 credentials with CPL") && none === "No credentials with CPL yet.", [printed[FOOT], none]);
  const credit = {};
  for (const college of [SANTA, NORCO, FOOT]) {
    const q = await open(college), fig = q.fig("CPL students");
    if (fig) { fig.click(); await q.settle(); credit[college] = [...q.panel().querySelectorAll("dl > div")].map((d) => txt(d)).filter((t) => /named course|Counts toward/.test(t)); }
    q.w.close();
  }
  check("⭐ (b) the credit panel gives the share that went to a named course, withheld where a part of it is, and what the waiting credit counts toward",
    (credit[SANTA] || [])[0] === "Share of credit given for a named course28%" && /^Area Credit\s?Counts toward Physical education \(84\)84 units$/.test((credit[SANTA] || [])[1]) && credit[SANTA].length === 3 && (credit[NORCO] || []).join() === "Share of credit given for a named courseWithheld", credit);
  check("(b) signed in, units given are the ones on students' plans", printed[SANTA + ", signed in"].includes("159 units given") && !printed[SANTA].includes("159 units given"), printed[SANTA + ", signed in"]);
  const file = fs.readFileSync("cpl_pathways_mine.js", "utf8"), code = file.replace(/^\s*\/\/.*$|\/\*[^]*?\*\//gm, "").replace(/var CSS = \[[^]*?\]\.join\("\\n"\);/, ""), typed = (code.match(/"(?:[^"\\\n]|\\.)*"/g) || []).filter((s) => /\d/.test(s) && !/^"(<10|h3|Withheld, fewer than 10 students each|https:[^"]*)"$/.test(s));
  check("⭐ (b) no figure is typed in the file: no line of its words holds a digit but the privacy floor", code.length < file.length && !typed.length, typed);
  p.w.close();

  // ── (c) late, failed, none ──
  p = await open(SANTA, { staff: Object.assign({}, STAFF, { slow: true }) });
  check("⭐ (c) while the facts are read no step stands, no figure of theirs, and no zero", p.says("Next steps") === "Reading…" && !p.steps().length && p.says("Progress") === "Reading…" && !/No open steps|\b0\b/.test(p.cards().map(txt).join(" ")) && !p.fig("CPL students"), p.cards().map(txt));
  const kept = p.fig("credential with CPL"); kept.focus();
  await p.landFacts();
  check("⭐ (c) then they stand, the keyboard where it was", p.steps().length === 5 && !p.says("Next steps") && !p.says("Progress") && !!p.fig("CPL students") && p.w.document.activeElement === kept && p.fig("credential with CPL") === kept, [p.steps(), p.says("Progress"), txt(p.w.document.activeElement)]);
  p.w.close();
  const FAILED = "Part of this did not load. Reload to try again.", quiet = [];
  for (const [down, cards] of [["summary", ["Next steps", "Progress"]], ["items", ["Next steps", "Records to review"]], ["live", ["Progress"]], ["contacts", ["MAP contacts"]], ["colleges", ["Next steps", "Records to review", "Progress", "MAP contacts"]]]) {
    p = await open(NORCO, { staff: Object.assign({}, STAFF, { [down]: "down" }) });
    const said = ["Next steps", "Records to review", "Progress", "MAP contacts"].filter((c) => p.says(c) === FAILED);
    if (said.join() !== cards.join() || cards.includes("Next steps") && /No open steps/.test(txt(p.root)) || cards.includes("Records to review") && /No records to review/.test(txt(p.root)) || p.errors.length) quiet.push([down, said, p.errors]);
    p.w.close();
  }
  check("⭐ (c) a source that did not load is said in the cards it feeds, and never reads as nothing left", !quiet.length, quiet);
  p = await open(NORCO);
  check("⭐ (c) a college with nothing left says so in one plain line, in its steps and in its records", txt(p.part("Next steps")) === "Next stepsNo open steps." && p.says("Records to review") === "No records to review.", [txt(p.part("Next steps")), txt(p.part("Records to review"))]);
  p.w.close();
  p = await open(CERR, { list: undefined });
  check("(c) a college MAP holds no row of says what is missing, never a zero", txt(p.part("MAP contacts")) === "MAP contactsNo contacts in MAP yet." && !p.fig(/^CPL student/) && !p.fig(/units/), p.cards().map(txt));
  p.w.close();
  p = await open("Taft College");
  check("(c) a college whose catalog is not read yet has no records, which is not the same as none to review", p.says("Records to review") === "No program records yet." && /The catalog at Taft College is not read yet\./.test(txt(p.root)) && !p.errors.length, [p.says("Records to review"), p.errors]);
  p.w.close();
  p = await open(SANTA, { down: true, list: undefined });
  check("(c) with the programs out of reach, neither card of theirs says that none is left", !/No open steps|No records to review/.test(txt(p.root)) && p.says("Next steps") === FAILED && p.says("Records to review") === FAILED, p.cards().map(txt));
  p.w.close();

  // ── (d) fewer than 10 students ──
  p = await open(ELCO);
  const few = p.fig("CPL students");
  check("⭐ (d) a withheld figure reads <10 and says why, never 0", txt(few.querySelector("b")) === "<10" && /fewer than 10 students/i.test(few.title) && p.fig("students with units waiting") && p.fig("students with units given") && !p.figs().some((f) => txt(f.querySelector("b")) === "0"), p.figs().map(txt));
  few.click(); await p.settle();
  check("⭐ (d) so does its panel, with the reason in sight", Object.values(counts(p.panel())).every((v) => v === "<10") && /fewer than 10 students/i.test(txt(p.panel())), txt(p.panel()));
  await p.shut();
  check("⭐ (d) no small count of people is printed anywhere on the page: veterans, transcripts, students", !/\b(6|2|4)( of \d+)? (veterans|students|CPL students|Joint)/.test(txt(p.root)), txt(p.root).slice(0, 900));
  p.fig("statewide benchmarks").click(); await p.settle();
  check("⭐ (d) nor in the benchmarks, which a public file carries", counts(p.panel())["CPL students"] === "<10 of 500", counts(p.panel()));
  check("⭐ (b) the benchmarks' units are the applied ones, and say so", counts(p.panel())["Applied units"] === "30 of 3,000" && !/eligible/i.test(txt(p.panel())), counts(p.panel()));
  p.w.close();

  // ── (e) every link and every control leads somewhere ──
  const SIGN_IN = (/https:\/\/[^"']*Login\.aspx/.exec(fs.readFileSync("funding-model/college_bar.js", "utf8")) || [])[0], dead = [];
  let followed = 0;
  for (const more of [{ adopt: true }, { adopt: true, staff: SIGNED, reviewer: true }]) {
    p = await open(SANTA, more);
    const home = p.at();   // the staff's own address: a control that leads nowhere leaves the reader on it
    const links = (box) => [...box.querySelectorAll("a")].forEach((a) => {
      const to = a.getAttribute("href") || ""; followed++;
      const ok = to === SIGN_IN || to === "mailto:name@example.org" || /^funding-model\/\?college=[^&]+/.test(to) && fs.existsSync("funding-model/index.html") && decodeURIComponent(to).includes("Santa Ana");
      if (!ok || a.target === "_blank" && (a.rel !== "noopener noreferrer" || !/opens in a new tab/.test(a.getAttribute("aria-label")))) dead.push([txt(a), to]);
    });
    p.cards().forEach(links);
    const names = p.cards().flatMap((c) => [...c.querySelectorAll("button")].filter(p.shown).map((b) => [txt(c.querySelector("h3")), [...c.querySelectorAll("button")].filter(p.shown).indexOf(b), txt(b)]));
    for (const [card, i, name] of names) {
      const b = [...p.part(card).querySelectorAll("button")].filter(p.shown)[i], from = p.at(); followed++;
      b.click(); await p.settle();
      const d = p.panel(), bar = p.root.querySelector(".cplpw-gbar");
      if (!d && p.at() === from && !(bar && /CPL page/.test(name))) { dead.push([card, name]); continue; }
      if (d) { links(d); if (!/Request Adopt/.test(txt(d)) && !d.querySelector(".cplpm").textContent.trim()) dead.push([card, name, "an empty panel"]); }
      await p.shut();
      if (p.at() !== from) await p.back();
    }
    // Each control of a panel: a program, a credential or the list it heads.
    for (const fig of p.figs().map(txt)) {
      const again = async () => { await p.shut(); if (p.at() !== home) { p.w.location.hash = home; await V.tick(20); await p.settle(); } p.figs().find((f) => txt(f) === fig).click(); await p.settle(); return [...p.panel().querySelectorAll(".cplpm button")].filter((x) => !x.hidden); };
      const n = (await again()).length;
      for (let i = 0; i < n; i++) {
        const b = (await again())[i], name = txt(b); followed++;
        b.click(); await V.tick(10); await p.settle();
        if (p.at() === home || !p.title() || /did not load/.test(p.title())) dead.push([fig, name, p.at()]);
      }
    }
    if (p.errors.length) dead.push(p.errors);
    p.w.close();
  }
  check("⭐ (e) every link and every control of the cards and their panels leads somewhere", followed > 60 && !dead.length, [followed, dead]);
  p = await open(SANTA);
  p.fig("programs with low confidence").click(); await p.settle();
  [...p.panel().querySelectorAll("button")].find((b) => txt(b) === "See as a list").click(); await p.settle();
  check("(e) See as a list opens the rows the figure counts, as the page's list", p.at() === at(SANTA, "/programs/low") && p.rows().length === 2 && !p.panel(), [p.at(), p.rows()]);
  await p.back();
  await p.press("Santa Ana’s CPL page");
  const bar = p.root.querySelector(".cplpw-gbar"), host = bar && bar.closest(".cplpw-gbar-host");
  check("⭐ (e) the college's own CPL page opens in the bottom bar, last on the page", bar && bar.querySelector("iframe") && bar.querySelector("iframe").src === "https://example.org/santa-ana" && host === p.root.querySelector(".cplpc").lastElementChild && /^Santa Ana’s CPL page/.test(txt(bar)), bar && txt(bar));
  p.w.close();

  // ── (f) one ask box, and nothing of the draft star system ──
  p = await open(SANTA, { staff: SIGNED, reviewer: true });
  let words = p.cards().map(txt).join(" ");
  for (const f of p.figs()) { f.click(); await p.settle(); words += " " + txt(p.panel()); }
  check("⭐ (f) the header's bar is the one place to ask: no card and no panel has a box of its own", p.barAlone() && p.cards().concat(p.panel()).every((c) => !c.querySelector("input, textarea, iframe")) && !/Sierra/.test(words), words.slice(0, 200));
  check("⭐ (f) no star, no target, no bar of the draft's, and no rank among the colleges", words.length > 900 && !/\bstars?\b|★|\btarget|one of \d+ colleges|\b(75|25)%|\brank/i.test(words) && !/\bstar\b|vstar/i.test(code), words.match(/.{30}(\bstars?\b|★|\btarget|one of \d+ colleges|\b(75|25)%|\brank).{30}/i));
  check("(f) nor the words our own team uses", !/\bSky\b|COBIx|\bSam\b/.test(words + code));
  p.w.close();
  /* The bar hands her the question and a few words on what is open. The staff's page names its college to her nowhere else,
     so without it "Who checks our transcripts?" is a question about no college. And she answers as the public page does:
     the page claims no surface of its own. */
  p = await open(SANTA, { jobs: { at: { [SANTA]: ["oc", 2], [NORCO]: ["ied", 1] }, files: {} } });
  const sent = [], send = async (more) => {
    if (more !== undefined) { p.w.location.hash = at(more[0], more[1]); await V.tick(20); await p.settle(); }
    p.bar().querySelector("input").value = "Who checks our transcripts for credit?";
    p.bar().dispatchEvent(new p.w.Event("submit", { bubbles: true, cancelable: true }));
    for (let i = 0; i < 4; i++) await p.settle();
  };
  p.w.CPL_SIERRA_BAR = { setChip() {}, ask() { sent.push([].slice.call(arguments)); }, isOpen: () => false, close() {} };
  await send(); await send([SANTA, "/occupations"]); await send([SANTA, "/credentials"]);
  await p.choose(p.root.querySelector("#cplpw-college-select"), NORCO); await send(); await send([NORCO, "/occupations"]);
  check("⭐ (f) what is on the page goes to her with the question, its college named every time", JSON.stringify(sent.map((a) => a[2])) === JSON.stringify(["the CPL work of the college staff at " + SANTA,
    "the occupations at " + SANTA, "the pathways at " + SANTA, "the CPL work of the college staff at " + NORCO, "the occupations at " + NORCO]) && sent.every((a) => a[0] === "Who checks our transcripts for credit?"), sent.map((a) => [a[0], a[2]]));
  check("⭐ (f) and nothing more: she takes it as the public page does", sent.length === 5 && sent.every((a) => a.length === 3 && !(a[1] && a[1].surface)) && !("CPL_SIERRA_SURFACE" in p.w) && !/CPL_SIERRA_SURFACE/.test(code + fs.readFileSync("cpl_pathways.js", "utf8")), sent.map((a) => a.length));
  p.w.close();

  // ── (g) a student and a partner ──
  p = await open(SANTA, {}, "Student");
  const mine = (q) => q.asked.filter((a) => /credit_summary|map_college_cr_|program_record_college_items|live_metrics/.test(a.url)).length;
  check("⭐ (g) a student's page draws none of the cards, and no table of them is read for it", p.boxes().join("|") === "Programs where CPL counts" && !p.figs().length && !p.cards().length && !mine(p) && !!p.root.querySelector("details.cplps-gone"), [p.boxes(), mine(p)]);
  await p.press("Partner");
  check("⭐ (g) nor does a partner's, which keeps its three credentials and its programs", p.boxes().join("|") === "Credentials to adopt first|Programs with CPL to adopt" && p.ways(p.part("Credentials to adopt first")).join("|") === "OSHA 30|Trade Card A|Trade Card B" && !p.cards().length && !mine(p), [p.boxes(), p.ways(p.part("Credentials to adopt first")), mine(p)]);
  await p.press("College"); await V.tick(10); await p.settle();
  check("⭐ (g) the college's side draws them in the order ruled, and nothing after them", p.boxes().join("|") === "Next steps|Credentials to adopt first|Programs with CPL to adopt|Records to review|Progress|CPL funding|MAP contacts" && !p.root.querySelector(".cplpc > details, #college-briefing-root, .cb-sec"), p.boxes());
  await p.press("Student");
  check("(g) and the student's side is as it was", p.boxes().join("|") === "Programs where CPL counts" && !p.cards().length, p.boxes());
  p.w.close();

  // ── (h) who reads what ──
  p = await open(SANTA);
  const gated = p.asked.map((a) => a.url).filter((u) => /map_college_(credit_summary|contacts|cr_unit|goal2)\?/.test(u));
  check("⭐ (h) a public page reads the public tables alone", !gated.length && p.asked.some((a) => /map_college_credit_summary_pub/.test(a.url)), gated);
  check("⭐ (h) no name and no email stands on the page itself", !/Name on file|example\.org/.test(p.cards().map(txt).join(" ")) && /CPL coordinator and CPL counselor listed\./.test(txt(p.part("MAP contacts"))), txt(p.part("MAP contacts")));
  await p.press("See contacts");
  check("⭐ (h) the roles the public page leaves out are never called open", /For signed-in MAP staff/.test(txt(p.panel())) && !/Open role/.test(txt(p.panel())) && !p.steps().includes("Fill open MAP roles"), txt(p.panel()));
  p.w.close();
  p = await open(NORCO, { staff: SIGNED, reviewer: true });
  check("⭐ (h) signed in, an open role is a step, and the card counts them", p.steps().join("|") === "Fill open MAP roles" && /1 role is open: primary contact\./.test(txt(p.part("Next steps"))) && /^MAP contacts7 of 8 roles filled\. Students’ CPL requests go to the primary contact, and that role is open\./.test(txt(p.part("MAP contacts"))), [txt(p.part("Next steps")), txt(p.part("MAP contacts"))]);
  p.w.close();
  // A sign-in the gated tables do not open for: they answer with no row, and the public copies stand.
  p = await open(SANTA, { reviewer: true, staff: Object.assign({}, STAFF, { summary: [], contacts: [] }) });
  check("(h) a reader the gated tables do not know is given the public ones", p.asked.some((a) => /map_college_credit_summary\?/.test(a.url)) && p.asked.some((a) => /map_college_credit_summary_pub\?/.test(a.url)) && !p.errors.length, p.errors);
  p.w.close();
  const PASS = { coverage: true, invented: true, arithmetic: "equal" }, bad = (more) => Object.assign({}, PASS, more);
  const checks = { [SANTA]: [["04207", bad({ coverage: false })], ["04208", bad({ arithmetic: "unequal" })], ["04209", PASS]].map(([control_number, c]) => ({ control_number, checks: c, loaded_at: "2026-12-20T00:00:00Z" })) };
  p = await open(SANTA, { reviewer: true, staff: SIGNED, checks });
  const fails = p.fig("programs that fail a check");
  check("⭐ (h) the records that fail a check are a reviewer's figure", fails && txt(fails.querySelector("b")) === "2", p.figs().map(txt));
  fails.click(); await p.settle();
  check("⭐ (h) its panel names each, what it fails, and the college's program data", p.panel().querySelectorAll(".cplps-rows > li").length === 2 && /A course on the state’s list is missing\./.test(txt(p.panel())) && /The units differ from the printed total\./.test(txt(p.panel())) && /disagrees with the state's course list/.test(txt(p.panel().querySelector(".cplpw-colstat"))), txt(p.panel()));
  p.who.current = null; p.w.dispatchEvent(new p.w.CustomEvent("cpl-session-changed")); await V.tick(10); await p.settle();
  check("⭐ (h) signing out takes the figure and its panel away, and the public figures take their place", !p.fig("programs that fail a check") && !p.panel() && !!p.fig("units given"), p.figs().map(txt));
  p.w.close();
  // The team's phrase opens the same tables as a sign-in, and neither giving it nor locking again is a change of session.
  const both = clone(STAFF);
  p = await open(SANTA, { staff: both });
  p.w.eval(fs.readFileSync("team_phrase.js", "utf8"));
  const turn = async (rows, set, name) => {
    const from = p.asked.length;
    Object.assign(both, clone(rows)); set(); p.w.dispatchEvent(new p.w.CustomEvent(name, { detail: { tab: "cpl-pathways" } })); await V.tick(10); await p.settle();
    const read = p.asked.slice(from).map((a) => (/\/(map_college_(?:credit_summary|contacts)(?:_pub)?)\?/.exec(a.url) || [])[1]).filter(Boolean).sort().join();
    return [read, /\d of 8 roles filled|listed\./.exec(txt(p.part("MAP contacts")))[0], p.figs().map(txt).filter((t) => /units given/.test(t)).join()];
  };
  const unlocked = await turn(SIGNED, () => p.w.localStorage.setItem("cpl_team_pass", "phrase"), "cpl-team-pass-unlocked");
  const locked = await turn(STAFF, () => p.w.CPL_TEAM_PHRASE.clear(), "cpl-tab-activated");
  check("⭐ (h) the team's phrase, given while the page is up, reads the cards again from the tables it opens", unlocked.join("|") === "map_college_contacts,map_college_credit_summary|6 of 8 roles filled|159 units given", unlocked);
  check("⭐ (h) and locked again, the page goes back to the public figures and asks no gated table", locked[1] === "listed." && locked[2] === "192 units given" && !/map_college_(contacts|credit_summary)(,|$)/.test(locked[0]) && !p.errors.length, [locked, p.errors]);
  p.w.close();
  p = await open(SANTA, { reviewer: true, staff: SIGNED, checks: "down" });
  check("(h) checks that did not load say so, and count nothing", !p.fig(/fail a check/) && p.says("Records to review") === FAILED, [p.figs().map(txt), p.says("Records to review")]);
  p.w.close();

  // ── (i) the panel ──
  p = await open(SANTA);
  const title = () => p.panel() && txt(p.panel().querySelector("#cplpw-panel-h"));
  p.fig("programs with low confidence").click(); await p.settle();
  check("(i) the panel is named for its figure and its college, and takes the keyboard", title() === "Programs with low confidence" && txt(p.panel().querySelector(".cplpw-panel-sub")) === SANTA && p.w.document.activeElement === p.panel().querySelector("#cplpw-panel-h"), title());
  await p.shut();
  check("(i) Close gives the keyboard back to the figure", p.w.document.activeElement === p.fig("programs with low confidence"));
  p.fig("programs with low confidence").click(); await p.settle();
  await p.choose(p.root.querySelector(".cplpf-tools select"), NORCO);
  check("⭐ (i) another college does not stand beside the last one's panel", !p.panel() && p.title() === NORCO, title());
  await p.choose(p.root.querySelector(".cplpf-tools select"), SANTA); await V.tick(10); await p.settle();
  p.fig("programs with low confidence").click(); await p.settle();
  await p.press("Student");
  check("⭐ (i) nor does a student's page", !p.panel(), title());
  await p.press("College"); await V.tick(10); await p.settle();
  p.w.matchMedia = (q) => ({ matches: /min-width: 900px/.test(q), media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  p.fig("programs with low confidence").click(); await p.settle();
  const go = () => [...p.panel().querySelectorAll(".cplps-rows button")][0];
  const first = txt(go()); go().click(); await p.settle();
  check("⭐ (i) a program of the panel opens beside it, and the panel stays to go on", /\/record\//.test(p.at()) && title() === "Programs with low confidence", [first, p.at(), title()]);
  p.w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  go().click(); await p.settle();
  check("(i) where the panel covers the page, it gives way", !p.panel() && /\/record\//.test(p.at()), [p.at(), title()]);
  p.w.close();
  const WAIT = clone(CREDS);
  p = await open(SANTA, { slowCredentials: true, credentials: WAIT });
  check("⭐ (i) the steps wait for the credentials, so the first is never one and then another", p.says("Next steps") === "Reading…" && !p.steps().length && p.says("Progress") === "Reading…", [p.steps(), p.says("Next steps")]);
  const before = p.fig("CPL students"); before.focus();
  await p.landCredentials();
  check("⭐ (i) and as they land the figure under the keyboard stays", p.steps()[0] === "Adopt OSHA 30" && p.w.document.activeElement === before && p.figs().includes(before) && !!p.fig("credential with CPL"), [p.steps(), txt(p.w.document.activeElement)]);
  p.w.close();

  // ── (j) without a file ──
  const arrive = async (without) => { const q = await V.open({ hash: at(SANTA), list: listed, credentials: CREDS, loader: "late", without }); while (q.queue.length) await q.next(); q.w.CPL_PATHWAYS_FRAME.parts().college.click(); await q.settle(); while (q.queue.length) await q.next(); await q.settle(); return q; };
  p = await arrive("cpl_pathways_mine.js");
  check("⭐ (j) where this file never comes, the page is the two lists and the catalog check", !!p.part("Catalog check") && txt(p.figure("programs with low confidence")) === "2" && p.ways(p.part("Credentials to adopt first")).length === 3 && !!p.root.querySelector("details.cplps-gone") && !p.part("Next steps") && !p.errors.length, [txt(p.root).slice(0, 500), p.errors]);
  p.w.close();
  p = await arrive("college_briefing.js");
  check("⭐ (j) where the college's facts never come, the page's own steps and figures stand, and say that a part is missing", p.part("Next steps") && /^Next stepsAdopt OSHA 30/.test(txt(p.part("Next steps"))) && txt(p.part("Next steps")).includes(FAILED) && !!p.fig("programs with low confidence") && !p.part("CPL funding") && !p.errors.length, [txt(p.part("Next steps")), p.errors]);
  p.w.close();

  // ── (l) the ways into the college's credentials ──
  const TYPED = Object.assign(clone(CREDS), { types: ["Credit By Exam", "Industry Certification", "Military"] });
  TYPED.credentials.forEach((c) => { c.y = { "Trade Card A": [1], "Trade Card B": [1, 2], "Trade Card C": [2], "High School Welding": [0] }[c.t] || []; });   // none at Santa Ana is earned by exam
  const row = (q) => { const c = q.part("Credentials to adopt first"), t = c.querySelector(".cplps-top"); return { head: txt(t.firstElementChild), ways: [...t.querySelectorAll("button")].filter(q.shown), above: !!(t.compareDocumentPosition(c.querySelector(".cplps-rows")) & 4), below: c.querySelectorAll(":scope > .cplps-more").length }; };
  const outlined = (b) => b.matches(".cplpf-go.second");
  p = await open(SANTA, { credentials: TYPED });
  let R = row(p);
  check("⭐ (l) they stand in one row beside the card's heading, above its rows: two outlined buttons, then two words", R.head === "Credentials to adopt first" && R.above && !R.below && R.ways.map(txt).join("|") === "See all 3|See all credentials|By occupation|By CPL type" && R.ways.map(outlined).join() === "true,true,false,false" && R.ways[0].getAttribute("aria-label") === "See all 3 credentials to adopt", R.ways.map((b) => [txt(b), b.className]));
  check("⭐ (l) and the page's one filled button stays the first next step", p.root.querySelectorAll(".cplpc .cplpf-go:not(.second)").length === 1 && !!p.part("Next steps").querySelector(".cplpf-go:not(.second)"), [...p.root.querySelectorAll(".cplpc .cplpf-go")].map(txt));
  await p.press("By CPL type");
  const kinds = [...p.root.querySelectorAll('#cplpwc-filters [aria-label="CPL type"] > *')].slice(1), chosen = kinds.filter((b) => b.getAttribute("aria-current") === "true");
  check("⭐ (l) By CPL type opens the first type the college has, with the others beside it", p.at() === at(SANTA, "/credentials/industry-certification") && p.title() === "Industry certifications" && chosen.length === 1 && /^Industry certification/.test(txt(chosen[0])) && kinds.some((b) => b.tagName === "BUTTON" && /^Military/.test(txt(b))), [p.at(), p.title(), kinds.map(txt), chosen.map(txt)]);
  check("⭐ (l) whose figure is the rows under it", /\(2\)$/.test(txt(chosen[0])) && p.rows().length === 2, [kinds.map(txt), p.rows().length]);
  p.w.close();
  p = await open(NORCO, { credentials: Object.assign(clone(TYPED), { credentials: clone(TYPED.credentials).map((c) => Object.assign(c, { y: [] })) }) });
  check("⭐ (l) a college with no credential of a known type is not offered the types", !p.find("By CPL type") && !!p.find("See all credentials"), p.buttons().map(txt).filter((t) => /^(See|By)/.test(t)));
  p.w.close();
  p = await open(SANTA, { credentials: TYPED }, "Partner");
  R = row(p);
  check("⭐ (l) a partner's page has the two buttons, and neither of the staff's words", R.ways.map(txt).join("|") === "See all 4|See all credentials" && R.ways.every(outlined), R.ways.map(txt));
  p.w.close();

  // ── (k) the look ──
  p = await open(SANTA, { staff: SIGNED, reviewer: true });
  const shown = [txt(p.root)], heads = [...p.root.querySelectorAll(".cplpc h3")].filter(p.shown).map(txt), loud = [];
  for (const f of p.figs()) { f.click(); await p.settle(); shown.push(txt(p.panel())); heads.push(...[...p.panel().querySelectorAll("h2, h3")].map(txt)); loud.push(...[...p.panel().querySelectorAll("button, a")].filter((b) => b.getAttribute("aria-label") && !b.getAttribute("aria-label").startsWith(txt(b))).map(txt)); }
  loud.push(...p.cards().flatMap((c) => [...c.querySelectorAll("button, a")]).filter((b) => b.getAttribute("aria-label") && !b.getAttribute("aria-label").startsWith(txt(b))).map(txt));
  check("⭐ (k) a control's spoken name starts with the words on it", !loud.length, loud);
  const long = p.figs().map((f) => txt(f.querySelector("span"))).concat(p.steps().filter((t) => !/^Adopt /.test(t)), p.cards().flatMap((c) => [...c.querySelectorAll("button, a")]).filter((b) => !b.querySelector("b")).map(txt).filter((t) => !p.steps().includes(t)).map((t) => t.replace("Santa Ana’s ", ""))).filter((t) => t.split(" ").length > 5);
  check("(k) a label is short: five words at most, beside a name from the data", !long.length, long);
  check("(k) no title opens on How, What, Where, When, Why, Who or Which", heads.length > 12 && heads.every((h) => h && !/^(How|What|Where|When|Why|Who|Which)\b/.test(h)), heads);
  check("(k) tokens, never a raw hex; plain words, never an emoji; no college typed in", !/#[0-9a-fA-F]{3,8}\b/.test(file.replace(/#[a-z-]+/g, "")) && !/\p{Extended_Pictographic}/u.test(shown.join(" ")) && !p.w.CPL_COLLEGE_SHORT.some((r) => code.includes(r.canonical)));
  check("(k) CPL is given, never awarded, and no word is British", !/\baward(s|ed|ing)? (CPL|credit)/i.test(shown.join(" ")) && !/programme|catalogue|\bcentre\b/i.test(shown.join(" ")));
  check("(k) the site's file list serves it", fs.readFileSync(".github/pages_allowlist.txt", "utf8").includes("publish cpl_pathways_mine.js"));
  p.w.close();

  let wrong = 0;
  for (const [n, ok, why] of results) { if (!ok) wrong++; console.log((ok ? "PASS  " : "FAIL  ") + n + (!ok && why !== undefined ? "  — " + JSON.stringify(why).slice(0, 1100) : "")); }
  console.log("\n" + (results.length - wrong) + "/" + results.length + " checks passed: the cards of a college's staff");
  process.exit(wrong ? 1 : 0);
})().catch((e) => { results.filter((r) => !r[1]).forEach((r) => console.log("FAIL  " + r[0], JSON.stringify(r[1] === undefined ? "" : r[2] || "").slice(0, 900))); console.error(e); process.exit(1); });
