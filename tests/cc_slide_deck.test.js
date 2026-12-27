/* College Collections as slides (Sam, 2026-12-26: "add a slide deck button to a deck based on all this. start with vision and basics and move progressively to
 * technical"). Fails when the header or a drawing loses the word, when a slide has no address or a sent link opens another one, when the order leaves
 * vision-first, when a slide's words or figures stop being the page's own, when a missing file of figures leaves an empty slide, when paper loses a slide or
 * prints a button, when the example pathway loses a course, a chip or its panel, when an internal name reaches a slide, or when a title opens on a question word.
 * Credit from another college (Sam, 2026-12-27) fails when a planned part loses its Planned word, when a figure on it stops being the file's own, when ASSIST
 * reads as connected, or when a slide stops saying that faculty and evaluators decide and that student records stay with the college.
 */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const M = require(path.join(ROOT, "scripts", "cc_link_map.js"));
let n = 0, bad = 0;
const check = (name, ok, got) => { n += 1; if (!ok) bad += 1; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + JSON.stringify(got === undefined ? null : got).slice(0, 300) + "]")); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (f()) return true; await wait(30); } return !!f(); };
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : "");
const file = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

(async () => {
  const P = M.page(ROOT, "all"), w = P.w, d = w.document, was = w.fetch;
  const FIGS = { schema: 1, counted_at: "2026-12-26T18:00:00Z", rows: [{ id: "colleges", n: 118, says: "colleges with catalogs" }, { id: "links", n: 313710, says: "connections" }, { id: "sessions", n: 879, says: "working sessions" }, { id: "gone", says: "no count" }] };
  /* the counted figures as the publish step writes them (kb/_build_deck_numbers.py), with one pair that has no count */
  const DECK = JSON.parse(fs.readFileSync(path.join(ROOT, "tests", "fixtures", "deck_numbers.json"), "utf8")); DECK.pairs.push({ id: "gone", name: "A pair with no count" });
  /* the example pathway as the publish step writes it, and one course's outcomes as the college's syllabus lists them */
  const tmp = path.join(require("os").tmpdir(), "deck_example_" + process.pid + ".json");
  require("child_process").execFileSync("python3", [path.join(ROOT, "kb", "_build_deck_example.py"), "--out", tmp], { cwd: ROOT });
  const WAY = JSON.parse(fs.readFileSync(tmp, "utf8")), asked = []; fs.unlinkSync(tmp);
  /* the bridge from courses to credentials, counted as the publish step counts it (Sam, 2026-12-27) */
  require("child_process").execFileSync("python3", [path.join(ROOT, "kb", "_build_deck_bridge.py"), "--out", tmp], { cwd: ROOT });
  const SPAN = JSON.parse(fs.readFileSync(tmp, "utf8")); fs.unlinkSync(tmp);
  const SAID = [{ course_code: WAY.open, kind: "slo", outcomes: ["Explain safety on the job.", "Measure materials.", "Name hand tools.", "Rig a load.", "Read a plan."], source_url: "https://cerritos.example.org/syllabus" }, { course_code: WAY.columns[0].courses[0].code, kind: "objective", outcomes: ["Wear the right gear."], source_url: "" }];
  const answer = (r, way) => { w.fetch = (u, x) => { const s = String(u); if (/course_outcomes/.test(s) && /course_code=in/.test(s)) { asked.push(s); return Promise.resolve({ ok: true, status: 200, headers: { get: () => null }, json: () => Promise.resolve(SAID), text: () => Promise.resolve(JSON.stringify(SAID)) }); }
    if (s.indexOf("deck_numbers") >= 0) return Promise.resolve(way === false ? { ok: false, status: 404 } : { ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(DECK))) });
    if (s.indexOf("deck_bridge") >= 0) return Promise.resolve(way === false ? { ok: false, status: 404 } : { ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(SPAN))) });
    return s.indexOf("deck_example") >= 0 ? Promise.resolve(way === false ? { ok: false, status: 404 } : { ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(WAY))) }) : s.indexOf("how_numbers") < 0 ? was(u, x) : Promise.resolve(r); }; };
  answer({ ok: true, json: () => Promise.resolve(FIGS) });
  await M.go(P, "#commons"); await until(() => d.querySelector("#ccol-deck-open"), 20000);
  const word = () => d.getElementById("ccol-deck-open"), deck = () => d.getElementById("commons-deck"), title = () => txt(d.getElementById("commons-deck-h")), at = () => txt(d.getElementById("commons-deck-n")), body = () => txt(deck() && deck().querySelector(".deck-slide"));
  const key = (k) => deck().dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  check("(1) ⭐ the header carries the words Slide deck beside Procedures, as a button that opens a dialog", !!word() && word().tagName === "BUTTON" && txt(word()) === "Slide deck" && word().getAttribute("aria-haspopup") === "dialog" && word().previousElementSibling === d.getElementById("ccol-how-open"), word() && word().outerHTML);
  check("(1) neither file is read until it is asked for", !w.CPL_COMMONS_DECK);
  ["commons_how.js", "commons_deck.js"].forEach((f) => w.eval(file(f)));   /* a page with no script loader reads the files here */
  word().click(); await until(deck, 5000);
  check("(2) ⭐ it opens a dialog named by its slide, inside the Commons, with the focus on the title", !!deck() && deck().tagName === "DIALOG" && !!deck().closest("#tab-commons") && deck().getAttribute("aria-labelledby") === "commons-deck-h" && title() === "College Collections" && d.activeElement.id === "commons-deck-h", [title(), d.activeElement && d.activeElement.id]);
  check("(2) ⭐ it has an address of its own while it is open", w.location.hash === "#commons/lists/slides", w.location.hash);
  const N = Number((/of (\d+)$/.exec(at()) || [])[1]), H = w.CPL_COMMONS_HOW, titles = [], texts = [], hashes = [];
  for (let i = 1; i <= N; i++) { titles.push(title()); texts.push(body()); hashes.push(w.location.hash); if (i === 1) check("(3) the first slide has nothing before it", d.getElementById("commons-deck-prev").disabled && !d.getElementById("commons-deck-next").disabled); key("ArrowRight"); await wait(5); }
  check("(3) ⭐ the arrow keys walk every slide and stop at the last, each at its own address", N > 12 && new Set(titles).size === N && at() === "Slide " + N + " of " + N && d.getElementById("commons-deck-next").disabled && hashes[0] === "#commons/lists/slides" && new Set(hashes).size === N && hashes.slice(1).every((h) => /^#commons\/lists\/slides\/[a-z]+$/.test(h)), [N, at(), hashes]);
  const order = ["College Collections", "College Collections Vision 2030", "The people building it", "Programs, courses and learning outcomes", "Seven steps to a shared answer", "Security", "Data governance", "Database schema", "Supporting services"].map((t) => titles.indexOf(t));
  check("(4) ⭐ the vision comes first, then the people and what is collected, and the technical comes last", order.every((x, i) => x >= 0 && (!i || x > order[i - 1])), titles);
  const on = (t) => texts[titles.indexOf(t)] || "";
  check("(5) ⭐ the steps, the supports, the bands and the tables are the drawings' own words", H.STAGES.every((s) => on("Seven steps to a shared answer").indexOf(s.line) > 0 && on("Seven steps to a shared answer").indexOf(s.who) > 0)
    && H.SUPPORTS.every((s) => s.steps.every((y) => y[0] === "Vulnerability monitoring" ? on(s.name).indexOf(y[0]) < 0 && /scanned for known weak patterns/.test(on("Security and privacy checks")) : on(s.name).indexOf(y[0]) >= 0 && on(s.name).indexOf(y[1]) > 0)) && H.BANDS.filter((b) => b.id !== "gaps").every((b) => b.steps.every((y) => on(b.name).indexOf(y[1]) > 0))
    && H.GROUPS.every((g) => g.tables.every((t) => on("Database schema").indexOf(t.t) > 0)) && H.STORED.length > 20 && on("Database schema").indexOf(H.STORED) > 0, titles);
  const own = file("commons_canonical_lists.js"), lead = /var VISION = \{[\s\S]*?lead: "([^"]+)"/.exec(own)[1], taught = /var TAUGHT = \[([^\]]+)\]/.exec(file("commons_deck.js"))[1], within = [.../var INSIDE = \{([^}]*)\}/.exec(own)[1].matchAll(/(\w+):/g)].map((m) => m[1]),   /* a list inside a card has its own line on its tab, never on the slide */
    said = [...own.matchAll(/^ {4}(\w+): \{(?:(?!^ {4}\w)[\s\S])*?^ {6}mission: "([^"]+)"/gm)].filter((m) => within.indexOf(m[1]) < 0 && taught.indexOf('"' + m[1] + '"') < 0).map((m) => m[2]), cards = on("Credentials, credit and partners");
  check("(5) ⭐ the vision and each card's line are the page's own words", on("College Collections Vision 2030").indexOf(lead) >= 0 && said.length === 7 && said.every((m) => cards.indexOf(m) > 0), said.filter((m) => cards.indexOf(m) < 0));
  const res = on("Results for students and colleges"), pro = on("Process figures");
  check("(6) ⭐ the results come from the files counted at publish, students first, with their date, and one with no count is left out", /Students64,794students served\$485 millionsaved by students/.test(res.replace(/ (?=\d|\$)|(?<=\d) (?=[a-z]{5,})/g, "").replace("$485million", "$485 million")) || (res.indexOf("Students") < res.indexOf("64,794") && res.indexOf("64,794") < res.indexOf("$485 million") && res.indexOf("$485 million") < res.indexOf("Colleges") && res.indexOf("Colleges") < res.indexOf("111") && res.indexOf("System") < res.indexOf("$1.98 billion")) && /118 ?colleges with catalogs/.test(res) && /313,710 ?connections/.test(res) && res.indexOf("December 26, 2026") > 0, res);
  check("(6) ⭐ the figures on how it was built stand in the appendix alone, with the day they were counted", /879 ?working sessions/.test(pro) && /Counted at last publication, [A-Z][a-z]+ \d+, \d{4}/.test(pro) && res.indexOf("879") < 0 && pro.indexOf("no count") < 0 && pro.indexOf("313,710") < 0, pro);
  const pairs = on("Programs, courses and learning outcomes");
  check("(16) ⭐ each raw total stands beside its consolidated count, from the file, and a pair with no count is left out", DECK.pairs.slice(0, 3).every((p) => { const i = pairs.indexOf(p.raw.toLocaleString("en-US") + " " + p.raw_says + ", " + p.joins); return i >= 0 && pairs.indexOf(p.n.toLocaleString("en-US"), i) > i; })
    && pairs.indexOf("Target: 2,000 to 2,500 common courses") > 0 && pairs.indexOf("no count") < 0 && !/\d\+/.test(pairs), pairs);
  check("(16) ⭐ no count is typed in the deck's own script", !/\b\d{1,3},\d{3}\b/.test(file("commons_deck.js")) && !/tabCount\("course_slos"\)|\["programs", "courses", "course_slos"\]/.test(file("commons_canonical_lists.js")));
  const second = on("Credentials, credit and partners");
  check("(17) ⭐ everyone sees the cards' published counts, a part of a list never stands for its count, and credit recommendations are spelled out", second.indexOf("3,277") > 0 && second.indexOf("11,461") > 0 && !/\d\+/.test(second) && second.indexOf("Credit recommendations") >= 0 && !/Credit Recs/.test(second), second);
  const day = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" });
  check("(18) ⭐ the cover carries the day it is opened or printed", on("College Collections").indexOf(day) > 0, on("College Collections"));
  const end = on("Bringing Vision 2030 together");
  check("(18) ⭐ the story closes on Vision 2030 and what leadership can align, scale, steward and measure, with nothing new asked of a college", ["Align our investments", "Scale what works", "Share the stewardship", "Measure the gains", "no college takes on a new review"].every((x) => end.indexOf(x) > 0) && !/send us|Review your/.test(end) && /2030/.test(end), end);
  const all = titles.concat(texts).join(" "), inside = /.{0,24}(\bSky\b|cobix|\bS\d{3}\b).{0,12}/i.exec(all);
  check("(7) ⭐ no internal name reaches a slide, and no title opens on a question word", !inside && titles.every((t) => !/^(how|what|where|when|why|who|which)\b/i.test(t)), [inside && inside[0], titles]);
  key("Home"); check("(3) Home and End reach the first and the last", at().indexOf("Slide 1 of") === 0 && (key("End"), at().indexOf("Slide " + N + " of") === 0), at());
  key("Home"); d.getElementById("commons-deck-next").click(); check("(3) Next moves on, and the address follows", at().indexOf("Slide 2 of") === 0 && w.location.hash === "#commons/lists/slides/vision", [at(), w.location.hash]);
  d.getElementById("commons-deck-close").click(); await until(() => !deck(), 2000);
  check("(8) ⭐ Close takes it away, gives the address back and the focus back to the word", !deck() && w.location.hash.indexOf("slides") < 0 && d.activeElement && d.activeElement.id === "ccol-deck-open", [w.location.hash, d.activeElement && d.activeElement.id]);
  await M.go(P, "#commons/lists/slides/steps"); await until(deck, 8000);
  check("(9) ⭐ a link to one slide opens at that slide", title() === "Seven steps to a shared answer" && w.location.hash === "#commons/lists/slides/steps", [title(), w.location.hash]);
  const slug = () => deck().getAttribute("data-slide"), words = []; key("Home"); for (let i = 0; i < N; i++) { words.push(slug()); key("ArrowRight"); }
  check("(9) ⭐ every slide has its own word, so a link stays with its slide when one is added or left out", words.length === N && new Set(words).size === N && words.every((x) => /^[a-z]+$/.test(x || "")) && words[titles.indexOf(WAY.title)] === "pathway", words);
  await M.go(P, "#commons/lists/slides/3"); await until(() => at().indexOf("Slide 3 of") === 0, 3000);
  check("(9) ⭐ an older link by number still turns to its slide, and the address takes the slide's word", at().indexOf("Slide 3 of") === 0 && w.location.hash === "#commons/lists/slides/" + words[2] && d.querySelectorAll("#commons-deck").length === 1, [at(), w.location.hash]);
  await M.go(P, "#commons/lists/slides/no-such-slide"); await wait(60); check("(9) a word no slide has opens the first one", at() === "Slide 1 of " + N && w.location.hash === "#commons/lists/slides", [at(), w.location.hash]);
  await M.go(P, "#commons/lists/slides/999"); await wait(60); check("(9) an address past the end stops at the last slide", at() === "Slide " + N + " of " + N, at());
  const L = WAY.columns.reduce((a, c) => a.concat(c.courses || []), []), side = () => deck().querySelector(".way-side"), tiles = () => [...deck().querySelectorAll("button.way-card")];
  const bridgeText = (S) => { const s = S.filter((x) => x.key === "bridge")[0]; return s ? (typeof s.kids === "function" ? s.kids() : s.kids).filter(Boolean).map((k) => k.textContent).join(" ") : ""; };
  const STORY = ["cover", "vision", "reach", "people", "programs", "bridge", "review", "doors", "credentials", "systems", "partners", "pathway", "steps", "figures", "close"], TECH = ["appendix", "collection", "curation", "security", "privacy", "accessibility", "governance", "change", "checks", "schema", "services", "gaps", "process"];
  check("(15) ⭐ a main story first, then its appendix, each slide in its place", words.join(" ") === STORY.concat(TECH).join(" "), words);
  const told = STORY.map((k) => texts[words.indexOf(k)] || "").join(" "), team = /.{0,30}(chatbox_|\breceipts?\b|Claude|Grok|\bCOBI\b|\bAPIs?\b).{0,12}/i.exec(told);
  check("(15) ⭐ no working name of the team's tools reaches the story", !team, team && team[0]);
  check("(14) ⭐ the example pathway stands between the partners and the steps", words.indexOf("pathway") === words.indexOf("partners") + 1 && words.indexOf("pathway") < words.indexOf("steps"), words);
  const asks = asked.length;
  /* the bridge: what colleges teach joined to what people bring, on one example */
  await M.go(P, "#commons/lists/slides/bridge"); await until(() => deck() && deck().querySelector(".bridge"), 5000);
  { const B = deck().querySelector(".deck-slide"), say = txt(B), maps = [...B.querySelectorAll("svg")], lit = (m) => m.querySelectorAll(".bridge-lit").length, has = (v) => say.indexOf(v.toLocaleString("en-US")) >= 0;
    check("(22) ⭐ four steps lead from one shared ID to credit ready to adopt, each figure the file's own", B.querySelectorAll(".bridge-steps li").length === 4 && ["courses", "colleges", "titles", "outcomes", "programs", "program_colleges", "today"].every((k) => has(SPAN[k])), say.slice(0, 500));
    check("(22) ⭐ it closes on every college that teaches the course and on equal access for students", new RegExp("All " + SPAN.colleges + " colleges ?that teach the course award it").test(say) && /Students get equal access throughout the system\.$/.test(say), say.slice(-200));
    check("(22) ⭐ today's map lights the colleges that award the credit, and the goal lights every one", maps.length === 2 && lit(maps[0]) === SPAN.today && lit(maps[1]) === SPAN.colleges && maps.every((m) => m.querySelectorAll(".bridge-ready").length === SPAN.colleges), maps.map(lit));
    check("(22) ⭐ each map says in words what it shows", maps.every((m) => m.getAttribute("role") === "img") && maps[0].getAttribute("aria-label").indexOf("Today: " + SPAN.today + " colleges") > 0 && maps[1].getAttribute("aria-label").indexOf("All " + SPAN.colleges) > 0, maps.map((m) => m.getAttribute("aria-label")));
    check("(22) ⭐ it says that it is one example, that faculty verify a match, that the first scores are illustrative, and that the shared outcomes come next", ["One example of many", "faculty verify every match", "scores are illustrative", "one shared set of outcomes come next"].every((t) => say.indexOf(t) >= 0), say.slice(0, 900));
    const L = [...B.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    check("(22) ⭐ its links open the live course and the live credential", L.join(" ") === "#commons/lists/credentials/" + encodeURIComponent(SPAN.credential) + " #commons/lists/courses/" + encodeURIComponent(SPAN.id), L);
    check("(22) ⭐ the example's course has no C-ID, so the slide names its M-ID and says what an M-ID is for", SPAN.id_kind === "M-ID" && say.indexOf("M-ID " + SPAN.id) > 0 && say.indexOf("No C-ID or common course number covers this course, so it has an M-ID, for credit for prior learning only.") > 0, say.slice(0, 500));
    const cid = bridgeText(w.CPL_COMMONS_DECK.slides({ how: H, vision: { people: ["", ""], work: [] }, cards: () => [], bridge: Object.assign({}, SPAN, { id: "ITIS 150", id_kind: "C-ID", no_cid: false, names_credential: true }) }));
    check("(22) a C-ID example says that an M-ID does this where no C-ID exists", /An M-ID does this where no C-ID/.test(cid) && !/No C-ID or common course number covers/.test(cid) && /Faculty wrote the statewide description/.test(cid), cid);
    const bare = Object.assign({}, SPAN, { outcomes: null, skills: null, programs: null, today: null, names_credential: false }), V = { people: ["", ""], work: [] };
    const less = bridgeText(w.CPL_COMMONS_DECK.slides({ how: H, vision: V, cards: () => [], bridge: bare }));
    check("(22) ⭐ a figure with no count takes its sentence with it, never a zero", !!less && !/null|undefined|NaN|\b0\b|skill areas|programs|collected|Today/.test(less) && less.indexOf("One shared ID") > 0, less); }
  /* credit from another college: a student's six moments, and what College Collections already holds beneath each */
  await M.go(P, "#commons/lists/slides/review"); await until(() => deck() && deck().querySelector(".rev"), 5000);
  { const X = deck().querySelector(".deck-slide"), E = SPAN.review, say = txt(X), li = [...X.querySelectorAll(".rev > li")], num = (v) => v.toLocaleString("en-US"), why = [...X.querySelectorAll(".rev-why > li")];
    check("(23) ⭐ the student's six moments stand in order, and each says what College Collections supplies or that it is the college's own system", li.map((x) => txt(x.querySelector(".rev-name"))).join("|") === "Student asks|Transcript read|Matches found|Credit decided|Student told|Appeal" && li.map((x) => (x.classList.contains("rev-cc") && !/own system/.test(txt(x)) ? "list" : /The college\u2019s own system$/.test(txt(x)) ? "own" : "")).join(" ") === "own own list list list own", li.map(txt));
    check("(23) ⭐ the review reads as planned, with the Digital Center as a planned partner", txt(X.querySelector(".deck-more .deck-plan")) === "Planned" && /with the Chancellor\u2019s Office Digital Center as a planned partner\./.test(say), say.slice(0, 300));
    const N = E.no_c_id, way = [...X.querySelectorAll(".rev-way")].map(txt);
    check("(23) ⭐ the C-ID example is named with C-ID's own approvals, each figure the file's own, and nothing is compared pair by pair", E.id_kind === "C-ID" && say.indexOf(num(E.courses) + " courses at " + num(E.colleges) + " colleges") > 0 && say.indexOf(E.course + " has one shared ID, C-ID " + E.id + ". Of these, " + num(E.approved) + " were approved by ") > 0 && !/pairs?\b/.test(say), say.slice(200, 700));
    check("(23) ⭐ a course with an approved C-ID needs no new review, and an evaluator looks only at the course that has none", way.length === 2 && way[0] === "Already approvedA course with an approved C-ID counts with no new review." && /^No C-IDAn evaluator weighs the evidence\./.test(way[1]) && N.id_kind === "M-ID" && way[1].indexOf(N.course + ", M-ID " + N.id + ": " + num(N.courses) + " credit courses at " + num(N.colleges) + " colleges.") > 0, way);
    check("(23) ⭐ the drawing has one ray for each college, and says so in words", X.querySelectorAll(".rev-ring line").length === E.colleges && X.querySelector(".rev-ring").getAttribute("role") === "img" && X.querySelector(".rev-ring").getAttribute("aria-label").indexOf(num(E.colleges) + " colleges") === 0, X.querySelectorAll(".rev-ring line").length);
    check("(23) ⭐ the evidence stands only beside the course with no C-ID, and ASSIST is still to connect, with no figure of its own", why.map((x) => txt(x.querySelector("b"))).join("|") === "Approved CPL|Description|Learning outcomes|ASSIST agreements" && N.cpl > 0 && txt(why[0]) === "Approved CPL" + num(N.cpl) + " of " + num(N.colleges) + " colleges" && txt(why[1]) === "Description" + num(N.descriptions) + " of " + num(N.courses) + " courses" && txt(why[2]) === "Learning outcomes" + num(N.outcomes) + " of " + num(N.courses) + " courses" && txt(why[3].querySelector(".deck-tag")) === "To connect" && !/\d/.test(txt(why[3])) && why.every((x) => X.querySelectorAll(".rev-way")[1].contains(x)), why.map(txt));
    check("(23) ⭐ nobody approves an approved course again, and nothing promises transfer", /Evaluators give their time to the courses that have no approval yet\.$/.test(say) && !/make every decision|equivalent|guarantee|automatic|instant/i.test(say), say.slice(-160));
    check("(23) ⭐ a C-ID, which the live course list does not open, is named and never linked; the M-ID opens its course", [...X.querySelectorAll("a")].map((a) => a.getAttribute("href")).join(" ") === "#commons/lists/courses/" + encodeURIComponent(N.id) && [...X.querySelectorAll(".rev-one b")].map(txt).join() === "C-ID " + E.id, [...X.querySelectorAll("a")].map((a) => a.getAttribute("href")));
    const made = (r, paper) => { const s = w.CPL_COMMONS_DECK.slides({ how: H, vision: { people: ["", ""], work: [] }, cards: () => [], paper: paper, bridge: r === null ? Object.assign({}, SPAN, { review: null }) : Object.assign({}, SPAN, { review: Object.assign({}, E, r) }) }).filter((x) => x.key === "review")[0]; return s && { links: [].concat(...s.kids().filter(Boolean).map((k) => [...k.querySelectorAll("a")])).map((a) => a.getAttribute("href")).join(" "), say: s.kids().filter(Boolean).map((k) => k.textContent).join(" "), why: [].concat(...s.kids().filter(Boolean).map((k) => [...k.querySelectorAll(".rev-why > li")])).length }; };
    const less = made({ approved: null, approved_as_of: null, no_c_id: Object.assign({}, N, { descriptions: null, outcomes: null, cpl: null }) }), none = made({ no_c_id: null });
    check("(23) ⭐ a figure with no count takes its words with it, never a zero, and the evidence keeps its three names", !!less && less.why === 3 && !/null|undefined|NaN|\b0\b|were approved|Approved CPL|\d of \d/.test(less.say), less);
    check("(23) with no M-ID example the two answers stay and its evidence goes; paper carries no link", !!none && none.why === 0 && none.links === "" && /Already approved/.test(none.say) && /An evaluator weighs the evidence\./.test(none.say) && made({}, true).links === "");
    check("(23) ⭐ with no example counted the slide is left out", made(null) === undefined); }
  await M.go(P, "#commons/lists/slides/doors"); await until(() => deck() && deck().querySelector(".doors"), 5000);
  { const X = deck().querySelector(".deck-slide"), door = [...X.querySelectorAll(".doors > section")], links = [...X.querySelectorAll("a")];
    check("(24) ⭐ three doors stand on one shared course list, and only the course at another college is planned", door.map((x) => txt(x.querySelector("h4"))).join("|") === "Learning outside college|A course at another college|The program it counts toward" && door.map((x) => txt(x.querySelector(".deck-plan"))).join("|") === "|Planned|" && door[1].classList.contains("doors-plan") && X.querySelectorAll(".doors-floor").length === 1 && /^One shared course list/.test(txt(X.querySelector(".doors-floor"))), door.map(txt));
    check("(24) ⭐ the open doors lead where they say, and an outside page opens beside this one", links.map((a) => a.getAttribute("href")).join(" ") === "https://creditforbeingyou.org/ https://map.rccd.edu/ #cpl-pathways" && links.every((a) => /^#/.test(a.getAttribute("href")) || (a.target === "_blank" && /noopener/.test(a.rel))), links.map((a) => a.outerHTML)); }
  { const entry = (t, name) => { const h = [...deck().querySelectorAll(".deck-role h5")].filter((x) => txt(x) === name)[0]; return h ? txt(h.parentNode) : ""; };
    await M.go(P, "#commons/lists/slides/systems"); await until(() => title() === "Systems and partners across California", 3000);
    check("(25) ⭐ ASSIST and eTranscript California say what each could bring to a credit review, never that it is connected", ["ASSIST", "eTranscript California"].every((k) => /could (be|bring) .*credit review\.$/.test(entry(0, k)) && !/connected|linked/i.test(entry(0, k))), [entry(0, "ASSIST"), entry(0, "eTranscript California")]);
    check("(25) ⭐ Credit for Being You is on the list, and the Digital Center is a planned partner under its public name", /student portal/.test(entry(0, "Credit for Being You")) && /^Chancellor\u2019s Office Digital CenterPlanned/.test(entry(0, "Chancellor\u2019s Office Digital Center")) && /Digital Center for Innovation, Transformation and Equity, a planned partner/.test(entry(0, "Chancellor\u2019s Office Digital Center")), entry(0, "Chancellor\u2019s Office Digital Center"));
    check("(25) ⭐ on a phone the partners stand in one column, never two narrow ones", deck().querySelector(".deck-roles") && !/grid-template-columns/.test(deck().querySelector(".deck-roles").getAttribute("style")) && /@media screen and \(max-width:620px\)\{\.deck-roles\{grid-template-columns:minmax\(0,1fr\)/.test(d.getElementById("commons-deck-css").textContent), deck().querySelector(".deck-roles").getAttribute("style"));
    const step = (name) => (new RegExp(name + "(.*?)(Scale what works|Measure the gains)").exec(end) || [])[1] || "";
    check("(25) ⭐ the close takes in credit from another college, as planned work and with no new review", /the planned review of credit from another college/.test(step("Align our investments")) && /credit from another college rests on evidence already gathered and no college takes on a new review/.test(step("Share the stewardship")), end); }
  { const plan = H.GROUPS.reduce((a, g) => a.concat(g.tables), []).filter((t) => t.planned).map((t) => t.t); await M.go(P, "#commons/lists/slides/schema"); await until(() => title() === "Database schema", 3000);
    check("(26) ⭐ the planned tables are dashed and named so, and student records stay in the reviewing college's own system", plan.length === 3 && [...deck().querySelectorAll(".how-plan")].map((x) => x.getAttribute("data-t")).sort().join() === plan.slice().sort().join() && on("Database schema").indexOf(H.PLANNED_TABLES) > 0 && /^Student records stay in the reviewing college\u2019s own system\./.test(txt(deck().querySelector(".how-foot"))), [plan, txt(deck().querySelector(".how-foot"))]);
    await M.go(P, "#commons/lists/slides/governance"); await until(() => title() === "Data governance", 3000);
    check("(26) ⭐ partners who build the shared lists get roles, a review of every change and no student records, marked planned", txt(deck().querySelector(".deck-under .deck-plan")) === "Planned" && txt(deck().querySelector(".deck-under")).indexOf(H.PARTNER_ROLES) > 0 && ["named role", "every change reviewed", "student records kept out"].every((x) => H.PARTNER_ROLES.indexOf(x) > 0), txt(deck().querySelector(".deck-under"))); }
  await M.go(P, "#commons/lists/slides/pathway"); await until(() => title() === WAY.title && /syllabus/i.test(txt(side())), 5000);
  check("(14) ⭐ every course of the file is a button, by its code, and one is chosen at first", tiles().length === L.length && L.every((c, i) => txt(tiles()[i]).indexOf(c.code) === 0) && tiles().filter((b) => b.getAttribute("aria-pressed") === "true").length === 1 && txt(side()).indexOf(WAY.open) === 0, [tiles().length, txt(side()).slice(0, 60)]);
  check("(14) ⭐ the panel holds the college's own outcomes with their source, asked for once", /Student learning outcomes/.test(txt(side())) && txt(side()).indexOf(SAID[0].outcomes[0]) > 0 && /1 more/.test(txt(side())) && !!side().querySelector("a[href='" + SAID[0].source_url + "']") && asks > 0 && asked.length === asks, [asks, asked.length, txt(side()).slice(0, 200)]);
  const chips = (b) => [...b.querySelectorAll(".way-chip")].map(txt);
  check("(14) ⭐ a course with credit reads CPL, one a college could take up reads Adopt, never both", L.every((c, i) => { const k = chips(tiles()[i]); return (k.indexOf("CPL") >= 0) === !!(c.area || c.cpl.length) && (k.indexOf("Adopt") >= 0) === !!(c.adopters && !c.area && !c.cpl.length); }), tiles().map((b) => chips(b).join("+")));
  const pick = L.findIndex((c) => c.adopters); tiles()[pick].click();
  check("(14) ⭐ a press fills the panel with that course, its common course and the credential to take up", txt(side()).indexOf(L[pick].code) === 0 && txt(side()).indexOf(L[pick].common.id) > 0 && /Ready to adopt/.test(txt(side())) && txt(side()).indexOf("already credited at " + L[pick].adopters + " colleges") > 0 && tiles()[pick].getAttribute("aria-pressed") === "true" && tiles().filter((b) => b.getAttribute("aria-pressed") === "true").length === 1, txt(side()).slice(0, 260));
  tiles()[0].click(); check("(14) ⭐ a course with objectives on file lists them", /Objectives Wear the right gear|ObjectivesWear the right gear/.test(txt(side())), txt(side()).slice(0, 200));
  const wide = w.matchMedia; w.matchMedia = (q) => ({ matches: /max-width:1000px/.test(q), addEventListener() {}, removeEventListener() {} }); tiles()[pick].click();
  check("(14) ⭐ on a phone the panel opens right under the pressed course, and beside the stages on a wide screen", tiles()[pick].nextElementSibling === side() && ((w.matchMedia = wide), tiles()[pick].click(), side().parentNode === deck().querySelector(".way")), side().parentNode.className);
  const lone = L.findIndex((c) => c.common && c.common.colleges === 1), many = L.findIndex((c) => c.common && c.common.colleges > 1), more = L.findIndex((c) => (c.twins || []).length > 3);
  tiles()[lone].click(); check("(19) ⭐ a course taught at one college reads M-ID, never common course", /M-ID/.test(txt(side())) && /Taught at Cerritos only so far/.test(txt(side())) && !/Common course/.test(txt(side())), txt(side()).slice(0, 400));
  tiles()[many].click(); check("(19) ⭐ one taught at several reads common course, with how many", /Common course/.test(txt(side())) && /Taught at \d+ colleges/.test(txt(side())) && !/only so far/.test(txt(side())));
  if (more >= 0) { tiles()[more].click(); check("(19) a list of related courses cut short says how many more there are", new RegExp("and " + (L[more].twins.length - 3) + " more").test(txt(side())), txt(side()).slice(0, 500)); }
  check("(19) ⭐ nothing still to come is shown as if it were there", !/to come|Next to be read/i.test(txt(deck())), txt(deck()).slice(0, 300));
  tiles()[L.findIndex((c) => c.code === SAID[0].course_code)].click();
  const press = side().querySelector(".way-more"), before = side().querySelectorAll("li").length; press.click();
  check("(19) ⭐ the rest of the outcomes open on a press, and the focus goes to the first of them", side().querySelectorAll("li").length === before + 1 && txt(d.activeElement) === SAID[0].outcomes[4] && !side().querySelector(".way-more"), txt(side()).slice(0, 500));
  const here = at(); tiles()[0].dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true })); side().dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
  check("(19) ⭐ an arrow key pressed inside the pathway never turns the slide", at() === here, at());
  const everySlide = () => d.getElementById("commons-deck-list"), allWord = d.getElementById("commons-deck-all");
  allWord.click(); const named = [...everySlide().querySelectorAll("button")];
  check("(20) ⭐ All slides lists each one by name in two groups, with this one marked and holding the focus", !everySlide().hidden && named.length === N && named.map(txt).join("|") === titles.join("|") && everySlide().querySelectorAll("h4").length === 2 && d.activeElement.getAttribute("data-to") === "pathway" && d.activeElement.getAttribute("aria-current") === "true" && allWord.getAttribute("aria-expanded") === "true");
  named[0].dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); check("(20) ⭐ Escape closes the list, not the deck", everySlide().hidden && !!deck() && d.activeElement === allWord);
  allWord.click(); named.filter((b) => b.getAttribute("data-to") === "security")[0].click(); check("(20) ⭐ a press on a name turns to that slide and puts the list away", title() === "Security" && everySlide().hidden && w.location.hash === "#commons/lists/slides/security", title());
  const says = d.getElementById("commons-deck-notes"), box = () => d.getElementById("commons-deck-note"); says.click();
  check("(21) ⭐ Notes shows what to say beside this slide, and follows it", !box().hidden && says.getAttribute("aria-expanded") === "true" && /No notes/.test(txt(box())));
  const quiet = STORY.concat(["schema", "governance"]).filter((k) => { [...everySlide().querySelectorAll("button")].filter((b) => b.getAttribute("data-to") === k)[0].click(); return !txt(box()) || /No notes|\d,\d{3}/.test(txt(box())); });
  check("(21) ⭐ every slide of the story has its notes, and so do the schema and governance slides, with no figure typed in them", !quiet.length, quiet);
  says.click(); check("(21) and a second press puts them away", box().hidden);
  [...everySlide().querySelectorAll("button")].filter((b) => b.getAttribute("data-to") === "pathway")[0].click();
  await M.go(P, "#commons/lists/slides/schema"); await wait(60);
  check("(10) ⭐ the schema slide is the interactive drawing itself, with no link out", !!deck() && !d.getElementById("commons-how") && deck().querySelectorAll(".how-key").length === w.CPL_COMMONS_HOW.KEYS.length && deck().querySelectorAll(".how-t[data-on]").length > 1 && !deck().querySelector("[data-draw]") && w.location.hash === "#commons/lists/slides/schema", w.location.hash);
  await M.go(P, "#commons/lists/procedures"); await until(() => d.getElementById("commons-how"), 5000);
  const back = d.getElementById("how-deck"); if (back) back.click(); await until(deck, 5000);
  check("(10) ⭐ and the drawing leads to the slides", !!back && txt(back) === "Slide deck" && !!deck() && !d.getElementById("commons-how") && w.location.hash === "#commons/lists/slides", w.location.hash);
  let printed = null; w.print = () => { const p = d.getElementById("commons-deck-print"); printed = p && { pages: [...p.querySelectorAll(".deck-page h3")].map(txt), buttons: p.querySelectorAll("button").length, named: d.title, way: txt(p.querySelector(".way-side")), span: [p.querySelectorAll(".bridge svg").length, p.querySelectorAll(".bridge a, .deck-more a[href*=commons], .rev a, .doors a").length, p.querySelectorAll(".rev-ring").length], hidden: p.getAttribute("aria-hidden"), on: d.documentElement.classList.contains("deck-prints"), style: [...p.style].join(" ") }; };
  d.getElementById("commons-deck-print-go").click();
  check("(11) ⭐ paper carries every slide, one to a page, with no button on it", !!printed && printed.pages.join("|") === titles.join("|") && printed.buttons === 0 && printed.way.indexOf(SAID[0].outcomes[0]) > 0 && printed.hidden === "true" && printed.on, printed);
  check("(22) ⭐ paper carries both maps of the bridge and the drawing of the review, and no link it could not follow", printed.span[0] === 2 && printed.span[1] === 0 && printed.span[2] === 1, printed.span);
  check("(11) ⭐ the pages carry the yellow and the light's own colors, and paper never takes the phone's layout", /--cmn-sun-beam/.test(printed && printed.style || "") && ["commons-deck-css", "commons-how-css"].every((x) => !/@media \(max-width/.test(d.getElementById(x).textContent)), printed && printed.style);
  w.dispatchEvent(new w.Event("afterprint")); check("(11) a saved PDF is named for the deck, and the page is as it was once the print window closes", printed.named === "College Collections slide deck" && d.title !== printed.named && !d.getElementById("commons-deck-print") && !d.documentElement.classList.contains("deck-prints"));
  {
    /* the course's link carries its shared ID, which outlives a new title: it opens that course and no other */
    await M.go(P, "#commons/lists/courses/" + encodeURIComponent(SPAN.id)); const box = () => { const q = d.querySelector("#ccol-search, .ccol-search input, input[type=search]"); return q ? q.value : null; };
    await until(() => box() === SPAN.title, 15000); check("(22) ⭐ the M-ID on the slide opens its own course in the live list", !deck() && box() === SPAN.title, [box(), w.location.hash]);
  }
  await M.go(P, "#activities"); await until(() => !deck(), 3000);
  check("(12) ⭐ another tab puts the slides away, and its own address stands", !deck() && w.location.hash.indexOf("#activities") === 0, w.location.hash);
  answer({ ok: false, status: 404 }, false);   /* the file is built at publish: a page served without it leaves the slide out */
  await M.go(P, "#commons/lists/slides"); await until(deck, 8000);
  check("(6) ⭐ with none of the files their six slides are left out, never shown empty", !!deck() && at() === "Slide 1 of " + (N - 6), at());
  await M.go(P, "#commons/lists/subjects"); await wait(60); check("(12) Back, or another address, puts it away", !deck());
  /* a reader leaves while the counts are still out: the answer that comes then opens nothing. One who comes back finds the deck, and the older
     answer, landing last, neither closes nor moves it. */
  { const now = w.fetch, held = []; let hold = true;
    w.fetch = (u, x) => { if (String(u).indexOf("deck_numbers") < 0) return now(u, x); if (hold) { hold = false; return new Promise((go) => held.push(() => go({ ok: false, status: 404 }))); } return Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(DECK))) }); };
    await M.go(P, "#commons/lists/slides/programs"); await until(() => held.length, 3000); await M.go(P, "#commons/lists/subjects"); await wait(80); held.pop()(); await wait(120);
    const shut = !deck() && w.location.hash === "#commons/lists/subjects"; hold = true;
    await M.go(P, "#commons/lists/slides/programs"); await until(() => held.length, 3000); await M.go(P, "#commons/lists/subjects"); await wait(60); await M.go(P, "#commons/lists/slides/programs"); await until(deck, 5000); held.forEach((go) => go()); await wait(120);
    check("(21) ⭐ a deck that loads late never opens over another address, and an older answer never takes a slide away", shut && !!deck() && /^Programs, courses/.test(title()) && w.location.hash === "#commons/lists/slides/programs", [shut, title(), w.location.hash]);
    w.fetch = now; await M.go(P, "#commons/lists/subjects"); await wait(60); }
  const css = txt(d.getElementById("commons-deck-css"));
  check("(13) ⭐ no color is typed in, and nothing moves for a reader who asks for less motion", css && !/#[0-9a-f]{3,8}\b/i.test(css.replace(/#000\b/g, "")) && /prefers-reduced-motion:reduce\)\{\.deck-gone i\{transition:none/.test(css), css.slice(0, 80));
  check("(13) the site publishes the file", /^publish commons_deck\.js$/m.test(file(".github/pages_allowlist.txt")));
  w.fetch = was; console.log((n - bad) + "/" + n + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL the test stopped: " + (e && e.stack || e)); process.exit(1); });
