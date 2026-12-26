// Commons the Jobs list: one path per item, a way back, and live updates (issue 3566; Sam on the live page, 10:34 AM PT
// Nov 19, 2026, relayed by COBIx; built in S687).
//
// WHAT THIS GUARDS (each a way Sam got lost that morning):
//   (A) ⭐ a settled decision shown as open. The Nov 18 slash-titles ruling ("they stay as printed") shows exactly once,
//       as decided, in the decision record, with Change it; never as "Your next batch", in "One decision waits on you",
//       as a the Jobs list pill on Common Exhibits, or under Decisions waiting. The details view and the front page read one
//       decisions list (CPL_COMMONS.decisions).
//   (A) ⭐ the college wording rule leads Decisions waiting while it has no answer, linked to #cr-reference/names with
//       the POST Basic Academy example, and leaves the list (into the record) once an answer is fixtured.
//   (B) ⭐ every the Jobs list link resolves to a view whose address is in the router, and that view carries one
//       "Back to the Jobs list" link to #commons/needs-you, gone again once the person is back; #commons/needs-you
//       scrolls to the section and focuses its heading.
//   (C) ⭐ the held exhibit titles read live: with the 36 saves in kb_curation the Jobs list holds no held row, and the
//       Exhibit titles card holds no held check (Sam's card goals, 2026-12-02: drop held from that card); with no live
//       read the status file's count stands on the Jobs list.
//   (6) ⭐ #collect and the Commons show one program-records date and count from one input, computed in one file.
//   (D) ⭐ Disciplines to confirm (Sam, 2026-12-16): while any counted card carries the seed-untouched tag, a numbered
//       Priority List job opens #coci-lookup/list/seedless (the guard fails a page without one); batch 1 ranks first;
//       KIN to KINE and ART to ARTS are a Subjects job with their held remint groups; the Courses card's line names
//       the in-doubt cards and the disciplines to confirm, each with its link.
//
// Run from repo root: `npm test` (or `node tests/commons_needs_you.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

const PROGRESS = fs.readFileSync("commons_progress.js", "utf8");
const COMMONS = fs.readFileSync("commons.js", "utf8");
const FRONT = fs.readFileSync("commons_jobs.js", "utf8") + "\n" + fs.readFileSync("commons_front.js", "utf8");
const BACK = fs.readFileSync("commons_back.js", "utf8");
const PRG = fs.readFileSync("commons_program_records.js", "utf8");
const DATA = fs.readFileSync("commons_data.js", "utf8");
const ETA = fs.readFileSync("commons_eta_clock.js", "utf8");
const SHARE = fs.readFileSync("commons_data_sharing.js", "utf8");
const INTEG = fs.readFileSync("commons_data_integrations.js", "utf8");
const HTML = fs.readFileSync("CPL_Dashboard.html", "utf8");

const SLASH = "Eight titles that join two whole names with a slash: write and, or keep the slash?";
const WORDING = "cr-college-wording-rule";
const STATUS = J("kb/status/commons.json");
/* The status file as it stood at 8:53 AM PT (16:53Z): its batches still carried the slash decision. */
const STALE = JSON.parse(JSON.stringify(STATUS));
STALE.written_at = "2026-11-19T16:53:24Z";
STALE.batches = [{ kind: "decision", project: "exhibit", n: 1, title: SLASH, open: null, chosen: "They stay as printed.", stop: "It stands unless you change it." }]
  .concat((STATUS.batches || []).filter((b) => b.kind !== "decision"));
/* The held queue as the 8:53 AM PT build left it: 36 titles, the reasons in the owner's order. Fixed here, so the nightly
   fold or a later build never moves these checks. */
STALE.queue = { reasons: [{ key: "unsure", items: [{ ref: "exhibit", title: "Common Exhibit Reference", n: 36, words: "titles held for a person",
  owner: "a curator (a merge would join two issuers 19, the classifier is unsure 12, the classifier's title has a course code left in 5)", open: "#exhibits/held" }] }] };
const REVIEW = { written_at: "2026-11-19T16:53:14Z", tiles: {}, held: [{ raw: "Completed NC.NURSNG-089 at College of the Canyons", step: "Wording check" }]
  .concat(Array.from({ length: 35 }, (_, i) => ({ raw: "Held fixture title " + (i + 1), step: i < 19 ? "Two issuers" : "Proposed" }))) };
/* The run logs: the slash call answered (Sam, Nov 18), the wording rule open, whatever later checkpoints write. */
function runLog(key) {
  const q = J("kb/status/" + key + ".json");
  if (key === "exhibit") {
    q.calls = q.calls.filter((c) => c.todo_id !== "slash-whole-name-titles-s679").concat([{ title: SLASH, text: "The eight titles.", if_no_reply: "They stay as printed.",
      view: { href: "#exhibits", text: "Open the Exhibits List" }, todo_id: "slash-whole-name-titles-s679", answer: { by: "Sam", at: "2026-11-18", words: "They stay as printed." } }]);
  }
  if (key === "cr") {
    q.calls = q.calls.filter((c) => c.todo_id !== WORDING);
    q.calls.unshift({ title: "The college wording rule: keep the colleges' wording where an official number reaches a group whose title shares no word with it?",
      text: "36 groups. One example: the POST Basic Academy wording \"3 hours in Physical Training and Health Education (CSU GE Area E)\" is tied to C-ID AJ 110, \"Introduction to Criminal Justice.\" These 36 are a different list from the 36 exhibit titles a person saved this morning; they share only the count.",
      if_no_reply: "The 36 groups wait for a check.", view: { href: "#commons/lists/crs/names", text: "Open the 36 groups" }, todo_id: WORDING });
  }
  return q;
}
const HELD = REVIEW.held.filter((h) => h.raw && h.step !== "Conflict with the reference");
/* Sam's saves of Nov 19 (9:37 to 9:55 AM PT): every held title has a unified_title_assignment; one named as COBIx gave it. */
const NAMED = { "Completed NC.NURSNG-089 at College of the Canyons": "Success in Fundamental Nursing" };
const SAVES = HELD.map((h) => ({ course_id: "_UNCLASSIFIED::" + h.raw, field: "unified_title_assignment", value: NAMED[h.raw] || h.raw + " (saved)" }));

function baseFiles() {
  const f = {
    "kb/status/commons.json": STALE,
    "kb/status/program-requirements.json": J("kb/status/program-requirements.json"),
    "kb/status/commons_data.json": J("kb/status/commons_data.json"),
    "kb/reference/industry_credential_skills.json": J("kb/reference/industry_credential_skills.json"),
    "kb/exhibits_review.json": REVIEW
  };
  ["exhibit", "cr", "course", "subjects"].forEach((k) => { f["kb/status/" + k + ".json"] = runLog(k); });
  return f;
}
/* A COBI page with the panes a the Jobs list link opens, as both HTMLs draw them: a pane, its main container, its root. */
const PANES = ["commons", "exhibits", "cr-reference", "coci-lookup", "program-requirements"];
function load(hash, opts) {
  opts = opts || {};
  const body = PANES.map((t) => '<div class="cpl-tab-pane" id="tab-' + t + '" data-tab="' + t + '"><div class="main-container"><div id="' + t + '-root">Loading</div></div></div>').join("");
  const dom = new JSDOM("<!doctype html><html><head></head><body>" + body + "</body></html>", { url: "https://example.org/index.html" + (hash || ""), runScripts: "dangerously" });
  const w = dom.window, store = {}, calls = []; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  w.scrolled = [];
  w.Element.prototype.scrollIntoView = function () { w.scrolled.push(this.id || this.tagName); };
  if (opts.session !== false) w.CPL_SESSION = { authHeaders: (x) => Object.assign({ apikey: "anon-key" }, x || {}) };
  /* A reviewer signed in: the done marks are read (queue_todo_done), as cpl_session.js would hand them over. */
  if (opts.reviewer) Object.assign(w.CPL_SESSION, { get: () => ({ email: "reviewer@example.org", refresh_token: "r" }), isFresh: () => true });
  const files = Object.assign(baseFiles(), opts.files || {});
  w.fetch = function (url, init) {
    url = String(url); calls.push([url, init]);
    if (url.indexOf("/queue_todo_done?") >= 0) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(opts.marks || []) });
    if (url.indexOf("/rest/v1/kb_curation") >= 0) {
      if (opts.liveFails) return Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve([]) });
      const ids = decodeURIComponent((/course_id=in\.\((.*)\)&order/.exec(url) || [])[1] || "").split(/","/).map((s) => s.replace(/^"|"$/g, ""));
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(SAVES.filter((r) => ids.indexOf(r.course_id) >= 0)) });
    }
    const hit = files[url.split("?")[0]];
    if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) });
  };
  [BACK, PROGRESS, PRG, opts.front || FRONT, COMMONS].forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, F: w.CPL_COMMONS_FRONT, calls };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 30; i++) await tick(); }
async function go(x, hash) { x.w.location.hash = hash; await settle(); x.w.dispatchEvent(new x.w.CustomEvent("cpl-tab-activated", { detail: { tab: hash.replace(/^#/, "").split("/")[0] === "collect" ? "commons" : hash.replace(/^#/, "").split("/")[0] } })); await settle(); }
const count = (hay, needle) => hay.split(needle).length - 1;

(async function () {
  // ── (A) the front page's the Jobs list ──
  const f = load("#commons");
  await f.M.boot(); await settle();
  const needs = f.d.getElementById("cmf-jobs");
  /* S723 (Sam, 2026-11-24): the Jobs list is the ranked links to what waits on you; a decision is one of them, and its
     link opens the decision itself. Its words are the decision record's, one press away. */
  const decList = f.d.querySelectorAll("#cmf-jobs-list > li[data-todo]");
  check("(A) ⭐ the college wording rule leads the decisions in the Jobs list while it has no answer", decList.length >= 1 && decList[0].getAttribute("data-todo") === WORDING
    && txt(decList[0].querySelector(".cmf-job-v")) === "view: #commons/lists/crs/names" && /^Decision waiting: /.test(txt(decList[0])));
  check("(A) ⭐ the Jobs list shows only what waits: no None waiting, no empty box", !/None waiting|No college waits|No still-taught course waits|No term report waits/.test(txt(needs))
    && !f.d.getElementById("cmf-need-decisions") && !f.d.getElementById("cmf-need-rows") && !f.d.getElementById("cmf-need-catalogs") && !f.d.getElementById("cmf-need-titles"));
  check("(A) ⭐ the slash ruling is nowhere on the Jobs list, open or closed", needs && !/slash/i.test(txt(needs)));
  check("(A) ⭐ Decision record opens its own address, not the bare details", !!needs.querySelector('a[href="#commons/details/decisions"]') && !needs.querySelector('a[href="#commons/details"]'));
  check("the wording rule is not applied: nothing is written anywhere", !f.calls.some((c) => c[1] && c[1].method && c[1].method !== "GET"));
  const rec0 = load("#commons/details/decisions");
  await rec0.M.boot(); await settle();
  const recLi = rec0.d.querySelector('#cmn-rec-open li[data-todo="' + WORDING + '"]');
  check("the decision's words sit in the record: the examples, and the two 36s kept apart", recLi && /POST Basic Academy/.test(txt(recLi)) && /C-ID AJ 110/.test(txt(recLi))
    && /different list from the 36 exhibit titles a person saved/.test(txt(recLi)));

  // ── (C) the held titles, live ──
  /* Sam's card goals (2026-12-02): the Exhibit titles card holds no held check; the held titles are the Jobs list's row
     alone, there only while one waits. */
  const heldCheck = (x) => x.d.querySelector('.cmf-card[data-key="exhibit"] .cmf-check[data-ref="held"]');
  const heldRank = (x) => x.d.querySelector('#cmf-jobs-list > li[data-job="exhibit"]');
  check("(C) ⭐ the Exhibit titles card holds no held check", !heldCheck(f));
  check("(C) ⭐ with the saves in kb_curation it is work for no one: no Jobs list row", !heldRank(f));
  /* The held titles' read only: the cor job's hunt-or-ask rulings and the exhibit-title decisions (the Exhibit titles
     card's Acted on line) are reads of their own. */
  const live = f.calls.filter((c) => c[0].indexOf("/rest/v1/kb_curation") >= 0 && c[0].indexOf("field=eq.cor_source_ruling") < 0
    && c[0].indexOf("field=in.(title_sweep_kept,unified_title_supersedes)") < 0);
  check("(C) the read is Range-paged and read-only, in chunks of 40", live.length === Math.ceil(HELD.length / 40)
    && live.every((c) => c[1] && c[1].headers && c[1].headers.Range === "0-999" && c[1].headers["Range-Unit"] === "items" && !c[1].method));
  const off = load("#commons", { liveFails: true });
  await off.M.boot(); await settle();
  check("(C) ⭐ a failed live read leaves the status file's count on the Jobs list",
    /^36 titles to name$/.test(txt(heldRank(off).querySelector(".cmf-job-m"))));
  const some = load("#commons", { files: { "kb/exhibits_review.json": Object.assign({}, REVIEW, { held: REVIEW.held.concat([{ raw: "A title no one saved", step: "Proposed" }]) }) } });
  await some.M.boot(); await settle();
  check("(C) a title still unsaved keeps its job, its view the held titles, opened in place by Detailed View", /^1 title to name$/.test(txt(heldRank(some).querySelector(".cmf-job-m")))
    && txt(heldRank(some).querySelector(".cmf-job-v")) === "view: #commons/lists/exhibits/titles" && !!heldRank(some).querySelector("button.cmf-job-dv") && !heldRank(some).querySelector(".cmf-job-name a") && !heldCheck(some));
  const folded = load("#commons", { files: { "kb/exhibits_review.json": Object.assign({}, REVIEW, { held: [] }) } });
  await folded.M.boot(); await settle();
  check("(C) once the fold lands the the Jobs list link goes", !heldRank(folded));

  // ── (A) the retired details view redirects; the decision record stays ──
  const dv = load("#commons/details");
  await dv.M.boot(); await settle();
  check("(A) ⭐ a bookmarked #commons/details redirects to the front page", dv.w.location.hash === "#commons" && txt(dv.d.querySelector("#cmf-h")) === "CPL Commons");
  check("(A) ⭐ the redirected page never offers the slash ruling as a waiting decision", !/slash/i.test(txt(dv.d.getElementById("cmf-jobs") || dv.d.getElementById("commons-root"))));
  check("(A) the college wording rule still leads the Jobs list after the redirect",
    (dv.d.querySelector("#cmf-jobs-list > li[data-todo]") || { getAttribute: () => "" }).getAttribute("data-todo") === WORDING);
  check("(A) ⭐ the retired details view draws no earlier-first-view cards", !dv.d.querySelector('.cmn-card[data-card="exhibit"]') && !dv.d.getElementById("cmn-next-sec"));
  const first = dv.M.decisions(STALE, { exhibit: { Q: runLog("exhibit") }, cr: { Q: runLog("cr") }, course: { Q: runLog("course") }, subjects: { Q: runLog("subjects") } });
  check("(A) ⭐ one decisions list: the front page's decision links are decisions()'s open list, in its order",
    Array.from(decList).map((li) => li.getAttribute("data-todo") || "").join("|") === first.open.map((x) => x.call.todo_id || "").join("|"));

  // ── (A) the decision record at its own address ──
  const rec = load("#commons/details/decisions");
  await rec.M.boot(); await settle();
  const root = rec.d.getElementById("commons-root");
  check("(A) ⭐ #commons/details/decisions draws the decision record", txt(rec.d.getElementById("cmn-rec-h")) === "Decision record" && rec.d.activeElement === rec.d.getElementById("cmn-rec-h"));
  check("(A) ⭐ the slash ruling shows exactly once, as decided", count(txt(root), SLASH) === 1 && /slash/.test(txt(rec.d.getElementById("cmn-rec-done"))) && !/slash/.test(txt(rec.d.getElementById("cmn-rec-open"))));
  const slashLi = Array.from(rec.d.querySelectorAll("#cmn-rec-done li")).find((li) => li.getAttribute("data-todo") === "slash-whole-name-titles-s679");
  check("(A) with the words decided, by whom and when, and a control to change it", slashLi && /Decided by Sam on November 18, 2026: They stay as printed/.test(txt(slashLi))
    && txt(slashLi.querySelector("a.cmn-rec-change")) === "Change it" && slashLi.querySelector("a.cmn-rec-change").getAttribute("href") === "#exhibits");
  check("(A) the wording rule waits first in the record too", (rec.d.querySelector("#cmn-rec-open li") || { getAttribute: () => "" }).getAttribute("data-todo") === WORDING);

  // the wording rule leaves Decisions waiting once a decision is fixtured
  const crRuled = runLog("cr");
  crRuled.calls.filter((c) => c.todo_id === WORDING)[0].answer = { by: "Sam", at: "2026-11-20", words: "Keep the colleges' wording." };
  /* S701 checkpoint: the Subjects run log carries an open call of its own (aligning 192 Cerritos courses' M-IDs), so
     this fixture keeps only its answered calls; the open-list order above is checked against the committed files. */
  const subjAnswered = runLog("subjects");
  subjAnswered.calls = subjAnswered.calls.filter((c) => c.answer);
  const ruled = load("#commons", { files: { "kb/status/cr.json": crRuled, "kb/status/subjects.json": subjAnswered } });
  await ruled.M.boot(); await settle();
  check("(A) ⭐ once a decision is fixtured, the wording rule leaves the Jobs list", !ruled.d.querySelector('#cmf-jobs-list > li[data-todo="' + WORDING + '"]')
    && !/None waiting/.test(txt(ruled.d.getElementById("cmf-jobs"))));
  /* S701: Sam answered the noncredit subject title list (r-noncredit-title-list-go-sam-2026-11-22), so the Subjects
     run log waits on nothing and the list is empty again once the wording rule is answered. */
  const ruledRec = load("#commons/details/decisions", { files: { "kb/status/cr.json": crRuled, "kb/status/subjects.json": subjAnswered } });
  await ruledRec.M.boot(); await settle();
  /* Newest first: Sam's answer on the noncredit list (2026-11-22) sits above the fixtured wording ruling (2026-11-20). */
  const doneLis = Array.from(ruledRec.d.querySelectorAll("#cmn-rec-done li"));
  /* S707: Sam's answer on the 192 Cerritos courses (2026-11-22) is a second Subjects answer of that day, so the
     wording ruling's place is found, never pinned: every answer of 2026-11-22 sits above it. */
  const wi = doneLis.findIndex(function (li) { return li.getAttribute("data-todo") === WORDING; });
  const above = doneLis.slice(0, Math.max(wi, 0)).map(txt);
  check("(A) and the record lists it as decided, newest first", wi >= 1
    && above.some(function (t) { return /noncredit subject title list/i.test(t); })
    && above.some(function (t) { return /192 Cerritos courses/i.test(t); }), doneLis.map(txt).join(" | ").slice(0, 400));

  // ── COBIx's review of #3570, item 1: a call's address is checked before it becomes a link ──
  const crBad = runLog("cr");
  crBad.calls.push({ title: "A call whose address is a script", text: "x", view: { href: "javascript:alert(1)", text: "x" }, todo_id: "bad-href-fixture" });
  const bad = load("#commons", { files: { "kb/status/cr.json": crBad } });
  await bad.M.boot(); await settle();
  const badLi = bad.d.querySelector('#cmf-jobs-list > li[data-todo="bad-href-fixture"]');
  check("⭐ a call whose view.href is javascript:alert(1) links to the decision record instead on the Jobs list", badLi && /A call whose address is a script/.test(txt(badLi))
    && txt(badLi.querySelector(".cmf-job-v")) === "view: #commons/details/decisions" && !bad.d.querySelector('a[href^="javascript"]'));
  badLi.querySelector(".cmf-job-dv").dispatchEvent(new bad.w.MouseEvent("click", { bubbles: true, cancelable: true }));
  await settle();
  check("⭐ and its Detailed View bar links to the decision record, never the script", !!bad.d.querySelector('#cmf-bar a[href="#commons/details/decisions"]') && !bad.d.querySelector('a[href^="javascript"]'));
  const badRec = load("#commons/details/decisions", { files: { "kb/status/cr.json": crBad } });
  await badRec.M.boot(); await settle();
  check("and none in the decision record", !badRec.d.querySelector('a[href^="javascript"]') && /A call whose address is a script/.test(txt(badRec.d.getElementById("cmn-rec-open"))));

  // ── COBIx's review of #3570, item 2: Mark done's closings are read behind a reviewer sign-in only ──
  check("⭐ signed out, the Jobs list says signing in also hides the items already marked done",
    /Signing in as a reviewer also hides the items already marked done\./.test(txt(f.d.getElementById("cmf-jobs")))
    && /Signing in as a reviewer also hides the items already marked done\./.test(txt(rec.d.getElementById("cmn-rec-open").parentNode)));
  const mark = [{ project: "cr", todo_id: WORDING, by_email: "reviewer@example.org", at: "2026-11-19T20:00:00Z", note: "keep the wording", reopen: false }];
  const rv = load("#commons", { reviewer: true, marks: mark });
  await rv.M.boot(); await settle();
  check("⭐ signed in, a call closed by Mark done leaves the Jobs list, and the line goes",
    !rv.d.querySelector('#cmf-jobs-list > li[data-todo="' + WORDING + '"]') && !/Signing in as a reviewer/.test(txt(rv.d.getElementById("cmf-jobs"))));
  const rvRec = load("#commons/details/decisions", { reviewer: true, marks: mark });
  await rvRec.M.boot(); await settle();
  check("and the record lists it as decided by its mark", /Marked done: keep the wording/.test(txt(rvRec.d.getElementById("cmn-rec-done")))
    && !rvRec.d.querySelector('#cmn-rec-open li[data-todo="' + WORDING + '"]'));
  const rvNone = load("#commons", { reviewer: true, marks: [] });
  await rvNone.M.boot(); await settle();
  check("signed in with no marks, the rule still waits and the line is not shown", !!rvNone.d.querySelector('#cmf-jobs-list > li[data-todo="' + WORDING + '"]')
    && !/Signing in as a reviewer/.test(txt(rvNone.d.getElementById("cmf-jobs"))));

  // ── (B) every the Jobs list link: a view in the router, and the way back ──
  const tabs = new Set(Array.from(HTML.matchAll(/class="cpl-tab[^"]*" data-tab="([a-z0-9-]+)"/g)).map((m) => m[1]).concat(["collect"]));
  const SUBVIEWS = {
    "commons/subjects/noncredit": true,   // S700: the noncredit subject title list, a view of the Subjects list
    "commons/subjects/held": /var HELD = "held";/.test(fs.readFileSync("commons_subjects.js", "utf8")),   // the held codes, a view of the Subjects list
    "commons/details/decisions": /RECORD\.on = !!\(a && a\[0\] === "details" && a\[1\] === "decisions"\)/.test(COMMONS),
    "collect/outlines-blocked": /"outlines-blocked": "COR still needed"/.test(DATA),
    "collect/unread": /unread: \{ word: "Not collected yet"/.test(DATA),
    "commons/lists/exhibits/titles": /id: "titles", label: "Waiting for a title"/.test(fs.readFileSync("commons_canonical_lists.js", "utf8")),
    "commons/lists/crs/names": /id: "names", label: "Name to check"/.test(fs.readFileSync("commons_canonical_lists.js", "utf8")),
    "coci-lookup/list/doubt": /\["doubt", "Common subject in doubt", null\]/.test(fs.readFileSync("coci_lookup.js", "utf8")),   // Fixes owed's list (S723)
    /* The Jobs list's views (S756): College Data Collection's own filters, the Subjects list's titles to check, the
       Exhibits filter for no common subject, the programs list. */
    "collect/outlines_stuck": /outlines_stuck: \{ word:/.test(DATA),
    "collect/catalogs_stuck": /catalogs_stuck: \{ word:/.test(DATA),
    "collect/slos": /view: "slos"/.test(DATA),
    "collect/integrations": /integrations/.test(DATA),
    "commons/subjects/disagree": /var DISAGREE = "disagree";/.test(fs.readFileSync("commons_subjects.js", "utf8")),
    "exhibits/list/nosubj": /\["nosubj", "No Common SUBJ"\]/.test(fs.readFileSync("exhibits.js", "utf8")),
    "program-requirements/list": /\{ id: "list", label: "List" \}/.test(fs.readFileSync("program_requirements.js", "utf8")),
    /* Disciplines to confirm and the statewide subject filings owed (Sam, 2026-12-16): the Courses List's seedless filter and
       the Subjects list's statewide view. */
    "coci-lookup/list/seedless": /\["seedless", "Discipline no seed has touched", "seed_untouched_discipline"\]/.test(fs.readFileSync("coci_lookup.js", "utf8")),
    "commons/subjects/statewide": /var SW = "statewide"/.test(fs.readFileSync("commons_subjects.js", "utf8"))
  };
  /* A lever filter (#collect/fix_<key>) is College Data Collection's own (filterOf). */
  const fixView = (h) => /^collect\/fix_[a-z_]+$/.test(h) && /m = \/\^fix_\(\[a-z_\]\+\)\$\//.test(DATA);
  /* Sam, 2026-11-21 (item 1): the ranked links jump to a card on this page (data-onpage); they are guarded in
     tests/commons_page_clarity.test.js. Every other the Jobs list link opens a view in the router. */
  /* The Priority List (Sam, 2026-11-30): a job's name is no link; its view opens in place in the Detailed View bar, whose
     full-view link is the way into the view. So the addresses are each job's view line, plus the list's own links. */
  const views = Array.from(f.d.querySelectorAll("#cmf-jobs-list > li .cmf-job-v")).map((v) => txt(v).replace(/^view: /, "")).filter((h) => /^#/.test(h));
  const links = Array.from(f.d.querySelectorAll("#cmf-jobs a")).filter((l) => /^#/.test(l.getAttribute("href")) && !l.hasAttribute("data-onpage")).map((l) => l.getAttribute("href"))
    .concat(views).filter((h, i, all) => all.indexOf(h) === i);
  /* The link that opens a job's view from the front page: in the list, or in that job's Detailed View bar. */
  async function linkTo(x, href) {
    const inList = x.d.querySelector('#cmf-jobs a[href="' + href + '"]');
    if (inList) return inList;
    const li = Array.from(x.d.querySelectorAll("#cmf-jobs-list > li")).find((r) => txt(r.querySelector(".cmf-job-v")) === "view: " + href);
    if (!li) return null;
    li.querySelector(".cmf-job-dv").dispatchEvent(new x.w.MouseEvent("click", { bubbles: true, cancelable: true }));
    await settle();
    return x.d.querySelector('#cmf-bar a[href="' + href + '"]');
  }
  /* Sam, 2026-11-20 (his work order): the catalog addresses in Course Outline and Catalog Fixes Needed are links that
     open in a new tab. They are the one exception (a.cmf-out inside #cmf-need-rows, guarded in
     tests/commons_outline_fixes.test.js); every other the Jobs list link stays in the site. */
  /* S723: Fixes owed's Ask COBI opens a new issue in the tracker, already written, in a new tab (Sam: "something queued
     up for me to do to prompt COBI"); it is the Jobs list's one off-site link. */
  const offSite = (l) => l.closest('li[data-job="owed"]') && /^https:\/\/github\.com\/CPL-Initiative\/cpl-project-tracker\/issues\/new\?title=/.test(l.getAttribute("href"))
    && l.getAttribute("target") === "_blank" && /noopener/.test(l.getAttribute("rel") || "");
  check("(B) the Jobs list carries in-site links only, but for Fixes owed's Ask COBI, which opens in a new tab",
    Array.from(f.d.querySelectorAll("#cmf-jobs a")).every((l) => /^#/.test(l.getAttribute("href")) || offSite(l)));
  for (const href of links) {
    const h = href.slice(1), tab = h.split("/")[0];
    /* The front page's own addresses (a card's fold, the Jobs list) carry no back link: they are the front page. */
    if (/^#?(commons\/?|commons\/(jobs|needs-you)(\/\d+)?|commons\/card\/[a-z-]+)?$/.test(href)) continue;
    check("(B) ⭐ " + href + " is an address in the router", tabs.has(tab) && (h.indexOf("/") < 0 || SUBVIEWS[h] === true || fixView(h)), Array.from(tabs).length + " tabs");
    const x = load("#commons");
    await x.M.boot(); await settle();
    const same = await linkTo(x, href);
    check("(B) " + href + " opens from the Priority List or its Detailed View bar", !!same);
    if (!same) continue;
    same.dispatchEvent(new x.w.MouseEvent("click", { bubbles: true, cancelable: true }));
    await go(x, href);
    const pane = x.d.getElementById("tab-" + (tab === "collect" ? "commons" : tab));
    const back = pane && pane.querySelector(":scope > #cpl-back-needs a");
    /* College Collections is the Commons, and AI Assist is in its masthead: a list there, or the Collect bar over it, is no view to come back from. */
    if (tab === "collect" || /^#commons\/lists/.test(href)) { check("(B) ⭐ " + href + " is College Collections itself, so it carries no way back", !back); continue; }
    check("(B) ⭐ " + href + " carries Back to Priority List at its top", back && txt(back) === "Back to Priority List" && back.getAttribute("href") === "#commons/lists/assist"
      && x.d.querySelectorAll("#cpl-back-needs").length === 1);
    if (href === "#commons/details/decisions") {
      check("(B) the link survives the view drawing its own root", !!x.d.querySelector("#tab-commons > #cpl-back-needs") && !!x.d.getElementById("cmn-rec-h"));
    }
    if (!back) continue;
    back.dispatchEvent(new x.w.MouseEvent("click", { bubbles: true, cancelable: true }));
    await go(x, "#commons/jobs");
    check("(B) back at the Jobs list, the link is gone (" + href + ")", !x.d.getElementById("cpl-back-needs"));
  }
  // A tab outside the Commons. (This was #exhibits/held until S747, when Exhibits, the Exhibit titles card's own page,
  // began to carry Back to CPL Commons however it is reached.)
  const plain = load("#program-requirements/list");
  await settle();
  plain.w.dispatchEvent(new plain.w.CustomEvent("cpl-tab-activated", { detail: { tab: "program-requirements" } }));
  check("(B) a view opened without the Jobs list carries no back link, and nothing is stored for it", !plain.d.getElementById("cpl-back-needs") && !/localStorage\.setItem|sessionStorage/.test(BACK.slice(BACK.indexOf("var BACK = "), BACK.indexOf("function ensureBackCss"))) && BACK.indexOf("var BACK = ") > 0);
  const away = load("#commons");
  await away.M.boot(); await settle();
  (await linkTo(away, "#commons/lists/crs/names")).dispatchEvent(new away.w.MouseEvent("click", { bubbles: true, cancelable: true }));
  await go(away, "#commons/lists/crs/names");
  await go(away, "#cpl-pathways");   // a tab outside the Commons (was #exhibits until S747)
  check("(B) leaving the tab a the Jobs list link opened drops the link", !away.d.getElementById("cpl-back-needs"));

  /* Sam, 2026-11-24 (S723): "the 417 link goes to Courses and Programs, which is good, but there's no link back to
     commons, so user gets stranded". Every link from a Commons card into another tab carries the way back. */
  {
    const cx = load("#commons");
    await cx.M.boot(); await settle();
    const outs = Array.from(cx.d.querySelectorAll(".cmf-card a[href^='#']")).filter((l) => !l.hasAttribute("data-onpage") && !/^#(commons|collect)(\/|$)/.test(l.getAttribute("href")));
    const bad = [];
    for (const href of Array.from(new Set(outs.map((l) => l.getAttribute("href"))))) {
      const y = load("#commons");
      await y.M.boot(); await settle();
      const l = Array.from(y.d.querySelectorAll(".cmf-card a")).find((a) => a.getAttribute("href") === href);
      l.dispatchEvent(new y.w.MouseEvent("click", { bubbles: true, cancelable: true }));
      await go(y, href);
      const tab = href.slice(1).split("/")[0], pane = y.d.getElementById("tab-" + tab);
      const back = pane && pane.querySelector(":scope > #cpl-back-needs a");
      if (!back || txt(back) !== "Back to CPL Commons" || back.getAttribute("href") !== "#commons") { bad.push(href); continue; }
      /* The tab draws itself on arrival and clears its pane: the link comes back. */
      pane.innerHTML = '<div class="main-container"><div id="' + tab + '-root">Drawn</div></div>';
      await settle();
      if (!pane.querySelector(":scope > #cpl-back-needs a")) bad.push(href + " (lost on the tab's redraw)");
    }
    check("(B) ⭐ every Commons card link into another tab carries Back to CPL Commons at its top", outs.length > 5 && !bad.length, bad.join(" "));
  }

  // #commons/needs-you
  const ny = load("#commons/needs-you");
  await ny.M.boot(); await settle();
  check("(B) ⭐ #commons/needs-you (the older address) draws the front page with the Jobs sidebar open, its heading focused", ny.w.scrolled.indexOf("cmf-jobs") >= 0 && ny.d.activeElement === ny.d.getElementById("cmf-jobs-h"));
  /* The course panel's address joins the same line (commons_handover.js, 2026-11-20). */
  check("(B) the address stays reported", /return FRONT\.course \? "commons\/course\/" \+ FRONT\.course : FRONT\.focus \? \(window\.CPL_COMMONS_FRONT && CPL_COMMONS_FRONT\.jobsAddress \? CPL_COMMONS_FRONT\.jobsAddress\(\) : "commons\/jobs"\) : "commons"/.test(COMMONS));
  const bare = load("#commons");
  await bare.M.boot(); await settle();
  check("(B) the bare #commons does not scroll", bare.w.scrolled.indexOf("cmf-jobs") < 0);

  // ── (6) one program-records date and count ──
  const PR = J("kb/status/program-requirements.json");
  const fr = load("#commons");
  await fr.M.boot(); await settle();
  const cd = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', { url: "https://example.org/index.html#collect", runScripts: "dangerously" });
  const cw = cd.window;
  const cfiles = Object.assign(baseFiles(), { "kb/status/cdc_integrations.json": { integrations: [] } });
  cw.fetch = (u) => { const hit = cfiles[String(u).split("?")[0]]; return Promise.resolve(hit ? { ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) }); };
  cw.scrollTo = () => {};
  [PRG, SHARE, INTEG, ETA, DATA].forEach((s) => cw.eval(s));
  await cw.CPL_COMMONS_ETA.ready(cw.fetch);
  await cw.CPL_COMMONS_DATA.boot(cw.document.getElementById("root"), "");
  for (let i = 0; i < 10; i++) await tick();
  const R = fr.w.CPL_PROGRAM_RECORDS.compute(PR);
  const longDate = (n) => new Date(n * 86400000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  const tile = Array.from(cw.document.querySelectorAll(".cdd-tile")).find((t) => /Programs active in COCI complete/.test(txt(t)));
  const pair = R.complete.toLocaleString("en-US") + " of " + R.active.toLocaleString("en-US");
  check("(6) ⭐ #collect's programs active in COCI tile shows the Commons' count (" + pair + ")", tile && txt(tile).indexOf(pair) === 0 && txt(fr.d.querySelector(".cmf-eta .cmf-stat tbody tr")).indexOf(R.left.toLocaleString("en-US")) >= 0, txt(tile));
  const E = cw.CPL_COMMONS_ETA, B = E.base(cw.CPL_COMMONS_DATA.model(cfiles["kb/status/commons_data.json"]), PR, cfiles["kb/reference/industry_credential_skills.json"]);
  const progDay = E.phase1(B, E.freshState(), null).parts.filter((p) => p.id === "programs")[0].now.day;
  /* One count, two stated rates (known since S812, in sight since the Offered denominator of 2026-12-15 left programs
     to collect): the Commons dates programs by the 14-day burndown, #collect's clock by the last 7 days' pace. Both
     read what is left from the one computation; while programs are left the two days can differ, and each follows
     from its own rate. Porting the burndown to the clock is open work, named in the lane. */
  const clockDay = R.left <= 0 ? R.lastN : R.gain > 0 ? R.lastN + Math.ceil(R.left / (R.gain / R.span)) : null;
  check("(6) ⭐ #collect's program-records date and the Commons' date (" + longDate(R.doneN) + ") count the same programs left, each by its own stated rate",
    B.remaining === R.left && B.target === R.target && progDay === clockDay && (R.left > 0 || progDay === R.doneN)
    && txt(fr.d.querySelector("#cmf-eta-collect .cmf-title1 .cmf-sr")).indexOf("ETA " + longDate(R.doneN) + ", estimated") >= 0
    && txt(fr.d.querySelector(".cmf-eta .cmf-stat td.cmf-eta-cell")) === new Date(R.doneN * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }),
    JSON.stringify([progDay, clockDay, R.doneN, B.remaining, R.left, txt(fr.d.querySelector(".cmf-eta .cmf-stat td.cmf-eta-cell"))]));
  check("(6) ⭐ computed in one file: no page keeps its own COCI-only count or its own target",
    !/\b713\b/.test(FRONT) && !/\b713\b/.test(ETA) && !/\b713\b/.test(DATA) && !/COCI_ONLY/.test(PRG) && /target = active - setAside/.test(PRG) && !/h\.active - h\.complete/.test(ETA));
  check("(6) the shared module is published and loaded before both pages", /^publish commons_program_records\.js$/m.test(fs.readFileSync(".github/pages_allowlist.txt", "utf8"))
    && /need\("commons_program_records\.js", "CPL_PROGRAM_RECORDS"\)/.test(COMMONS) && /\["commons_program_records\.js", "CPL_PROGRAM_RECORDS"\]/.test(DATA));

  // ── (7) loaded outranks a note (S761; Sam, 2026-12-01: "Load, don't hold"), fixtures only ──
  const od = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', { url: "https://example.org/index.html#collect", runScripts: "dangerously" });
  const ow = od.window;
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
  check("(7) ⭐ with counts on the card: no paused, held or has-nothing-to-read; the old verdict to review, with its date and session",
    t1 && !/paused|has nothing to read|SLO read held/i.test(t1 + " " + line1) && /loaded; old verdict to review \(Nov 18, 2026, S680\)/.test(t1) && /612 of 620/.test(t1), t1.slice(0, 300));
  const t2 = txt(orow(2));
  check("(7) with nothing loaded the queue's own words stand (SLO read paused)", /SLO read paused/.test(t2), t2.slice(0, 200));

  // ── (D) Disciplines to confirm and the statewide subject filings owed (Sam, 2026-12-16) ──
  /* His words: "Commons sidebar is missing the biggest score blocker before remint ... no priority item asks Sam for it,
     because the 'Discipline in doubt' job only fires off kb/ccr_doubt.json, which is empty." THE GUARD reads the status
     file as this tree has it (CI rebuilds kb/status/commons.json first): while any counted card carries the automatic
     check's seed-untouched tag, a numbered Priority List job must open the seedless list; none may when the count is 0. */
  const facts = (S) => S.rows.find((r) => r.key === "course").facts;
  const seedCards = (S) => { const F = facts(S); return F.to_confirm && typeof F.to_confirm.cards === "number" ? F.to_confirm.cards : (F.tags || {}).seed_untouched_discipline; };
  const SEEDLESS = "#coci-lookup/list/seedless";
  const jobLi = (x, k) => x.d.querySelector('#cmf-jobs-list > li[data-job="' + k + '"]');
  const viewOf = (li) => li ? txt(li.querySelector(".cmf-job-v")).replace(/^view: /, "") : "";
  /* A numbered job whose view is the seedless list covers the seed-untouched cards. */
  const covered = (x) => Array.from(x.d.querySelectorAll("#cmf-jobs-list > li[data-job]")).some((li) => viewOf(li) === SEEDLESS);
  const guard = (x, S) => (seedCards(S) > 0) === covered(x);
  const withFacts = (patch) => { const S = JSON.parse(JSON.stringify(STALE)); Object.assign(facts(S), patch); return S; };
  check("(D) the status file counts the seed-untouched cards", typeof seedCards(STATUS) === "number", String(seedCards(STATUS)));
  check("(D) ⭐ THE GUARD: seed-untouched disciplines exist (" + seedCards(STATUS) + " cards), and a numbered Priority List job covers them", guard(f, STALE) && (seedCards(STALE) > 0 ? covered(f) : !covered(f)));
  /* The guard bites: the same page with the job taken out of commons_front.js fails it. */
  const NOJOB = FRONT.replace("if (TC && TC.n > 0) {", "if (false) {");
  const nojob = load("#commons", { front: NOJOB });
  await nojob.M.boot(); await settle();
  check("(D) ⭐ the guard fails a page whose list has no item for them", NOJOB !== FRONT && seedCards(STALE) > 0 && !guard(nojob, STALE) && !!nojob.d.querySelector("#cmf-jobs-list > li[data-job]"));
  /* A status file built before the to_confirm block (the tag's count alone) still raises the job. */
  const TAGONLY = withFacts({ to_confirm: null, tags: Object.assign({}, facts(STALE).tags, { seed_untouched_discipline: 9720 }) });
  const tg = load("#commons", { files: { "kb/status/commons.json": TAGONLY } });
  await tg.M.boot(); await settle();
  check("(D) ⭐ the job is named Disciplines to confirm and opens #coci-lookup/list/seedless", jobLi(tg, "confirm") && /Disciplines to confirm/.test(txt(jobLi(tg, "confirm"))) && viewOf(jobLi(tg, "confirm")) === SEEDLESS
    && /^9,720 cards to confirm$/.test(txt(jobLi(tg, "confirm").querySelector(".cmf-job-m"))), jobLi(tg, "confirm") && txt(jobLi(tg, "confirm")).slice(0, 200));
  check("(D) with no ruling on file there is no statewide filing owed job", !jobLi(tg, "subjrule"));
  /* The block as kb/_disciplines_to_confirm.py writes it: batch 1 first, the rulings made whose statewide filing is owed, with their held groups. */
  const BLOCK = { cards: 4131, disciplines: 3, batch1: 132, batch1_of: 443, lifts_to_ready: 3901, pending: 712, remint_held: 94,
    by_discipline: [{ discipline: "Art", code: "ARTS", cards: 510, batch1: 0, pending: 497, first: "ARTS M1336" },
      { discipline: "Biological Sciences", code: "BIOL", cards: 96, batch1: 7, pending: 0, first: "BIOL M1010" },
      { discipline: "Business", code: "BUSI", cards: 213, batch1: 28, pending: 0, first: "BUSI M1450" }],
    filings_owed: [{ local_code: "KIN", common_code: "KINE", common_subject: "Kinesiology", ruled_by: "Sam", ruled_on: "2026-12-16", filing_owed_by: "COBI", recheck_on: "2026-12-18", settled: null, cards: 695, to_confirm: 173, remint_held: 29 },
      { local_code: "ART", common_code: "ARTS", common_subject: "Art", ruled_by: "Sam", ruled_on: "2026-12-16", filing_owed_by: "COBI", recheck_on: "2026-12-18", settled: null, cards: 634, to_confirm: 539, remint_held: 63 },
      { local_code: "CHICANO", common_code: "ETHN", common_subject: "Ethnic Studies", ruled_by: "Sam", ruled_on: "2026-12-15", filing_owed_by: "COBI", recheck_on: "2026-12-18", settled: null, cards: 21, to_confirm: 18, remint_held: 2 },
      { local_code: "PE", common_code: "KINE", common_subject: "Kinesiology", ruled_by: "Sam", ruled_on: "2026-12-01", filing_owed_by: "COBI", recheck_on: "2026-12-03", settled: { discipline: "Kinesiology", at: "2026-12-15" }, cards: 40, to_confirm: 3, remint_held: 0 }] };
  const bk = load("#commons", { files: { "kb/status/commons.json": withFacts({ to_confirm: BLOCK }), "kb/reference/commons_card_goals.json": J("kb/reference/commons_card_goals.json"),
    "kb/ccr_doubt.json": { cards: [], settled: [], counts: { description: 0 }, discipline: "Kinesiology", generated_at: "2026-12-16T03:11:24Z" } } });
  await bk.M.boot(); await settle();
  const cj = jobLi(bk, "confirm"), cm = cj ? txt(cj.querySelector(".cmf-job-m")) : "";
  check("(D) ⭐ the metric is computed from the file: the cards, the common subjects, batch 1, what a confirm brings to ready, what waits on a statewide filing with its owner and recheck date",
    cm === "4,131 cards to confirm under 3 common subjects; 132 in batch 1 of the content remint, listed first; a confirm brings 3,901 to ready; 712 wait on a statewide subject filing COBI owes, recheck 2026-12-18", cm);
  check("(D) the job is a curator's, on the Courses and M-IDs card", cj && cj.getAttribute("data-pillar") === "Curate" && bk.F.JOB_CARD.confirm === "courses");
  cj.querySelector(".cmf-job-dv").dispatchEvent(new bk.w.MouseEvent("click", { bubbles: true, cancelable: true }));
  await settle();
  const barLis = Array.from(bk.d.querySelectorAll("#cmf-bar-list > li"));
  check("(D) ⭐ batch 1 ranks first in the Detailed View: Business (28), Biological Sciences (7), then Art (none, though it holds the most cards)",
    barLis.map((li) => li.getAttribute("data-item")).join("|") === "BUSI|BIOL|ARTS", barLis.map((li) => li.getAttribute("data-item")).join("|"));
  check("(D) each common subject is labeled, its code and title together, with its counts", /^Common subject BUSI Business 213 cards, 28 in batch 1 Open$/.test(txt(barLis[0]))
    && /^Common subject ARTS Art 510 cards, 497 waiting on a statewide subject filing Open$/.test(txt(barLis[2])), txt(barLis[0]) + " / " + txt(barLis[2]));
  check("(D) ⭐ each opens the Courses List's confirm bar on that common subject, and the full view is the seedless list", barLis[0].querySelector("a").getAttribute("href") === SEEDLESS + "/confirm/Business"
    && barLis[1].querySelector("a").getAttribute("href") === SEEDLESS + "/confirm/Biological%20Sciences" && !!bk.d.querySelector('#cmf-bar a[href="' + SEEDLESS + '"]'));
  /* (3) The Subjects rows: ruled, statewide filing owed. Sam ruled yes on both (2026-12-16), so the job is COBI's and
     never on the curator's numbered list (COBIx's review of #4923). */
  const sj = bk.d.querySelector('#cmf-cobi-list li[data-job="subjrule"]'), sm = sj ? txt(sj) : "";
  check("(D) ⭐ KIN to KINE, ART to ARTS and CHICANO to ETHN read as ruled, statewide filing owed, under COBI's name with a recheck date", sj && /Subject rulings made, statewide filing owed: KIN to KINE, ART to ARTS, CHICANO to ETHN/.test(sm)
    && sj.getAttribute("data-owner") === "COBI" && sj.getAttribute("data-recheck") === "2026-12-18" && bk.F.JOB_CARD.subjrule === "subjects" && sj.getAttribute("data-pillar") === "Curate", sm.slice(0, 200));
  check("(D) ⭐ a ruling already made is never a needs-you item: it is not on the numbered list", !jobLi(bk, "subjrule") && !/Pending subject rulings/.test(txt(bk.d.querySelector(".cmf"))));
  check("(D) ⭐ each ruling is labeled local subject and common subject, with the held remint groups it holds, computed",
    sm.indexOf("3 rulings made, statewide filing owed by COBI: local subject KIN to common subject KINE Kinesiology (ruled 2026-12-16; 29 held remint groups, 695 cards hold a course under it); local subject ART to common subject ARTS Art (ruled 2026-12-16; 63 held remint groups, 634 cards hold a course under it); local subject CHICANO to common subject ETHN Ethnic Studies (ruled 2026-12-15; 2 held remint groups, 21 cards hold a course under it); together 94 of the 94 remint groups held for a subject filing") >= 0, sm);
  check("(D) ⭐ the three filings cover every held remint group: 94 of 94, summed from the block", BLOCK.filings_owed.filter((r) => !r.settled).reduce((n, r) => n + r.remint_held, 0) === BLOCK.remint_held);
  check("(D) a settled ruling has left the job", !/\bPE\b/.test(sm));
  check("(D) its row sits under COBI is working on and opens the Subjects card", sj && sj.querySelector("a.cmf-cobi-name").getAttribute("href") === "#commons/card/subjects", sj && sj.innerHTML.slice(0, 300));
  /* (4) The Courses card's line: a zero in doubt never reads as nothing waiting. */
  const gl = bk.d.querySelector('[data-goal="courses"] li[data-metric="cards_in_doubt"]');
  const glLinks = gl ? Array.from(gl.querySelectorAll("a")).map((l) => l.getAttribute("href") + "=" + txt(l)) : [];
  check("(D) ⭐ the Courses card's line names both counts, each opening its list", gl && txt(gl) === "Cards waiting on a person: 0 in doubt to rule on and 4,131 with a discipline to confirm"
    && glLinks.join("|") === "#coci-lookup/list/doubt=0 in doubt to rule on|" + SEEDLESS + "=4,131 with a discipline to confirm", gl ? txt(gl) + " " + glLinks.join("|") : "no line");
  check("(D) the old line is gone from the goals file", !/In-doubt cards to rule on/.test(JSON.stringify(J("kb/reference/commons_card_goals.json"))) && !/In-doubt cards to rule on/.test(txt(bk.d.querySelector(".cmf"))));
  check("(D) the line is met only when both counts are zero", bk.F.GOAL_METRICS.cards_in_doubt({ doubtN: 0, toConfirm: { n: 0 } }).n === 0 && bk.F.GOAL_METRICS.cards_in_doubt({ doubtN: 0, toConfirm: { n: 5 } }).n === 5
    && bk.F.GOAL_METRICS.cards_in_doubt({ doubtN: 0, toConfirm: null }) === null);
  /* Nothing tagged: no job, and the guard still holds. */
  const ZERO = withFacts({ to_confirm: Object.assign({}, BLOCK, { cards: 0, by_discipline: [], filings_owed: [] }) });
  const z = load("#commons", { files: { "kb/status/commons.json": ZERO } });
  await z.M.boot(); await settle();
  check("(D) with no seed-untouched card there is no job, and the guard holds", !jobLi(z, "confirm") && !jobLi(z, "subjrule") && !z.d.querySelector('#cmf-cobi-list li[data-job="subjrule"]') && guard(z, ZERO) && !z.d.querySelector('#cmf-cobi-list li[data-job="confirm"]'));
  check("(D) no glyph and no internal name in the new jobs", !/[\u2190-\u21FF\u2600-\u27BF\u{1F300}-\u{1FAFF}]/u.test(txt(cj) + txt(sj)) && !/\b(Sky|COBIx)\b/.test(txt(cj) + txt(sj)));

  // ── the plain words ──
  const page = txt(f.d.querySelector(".cmf"));
  check("plain words: no discipline-in-doubt file on main, no Backfill fix, no off-site link on the Jobs list but Ask COBI", !/discipline-in-doubt file|on main|Backfill fix/.test(txt(needs)) && Array.from(needs.querySelectorAll('a[href^="http"]')).every(offSite));
  check("no glyph on the Jobs list", !/[\u2190-\u21FF\u2600-\u27BF\u{1F300}-\u{1FAFF}]/u.test(txt(needs)));
  check("American spelling", !/\b(colour|behaviour|organisation|analyse|centre|catalogue|whilst|amongst)\b/i.test(FRONT + PRG));
  check("the back link's CSS uses tokens only", !/#[0-9a-fA-F]{3,8}\b/.test(FRONT.slice(FRONT.indexOf("var BACK_CSS"), FRONT.indexOf("function ensureBackCss"))));
  check("page text has no UTC stamp", !/\d\d:\d\dZ\b/.test(page));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "  [" + r[2] + "]")));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
