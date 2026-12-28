// Guided by Sierra, the second view of CPL Pathways (Sam, 2026-12-27, on the mock: "looks beautiful! yes, matching the
// mock is good").
//
// WHAT THIS GUARDS, each a way the guide could break:
//   (a) a dead end: every way through the questions ends on one suggestion and the button that opens it, at any college,
//       at one that awards credit, at one whose catalog has not been read;
//   (b) ⭐ words and list that disagree: the figure in the suggestion is the figure the opened list shows. A course at
//       another college has no figure to give and no match to promise: the line says who decides, what to do today and
//       that the match is planned, and opens every program there;
//   (c) a reader who starts over: Back and Forward step through the questions with the answers kept, a new choice after
//       Back drops the later ones, Go on alone and Ask Sierra to guide me are one press apart, and Start over starts over;
//   (d) an answer kept or sent: nothing is stored, no request holds an answer, and the address names the view alone;
//   (e) the college step: the list can be walked by keyboard without moving on, an empty choice says so, and the college
//       chosen on the front page is ready;
//   (f) a read in flight or a read that never came: it says so, then fills where it stands;
//   (g) the address: #cpl-pathways/guide opens it, it reports itself, and Back from it leads to the front page;
//   (h) the keyboard: each answer hands the keyboard and a screen reader the next question; every answer is a button.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_guide.test.js`).
const V = require("./cpl_pathways_views_page.js");
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const txt = V.txt, ANY = "Any college", NONE = "Santiago Canyon College", STAFF = "College staff or faculty", COURSE = "A course at another college";

(async () => {
  let p = await V.open({ hash: "#cpl-pathways/guide" });
  const G = p.w.CPL_PATHWAYS_GUIDE, card = () => p.root.querySelector(".cplpf-guided"), q = () => txt(card().querySelector("h3")), body = () => txt(card());
  const picks = () => [...card().querySelectorAll(".cplpf-picks button")], pick = (words) => { const b = picks().find((x) => txt(x) === words); if (!b) throw new Error(words + " is not among " + picks().map(txt).join(" | ")); b.click(); };
  const sel = () => card().querySelector("select"), use = (c) => { sel().value = c; [...card().querySelectorAll("button")].find((b) => txt(b) === "Use this college").click(); };
  const say = () => txt(card().querySelector(".cplpf-end")), go = () => [...card().querySelectorAll(".cplpf-go")].pop();
  const again = () => { const b = p.find("Start over"); if (b) b.click(); };

  // ── (g) the address ──
  check("⭐ (g) #cpl-pathways/guide opens the first question", p.title() === "Guided by Sierra" && picks().length === 4 && !sel(), body());
  p.w.CPL_SESSION.stashReturnTab("cpl-pathways");
  check("(g) a sign-in link returns to the guide", JSON.parse(p.local.cpl_sb_return_tab).tab === "cpl-pathways/guide");
  delete p.local.cpl_sb_return_tab;

  // ── (a) + (b) every way through, and what its button opens ──
  const ways = [];
  (function walk(said) {
    const at = said.slice(), s = G.step(at);
    if (!s) { ways.push(said.slice()); return; }
    s.of.forEach((o) => walk(at.concat(o)));
    // A counselor is led as the student beside them is, so those ways are walked at any college alone.
    if (s.ask.college && said[0] !== "A counselor helping a student") ["Cerritos College", "Santa Ana College", "El Camino College", NONE].forEach((c) => walk(at.concat(c)));
  })([]);
  check("(a) every way through is walked", ways.length > 150, ways.length);
  const dead = [], differ = [], wrong = [], lands = {};
  for (const way of ways) {
    again();
    way.filter(Boolean).forEach((a) => { if (picks().some((b) => txt(b) === a)) pick(a); else use(a); });
    const line = say(), b = go();
    if (!line || !b || q() !== "Sierra suggests" || /undefined|NaN|\b0 (programs?|credentials?|colleges?)\b/.test(line)) { dead.push([way.join(" > "), line]); again(); continue; }
    b.click(); await V.tick();
    const at = p.at(), n = +((line.replace(/OSHA 30|\bASE A\d/g, "").match(/\b\d[\d,]*\b/) || [""])[0].replace(/,/g, "")), all = txt(p.root), rows = p.rows().length;
    lands[at.replace(/^#cpl-pathways/, "").replace(/college\/[^/]+/, "college/NAME").replace(/record\/\d+/, "record/N")] = 1;
    if (at === "#cpl-pathways/guide" || at === "#cpl-pathways") wrong.push([way.join(" > "), at]);
    // The number said is the number shown: the list's rows; at a college, the credentials that earn credit there, as the
    // list's own switch counts them, or the ones to adopt first, once all are open; a program or a pathway, its title.
    const first = /college\/[^/]+$/.test(at) && p.part("Credentials to adopt first"), more = first && [...first.querySelectorAll("button")].find((x) => /^See all \d+$/.test(txt(x)));
    if (more) more.click();
    const one = /\/(pathway|record)\//.test(at), num = (sel, re) => +((txt(p.root.querySelector(sel)).match(re) || [])[1] || 0);
    const shown = /college\/[^/]+\/credentials$/.test(at) ? num('.cplpw-lens [aria-pressed="true"]', /\((\d+) earn credit here/) : first ? p.ways(first).length : rows;
    // No figure for a course at another college: it opens every program there, or says that catalog has not been read.
    const every = /^#cpl-pathways\/(programs|college\/[^/]+)$/.test(at) && !n && (rows || p.ways().length ? /^(Each|.+) (C|c)ollege decides on credit from another college\./.test(line) : /has not been read yet\./.test(line));
    if (way.includes(COURSE) ? !every : one ? !all.includes(line.split(/ at | already|\. /)[0]) : n !== shown) differ.push([way.join(" > "), line, at, n, shown]);
    p.w.history.pushState(null, "", "#cpl-pathways/guide"); p.w.CPL_TABS.navigate("cpl-pathways/guide"); p.w.dispatchEvent(new p.w.CustomEvent("cpl-tab-activated", { detail: { tab: "cpl-pathways" } })); await V.tick();
  }
  check("⭐ (a) every way ends on a suggestion with a button, and none says zero", !dead.length, dead.slice(0, 5));
  check("⭐ (a) every button leaves the guide for a list, a college, a program or a pathway", !wrong.length && Object.keys(lands).length >= 8, [wrong.slice(0, 5), Object.keys(lands)]);
  check("⭐ (b) the figure said is the figure the opened page shows", !differ.length, differ.slice(0, 5));
  const know = (said) => { again(); said.forEach((a) => { if (picks().some((b) => txt(b) === a)) pick(a); else use(a); }); return say(); };
  const student = "A student, or thinking about college", trade = "An apprenticeship or job training";
  check("(b) an apprenticeship, any college: the programs so named, and how many count credit", know([student, "A career", trade, ANY]) === "1 apprenticeship program at 1 college. Credit for prior learning already counts in it.", say());
  check("(b) a card, license or exam: the credentials that earn credit somewhere, and never one that earns none", know([student, "A career", "A safety card, license or exam", ANY]) === "4 credentials earn credit at a California community college. Type the name of yours to find it.", say());
  check("⭐ (b) where a college has none, it says so and opens what other colleges have", /^The catalog|^No program at Santiago Canyon College counts credit for prior learning yet\. 9 programs at other colleges already count it\.$/.test(know([student, "A career", "Starting fresh", NONE])), say());
  check("⭐ (a) someone who served and says they start fresh is shown what their service earns", know(["Serving or served in the military", "Credit for experience", "Starting fresh", ANY]) === "1 credential from military training earns credit. Military Police comes first: 1 college awards credit for it.", say());
  check("⭐ (a) the question on experience is the mock's: its line, and its six answers in order", G.ASKS[2].say === "Do you have training, a certificate or college courses already?" &&
    G.ASKS[2].of([student]).join("|") === [trade, "A high school or adult school class", "A safety card, license or exam", "Military training", COURSE, "Starting fresh"].join("|"), [G.ASKS[2].say, G.ASKS[2].of([student])]);
  const DECIDES = " decides on credit from another college. Open a program to see the courses it asks for, then ask a counselor there about the ones you have taken. Matching them here is planned.";
  check("⭐ (b) a course at another college, at one college: that college decides, what to do today, and the match is planned", know([student, "A degree or certificate", COURSE, "Cerritos College"]) === "Cerritos College" + DECIDES, say());
  check("(b) and for someone who served, at any college", know(["Serving or served in the military", "Credit for experience", COURSE, ANY]) === "Each college" + DECIDES, say());
  check("(b) staff: the credentials a college could adopt, the most awarded first", know([STAFF, "Credentials our college could adopt", "Santa Ana College"]) === "1 credential lines up with a course Santa Ana College already teaches. OSHA 30 comes first: 2 colleges award credit for it.", say());
  check("(b) staff: a whole pathway where a person drew one", /^Field Ironworkers at Cerritos College\. It runs from high school to a career, and 3 of its courses could take one more credential\.$/.test(know([STAFF, "One program, start to end", "Cerritos College"])), say());
  check("(b) staff: else the program most of whose courses earn credit, with one still to adopt", know([STAFF, "One program, start to end", "Santa Ana College"]) === "Automotive Technology at Santa Ana College. 10 of its 12 courses already earn credit, and 4 could take one more credential.", say());
  go().click(); await p.settle();
  check("⭐ (b) staff open a program on its college side, a student on the public side", p.at() === "#cpl-pathways/college/Santa%20Ana%20College/record/04207", p.at());
  p.w.close();

  // ── (c) nobody starts over ──
  p = await V.open();
  await p.press("Start with Sierra");
  check("(g) Start with Sierra is a step with its own address", p.at() === "#cpl-pathways/guide" && q() === "About you");
  pick(student); pick("A career"); pick(trade);
  check("(c) what was said stays in sight", /You said: A student, or thinking about college; A career; An apprenticeship or job training\./.test(body()), body());
  await p.back();
  check("⭐ (c) Back is the question before, with the answers up to it", q() === "Your experience" && /You said: A student, or thinking about college; A career\./.test(body()), body());
  check("⭐ (h) and the question has the keyboard", p.w.document.activeElement === card().querySelector("h3"));
  await p.back(); await p.forward(); await p.forward();
  check("⭐ (c) Forward returns to where the reader was", q() === "Your college" && /job training\./.test(body()), body());
  await p.back(); await p.back();
  pick("A degree or certificate");
  check("(c) a new choice after Back drops the later ones", q() === "Your experience" && /You said: A student, or thinking about college; A degree or certificate\./.test(body()), body());
  pick("Starting fresh"); pick(ANY);
  const said = say();
  go().click(); await p.settle();
  const strip = () => p.root.querySelector(".cplpw .cplpf-guide");
  check("⭐ (c) Sierra goes along to the page she opened, in one line", strip() && /^Sierra\. .+Go on alone$/.test(txt(strip())), txt(strip()));
  check("(c) and Ask Sierra to guide me steps aside while she is there", !p.find(/^Ask Sierra to guide me$/));
  const kept = p.rows().join();
  await p.press("Go on alone");
  check("⭐ (c) Go on alone takes her line away and moves nothing else", !strip() && p.rows().join() === kept && txt(p.w.document.activeElement) === "Ask Sierra to guide me", txt(p.w.document.activeElement));
  await p.press("Ask Sierra to guide me");
  check("⭐ (c) Ask Sierra to guide me brings her back on the same page", !!strip() && p.rows().join() === kept && p.w.document.activeElement === strip());
  await p.back();
  check("⭐ (c) Back from the page is the suggestion as it stood", p.at() === "#cpl-pathways/guide" && q() === "Sierra suggests" && say() === said, [p.at(), body()]);
  await p.press("Start over");
  check("(c) Start over is the first question, with nothing said", q() === "About you" && !p.find("Start over") && !/You said/.test(body().replace(/You said: \.?$/, "")), body());
  await p.press("Go on alone");
  check("⭐ (c) Go on alone, in the guide, is the front page", p.at() === "#cpl-pathways" && !!p.root.querySelector(".cplpf-front"));
  await p.press("Start with Sierra");
  check("(c) a guide opened again starts at the first question", q() === "About you");
  await p.back(); await p.press("Welding");
  check("(c) a reader on their own is offered Sierra on the page, once", !strip() && p.buttons().filter((b) => /^Ask Sierra to guide me$/.test(txt(b))).length === 1);

  // ── (e) the college step ──
  await p.back();
  const front = p.root.querySelector(".cplpf-front select");
  await p.choose(front, "Norco College");
  await p.press("Start with Sierra");
  pick(student); pick("A career"); pick("Starting fresh");
  check("⭐ (e) the college chosen on the front page is ready", sel().value === "Norco College", sel().value);
  await p.choose(sel(), "Cerritos College");
  check("⭐ (e) walking the list of colleges moves nothing: a button says it", q() === "Your college");
  use("");
  check("(e) an empty choice says so and keeps the keyboard on the list", txt(card().querySelector(".cplpf-one-say")) === "Choose a college first." && p.w.document.activeElement === sel());
  check("(e) the list has its own words", txt(sel().closest("label")).indexOf("One college") === 0);
  use("Norco College");
  check("(e) and the button moves on", q() === "Sierra suggests" && /at Norco College/.test(say()), say());

  // ── (d) nothing kept, nothing sent ──
  check("⭐ (d) nothing is stored", !Object.keys(p.local).length && !Object.keys(p.per).length, [p.local, p.per]);
  check("⭐ (d) no request holds an answer, and none writes", !p.asked.some((a) => /career|fresh|student|military|apprentic|thinking/i.test(decodeURIComponent(a.url + a.body)) || a.method !== "GET"), p.asked.map((a) => a.url));
  check("⭐ (d) the address names the view, never an answer", p.at() === "#cpl-pathways/guide");
  check("(d) the browser's own history holds the step's number and no answer", JSON.stringify(p.w.history.state) === '{"cplpw":"guide","n":4}', JSON.stringify(p.w.history.state));
  check("(a) the page threw nothing", !p.errors.length, p.errors);
  p.w.close();

  // ── (f) reads ──
  p = await V.open({ hold: true, hash: "#cpl-pathways/guide" });
  pick(student); pick("A career"); pick("Starting fresh"); pick(ANY);
  const before = card().querySelector(".cplpf-end");
  check("⭐ (f) while the programs are read it says so, with no button to an empty list", /^Reading the programs/.test(say()) && !card().querySelector(".cplpf-go"), body());
  await p.land();
  check("⭐ (f) and the suggestion fills where it stands, announced", card().querySelector(".cplpf-end") === before && before.getAttribute("role") === "status" && /^Credit for prior learning already counts in 9 programs\./.test(say()) && !!go(), body());
  p.w.close();
  p = await V.open({ down: true, hash: "#cpl-pathways/guide" });
  pick(student); pick("A career"); pick("Starting fresh"); pick(ANY);
  check("⭐ (f) a read that never came says so, never a zero", /could not be read just now/.test(say()) && !card().querySelector(".cplpf-go"), body());
  again(); pick(student); pick("A career"); pick(COURSE); pick(ANY);
  check("(f) and a course at another college waits for the programs too", /could not be read just now/.test(say()) && !card().querySelector(".cplpf-go"), body());
  p.w.close();
  p = await V.open({ table: true, hash: "#cpl-pathways/guide" });
  pick(student); pick("A career"); pick("Starting fresh"); pick(ANY);
  check("⭐ (f) programs in, their counts still on the way: it waits, and never counts what has not landed", /^Reading the programs/.test(say()) && !card().querySelector(".cplpf-go"), body());
  await p.land();
  check("(f) then it counts", /^Credit for prior learning already counts in 9 programs\./.test(say()) && !!go(), body());
  p.w.close();
  p = await V.open({ table: "uncounted", hash: "#cpl-pathways/guide" });
  pick(student); pick("A career"); pick("Starting fresh"); pick(ANY);
  check("(f) counts that never come: the programs are offered, and no count is made up", /^Every program is listed\. The credit each one counts could not be read just now\.$/.test(say()) && !!go(), body());
  p.w.close();
  p = await V.open({ noCredentials: true, hash: "#cpl-pathways/guide" });
  pick(student); pick("A career"); pick("A safety card, license or exam"); pick(ANY);
  check("(f) without the credentials it falls to the programs", /^Credit for prior learning already counts in 9 programs\./.test(say()) && !!go(), body());

  // ── (h) plain and reachable ──
  const HEAD = /^(How|What|Where|When|Why|Who|Which)\b/;
  check("(h) no question opens on How, What, Where, When, Why, Who or Which", G.ASKS.length === 4 && G.ASKS.every((a) => !HEAD.test(a.q)), G.ASKS.map((a) => a.q));
  check("(h) plain words, never an emoji", !G.ASKS.some((a) => /\p{Extended_Pictographic}/u.test(a.q + a.say + a.of([]) )) && !/\p{Extended_Pictographic}/u.test(body()));
  check("(h) one heading for the page and one for the question", p.root.querySelectorAll("h2").length === 1 && card().querySelectorAll("h3").length === 1);
  p.w.close();

  let bad = 0;
  for (const [n, ok, why] of results) { if (!ok) bad++; console.log((ok ? "PASS  " : "FAIL  ") + n + (!ok && why !== undefined ? "  — " + JSON.stringify(why).slice(0, 1200) : "")); }
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed: Guided by Sierra");
  process.exit(bad ? 1 : 0);
})().catch((e) => { results.filter((r) => !r[1]).forEach((r) => console.log("FAIL  " + r[0], r[2])); console.error(e); process.exit(1); });
