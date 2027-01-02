// A college's page as a Word file (cpl_pathways_briefing.js): the header's Briefing, for the college's own staff. My College
// built one of its own ("Create a briefing") until January 1, 2027; this one is the page itself, card by card.
//
// WHAT THIS GUARDS, each a way the file could mislead whoever it is handed to:
//   (a) the file saying another thing than the page: a card missing or out of order, a figure that differs, a list's row left out;
//   (b) what the page withholds printed in the file: a figure of fewer than 10 students, a role the public page leaves out;
//   (c) a long list cut short in silence;
//   (d) a file made while the page still reads, or for a college the reader has left, and a failure that says nothing;
//   (e) the word on a student's or a partner's page;
//   (f) what a control says printed as if it could be pressed;
//   (g) the file's name: the day first, so the files sort where they land;
//   (h) an occupation the match missed handed round as a gap of the college's: the file keeps the page's word, its caution
//       and the day of the match.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_briefing.test.js`).
const V = require("./cpl_pathways_views_page.js");
const DOCX = require("../docx.min.js"), JSZip = require("../jszip.min.js");
const { txt } = V;
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const SANTA = "Santa Ana College", NORCO = "Norco College", FOOT = "Foothill College";
const at = (college, more) => "#cpl-pathways/college/" + encodeURIComponent(college) + (more || "");

/* Santa Ana: fourteen credentials to adopt, a program of low confidence with twelve drafts, units waiting, and a veterans'
   count too small to print. */
const person = (k) => ({ [k]: "Name on file", [k + "_email"]: "name@example.org" });
const STAFF = {
  summary: [{ college_id: 903, suppressed: false, students: 412, dormant_credits: 5161, articulated_waiting: 126, applied_credits: 318, transcribed_credits: null }],
  contacts: [Object.assign({ college: SANTA, landing_page_url: "https://example.org/santa-ana" }, person("cpl_coordinator"))],
  waiting: [{ college_id: 903, course_type: "Area Credit", credit_rec: "Physical education", sum_articulated_credits: 114, distinct_students: 28 }, { college_id: 903, sum_articulated_credits: 12, withheld_recommendations: 3 }],
  items: Array.from({ length: 12 }, (_, i) => ({ college: SANTA, program_title: i ? "Automotive Technology " + (i + 1) : "Tools <b>& Dies</b>", control_number: "9" + i, award: "A.S. Degree", catalog_year: "2026-2027", n: 1, kind: "Catalog and state file differ", text: "Check " + (i + 1) + "." })),
  live: { scraped_at: "2026-12-31T17:07:50Z", tiers: { leading: { colleges: [] }, advancing: { colleges: [{ college: SANTA, students: 412, units: 5600, avgUnits: 13.6, transcribedUnits: 84, transcriptionRate: 1.5, avgTranscribed: 0.2, criteriaMetCount: 2 }] }, inactive: { colleges: [] } } },
  activity: [{ college: SANTA, vets: 6, jst: 4, default_credit_units: 0, no_default_credit: true, default_credit_status: "none" }]
};
const CREDS = { colleges: V.CREDENTIALS.colleges, sectors: V.CREDENTIALS.sectors, credentials: V.CREDENTIALS.credentials.concat(Array.from({ length: 13 }, (_, i) => ({ t: "Trade Card " + "ABCDEFGHIJKLM"[i], i: "State Board", s: "46", p: 2, ai: 1, a: [[0, 2, ""]], c: [[2, "AUTO " + (i + 1)]] }))) };
const list = (l) => { l.low_under = 70; l.flags = ["The page prints only some of the courses the state lists for this program."]; l.low = [[7, 45, [0]]]; l.absent = [[2, "16000", "Office Skills", 2, 20, 0]]; return l; };
const row = (occupation, priority, programs) => ({ occupation, priority, programs, courses: [], exhibits: [], program_evidence: "x" });
const JOBS = { at: { [SANTA]: ["oc", 2] }, files: { oc: { meta: { region: "the Orange County Region", region_code: "OC", colleges: [SANTA], cip_sector_labels: {}, accuracy: { recall: "roughly half" }, source_generated_at: "2026-09-08T23:47:15", generated_at: "2026-10-02T02:09:37" },
  colleges: { [SANTA]: { rows: [row("Automotive Mechanics", "P1", ["Automotive Technology"]), row("Drone Operators", "P2", ["Environmental Science"])], unmatched: ["Actuaries"] } } } } };

const open = async (college, more, word) => {
  const p = await V.open(Object.assign({ hash: at(college, "/mine"), list, credentials: CREDS, staff: STAFF, jobs: JOBS }, more));
  p.saved = [];
  if (word !== false) p.w.docx = Object.assign({}, DOCX, { Packer: { toBlob: (d) => DOCX.Packer.toBuffer(d) } });
  p.w.URL.createObjectURL = (b) => { p.saved.push({ made: b }); return "blob:x"; }; p.w.URL.revokeObjectURL = () => {};
  p.w.HTMLAnchorElement.prototype.click = function () { if (p.saved.length) p.saved[p.saved.length - 1].name = this.download; };
  await V.tick(20); await p.settle();
  return p;
};
const until = async (p, done) => { for (let i = 0; i < 120 && !done(); i++) { await V.tick(25); await p.settle(); } };
/* The Word file as its reader has it: each paragraph's text in order, a heading marked by its size, each table's rows. */
async function pages(made) {
  const xml = await (await JSZip.loadAsync(made)).file("word/document.xml").async("string"), D = new (require("jsdom").JSDOM)("").window.DOMParser, doc = new D().parseFromString(xml, "text/xml"), out = [];
  const say = (n) => [...n.getElementsByTagName("w:t")].map((t) => t.textContent).join("");
  [...doc.getElementsByTagName("w:body")[0].childNodes].forEach((n) => {
    if (n.nodeName === "w:tbl") out.push({ table: [...n.getElementsByTagName("w:tr")].map((r) => [...r.getElementsByTagName("w:tc")].map(say)) });
    else if (n.nodeName === "w:p" && say(n)) out.push({ t: say(n), size: Number(((n.getElementsByTagName("w:sz")[0] || { getAttribute: () => 0 })).getAttribute("w:val")), li: !!n.getElementsByTagName("w:numPr").length });
  });
  return out;
}

// The file's paragraphs in one line of text, and its headings of the first and the second level.
const all = (f) => f.map((x) => (x.table ? x.table.map((r) => r.join(" | ")).join("\n") : x.t)).join("\n");
const heads = (f) => f.filter((x) => x.size === 26).map((x) => x.t);
const under = (f, h) => { const i = f.findIndex((x) => x.size === 26 && x.t === h), j = f.findIndex((x, k) => k > i && x.size === 26); return i < 0 ? [] : f.slice(i + 1, j < 0 ? f.length : j); };
const made = async (p) => { await p.press("Briefing"); await until(p, () => p.saved.length && p.saved[0].name); return p.saved.length ? pages(p.saved[0].made) : []; };
const word = (p) => txt([...p.root.querySelectorAll("button")].find((b) => /^(Briefing|Building|Downloaded|Did not)/.test(txt(b))));

(async () => {
  // ── (a) the file is the page ──
  let p = await open(SANTA);
  const f = await made(p), t = all(f), boxes = [...p.root.querySelectorAll(".cplpc .cplpf-box")].filter(p.shown).map((b) => txt(b.querySelector("h3")));
  check("⭐ (a) every card of the page, in its order, under its own title, and the occupations after the programs", boxes.length === 7 && JSON.stringify(heads(f).filter((h) => h !== "Occupations")) === JSON.stringify(boxes) && heads(f)[3] === "Occupations", [heads(f), boxes]);
  const figs = [...p.root.querySelectorAll(".cplpm-fig")].filter(p.shown).map((b) => txt(b.querySelector("b")) + " " + txt(b.querySelector("span"))), lis = f.filter((x) => x.li).map((x) => x.t);
  check("⭐ (a) every figure, as the page prints it", figs.length >= 7 && figs.every((x) => lis.includes(x)), [figs, lis.filter((x) => /^[\d<]/.test(x))]);
  const steps = [...p.part("Next steps").querySelectorAll(".cplps-t")].map(txt), rows = (card) => [...p.part(card).querySelectorAll(".cplps-t")].map(txt);
  check("⭐ (a) every step, and every row its two lists show", steps.length === 5 && under(f, "Next steps").filter((x) => x.li).every((x, i) => x.t.startsWith(steps[i] + ". ")) &&
    ["Credentials to adopt first", "Programs with CPL to adopt"].every((c) => rows(c).length && rows(c).every((r) => under(f, c).some((x) => x.li && x.t.startsWith(r + ". ")))), [steps, under(f, "Next steps")]);
  const panelOf = async (label) => { p.fig(label).click(); await p.settle(); const d = p.w.document.querySelector("#cplpw-panel"), r = [...d.querySelectorAll("dl > div")].map((x) => [...x.children].map(txt)); [...d.querySelectorAll("button")].find((b) => txt(b) === "Close").click(); await p.settle(); return r; };
  const credit = await panelOf("CPL students"), marks = await panelOf(/benchmarks/), tables = f.filter((x) => x.table).map((x) => JSON.stringify(x.table));
  check("⭐ (a) behind Progress, the figures of its side panels, each once", tables.includes(JSON.stringify(credit.slice(0, 5))) && tables.includes(JSON.stringify(marks)) && f.filter((x) => x.t === "Students and credit").length === 1, [credit, marks, tables]);
  check("(a) a kind of credit and what it counts toward are two sentences", /Area Credit\. Counts toward Physical education \(114\) \| 114 units/.test(t) && /Withheld, fewer than 10 students each \| 12 units/.test(t), t.slice(t.indexOf("Waiting for a decision"), t.indexOf("Credentials with CPL")));
  check("(a) the occupations by next step, and by name what to adopt now", /\n2 occupations line up with programs or courses at Santa Ana College as of September 8, 2026\. 1 has CPL to adopt now\. Faculty confirm each match\. /.test(t) && tables.includes(JSON.stringify([["Next step", "Occupations"], ["Adopt now", "1"], ["Build first-in-state", "1"], ["Not matched", "1"]])) && /\nAdopt now\. Automotive Mechanics\.\n/.test(t) && !/Actuaries/.test(t), under(f, "Occupations"));
  check("⭐ (h) the file says what the match misses, and what Not matched means", / Faculty confirm each match\. The match finds roughly half of what a college teaches\. \u201cNot matched\u201d means no program was matched, and the college may still have one\.\n/.test(t) && !/not yours today|no program here|out of scope/i.test(t), under(f, "Occupations"));
  check("⭐ (h) and the day of the match once, by the region's own file", t.split("as of September 8, 2026").length === 2 && !/October/.test(t), t.match(/.*as of.*/g));
  check("(a) a confidence is its number, and a title people typed stays text", /Automotive Service\. A\.S\. degree, control number 04208\. Confidence 45 of 100\./.test(t) && /\nTools <b>& Dies<\/b>\. A\.S\. degree/.test(t), under(f, "Records to review").slice(0, 9));
  check("(a) no heading and no line stands empty or twice running", f.every((x, i) => x.table || x.t.trim() && (!i || x.t !== f[i - 1].t)));

  // ── (b) what the page withholds ──
  check("⭐ (b) a figure of fewer than 10 students is <10 in the file too, and the file says what that means", /Units marked transcribed in MAP \| <10/.test(t) && /^<10 is not zero: fewer than 10 students stand behind that figure/m.test(t), t.slice(0, 500));
  check("⭐ (b) no small count of veterans is in it", /Some veterans have none in MAP\./.test(t) && !/\b(6|4|2)( of \d+)? veterans|\b2 of 6\b/.test(t), t.match(/.*veterans.*/gi));
  check("⭐ (b) a role the public page leaves out is not called open", /Primary contact \| For signed-in MAP staff \| /.test(t) && /CPL counselor \| Open \| /.test(t) && /CPL coordinator \| Name on file \| name@example\.org/.test(t), under(f, "MAP contacts"));

  // ── (c) a long list, (f) a control ──
  check("⭐ (c) a list stops at ten rows and says how many the page holds more", under(f, "Credentials to adopt first").filter((x) => x.li).length === 10 && /3 more on the college\u2019s page\./.test(all(under(f, "Credentials to adopt first"))) && /\n2 more on the college\u2019s page\./.test(all(under(f, "Records to review"))), all(under(f, "Credentials to adopt first")));
  check("⭐ (f) nothing in it asks to be pressed", !/Request Adopt|See all|See as a list|By occupation|Mark reviewed|Close\b|\bRead (the|more)/.test(t), t.match(/.*(Request Adopt|See all|See as a list|By occupation|Mark reviewed).*/g));
  // ── (g) its name ──
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  check("⭐ (g) the day leads the file's name", p.saved.length === 1 && p.saved[0].name === day.replace(/-/g, "") + "_Santa_Ana_College_CPL_Briefing.docx", p.saved.map((x) => x.name));
  check("(g) its first lines name the college, the day and the page it came from", f[0].t === "Santa Ana College \u2014 CPL briefing" && f[1].t.includes("Generated: " + day) && f[1].t.endsWith("The college\u2019s page in CPL Pathways") && word(p) === "Downloaded", [f[0], f[1], word(p)]);
  check("(a) no error on the page", !p.errors.length, p.errors);

  // ── a college with less ──
  p = await open(FOOT, { staff: Object.assign({}, STAFF, { summary: [], contacts: [], items: [], activity: [] }) });
  const g = await made(p), s = all(g);
  check("⭐ a college in no region's list has no occupations in its file, and none is made up", g.length > 8 && !heads(g).includes("Occupations") && !/occupation/i.test(s), heads(g));
  check("⭐ and what MAP holds nothing of is said, never a zero", /No contacts in MAP yet\./.test(s) && !/\b0 (CPL students|units)/.test(s), s.slice(0, 1500));
  p = await open(SANTA, { jobs: { at: "down" } });
  check("⭐ occupations that did not load are said to be missing", /\nOccupations\nThe occupations did not load\.\n/.test(all(await made(p))));

  // ── (d) when it is made ──
  p = await open(SANTA, { staff: Object.assign({ slow: true }, STAFF) });
  await p.press("Briefing"); await V.tick(400); await p.settle();
  check("⭐ (d) while the page reads there is no file, and the word says it is being built", !p.saved.length && word(p) === "Building\u2026" && [...p.root.querySelectorAll("button")].find((b) => /^Building/.test(txt(b))).disabled, [p.saved.length, word(p)]);
  await p.landFacts(); await until(p, () => p.saved.length && p.saved[0].name);
  check("⭐ (d) once it has read, the file holds the figures", p.saved.length === 1 && /412 CPL students/.test(all(await pages(p.saved[0].made))), word(p));
  p = await open(SANTA, { staff: Object.assign({ slow: true }, STAFF) });
  await p.press("Briefing"); await p.choose(p.root.querySelector("#cplpw-college-select"), NORCO); await p.landFacts();
  await until(p, () => word(p) === "Briefing");
  check("⭐ (d) a reader who goes on to another college is given no file of the last one", !p.saved.length && word(p) === "Briefing", [p.saved, word(p)]);
  p = await open(SANTA, null, false);
  await p.press("Briefing"); await until(p, () => /^Did not/.test(word(p)));
  check("⭐ (d) without the Word library it says so, and can be pressed again", word(p) === "Did not build. Try again." && !p.saved.length && ![...p.root.querySelectorAll("button")].find((b) => /^Did not/.test(txt(b))).disabled, word(p));

  // ── (e) whose it is ──
  p = await V.open({ hash: at(SANTA), list, credentials: CREDS, staff: STAFF, jobs: JOBS });
  check("⭐ (e) a student's page has no such word", !p.find("Briefing") && !p.find(/^By occupation/), p.buttons().map(txt).slice(0, 12));
  await p.press("Partner");
  check("⭐ (e) nor does a partner's", !p.find("Briefing") && !p.find(/^By occupation/), p.buttons().map(txt).slice(0, 12));
  await p.press("College");
  check("(e) the college's side has it", !!p.find("Briefing"));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || r[2] === undefined ? "" : "\n       " + JSON.stringify(r[2]).slice(0, 1100))));
  console.log("\ncpl_pathways_briefing.test.js: " + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
