/* The procedures and the database schema of College Collections, two linked drawings (Sam, 2026-12-26: "a visual schematic ... showing the tech stack and procedures we are
 * using for College Collections. Should look high tech, minimalistic, and use semi non-technical lingo"; "add a button to it on the CC header").
 * Fails when the header loses the word, when the view has no address of its own or keeps it after Close, when a step does not open its own
 * procedure alone, when a source that is not connected reads as connected, when an internal name reaches the page, or when a line opens on a
 * question word (Sam, the same day: "use more direct and descriptive style ... I don't like to start statements with How, what, where").
 */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const M = require(path.join(ROOT, "scripts", "cc_link_map.js"));
let n = 0, bad = 0;
const check = (name, ok, got) => { n += 1; if (!ok) bad += 1; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  [" + JSON.stringify(got === undefined ? null : got).slice(0, 300) + "]")); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (f()) return true; await wait(40); } return !!f(); };
const txt = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : "");

(async () => {
  const P = M.page(ROOT, "all"), w = P.w || P.window || P.dom.window, d = w.document;
  await M.go(P, "#commons");
  await until(() => d.querySelector("#ccol-how-open"), 20000);
  const word = d.querySelector("#ccol-how-open"), dlg = () => d.querySelector("#commons-how");
  check("(1) ⭐ the header carries the word Procedures, as a button that opens a dialog", !!word && word.tagName === "BUTTON" && txt(word) === "Procedures" && word.getAttribute("aria-haspopup") === "dialog" && !!word.closest(".ccol-head"), word && word.outerHTML);
  check("(1) the file is not read until it is asked for", !w.CPL_COMMONS_HOW);
  word.click();
  if (!(await until(dlg, 4000))) { w.eval(fs.readFileSync(path.join(ROOT, "commons_how.js"), "utf8")); word.click(); await until(dlg, 4000); }   /* a page with no script loader reads the file here */
  check("(2) ⭐ it opens a dialog with a name, inside the Commons", !!dlg() && dlg().tagName === "DIALOG" && txt(d.getElementById(dlg().getAttribute("aria-labelledby"))) === "College Collections procedures" && !!dlg().closest("#tab-commons"));
  check("(2) ⭐ it has an address of its own while it is open", w.location.hash === "#commons/lists/procedures", w.location.hash);

  const q = (s) => [].slice.call((dlg() || d.getElementById("commons-deck")).querySelectorAll(s)), names = q(".how-name").map(txt);
  check("(3) ⭐ seven steps, in the order the data travels", names.join(" ") === "Sources Connect Collect Store Align Curate Publish", names);
  let alone = true;
  q(".how-b, #how-v-flow .how-sup").forEach((b) => {
    b.click();
    const shown = q("#how-v-flow .how-panel").filter((p) => !p.hidden);
    if (shown.length !== 1 || shown[0].id !== b.getAttribute("aria-controls") || b.getAttribute("aria-expanded") !== "true" || q("#how-v-flow [aria-expanded='true']").length !== 1 || shown[0].querySelectorAll(".how-step").length < 3) alone = false;
  });
  check("(3) ⭐ a step opens its own procedure, one at a time, and says so to a screen reader", alone);
  const plain = () => { const c = dlg().cloneNode(true); [].forEach.call(c.querySelectorAll(".how-code"), (e) => { e.textContent = ""; }); return txt(c).replace(/WCAG 2\.2 AA/g, "").replace(/from 0 to 100/g, ""); };
  check("(3) ⭐ security, privacy and accessibility stand under every step", q("#how-v-flow .how-sup").map(txt).join(" ") === "Security Privacy Accessibility", q("#how-v-flow .how-sup").map(txt));
  const words = (e) => { const t = [], k = d.createTreeWalker(e, 4); while (k.nextNode()) t.push(k.currentNode.nodeValue); return t.join(" ").replace(/\s+/g, " "); };   /* joined with a space, so a name at the start of a line still stands alone */
  const said = words(dlg()), at = (id) => txt(d.getElementById("how-p-" + id));
  check("(4) ⭐ the tools are named: GitHub Actions, Python, Supabase, Postgres, Git and GitHub Pages", ["GitHub Actions", "Python", "Supabase", "Postgres", "Git", "GitHub Pages"].every((t) => q(".how-tools span").map(txt).indexOf(t) >= 0));
  const lane = fs.readFileSync(path.join(ROOT, "docs", "reference", "data_sources.md"), "utf8");
  const stage = (name) => (new RegExp("^\\| " + name + "[^|]*\\| ([^|]*)", "m").exec(lane) || [])[1] || "";
  const waiting = [["CVC, the California Virtual Campus", "California Virtual Campus"], ["PPM, the Program Pathways Mapper", "Program Pathways Mapper"], ["ASSIST", "ASSIST"]];
  waiting.forEach((x) => check("(5) ⭐ " + x[1] + " reads as connecting next exactly while the sources page says it is not connected", /^Connected/.test(stage(x[0])) ? !/Upcoming connections[^]*/.test(at("connect")) || at("connect").split("Upcoming connections")[1].indexOf(x[1]) < 0 : at("connect").split("Upcoming connections")[1].indexOf(x[1]) >= 0, [stage(x[0]), at("connect").slice(-120)]));
  const calls = (f, host) => fs.readFileSync(path.join(ROOT, f), "utf8").indexOf(host) >= 0;
  check("(5) the two links it says run on an API today have code that calls them", /MAP and CareerOneStop already connected by API/.test(at("connect")) && calls("kb/_sync_cos_certifications.py", "careeronestop.org") && calls("cloudflare-worker-proxy.js", "/api/"), at("connect").slice(0, 160));
  check("(6) ⭐ no internal name and no person's name reach the page", !/\b(Sky|COBIx|Sam|Jory)\b/.test(said), said.match(/\b(Sky|COBIx|Sam|Jory)\b/));
  check("(6) no figure is typed in: a confidence from 0 to 100 and C-ID aside, no number stands on it", !/\d/.test(plain()), plain().match(/\d+/g));
  check("(6) ⭐ it never says the whole system holds no student records", !/no student records|keeps no student/i.test(said));
  check("(6) people outrank the machine, and every save can be undone", /always ranked above the machine/.test(at("curate")) && /Every save open to undo/.test(at("curate")));

  const H = w.CPL_COMMONS_HOW, tables = [].concat(...H.GROUPS.map((g) => g.tables));
  const band = (id) => H.BANDS.filter((b) => b.id === id)[0].steps.map((x) => x.join(" ")).join(" "), deck = () => d.getElementById("commons-deck"), onView = () => q("h3, h4 button > span, h5, p, button").map(txt), drawn = onView(), tools = q(".how-tools span").map(txt);
  d.getElementById("how-turn").click(); await until(deck, 8000);
  check("(10) ⭐ the procedures' word for the schema opens its slide, and the drawing is put away", !!deck() && !dlg() && txt(d.getElementById("commons-deck-h")) === "Database schema" && w.location.hash === "#commons/lists/slides/schema", w.location.hash);
  /* the three tables for credit from another college are planned (Sam, 2026-12-27): each says so in words and by its dashed edge, until the repo has it */
  const PLAN = ["transcript_course_lines", "earlier_course_numbers", "credit_review_decisions"], card = (t) => d.querySelector(`[data-t="${t}"]`);
  check("(18) ⭐ each table names the place it lives: Git for the versioned files, Planned for the three not built, Supabase for every other", tables.length > 15 && tables.every((t) => txt(card(t.t).querySelector(".how-home")) === (PLAN.indexOf(t.t) >= 0 ? "Planned" : t.t === "unified_courses" || t.t === "receipts" ? "Git" : "Supabase")));
  check("(18) ⭐ only a planned table is dashed, and the transcript line stays at the college", tables.every((t) => card(t.t).classList.contains("how-plan") === (PLAN.indexOf(t.t) >= 0)) && /stays at the college/.test(txt(card("transcript_course_lines"))) && !/student|name|birth|grade/i.test(PLAN.map((t) => txt(card(t))).join(" ")), PLAN.map((t) => txt(card(t))));
  check("(18) ⭐ the planned tables join today's: transcript line to local course, shared ID, decision and program requirement", (() => { const on = (t) => tables.filter((x) => x.t === t)[0].on; return on("transcript_course_lines").code && on("chatbox_college_courses").code && on("chatbox_college_courses").course && on("unified_courses").mid && on("credit_review_decisions").mid && on("credit_review_decisions").course && on("credit_review_decisions").program && on("program_requirement_records").program && on("earlier_course_numbers").course && on("earlier_course_numbers").code; })());
  check("(18) ⭐ and the slide says what the chatbox names mean", /named chatbox .* now Sierra/.test(txt(deck())));
  const wrong = H.KEYS.filter((k) => { d.querySelector(`[data-k="${k.id}"]`).click(); const lit = q("[data-on]").map((e) => e.getAttribute("data-t")).sort().join(), want = tables.filter((t) => t.on[k.id]).map((t) => t.t).sort().join(); return lit !== want || want.split(",").length < 2 || !tables.some((t) => t.t === k.home && t.on[k.id]) || q(".how-key[aria-pressed='true']").length !== 1; });
  check("(11) ⭐ a key lights every table it joins and no other, and joins at least two", wrong.length === 0, wrong.map((k) => k.id));
  const map = fs.readFileSync(path.join(ROOT, "docs", "reference", "dependency_map.md"), "utf8"), lost = tables.filter((t) => H.home(t) === "Supabase" && map.indexOf(t.t) < 0).map((t) => t.t), built = PLAN.filter((t) => map.indexOf(t) >= 0);
  check("(12) ⭐ every table it draws is one the repo still uses", lost.length === 0, lost);
  check("(12) ⭐ a planned table is one the repo does not have yet; once it does, its tag must change", built.length === 0 && tables.filter((t) => t.planned).map((t) => t.t).sort().join() === PLAN.slice().sort().join(), built);
  check("(13) ⭐ governance, change, checks, gaps and services keep their six lines each, one slide a band", H.BANDS.every((b) => b.steps.length === 6) && H.BANDS.map((b) => b.name).join("|") === "Data governance|Change procedures|Security and privacy checks|Gaps to fill|Supporting services");
  check("(13) the two AIs carry the names Sam gave them, and Cloudflare is named", /Claude Code development/.test(band("change")) && /Grok Bot review/.test(band("change")) && /Cloudflare/.test(band("services")) && tools.indexOf("Cloudflare Worker") >= 0);
  const flow = (f) => fs.readFileSync(path.join(ROOT, ".github", "workflows", f), "utf8"), have = (f) => fs.existsSync(path.join(ROOT, "tests", f)), when = H.BANDS.filter((b) => b.id === "checks")[0].steps.map((x) => x[0]).join("|");
  check("(17) ⭐ each check it says runs has its file, on the rhythm it names", when === "Every change|Every merge|Every four hours|Every day|Every week|To add" && /cron: *['"]\d+ \d+ \* \* \*/.test(flow("database-check.yml")) && /pull_request/.test(flow("secret-scan.yml")) && ["supabase_function_grants_test.py", "supabase_table_grants_test.py", "pii_guard.test.js", "suppression_floor.test.js"].every(have)
    && /branches: \[main\]/.test(flow("codeql.yml")) && /cron: *['"]\d+ 1,5,9,13,17,21 \* \* \*/.test(flow("live-data-checks.yml")) && fs.readdirSync(path.join(ROOT, ".github", "workflows")).some((f) => /click/.test(f) && /schedule:/.test(flow(f))) && /interval: "weekly"/.test(fs.readFileSync(path.join(ROOT, ".github", "dependabot.yml"), "utf8")), when);
  check("(17) ⭐ the page opens for anyone, so neither band names a table, a function or a host", !/_|\(\)|https?:|\.(co|org|com|gov)\b/.test(band("checks") + band("gaps")) && band("gaps").length > 200);
  check("(17) ⭐ the gaps are general ones: a security or privacy weakness stays off the public page", !/secur|privac|vulnerab|breach|password|permission|student|sealed|backup/i.test(band("gaps")), band("gaps").slice(0, 200));
  const reg = JSON.parse(fs.readFileSync(path.join(ROOT, "kb", "governance_register.json"), "utf8"));
  check("(13) ⭐ the register reads as a draft exactly while it is one", /^DRAFT/.test(reg._status) === /register, now in draft/.test(band("governance")), reg._status.slice(0, 40));
  const opens = [word].concat(drawn, onView(), H.BANDS.map((b) => b.name), H.BANDS.map((b) => band(b.id))).filter((s) => /^(how|what|where|when|why|who|which)\b/i.test(s));
  check("(15) ⭐ no line in either drawing opens on How, What, Where or another question word", opens.length === 0 && drawn.length > 60, opens.slice(0, 4));
  await M.go(P, "#commons/lists/procedures"); await until(dlg, 8000);
  check("(10) and the way back to the procedures puts the slides away", !!dlg() && !deck() && w.location.hash === "#commons/lists/procedures", w.location.hash);
  q("button").filter((b) => txt(b) === "Close")[0].click(); await wait(40);
  check("(7) ⭐ Close takes it away, gives the address back and the focus back to the word", !dlg() && w.location.hash !== "#commons/lists/procedures" && d.activeElement && d.activeElement.id === "ccol-how-open", [w.location.hash, d.activeElement && d.activeElement.id]);
  await M.go(P, "#commons/lists/procedures"); await until(dlg, 8000);
  check("(8) ⭐ its own link opens it, for a reader who is sent it", !!dlg());
  await M.go(P, "#commons/lists/procedures/database"); await until(deck, 8000); const there = !!deck() && !dlg() && txt(d.getElementById("commons-deck-h")) === "Database schema" && w.location.hash === "#commons/lists/slides/schema";
  await M.go(P, "#commons/lists/procedures"); await until(dlg, 8000);
  check("(8) ⭐ the schema's first address, already sent to readers, opens its slide, and Back returns", there && !!dlg() && !deck() && d.querySelectorAll("#commons-how").length === 1, [there, w.location.hash]);
  /* Check (13) reads the bands' lists; this one opens a band's slide and counts what is drawn, so a slide that draws none of its lines fails here. */
  await M.go(P, "#commons/lists/slides/governance"); await until(() => deck() && txt(d.getElementById("commons-deck-h")) === "Data governance", 8000);
  const lines = deck() ? [].map.call(deck().querySelectorAll(".deck-set h4"), txt) : [];
  check("(13) ⭐ the Data governance slide draws its six lines, in the list's order", lines.length === 6 && lines.join("|") === H.BANDS.filter((b) => b.id === "governance")[0].steps.map((x) => x[0]).join("|"), lines);
  await M.go(P, "#activities"); await until(() => !dlg(), 3000);
  check("(8) ⭐ another tab puts the drawing away, and its own address stands", !dlg() && w.location.hash.indexOf("#activities") === 0, [!!dlg(), w.location.hash]);
  const held = [], add = w.addEventListener, drop = w.removeEventListener, ours = (t) => t === "resize" || t === "hashchange";
  w.addEventListener = function (t, f) { if (ours(t)) held.push(f); return add.apply(this, arguments); };
  w.removeEventListener = function (t, f) { const i = ours(t) ? held.indexOf(f) : -1; if (i > -1) held.splice(i, 1); return drop.apply(this, arguments); };
  w.CPL_COMMONS_HOW.open({}); const one = held.length; w.CPL_COMMONS_HOW.open({}); const two = held.length; w.CPL_COMMONS_HOW.away();
  check("(8) opened twice and put away, it leaves nothing listening", one === 1 && two === 1 && held.length === 0 && !dlg(), [one, two, held.length]);
  w.addEventListener = add; w.removeEventListener = drop;
  await M.go(P, "#commons/lists/procedures"); await until(dlg, 8000);
  await M.go(P, "#commons/lists/subjects"); await wait(60);
  check("(8) Back, or another address, puts it away", !dlg());
  const css = txt(d.getElementById("commons-how-css"));
  check("(9) ⭐ no color is typed in, and the moving light stops for a reader who asks for less motion", css && !/#[0-9a-f]{3,8}\b/i.test(css.replace(/#000\b/g, "")) && /prefers-reduced-motion:reduce\)\{\.how-track::after\{animation:none/.test(css), css.slice(0, 80));
  check("(16) ⭐ an open step takes the row under the supports, never the same one, and on a phone the line belongs to the seven steps alone", /\.how-panel\{grid-row:3;/.test(css) && /\.how-base\{grid-row:2;/.test(css) && /\.how-track\{display:none;\}\.how-stage>\*\{position:relative;\}/.test(css), (css.match(/grid-row:\d/g) || []).join());
  check("(9) the site publishes the file", /^publish commons_how\.js$/m.test(fs.readFileSync(path.join(ROOT, ".github", "pages_allowlist.txt"), "utf8")));
  console.log((n - bad) + "/" + n + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL the test stopped: " + (e && e.stack || e)); process.exit(1); });
