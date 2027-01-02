// What waits on a person: the decision record, and the jobs a decision or a confirm moves. First written in S687 for
// issue 3566, after Sam got lost on the live page (10:34 AM PT, Nov 19, 2026, relayed by COBIx). College Collections
// replaced that page (Sam, 2026-12-25), so the job list is read here as data, from scripts/build_priority_items.js.
//
// WHAT THIS GUARDS:
//   (A) ⭐ a settled decision shown as open. The Nov 18 slash-titles ruling ("they stay as printed") shows exactly once in
//       the decision record, as decided, with Change it, and no job names it. The record and the job list read one
//       decisions list (CPL_COMMONS.decisions).
//   (A) ⭐ the college wording rule leads what waits while it has no answer, with the POST Basic Academy example, and
//       leaves for the decided ones once it is answered or a reviewer marks it done. A call's address is checked before
//       it becomes a link.
//   (B) ⭐ the way back to the Commons stays on a tab that redraws itself (Sam, 2026-11-24: "there's no link back to
//       commons, so user gets stranded"). It stores nothing. tests/commons_way_back.test.js holds where it appears.
//   (C) the held exhibit titles are one job, with the status file's count, and no job at zero.
//   (6) ⭐ #collect and the Commons show one program-records count and date from one input, computed in one file.
//   (7) ⭐ an outline's state: a loaded course outranks an old note (S761; Sam, 2026-12-01: "Load, don't hold").
//   (D) ⭐ Disciplines to confirm (Sam, 2026-12-16): while any counted card carries the seed-untouched tag, a numbered job
//       opens #coci-lookup/list/seedless (the guard fails a list without one); batch 1 ranks first; the subject rulings
//       made whose statewide filing COBI owes are COBI's job, with their held remint groups; the Courses goal line names
//       the in-doubt cards and the disciplines to confirm.
//   (E) ⭐ the held subject codes' job counts only what a decision frees (Sam, 2026-11-29), at each college that holds one. The
//       job that reaches more courses leads (Sam, 2026-12-31), and a tie goes to the one that blocks the next wave.
//   (F) every job in plain words: no glyph, no internal name and no UTC stamp. ⭐ Each opens a live address on this site.
//       ⭐ A bot's link is one scheme and one whole UUID, so a wrong id or scheme in the registry never makes another link
//       (Sam, 2026-11-30). ⭐ The rulings a round reads live are read to the last page.
//
// Run from repo root: `npm test` (or `node tests/commons_needs_you.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const B = require("../scripts/build_priority_items.js"), MAP = require("../scripts/cc_link_map.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const read = (f) => fs.readFileSync(f, "utf8"), J = (f) => JSON.parse(read(f)), copy = (o) => JSON.parse(JSON.stringify(o));

const COMMONS = read("commons.js"), BACK = read("commons_back.js"), PRG = read("commons_program_records.js"), DATA = read("commons_data.js"), ETA = read("commons_eta_clock.js");
const SLASH = "Eight titles that join two whole names with a slash: write and, or keep the slash?";
const WORDING = "cr-college-wording-rule", STATUS = J("kb/status/commons.json");

/* The run logs: the slash call answered (Sam, Nov 18), the wording rule open, whatever later checkpoints write. The open
   exhibit call stands on an earlier reference than the wording rule, so the rule's place first is its own. */
function runLog(key) {
  const q = J("kb/status/" + key + ".json");
  if (key === "exhibit") {
    q.calls = q.calls.filter((c) => c.todo_id !== "slash-whole-name-titles-s679").concat([{ title: SLASH, text: "The eight titles.", if_no_reply: "They stay as printed.",
      view: { href: "#exhibits", text: "Open the Exhibits List" }, todo_id: "slash-whole-name-titles-s679", answer: { by: "Sam", at: "2026-11-18", words: "They stay as printed." } },
      { title: "An exhibit call: keep the printed title?", text: "One title.", view: { href: "#exhibits", text: "Open the Exhibits List" }, todo_id: "exhibit-fixture" }]);
  }
  if (key === "cr") {
    q.calls = q.calls.filter((c) => c.todo_id !== WORDING);
    q.calls.unshift({ title: "The college wording rule: keep the colleges' wording where an official number reaches a group whose title shares no word with it?",
      text: "36 groups. One example: the POST Basic Academy wording \"3 hours in Physical Training and Health Education (CSU GE Area E)\" is tied to C-ID AJ 110, \"Introduction to Criminal Justice.\" These 36 are a different list from the 36 exhibit titles a person saved this morning; they share only the count.",
      if_no_reply: "The 36 groups wait for a check.", view: { href: "#commons/lists/crs/names", text: "Open the 36 groups" }, todo_id: WORDING });
  }
  return q;
}
const LOGS = {};
["exhibit", "cr", "course", "subjects"].forEach((k) => { LOGS["kb/status/" + k + ".json"] = runLog(k); });
/* The wording rule answered. */
const RULED = copy(LOGS);
RULED["kb/status/cr.json"].calls.find((c) => c.todo_id === WORDING).answer = { by: "Sam", at: "2026-11-20", words: "Keep the colleges' wording." };
/* COBIx's review of #3570, item 1: a call whose address is a script. */
const BAD = copy(LOGS);
BAD["kb/status/cr.json"].calls.push({ title: "A call whose address is a script", text: "x", view: { href: "javascript:alert(1)", text: "x" }, todo_id: "bad-href-fixture" });

const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 30; i++) await tick(); }
/* COBI at the decision record, with the panes its links open. o.files: files put in place of others; o.marks: the
   to-dos marked done, read only when o.reviewer is signed in, as cpl_session.js hands them over. */
async function record(o) {
  o = o || {};
  const body = ["commons", "exhibits", "program-requirements"].map((t) => '<div class="cpl-tab-pane" id="tab-' + t + '"><div class="main-container"><div id="' + t + '-root">Loading</div></div></div>').join("");
  const dom = new JSDOM("<!doctype html><html><head></head><body>" + body + "</body></html>", { url: "https://example.org/index.html#commons/details/decisions", runScripts: "dangerously" });
  const w = dom.window, calls = [], files = Object.assign({}, LOGS, o.files || {});
  w.Element.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { authHeaders: (x) => Object.assign({ apikey: "anon-key" }, x || {}) };
  if (o.reviewer) Object.assign(w.CPL_SESSION, { get: () => ({ email: "reviewer@example.org", refresh_token: "r" }), isFresh: () => true });
  w.fetch = function (url, init) {
    url = String(url); calls.push([url, init]);
    const f = url.split("?")[0], hit = url.indexOf("/queue_todo_done?") >= 0 ? o.marks || [] : files[f] || (fs.existsSync(f) ? J(f) : null);
    return Promise.resolve({ ok: !!hit, status: hit ? 200 : 404, json: () => (hit ? Promise.resolve(copy(hit)) : Promise.reject(new Error("404"))) });
  };
  [BACK, read("commons_progress.js"), COMMONS].forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  const x = { w: w, d: w.document, M: w.CPL_COMMONS, calls: calls, root: w.document.getElementById("commons-root") };
  x.open = () => txt(x.d.getElementById("cmn-rec-open")); x.done = () => txt(x.d.getElementById("cmn-rec-done"));
  x.waits = (id) => x.d.querySelector('#cmn-rec-open li[data-todo="' + id + '"]');
  x.go = async (hash) => { w.location.hash = hash; await settle(); w.dispatchEvent(new w.CustomEvent("cpl-tab-activated", { detail: { tab: hash.slice(1).split("/")[0] } })); await settle(); };
  await x.M.boot(); await settle();
  return x;
}
/* The job list as data over the committed files, with files put in place of others. change: [from, to] in commons_front.js
   as it is read; nothing on disk changes. */
async function list(files, change) {
  const real = fs.readFileSync;
  if (change) fs.readFileSync = function (p) { const t = real.apply(fs, arguments); return /commons_front\.js$/.test(String(p)) ? String(t).split(change[0]).join(change[1]) : t; };
  let p;
  try { p = await B.loadPage({ files: Object.assign({}, LOGS, files || {}) }); } finally { fs.readFileSync = real; }
  const all = p.F.jobItems(p.M, p.F.needsModel(p.M), p.M._opts), parts = p.F.droplist.splitJobs(all);
  return { F: p.F, M: p.M, w: p.w, all: all, sam: parts.sam, cobi: parts.cobi, get: (k) => all.find((j) => j.key === k),
    decisions: all.filter((j) => /^decision-/.test(j.key)), note: (j) => p.F.jobNote(j, 1, parts.sam.length) };
}
/* Every word a job says of its own; where it starts (first) is a college's own text. */
const words = (j) => [j.name, j.metric, j.sub, j.rule, j.holds, j.counted, j.owner].filter(Boolean).join(" ");
const GLYPH = /[\u2190-\u21FF\u2600-\u27BF\u{1F300}-\u{1FAFF}]/u;
/* The list with nothing changed but the run logs above; the last block reads its words. */
let base;

(async function () {
  // ── (A) the decision record ──
  const rec = await record();
  check("(A) ⭐ #commons/details/decisions draws the decision record, its heading focused", txt(rec.d.getElementById("cmn-rec-h")) === "Decision record" && rec.d.activeElement === rec.d.getElementById("cmn-rec-h"));
  check("(A) ⭐ the slash ruling shows exactly once, as decided", txt(rec.root).split(SLASH).length === 2 && rec.done().indexOf(SLASH) >= 0 && !/slash/.test(rec.open()));
  const slash = rec.d.querySelector('#cmn-rec-done li[data-todo="slash-whole-name-titles-s679"]'), change = slash && slash.querySelector("a.cmn-rec-change");
  check("(A) with the words decided, by whom and when, and a control to change it", /Decided by Sam on November 18, 2026: They stay as printed/.test(txt(slash))
    && txt(change) === "Change it" && change.getAttribute("href") === "#exhibits", txt(slash));
  const lead = (x) => (x.d.querySelector("#cmn-rec-open li") || { getAttribute: () => "" }).getAttribute("data-todo");
  check("(A) ⭐ the wording rule waits first in the record, ahead of an earlier reference's call", lead(rec) === WORDING && !!rec.waits("exhibit-fixture"), rec.open().slice(0, 200));
  check("(A) its words sit there: the examples, and the two 36s kept apart", /POST Basic Academy/.test(txt(rec.waits(WORDING))) && /C-ID AJ 110/.test(txt(rec.waits(WORDING)))
    && /different list from the 36 exhibit titles a person saved/.test(txt(rec.waits(WORDING))));
  check("(A) nothing is applied: the record writes nothing anywhere", rec.calls.length > 0 && !rec.calls.some((c) => c[1] && c[1].method && c[1].method !== "GET"));

  const ruled = await record({ files: RULED });
  /* Newest first: Sam's two Subjects answers of 2026-11-22 sit above the wording ruling of 2026-11-20. Its place is found, never pinned. */
  const done = Array.from(ruled.d.querySelectorAll("#cmn-rec-done li")), at = done.findIndex((li) => li.getAttribute("data-todo") === WORDING), above = done.slice(0, Math.max(at, 0)).map(txt).join(" ");
  check("(A) ⭐ once it is answered the record lists it as decided, newest first", !ruled.waits(WORDING) && at >= 1 && /noncredit subject title list/i.test(above) && /192 Cerritos courses/i.test(above), at + ": " + above.slice(0, 300));
  const bad = await record({ files: BAD });
  check("(A) a call whose address is a script waits in the record with no link to it", !!bad.waits("bad-href-fixture") && !bad.d.querySelector('a[href^="javascript"]'));

  // COBIx's review of #3570, item 2: Mark done's closings are read behind a reviewer sign-in only
  const LINE = /Sign in as a reviewer to hide items marked done\./;
  check("(A) ⭐ signed out, the record says signing in also hides the items already marked done", LINE.test(txt(rec.d.getElementById("cmn-rec-open").parentNode)));
  const marked = await record({ reviewer: true, marks: [{ project: "cr", todo_id: WORDING, by_email: "reviewer@example.org", at: "2026-11-19T20:00:00Z", note: "keep the wording", reopen: false }] });
  check("(A) ⭐ signed in, a call closed by Mark done leaves what waits, and the line goes", !marked.waits(WORDING) && !!marked.waits("exhibit-fixture") && !LINE.test(txt(marked.root)));
  check("(A) and the record lists it as decided by its mark", /Marked done: keep the wording/.test(marked.done()));
  const unmarked = await record({ reviewer: true, marks: [] });
  check("(A) signed in with no marks, the rule still waits and the line is not shown", !!unmarked.waits(WORDING) && !LINE.test(txt(unmarked.root)));

  // ── (A) the same decisions, as jobs ──
  base = await list();
  const first = base.decisions[0] || {};
  check("(A) ⭐ the college wording rule leads the decision jobs while it has no answer, and opens the names to check", first.todo === WORDING && first.name === "Decision waiting: The college wording rule" && first.to === "#commons/lists/crs/names", JSON.stringify(first.name));
  const logs = {};
  STATUS.rows.concat(STATUS.building || []).forEach((r) => { if (r.status_file) logs[r.key] = { Q: LOGS[r.status_file] || J(r.status_file) }; });
  const open = base.w.CPL_COMMONS.decisions(STATUS, logs).open.map((x) => x.call.todo_id);
  check("(A) ⭐ one decisions list: the decision jobs are decisions()'s open list, in its order", open.length >= 2 && base.decisions.map((j) => j.todo).join("|") === open.join("|"), base.decisions.map((j) => j.todo).join("|") + " / " + open.join("|"));
  check("(A) ⭐ no job names the slash ruling: a settled decision is never work", base.all.length > 5 && !base.all.some((j) => /slash/i.test(words(j))));
  const ruledList = await list(RULED);
  check("(A) ⭐ once it is answered, the wording rule is no job; the other call still is", ruledList.decisions.length === base.decisions.length - 1 && !ruledList.decisions.some((j) => j.todo === WORDING) && ruledList.decisions.some((j) => j.todo === "exhibit-fixture"));
  const badList = await list(BAD), badJob = badList.decisions.find((j) => j.todo === "bad-href-fixture");
  check("(A) ⭐ a call whose address is a script opens the decision record instead", !!badJob && badJob.name === "Decision waiting: A call whose address is a script" && badJob.to === "#commons/details/decisions", badJob && badJob.to);
  check("(A) ⭐ and its prompt names the record's address, never the script", !!badJob && /\nView: https:\/\/cpl-initiative\.github\.io\/cpl-project-tracker\/#commons\/details\/decisions\n/.test(badList.note(badJob)) && !/javascript:/i.test(badList.note(badJob)), badJob && badList.note(badJob));
  check("(A) a decision job is the COBI CTO bot's, by its prefix; a key no bot names has none", (base.F.botFor("decision-3") || {}).area === "COBI CTO" && base.F.botFor("nothing") === null);

  // ── (B) the way back, on a tab that redraws itself ──
  /* Sam, 2026-11-24 (S723): "the 417 link goes to Courses and Programs, which is good, but there's no link back to
     commons, so user gets stranded". That tab draws itself on arrival and clears its pane. */
  const toPrograms = copy(LOGS);
  toPrograms["kb/status/cr.json"].calls.push({ title: "A call on the programs list", text: "x", view: { href: "#program-requirements/list", text: "x" }, todo_id: "programs-fixture" });
  const out = await record({ files: toPrograms }), pane = out.d.getElementById("tab-program-requirements"), way = () => txt(pane.querySelector(":scope > #cpl-back-needs a"));
  out.waits("programs-fixture").querySelector("a").dispatchEvent(new out.w.MouseEvent("click", { bubbles: true, cancelable: true }));
  await out.go("#program-requirements/list");
  const arrived = way();
  pane.innerHTML = '<div class="main-container"><div id="program-requirements-root">Drawn</div></div>';
  const cleared = way(); await settle();
  check("(B) ⭐ a tab a Commons link opened keeps Back to CPL Commons when it redraws its own pane", arrived === "Back to CPL Commons" && cleared === "" && way() === "Back to CPL Commons", [arrived, cleared, way()].join(" | "));
  check("(B) nothing is stored for the way back", !/localStorage|sessionStorage|document\.cookie/.test(BACK));
  check("(B) the way back's CSS uses tokens only", /var\(--link-text\)/.test(BACK) && !/#[0-9a-fA-F]{3,8}\b/.test(BACK.slice(BACK.indexOf("var BACK_CSS"), BACK.indexOf("function ensureBackCss"))));

  // ── (C) the held exhibit titles ──
  /* The queue as a build leaves it, with n titles held. Fixed here, so the nightly fold never moves these checks. */
  const held = (n) => ({ "kb/status/commons.json": Object.assign(copy(STATUS), { queue: { reasons: [{ key: "unsure", items: n ? [{ ref: "exhibit", title: "Common Exhibit Reference", n: n, words: "titles held for a person",
    owner: "a curator (a merge would join two issuers 19, the classifier is unsure 12, the classifier's title has a course code left in 5)", open: "#exhibits/held" }] : [] }] } }) });
  const h36 = (await list(held(36))).get("exhibit"), h1 = (await list(held(1))).get("exhibit"), h0 = (await list(held(0))).get("exhibit");
  check("(C) ⭐ the held titles are one job, with the status file's count", !!h36 && h36.metric === "36 titles to name", h36 && h36.metric);
  check("(C) one title left keeps the job, and it opens the titles waiting for a name", !!h1 && h1.metric === "1 title to name" && h1.to === "#commons/lists/exhibits/titles", h1 && h1.metric + " " + h1.to);
  check("(C) with none held there is no such job", !h0);

  // ── (6) one program-records count and date ──
  /* One input for both: the headline file. (The Programs figure follows the catalog census once it is as new.) */
  const PR = J("kb/status/program-requirements.json"), one = J("kb/status/commons_data.json");
  delete one.catalog_coverage;
  const front = await list({ "kb/status/commons_data.json": one }), R = front.w.CPL_PROGRAM_RECORDS.compute(PR), line = front.F.phaseOne(front.M).lines.find((l) => l.key === "programs");
  const cw = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', { url: "https://example.org/index.html#collect", runScripts: "dangerously" }).window;
  const cfiles = { "kb/status/program-requirements.json": PR, "kb/status/commons_data.json": one, "kb/reference/industry_credential_skills.json": J("kb/reference/industry_credential_skills.json"), "kb/status/cdc_integrations.json": { integrations: [] } };
  cw.fetch = (u) => { const hit = cfiles[String(u).split("?")[0]]; return Promise.resolve(hit ? { ok: true, status: 200, json: () => Promise.resolve(copy(hit)) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) }); };
  cw.scrollTo = () => {};
  [PRG, read("commons_data_sharing.js"), read("commons_data_integrations.js"), ETA, DATA].forEach((s) => cw.eval(s));
  await cw.CPL_COMMONS_ETA.ready(cw.fetch);
  await cw.CPL_COMMONS_DATA.boot(cw.document.getElementById("root"), "");
  for (let i = 0; i < 10; i++) await tick();
  const day = (n) => (n == null ? null : new Date(n * 86400000).toISOString().slice(0, 10)), pair = R.complete.toLocaleString("en-US") + " of " + R.active.toLocaleString("en-US");
  const tile = txt(Array.from(cw.document.querySelectorAll(".cdd-tile")).find((t) => /Programs active in COCI complete/.test(txt(t))));
  check("(6) ⭐ #collect's programs active in COCI tile shows the Commons' count (" + pair + ")", tile.indexOf(pair) === 0 && front.M.programs.complete === R.complete && front.M.programs.active === R.active
    && line.left === R.left && line.of === R.target, tile + " " + JSON.stringify(line));
  const E = cw.CPL_COMMONS_ETA, C = E.base(cw.CPL_COMMONS_DATA.model(one), PR, cfiles["kb/reference/industry_credential_skills.json"]);
  const progDay = E.phase1(C, E.freshState(), null).parts.filter((p) => p.id === "programs")[0].now.day;
  /* One count, two stated rates (known since S812, in sight since the Offered denominator of 2026-12-15 left programs
     to collect): the Commons dates programs by the 14-day burndown, #collect's clock by the last 7 days' pace. Both
     read what is left from the one computation; while programs are left the two days can differ, and each follows
     from its own rate. Porting the burndown to the clock is open work, named in the lane. */
  const clockDay = R.left <= 0 ? R.lastN : R.gain > 0 ? R.lastN + Math.ceil(R.left / (R.gain / R.span)) : null;
  check("(6) ⭐ #collect's program-records date and the Commons' date (" + day(R.doneN) + ") count the same programs left, each by its own stated rate",
    C.remaining === R.left && C.target === R.target && progDay === clockDay && (R.left > 0 || progDay === R.doneN) && line.eta === day(R.doneN), JSON.stringify([progDay, clockDay, R.doneN, C.remaining, R.left, line.eta]));
  const FRONT = read("commons_jobs.js") + "\n" + read("commons_front.js");
  check("(6) ⭐ computed in one file: no page keeps its own COCI-only count or its own target",
    !/\b713\b/.test(FRONT) && !/\b713\b/.test(ETA) && !/\b713\b/.test(DATA) && !/COCI_ONLY/.test(PRG) && /target = active - setAside/.test(PRG) && !/h\.active - h\.complete/.test(ETA));
  check("(6) the shared module is published and loaded before both pages", /^publish commons_program_records\.js$/m.test(read(".github/pages_allowlist.txt"))
    && /return \[\["commons_program_records\.js", "CPL_PROGRAM_RECORDS"\], \["commons_jobs\.js"/.test(COMMONS) && /EXT_FILES = \[\["commons_program_records\.js", "CPL_PROGRAM_RECORDS"\]/.test(DATA));

  // ── (7) loaded outranks a note (S761; Sam, 2026-12-01: "Load, don't hold"), fixtures only ──
  const ow = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', { url: "https://example.org/index.html#collect", runScripts: "dangerously" }).window;
  ow.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  ow.scrollTo = () => {};
  ow.eval(DATA);
  const OD = ow.CPL_COMMONS_DATA;
  const oc = (id, name, q) => ({ id: id, name: name, district: "A CCD", kind: "college", harvested: true, slug: "c" + id, programs: 10, passing: 10, gap: 0, causes: {},
    read_at: "2026-11-30T00:00:00Z", read_kind: "capture", cost_usd: null, passed_at_read: null, slo_queue: q || null, scout: null, spot_check: null, confidence: null });
  const oheld = { state: "held", why: "the eLumen catalog prints none", on: "2026-11-18", by: "S680" };
  const olive = (of, slo, obj) => ({ programs: { active: 5 }, records: {}, program_courses: { active_courses: of }, registry: {},
    outcomes: { slo_courses: slo, slo_courses_on_active: slo, objective_courses: obj, objective_courses_on_active: obj } });
  const OFIX = { schema: 1, written_at: "2026-12-01T22:00:00Z", rule: { age_days: { fresh: 7, recent: 30 } }, fields: {}, tba: {},
    statewide: { colleges: 4, harvested: 4, programs: 40, passing: 40, gap: 0 },
    colleges: [oc(1, "Held Loaded College", oheld), oc(2, "Held Empty College", oheld), oc(3, "Done College"),
      oc(4, "Cerritos Like College", { state: "none", why: "its CourseLeaf course entries print no SLOs", on: "2026-10-14", by: "S387" })],
    live: { basis: "live", state: "read", read_at: "2026-12-01T21:56:57Z", tables: {}, colleges: {
      1: olive(620, 612, 613), 2: olive(400, 0, 0), 3: olive(300, 300, 300),
      /* Cerritos: its one loaded row is East LA's PUBSERV 155, flagged tenant_college_differs, so the live read counts 0. */
      4: olive(1345, 0, 0) } },
    overall: { basis: "live", state: "read", read_at: "2026-12-01T21:56:57Z", colleges: {} } };
  const OM = OD.model(OFIX), ocol = (id) => OM.colleges.filter((c) => c.id === id)[0];
  check("(7) ⭐ held queue plus loaded courses is progress; held plus 0 loaded is stuck; every Active course loaded is done",
    OD.outlineState(OM, ocol(1)) === "progress" && OD.outlineState(OM, ocol(2)) === "stuck" && OD.outlineState(OM, ocol(3)) === "done",
    [1, 2, 3].map((i) => OD.outlineState(OM, ocol(i))).join(","));
  check("(7) ⭐ a Cerritos whose only row is misfiled (counted 0 by the live read) stays stuck", OD.outlineState(OM, ocol(4)) === "stuck");
  check("(7) ⭐ SLO read waiting counts only a queue row with nothing loaded",
    OD.filterOf("slo").test(ocol(2), OM) && OD.filterOf("slo").test(ocol(4), OM) && !OD.filterOf("slo").test(ocol(1), OM) && !OD.filterOf("slo").test(ocol(3), OM));
  OD._reset();
  const oroot = ow.document.getElementById("root");
  OD.render(oroot, OM, "all", new Date("2026-12-01T22:00:00Z"));
  const orow = (id) => { const w = oroot.querySelector('[data-expand="' + id + '"]'); if (w) w.click(); return ow.document.getElementById("cdd-more-" + id); };
  const t1 = txt(orow(1)), line1 = txt(oroot.querySelector('[data-expand="1"]').closest("tr"));
  check("(7) ⭐ with counts on file: no paused, held or has-nothing-to-read; the old verdict to review, with its date and no session number",
    t1 && !/paused|has nothing to read|SLO read held/i.test(t1 + " " + line1) && /loaded; old verdict to review \(Nov 18, 2026\)/.test(t1) && !/\bS\d{3}\b/.test(t1) && /612 of 620/.test(t1), t1.slice(0, 300));
  const t2 = txt(orow(2));
  check("(7) with nothing loaded the queue's own words stand (SLO read paused)", /SLO read paused/.test(t2), t2.slice(0, 200));

  // ── (D) Disciplines to confirm and the statewide subject filings owed (Sam, 2026-12-16) ──
  /* His words: "Commons sidebar is missing the biggest score blocker before remint ... no priority item asks Sam for it,
     because the 'Discipline in doubt' job only fires off kb/ccr_doubt.json, which is empty." THE GUARD reads the status
     file as this tree has it (CI rebuilds kb/status/commons.json first): while any counted card carries the automatic
     check's seed-untouched tag, a numbered job must open the seedless list; none may when the count is 0. */
  const facts = (S) => S.rows.find((r) => r.key === "course").facts;
  const seedCards = (S) => { const F = facts(S); return F.to_confirm && typeof F.to_confirm.cards === "number" ? F.to_confirm.cards : (F.tags || {}).seed_untouched_discipline; };
  const SEEDLESS = "#coci-lookup/list/seedless";
  /* A numbered job whose view is the seedless list covers the seed-untouched cards. */
  const covered = (L) => L.sam.some((j) => j.to === SEEDLESS), guard = (L, S) => (seedCards(S) > 0) === covered(L);
  const withFacts = (patch) => { const S = copy(STATUS); Object.assign(facts(S), patch); return S; }, on = (S) => ({ "kb/status/commons.json": S });
  check("(D) the status file counts the seed-untouched cards", typeof seedCards(STATUS) === "number", String(seedCards(STATUS)));
  check("(D) ⭐ THE GUARD: seed-untouched disciplines exist (" + seedCards(STATUS) + " cards), and a numbered job covers them", guard(base, STATUS), base.sam.map((j) => j.key).join(" "));
  /* A status file built before the to_confirm block (the tag's count alone) still raises the job. */
  const TAGONLY = withFacts({ to_confirm: null, tags: Object.assign({}, facts(STATUS).tags, { seed_untouched_discipline: 9720 }) });
  const tag = await list(on(TAGONLY)), tj = tag.get("confirm");
  check("(D) ⭐ the job is named Disciplines to confirm and opens #coci-lookup/list/seedless", !!tj && tj.name === "Disciplines to confirm" && tj.to === SEEDLESS && tj.metric === "9,720 cards to confirm" && guard(tag, TAGONLY), tj && tj.name + " " + tj.metric);
  check("(D) with no ruling on file there is no statewide filing owed job", !!tj && !tag.get("subjrule"));
  /* The guard bites: the same list with the job taken out of commons_front.js fails it. */
  const nojob = await list(on(TAGONLY), ["if (TC && TC.n > 0) {", "if (false) {"]);
  check("(D) ⭐ the guard fails a list with no job for them", nojob.all.length === tag.all.length - 1 && !guard(nojob, TAGONLY), nojob.all.length + " of " + tag.all.length);
  /* The block as kb/_disciplines_to_confirm.py writes it: batch 1 first, the rulings made whose statewide filing is owed, with their held groups. */
  const BLOCK = { cards: 4131, disciplines: 3, batch1: 132, batch1_of: 443, lifts_to_ready: 3901, pending: 712, remint_held: 94,
    by_discipline: [{ discipline: "Art", code: "ARTS", cards: 510, batch1: 0, pending: 497, first: "ARTS M1336" },
      { discipline: "Biological Sciences", code: "BIOL", cards: 96, batch1: 7, pending: 0, first: "BIOL M1010" },
      { discipline: "Business", code: "BUSI", cards: 213, batch1: 28, pending: 0, first: "BUSI M1450" }],
    filings_owed: [{ local_code: "KIN", common_code: "KINE", common_subject: "Kinesiology", ruled_by: "Sam", ruled_on: "2026-12-16", filing_owed_by: "COBI", recheck_on: "2026-12-18", settled: null, cards: 695, to_confirm: 173, remint_held: 29 },
      { local_code: "ART", common_code: "ARTS", common_subject: "Art", ruled_by: "Sam", ruled_on: "2026-12-16", filing_owed_by: "COBI", recheck_on: "2026-12-18", settled: null, cards: 634, to_confirm: 539, remint_held: 63 },
      { local_code: "CHICANO", common_code: "ETHN", common_subject: "Ethnic Studies", ruled_by: "Sam", ruled_on: "2026-12-15", filing_owed_by: "COBI", recheck_on: "2026-12-18", settled: null, cards: 21, to_confirm: 18, remint_held: 2 },
      { local_code: "PE", common_code: "KINE", common_subject: "Kinesiology", ruled_by: "Sam", ruled_on: "2026-12-01", filing_owed_by: "COBI", recheck_on: "2026-12-03", settled: { discipline: "Kinesiology", at: "2026-12-15" }, cards: 40, to_confirm: 3, remint_held: 0 }] };
  const NODOUBT = { "kb/ccr_doubt.json": { cards: [], settled: [], counts: { description: 0 }, discipline: "Kinesiology", generated_at: "2026-12-16T03:11:24Z" } };
  const FILES = Object.assign(on(withFacts({ to_confirm: BLOCK })), NODOUBT), bk = await list(FILES), cj = bk.get("confirm") || {}, sj = bk.get("subjrule") || {}, sm = String(sj.metric);
  check("(D) ⭐ the metric is computed from the file: the cards, the common subjects, batch 1, what a confirm brings to ready, what waits on a statewide filing with its owner and recheck date",
    cj.metric === "4,131 cards to confirm under 3 common subjects; 132 in batch 1 of the content remint, listed first; a confirm brings 3,901 to ready; 712 wait on a statewide subject filing COBI owes, recheck 2026-12-18", cj.metric);
  /* Batch 1 confirmed in full, as the file read on Dec 28, 2026: nothing in it is left to list first, and the job goes on. */
  const NONE = Object.assign({}, BLOCK, { batch1: 0, by_discipline: BLOCK.by_discipline.map((r) => Object.assign({}, r, { batch1: 0 })) });
  const dn = (await list(Object.assign(on(withFacts({ to_confirm: NONE })), NODOUBT))).get("confirm") || {};
  check("(D) ⭐ with batch 1 confirmed in full the line says none of it is left, and nothing reads as listed first",
    dn.metric === "4,131 cards to confirm under 3 common subjects; none left in batch 1 of the content remint; a confirm brings 3,901 to ready; 712 wait on a statewide subject filing COBI owes, recheck 2026-12-18" && !/listed first|\b0 in/.test(dn.metric), dn.metric);
  check("(D) ⭐ the credit line names a batch 1 confirm only while one is left to give", /A batch 1 confirm counts in full; an all cards confirm earns partial credit\.$/.test(cj.sub) && /first\. An all cards confirm earns partial credit\.$/.test(dn.sub) && !/batch 1/.test(dn.sub), dn.sub);
  check("(D) the job then starts with the common subject that holds the most cards", dn.first === "Common subject ARTS Art: 510 cards; first card ARTS M1336.", dn.first);
  check("(D) the job is a curator's, on the Courses card", cj.pillar === "Curate" && cj.owner === "CPL curator" && !cj.cobi && bk.F.JOB_CARD.confirm === "courses", cj.owner);
  check("(D) ⭐ batch 1 ranks first: Business (28), Biological Sciences (7), then Art (none, though it holds the most cards)", bk.M.toConfirm.by.map((r) => r.code).join("|") === "BUSI|BIOL|ARTS", bk.M.toConfirm.by.map((r) => r.code).join("|"));
  check("(D) ⭐ the job starts with that common subject, labeled, its code and title together, with its counts and first card", cj.first === "Common subject BUSI Business: 213 cards, 28 in batch 1; first card BUSI M1450.", cj.first);
  /* Ruled, statewide filing owed. Sam ruled yes on both (2026-12-16), so the job is COBI's and never on the curator's
     numbered list (COBIx's review of #4923). */
  check("(D) ⭐ KIN to KINE, ART to ARTS and CHICANO to ETHN read as ruled, statewide filing owed, under COBI's name with a recheck date, on the Subjects card", sj.name === "Subject rulings made, statewide filing owed: KIN to KINE, ART to ARTS, CHICANO to ETHN"
    && sj.owner === "COBI" && sj.recheck === "2026-12-18" && sj.pillar === "Curate" && bk.F.JOB_CARD.subjrule === "subjects", sj.name + " " + sj.owner + " " + sj.recheck);
  check("(D) ⭐ a ruling already made asks no one again: it is COBI's job, off the numbered list", bk.cobi.indexOf(sj) >= 0 && bk.sam.indexOf(sj) < 0 && bk.sam.indexOf(cj) >= 0);
  check("(D) ⭐ each ruling is labeled local subject and common subject, with the held remint groups it holds, computed", sm.indexOf("3 rulings made, statewide filing owed by COBI: local subject KIN to common subject KINE Kinesiology (ruled 2026-12-16; 29 held remint groups, 695 cards hold a course under it); local subject ART to common subject ARTS Art (ruled 2026-12-16; 63 held remint groups, 634 cards hold a course under it); local subject CHICANO to common subject ETHN Ethnic Studies (ruled 2026-12-15; 2 held remint groups, 21 cards hold a course under it); together 94 of the 94 remint groups held for a subject filing") === 0, sm);
  const more = (await list(Object.assign(on(withFacts({ to_confirm: Object.assign({}, BLOCK, { remint_held: 120 }) })), NODOUBT))).get("subjrule");
  check("(D) ⭐ the groups the filings cover are summed from the block, against the file's own total: with 120 held, 94 of the 120", !!more && /; together 94 of the 120 remint groups held for a subject filing$/.test(more.metric), more && more.metric.slice(-90));
  check("(D) a settled ruling has left the job", sm.length > 100 && !/\bPE\b/.test(sm + sj.name + sj.first));
  /* The goal line: a zero in doubt never reads as nothing waiting. */
  const doc = await B.build({ files: Object.assign({}, LOGS, FILES), now: "2026-12-16T00:00:00Z", head: "0".repeat(40) });
  const goal = (doc.card_items.find((c) => c.card === "courses") || { lines: [] }).lines.find((l) => l.metric === "cards_in_doubt") || {};
  check("(D) ⭐ the Courses goal line names both counts, and is not met", goal.label === "Cards waiting on a person" && goal.value === "0 in doubt to rule on and 4131 with a discipline to confirm" && goal.met === false, JSON.stringify(goal));
  check("(D) the old line is gone from the goals file", !/In-doubt cards to rule on/.test(read("kb/reference/commons_card_goals.json")));
  const inDoubt = (n) => bk.F.GOAL_METRICS.cards_in_doubt({ doubtN: 0, toConfirm: n });
  check("(D) the line is met only when both counts are zero", inDoubt({ n: 0 }).n === 0 && inDoubt({ n: 5 }).n === 5 && inDoubt(null) === null);
  /* Nothing tagged: no job, and the guard still holds. */
  const ZERO = withFacts({ to_confirm: Object.assign({}, BLOCK, { cards: 0, by_discipline: [], filings_owed: [] }) }), z = await list(on(ZERO));
  check("(D) with no seed-untouched card there is no job, and the guard holds", z.all.length > 5 && !z.get("confirm") && !z.get("subjrule") && guard(z, ZERO));

  // ── (E) the held subject codes: only what a decision frees (Sam, 2026-11-29: "the 432 ... has been stuck there") ──
  /* Ten held courses under three codes: six held for a shell title, so a decision frees four, under two codes. */
  const TEN = { "kb/reference/rulings_waiting.json": null, "kb/status/held_subject_codes.json": { totals: { held: 10, codes: 3, pairs: 3, by_reason: { shell_title_no_convention: 6 } }, codes: [
    { code: "OTA", by_reason: { shell_title_no_convention: 6 }, colleges: [{ college: "Sacramento City College" }] },
    { code: "RT", by_reason: { no_route_gives_a_subj4: 3 }, colleges: [{ college: "Ohlone College" }] },
    { code: "AED", by_reason: { route_i_below_its_floor: 1 }, colleges: [{ college: "Cerritos College" }] }] } };
  const ten = await list(TEN), hj = ten.get("held") || {};
  check("(E) ⭐ the metric is what a decision frees (4 courses under 2 codes), never the 10 held in all", hj.name === "Pick a common subject code" && hj.metric === "2 local codes; a decision frees 4 courses for an M-ID", hj.metric);
  check("(E) ⭐ it blocks the next wave, a curator can rule on it now, and its size is counted from the two codes a decision frees", hj.wave === true && hj.waits === "person" && hj.x === 4
    && JSON.stringify(hj.covers) === JSON.stringify({ codes: [["Ohlone College", "RT"], ["Cerritos College", "AED"]] }), JSON.stringify([hj.wave, hj.waits, hj.x, hj.covers]));
  const note = hj.key ? ten.note(hj).split("\n") : [], after = (k) => note[note.findIndex((l) => l.indexOf(k) === 0) + 1];
  check("(E) ⭐ its prompt says one save is for one local code at one college, on its own line under the metric", after("Metric: ") === "One save is for one local code at one college.", note.slice(0, 5).join(" | "));
  check("(E) ⭐ the prompt gives the job, the metric, the view, the count, where to start, the ruling and what holds, in that order",
    note.slice(1).map((l) => (/^(Job|Metric|View|How it was counted|Start with|I can rule on|Holds): /.exec(l) || ["", "-"])[1]).join() === "Job,Metric,-,View,How it was counted,Start with,I can rule on,Holds,-"
    && note.indexOf("Start with: First row a decision frees: RT at Ohlone College.") > 0 && note.some((l) => /^How it was counted: kb\/status\/held_subject_codes\.json/.test(l)) && note.some((l) => /^Holds: The 6 courses with practicum/.test(l)), note.join(" | "));

  /* The other job a person answers by local code, given one code with no common subject: at the same size, then one course more. */
  const TITLES = J("kb/status/local_subject_titles.json"), planted = TITLES.columns.map((c) => ({ code: "ZZT", printed_name: "A planted code", credit_courses: 4 }[c] || null));
  const two = await list(Object.assign({}, TEN, { "kb/status/local_subject_titles.json": Object.assign({}, TITLES, { colleges: [{ slug: "ohlone", college: "Ohlone College", rows: [planted] }] }) }));
  const ranked = (n) => two.F.jobItems(two.M, two.F.needsModel(two.M), Object.assign({}, two.M._opts, { sizeOf: (c) => (c && c.codes ? { courses: c.codes.some((x) => x[1] === "ZZT") ? n : 4 } : null) }))
    .filter((j) => j.key === "held" || j.key === "codes").map((j) => j.key + " " + j.size.courses).join();
  const tied = ranked(4), ahead = ranked(5);
  check("(E) ⭐ the job that reaches more courses leads, and a tie goes to the one that blocks the next wave", tied === "held 4,codes 4" && ahead === "codes 5,held 4", tied + " | " + ahead);

  // ── (F) every job, in plain words ──
  const said = base.all.concat(bk.all, ten.all, badList.all, h36).map(words);
  const hit = (re) => said.filter((s) => re.test(s)).map((s) => s.slice(0, 120)).join(" | ");
  check("(F) plain words: no discipline-in-doubt file, no Backfill fix, no bare issue number", said.length > 40 && !hit(/discipline-in-doubt file|Backfill fix|#\d{3,}/), hit(/discipline-in-doubt file|Backfill fix|#\d{3,}/));
  check("(F) no glyph and no internal name in a job", !hit(GLYPH) && !hit(/\b(Sky|COBIx)\b/), hit(GLYPH) + hit(/\b(Sky|COBIx)\b/));
  check("(F) no job shows a UTC stamp", !hit(/\d\d:\d\dZ\b/), hit(/\d\d:\d\dZ\b/));
  /* A decision opens the address its call gives, which may be a sheet outside COBI. */
  const written = doc.items.filter((x) => !/^decision-/.test(x.id)), off = written.filter((x) => !/^#[a-z]/.test(x.to));
  check("(F) every other job in the written list opens an address on this site", written.length > 5 && !off.length, off.map((x) => x.id + " " + x.to).join(" | "));
  /* Each address as a visit finds it (scripts/cc_link_map.js): an old one may land on its new home; no job opens a tab, a
     list, a filter or a job that does not exist. */
  const page = MAP.page(process.cwd(), "all"); MAP.go(page, "#commons/lists"); await MAP.settle(60);
  const visit = MAP.classer(process.cwd(), page), dead = [];
  const places = Array.from(new Set(written.concat(base.all, ten.all).map((x) => x.to).filter((h) => /^#/.test(h || ""))));
  for (const h of places) if ((await visit(h)).cls === "dead") dead.push(h);
  check("(F) ⭐ every job opens a live address", places.length > 8 && !dead.length && (await visit("#credentials")).cls === "dead", places.length + " addresses; dead: " + dead.join(" "));
  const BOTS = J("kb/reference/cobi_area_bots.json").bots, SRC = ["commons_jobs.js", "commons_front.js", "commons_canonical_lists.js", "commons.js"].map(read);
  check("(F) ⭐ no bot id is written in a script: they live in the registry alone", BOTS.length > 5 && BOTS.every((b) => SRC.every((s) => s.indexOf(b.id) < 0)));
  const JB = base.w.CPL_COMMONS_JOBS, UUID = BOTS[0].id, GOOD = "grokbot://app/v1/agent?id=" + UUID, link = (id) => JB.bot({ owner_bot: { area: "Courses", id: id } }).href;
  const wrong = ["javascript:alert(1)", 'abc"><script>', UUID + "x", "x" + UUID, UUID + "&x=1", ""].filter((id) => link(id) !== "");
  check("(F) ⭐ a bot's link is one scheme and one whole UUID: a script, markup or a UUID with more on it makes none", link(UUID) === GOOD && !wrong.length, link(UUID) + " | " + wrong.join(" | "));
  const other = ["javascript:alert(1)//", "https://example.org/agent", "grokbot://app/v1/agent/x"].map((s) => JB.listBot({ scheme: s, bots: [{ area: "Courses", id: UUID, lists: ["courses"], scheme: s }] }, "courses").href);
  check("(F) ⭐ a scheme in the registry never changes the link", other.every((h) => h === GOOD), other.join(" | "));
  const noBot = Object.assign({}, doc.items[0], { owner_bot: null }), opens = JB.prompt(noBot).split("\n")[0];
  check("(F) with no bot on file a job's prompt is for COBI, with no link", JB.bot(noBot).area === "COBI" && JB.bot(noBot).href === "" && /^COBI,/.test(opens), JSON.stringify(JB.bot(noBot)) + " " + opens);
  /* kb_curation answers 1,000 rows a request, so a read without pages stops short and a ruled item comes back. */
  const RL = JB.rules, JOB = RL.jobs.foldretire, ROWS = Array.from({ length: 1005 }, (_, i) => ({ course_id: JOB.prefix + "C" + i, field: JOB.field, value: "keep", reviewed_at: "2026-12-20T00:00:00Z" })), sent = [];
  base.w.CPL_SESSION = { authHeaders: (h) => Object.assign({ apikey: "anon-key" }, h || {}) };
  base.w.fetch = (url, init) => {
    const h = (init && init.headers) || {}, from = Number((/^(\d+)-/.exec(h.Range) || [0, 0])[1]);
    sent.push([(init && init.method) || "GET", h.Range, String(url)]);
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(sent.length > 4 ? [] : ROWS.slice(from, from + 1000)) });
  };
  const now = await RL.live(JOB, { rows: [], by: {} });
  check("(F) ⭐ the rulings read live are read to the last page, by GET, on the job's own field and prefix", sent.map((r) => r[0] + " " + r[1]).join() === "GET 0-999,GET 1000-1999"
    && sent.every((r) => r[2].indexOf("field=eq." + JOB.field + "&") > 0 && r[2].indexOf("course_id=like." + encodeURIComponent(JOB.prefix)) > 0) && RL.ruled(JOB, now, "C1004"), JSON.stringify(sent));
  check("(F) American spelling", !/\b(colour|behaviour|organisation|analyse|centre|catalogue|whilst|amongst)\b/i.test(FRONT + PRG + BACK));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "  [" + r[2] + "]")));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
