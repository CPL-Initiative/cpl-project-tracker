// The front page of CPL Pathways (Sam, 2026-12-27, on the mock: "looks beautiful! yes, matching the mock is good. I think
// we can take off the underlines on the links and just rely on the blue to indicate clickable").
//
// WHAT THIS GUARDS, each a way the page could break:
//   (a) a typed-in figure: every figure is counted from the programs, a figure says Reading only while its read is in
//       flight, and a read that never came says TBA, never zero;
//   (b) a figure that opens something else: each one opens exactly the rows it counts;
//   (c) typed pathways: one card for each family in the file of complete pathways, in its order, and each of the six stages
//       opens its own page (tests/cpl_pathways_candidates.test.js guards the rule that fills the file);
//   (d) a search that loses the words or the college, or that matches inside a word ("iron" in Environmental);
//   (e) View as College: the college comes first, and a press without one says so and stays;
//   (f) a remembered or a sent search: nothing is stored, and no request holds the words typed;
//   (g) a reviewer's figures on the public page;
//   (h) the stories: the file's own, the first two photos alone fetched, Pause photos, one still photo for a reader who
//       asks for less motion, and a page that stands without them;
//   (i) Back, the side menu's press and another tab: each opens the general view fresh;
//   (j) late or missing files: the page stands on its own files, and without them the tab opens on its List;
//   (k) the link rule, the shared header, tokens in place of raw hex, plain words, American headings;
//   (l) a program that opens on the other side: the visit's side holds from a List, an address and a stackable program;
//   (m) a header squeezed by a panel beside the page (Ask Sierra): it takes the phone's layout from its own width, though
//       the window is wide.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_front.test.js`).
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const txt = V.txt, FILES = ["cpl_pathways_frame.js", "cpl_pathways_front.js", "cpl_pathways_guide.js"];
const COUNTS = "programs where CPL counts", ALL = /^programs at /, ADOPT = "programs with CPL to adopt";
const above0 = (k) => V.ROWS.filter((r) => r[k] > 0).length;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const F0 = (p) => p.w.CPL_PATHWAYS_FRONT;
(async () => {
  // ── (q) the visit's first question (Sam, 2026-12-31: "require users to select Student or College/Partner") ──
  let q = await V.open({ unasked: true });
  const asks = () => [...q.door().querySelectorAll(".cplpf-side")].filter(q.shown).map((b) => txt(b.querySelector("b"))).join();
  check("⭐ (q) the front page asks who is reading, and nothing else shows until one is pressed", asks() === "Student,College,Partner" && !q.shown(q.root.querySelector(".cplpf-front")) && !q.find("Search") && !q.shown(q.root.querySelector(".cplpf-as")));
  await q.side("Partner");
  check("⭐ (q) a partner gets four cards of their own, and reads the college's pages", asks() === "" && [...q.root.querySelectorAll(".cplpf-kinds h3")].filter(q.shown).length === F0(q).PARTNERS.length && q.w.CPL_PATHWAYS_FRAME.say.view === "college" && q.find("Partner").getAttribute("aria-pressed") === "true" && q.find("College").getAttribute("aria-pressed") === "false");
  check("(q) each word of a card opens something: a view of this tab, or a page that is on the site", F0(q).PARTNERS.every((k) => k[1].every((x) => typeof x[1] === "string" ? fs.existsSync(x[1] + "index.html") : x[1] && x[1].college === "")));
  await q.press("Certifications with no CPL yet");
  check("(q) Certifications with no CPL yet is that list", /^#cpl-pathways\/credentials/.test(q.at()), q.at());
  await q.back(); await q.press("Student");
  check("⭐ (q) View as goes back to the student's page, with no partner's card", !q.shown(q.root.querySelector(".cplpf-kinds")) && q.w.getComputedStyle(q.root.querySelector(".cplpf-kinds")).display === "none" && q.w.CPL_PATHWAYS_FRAME.say.partner === false);
  check("(q) the choice is in memory alone", !Object.keys(q.local).length && !Object.keys(q.per).length);
  q.w.close();

  // ── (a) the figures ──
  let p = await V.open({ hold: true, slowFamilies: true });
  const front = p.root.querySelector(".cplpf-front");
  const waits = () => [...front.querySelectorAll(".cplpf-wait")].map(txt);
  check("⭐ (a) the bare address opens the front page, on every college", front && p.title() === "CPL Pathways" && p.door().querySelector("select").value === "" && !p.root.querySelector("#cplpw-list"));
  check("(a) while the list is read, each figure and each pathway says Reading, and no figure shows a number", waits().length === 6 && waits().every((t) => t === "Reading") && !front.querySelector(".cplpf-fig"), waits());
  await p.type(p.door().querySelector("input"), "weld");
  await p.landFamilies();
  check("(a) the featured programs come from a file of their own, so they stand while the list is still read", waits().length === 3 && p.root.querySelectorAll(".cplpf-ways > li").length === V.FAMILIES.families.length, waits());
  await p.land();
  const seen = () => front.querySelector(".cplpf-figs").textContent.replace(/\s+/g, " ").trim();
  check("⭐ (a) counted from the programs once they land", txt(p.figure(COUNTS)) === String(above0(5)) && txt(p.figure(ALL)) === String(V.ROWS.length) && txt(p.figure("colleges")) === String(V.COLLEGES.length), seen());
  check("(a) nothing still says Reading", !waits().length, waits());
  check("(a) the colleges counted are those with programs read, never the whole roster", !!p.figure("programs at 5 colleges") && p.door().querySelectorAll("select option").length > 100);
  check("⭐ (a) the page took its rows where it stood: the words typed meanwhile are still there", p.root.querySelector(".cplpf-front") === front && p.door().querySelector("input").value === "weld");
  p.w.close();
  p = await V.open({ down: true });
  const said = txt(p.root.querySelector(".cplpf-front"));
  check("⭐ (a) a read that never came says TBA and why, never a zero and never Reading", ["TBA", "TBA", "TBA"].join() === [COUNTS, ALL, "colleges"].map((l) => txt(p.figure(l))).join() && /The programs did not load\. Reload to try again\./.test(said) && !/Reading/.test(said), said.slice(-400));
  check("(a) a figure with nothing behind it is no button", [COUNTS, ALL, "colleges"].every((l) => p.figure(l).tagName !== "BUTTON"));
  p.w.close();
  p = await V.open({ hold: true, down: true });
  const looks = () => [COUNTS, ALL, "colleges"].map((l) => txt(p.figure(l)) + " " + p.figure(l).className).join();
  check("(a) a read that fails later still says Reading first", looks() === "Reading cplpf-wait,Reading cplpf-wait,Reading cplpf-wait", looks());
  await p.land();
  check("⭐ (a) and then TBA stands in the figure's own size, not the waiting word's", looks() === "TBA cplpf-fig,TBA cplpf-fig,TBA cplpf-fig", looks());
  p.w.close();
  p = await V.open({ table: true });
  check("⭐ (a) with no published list the programs stand at once, and a counted figure says Reading until its counts land", txt(p.figure(ALL)) === "12" && txt(p.figure(COUNTS)) === "Reading", [txt(p.figure(ALL)), txt(p.figure(COUNTS))]);
  await p.land();
  check("(a) then it counts", txt(p.figure(COUNTS)) === String(above0(5)), txt(p.figure(COUNTS)));
  p.w.close();
  p = await V.open({ table: "uncounted" });
  check("⭐ (a) counts that never come read TBA beside the programs that did", txt(p.figure(ALL)) === "12" && txt(p.figure(COUNTS)) === "TBA", [txt(p.figure(ALL)), txt(p.figure(COUNTS))]);
  p.w.close();

  // ── (b) a figure opens what it counts ──
  p = await V.open();
  const trail = () => [...p.root.querySelectorAll(".cplpf-trail li")].map(txt).join(", ");
  for (const [label, at, n] of [[COUNTS, "#cpl-pathways/programs/here", above0(5)], [ALL, "#cpl-pathways/programs", V.ROWS.length], ["colleges", "#cpl-pathways/colleges", V.COLLEGES.length]]) {
    p.figure(label).click(); await p.settle();
    check("⭐ (b) " + label + ": its own address, and as many rows as the figure says", p.at() === at && p.rows().length === n, [p.at(), p.rows().length, n]);
    check("(b) and the trail names that list", trail() === "CPL Pathways, " + { [COUNTS]: "Programs where CPL counts", [ALL]: "Every program", colleges: "Every college" }[label], trail());
    if (label === "colleges") {   // the spreadsheet named each college twice (2026-12-29)
      const files = []; p.w.URL.createObjectURL = (b) => { files.push(b); return "blob:x"; }; p.w.URL.revokeObjectURL = () => {};
      await p.press(/^Download CSV \(/);
      const sheet = files.length ? await new Promise((yes) => { const r = new p.w.FileReader(); r.onload = () => yes(r.result); r.readAsText(files[0]); }) : "";
      check("(b) and its spreadsheet names each college once", /^College,Programs,CPL here,/.test(sheet) && sheet.trim().split("\r\n").length === n + 1, sheet.slice(0, 160));
    }
    await p.back();
  }
  p.figure(ALL).click(); await p.settle();
  await p.press(/^Credentials \(/);
  check("⭐ (b) and still names it when another list is opened from there", trail() === "CPL Pathways, Every credential" && p.at() === "#cpl-pathways/credentials", [trail(), p.at()]);
  await p.press("CPL Pathways");
  await p.press("College");
  check("(b) as a college, the programs it could add to come first", txt(p.figure(ADOPT)) === String(above0(6)) && p.root.querySelector(".cplpf-figs").firstChild.contains(p.figure(ADOPT)));
  p.figure(ADOPT).click(); await p.settle();
  check("⭐ (b) and that figure opens them", p.at() === "#cpl-pathways/programs/adopt" && p.rows().length === above0(6), [p.at(), p.rows()]);
  p.w.close();

  // ── (c) from high school to a career ──
  p = await V.open();
  const ways = () => [...p.root.querySelectorAll(".cplpf-ways > li")], six = (li) => [...li.querySelectorAll("ol > li > button")];
  const cards = () => ways().map((li) => txt(li.querySelector("button")) + " | " + txt(li.querySelector("p")));
  const heading = () => [...p.root.querySelectorAll(".cplpf-front > h3")].filter((h) => /^Featured programs/.test(txt(h)))[0];
  check("⭐ (c) one card for each family of complete pathways, in the file's order", cards().join("\n") === ["Field Ironworkers | Cerritos College, to a bachelor\u2019s degree", "Automotive Technology | Santa Ana College, to a bachelor\u2019s degree", "Construction Technology | Norco College, to a bachelor\u2019s degree by transfer"].join("\n"), cards());
  check("⭐ (c) under the words Sam gave", txt(heading()) === "Featured programs showing all stages, from high school to Bachelor\u2019s and Career" && p.shown(heading()), txt(heading()));
  const NAMES = ["High school", "Adult school", "Certificate", "Associate degree", "Bachelor\u2019s degree", "Career"];
  check("⭐ (c) each card holds the six stages, high school first", ways().slice(0, 2).every((li) => same(six(li).map(txt), NAMES)), ways().map((li) => six(li).map(txt)));
  check("⭐ (c) a bachelor's degree a university gives is named by transfer", same(six(ways()[2]).map(txt), NAMES.map((n, i) => (i === 4 ? "Bachelor\u2019s by transfer" : n))), six(ways()[2]).map(txt));
  const said3 = ways().flatMap(six).map((b) => b.getAttribute("aria-label"));
  check("(c) each stage's name tells its program and its college, and starts with the word shown", new Set(said3).size === 18 && ways().flatMap(six).every((b) => b.getAttribute("aria-label").startsWith(txt(b) + ", ")) && said3[7] === "Adult school, Automotive Technology at Santa Ana College", said3);
  const src = fs.readFileSync("cpl_pathways_front.js", "utf8"), code = src.replace(/\/\*[^]*?\*\/|^\s*\/\/.*$/gm, "");
  const names = p.w.CPL_COLLEGE_SHORT.map((r) => r.canonical);
  check("⭐ (c) no college and no program is typed in the file", !names.some((n) => code.includes(n)) && !/Aviation|Occupational Therapy|Automotive|Emergency|Hospitality|Field Ironworkers|42158/.test(code));
  await p.press("College"); await p.press("Student");
  check("(c) the file is read once, however often the page is drawn", p.asked.filter((a) => /cpl_pathways_families\.json/.test(a.url)).length === 1 && ways().length === 3);
  await p.press("Field Ironworkers");
  const stops = () => [...p.root.querySelectorAll(".cplpy-path b")].map(txt).join();
  check("⭐ (c) the pathway a person drew opens whole, at its degree's address", p.at() === "#cpl-pathways/college/Cerritos%20College/record/42158/public" && stops() === "Before college,Apprenticeship,Associate degree,Bachelor\u2019s degree,Career", [p.at(), stops()]);
  await p.back();
  check("⭐ (c) and Back returns to the front page it was pressed on", p.at() === "#cpl-pathways" && p.title() === "CPL Pathways", [p.at(), p.title()]);
  await p.press("Automotive Technology");
  check("(c) any other opens its own program", p.at() === "#cpl-pathways/college/Santa%20Ana%20College/record/04207/public", p.at());
  await p.back();
  // Every stage of every card, by its own press: the address it opens is the one the file gives.
  const wrong = [];
  for (const [i, f] of V.FAMILIES.families.entries()) for (const [j, stage] of ["high_school", "adult_school", "certificate", "associate", "bachelor", "career"].entries()) {
    const to = f.stages[stage], want = "#cpl-pathways/college/" + encodeURIComponent(f.college) + (to.cred ? "/credential/" + encodeURIComponent(to.cred) : "/record/" + to.control + (to.at ? "/" + to.at : "") + "/public");
    six(ways()[i])[j].click(); await p.settle();
    if (p.at() !== want) wrong.push([f.title, stage, p.at(), want]);
    await p.back();
  }
  check("⭐ (c) each stage opens its own page: a program, a stop of its pathway, or a credential", !wrong.length, wrong);
  p.w.close();
  p = await V.open({ families: "down" });
  check("⭐ (c) without the file the row and its heading are away, and the page stands", !ways().length && !p.shown(heading()) && !p.shown(p.root.querySelector(".cplpf-ways")) && txt(p.figure(ALL)) === String(V.ROWS.length) && !p.errors.length, p.errors);
  p.w.close();

  // ── (d) a search ──
  p = await V.open();
  let page = p.root.querySelector(".cplpf-front"), box = p.door().querySelector("input"), sel = p.door().querySelector("select");
  const found = () => p.ways(p.root.querySelector(".cplps > .cplpf-box"));   // the rows of a search (tests/cpl_pathways_search.test.js guards the rest of it)
  const find = (words, college) => p.look(words, college || "");
  await find("ironworker");
  check("⭐ (d) the words open the search, on every college's pathways that name the work, the most credit first", p.at() === "#cpl-pathways/search/ironworker" && found().join("|") === "Field Ironworkers|Construction Technology|Ironworker Safety", [p.at(), found()]);
  check("(d) its title is the search, its line counts the colleges in the rows", p.title() === "Ironworker" && p.lead() === "2 colleges offer it. CPL counts at both.", p.lead());
  await p.back();
  check("⭐ (i) Back returns to the front page, its box empty again (Sam, 2026-12-31)", p.at() === "#cpl-pathways" && p.root.querySelector(".cplpf-front") === page && box.value === "", box.value);
  await find("iron");
  check("⭐ (d) a start of a word finds it, and never the middle of another", found().includes("Ironworker Safety") && !p.ways().includes("Environmental Science"), p.ways());
  await p.back(); await find("welding", "Norco College");
  check("⭐ (d) the college goes with the words", p.at() === "#cpl-pathways/college/Norco%20College/search/welding" && found().join() === "Management for Welding Shops", [p.at(), found()]);
  await p.back(); await find("", "Norco College");
  check("(d) a college alone opens its page, its programs counted", p.at() === "#cpl-pathways/college/Norco%20College" && p.title() === "Norco College" && p.lead().startsWith(V.ROWS.filter((r) => r[0] === 1).length + " programs.") && !!p.root.querySelector(".cplpc"), [p.at(), p.title(), p.lead()]);
  await p.back(); await find("", "");
  check("(d) nothing typed opens every program", p.at() === "#cpl-pathways/programs" && p.rows().length === V.ROWS.length);
  await p.back(); await find("osha 30");
  check("⭐ (d) a credential is found by its name where no program has it", p.at() === "#cpl-pathways/search/osha%2030" && p.ways(p.part("Credentials that earn CPL")).join() === "OSHA 30", [p.at(), p.ways()]);
  await p.back(); await find("zither repair");
  check("(d) words nothing carries say so, and offer the way on", /No program is named \u201czither repair\u201d/.test(txt(p.root)) && !!p.find("See all programs"), p.at());
  await p.back();
  // ── (f) nothing stored, nothing sent ──
  check("⭐ (f) nothing is stored", !Object.keys(p.local).length && !Object.keys(p.per).length, [p.local, p.per]);
  check("⭐ (f) no request holds the words typed, and none writes", !p.asked.some((a) => /iron|welding|osha|zither/i.test(decodeURIComponent(a.url + a.body)) || a.method !== "GET"), p.asked.map((a) => a.url).filter((u) => /iron|weld|osha/i.test(u)));
  p.w.close();
  p = await V.open();
  check("(f) a new visit starts empty, on every college", [...p.door().querySelectorAll("input")].every((i) => i.value === "") && p.root.querySelector(".cplpf-door select").value === "");

  // ── (e) as a college ──
  page = p.root.querySelector(".cplpf-front"); box = p.door().querySelector("input"); sel = p.door().querySelector("select");
  check("(e) a student may search every college", txt(sel.options[0]) === "Every college");
  box.value = "nursing";
  await p.press("College");
  check("⭐ (e) a college is asked for its name, and the words typed stay", txt(sel.options[0]) === "Choose your college" && box.value === "nursing", txt(sel.options[0]));
  check("(e) View as says which, with no color alone", p.find("College").getAttribute("aria-pressed") === "true" && p.find("Student").getAttribute("aria-pressed") === "false");
  box.value = "";
  await p.press("Search");
  const note = p.door().querySelector("#cplpf-ask-say");
  check("⭐ (e) without a college it says so, stays, and puts the keyboard on the list of colleges", p.at() === "#cpl-pathways" && txt(note) === "Choose your college first." && p.w.document.activeElement === sel && sel.getAttribute("aria-describedby") === note.id, [p.at(), txt(note)]);
  await p.choose(sel, "Cerritos College");
  check("(e) choosing one takes the note away", txt(note) === "" && !sel.hasAttribute("aria-invalid"));
  await p.press("Search");
  check("(e) then it opens the college's page", p.at() === "#cpl-pathways/college/Cerritos%20College", p.at());

  // ── (i) Back, the side menu, another tab ──
  await p.back();
  check("⭐ (i) Back clears the college and keeps the side picked", p.at() === "#cpl-pathways" && sel.value === "" && p.find("College").getAttribute("aria-pressed") === "true", sel.value);
  await p.choose(sel, "Cerritos College"); await p.press("Search"); await p.menu();
  check("⭐ (i) the side menu's press on the open tab opens the front page", p.at() === "#cpl-pathways" && p.title() === "CPL Pathways" && !!p.root.querySelector(".cplpf-front"), [p.at(), p.title()]);
  await p.choose(sel, "Cerritos College"); await p.press("Search");
  p.w.CPL_SESSION.stashReturnTab("cpl-pathways");
  check("(i) a sign-in link returns to the view on screen", JSON.parse(p.local.cpl_sb_return_tab).tab === "cpl-pathways/college/Cerritos%20College", p.local.cpl_sb_return_tab);
  await p.leave("exhibits"); await p.menu();
  check("⭐ (i) a reader back from another tab starts fresh on the front page", p.title() === "CPL Pathways" && !!p.root.querySelector(".cplpf-front") && p.at() === "#cpl-pathways" && sel.value === "", [p.at(), p.title(), sel.value]);
  check("(a) the page threw nothing", !p.errors.length, p.errors);
  p.w.close();

  // A press that opens a list under another title is a step of its own; a change inside a list rewrites the step in hand.
  p = await V.open();
  const LISTED = /^See (all 2 programs|as a list)$/;   // one program found has nothing to count
  await p.look("Welding"); await p.press(LISTED);
  let was = [p.at(), p.title(), p.rows().join()].join(" ");
  const back = async () => { await p.back(); return [p.at(), p.title(), p.rows().join()].join(" "); };
  await p.press("See all programs");
  check("(i) a search's list opens every program", p.at() === "#cpl-pathways/programs" && p.rows().length === V.ROWS.length, p.at());
  let now = await back();
  check("⭐ (i) and Back from there is the search's list again, not the page before it", now === was, [now, was]);
  await p.back(); await p.back();
  check("(i) then the search, then the front page", p.at() === "#cpl-pathways", p.at());
  await p.choose(p.root.querySelector(".cplpf-door select"), "Cerritos College"); await p.look("Welding"); await p.press(LISTED);
  was = [p.at(), p.title(), p.rows().join()].join(" ");
  for (const [words, name, opens] of [["All of Cerritos College", "the link beside the switch", "/programs"], ["Cerritos College", "the trail", ""]]) {
    await p.press(words);
    const there = p.at();
    now = await back();
    check("⭐ (i) the same at a college, by " + name, there === "#cpl-pathways/college/Cerritos%20College" + opens && now === was, [there, now, was]);
  }
  await p.press(/^Credentials/);
  const creds = p.at();
  await p.back();
  check("(i) programs to credentials is one list, so Back leaves it for the search", /\/search\/Welding\/credentials$/.test(creds) && p.at() === "#cpl-pathways/college/Cerritos%20College/search/Welding" && found().join() === "Welding", [creds, p.at()]);
  const lens = () => txt(p.root.querySelector('.cplpw-lens [aria-pressed="true"]'));
  await p.press(LISTED); await p.press(/^Credentials/);
  const then = lens();
  p.w.location.hash = creds.replace(/credentials$/, "programs"); await V.tick(20); await p.settle();
  check("⭐ (i) an address that names the programs shows them, whichever list was on screen", /^Credentials/.test(then) && /^Programs/.test(lens()) && p.rows().join() === "Welding", [then, lens(), p.at()]);
  await p.press("All of Cerritos College"); await p.press(/^Credentials/); await p.press("CPL Pathways"); await p.back();
  check("(i) and Back to a college's credentials is its credentials", /\/college\/Cerritos%20College\/credentials$/.test(p.at()) && /^Credentials/.test(lens()), [p.at(), lens()]);
  p.w.close();

  // A link inside a page (a stackable program's name) carries its own address, and the page leaves it alone. A browser
  // moves the address at the press and tells the page after the page's own 0 ms timers; jsdom tells it before them, so
  // the press here keeps the browser's order, measured in Chromium on 2026-12-27.
  const PROGRAM = "#cpl-pathways/college/Cerritos%20College/record/";
  p = await V.open({ hash: PROGRAM + "42158" });
  const stack = p.root.querySelector("a.st"), leads = stack && stack.getAttribute("href");
  if (stack) {
    stack.addEventListener("click", (e) => { e.preventDefault(); p.w.history.pushState(null, "", leads); p.w.setTimeout(() => p.w.dispatchEvent(new p.w.Event("hashchange")), 6); });
    stack.click();
  }
  await V.tick(20); await p.settle();
  check("⭐ (i) a stackable program's link opens the program it names", leads === PROGRAM + "41001" && p.at() === leads && /Welding/.test(txt(p.root.querySelector(".cplpf-trail"))), [leads, p.at(), txt(p.root.querySelector(".cplpf-trail"))]);
  await p.back();
  check("(i) and Back is the program it was pressed on", p.at() === PROGRAM + "42158", p.at());
  p.w.close();

  // ── (g) a reviewer's part ──
  p = await V.open();
  check("⭐ (g) signed out: no record check on the front page, and none among the List's filters", !/Catalog check|low confidence|confirmed/i.test(txt(p.root.querySelector(".cplpf-front"))));
  await p.press("Search");
  check("(g) a student's List has no Low confidence and no Fails a check, and nobody's has Confirmed", !/Confirmed|Low confidence|Fails a check/.test(txt(p.root.querySelector("#cplpwl-filters"))));
  p.w.close();
  const lowOne = (l) => { l.low = [[2, 62, [0]]]; l.flags = ["Few of its courses match."]; return l; };
  p = await V.open({ reviewer: true, list: lowOne });
  page = p.root.querySelector(".cplpf-front");
  const heads = () => [...page.querySelectorAll("h3")].filter(p.shown).map(txt), CHECKS = "Catalog checks, for signed-in reviewers";
  check("⭐ (g) a reviewer who reads as a student sees no check (Sam, 2026-12-31: \"not the sections on low confidence and gaps showing to students\")", !heads().includes(CHECKS) && !p.figure("programs with low confidence"), heads());
  await p.press("Partner");
  check("⭐ (g) nor as a partner", !heads().includes(CHECKS) && !p.figure("programs with low confidence"), heads());
  await p.press("College");
  check("⭐ (g) as a college: the record checks, last on the page", heads()[heads().length - 1] === CHECKS && txt(p.figure("programs with low confidence")) === "1", heads());
  p.figure("programs with low confidence").click(); await p.settle();
  check("(g) the figure opens the programs it counts", p.at() === "#cpl-pathways/programs/low" && p.rows().join() === "Ironworker Safety", [p.at(), p.rows()]);
  await p.back();
  p.who.current = null; p.w.dispatchEvent(new p.w.CustomEvent("cpl-session-changed")); await p.settle();
  check("⭐ (g) signing out takes them away", !/Catalog checks/.test(txt(p.root)));
  p.w.close();

  // ── (h) the stories ──
  p = await V.open();
  const S = p.w.CPL_STORY_HERO.parse(V.STORIES), slides = [...p.root.querySelectorAll(".shh-slide")], band = p.root.querySelector(".cplpf-band");
  const loaded = slides.filter((s) => [...s.querySelectorAll("img")].some((i) => i.getAttribute("src"))).length;
  check("⭐ (h) every public story in the file, the first in its order", slides.length === S.length && S.length > 1 && txt(band).includes(S[0].name), [slides.length, S.length]);
  check("⭐ (h) only the photo showing and the next are fetched", loaded === 2, loaded);
  check("(h) the page's title stands in the story's header, the one heading of its level", band.querySelectorAll("h2").length === 1 && txt(band.querySelector("h2")) === "CPL Pathways");
  const running = () => p.timers.filter((t) => t.on && t.ms === p.w.CPL_STORY_HERO.MS).length;
  check("(h) the stories turn while the header is on screen", running() === 1, running());
  await p.press("Pause photos");
  check("⭐ (h) Pause photos stops them and offers Play photos", running() === 0 && !!p.find("Play photos"));
  await p.look("Welding");
  check("(h) the story leaves with the front page, and the title comes with the header", !p.root.querySelector(".shh") && p.title() === "Welding");
  p.w.close();
  p = await V.open({ still: true });
  check("⭐ (h) a reader who asks for less motion gets one still photo, with nothing to pause", p.root.querySelectorAll(".shh-slide.on").length === 1 && running() === 0 && !p.find("Pause photos"), [p.root.querySelectorAll(".shh-slide.on").length, running(), !!p.find("Pause photos")]);
  p.w.close();
  p = await V.open({ stories: false });
  check("⭐ (h) without the story file the page stands, title and all", p.title() === "CPL Pathways" && !p.root.querySelector(".shh") && /no-story/.test(p.root.querySelector(".cplpf-band").className) && txt(p.figure(ALL)) === "12" && !p.errors.length, p.errors);
  p.w.close();

  // ── (j) the files arrive one at a time ──
  p = await V.open({ loader: "late" });
  const first = p.queue.map((q) => q.src);
  check("(j) the tab asks for the two views' files ahead of the List's", FILES.every((f) => first.includes(f)) && !first.some((f) => /commons_list|_data\.js/.test(f)), first);
  for (const f of FILES.slice().reverse()) await p.next(f);   // in any order: the network gives none
  check("⭐ (j) the front page stands on its own three files, its figures counted, before any file of the List's", p.title() === "CPL Pathways" && txt(p.figure(ALL)) === "12" && !p.w.CPL_COMMONS_LIST && !p.w.CPL_BACCALAUREATES);
  p.figure(COUNTS).click(); await p.settle();
  check("(j) a press before the List's files land says it is reading", /Reading the programs/.test(txt(p.root.querySelector(".cplpw"))) && p.at() === "#cpl-pathways/programs/here", [p.at(), txt(p.root)]);
  while (p.queue.length) await p.next();
  check("⭐ (j) and opens the rows once they do", p.rows().length === above0(5) && p.at() === "#cpl-pathways/programs/here", [p.at(), p.rows()]);
  p.w.close();
  // The front page is up, the table's read has failed, and the saved copy of the records is still on its way.
  for (const [what, at, open] of [
    ["a course's address", "#cpl-pathways/college/Cerritos%20College/record/42158/course/IWAP%2040.63/public", () => !!p.root.querySelector(".cplpy-sheet") && !!p.root.querySelector(".cplpyc-side")],
    ["a bachelor's pathway's address", "#cpl-pathways/pathway/0948-rio-hondo-automotive-technology", () => /Automotive Technology/.test(txt(p.root.querySelector(".cplpw-path")))]]) {
    p = await V.open({ loader: "late", down: true });
    for (const f of FILES) await p.next(f);
    const front = p.title() === "CPL Pathways";
    p.w.location.hash = at; await V.tick(20); await p.settle();
    const early = open();
    while (p.queue.length) await p.next();
    check("⭐ (j) " + what + ", asked for before the saved copy lands, opens once it does", front && !early && open() && p.at() === at && !p.errors.length, [front, early, p.at(), txt(p.root).slice(0, 160), p.errors]);
    p.w.close();
  }
  p = await V.open({ loader: "none" });
  while (p.queue.length) await p.next();
  check("⭐ (j) where the two views' files never load, the tab opens on its List, as it did", txt(p.root.querySelector(".cplpw-h")) === "Every college, every program" && p.rows().length === 12 && p.at() === "#cpl-pathways" && !p.errors.length, [txt(p.root).slice(0, 200), p.errors]);
  p.w.close();

  // ── (l) the side a program opens on ──
  const ON = (q) => [q.at(), txt(q.root.querySelector(".cplpf-as [aria-pressed=true]"))];
  const arriveLate = async (hash) => { const q = await V.open({ hash, loader: "late" }); while (q.queue.length) await q.next(); return q; };
  p = await arriveLate("#cpl-pathways/programs");
  await p.press("Apprenticeship: Field Ironworkers");
  check("⭐ (l) a visit that starts on a List opens a program on the student's side, though the views' files landed after it", same(ON(p), ["#cpl-pathways/college/Cerritos%20College/record/42158/public", "Student"]), ON(p));
  const step = () => [...p.root.querySelectorAll(".cplpw-rstack a")].find((a) => txt(a) === "Welding");
  check("⭐ (l) a stackable program's link keeps the student's side", step() && step().getAttribute("href") === "#cpl-pathways/college/Cerritos%20College/record/41001/public", step() && step().getAttribute("href"));
  await p.press("College");
  check("⭐ (l) and the college's side, once that is the one on screen", ON(p)[0] === "#cpl-pathways/college/Cerritos%20College/record/42158" && step().getAttribute("href") === "#cpl-pathways/college/Cerritos%20College/record/41001", [ON(p), step() && step().getAttribute("href")]);
  await p.press("CPL Pathways");
  check("(l) one choice for the visit: the front page is viewed as that side too", p.find("College").getAttribute("aria-pressed") === "true" && p.find("Student").getAttribute("aria-pressed") === "false");
  p.w.close();
  p = await arriveLate("#cpl-pathways/college/Cerritos%20College/record/42158");
  check("⭐ (l) a link to a program's college side opens there", same(ON(p), ["#cpl-pathways/college/Cerritos%20College/record/42158", "College"]), ON(p));
  check("(l) and Sierra stands beside it, her box and nothing to read", /^Ask Sierra ?Hide ?Ask$/.test(txt(p.root.querySelector(".cplpf-guide"))), txt(p.root.querySelector(".cplpf-guide")));
  await p.press("CPL Pathways");
  check("(l) and the visit stays on that side", p.find("College").getAttribute("aria-pressed") === "true");
  await p.choose(p.root.querySelector(".cplpf-door select"), "Cerritos College");
  await p.press("Search"); await p.press("Apprenticeship: Field Ironworkers");
  check("⭐ (l) so the next program opens on it", ON(p)[1] === "College", ON(p));
  p.w.close();
  p = await arriveLate("#cpl-pathways/college/Cerritos%20College/record/42158/public");
  check("⭐ (l) a link to the student's side opens there", same(ON(p), ["#cpl-pathways/college/Cerritos%20College/record/42158/public", "Student"]), ON(p));
  check("(l) none of them threw", !p.errors.length, p.errors);
  p.w.close();

  // ── (m) the header beside a panel ──
  p = await V.open();
  const heroCss = p.w.document.getElementById("cplpf-hero-css").textContent, frameCss = p.w.CPL_PATHWAYS_FRAME.CSS, BANDS = "#tab-cpl-pathways .cplpf-band";
  // Every block of this at-rule, whole: from its first brace to the one that closes it.
  const blocks = (css, rule) => { const out = []; for (let i = css.indexOf(rule); i >= 0; i = css.indexOf(rule, i + 1)) { let d = 0, j = css.indexOf("{", i); const from = j + 1; do { d += css[j] === "{" ? 1 : css[j] === "}" ? -1 : 0; j++; } while (d && j < css.length); out.push(css.slice(from, j - 1).trim()); } return out; };
  const phone = blocks(heroCss, "@media (max-width:760px)")[0], squeezed = blocks(heroCss, "@container cplpfb (max-width:640px)");
  check("⭐ (m) the shared header's phone layout is measured on the header too, sizes and all", /\.shh-sig\{grid-area:photo/.test(phone) && squeezed.length === 1 && squeezed[0] === phone.replace(/(\d)vw/g, "$1cqi") && !/\dvw/.test(squeezed[0]), squeezed);
  check("(m) and so is this page's own part of it", blocks(frameCss, "@media (max-width:760px)")[0] === blocks(frameCss, "@container cplpfb (max-width:640px)")[0] && /container:cplpfb \/ inline-size/.test(frameCss.split("\n").find((l) => l.startsWith(BANDS + " {"))));
  const inside = blocks(frameCss, "@container cplpfb").join("\n").match(/[^{}]+(?=\{)/g).join(",").split(",").map((x) => x.trim());
  check("⭐ (m) every rule in it styles a part of the header, since a box cannot follow its own width", inside.length > 8 && inside.every((x) => x.startsWith(BANDS) && /^[.\w-]*\s+\S/.test(x.slice(BANDS.length))), inside.filter((x) => !/^[.\w-]*\s+\S/.test(x.slice(BANDS.length))));
  check("(m) the story's words let go of the photo's curve there", /\.sh-hugging \{ width:42% !important; margin-right:0 !important; \}/.test(frameCss));
  p.w.close();

  // ── (k) the look ──
  p = await V.open({ reviewer: true });
  const css = p.w.CPL_PATHWAYS_FRAME.CSS, rule = (s) => (css.split("\n").find((l) => l.startsWith(s + " {")) || "");
  const WORD = "#tab-cpl-pathways .cplpf-word";
  check("⭐ (k) a link is blue with no underline at rest", /color:var\(--cobalt\)/.test(rule(WORD)) && /text-decoration:none/.test(rule(WORD)), rule(WORD));
  check("⭐ (k) the underline returns on hover and on keyboard focus", /text-decoration:underline/.test(rule(WORD + ":hover, " + WORD + ":focus-visible")));
  check("(k) a link inside a sentence, and on the header, is weight 600", /font-weight:600/.test(rule("#tab-cpl-pathways p .cplpf-word")) && /font-weight:600/.test(rule("#tab-cpl-pathways .cplpf-band .cplpf-word, #tab-cpl-pathways .cplpf-band .cplpf-word[aria-pressed=true]")));
  const link = p.w.document.getElementById("cplpf-band-css");
  check("⭐ (k) the header is the public header standard, from its own file", /\bcpl-band\b/.test(p.root.querySelector(".cplpf-band").className) && link && /^library\/public_band\.css/.test(link.getAttribute("href")) && fs.existsSync("library/public_band.css"));
  const bandOf = () => p.root.querySelector(".cplpf-band").className, shaded = () => /\bcpl-band-words\b/.test(bandOf());
  check("(k) the story's header stands on the light as the funding page's does", !shaded(), bandOf());
  await p.press("Guided choices");
  const guideShade = shaded();
  await p.press("CPL Pathways"); await p.look("Welding");
  check("⭐ (k) and where a line of words crosses the light on the header's floor, the standard's shade lies under it", guideShade && shaded(), bandOf());
  await p.press("CPL Pathways");
  const all = FILES.map((f) => fs.readFileSync(f, "utf8"));
  check("(k) tokens, never a raw hex", all.every((s) => !/#[0-9a-fA-F]{3,8}\b/.test(s.replace(/^\s*\/\/.*$|\/\*[^]*?\*\//gm, ""))));
  const words = txt(p.root), HEAD = /^(How|What|Where|When|Why|Who|Which)\b/;
  check("(k) plain words, never an emoji or an icon", !/\p{Extended_Pictographic}/u.test(words.replace(/[\u2192]/g, "")), words.match(/\p{Extended_Pictographic}/gu));
  check("(k) no heading opens on How, What, Where, When, Why, Who or Which", [...p.root.querySelectorAll("h1,h2,h3,h4")].every((h) => !HEAD.test(txt(h))));
  check("(k) every box and list a reader fills has its own words", [...p.root.querySelectorAll(".cplpf-front input, .cplpf-front select")].every((x) => x.closest("label") && x.closest("label").firstChild.nodeValue.trim()));
  check("(k) no page names the session tools", !/\bSky\b|COBIx/.test(words));
  check("(k) the site's file list serves all three files", FILES.every((f) => fs.readFileSync(".github/pages_allowlist.txt", "utf8").includes("publish " + f)));
  p.w.close();

  let bad = 0;
  for (const [n, ok, why] of results) { if (!ok) bad++; console.log((ok ? "PASS  " : "FAIL  ") + n + (!ok && why !== undefined ? "  — " + JSON.stringify(why).slice(0, 700) : "")); }
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed: CPL Pathways front page");
  process.exit(bad ? 1 : 0);
})().catch((e) => { results.filter((r) => !r[1]).forEach((r) => console.log("FAIL  " + r[0], r[2])); console.error(e); process.exit(1); });
