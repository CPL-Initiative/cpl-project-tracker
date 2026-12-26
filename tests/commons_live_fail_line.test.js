// A Commons live overlay whose read fails says so where its figure renders (COBIx's non-blocking notes on #4275,
// #4276 and #4277, S776): one plain, muted line, "Live read failed; showing the last nightly build.", from one helper
// (LIVE_FAIL in commons_front.js). Before this the error string sat on the model and the page stayed silent.
// Also the ruled-list cap in the foldretire and foldlook metrics (3 names, then "and N more").
//
// WHAT THIS GUARDS (each line names the mutation that turns it red):
//   (L1) ⭐ for each overlay (doubt, held titles, nosubj, foldretire, foldlook, credit-recommendation decisions, the
//        Subjects saves), a rejected read alone puts the line on that overlay's job row and on each card its figures
//        feed, and nowhere else. Red when an overlay's error handler stops recording or redrawing, or a map entry goes;
//   (L2) ⭐ every read answering draws no line anywhere and leaves no error on the model;
//   (L3) a later read that answers takes the line away again (Refresh). Red when a success handler stops clearing;
//   (L4) the line is words only, muted by token, and hides with a collapsed card;
//   (L5) ⭐ capNames: under the cap the list is whole; over it, 3 names and "and N more";
//   (L6) ⭐ the foldretire and foldlook metrics cap their ruled lists; 3 ruled reads whole.
// Run from repo root: `npm test` (or `node tests/commons_live_fail_line.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
/* The doubt list as it stood on 2026-12-03, with open cards, so the doubt job draws (the overlay test's fixture). */
const FIXDIR = "tests/fixtures/commons_doubt_2026-12-03/";
const FIX = { "kb/ccr_doubt.json": J(FIXDIR + "ccr_doubt.json"), "kb/status/commons.json": J(FIXDIR + "commons.json"),
  "kb/status/priority_items.json": J(FIXDIR + "priority_items.json"),
  /* The test's own no-subject credential (S779): the committed worklist emptied once the Exhibit common subjects
     loaded (ba684f89), and an empty worklist makes no live read, so the nosubj overlay had nothing to fail. One
     credential here keeps the read, its line and its job whatever the committed count reads. */
  "kb/exhibit_subject_out/worklist.json": { schema: 1, written_at: "2026-12-03T00:00:00Z",
    items: [{ title: "AAG Industry Recognized Training", why: "no signal", issuer: "Automotive Apprenticeship Group (AAG)", exhibits: [] }] },
  /* The test's own held title (S809): the committed review file's held list emptied once the 103 rulings loaded
     (#4794, 8f5d953a), and an empty held list makes no live read and draws no exhibit job, so the held-titles overlay
     had nothing to fail. One held title, the first of the 103 as it stood at 7cce159c, keeps the read, its line and
     its job whatever the committed count reads. */
  "kb/exhibits_review.json": Object.assign(J("kb/exhibits_review.json"), { held: [{ raw: "COMM C1000: Public Speaking - Credit by Exam (ACE CR)",
    step: "Proposed", why: "the classifier is unsure (0.80)", colleges: [75, 79, 91], title: "Public Speaking", issuer: "California Community Colleges" }] }),
  /* The test's own untitled code (the Dec 16 Subjects rulings): the committed titles file's last codes to check took
     their saves, and an empty list draws no titles job, so the Subjects saves overlay had no job row to fail. One code
     with no title, no generated title and no recommendation keeps the job whatever the committed count reads. */
  "kb/status/local_subject_titles.json": withUntitled(J("kb/status/local_subject_titles.json")) };
function withUntitled(LST) {
  const c = LST.columns, row = c.map(() => null), set = (k, v) => { if (c.indexOf(k) >= 0) row[c.indexOf(k)] = v; };
  set("code", "ZZ TEST"); set("catalog_courses", 0); set("state_courses", 1); set("side", "state");
  set("title_state", "not_in_catalog"); set("credit_courses", 1); set("noncredit_courses", 0);
  const colleges = LST.colleges.map((x, i) => (i ? x : Object.assign({}, x, { rows: (x.rows || []).concat([row]) })));
  return Object.assign({}, LST, { colleges });
}
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_jobs.js", "commons_front.js", "commons_subjects.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const REST = "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/";
const ME = { email: "a@rccd.edu", access_token: "tok.en.x", refresh_token: "r" };
const WORDS = "Live read failed; showing the last nightly build.";

/* opt.fail: a substring of the REST address whose read is refused (500); null lets every read answer with no rows. */
function load(opt) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html#commons", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  Object.defineProperty(w, "innerWidth", { value: 1400, configurable: true, writable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.CPL_SESSION = { get: () => ME, isFresh: () => true, ensureFresh: () => Promise.resolve(ME), viewAddress: () => {},
    authHeaders: (x) => Object.assign({ apikey: "ANON", Authorization: "Bearer " + ME.access_token }, x || {}) };
  w.fetch = function (url) {
    url = String(url);
    const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(body))) });
    if (url.indexOf(REST) === 0) {
      if (opt.fail && decodeURIComponent(url).indexOf(opt.fail) >= 0) return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve([]) });
      return ok([]);
    }
    const path = url.split("?")[0];
    if (path in FIX) return ok(FIX[path]);
    if (fs.existsSync(path) && /\.json$/.test(path)) return ok(J(path));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  w.CPL_TABS = { loadScript: (src, name, cb) => cb() };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, T: w.CPL_COMMONS, F: w.CPL_COMMONS_FRONT };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 80; i++) await tick(); }
/* Where each line sits: the job row (Sam's numbered list or COBI is working on) or the card that holds it. */
function lines(x) {
  return [...x.d.querySelectorAll(".cmf-livefail")].map((n) => {
    const row = n.closest("li[data-job]"), c = n.closest(".cmf-card");
    return { at: row ? "job:" + row.getAttribute("data-job") : c ? "card:" + c.getAttribute("data-key") : "?", which: n.getAttribute("data-live-fail") || "", text: txt(n), n: n };
  });
}
const ERRORS = ["doubtLiveError", "heldLiveError", "nosubjLiveError", "foldretireLiveError", "foldlookLiveError", "misfileLiveError", "crLiveError", "subjectsLiveError"];
/* Each overlay: the REST read it makes, the error it records, the job rows and the cards its figures feed. shared: another
   job that reads the same rows and records its own error (misfile reads the Courses List rulings the doubt job reads). */
const OVERLAYS = [
  { name: "doubt", fail: "field=eq.ccr_procedure_request", err: "doubtLiveError", at: ["job:doubt", "job:misfile", "card:courses"], shared: { "job:misfile": "misfileLiveError" } },
  { name: "held titles", fail: "field=eq.unified_title_assignment", err: "heldLiveError", at: ["job:exhibit", "card:exhibit"] },
  { name: "nosubj", fail: "field=eq.subj_override", err: "nosubjLiveError", at: ["job:nosubj", "card:exhibit"] },
  { name: "foldretire", fail: "field=eq.cid_pattern_fold_retire", err: "foldretireLiveError", at: ["job:foldretire"] },
  { name: "foldlook", fail: "field=eq.cid_pattern_fold_look", err: "foldlookLiveError", at: ["job:foldlook"] },
  { name: "credit-recommendation decisions", fail: "cr_reference_decisions", err: "crLiveError", at: ["card:cr"] },
  { name: "Subjects saves", fail: "field=eq.subject_decision", err: "subjectsLiveError", at: ["job:titles", "card:subjects"] }];

(async function () {
  /* (L1) one overlay's read refused at a time */
  for (const o of OVERLAYS) {
    const x = load({ fail: o.fail });
    await x.T.boot(); await settle();
    const M = x.w.CPL_COMMONS_FRONT.NOW.M, L = lines(x), where = L.map((l) => l.at).sort(), errs = [o.err].concat(Object.values(o.shared || {}));
    check("(L1) ⭐ " + o.name + ": the failed read is recorded on the model, and only it", M && errs.every((e) => M[e]) && ERRORS.every((e) => errs.indexOf(e) >= 0 || !M[e]),
      M && ERRORS.filter((e) => M[e]));
    check("(L1) ⭐ " + o.name + ": the line shows on " + o.at.join(" and ") + " and nowhere else",
      JSON.stringify(where) === JSON.stringify(o.at.slice().sort()), where);
    check("(L1) " + o.name + ": each line names " + o.err + " and reads the plain words",
      L.length && L.every((l) => l.which === ((o.shared || {})[l.at] || o.err) && l.text === WORDS), L.map((l) => l.which + " " + l.text));
    const card = L.find((l) => /^card:/.test(l.at));
    if (card) check("(L1) " + o.name + ": a card's line sits right under its headline", card.n.previousElementSibling && card.n.previousElementSibling.classList.contains("cmf-headline"));
    x.w.close();
  }

  /* (L2) every read answers; (L3) then a Refresh after a failure clears the line */
  const ok = load({ fail: null });
  await ok.T.boot(); await settle();
  const M0 = ok.w.CPL_COMMONS_FRONT.NOW.M;
  check("(L2) ⭐ every read answering draws no line anywhere", lines(ok).length === 0, lines(ok).map((l) => l.at));
  check("(L2) ⭐ …and leaves no error on the model", M0 && ERRORS.every((e) => !M0[e]), M0 && ERRORS.filter((e) => M0[e]));
  const front = ok.w.CPL_COMMONS_FRONT;
  check("(L2) every overlay's job and card is drawn, so no line is missing for lack of a row", ["doubt", "exhibit", "nosubj", "foldretire", "foldlook", "misfile", "titles"]
    .every((k) => front.droplist.JOBS.all.some((it) => it.key === k)) && ["courses", "exhibit", "cr", "subjects"].every((k) => ok.d.querySelector('.cmf-card[data-key="' + k + '"]')),
    front.droplist.JOBS.all.map((it) => it.key));
  ok.w.close();

  const opt = { fail: "kb_curation?select" };
  const re = load(opt);
  await re.T.boot(); await settle();
  const before = lines(re).map((l) => l.at);
  opt.fail = null;
  check("(L3) every kb_curation overlay failed shows its line first", ["job:doubt", "job:exhibit", "job:nosubj", "job:foldretire", "job:foldlook", "card:courses", "card:exhibit"].every((k) => before.indexOf(k) >= 0), before);
  await re.w.CPL_COMMONS_FRONT.refreshLive(re.w.CPL_COMMONS_FRONT.NOW.M);
  await settle();
  /* Refresh re-reads held, doubt, foldretire and foldlook; nosubj reads once a page load and the Subjects module keeps
     its saves read, so their lines rightly stay until a reload. */
  const after = lines(re);
  check("(L3) ⭐ once Refresh's reads answer, their lines go", ["job:doubt", "job:exhibit", "job:foldretire", "job:foldlook", "card:courses"].every((k) => !after.some((l) => l.at === k))
    && after.every((l) => /^(nosubjLiveError|subjectsLiveError)$/.test(l.which)), after.map((l) => l.at + "|" + l.which));
  re.w.close();

  /* (L7) COBIx's note 1 on #4281: a failed credit-recommendation read, then a return to the tab whose read answers
     null (the session went stale), with no Refresh and so no redraw of every card. */
  const o7 = { fail: "cr_reference_decisions" };
  const st = load(o7);
  await st.T.boot(); await settle();
  check("(L7) the failed credit-recommendation read shows its line on the card first", lines(st).some((l) => l.at === "card:cr"), lines(st).map((l) => l.at));
  o7.fail = null;
  st.w.CPL_SESSION.isFresh = () => false;
  st.w.dispatchEvent(new st.w.CustomEvent("cpl-tab-activated", { detail: { tab: "commons" } }));
  await settle();
  const M7 = st.w.CPL_COMMONS_FRONT.NOW.M;
  check("(L7) ⭐ a return to the tab whose read answers null clears the error", M7 && !M7.crLiveError, M7 && M7.crLiveError);
  check("(L7) ⭐ …and takes the line off the card without a Refresh", !lines(st).some((l) => l.at === "card:cr"), lines(st).map((l) => l.at));
  st.w.close();

  /* (L4) words only, a token color, hidden with a collapsed card */
  const css = fs.readFileSync("commons_front.js", "utf8");
  check("(L4) the words carry no glyph", /^[A-Za-z;., ]+$/.test(WORDS));
  check("(L4) the line is muted by token, never a raw hex", /"\.cmf-livefail \{[^"]*color:var\(--cmn-muted\)[^"#]*\}"/.test(css));
  check("(L4) a collapsed card hides the line", /\.cmf-folded \.cmf-livefail/.test(css));

  /* (L5) capNames */
  const page = load({ fail: null });
  await page.T.boot(); await settle();
  const F = page.w.CPL_COMMONS_FRONT, PM = F.NOW.M;
  check("(L5) ⭐ under the cap the list is whole", F.capNames(["a", "b"]) === "a, b" && F.capNames(["a", "b", "c"]) === "a, b, c", F.capNames(["a", "b", "c"]));
  check("(L5) ⭐ over the cap: 3 names and N more", F.capNames(["a", "b", "c", "d"]) === "a, b, c and 1 more" && F.capNames(["a", "b", "c", "d", "e", "f"]) === "a, b, c and 3 more",
    F.capNames(["a", "b", "c", "d"]));

  /* (L6) the two fold metrics */
  const FOLDS = J("kb/reference/cid_pattern_folds.json"), AT = "2026-12-06T09:00:00-08:00";
  const job = (k) => F.jobItems(PM, F.needsModel(PM), {}).find((it) => it.key === k);
  const retire = (n) => { const J0 = F.foldretire.FOLDRETIRE, D = F.foldretire.merge(J0, FOLDS.emptied_mids.slice(0, n).map((x) => ({ mid: x.mid, ruling: "retire", date: AT.slice(0, 10), at: AT, who: "Sam" }))); PM.foldretire = J0.data = D; };
  const look = (n) => { const J0 = F.foldlook.FOLDLOOK, D = F.foldlook.merge(J0, FOLDS.flagged_for_review.slice(0, n).map((x) => ({ college: x.college, course: x.course, title: x.title,
    from_mid: x.from_mid, target: x.target, control_number: x.control_number, ruling: "keep", date: AT.slice(0, 10), at: AT, who: "Sam" }))); PM.foldlook = J0.data = D; };
  retire(3);
  const r3 = job("foldretire").metric;
  check("(L6) foldretire with 3 ruled names all 3, no tail", /; acted on 3 more: [^,]+ [A-Z][a-z]{2} \d{1,2}, \d{4}, [^,]+ [A-Z][a-z]{2} \d{1,2}, \d{4}, [^,]+ [A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(r3) && !/ and \d+ more$/.test(r3), r3);
  retire(7);
  const r7 = job("foldretire").metric, m7 = FOLDS.emptied_mids.slice(0, 3).map((x) => x.mid + " Dec 6, 2026").join(", ");
  check("(L6) ⭐ foldretire with 7 ruled names 3 and 4 more", r7.endsWith("; acted on 7 more: " + m7 + " and 4 more"), r7);
  look(2);
  const l2 = job("foldlook").metric;
  check("(L6) foldlook with 2 ruled names both, no tail", /; acted on 2 more: [^,]+ [A-Z][a-z]{2} \d{1,2}, \d{4}, [^,]+ [A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(l2), l2);
  const N6 = JSON.parse(require("fs").readFileSync("kb/reference/cid_pattern_folds.json", "utf8")).flagged_for_review.length;   /* from the file: a refresh moves it */
  look(N6);
  const l238 = job("foldlook").metric;
  check("(L6) ⭐ foldlook with every flagged course ruled names 3 and counts the rest", l238.indexOf(" acted on " + N6 + " more: ") > 0 && l238.endsWith(" and " + (N6 - 3) + " more") && /^0 courses to fold or keep; acted on \d+ more: [^,]+ [A-Z][a-z]{2} \d{1,2}, \d{4}, [^,]+ [A-Z][a-z]{2} \d{1,2}, \d{4}, [^,]+ [A-Z][a-z]{2} \d{1,2}, \d{4} and \d+ more$/.test(l238), l238);
  page.w.close();

  let fail = 0;
  for (const [name, okk, why] of results) { console.log((okk ? "  ok   " : "  FAIL ") + name + (okk || why == null ? "" : "\n         " + JSON.stringify(why).slice(0, 400))); if (!okk) fail++; }
  console.log("\n" + (results.length - fail) + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
