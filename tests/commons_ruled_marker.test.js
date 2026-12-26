// What a person already ruled shows as ruled (Sam, 2026-12-01, 3:34 to 3:42 PM PT: the Priority List did not show that he
// ruled on a card or on items inside it, and he does not want to re-open settled calls; "small is good"). The filed rulings
// are kb/reference/rulings_waiting.json, read with their live rows by window.CPL_COMMONS_RULINGS (commons_front.js). They
// show in two places: a job of the Priority List, which is data now (scripts/build_priority_items.js), and a mark on a row
// of the old Subjects list (commons_subjects.js: #commons/subjects/held and #commons/subjects/statewide).
// The page that drew the list and its Detailed View is gone, so nothing here reads a drawn card.
//
// WHAT THIS GUARDS (each a way a settled call would read as open, or a figure would count it twice):
//   (R1) ⭐ with no live row, the held job counts only the code with no ruling, and its line says how many were acted on,
//        the latest day, and that they wait to apply;
//   (R2) ⭐ a ruled row of the list says "Acted on this Dec 1, 2026", linked to its source, and that it waits on COBI; a
//        source that is no safe address gets no link;
//   (R3) ⭐ once the live rows exist the entries read applied, the count does not move (no double subtraction), and the
//        words lose "waiting"; an entry reads applied only on a row with its key, its field and its value;
//   (R4) a job with every item ruled leaves the list, and nothing else does;
//   (R5) ⭐ Accounting: the four codes carry "Replaces the Nov 24, 2026 Business save", applied once the live row reads
//        Accounting;
//   (R6) a failed live read leaves every entry waiting, as the file says;
//   (R7) nothing reads reviewer_email, and no text counts a person's confirm;
//   (R8) one phrase and one rule everywhere (Sam, 2026-12-02, 3:20 and 3:22 PM PT): the newest act first and the earlier
//        ones under it; a job acted on gets a prompt that opens with what was done, leaves the finished step out and asks
//        for the next need, from the same pillar states the file carries;
//   (R9) ⭐ a subject ruling whose statewide filing COBI owes is said in words, with the soonest recheck; a settled one is gone;
//   (R10) ⭐ a job's line names 3 of the items ruled on, each with its day, then "and N more"; 3 or fewer read whole (COBIx's
//        note on #4276 and #4277).
// Run from repo root: `npm test` (or `node tests/commons_ruled_marker.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

const SRC = ["commons_progress.js", "commons_program_records.js", "commons_jobs.js", "commons_front.js", "commons_subjects.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const FRONT = SRC[3], SUBJ = SRC[4];
const RULINGS = J("kb/reference/rulings_waiting.json"), HELD_RULINGS = RULINGS.rulings.filter((e) => e.job === "held");
const ACCT = ["ACC", "ACCT", "ACCTG", "ACTG"];
/* The held list: the committed file's codes that hold shell titles alone (a decision frees none of those), and two codes a
   decision frees, each as it stood while it was held, so the nightly sync never moves these checks (S763, S764):
   Coastline's SPED (CCC000444207), ruled DSPN on Dec 1, and City College of San Francisco's HLTH (CCC000613705), with no
   ruling on file. */
const SHELL = "shell_title_no_convention";
const pin = (code, name, college, number, reason, title) => ({ code, key: code, held: 1, pairs: 1, spellings: [code], printed_names: [name], by_reason: { [reason]: 1 },
  near_entries: [], statewide_vote: null, subject_map: {}, suggestion: null,
  colleges: [{ college, control_numbers: [number], held: 1, printed_name: name, reasons: [reason] }], examples: [{ college, title }] });
const HELD = J("kb/status/held_subject_codes.json");
HELD.codes = HELD.codes.filter((c) => c.code !== "SPED" && c.code !== "HLTH" && Object.keys(c.by_reason || {}).every((r) => r === SHELL))
  .concat([pin("SPED", "Special Education", "Coastline Community College", "CCC000444207", "no_route_gives_a_subj4", "Art"),
    pin("HLTH", "Community & Public Health", "City College of San Francisco", "CCC000613705", "route_i_below_its_floor", "CPR")]);
const FIX = { "kb/status/held_subject_codes.json": HELD };
const REST = "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/";
const ME = { email: "a@rccd.edu", access_token: "tok.en.x", refresh_token: "r" };
const safeHref = (h) => typeof h === "string" && (/^#[A-Za-z0-9_.~\/-]+$/.test(h) || /^https:\/\//.test(h));

/* The live rows the approved saves become once #4057 applies, with the Accounting filing on top when asked. */
function liveRows(acct) {
  const rows = HELD_RULINGS.map((e) => ({ course_id: e.item_key, field: e.field, value: JSON.stringify(Object.assign({ decided_by: "Sam", decided_at: "2026-12-01" }, e.value)), reviewed_at: "2026-12-02T03:00:00Z" }));
  return rows.concat(ACCT.map((c) => ({ course_id: "_SUBJ_DISC::" + c, field: "subject_discipline_confirm", value: acct ? "Accounting" : "Business", reviewed_at: "2026-11-24T12:46:40Z" })));
}

const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 80; i++) await tick(); }
/* The Subjects list at its address, over the committed files. rows: what kb_curation answers; restFails: it answers 500. The
   test loads the rulings itself and waits for their live read before the list draws. */
async function list(hash, opt) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, asked = [];
  w.Element.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { get: () => ME, isFresh: () => true, ensureFresh: () => Promise.resolve(ME), viewAddress: () => {},
    authHeaders: (x) => Object.assign({ apikey: "ANON", Authorization: "Bearer " + ME.access_token }, x || {}) };
  w.fetch = function (url) {
    const u = decodeURIComponent(String(url)), path = u.split("?")[0], ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))) });
    if (u.indexOf(REST) === 0) {
      asked.push(u);
      if (opt.restFails) return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve([]) });
      /* The id list runs to the parenthesis that closes it: a held title may hold its own, as in "(ACE CR)" (main red, 2026-12-12). */
      const ids = /course_id=in\.\((.*)\)(?=&|$)/.exec(u), field = /field=eq\.([a-z_]+)/.exec(u), like = /course_id=like\.([^&]*)/.exec(u);
      return ok((opt.rows || []).filter((r) => (!field || r.field === field[1]) && (!ids || ids[1].indexOf('"' + r.course_id + '"') >= 0) && (!like || r.course_id.indexOf(like[1].replace(/[%*]$/, "")) === 0)));
    }
    if (FIX[path]) return ok(FIX[path]);
    if (fs.existsSync(path) && /\.json$/.test(path)) return ok(J(path));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SRC.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  const R = w.CPL_COMMONS_RULINGS;
  await w.CPL_COMMONS.boot(); await settle();   /* the list reads the filed rulings itself: loading them here hid a list that drew no mark */
  const rows = Array.from(w.document.querySelectorAll("#commons-root tbody tr[data-code]"));
  return { w, d: w.document, R, F: w.CPL_COMMONS_FRONT, asked, rows, ruled: rows.filter((tr) => tr.querySelector(".cmf-ruled")),
    said: (code) => txt((rows.find((tr) => tr.getAttribute("data-code") === code) || w.document.createElement("p")).querySelector(".cmf-ruled")), ask: txt(w.document.getElementById("csb-held-ask")) };
}
const states = (x, job) => x.R.list().filter((e) => e.job === job).map((e) => e.state);
const WAITS = "Acted on this Dec 1, 2026, waiting for COBI to apply.", STAMP = { now: "2026-12-26T00:00:00Z", head: "0".repeat(40) };

(async function () {
  /* (R1) the Priority List over the files alone: the build's live read always fails */
  const doc = await B.build(Object.assign({ files: FIX }, STAMP)), held = doc.items.find((x) => x.id === "held");
  check("(R1) ⭐ the held job reads 1 code and 1 course; acted on 1 more, latest Dec 1, 2026, waiting to apply",
    held && held.n === 1 && held.metric === "1 local code; a decision frees 1 course for an M-ID; acted on 1 more, latest Dec 1, 2026, waiting to apply", held && held.metric);
  let x = await list("#commons/subjects/held", {});
  const first = x;
  check("(R1) every held entry reads waiting while no live row exists", states(x, "held").length === HELD_RULINGS.length && states(x, "held").every((s) => s === "waiting") && x.R.list().length === RULINGS.rulings.length, states(x, "held").join());

  /* (R2) the mark on the list's rows */
  check("(R2) ⭐ a ruled row of the held codes reads Acted on this Dec 1, 2026, waiting for COBI to apply", x.said("SPED") === WAITS && x.ruled.every((tr) => txt(tr.querySelector(".cmf-ruled")) === WAITS), x.ruled.map((tr) => txt(tr.querySelector(".cmf-ruled"))).join(" | "));
  check("(R2) ⭐ each mark links the source of a ruling on that code, and the link passes safeHref", x.ruled.length > 0 && x.ruled.every((tr) => {
    const a = tr.querySelector(".cmf-ruled a"), h = a && a.getAttribute("href");
    return safeHref(h) && HELD_RULINGS.some((e) => e.code === tr.getAttribute("data-code") && e.source === h); }), x.ruled.map((tr) => tr.getAttribute("data-code")).join());
  check("(R2) of the codes a decision frees, the one with no ruling is HLTH, and the view asks for it alone", x.rows.filter((tr) => /A decision frees [1-9]/.test(txt(tr)) && !tr.querySelector(".cmf-ruled")).map((tr) => tr.getAttribute("data-code")).join() === "HLTH"
    && /^1 local code needs a common subject code; a decision frees 1 course for an M-ID\./.test(x.ask), x.ask);
  const bad = ["javascript:alert(1)", "http://example.org/", "//example.org/", "", null].map((source) => x.R.mark([{ date: "2026-12-01", state: "waiting", source }]));
  check("(R2) ⭐ a source that is no safe address keeps its words and gets no link", bad.every((m) => txt(m) === WAITS && !m.querySelector("a")), bad.map((m) => m.outerHTML).join(" "));

  /* (R8) one phrase, one rule */
  {
    const F = x.F;
    check("(R8) the date reads Mon D, YYYY", F.actDay("2026-12-02") === "Dec 2, 2026" && F.actDay("2026-11-09T15:01:58Z") === "Nov 9, 2026", F.actDay("2026-12-02"));
    const two = F.rulingMark([{ date: "2026-12-01", who: "Sam", state: "applied", words: "Approved: PHTO files under PHOT." },
      { date: "2026-12-02", who: "Sam", state: "waiting", words: "Replaced: PHTO files under PHOT2." }]);
    const more = two.querySelector("details.cmf-acted-more");
    check("(R8) ⭐ collapsed, the mark shows the latest action; Earlier actions lists the rest with their dates",
      txt(two.firstChild) === "Acted on this Dec 2, 2026" && more && !more.open && txt(more.querySelector("summary")) === "Earlier actions" &&
      txt(more.querySelector("li")) === "Dec 1, 2026: Approved: PHTO files under PHOT.", txt(two));
    check("(R8) the mark names no person", !/\bSam\b/.test(txt(two)), txt(two));
    // The base note's examples, from the one rule (jobStates).
    const cor = F.jobStates({ key: "cor", pillar: "Collect" }), pick = F.jobStates({ key: "held", pillar: "Curate" });
    check("(R8) ⭐ one rule: COR reads Collect needs action, Curate and Connect wait on Collect; a subject pick reads Curate needs action",
      cor.Collect === "needs action" && cor.Curate === "waits on Collect" && cor.Connect === "waits on Collect"
        && pick.Collect === "done" && pick.Curate === "needs action" && pick.Connect === "waits on Curate", JSON.stringify([cor, pick]));
    check("(R8) ⭐ every item of the list says where Collect, Curate and Connect stand, each in words", doc.items.length > 0
      && doc.items.every((it) => Object.keys(it.pillars).join() === "Collect,Curate,Connect" && Object.values(it.pillars).every((s) => /^(needs action|COBI is working on it|waits on (Collect|Curate)|done)$/.test(s))),
      doc.items.map((it) => it.id + " " + JSON.stringify(it.pillars)).slice(0, 3).join(" | "));
    check("(R8) a job that blocks the next wave is marked so, the held codes among them", held.wave === true && doc.items.filter((it) => it.wave).every((it) => /^(held|hunt|catalogs)$/.test(it.id)), doc.items.filter((it) => it.wave).map((it) => it.id).join());
    const rank = (s) => s === "needs action" ? 3 : s === "COBI is working on it" ? 2 : /^waits on /.test(s) ? 1 : 0, busy = doc.card_items.filter((c) => c.jobs.length);
    check("(R8) ⭐ a card reads each pillar at its open jobs' strongest state", busy.length > 0 && busy.every((c) => Object.keys(c.pillars).join() === "Collect,Curate,Connect"
      && Object.keys(c.pillars).every((p) => rank(c.pillars[p]) === Math.max(...doc.items.filter((it) => it.card === c.card).map((it) => rank(it.pillars[p]))))), busy.map((c) => c.card + " " + JSON.stringify(c.pillars)).join(" | "));
    check("(R8) ⭐ the held job's acts are its own rulings, newest first: Dec 1, 2026, approved, the code, its college and the code it files under", held.sam_acted.length === HELD_RULINGS.length
      && held.sam_acted[0].date === "2026-12-01" && /^approved: [A-Z]+ at [^;]+ files under [A-Z]+/.test(held.sam_acted[0].what) && held.sam_acted.every((a, i, L) => !i || L[i - 1].date >= a.date), JSON.stringify(held.sam_acted[0]));
    check("(R8) ⭐ a job acted on gets a prompt that opens with what was done",
      /^COBI, lightning round: job \d+ of \d+ \(held\) on CPL Commons \(Curate\)\.\nActed on this Dec 1, 2026: approved: [A-Z]+ at [^;]+ files under [A-Z]+/.test(held.prompt), held.prompt.slice(0, 300));
    check("(R8) ⭐ it leaves the finished step out and names the next one from the pillar states",
      !/I can rule on:/.test(held.prompt) && /\nJob: .+, what is still open\.\n/.test(held.prompt) && held.next_need === "Curate: needs action; Connect: waits on Curate" && held.prompt.indexOf("\nNext need: " + held.next_need + ".\n") >= 0, held.prompt);
    const fresh = F.jobNote({ key: "nojob", pillar: "Collect", name: "X", metric: "1 item", counted: "c", first: "f", rule: "r", holds: "h", to: "#x" }, 1, 1);
    check("(R8) a job no one has acted on keeps the full prompt", /I can rule on: r/.test(fresh) && !/Acted/.test(fresh), fresh);
  }

  /* (R3) the rows land: applied, no double subtraction */
  x = await list("#commons/subjects/held", { rows: liveRows(false) });
  check("(R3) ⭐ with a live row for each key, every held entry reads applied", states(x, "held").length > 0 && states(x, "held").every((s) => s === "applied"), states(x, "held").join());
  const split = x.F.heldSplit(HELD);
  check("(R3) ⭐ the count does not move, on the job or the list", split.decidable === 1 && split.decidableCodes === 1 && split.ruledCodes === 1 && x.ask === first.ask, JSON.stringify([split.decidable, split.decidableCodes, split.ruledCodes, x.ask]));
  check("(R3) ⭐ the job's words and the row's mark lose waiting", x.R.tail(split.ruledCodes, split.ruledEntries) === "acted on 1 more, latest Dec 1, 2026" && x.said("SPED") === "Acted on this Dec 1, 2026."
    && x.ruled.map((tr) => tr.getAttribute("data-code")).join() === first.ruled.map((tr) => tr.getAttribute("data-code")).join(), x.said("SPED"));
  check("(R5) a Business row is not the Accounting ruling: those entries stay waiting", states(x, "statewide").length === ACCT.length && states(x, "statewide").every((s) => s === "waiting"));
  /* An entry is applied by a row with its own key, field and value, and by nothing near it. */
  const E = { job: "held", item_key: "SUBJ:x|ART|credit", field: "subject_decision", value: { common_code: "ARTS" } }, W = Object.assign({}, E, { value: "Accounting" }), ANY = Object.assign({}, E, { value: null });
  const read = (e, row) => { const a = x.R.apply([e], [Object.assign({ course_id: E.item_key, field: E.field, reviewed_at: "2026-12-02T03:00:00Z" }, row)])[0]; return a.state + " " + a.live_at; }, YES = "applied 2026-12-02T03:00:00Z", NO = "waiting null";
  check("(R3) ⭐ an entry reads applied on a row that holds its value, whatever else the row carries", read(E, { value: '{"common_code":"ARTS","decided_by":"a"}' }) === YES && read(E, { value: { common_code: "ARTS" } }) === YES
    && read(W, { value: " Accounting " }) === YES && read(W, { value: '"Accounting"' }) === YES && read(ANY, { value: "x" }) === YES);
  const near = [[E, { value: '{"common_code":"ENGL"}' }], [E, { value: "ARTS" }], [E, { value: null }], [W, { value: "Business" }], [W, { value: null }], [E, { value: '{"common_code":"ARTS"}', field: "subject_title" }], [E, { value: '{"common_code":"ARTS"}', course_id: "SUBJ:y|ART|credit" }]];
  check("(R3) ⭐ another value, field or key leaves it waiting", near.every((n) => read(n[0], n[1]) === NO), near.map((n) => read(n[0], n[1])).join(" | "));

  /* (R4) every item ruled: the job leaves */
  const more = JSON.parse(JSON.stringify(RULINGS));
  more.rulings.push({ job: "held", item_key: "SUBJ:city_college_of_san_francisco|HLTH|credit", field: "subject_decision", slug: "city_college_of_san_francisco", college: "City College of San Francisco", code: "HLTH", date: "2026-12-01", who: "Sam", words: "t", value: { common_code: "HLTH" }, source: "#commons/subjects/held", replaces: null });
  const all = await B.build(Object.assign({ files: Object.assign({ "kb/reference/rulings_waiting.json": more }, FIX) }, STAMP)), ids = (d) => d.items.map((it) => it.id).sort().join();
  check("(R4) a job with every item ruled leaves the list, and nothing else does", ids(all) === doc.items.map((it) => it.id).filter((id) => id !== "held").sort().join(), ids(all));

  /* (R5) Accounting, on the statewide list: the codes sit under BUSI until the filing lands, then under ACCT */
  check("(R5) the four Accounting codes each have a ruling", ACCT.every((c) => x.R.at("statewide", [c], "", "").length === 1));
  x = await list("#commons/subjects/statewide/code/BUSI", { rows: liveRows(false) });
  check("(R5) ⭐ the statewide list's Accounting marks name the save they replace, waiting", ACCT.every((c) => x.said(c) === "Acted on this Dec 1, 2026: Accounting. Replaces the Nov 24, 2026 Business save, waiting for COBI to apply."), ACCT.map((c) => c + " " + x.said(c)).join(" | "));
  x = await list("#commons/subjects/statewide/code/ACCT", { rows: liveRows(true) });
  check("(R5) ⭐ once the live row reads Accounting, the marks read applied", states(x, "statewide").every((s) => s === "applied") && ACCT.every((c) => x.said(c) === "Acted on this Dec 1, 2026: Accounting. Replaces the Nov 24, 2026 Business save."), ACCT.map((c) => c + " " + x.said(c)).join(" | "));

  /* (R6) a failed live read */
  x = await list("#commons/subjects/held", { restFails: true });
  check("(R6) a failed live read leaves every entry waiting and the list as the files say", x.R.list().length === RULINGS.rulings.length && x.R.list().every((e) => e.state === "waiting") && x.said("SPED") === WAITS && x.ask === first.ask && /HTTP 500/.test(x.R.RULED.error), x.R.RULED.error + " " + x.ask);

  /* (R7) */
  const block = FRONT.slice(FRONT.indexOf("var RULED = {"), FRONT.indexOf("window.CPL_COMMONS_RULINGS ="));
  const rq = x.asked.filter((u) => u.indexOf('"_SUBJ_DISC::ACC"') >= 0);
  check("(R7) the rulings reader asks for no reviewer_email", rq.length > 0 && block.length > 500 && !/reviewer_email/.test(block) && rq.every((u) => !/reviewer_email/.test(u)), rq.length + " " + block.length);
  check("(R7) no text says confirmed by a person", !/confirmed by a person/i.test(FRONT + SUBJ + JSON.stringify(doc)));
  check("(R7) every entry's source is one the page links", RULINGS.rulings.every((e) => safeHref(e.source) && x.w.CPL_COMMONS.safeHref(e.source) === e.source), RULINGS.rulings.filter((e) => !safeHref(e.source)).map((e) => e.source).join());

  /* (R9) ruled, with the statewide filing owed (KIN to KINE and its like, 2026-12-16): COBI's job, never a person's */
  const owed = (settled) => {
    const S = J("kb/status/commons.json"), row = (local, common, subject, on, recheck, held, done) => ({ local_code: local, common_code: common, common_subject: subject, ruled_by: "Sam", ruled_on: on, filing_owed_by: "COBI", recheck_on: recheck,
      settled: done ? { discipline: subject, at: "2026-12-15" } : null, cards: 21, to_confirm: 18, remint_held: held });
    S.rows.find((r) => r.key === "course").facts.to_confirm = { cards: 40, disciplines: 1, batch1: 7, pending: 18, remint_held: 4, by_discipline: [{ discipline: "Biology", code: "BIOL", cards: 40, batch1: 7, pending: 0, first: "BIOL M1010" }],
      filings_owed: [row("CHICANO", "ETHN", "Ethnic Studies", "2026-12-15", "2026-12-21", 1, settled), row("KIN", "KINE", "Kinesiology", "2026-12-16", "2026-12-18", 3, settled), row("PE", "KINE", "Kinesiology", "2026-12-01", "2026-12-03", 0, true)] };
    return { "kb/status/commons.json": S };
  };
  const jobsOf = async (files) => { const p = await B.loadPage({ files }), items = p.F.jobItems(p.M, p.F.needsModel(p.M), {}); p.w.close(); return (k) => items.find((it) => it.key === k); };
  const made = await jobsOf(owed(false)), done = await jobsOf(owed(true)), sj = made("subjrule");
  check("(R9) ⭐ each ruling reads local subject to common subject, with its day and what it holds; the settled one is gone", sj && sj.metric === "2 rulings made, statewide filing owed by COBI: local subject CHICANO to common subject ETHN Ethnic Studies (ruled 2026-12-15; 1 held remint group, 21 cards hold a course under it); "
    + "local subject KIN to common subject KINE Kinesiology (ruled 2026-12-16; 3 held remint groups, 21 cards hold a course under it); together 4 of the 4 remint groups held for a subject filing" && sj.first === "Local subject CHICANO to common subject ETHN Ethnic Studies.", sj && sj.metric);
  check("(R9) ⭐ the job is COBI's and takes the soonest recheck, and the confirm job names the same day", sj && sj.owner === "COBI" && sj.cobi === true && sj.recheck === "2026-12-18"
    && made("confirm").metric.endsWith("; 18 wait on a statewide subject filing COBI owes, recheck 2026-12-18"), sj && sj.recheck + " " + made("confirm").metric);
  check("(R9) with every filing settled there is no such job, and no day to name", !done("subjrule") && done("confirm").metric.endsWith("; 18 wait on a statewide subject filing COBI owes"), done("confirm").metric);

  /* (R10) the ruled names in a job's line, on the two jobs the C-ID pattern folds leave: 9 M-IDs with no member left and 12
     flagged courses of the test's own, so the fold file's next build never moves these checks */
  const cap = first.F.capNames, AT = { date: "2026-12-06", at: "2026-12-06T09:00:00-08:00", who: "Sam" }, some = (n, make) => Array.from({ length: n }, (_, i) => make(i + 1));
  check("(R10) ⭐ under the cap the list is whole", cap(["a", "b"]) === "a, b" && cap(["a", "b", "c"]) === "a, b, c", cap(["a", "b", "c"]));
  check("(R10) ⭐ over the cap: 3 names and N more", cap(["a", "b", "c", "d"]) === "a, b, c and 1 more" && cap(["a", "b", "c", "d", "e", "f"]) === "a, b, c and 3 more", cap(["a", "b", "c", "d"]));
  const GONE = some(9, (i) => ({ mid: "ARTS M101" + i, title: "Drawing " + i })), LOOK = some(12, (i) => ({ college: "College " + i, course: "ART " + i, title: "Drawing " + i, from_mid: "ARTS M1001", target: "ARTS 110", control_number: "CCC0001000" + (10 + i) }));
  const folds = (retired, kept) => jobsOf({ "kb/reference/cid_pattern_folds.json": Object.assign(J("kb/reference/cid_pattern_folds.json"), { emptied_mids: GONE, flagged_for_review: LOOK }),
    "kb/reference/foldretire_rulings.json": { rulings: GONE.slice(0, retired).map((r) => Object.assign({ ruling: "retire" }, r, AT)) }, "kb/reference/foldlook_rulings.json": { rulings: LOOK.slice(0, kept).map((r) => Object.assign({ ruling: "keep" }, r, AT)) } });
  const few = await folds(3, 2), many = await folds(7, 12), said = (jobs, key) => (jobs(key) || {}).metric || "no job", MIDS = "ARTS M1011 Dec 6, 2026, ARTS M1012 Dec 6, 2026, ARTS M1013 Dec 6, 2026", TWO = "College 1 ART 1 Dec 6, 2026, College 2 ART 2 Dec 6, 2026";
  check("(R10) foldretire with 3 ruled names all 3, no tail", said(few, "foldretire") === "6 M-IDs with no member left, to retire; acted on 3 more: " + MIDS, said(few, "foldretire"));
  check("(R10) ⭐ foldretire with 7 ruled names 3 and 4 more", said(many, "foldretire") === "2 M-IDs with no member left, to retire; acted on 7 more: " + MIDS + " and 4 more", said(many, "foldretire"));
  check("(R10) foldlook with 2 ruled names both, no tail", said(few, "foldlook") === "10 courses to fold or keep; acted on 2 more: " + TWO, said(few, "foldlook"));
  check("(R10) ⭐ foldlook with all 12 flagged courses ruled names 3 and 9 more", said(many, "foldlook") === "0 courses to fold or keep; acted on 12 more: " + TWO + ", College 3 ART 3 Dec 6, 2026 and 9 more", said(many, "foldlook"));

  let pass = 0;
  results.forEach((r) => { console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  [" + r[2] + "]")); if (r[1]) pass++; });
  console.log(pass + "/" + results.length + " passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
