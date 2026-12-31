// Honest counts and plain words in the CPL Commons: Sam's eight asks of 2026-11-21 (in session), on what College
// Collections reads and opens now. The jobs and the Phase 1 dates are the ones scripts/build_priority_items.js writes; the
// Collect bar and College Data Collection are drawn.
//
// WHAT THIS GUARDS (each a way the page would mislead or lose him again):
//   (1) ⭐ the jobs are one row a job (never one a college), each with the count a person's action moves and the address
//       of its view. A common subject code decision promises only the courses it frees (S755).
//   (2) ⭐ an item he finished leaves the model's list and its job's count: a course outline handed over, and each term
//       report by its own term; a hand-over our reader could not read still waits. Only the browser reads the hand-overs,
//       so the built Priority List moves when the hunt file does.
//   (3) ⭐ a Phase 1 date is an estimated date or TBA, never a date from fewer than 5 counted days; a target already met
//       is dated its day; curation counts bulk curation (a set-aside, a rule) beside a person's edits.
//   (8) ⭐ the top fix is the fix that reaches the most colleges, and College Data Collection opens filtered to the
//       colleges a job counts; the bar's Catalogs tab names the fix beside a college that waits, and opens that college.
//   the common subject in doubt is one job with its count, and the rulings ask claims no ruling;
//   and the plain words: no label opens on What, When, How or Why; no Z time, no "fold" or "queue", no "Counting Method",
//   no glyph, and never COBIx or Sky. On the Sources tab these read the tab's own words, not its rows, which print the
//   hunt file's notes as written; "fold" and "queue" leave that tab out, since its heading counts the file's own kinds.
// The rank is in tests/priority_items.test.js, the outlines a person finds in tests/commons_outline_fixes.test.js, and the
// Phase 1 bar in tests/commons_phase_bar.test.js and tests/commons_phase1_widget.test.js.
//
// Run from repo root: `npm test` (or `node tests/commons_page_clarity.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8")), clone = (o) => JSON.parse(JSON.stringify(o)), fmt = (n) => Number(n).toLocaleString("en-US");

const SRC = fs.readFileSync("commons_front.js", "utf8");
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const DATA = J("kb/status/commons_data.json"), HELD = J("kb/status/held_subject_codes.json"), OPEN_HUNT = J("tests/fixtures/commons_hunt_open.json");
const withHunt = (hunt) => ({ "kb/status/commons_data.json": Object.assign(clone(DATA), { blocked_hunt: hunt }) });

/* The model and its jobs over the committed files with some replaced. jobs() reads the list again, so a hand-over set on
   M.handed shows; phase() is what the Phase 1 bar draws. */
async function model(files) {
  const p = await B.loadPage({ files: files || {} });
  const jobs = () => clone(p.F.jobItems(p.M, p.F.needsModel(p.M), p.M._opts || {}));
  return { F: p.F, M: p.M, w: p.w, jobs, job: (key) => jobs().filter((it) => it.key === key)[0], phase: () => clone(p.F.phaseOne(p.M)), done: () => p.w.close() };
}
/* The Collect bar over the Commons tab, its six tabs drawn. */
async function bar(hash, files) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true }), w = dom.window;
  w.Element.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { get: () => null, isFresh: () => true, authHeaders: (x) => Object.assign({ apikey: "anon-key" }, x || {}) };
  w.fetch = function (url) {
    const u = String(url).split("?")[0], ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(clone(body)) });
    if (/rest\/v1|rpc\//.test(u)) return ok([]);
    if (files[u]) return ok(files[u]);
    return fs.existsSync(u) && fs.statSync(u).isFile() ? ok(J(u)) : Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  await w.CPL_COMMONS.boot(); await settle();
  return w;
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 60; i++) await tick(); }
const words = (it) => [it.name, it.metric, it.sub, it.counted, it.first, it.rule, it.holds, it.owner, it.cobiLine].filter(Boolean).join(" ");

(async function () {
  // ── (1) the jobs, with every still-taught course open (a fixture) ──
  let x = await model(withHunt(OPEN_HUNT)), jobs = x.jobs();
  const hunted = OPEN_HUNT.colleges.filter((c) => c.hunted && !c.filed), open = hunted.reduce((n, c) => n + c.still_taught.length, 0);
  /* S755 (Sam, 2026-11-29: the 432 "has been stuck there"): the ask counts only the held courses a common subject code
     decision releases. A shell title (practicum, seminar) stays held whatever a college decides, so it is never
     promised: with any shell hold in the file, the promise is below the whole held count. */
  const SHELL = "shell_title_no_convention", held = x.job("held");
  let dec = 0, decCodes = 0;
  (HELD.codes || []).forEach((c) => { let n = 0; for (const k in (c.by_reason || {})) if (k !== SHELL) n += c.by_reason[k]; dec += n; if (n) decCodes++; });
  /* S768n (2026-12-03): the nightly sync carried Sam's Dec 2 saves, and the committed file now holds shell titles
     only. With nothing a decision frees, the job is off the list; it never promises a shell-title course. */
  check("(1) ⭐ the codes the M-ID mint holds on show only what a decision frees, and no job when a decision frees none",
    dec > 0 ? !!held && held.metric === fmt(decCodes) + " local code" + (decCodes === 1 ? "" : "s") + "; a decision frees " + fmt(dec) + " course" + (dec === 1 ? "" : "s") + " for an M-ID" : !held && (HELD.totals.by_reason || {})[SHELL] === HELD.totals.held,
    dec + " in " + decCodes + " | " + (held ? held.metric : "no held job"));
  check("(1) ⭐ no job is one college's row: the list holds one row a job", jobs.length > 3 && new Set(jobs.map((it) => it.key)).size === jobs.length && !jobs.some((it) => /: (course outlines|catalog)$/.test(it.name)), jobs.map((it) => it.name).join(" | "));
  check("(1) ⭐ every job names its view by its address, or the hand-over on this page", jobs.every((it) => (it.on ? !!it.on.id && !!it.on.ref : /^#[a-z]/.test(it.to || ""))), jobs.map((it) => it.key + " " + (it.to || JSON.stringify(it.on))).join(" | "));
  /* The plain words of every job on the list, read once here with the bar's below. */
  const said = jobs.map(words);
  x.done();
  /* The promise itself stays pinned on a fixture that always has a decision to make: two courses under the first code,
     and shell titles alone under every other. */
  const fx = clone(HELD);
  fx.codes.forEach((c, i) => { c.by_reason = i ? { [SHELL]: 3 } : { no_route_gives_a_subj4: 2, [SHELL]: 1 }; });
  const shells = 3 * fx.codes.length - 2;
  Object.assign(fx.totals, { held: shells + 2, by_reason: { [SHELL]: shells, no_route_gives_a_subj4: 2 } });
  x = await model({ "kb/status/held_subject_codes.json": fx }); const two = x.job("held");
  check("(1) ⭐ with two courses a decision frees under one code, the job promises exactly those", !!two && two.n === 2 && two.metric === "1 local code; a decision frees 2 courses for an M-ID", two ? two.metric : "no held job");
  check("(1) ⭐ the shell-title courses a decision cannot release are never promised", !!two && two.holds.indexOf("The " + fmt(shells) + " courses with practicum, seminar, apprenticeship and like titles stay held whatever is decided.") === 0
    && !x.jobs().some((it) => words(it).indexOf("frees " + fmt(shells + 2) + " course") >= 0), two && two.holds);
  x.done();
  // more colleges to hunt add courses to the one job, never rows
  const many = clone(OPEN_HUNT);
  for (let i = 0; i < 12; i++) many.colleges.push({ slug: "fixture_" + i, college: "Fixture College " + i, hunted: true, filed: false, catalog_url: "", still_taught: [{ course: "FIX " + i, control_number: "CCC9" + i, title: "Fixture" }], answered: [] });
  x = await model(withHunt(many));
  check("(1) ⭐ twelve more colleges to hunt move the job's count, and add no row", x.jobs().length === jobs.length && x.job("hunt").metric === (open + 12) + " courses at " + (hunted.length + 12) + " colleges", x.jobs().length + " / " + jobs.length + " | " + x.job("hunt").metric);
  x.done();

  // ── (2) a finished item leaves its list ──
  const C0 = hunted[0], C1 = hunted[1], outline = (c, at, kind, status) => ({ dataset: "course_outlines", subject_kind: "course", college: c.college, course_code: c.still_taught[at].course, kind: kind, status: status, n: 1 });
  const term = (name, n) => ({ dataset: "term_reports", subject_kind: "dataset", college: null, course_code: null, kind: "file", status: "waiting", n: n, term: name });
  /* The job as it stood before he handed the seven files over (Nov 20, 2026): the record without that answer. */
  const RW = J("kb/reference/rulings_waiting.json"), NOTERMS = { "kb/reference/rulings_waiting.json": Object.assign({}, RW, { rulings: RW.rulings.filter((r) => r.job !== "terms") }) };
  x = await model(Object.assign(withHunt(OPEN_HUNT), NOTERMS));
  x.M.handed = [outline(C0, 0, "file", "waiting"), outline(C1, 0, "link", "could_not_read"), term(null, 7)];
  const N = clone(x.F.needsModel(x.M)), courses = (c) => (N.outline.colleges.filter((k) => k.slug === c.slug)[0] || { still_taught: [] }).still_taught.map((s) => s.course);
  check("(2) ⭐ a course handed over leaves the outline list and its job's count", courses(C0).indexOf(C0.still_taught[0].course) < 0 && courses(C0).length === C0.still_taught.length - 1 && x.job("hunt").n === open - 1, courses(C0).join() + " | " + x.job("hunt").metric);
  check("(2) a hand-over our reader could not read still waits", courses(C1).join() === C1.still_taught.map((s) => s.course).join(), courses(C1).join());
  check("(2) ⭐ with as many term reports handed over as are wanted, the wanted terms leave", N.term.wanted.length === 0 && N.term.handed === 7 && !x.job("terms"), JSON.stringify(N.term));
  // COBIx's follow-ups on #3646: a term a hand-over names leaves the list; three copies of one term never clear the other two.
  const after = (rows) => { x.M.handed = rows; const t = clone(x.F.needsModel(x.M).term), it = x.job("terms"); return t.wanted.join(" and ") + "; " + t.handed + " handed over; " + (it ? it.name + ", " + it.metric : "no job"); };
  const one = after([term("Spring 2026", 3)]), all = after([term("Spring 2026", 1), term("Fall 2024", 1), term(null, 1)]), last = after([term("Spring 2026", 1), term("Spring 2025", 1)]);
  check("(2) ⭐ three hand-overs of one named term leave the other two terms wanted", one === "Spring 2025 and Fall 2024; 3 handed over; Term reports: Spring 2025, Fall 2024, 2 terms wanted", one);
  check("(2) two named terms and one more hand-over clear the list", all === "; 3 handed over; no job", all);
  check("(2) one term left reads as one term", last === "Fall 2024; 2 handed over; Term reports: Fall 2024, 1 term wanted", last);
  x.M.handed = []; const asks = x.job("terms");
  x.done();
  x = await model(); x.M.handed = []; const reads = x.job("terms");
  check("(2) ⭐ the terms wait on a person until the files are handed over; from then the read is COBI's, and no one is asked again (Sam, 2026-12-31)", !!asks && asks.waits === "person" && asks.x === asks.n
    && !!reads && reads.waits === "cobi" && reads.x === 0 && reads.owner === "COBI" && reads.metric === "Term files handed over Nov 20, 2026, not read yet", JSON.stringify([asks, reads].map((t) => t && [t.waits, t.x, t.owner, t.metric])));
  x.done();

  // ── (3) the two estimated dates ──
  // too few days: the program headline thinned to three days of its last week, with no tail on any day, so programs are
  // left whatever the tail rule's switch (S812, COBIx's audit of Dec 15), and two of the Curate references' days
  const PR = J("kb/status/program-requirements.json"), H = PR.headline, lastDay = H[H.length - 1].day;
  const dn = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000, L = dn(lastDay);
  const thinPR = clone(PR); thinPR.headline = clone(H.filter((h) => { const n = dn(h.day); return n <= L - 7 || n === L || n === L - 3 || n === L - 5; }));
  thinPR.headline.forEach((h) => { delete h.tail; });
  Object.assign(thinPR.headline[thinPR.headline.length - 1], { gaps_noted: 0 });
  const hist = J("kb/status/commons_history.json"), hd = Object.keys(hist.pairs).sort(), thin = { pairs: {} };
  [hd[hd.length - 1], hd[hd.length - 9]].forEach((k) => { thin.pairs[k] = clone(hist.pairs[k]); });
  thin.pairs[hd[hd.length - 1]].exhibit = [0, 100, 0];
  /* The headline alone says what is collected: a newer census of its own would lead it. */
  const noCensus = clone(DATA); delete noCensus.catalog_coverage;
  const line = (P, k) => P.lines.filter((l) => l.key === k)[0], FEWER = "TBA: the last 7 days hold a count on fewer than 5 days.";
  x = await model({ "kb/status/program-requirements.json": thinPR, "kb/status/commons_history.json": thin, "kb/status/commons_data.json": noCensus });
  let P = x.phase(); x.done();
  check("(3) ⭐ a program window with a count on fewer than 5 of its days reads TBA, never a date, and says why", line(P, "programs").left > 0 && line(P, "programs").eta === null && P.notes.collect === FEWER, JSON.stringify([line(P, "programs"), P.notes.collect]));
  /* S813 (#4834's follow-up, COBIx's audit of Dec 15): the Curate date takes the same guard, so the burndown's day is
     not shown and no pace is asked for. */
  check("(3) ⭐ a Curate window with a count on fewer than 5 of its days reads TBA, never the burndown's day", line(P, "curate").left > 0 && line(P, "curate").eta === null && line(P, "curate").need === null && P.notes.curate === FEWER, JSON.stringify([line(P, "curate"), P.notes.curate]));
  /* The same thin week with the target met: every offered program complete or with its gap noted. */
  const metPR = clone(thinPR), met = metPR.headline[metPR.headline.length - 1];
  met.gaps_noted = met.active - (met.set_aside || 0) - met.complete;
  x = await model({ "kb/status/program-requirements.json": metPR, "kb/status/commons_data.json": noCensus });
  P = x.phase(); x.done();
  check("(3) ⭐ on the same thin week a met target is dated its headline day and says so", line(P, "programs").left === 0 && line(P, "programs").eta === lastDay && P.notes.collect === "Every offered program is collected, complete or with a gap noted.", JSON.stringify([line(P, "programs"), P.notes.collect]));
  // bulk curation counts: a set-aside that shrinks the universe dates a reference no person touched
  // (the credit recommendations carry it: no day of theirs is a counting-change day, which the pace leaves out, so today's date never matters)
  const days = [], bulk = { pairs: {} }; for (let i = 7; i >= 0; i--) days.push(new Date((L - i) * 86400000).toISOString().slice(0, 10));
  days.forEach((d, i) => { bulk.pairs[d] = { cr: [100, 200 - i * 5, 50], course: [10, 20, 0], exhibit: [5, 5, 0], subjects: [3, 3, 3] }; });
  bulk.pairs[days[days.length - 1]].course = [20, 20, 0];
  x = await model({ "kb/status/commons_history.json": bulk });
  P = x.phase(); const refs = clone(x.M.curation.refs); x.done();
  check("(3) ⭐ curation counts bulk work: set-asides with no hand edit date the Curate ETA (the four references' 14-day burndown, a set-aside counted done; Sam's ruling)",
    refs.every((r) => r.person === 0) && line(P, "curate").done14 === 45 && /^\d{4}-\d\d-\d\d$/.test(line(P, "curate").eta || "") && P.notes.curate.indexOf("Date from the last 14 days: 45 curated, ") === 0, JSON.stringify([line(P, "curate"), P.notes.curate]));

  // ── the common subject in doubt: one job on the list (S756), its count the file's own ──
  const doubtWith = (ids) => ({ "kb/ccr_doubt.json": { cards: ids.map((id) => ({ id: id, why: ["description"] })) } });
  x = await model(doubtWith(["KINE M1524", "KINE M1762", "KINE M1142"]));
  const doubt = x.job("doubt"), G = clone(x.F.GOAL_METRICS.cards_in_doubt(x.M));
  said.push(words(doubt)); x.done();
  check("⭐ the doubt list is one job with its count, naming the Courses List's doubt filter", !!doubt && doubt.n === 3 && doubt.metric.indexOf("3 cards to rule on") === 0 && doubt.to === "#coci-lookup/list/doubt" && doubt.name === "Common subject in doubt"
    && G.parts[0].n === 3 && G.parts[0].words === "in doubt to rule on", JSON.stringify([doubt, G]).slice(0, 300));
  x = await model(doubtWith([]));
  check("⭐ an empty doubt list takes the job off the list", !x.job("doubt") && x.jobs().length > 3, x.jobs().map((it) => it.key).join());
  x.done();

  // ── (8) College Data Collection (Sam's card goals, 2026-12-02) ──
  x = await model(withHunt(OPEN_HUNT));
  const X = x.w.CPL_COMMONS_DATA, CM = X.model(DATA), top = x.job("topfix"), topKey = String((top || {}).to).slice("#collect/fix_".length);
  const reaches = (k, m) => (m || CM).colleges.filter((c) => (X.leversOf(c)[k] || 0) > 0).length, reach = reaches(topKey), most = Math.max.apply(null, Object.keys(CM.rule.levers).map((k) => reaches(k)));
  /* Two colleges with no catalog collected, so the list always holds some that wait. */
  const waits = clone(DATA); waits.colleges.slice(0, 2).forEach((c) => { c.harvested = false; });
  const WM = X.model(waits), stuckN = WM.colleges.filter((c) => X.catalogState(WM, c) === "stuck").length, fixN = reaches(topKey, WM);
  check("(8) ⭐ the top fix job names one fix and the colleges it reaches, the most of any fix", !!top && reach > 0 && top.n === reach && reach === most && top.metric === fmt(reach) + " college" + (reach === 1 ? "" : "s")
    && top.first === "The fix: " + (CM.rule.levers[topKey].what || topKey) + ".", JSON.stringify([top && top.metric, top && top.first, reach, most]));
  x.done();
  // College Data Collection itself opens filtered to a job's colleges, from the address
  const cw = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', { url: "https://example.org/index.html#collect/catalogs_stuck", runScripts: "dangerously" }).window;
  cw.fetch = (u) => { const f = String(u).split("?")[0]; return Promise.resolve(fs.existsSync(f) ? { ok: true, status: 200, json: () => Promise.resolve(f === "kb/status/commons_data.json" ? clone(waits) : J(f)) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) }); };
  cw.scrollTo = () => {};
  ["commons_program_records.js", "commons_data_sharing.js", "commons_data_integrations.js", "commons_eta_clock.js", "commons_data.js"].forEach((f) => cw.eval(fs.readFileSync(f, "utf8")));
  const shown = async (route) => { await cw.CPL_COMMONS_DATA.boot(cw.document.getElementById("root"), route); await settle(); return txt(cw.document.getElementById("cdd-shown")); };
  const stuck = await shown("catalogs_stuck"), fix = await shown("fix_" + topKey);
  check("(8) ⭐ #collect/catalogs_stuck opens College Data Collection filtered to those colleges", stuckN >= 2 && stuck.indexOf("Showing " + stuckN + " of " + CM.colleges.length + ": Catalogs: waiting on a person or a fix") === 0, stuck);
  check("(8) and the top fix's address opens the colleges it reaches", fix.indexOf("Showing " + fixN + " of ") === 0, fix);

  // ── the plain words: every job's, and the Collect bar's six tabs ──
  const w = await bar("#commons/bar/colleges", { "kb/status/commons_data.json": Object.assign(clone(waits), { blocked_hunt: OPEN_HUNT }) });
  const over = w.document.getElementById("cmn-over").cloneNode(true), panels = over.querySelectorAll('[id^="cmf-cview-"][role="tabpanel"]').length;
  /* (8) in the bar: the two colleges with no catalog collected, by the row the Catalogs tab draws for each. */
  const two8 = waits.colleges.slice(0, 2).map((c) => w.CPL_COMMONS_DATA.slugOf(c)), rows8 = two8.map((slug) => {
    const r = over.querySelector('#cmf-cview-catalogs [aria-label="Catalogs by college"] tr[data-college="' + slug + '"]');
    return r ? [r.children[1], r.children[3]].map(txt).join(" | ") + " | " + r.querySelector("a").getAttribute("href") : "no row for " + slug;
  });
  check("(8) the stuck colleges name the fix the file records, each opening its row", rows8.length === 2 && rows8.every((s, i) => s === "stuck on a person or a fix | no catalog collected yet | #commons/bar/colleges/college/" + two8[i]), rows8.join("; "));
  over.querySelectorAll("#cmf-cview-sources tbody").forEach((b) => b.remove());   /* its rows print the hunt file's notes */
  const all6 = [txt(over)].concat(said), labels = Array.from(over.querySelectorAll("h2, h3, h4, summary, button, a, dt, th")).map(txt).filter(Boolean).concat(jobs.map((it) => it.name));
  const found = (list, re) => list.map((s) => (s.match(new RegExp(".{0,40}(?:" + re.source + ").{0,20}", re.flags)) || [""])[0]).filter(Boolean).slice(0, 3).join(" | ");
  const never = (name, list, re) => { const f = found(list, re); check(name, panels === 6 && list.length > 10 && !f, panels + " tabs | " + f); };
  /* Sam, 2026-11-24: "don't refer to cobix as, like sky, it is an internal tool". The page names COBI. */
  never("⭐ the bar and the jobs never name COBIx or Sky", all6, /COBIx|\bSky\b/);
  never("⭐ no label opens on What, When, How or Why", labels, /^(?:what|when|how|why)\b/i);
  never("⭐ no Z time and no UTC in the bar or a job", all6, /\d\d:\d\dZ\b|\bUTC\b/);
  never("no glyph in a job's words", said, /[\u2190-\u21FF\u2600-\u27BF\u{1F300}-\u{1FAFF}]/u);
  never("(6) ⭐ no Counting Method, Calculation Method or More detail control survives", labels, /Counting Method|Calculation Method|^More detail$/i);
  over.querySelectorAll("#cmf-cview-sources").forEach((b) => b.remove());   /* its heading counts the hunt file's own kinds */
  const five = Array.from(over.querySelectorAll('[role="tabpanel"]')).map(txt), coder = found(five, /\bfold(?:s|ed)?\b|\bqueue\b/i);
  check("⭐ no coder words on the bar's five other tabs: fold or queue", five.length === 5 && five.every((s) => s.length > 100) && !coder, five.map((s) => s.length).join() + " | " + coder);
  check("tokens only: a raw hex only in the token block", SRC.split("\n").filter((l) => /#[0-9A-Fa-f]{6}\b/.test(l) && !/^\s*\/\//.test(l)).every((l) => /--cmf-[a-z-]+:#/.test(l)));
  check("American spelling", !/\b(colour|behaviour|organisation|analyse|centre|catalogue|whilst|amongst)\b/i.test(SRC));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  [" + r[2] + "]")));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
