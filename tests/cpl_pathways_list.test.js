// CPL Pathways: the list to take along (Sam, 2026-12-27, on the mock of the nine views: "looks beautiful! yes, matching the
// mock is good"). cpl_pathways_list.js draws it at a program's own address, /list, from what a student ticked.
//
// Guards the ways it could mislead, or give a student away:
//   (a) a course that two trainings earn, counted twice, in the courses or in the units;
//   (b) anything a student ticks that is stored, put in the address, or sent;
//   (c) a list that survives a reload, though the page says it does not, or empties without having said so;
//   (d) a unit nobody printed, read as a zero; hours read as units;
//   (e) a count left that differs from the page's own;
//   (f) a page that keeps the courses under the list, or loses them on the way back;
//   (g) a table a screen reader cannot read once a phone lays its rows out as blocks, or paper that leaves out the courses;
//   (h) a page that asks a college to add training it does not have.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_list.test.js`).
const V = require("./cpl_pathways_views_page.js");
const DRIVE = require("./cpl_pathways_drive.js");
const { txt, course, all, earns, record } = V;
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const NORCO = "Norco College", CERR = "Cerritos College", DEGREE = "A.S. Degree";
const at = (college, control, more) => "#cpl-pathways/college/" + encodeURIComponent(college) + "/record/" + control + (more == null ? "/public" : more);
const both = (a, b) => ({ credentials: a.credentials.concat(b.credentials), exhibits: a.exhibits.concat(b.exhibits) });
const OSHA = earns("OSHA 30", "MAPX-OSHA-1-001"), AWS = earns("AWS Certified Welder", "MAPX-AWS-1-001"), CLEP = earns("CLEP College Mathematics", "MAPX-CLEP-1-001", "Standardized Assessment");
// OSHA 30 earns WEL 10 and WEL 20, the welder's card WEL 20 and WEL 30: three courses between them.
const WELD = record(NORCO, "50001", "Management for Welding Shops", DEGREE, [
  all("Required Courses: (15 units)", [course("WEL 10", 3), course("WEL 20", 3, { units_max: 4 }), course("WEL 30", 2), course("MAT 5", 4)]),
  { name: "Electives", rule: "choose_units", minimum: 3, option_group: null, stated: {}, courses: [course("ENG 1", 3), course("ENG 2", 3)] }
], { "WEL 10": { title: "Welding One", here: OSHA }, "WEL 20": { title: "Welding Two", here: both(OSHA, AWS) }, "WEL 30": { title: "Welding Three", here: AWS }, "MAT 5": { title: "Shop Math", here: CLEP }, "ENG 1": { title: "Writing" }, "ENG 2": { title: "Reports" } }, { total: 15, up: 12 });
// Hours, and a course whose catalog prints none.
const HOURS = record(CERR, "41001", "Pre-Apprenticeship", "Noncredit program", [all("Courses", [course("AED 1", 108), course("AED 2", 80), course("AED 3", null)])],
  { "AED 1": { title: "Intro to Construction", here: earns("Trades Card", "MAPX-T-1-001") }, "AED 2": { title: "Hands-on Construction", here: earns("Trades Card", "MAPX-T-1-001") }, "AED 3": { title: "Lab", here: earns("Lab Card", "MAPX-L-1-001") } }, { measure: "hours", total: 188, up: 188 });
const BARE = record(CERR, "41002", "Ironworker Safety", "Noncredit program", [all("Courses", [course("SAFE 1", 20)])], { "SAFE 1": { title: "Safety" } }, { measure: "hours", uncounted: true });
const RECORDS = { [NORCO + "|50001"]: WELD, [CERR + "|41001"]: HOURS, [CERR + "|41002"]: BARE };

const list = (p) => p.root.querySelector(".cplpyl"), side = (p) => p.root.querySelector(".cplpw-cside");
const rows = (p) => [...list(p).querySelectorAll("tbody tr")];
const word = (from, t) => [...from.querySelectorAll("button, a")].find((b) => (typeof t === "string" ? txt(b) === t : t.test(txt(b))));
const click = async (p, n) => { n.dispatchEvent(new p.w.Event("click", { bubbles: true })); await p.settle(); await V.tick(20); await p.settle(); };
const tick = async (p, name) => {
  const li = [...side(p).querySelectorAll(".cplpy-ticks li")].find((x) => txt(x.querySelector("b")) === name), box = li.querySelector("input");
  box.checked = !box.checked; box.dispatchEvent(new p.w.Event("change", { bubbles: true })); await p.settle();
};
const finished = async (p, code) => { const s = side(p).querySelector("select"); s.value = code; await click(p, word(side(p), "Add")); };
const sum = (p) => txt(list(p).querySelector(".sum"));
const cells = (p) => rows(p).map((r) => [...r.children].map((c) => txt(c)));
const open = (more, o) => V.open(Object.assign({ hash: at(NORCO, "50001", more), records: RECORDS }, o));

(async () => {
  // ── (b) what a student ticks stays in the page: every way out of it is watched from the start ──
  let p = await open("/public");
  const w = p.w, out = [], before = { local: JSON.stringify(p.local), per: JSON.stringify(p.per), cookie: w.document.cookie };
  for (const [name, o] of [["localStorage", w.localStorage], ["sessionStorage", w.sessionStorage]]) { const set = o.setItem; o.setItem = (k, v) => { out.push([name, k, String(v)]); return set(k, v); }; }
  w.navigator.sendBeacon = (...x) => { out.push(["beacon", ...x]); return true; };
  w.XMLHttpRequest = function () { out.push(["XMLHttpRequest"]); };
  let printed = 0; w.print = () => { printed++; };
  const asked = p.asked.length;
  await p.press("Add a course or training you have");
  await tick(p, "OSHA 30"); await tick(p, "AWS Certified Welder"); await finished(p, "WEL 20");
  const left = Number(txt(p.root.querySelector(".cplpy-have .left b")));
  await click(p, word(side(p), "Print or save this list"));

  // ── (a) once, however many trainings earn it ──
  check("⭐ (a) each training says what it can count for", cells(p)[0].join("|") === "OSHA 30Bring your certificate or card, and its date.|2 courses6 to 7 unitsShow the coursesWEL 10, Welding One; WEL 20, Welding Two.|Norco’s credit page" && /^AWS Certified Welder/.test(cells(p)[1][0]) && /^2 courses5 to 6 units/.test(cells(p)[1][1]), cells(p));
  check("⭐ (a) together, a course two of them earn counts once: 3 courses and their units, never 5", /^Together they can count for 3 courses, 8 to 9 units\. /.test(sum(p)), sum(p));
  check("(a) and the page says so", /When two match the same course, it counts once\./.test(txt(list(p))));
  check("(a) a course finished here is a row of its own, with nothing to ask for", cells(p)[2].join("|") === "Welding Two, WEL 20Finished at Norco College.|WEL 20, Welding Two3 to 4 units|Already on your record", cells(p)[2]);
  check("⭐ (e) the courses left are the page's own count", new RegExp("\\. " + left + " courses? left ").test(sum(p)), [left, sum(p)]);

  // ── (f) its place on the page ──
  const hidden = () => [".cplpy-have", ".cplpy-path", ".cplpy-main", ".cplpy-side"].map((s) => p.root.querySelector(s)).map((n) => !DRIVE.shown(w, n) || n.hidden);
  check("⭐ (f) the list stands in the place of the courses, at its own address", p.at() === at(NORCO, "50001", "/list/public") && hidden().every(Boolean) && p.title() === "Credit to ask for", [p.at(), hidden(), p.title()]);
  check("(f) under the program's name and its college", /Management for Welding Shops, Norco College/.test(txt(p.root.querySelector(".cplpf-lead"))) && !side(p), txt(p.root.querySelector(".cplpf-lead")));

  // ── (g) read aloud, on a phone and on paper ──
  const table = list(p).querySelector("table"), show = word(list(p), "Show the courses"), codes = p.w.document.getElementById(show.getAttribute("aria-controls"));
  check("⭐ (g) it stays a table once its rows are blocks: roles, scopes and a label on every cell", table.getAttribute("role") === "table" && table.getAttribute("aria-label") && [...table.querySelectorAll("thead th")].every((h) => h.getAttribute("scope") === "col" && h.getAttribute("role") === "columnheader") &&
    rows(p).every((r) => r.getAttribute("role") === "row" && r.children[0].getAttribute("scope") === "row" && [...r.querySelectorAll("td")].every((c) => c.getAttribute("role") === "cell" && c.dataset.label)));
  check("(g) its courses open on a word", codes.hidden && show.getAttribute("aria-expanded") === "false");
  await click(p, show);
  check("(g) and close on it", !codes.hidden && txt(show) === "Hide the courses" && show.getAttribute("aria-expanded") === "true");
  const css = p.w.document.getElementById("cplpyl-css").textContent, paper = css.slice(css.indexOf("@media print"));
  check("⭐ (g) on paper every course is named, each link prints its address, and no control does", /\.codes\[hidden\] \{ display:block; \}/.test(paper) && /td button[^{]*\.steps[^{]*\{ display:none; \}/.test(paper) && /td a::after \{ content:attr\(href\)/.test(paper), paper);
  // The site's own header leaves the paper for this page alone: the rule asks for the open tab and the list in it.
  const bare = [...paper.matchAll(/([^{}]*)\{ display:none; \}/g)].map((m) => m[1]).filter((s) => /> \.header|cpl-hamburger|cpl-sidebar/.test(s)).flatMap((s) => s.split(/,\s*/));
  check("⭐ (g) the site's header stays off this paper, and on every other", bare.length === 3 && bare.every((s) => s.trim().startsWith("body:has(#tab-cpl-pathways.active .cplpyl) ")), bare);
  await click(p, word(list(p), "Print or save the page"));
  check("(g) and one word prints it", printed === 1);

  // ── (b) the watch, read ──
  const trace = JSON.stringify([out, p.asked.slice(asked), p.at(), w.history.state, w.document.cookie]);
  check("⭐ (b) nothing is stored: no key written, no cookie", !out.length && JSON.stringify(p.local) === before.local && JSON.stringify(p.per) === before.per && w.document.cookie === before.cookie, out);
  check("⭐ (b) nothing is sent: no request leaves on a tick, on the list or on its print", p.asked.slice(asked).every((a) => a.method === "GET" && !/OSHA|AWS|WEL/i.test(decodeURIComponent(a.url))) && !/OSHA|AWS|WEL(%20|\s)?\d/i.test(trace), p.asked.slice(asked));
  check("⭐ (c) and the page says so, and what a reload does", /Nothing here is stored or sent\. A reload empties the list, so print or save it before you leave\./.test(txt(list(p))));

  // ── (f) changed from the list itself ──
  await click(p, word(list(p), "Add a course or training you have"));
  check("(f) the words to add open beside the list, with no second way to it", !!side(p) && !!list(p) && !p.shown(word(side(p), "Print or save this list")), [!!side(p), !!list(p)]);
  await tick(p, "AWS Certified Welder");
  check("⭐ (f) a training taken off leaves the list, and its courses the count", rows(p).length === 2 && /^Together they can count for 2 courses, 6 to 7 units\. /.test(sum(p)), [cells(p), sum(p)]);
  await click(p, word(side(p), "Done"));
  check("(f) Done keeps the reader on the list", !side(p) && !!list(p) && p.at() === at(NORCO, "50001", "/list/public"), p.at());
  await p.back();
  check("⭐ (f) Back is the program, every part of it there again, with the ticks kept for the visit", !list(p) && p.at() === at(NORCO, "50001") && hidden().every((x) => !x) && p.title() === "Management for Welding Shops" && Number(txt(p.root.querySelector(".cplpy-have .left b"))) > left - 1, [p.at(), hidden(), p.title()]);
  await p.forward();
  check("(f) and Forward the list, as it stood", !!list(p) && rows(p).length === 2, cells(p));
  check("(b) none of it threw", !p.errors.length, p.errors);

  // ── (c) a reload, with whatever the browser kept ──
  const kept = { local: Object.assign({}, p.local), per: Object.assign({}, p.per) };
  p.w.close();
  p = await open("/list/public", { kept });
  check("⭐ (c) a reload is empty, and shows what counts for the most courses instead", /^Nothing is on it yet\. These count for the most courses here\./.test(txt(list(p).querySelector(".none"))) && !list(p).querySelector(".sum") && rows(p).length === 3 && p.at() === at(NORCO, "50001", "/list/public"), [txt(list(p)), p.at()]);
  const next = [...list(p).querySelectorAll(".steps button, .steps a")].map(txt), last = [...list(p).querySelectorAll(".steps .say")].map(txt).pop();
  check("⭐ (b) the next steps open on the college's own page, and Credit for Being You serves a student still choosing (Sam, 2026-12-29)", next.filter((w) => !/^Add/.test(w))[0].startsWith("Open Norco’s credit page") && /^Still choosing a college\? Credit for Being You/.test(last), [next, last]);
  await click(p, word(list(p), /^Open Norco’s credit page/));
  check("(f) the college's page opens below the list", !!p.root.querySelector(".cplpw-gbar") && !!list(p));
  p.w.close();

  // ── (d) units, hours, and neither ──
  p = await V.open({ hash: at(CERR, "41001", "/list/public"), records: RECORDS });
  check("⭐ (d) hours read as hours", /^2 courses188 hours/.test(cells(p)[0][1]), cells(p));
  check("⭐ (d) a course with none printed says nothing of them, never a zero", cells(p)[1][1] === "AED 3, Lab", cells(p)[1]);
  await click(p, word(list(p), "Add a course or training you have"));
  await tick(p, "Trades Card"); await tick(p, "Lab Card");
  check("⭐ (d) and their sum leaves the hours out where one of them is unknown", /^Together they can count for 3 courses\. /.test(sum(p)), sum(p));
  p.w.close();
  p = await V.open({ hash: at(CERR, "41002", "/list/public"), records: RECORDS });
  check("(d) a program nothing earns yet points to the college, with no empty table", !list(p).querySelector("table") && /Ask the college what your training and work can earn here\./.test(txt(list(p))) && !!word(list(p), "Ask a counselor"), txt(list(p)));
  p.w.close();

  // ── (h) as a college sees it ──
  p = await open("/list");
  check("⭐ (h) a college sees the same page for its students, with nothing to add and nothing of its own said", rows(p).length === 3 && !word(list(p), "Add a course or training you have") && !/Nothing is on it|Nothing here is stored/.test(txt(list(p))) && /These count for the most courses here\./.test(txt(list(p))), txt(list(p)));
  p.w.close();

  let failed = 0;
  for (const [name, ok, why] of results) if (!ok) { failed++; console.log("FAIL " + name + (why !== undefined ? "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]" : "")); }
  console.log((results.length - failed) + "/" + results.length + " checks passed: the list to take along");
  if (failed) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
