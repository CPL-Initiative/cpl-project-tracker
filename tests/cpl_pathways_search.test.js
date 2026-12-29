// A search of CPL Pathways (Sam, 2026-12-27, on the mock of the nine views: "looks beautiful! yes, matching the mock is
// good"). cpl_pathways_search.js draws it at #cpl-pathways/search/<words>, one row a pathway.
//
// WHAT THIS GUARDS, each a way a search could mislead:
//   (a) a program shown twice, or lost: every control number of the real search file is in one row and no more;
//   (b) a match inside a word ("iron" in Environmental), or work named only among the careers passed off as the program;
//   (c) a figure summed over programs that share courses, or a program nobody has counted read as zero;
//   (d) typed words that become markup;
//   (e) a dead end: no result says so in one sentence, with a next step that works;
//   (f) a search and its List that disagree, or an address that loses the way back;
//   (g) a credential typed in that leads nowhere, or that claims a program the file does not name;
//   (h) a search that loses the college or the words, stores them, or sends them;
//   (i) late or missing files, and a database out of reach, read as "nothing found";
//   (j) a general education pattern or a program out of the current catalog in the count, and a low bar left unsaid;
//   (k) a page redrawn under a reader's hand;
//   (l) the look: plain words, tokens, headings, and a control's own name.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_search.test.js`).
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
const { txt } = V;
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const at = (words, more) => "#cpl-pathways/search/" + encodeURIComponent(words) + (more || "");
const box = (p, i) => p.root.querySelectorAll(".cplps > .cplpf-box")[i];
const lines = (n) => [...n.querySelectorAll(".cplps-rows > li")].map(txt);
const CAREERS = "Pathways that name this work among their careers", CREDS = "Credentials that earn credit";

(async () => {
  // ── (a) and (b) on the real file: every program of every college, once ──
  let p = await V.open();
  const S = p.w.CPL_PATHWAYS_SEARCH, F = p.w.CPL_PATHWAYS_FRAME, FILE = JSON.parse(fs.readFileSync("kb/status/program_ladders/search.json", "utf8"));
  const AWARD = { noncredit: "Noncredit program", certificate: "Certificate of Achievement", associate: "A.S. Degree", bachelor: "Baccalaureate of Science (B.S.) Degree." };
  // A list that holds every program the file names, and one the file does not hold yet.
  const rows = []; FILE.rows.forEach((r) => r[3].forEach((s) => { if (s[1]) rows.push({ college: FILE.colleges[r[0]], control: s[1], title: s[2], award: AWARD[FILE.levels[s[0]]] || "", here: 1, adopt: 0, courses: 4 }); }));
  rows.push({ college: "Cerritos College", control: "99999", title: "A Program Loaded This Morning", award: "A.S. Degree", here: 0, adopt: 0, courses: 3 });
  const every = S.rows.gather(S.waysIn(FILE, ""), rows, () => null), once = {}; let twice = 0;
  every.forEach((w) => w.stops.forEach((s) => { if (!s.row) return; const k = s.row.college + "|" + s.row.control; if (once[k]) twice++; once[k] = true; }));
  check("⭐ (a) on the real file, each program of each college is in one row, and none is lost", !twice && Object.keys(once).length === rows.length && rows.length > 15000, [twice, Object.keys(once).length, rows.length]);
  // Two pathways of a college's own file can end in the same bachelor's degree.
  const sole = (control, title, award) => ({ college: "X", control, title, award, here: 0, adopt: 0, courses: 3 }), to = (id, title) => ({ college: "X", id, title, stops: [{ level: "certificate", control: id, title }, { level: "bachelor", control: "9", title: "Fabrication" }] });
  const both = S.rows.gather([to("1", "Welding"), to("2", "Machining")], [sole("1", "Welding", AWARD.certificate), sole("2", "Machining", AWARD.certificate), sole("9", "Fabrication", AWARD.bachelor)], () => null).map((w) => w.title + " " + w.stops.map((s) => s.control).join("+"));
  check("⭐ (a) a degree that two pathways reach is in one row, never in both", both.join() === "Welding 1+9,Machining 2", both);
  check("(a) one the file does not hold yet stands alone", every.filter((w) => w.id === "99999").length === 1 && every.length === FILE.rows.length + 1, [every.length, FILE.rows.length]);
  const ctx = (words, college) => ({ words, college: college || "", rows: rows.filter((r) => !college || r.college === college), hand: () => null, find: (w) => { const k = F.seek(w); return (r) => k.finds({ words: F.wordsOf(r.title), whole: F.wordsOf(r.college + " " + r.control) }); } });
  // The check's own reading of the titles, by a plain rule: a word that starts with ironwork.
  const iron = rows.filter((r) => /\bironwork/i.test(r.title)), got = S.found(ctx("ironworker"), FILE), names = got.named.flatMap((w) => w.stops.filter((s) => s.row && /\bironwork/i.test(s.title)).map((s) => s.control)).sort();
  check("⭐ (b) ironworker finds every ironworking program, by its own title, at each of its colleges", iron.length >= 9 && got.programs === iron.length && names.join() === iron.map((r) => r.control).sort().join() && new Set(got.named.map((w) => w.college)).size === new Set(iron.map((r) => r.college)).size, [got.programs, iron.length, [...new Set(got.named.map((w) => w.college))]]);
  const short = S.found(ctx("iron"), FILE), titles = short.named.flatMap((w) => [w.title].concat(w.stops.map((s) => s.title)));
  check("⭐ (b) iron finds them too, and never Environmental", short.programs >= iron.length && short.named.every((w) => [w.title].concat(w.stops.map((s) => s.title)).some((t) => /\biron/i.test(t))) && !titles.some((t) => /environment/i.test(t)), titles.filter((t) => !/\biron/i.test(t)).slice(0, 5));
  // The short names people type (Sam, 2026-12-29: "can i get credit for my emt for a paramedic program").
  const typedFinds = (typed, title) => F.seek(typed).finds({ words: F.wordsOf(title), whole: [] });
  const SHORT_NAMES = [["EMT", "Emergency Medical Technician"], ["cna", "Nurse Assistant Training"], ["CNA", "Nursing Assistant Fundamentals"], ["LVN", "Vocational Nursing"], ["HVAC", "Air Conditioning and Refrigeration Mechanics"], ["CPR", "Cardiopulmonary Resuscitation for Healthcare Providers"], ["EMT", "EMT Refresher"]];
  const NOT_NAMED = [["EMT", "Medical Assisting"], ["EMT", "Emergency Management"], ["RN", "Vocational Nursing"]];
  check("⭐ (b) a short name finds the title that writes it out", SHORT_NAMES.every(([w, t]) => typedFinds(w, t)), SHORT_NAMES.filter(([w, t]) => !typedFinds(w, t)));
  check("⭐ (b) and never a title that shares only some of its words", NOT_NAMED.every(([w, t]) => !typedFinds(w, t)), NOT_NAMED.filter(([w, t]) => typedFinds(w, t)));
  check("⭐ (b) no pathway is in both lists, the ones that carry the name and the ones that name the work among their careers", got.work.length > 0 && !got.work.some((w) => got.named.includes(w)) && got.work.every((w) => w.work.length && w.work.every((c) => /iron ?work/i.test(c)) && !w.stops.some((s) => /\bironwork/i.test(s.title))), got.work.map((w) => [w.title, w.work]).slice(0, 4));
  p.w.close();

  // ── (b) and (c) as a reader sees it ──
  p = await V.open({ hash: at("ironworker") });
  check("⭐ (b) one row a pathway, the most credit first, each by its own title", p.ways(box(p, 0)).join("|") === "Field Ironworkers|Construction Technology|Ironworker Safety", p.ways(box(p, 0)));
  check("(b) the title is the search, and its line counts the colleges in the rows", p.title() === "Ironworker" && p.lead() === "2 colleges offer it. Credit for prior learning already counts at both.", [p.title(), p.lead()]);
  check("⭐ (b) the pathway that names it only among its careers comes second, under its own heading, with the career that says so", p.ways(p.part(CAREERS)).join() === "Welding" && /Careers: Structural Ironworker\./.test(txt(p.part(CAREERS))), p.part(CAREERS) && txt(p.part(CAREERS)));
  const first = lines(box(p, 0));
  check("⭐ (c) a row prints one program's figure", /All 24 courses earn credit/.test(first[0]) && /3 of 12 courses earn credit/.test(first[1]), first);
  check("⭐ (c) a program nobody has counted says so, never zero", /Its courses are not counted yet/.test(first[2]) && !/\b0 of/.test(first[2]), first[2]);
  check("(c) a pathway says what it holds, and which of its programs carries the name", /Norco College\. A certificate, an associate degree and a bachelor’s degree, Ironworking Fundamentals among them\./.test(first[1]), first[1]);
  check("(c) the first row names its stops, and it alone", box(p, 0).querySelectorAll(".cplps-tags").length === 1 && [...box(p, 0).querySelectorAll("li:first-child .cplps-tags li")].map(txt).join() === "Associate degree,Bachelor’s degree, Spring 2027", [...box(p, 0).querySelectorAll(".cplps-tags li")].map(txt));
  check("(c) and carries the page's one filled button", p.root.querySelectorAll(".cplps .cplpf-go:not(.second)").length === 1 && box(p, 0).querySelector("li").contains(p.root.querySelector(".cplps .cplpf-go:not(.second)")));
  const R = S.rows, prog = (here, adopt, courses) => ({ college: "X", control: String(courses), title: "T", award: "A.S. Degree", here, adopt, courses });
  const way = (...rs) => ({ college: "X", id: "1", title: "T", name: "T", hand: null, stops: rs.map((r) => ({ level: "associate", control: r.control, title: r.title, careers: [], note: "", row: r })) });
  const w1 = way(prog(6, 0, 10), prog(5, 2, 40), prog(0, 9, 60));
  check("⭐ (c) of a pathway's programs that share courses, the figure is the longest one that counts, never a sum", R.counts(w1, "here") === 5 && R.figure(w1, "here").courses === 40 && R.counts(w1, "adopt") === 9, [R.figure(w1, "here"), R.figure(w1, "adopt")]);
  await p.press("College");
  const asCollege = lines(box(p, 0));
  check("⭐ (c) as a college, the courses that could take a credential", /3 of 24 courses could take another credential/.test(asCollege[0]) && /6 of 12 courses could take credit/.test(asCollege[1]), asCollege);
  await p.press("Student");
  // Each row opens its own pathway, and Back is the search again.
  await p.press("Construction Technology");
  check("⭐ (f) a row opens the program its figure counts, and the trail keeps the search", p.at() === "#cpl-pathways/college/Norco%20College/record/50002/public" && p.trail() === "CPL Pathways / Ironworker / Norco College / Construction Technology", [p.at(), p.trail()]);
  await p.press("Ironworker");
  check("(f) the search on the trail is the search as it was", p.at() === at("ironworker") && p.ways(box(p, 0)).length === 3, p.at());
  await p.press("Norco College");
  check("(f) the college's name opens its page, and the trail keeps the search there too", p.at() === "#cpl-pathways/college/Norco%20College" && p.trail() === "CPL Pathways / Ironworker / Norco College", [p.at(), p.trail()]);
  await p.back();
  check("⭐ (f) and Back returns to it", p.at() === at("ironworker") && p.title() === "Ironworker", p.at());

  // ── (f) the List of the same words ──
  const says = txt(p.root.querySelector(".cplps-foot"));
  await p.press("See every program as a list");
  check("⭐ (f) the List holds the programs the line counts, at an address of its own", says.startsWith("The catalogs print 3 programs by this name.") && p.at() === at("ironworker", "/programs") && p.rows().length === 3 && /^3 programs at 2 colleges\./.test(p.lead()), [says, p.at(), p.rows(), p.lead()]);
  check("(f) its trail leads back to the search", p.trail() === "CPL Pathways / Ironworker / Programs", p.trail());
  p.w.CPL_SESSION.stashReturnTab("cpl-pathways");
  check("(f) a sign-in link returns to it", JSON.parse(p.local.cpl_sb_return_tab).tab === at("ironworker", "/programs").slice(1), p.local.cpl_sb_return_tab);
  [p.local, p.per].forEach((o) => Object.keys(o).forEach((k) => delete o[k]));   // the sign-in link's own note, asked for just above
  await p.press("Ironworker");
  check("(f) and it is one press away", p.at() === at("ironworker") && !!box(p, 0));

  // ── (h) the college ──
  const pick = () => p.root.querySelector(".cplpf-tools select");
  const held = pick(); held.focus();
  await p.choose(held, "Norco College");
  check("⭐ (h) a college picked keeps the words, and the keyboard stays on the list of colleges", p.at() === "#cpl-pathways/college/Norco%20College/search/ironworker" && p.ways(box(p, 0)).join() === "Construction Technology" && p.w.document.activeElement === held && pick() === held, [p.at(), p.ways(box(p, 0)), p.w.document.activeElement.className]);
  check("(h) its line counts the college's own pathways, and the row leaves the college unsaid", p.lead() === "1 pathway at Norco College. Credit for prior learning already counts in it." && !/Norco College\./.test(lines(box(p, 0))[0]), [p.lead(), lines(box(p, 0))]);
  await p.choose(pick(), "");
  check("(h) and Every college widens it again", p.at() === at("ironworker") && p.ways(box(p, 0)).length === 3, p.at());
  check("⭐ (h) nothing is stored, and no request holds the words typed", !Object.keys(p.local).length && !Object.keys(p.per).length && !p.asked.some((a) => /iron/i.test(decodeURIComponent(a.url + a.body)) || a.method !== "GET"), [p.local, p.per, p.asked.map((a) => a.url).filter((u) => /iron/i.test(u))]);
  check("(a) the page threw nothing", !p.errors.length, p.errors);
  p.w.close();

  // ── (d) typed words are words ──
  const BAD = '<img src=x onerror="window.hurt=1">"><b class="mine">weld</b>';
  p = await V.open({ hash: at(BAD) });
  check("⭐ (d) what is typed prints as text, never as markup", !p.w.hurt && !p.root.querySelector("img[src=x], .mine") && txt(p.root).includes('No program is named “' + BAD + '”.') && p.title() === BAD, [p.title(), txt(p.root).slice(0, 200)]);
  p.w.close();

  // ── (e) no result ──
  p = await V.open({ hash: at("ironworker zither") });
  check("⭐ (e) words no program carries say so in one sentence, and each word alone is a next step with its count", txt(box(p, 0).querySelector("p")) === "No program is named “ironworker zither”. Ironworker (3)" && box(p, 0).querySelector("p").getAttribute("role") === "status", txt(box(p, 0)));
  await p.press("Ironworker (3)");
  check("(e) which finds what it says", p.at() === at("ironworker") && p.ways(box(p, 0)).length === 3, p.at());
  p.w.location.hash = at("zither"); await V.tick(20); await p.settle();
  check("(e) with nothing at all, the sentence says what finds more, and no row and no count stands", /^No program is named “zither”\. A shorter word, or the name of the field, finds more\.$/.test(txt(box(p, 0).querySelector("p"))) && !p.ways().length && p.lead() === "" && !/\b0\b/.test(txt(p.root)), txt(p.root).slice(0, 300));
  const again = box(p, 0).querySelector("input");
  check("(e) the words stay in a box with its own name", again.value === "zither" && again.closest("label").firstChild.nodeValue === "A career, a program or a credential");
  again.value = "  dental   hygienist "; box(p, 0).querySelector("form").dispatchEvent(new p.w.Event("submit", { bubbles: true, cancelable: true })); await p.settle();
  check("⭐ (e) and a second try is a search", p.at() === at("dental hygienist") && p.ways(box(p, 0)).join() === "Dental Hygiene", [p.at(), p.ways()]);
  await p.choose(p.root.querySelector(".cplpf-tools select"), "Norco College");
  check("(e) inside a college, the next step is every college", /^No program at Norco College is named “dental hygienist”\./.test(txt(box(p, 0))) && !!p.find("Search every college"), txt(box(p, 0)));
  await p.press("Search every college");
  check("(e) and it asks them", p.at() === at("dental hygienist") && p.ways(box(p, 0)).length === 1, p.at());
  await p.press("Dental Hygiene");
  p.w.location.hash = at("ironwork zither"); await V.tick(20); await p.settle();
  await p.press("See every program as a list");
  check("(e) with no program by that name, the List is every program", p.at() === "#cpl-pathways/programs" && p.rows().length === V.ROWS.length, [p.at(), p.rows().length]);
  p.w.close();

  // ── (g) a credential ──
  p = await V.open({ hash: at("osha 30") });
  const cred = p.part(CREDS), see = [...cred.querySelectorAll("button")].find((b) => txt(b) === "See the colleges");
  check("⭐ (g) a credential typed in is found by its name, with the colleges that award it counted", p.ways(cred).join() === "OSHA 30" && [...cred.querySelectorAll("li p")].map(txt).join("|").startsWith("OSHA|2 colleges award credit.") && p.lead() === "1 credential by that name can earn credit.", [txt(cred), p.lead()]);
  check("(g) the first line says that no program has the name, and points to it", /No program is named “osha 30”\. Credentials carry that name\./.test(txt(box(p, 0))), txt(box(p, 0)));
  see.click(); await p.settle();
  const by = cred.querySelector(".cplps-names");
  check("⭐ (g) it leads to its colleges, and says no program of theirs", see.getAttribute("aria-expanded") === "true" && see.getAttribute("aria-controls") === by.id && [...by.querySelectorAll("button")].map(txt).join() === "Cerritos College,Norco College", txt(by));
  await p.press("See every credential as a list");
  check("(g) and the list of them is one press away", p.at() === at("osha 30", "/credentials") && p.rows().join() === "OSHA 30" && p.trail() === "CPL Pathways / Osha 30 / Credentials", [p.at(), p.rows(), p.trail()]);
  await p.back();
  check("(g) and Back finds its colleges still open", p.part(CREDS).contains(by) && p.shown(by) && p.at() === at("osha 30"), p.at());
  await p.press("Cerritos College");
  check("(g) a college there opens its own page", p.at() === "#cpl-pathways/college/Cerritos%20College", p.at());
  p.w.close();
  p = await V.open({ hash: at("ironworker") });
  check("(g) beside programs of the name, the credentials come after them", p.ways(p.part(CREDS)).join() === "Journeyman Ironworker" && [...p.root.querySelectorAll(".cplpf-box h3")].filter(p.shown).map(txt).join("|") === CAREERS + "|" + CREDS, [...p.root.querySelectorAll(".cplpf-box h3")].filter(p.shown).map(txt));
  p.w.close();

  // ── (i) files late, missing, and a database out of reach ──
  p = await V.open({ hash: at("welding"), hold: true });
  check("(i) while the list is read the page says so, and no row and no count stands", p.lead() === "Reading the programs…" && /Reading the pathways/.test(txt(box(p, 0))) && !p.ways().length && p.at() === at("welding"), [p.lead(), txt(p.root).slice(0, 200)]);
  await p.land();
  check("⭐ (i) and the rows stand once it lands, at the address it was opened by", p.ways(box(p, 0)).join() === "Management for Welding Shops,Welding" && p.at() === at("welding"), [p.ways(), p.at()]);
  p.w.close();
  p = await V.open({ hash: at("welding"), down: true });
  check("⭐ (i) with the database out of reach the page says the live record could not be read, and never that nothing was found", /The live record could not be read just now, so no program is shown\. Reload the page to try again\./.test(txt(box(p, 0))) && !/No program is named/.test(txt(p.root)) && p.lead() === "" && !p.ways(box(p, 0)).length, txt(p.root).slice(0, 300));
  check("(i) the address stays, so a reload tries it again", p.at() === at("welding"), p.at());
  p.w.close();
  p = await V.open({ hash: at("ironworker"), ladders: { "search.json": null } });
  check("⭐ (i) without the file of pathways, each program stands alone and none is lost", p.ways(box(p, 0)).join("|") === "Apprenticeship: Field Ironworkers|Ironworking Fundamentals|Ironworker Safety", p.ways(box(p, 0)));
  p.w.close();
  p = await V.open({ hash: at("ironworker"), loader: "late" });
  while (p.queue.length) await p.next();
  check("⭐ (i) an address opened while the files are still on their way opens the search", p.at() === at("ironworker") && p.ways(box(p, 0)).length === 3 && !p.errors.length, [p.at(), p.errors]);
  p.w.close();
  p = await V.open({ hash: at("ironworker"), loader: "late", without: "cpl_pathways_search.js" });
  while (p.queue.length) await p.next();
  check("⭐ (i) and where the search's own file never comes, the List of the same words stands in its place", p.at() === at("ironworker") && p.rows().length === 3 && p.title() === "Ironworker" && !p.errors.length, [p.at(), p.rows(), p.errors]);
  p.w.close();

  // ── (j) what no search counts ──
  const marked = (l) => {
    l.rows.push([1, "50010", "Cal-GETC Ironworking Pattern", 2, 0, 9, 0, 0, 40]); l.n++;
    l.ge = [l.rows.length - 1]; l.low_under = 70; l.flags = ["The page prints only some of the courses the state lists.", "A read of the college's whole catalog found no page for this program."];
    l.low = [[5, 40, [0]]]; l.absent = [[1, "50020", "Ironworking, Old Form", 2, 20, 1]];
    return l;
  };
  p = await V.open({ hash: at("ironworking"), list: marked });
  check("⭐ (j) a general education pattern is in no search", !p.ways().some((t) => /GETC/.test(t)) && !/GETC/.test(txt(p.root)), p.ways());
  const fold = p.root.querySelector("details.cplps-gone");
  check("⭐ (j) a program out of its college's current catalog stands apart, folded, in no count, with its bar and the reason", fold && !fold.open && txt(fold.querySelector("summary")) === "Not in a current catalog (1)" && [...fold.querySelector("li").children[0].children].map(txt).join("|") === "Ironworking, Old Form|Certificate, Norco College, control number 50020.|Confidence 20 of 100. A read of the college's whole catalog found no page for this program." && !p.ways(box(p, 0)).includes("Ironworking, Old Form") && /^The catalogs print 3 programs/.test(txt(p.root.querySelector(".cplps-foot"))), [fold && txt(fold), txt(p.root.querySelector(".cplps-foot"))]);
  check("⭐ (j) a record with a low bar is shown, with its bar and what its checks found", /Ironworking Fundamentals: Confidence 40 of 100. The page prints only some of the courses the state lists\./.test(lines(box(p, 0)).join(" ")), lines(box(p, 0)));
  check("(j) and no program is called taught out", !/teach\s*-?out|taught out/i.test(txt(p.root)));
  p.w.close();

  // ── (k) the reader's hand ──
  const many = []; for (let i = 0; i < 34; i++) many.push([i % 5, String(70000 + i), "Zoology " + String.fromCharCode(65 + (i % 26)) + i, 1, 0, 0, 1, 0, 10]);
  p = await V.open({ hash: at("zoology"), rows: many, slowCredentials: true });
  check("(k) a long search shows the first ten, and says how many there are", p.ways(box(p, 0)).length === 10 && !!p.find("Show 20 more of 34"), p.ways(box(p, 0)).length);
  await p.press("Show 20 more of 34");
  const focus = p.w.document.activeElement;
  check("(k) more come below, the keyboard on the first of them", p.ways(box(p, 0)).length === 30 && box(p, 0).querySelectorAll(".cplps-rows > li")[10].contains(focus) && !!p.find("Show 4 more of 34"), [p.ways(box(p, 0)).length, txt(focus)]);
  await p.landCredentials();
  check("⭐ (k) credentials that land later leave the rows as they are, open and in hand", p.ways(box(p, 0)).length === 30 && p.w.document.activeElement === focus, p.ways(box(p, 0)).length);
  p.w.close();

  // ── (k) rows with no credit yet ──
  const plain = [[1, "60001", "Botany Basics", 3, 1, 0, 0, 0, 6], [1, "60002", "Botany for Gardens", 1, 1, 0, 4, 0, 17], [1, "60003", "Applied Botany", 2, 1, 1, 0, 0, 9], [1, "60004", "Botany Arts", 2, 0]];
  p = await V.open({ hash: at("botany"), rows: plain });
  const order = p.ways(box(p, 0)).join("|");
  await p.press("College");
  check("⭐ (k) where no course earns credit yet, the one with the most to open comes first, and one not counted comes last, on both sides", order === "Applied Botany|Botany for Gardens|Botany Basics|Botany Arts" && p.ways(box(p, 0)).join("|") === order, [order, p.ways(box(p, 0))]);
  check("(k) programs that all stand alone are not said to be gathered", txt(p.root.querySelector(".cplps-foot")) === "See every program as a list", txt(p.root.querySelector(".cplps-foot")));
  p.w.close();

  // ── (l) the look ──
  p = await V.open({ hash: at("ironworker"), list: marked });
  const src = fs.readFileSync("cpl_pathways_search.js", "utf8"), code = src.replace(/^\s*\/\/.*$|\/\*[^]*?\*\//gm, ""), words = txt(p.root);
  check("(l) tokens, never a raw hex", !/#[0-9a-fA-F]{3,8}\b/.test(code));
  check("(l) no typed-in college, program or figure", !p.w.CPL_COLLEGE_SHORT.some((r) => code.includes(r.canonical)) && !/42158|ironwork/i.test(code));
  check("(l) plain words, never an emoji or an icon", !/\p{Extended_Pictographic}/u.test(words));
  check("(l) no heading opens on How, What, Where, When, Why, Who or Which", [...p.root.querySelectorAll("h1,h2,h3,h4")].every((h) => !/^(How|What|Where|When|Why|Who|Which)\b/.test(txt(h))));
  check("⭐ (l) no two controls of a kind share a name: each says which pathway it opens", (() => { const n = p.buttons().map((b) => b.getAttribute("aria-label") || txt(b)).filter((t) => /^Open/.test(t)); return n.length > 3 && new Set(n).size === n.length; })(), p.buttons().map((b) => b.getAttribute("aria-label") || txt(b)));
  check("(l) a control's spoken name starts with the words on it", p.buttons().every((b) => !b.getAttribute("aria-label") || b.getAttribute("aria-label").startsWith(txt(b))), p.buttons().filter((b) => b.getAttribute("aria-label") && !b.getAttribute("aria-label").startsWith(txt(b))).map((b) => [txt(b), b.getAttribute("aria-label")]));
  check("(l) Sierra has one line for it", (/^Sierra\. Each row is one whole pathway\. The one with the most credit comes first\./.test(txt(p.root.querySelector(".cplps .cplpf-guide")))), txt(p.root.querySelector(".cplpf-guide")));
  check("(l) the site's file list serves it", fs.readFileSync(".github/pages_allowlist.txt", "utf8").includes("publish cpl_pathways_search.js"));
  p.w.close();

  { // (z) a grouped pathway that COCI prints in capitals reads in title case, its awards too, and a mixed title stays (S880)
    const file = { colleges: ["Cuesta College"], levels: ["degree"], rows: [[0, "p1", "AVIATION MAINTENANCE TECHNOLOGY", [[0, "1", "AVIATION MAINTENANCE TECHNOLOGY", []]]], [0, "p2", "Liberal Arts: Health and Wellness", [[0, "2", "HVACR", []]]]] };
    const got = S.waysIn(file, "Cuesta College");
    check("⭐ (z) a grouped pathway in capitals reads in title case, and so do its awards", got[0].title === "Aviation Maintenance Technology" && got[0].stops[0].title === "Aviation Maintenance Technology", got[0]);
    check("(z) a mixed title and a trade's initials stay as printed, and the file keeps COCI's print", got[1].title === "Liberal Arts: Health and Wellness" && got[1].stops[0].title === "HVACR" && file.rows[0][2] === "AVIATION MAINTENANCE TECHNOLOGY", got[1]);
  }
  let bad = 0;
  for (const [n, ok, why] of results) { if (!ok) bad++; console.log((ok ? "PASS  " : "FAIL  ") + n + (!ok && why !== undefined ? "  — " + JSON.stringify(why).slice(0, 900) : "")); }
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed: a search of CPL Pathways");
  process.exit(bad ? 1 : 0);
})().catch((e) => { results.filter((r) => !r[1]).forEach((r) => console.log("FAIL  " + r[0], r[2])); console.error(e); process.exit(1); });
