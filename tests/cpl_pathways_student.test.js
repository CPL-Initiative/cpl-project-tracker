// CPL Pathways from a student's side (Sam, 2026-12-29: "if I'm a student ... its not completely clear what I'm getting
// credit for and what to do next"; "it might be even simpler at the cpl pathways home screen if we consolidate the 2
// navigation options"; "allow the user to add a note or questions for Sierra at each step ... in this case you gets you
// to the curated view in pathways").
//   (a) the home screen has one box and one button, for a search and for Sierra; looking on your own stands under it;
//   (b) a sentence opens the page that fits what the reader has and where they want to go, and asks her the same words;
//   (c) at every step her line has a field: the page stays, she hears what is on screen, and the page that fits is one
//       press away; Hide holds for the visit;
//   (d) what the reader holds comes first on that page, with its units, its courses and the programs they count toward;
//   (g) a credential the college awards no credit for yet gets an answer too: that it earns none there, who awards it, the
//       courses it could earn, the programs that list them, and the request (Sam, 2026-12-29: "i have a post cert and I want
//       to go to fresno city college" opened on "No program at Fresno City College is named post");
//   (f) a school's agreement stands on that school's own card, once, and a tick leads to its credit;
//   (e) on a narrow window, where her answer covers the page, her line says the sentence back and offers the answer.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_student.test.js`).
const V = require("./cpl_pathways_views_page.js");
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const txt = V.txt, EX = (title) => ({ here: { exhibits: [{ title, credential: title }] } });
// Three programs of Cerritos College's: OSHA 30 earns two courses in the second, one in the first, and none in the third.
const COUNTS = [
  { control_number: "41001", program_title: "Welding", award: "Certificate of Achievement requiring 30 semester units", courses: { "WELD 10": EX("OSHA 30"), "WELD 20": EX("Forklift Operator") } },
  { control_number: "42158", program_title: "Field Ironworkers", award: "A.S. Degree", courses: { "WELD 10": EX("OSHA 30"), "IWAP 41": EX("osha 30") } },
  { control_number: "49999", program_title: "Machining", award: "A.S. Degree", courses: { "MTT 1": { here: { exhibits: [] }, adopt: [{ title: "OSHA 30" }] } } }
];
// Programs of Santa Ana College's that list CNST 1, the course OSHA 30 could earn there, and one that lists another course.
const LISTS = [
  { control_number: "51001", program_title: "Construction Technology", award: "A.S. Degree", courses: { "CNST 10": {}, "CNST 2": {}, "CNST 1": {} } },
  { control_number: "51002", program_title: "Carpentry", award: "Certificate of Achievement requiring 30 semester units", courses: { "CNST 11": {} } }
];

(async () => {
  async function open(o, wide) {
    const p = await V.open(o), asks = [], was = p.w.fetch, reads = [];
    p.w.CPL_SIERRA_BAR = { setChip() {}, ask: (q, from, page) => asks.push([q, from, page]), isOpen: () => false, close() {} };
    p.w.matchMedia = (q) => ({ matches: wide !== false && /min-width/.test(q), media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
    p.w.fetch = (url, x) => { const u = decodeURIComponent(String(url)); if (!/courses:display->courses/.test(u)) return was(url, x); reads.push(u); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(/courses=match\./.test(u) ? LISTS : COUNTS))) }); };
    const send = async (form, words) => { form.querySelector("input").value = words; form.dispatchEvent(new p.w.Event("submit", { bubbles: true, cancelable: true })); await p.settle(); await p.settle(); };
    return Object.assign(p, { asks, reads, strip: () => p.root.querySelector(".cplpf-guide"), tell: (words) => send(p.root.querySelector(".cplpf-row"), words), ask: (words) => send(p.bar(), words) });
  }

  // ── (a) one way in ──
  let p = await open();
  const oneRow = p.root.querySelector(".cplpf-row"), hers = oneRow.querySelector("input"), acts = [...p.door().querySelectorAll(".cplpf-row button")].map(txt);
  check("⭐ (a) one box and one button, for a search and for her (Sam, 2027-01-01: \"few choices, better responses?\")", !!p.root.querySelector(".cplpf-band .cplpf-door .cplpf-row") && acts.join() === "Search" && !p.root.querySelector(".cplpf-front form"), acts);
  check("⭐ (a) one filled button in the header", [...p.door().querySelectorAll(".cplpf-go:not(.second)")].map(txt).join() === "Search", acts);
  check("(a) the box has its label on the page, and an example that names a college on the list", hers.labels.length === 1 && txt(hers.labels[0]) === "Search or ask Sierra" && !hers.hasAttribute("aria-label") && [...oneRow.querySelectorAll("option")].some((o) => o.value && hers.placeholder.endsWith(" " + o.value)), hers.placeholder);
  check("(a) the few choices to tap stay one press away", !!p.find("Guided choices"));
  check("(a) no line about her stands on the home screen, whose first box is hers", !p.strip());
  await p.tell("  ");
  check("(a) nothing typed opens every program, and asks her nothing", p.at() === "#cpl-pathways/programs" && !p.asks.length, p.at());
  p = await open(); await p.tell("welding");
  check("⭐ (a) a few words open their page, and cost no question", p.at() === "#cpl-pathways/search/welding" && !p.asks.length, [p.at(), p.asks.length]);
  p = await open(); await p.tell("Will my credit transfer to a university?");
  check("⭐ (a) a question is hers, and the page stays", p.at() === "#cpl-pathways" && p.asks.length === 1 && p.asks[0][0] === "Will my credit transfer to a university?" && !p.asks[0][2], [p.at(), p.asks.map((a) => a.slice(0, 3))]);
  p = await open(); await p.tell("basket weaving");
  check("⭐ (a) words the site does not carry open a page that says so, and go to her as typed", p.at() === "#cpl-pathways/search/basket%20weaving" && p.asks.length === 1 && p.asks[0][0] === "basket weaving", [p.at(), p.asks.map((a) => a[0])]);
  p = await open(); const cols = p.root.querySelector(".cplpf-row select"); cols.value = "Cerritos College"; await p.tell("Does my OSHA 30 card count?");
  check("⭐ (a) the college picked beside the box goes apart, never into what the reader typed", /^#cpl-pathways\/college\/Cerritos%20College/.test(p.at()) && p.asks.length === 1 && p.asks[0][0] === "Does my OSHA 30 card count?" && /Cerritos College/.test(p.asks[0][2] || ""), [p.at(), p.asks.map((a) => [a[0], a[2]])]);
  p = await open();

  // ── (b) the sentence, and (d) what the reader holds ──
  await p.tell("I have an OSHA 30 card and want to go to Cerritos");
  check("⭐ (b) the sentence opens the college's page on what the reader has, in the reader's own capitals", p.at() === "#cpl-pathways/college/Cerritos%20College/search/OSHA%2030", p.at());
  check("⭐ (b) and Sierra is asked the same words", p.asks.length === 1 && p.asks[0][0] === "I have an OSHA 30 card and want to go to Cerritos", p.asks.map((a) => a[0]));
  const boxes = [...p.root.querySelectorAll(".cplps > .cplpf-box")].filter((b) => txt(b)), first = boxes[0];
  check("⭐ (d) what the reader holds is the page's first box", /^Credentials that earn CPL ?OSHA 30/.test(txt(first)), boxes.map((b) => txt(b).slice(0, 60)));
  check("⭐ (d) with its units and its courses", /Up to 1 unit, WELD 10/.test(txt(first)), txt(first));
  check("(d) the header says it too", p.lead() === "OSHA 30 earns up to 1 unit at Cerritos College.", p.lead());
  const rows = () => [...first.querySelectorAll(".cplps-in li")].map(txt);
  check("⭐ (d) the programs it counts toward, most courses first, and none that could only adopt it", rows().length === 2 && /^Field Ironworkers ?A\.S\. ?2 courses: WELD 10 and IWAP 41 ?Open the pathway$/.test(rows()[0]) && /^Welding ?Certificate[^0-9]* ?1 course: WELD 10/.test(rows()[1]), rows());
  check("(d) read for that college alone, by the credential's name", p.reads.length === 1 && /college=eq\.Cerritos College/.test(p.reads[0]) && /ilike\.\*"OSHA 30"\*/.test(p.reads[0]), p.reads);
  check("⭐ (d) one filled button, the first of them", [...p.root.querySelectorAll(".cplps .cplpf-go:not(.second)")].map(txt).join() === "Open the pathway" && first.contains(p.root.querySelector(".cplps .cplpf-go:not(.second)")), [...p.root.querySelectorAll(".cplps .cplpf-go")].map(txt));
  const shut = [...first.querySelectorAll("button")].find((b) => txt(b) === "Hide programs");
  shut.click();
  check("(d) and they fold away", shut.getAttribute("aria-expanded") === "false" && txt(shut) === "See programs" && shut.getAttribute("aria-label") === "See programs that count OSHA 30" && first.querySelector(".cplps-in").hidden);
  shut.click();
  first.querySelector(".cplps-in .cplpf-go").click(); await p.settle();
  check("⭐ (d) which opens that program's pathway", p.at().startsWith("#cpl-pathways/college/Cerritos%20College/record/42158"), p.at());
  p.w.close();

  // ── (g) a credential the college awards no credit for yet ──
  const creds = (list) => ({ colleges: V.CREDENTIALS.colleges, sectors: V.CREDENTIALS.sectors, credentials: list });
  const filled = () => [...p.root.querySelectorAll(".cplps .cplpf-go:not(.second)")].map(txt).join(), blocks = () => [...p.root.querySelectorAll(".cplps > .cplpf-box")].filter((b) => txt(b));
  p = await open();
  const requests = [];
  await p.tell("I have an OSHA 30 card and want to go to Santa Ana College");
  check("⭐ (g) the header answers: none there yet, and how many colleges award it", p.at() === "#cpl-pathways/college/Santa%20Ana%20College/search/OSHA%2030" && p.lead() === "OSHA 30 earns no CPL at Santa Ana College yet. 2 colleges award it.", [p.at(), p.lead()]);
  check("⭐ (g) the credential is the first box, with the course it could earn", /^Credentials ?OSHA 30 ?OSHA ?Could earn 1 course: CNST 1/.test(txt(blocks()[0])), blocks().map((b) => txt(b).slice(0, 90)));
  check("⭐ (g) no line says that no program has the name", !/No program at/.test(txt(p.root)), txt(p.root).slice(0, 300));
  check("⭐ (g) one filled button, the request", filled() === "Request Adopt", filled());
  const lists = [...blocks()[0].querySelectorAll(".cplps-in li")].map(txt);
  check("⭐ (g) the programs that list the course, and none that lists only another", lists.length === 1 && /^Construction Technology ?A\.S\. ?1 course: CNST 1 ?Open the pathway$/.test(lists[0]), lists);
  const asked = /courses=match\.(.*)$/.exec(p.reads[0] || "") || [], met = (key) => new RegExp(asked[1]).test(JSON.stringify({ [key]: {} }));
  check("⭐ (g) read for that college alone, by the whole course code, however the college prints it (2026-12-30: FIT 1 never met FIT-1)", p.reads.length === 1 && /college=eq\.Santa Ana College/.test(p.reads[0]) && ["CNST 1", "CNST-1", "CNST1"].every(met) && !["CNST 10", "CNST 1A", "ACNST 1", "CNS 1"].some(met), p.reads);
  const who = [...blocks()[0].querySelectorAll("button")].find((b) => txt(b) === "See the colleges");
  who.click();
  check("(g) the colleges that award it are one press away", who.getAttribute("aria-expanded") === "true" && [...blocks()[0].querySelectorAll(".cplps-names button")].map(txt).join() === "Cerritos College,Norco College", txt(blocks()[0]));
  p.w.CPL_ADOPT_PANEL = Object.assign({}, p.w.CPL_ADOPT_PANEL, { model: (x) => ({ items: x }), open: (opener, m, o) => requests.push([txt(opener), m.items[0].title, o.adopterCollege]) });
  p.root.querySelector(".cplps .cplpf-go:not(.second)").click();
  check("⭐ (g) the request opens for this credential at this college, and sends nothing", requests.length === 1 && requests[0].join("|") === "Request Adopt|OSHA 30|Santa Ana College", requests);
  p.w.close();
  p = await open({ credentials: creds([{ t: "Zebra Academy", i: "ZZ", a: [[1, 1, "ZZ 5"]], c: [[2, "CNST 1, CNST 10, CNST 2"]] }]) });
  await p.tell("I have a Zebra Academy certificate and want to go to Santa Ana College");
  check("(g) the courses read in number order, there and in the programs", /Could earn 3 courses: CNST 1, CNST 2 and CNST 10/.test(txt(blocks()[0])) && /Could count in 1 program ?Construction Technology ?A\.S\. ?3 courses: CNST 1, CNST 2 and CNST 10/.test(txt(blocks()[0])), txt(blocks()[0]));
  p.w.close();
  p = await open({ hash: "#cpl-pathways/college/Cerritos%20College/search/welding", credentials: creds([{ t: "Welding Certification", i: "AWS", a: [[1, 1, "WEL 5"]], c: [[0, "WELD 10"]] }]) });
  check("⭐ (g) a word that names a program there keeps the programs first", !/no CPL at/.test(p.lead()) && !/Could earn/.test(txt(p.root)) && /^Welding/.test(txt(blocks()[0])), [p.lead(), txt(blocks()[0]).slice(0, 80)]);
  p.w.close();
  p = await open({ hash: "#cpl-pathways/college/Cerritos%20College/search/zebra%20card", credentials: creds([{ t: "Zebra Card", i: "ZZ", a: [[1, 1, "ZZ 5"]], c: [[0, ""]] }]) });
  check("⭐ (g) with no course to earn, nothing is promised and no request is offered", /No program at Cerritos College is named/.test(txt(p.root)) && !/Request Adopt|Could earn/.test(txt(p.root)), txt(p.root).slice(0, 300));
  p.w.close();
  p = await open({ hash: "#cpl-pathways/college/Cerritos%20College/search/zebra", credentials: creds([{ t: "Zebra Academy", i: "ZZ", a: [[1, 1, "ZZ 5"], [2, 1, "ZZ 6"]], c: [[0, "ZZ 1"]] }, { t: "Zebra Dispatcher", i: "ZZ", a: [[0, 3, "ZZ 9"]], c: [] }]) });
  check("⭐ (g) what earns credit there comes before what could, whatever its count", p.lead() === "Zebra Dispatcher earns up to 3 units at Cerritos College." && /^Credentials that earn CPL ?Zebra Dispatcher/.test(txt(blocks()[0])), [p.lead(), txt(blocks()[0]).slice(0, 90)]);
  p.w.close();

  // ── (c) a question at a step ──
  p = await open({ hash: "#cpl-pathways/college/Norco%20College" });
  check("⭐ (c) the one bar stands at a step, before anyone asks for it", p.barAlone() && p.bar().querySelector("input").getAttribute("aria-label") === "Search or ask Sierra", txt(p.root).slice(0, 200));
  await p.ask("How many units can I bring?");
  check("⭐ (c) a plain question goes to her with what is on screen, and the page stays", p.at() === "#cpl-pathways/college/Norco%20College" && p.asks.length === 1 && p.asks[0][0] === "How many units can I bring?" && p.asks[0][2] === "the pathways at Norco College", [p.at(), p.asks.map((a) => a[0])]);
  check("(c) no page is offered for a question that names none, and the field is empty again", !p.strip() && p.bar().querySelector("input").value === "");
  await p.ask("Does my OSHA 30 card count at Cerritos College?");
  const offer = p.strip().querySelector(".cplpf-goffer"), way = offer.querySelector("button");
  check("⭐ (c) a question that names a credential and a college stays too, and offers the page that fits", p.at() === "#cpl-pathways/college/Norco%20College" && !offer.hidden && txt(way) === "See where OSHA 30 counts at Cerritos College" && /^You said: \u201cDoes my OSHA 30 card/.test(txt(offer)), txt(offer));
  way.click(); await p.settle(); await p.settle();
  check("⭐ (c) which opens it", p.at() === "#cpl-pathways/college/Cerritos%20College/search/OSHA%2030", p.at());
  check("(c) and the offer is spent", !p.strip(), p.strip() && txt(p.strip()));
  await p.ask("Does my OSHA 30 card count at Norco College?");
  const kept = p.at(), again = !!p.strip();
  await p.press("Hide");
  check("⭐ (c) Hide takes her line away and moves nothing, and the keyboard lands on the bar", again && !p.strip() && p.at() === kept && p.w.document.activeElement === p.bar(), [again, p.at()]);
  await p.press("CPL Pathways"); await p.side("Student"); await p.look("Welding");
  check("(c) for the visit, and the one bar stays (Sam, 2027-01-01)", !p.strip() && !!p.bar() && !p.buttons().some((b) => txt(b) === "Ask Sierra"), p.buttons().map(txt));
  await p.ask("Does my OSHA 30 card count at Norco College?");
  check("⭐ (c) a question brings her lines back", p.w.CPL_PATHWAYS_FRAME.say.guided === true);
  check("⭐ (c) nothing typed is stored", !Object.keys(p.local).length && !Object.keys(p.per).length, [p.local, p.per]);
  p.w.close();

  // ── (f) a school's agreement stands on the school's own card, once ──
  const RAW = "Baldy View Regional Occupational Program Firefighting Technology";
  const FIRE = V.record("Cerritos College", "41001", "Welding", "Certificate of Achievement", [V.all("Required", [V.course("FIR 1", 3), V.course("FIR 2", 3), V.course("FIR 3", 3)])],
    { "FIR 1": { here: V.earns(RAW, "MAPCXH-1", "Credit by Exam") }, "FIR 2": { here: V.earns(RAW, "MAPCXH-1", "Credit by Exam") }, "FIR 3": { here: V.earns("Firefighter 1A", "MAPIC-2") } });
  p = await open({ hash: "#cpl-pathways/college/Cerritos%20College/record/41001/before/public", records: { "Cerritos College|41001": FIRE } });
  await p.settle();
  const card = [...p.root.querySelectorAll(".cplpy-schools > li")].map(txt), column = [...p.root.querySelectorAll(".cplpy-creds li")].map(txt);
  check("⭐ (f) a student finds the class under the school that taught it, with what it earns", card.length === 1 && /^Baldy View ROP ?Earns (up to )?6 units/.test(card[0]) && /Firefighting Technology/.test(card[0]), card);
  check("⭐ (f) and never again beside it under MAP's own title", column.length > 0 && !column.some((w) => /Baldy View/.test(w)) && column.some((w) => /^Firefighter 1A/.test(w)), column);
  const tickbox = p.root.querySelector(".cplpy-schools input[type=checkbox]");
  tickbox.click(); await p.settle();
  check("⭐ (f) a tick puts it on the list, with the way to its credit", /On your list\. ?Get this credit/.test(txt(p.root.querySelector(".cplpy-schools .cplpy-door:not([hidden])"))), card);
  p.w.close();

  // ── (e) a narrow window ──
  p = await open({}, false);
  await p.tell("I have an OSHA 30 card and want to go to Cerritos");
  const back = p.strip() && p.strip().querySelector(".cplpf-goffer");
  check("⭐ (e) on a narrow window the page opens first, and her answer is one press away", p.at() === "#cpl-pathways/college/Cerritos%20College/search/OSHA%2030" && !p.asks.length && back && !back.hidden && /^You said: \u201cI have an OSHA 30 card/.test(txt(back)), [p.at(), p.asks.length, back && txt(back)]);
  back.querySelector("button").click();
  check("⭐ (e) which asks her the sentence", txt(back.querySelector("button")) === "Read Sierra\u2019s answer" && p.asks.length === 1 && /^I have an OSHA 30 card/.test(p.asks[0][0]), p.asks.map((a) => a[0]));
  p.w.close();

  // ── (g) beside a program, what a credential earns there and whether any of it is in the program (Sam's EMT, 2026-12-29) ──
  const beside = async (courses, words, credentials) => {
    const REC = V.record("Cerritos College", "41001", "Welding", "Certificate of Achievement", [V.all("Required", Object.keys(courses).map((c) => V.course(c, 3)))], courses);
    const q = await open({ hash: "#cpl-pathways/college/Cerritos%20College/record/41001/public", records: { "Cerritos College|41001": REC }, credentials });
    await q.settle(); await q.ask(words);
    return q;
  };
  p = await beside({ "FIR 1": { here: V.earns("Firefighter 1A", "MAPIC-2") }, "FIR 2": {} }, "can I get credit for my OSHA 30 for a welding program at Cerritos?");
  let line = p.strip().querySelector(".cplpf-goffer");
  check("⭐ (g) a credential the program asks nothing of is said to earn its course at the college, and none in the program", !line.hidden && txt(line) === "OSHA 30 can earn WELD 10 at Cerritos College. It is not in this program. See where it counts", txt(line));
  check("⭐ (g) and she is still asked, with the program on screen", p.asks.length === 1 && p.asks[0][0] === "can I get credit for my OSHA 30 for a welding program at Cerritos?" && /^Welding/.test(p.asks[0][2]), p.asks.map((x) => x[0]));
  line.querySelector("button").click(); await p.settle(); await p.settle();
  check("⭐ (g) the way on opens what the credential counts toward there", p.at() === "#cpl-pathways/college/Cerritos%20College/search/OSHA%2030", p.at());
  p.w.close();
  p = await beside({ "WELD 10": { here: V.earns("OSHA 30", "MAPIC-3") }, "FIR 2": {} }, "does my OSHA 30 count toward this?");
  line = p.strip().querySelector(".cplpf-goffer");
  check("⭐ (g) one that earns a course of the program says which", txt(line) === "OSHA 30 can earn WELD 10 in this program. See where it counts", txt(line));
  await p.ask("Is this program online?");
  check("(g) and a question that names no credential takes the line away", !p.strip(), p.strip() && txt(p.strip()));
  p.w.close();
  // Chaffey's pages, 90 of 974 (Dec 29): the course is in the program, and its page carries the credential under an older name.
  p = await beside({ "WELD-10": { here: V.earns("OSHA 30-Hour Construction", "MAPIC-3") }, "FIR 2": {} }, "does my OSHA 30 count toward this?");
  line = p.strip().querySelector(".cplpf-goffer");
  check("⭐ (g) a course the program lists counts, whatever name its page gives the credential", txt(line) === "OSHA 30 can earn WELD-10 in this program. See where it counts", txt(line));
  p.w.close();
  // A list cut short names some of what the credential earns, so the page never says that none of it is here.
  const CUT = JSON.parse(JSON.stringify(V.CREDENTIALS));
  CUT.credentials.filter((c) => c.t === "OSHA 30").forEach((c) => { c.a[0][2] = "WELD 10: 1 hour in Safety; WELD 11: 1 hour in Safety; and 3 more"; });
  p = await beside({ "FIR 1": { here: V.earns("Firefighter 1A", "MAPIC-2") }, "FIR 2": {} }, "does my OSHA 30 count toward this?", CUT);
  line = p.strip().querySelector(".cplpf-goffer");
  check("⭐ (g) where the list is cut short, the page says what it earns and never that none is here", txt(line) === "OSHA 30 can earn 5 courses at Cerritos College. See where it counts", txt(line));
  p.w.close();

  // "AP" names a family of exams: nine at this college, and no one of them is the answer.
  const AP = JSON.parse(JSON.stringify(V.CREDENTIALS)), osha = AP.credentials.find((c) => c.t === "OSHA 30");
  ["AP Biology", "AP Chemistry", "AP Psychology", "AP Physics", "AP Statistics", "AP Spanish", "AP Calculus AB", "AP Studio Art", "AP World History"].forEach((t, i) => { const c = JSON.parse(JSON.stringify(osha)); c.t = t; c.a[0][2] = "GE " + (i + 1) + ": 3 hours in " + t; AP.credentials.push(c); });
  p = await beside({ "FIR 1": { here: V.earns("Firefighter 1A", "MAPIC-2") }, "FIR 2": {} }, "Do you give credit for AP exams?", AP);
  line = p.strip().querySelector(".cplpf-goffer");
  check("⭐ (g) a name nine credentials share leads to all of them, and none is given as the answer", txt(line) === "You said: \u201cDo you give credit for AP exams?\u201d See where AP counts", txt(line));
  await p.ask("Is there an ironworker program?");
  const near = txt(p.strip().querySelector(".cplpf-goffer"));
  await p.ask("Is there a welding program at Norco College?");
  const away = p.strip() ? txt(p.strip().querySelector(".cplpf-goffer")) : "";
  check("⭐ (g) the way on is a few words, and names the college only when it is another one", /\u201d See \u201cironworker\u201d pathways$/.test(near) && /\u201d See \u201cwelding\u201d pathways at Norco College$/.test(away), [near, away]);
  await p.ask("Does AP Biology count?");
  check("(g) and one named in full is answered", txt(p.strip().querySelector(".cplpf-goffer")) === "AP Biology can earn GE 1 at Cerritos College. It is not in this program. See where it counts", txt(p.strip().querySelector(".cplpf-goffer")));
  p.w.close();

  // ── (h) a question typed in Sierra's own panel is answered on the page beside it too ──
  p = await beside({ "WELD 10": { here: V.earns("OSHA 30", "MAPIC-3") }, "FIR 2": {} }, "Is this program online?");
  const goffer = () => { const e = p.strip() && p.strip().querySelector(".cplpf-goffer"); return !e || e.hidden ? "" : txt(e); };
  const typedInHerPanel = async (q) => { p.w.CPL_SIERRA_HEARD(q); await p.settle(); await p.settle(); };
  const sent = p.asks.length, EARNS = "OSHA 30 can earn WELD 10 in this program. See where it counts";
  await typedInHerPanel("does my OSHA 30 count toward this?");
  check("⭐ (h) the page answers a question typed in her panel", goffer() === EARNS, goffer());
  check("(h) and asks her nothing a second time", p.asks.length === sent, p.asks.length);
  await typedInHerPanel("how long does it take?");
  check("⭐ (h) a follow-up that names nothing leaves the answer standing", goffer() === EARNS, goffer());
  await typedInHerPanel("Is the Welding program at night?");
  check("(h) one that names the program on screen offers no way to it", goffer() === "", goffer());
  await p.ask("What about Norco College?");
  const NORCO = goffer();
  await typedInHerPanel(p.asks[p.asks.length - 1][0]);
  check("⭐ (h) the page's own question, coming back from her panel with the page's words, is not read again", /Open Norco College$/.test(NORCO) && goffer() === NORCO, [NORCO, goffer()]);
  await typedInHerPanel(p.asks[0][0]);
  check("⭐ (h) nor is an earlier one of the page's own, when her panel was slow to open", goffer() === NORCO, [NORCO, goffer()]);
  p.w.CPL_TABS = Object.assign({}, p.w.CPL_TABS, { current: () => "funding" });
  await typedInHerPanel("does my OSHA 30 count toward this?");
  check("⭐ (h) and a question asked beside another tab changes nothing here", goffer() === NORCO, goffer());
  p.w.close();

  // ── (i) what a reader says of themselves moves the page (Sam, 2026-12-30: "I also have firefighter 1A and want to stay at
  //    moreno valley" ... "was also expecting to see the main view go to the mvc page and select fire tech cert or as
  //    pathway...or even the complete pathway"). Norco stands in for Moreno Valley: its Catalog says FIT 1, its records FIT-1. ──
  const FIT = { colleges: V.CREDENTIALS.colleges, sectors: V.CREDENTIALS.sectors, credentials: [
    { t: "Firefighter 1", i: "SFT", a: [[0, 3, "FIR 1"], [1, 3, "FT 1"], [2, 3, "FT 2"]], c: [[3, "FIT 1, FIT 2, FIT S31A"]] }, { t: "Firefighter 1A", i: "SFT", a: [[0, 3, "FIR 1"]], c: [[3, "FIT 1, FIT 2"]] },
    { t: "Zebra Card", i: "ZZ", a: [[1, 1, "ZZ 5"]], c: [[3, "ZZ 1"]] }] };
  const nor = V.CREDENTIALS.colleges.findIndex((c) => c[0] === "Norco College");
  FIT.credentials.forEach((c) => { c.c[0][0] = nor; c.a.forEach((x) => { if (x[0] === nor) x[0] = nor + 1; }); });
  const some = (codes) => Object.fromEntries(codes.map((c) => [c, {}])), row = (n, t, codes) => ({ control_number: n, program_title: t, award: "A.S. Degree", courses: some(codes) });
  const HOLD = [row("50003", "Fire Technology", ["FIT-1", "FIT-2", "FIT-5"]), row("50002", "Emergency Management", ["FIT-1", "FIT-2", "EMS-1", "EMS-2", "EMS-3", "EMS-4", "EMS-5"]), row("50001", "Emergency Management - Fire Technology", ["FIT-1", "FIT-2", "EMS-1", "EMS-2"]), row("50004", "Fire Officer", ["FIT-2"])];
  const recOf = (r) => V.record("Norco College", r.control_number, r.program_title, r.award, [V.all("Required", Object.keys(r.courses).map((c) => V.course(c, 3)))], r.courses);
  const fire = async (hash, held) => {
    const q = await open({ hash, credentials: FIT, records: Object.fromEntries(HOLD.map((r) => ["Norco College|" + r.control_number, recOf(r)])) }), was = q.w.fetch;
    q.w.fetch = (url, x) => { const u = decodeURIComponent(String(url)); const m = /courses=match\.(.*)$/.exec(u); if (!m) return was(url, x); const go = () => ({ ok: true, status: 200, json: () => Promise.resolve(HOLD.filter((r) => new RegExp(m[1]).test(JSON.stringify(r.courses)))) }); return held ? held.then(go) : Promise.resolve(go()); };
    q.line = () => { const e = q.strip() && q.strip().querySelector(".cplpf-goffer"); return e && !e.hidden ? txt(e) : ""; };
    return q;
  };
  const ON = "#cpl-pathways/college/Norco%20College/search/firefighter%201", SAID = "I also have firefighter 1A and want to stay at norco";
  p = await fire(ON);
  await p.ask(SAID); await p.settle(); await p.settle();
  check("⭐ (i) it opens the college's pathway with most of the credential's courses, that goes on to a bachelor's, the shortest of them", p.at().startsWith("#cpl-pathways/college/Norco%20College/record/50001"), p.at());
  check("⭐ (i) which says what the credential could earn there, and that the college has yet to adopt it", p.line() === "Firefighter 1A could earn FIT 1 and FIT 2 in this program, once Norco College adopts it. See where it counts", p.line());
  check("⭐ (i) she heard the sentence once, with the page it was said on", p.asks.length === 1 && p.asks[0][0] === SAID && p.asks[0][2] === "the pathways for \u201cfirefighter 1\u201d at Norco College", p.asks.map((a) => a[0]));
  p.strip().querySelector(".cplpf-goffer button").click(); await p.settle(); await p.settle();
  check("(i) See where it counts opens every program there that it could count in", p.at() === "#cpl-pathways/college/Norco%20College/search/Firefighter%201A" || p.at() === "#cpl-pathways/college/Norco%20College/search/firefighter%201A", p.at());
  p.w.close();
  p = await fire(ON);
  await p.ask("Does firefighter 1A count here?"); await p.settle();
  check("⭐ (i) a question leaves the page where it is, with the way on beside it", p.at() === ON && /See where firefighter 1A counts$/.test(p.line()), [p.at(), p.line()]);
  p.w.CPL_SIERRA_HEARD("I also have firefighter 1A"); await p.settle(); await p.settle(); await p.settle();
  check("⭐ (i) a follow-up typed in her own panel moves the page too", p.at().startsWith("#cpl-pathways/college/Norco%20College/record/50001"), p.at());
  const there = p.at();
  await p.ask("I also have a firefighter 1"); await p.settle(); await p.settle();
  check("⭐ (i) on a program, a credential that could count in it is answered in place", p.at() === there && /^Firefighter 1 could earn FIT 1 and FIT 2 in this program/.test(p.line()), [p.at(), p.line()]);
  p.w.close();
  p = await fire(ON);
  await p.ask("I have a zebra card and want to stay at norco"); await p.settle(); await p.settle();
  check("⭐ (i) where no program holds its course, the credential's own page opens", p.at() === "#cpl-pathways/college/Norco%20College/credential/Zebra%20Card", [p.at(), p.line()]);
  const own = p.at(), steps = p.w.history.length;
  await p.ask("I have a zebra card"); await p.settle(); await p.settle();
  check("(i) said again there, it is answered in place", p.at() === own && p.w.history.length === steps, [p.at(), p.w.history.length, steps, p.line()]);
  p.w.close();
  p = await fire("#cpl-pathways/search/firefighter%201");
  await p.ask("I also have a zebra card"); await p.settle(); await p.settle();
  check("⭐ (i) with no college named, the credential's page for the whole state opens, and her line offers no second way to it", p.at() === "#cpl-pathways/credential/Zebra%20Card" && !/See where/.test(p.line()), [p.at(), p.line()]);
  await p.ask("I also have something nobody lists"); await p.settle(); await p.settle();
  check("(i) words that name no credential leave the page alone", p.at() === "#cpl-pathways/credential/Zebra%20Card", p.at());
  p.w.close();
  let land; p = await fire(ON, new Promise((r) => { land = r; }));
  await p.ask(SAID); await p.press("CPL Pathways"); const home = p.at(); land(); await p.settle(); await p.settle();
  check("⭐ (i) a reader who has moved on by the time the lists are read stays put", p.at() === home && !/record/.test(home), [home, p.at()]);
  p.w.close();

  let bad = 0;
  for (const [n, ok, why] of results) { if (!ok) bad++; console.log((ok ? "PASS  " : "FAIL  ") + n + (!ok && why !== undefined ? "  — " + JSON.stringify(why).slice(0, 700) : "")); }
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed: CPL Pathways from a student's side");
  process.exit(bad ? 1 : 0);
})().catch((e) => { results.filter((r) => !r[1]).forEach((r) => console.log("FAIL  " + r[0], r[2])); console.error(e); process.exit(1); });
