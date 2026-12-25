// PR C2: every Commons card shows, collapsed, what is done and what is still needed (Sam, 2026-12-01, 3:34 to 3:42 PM
// PT: "Colleges and catalogs 118" read as if nothing is left; his ideas, an "X of Y" headline, small Collect, Curate
// and Connect marks on each card, and a total under each column; "small is good").
//
// WHAT THIS GUARDS:
//   (F1) ⭐ every card in the three columns leads with "<number> of <number>": no bare count, no bare percent;
//   (F2) every card carries one subline, linked through safeHref; the Plan card carries no marks;
//   (F3) ⭐ a card's marks are the pillars of its open Priority List jobs (one card with a Collect and a Curate job,
//        and one with all three, so any card can need all three), words with an aria-label, never a color alone;
//   (F4) ⭐ each column's total is the count of its cards with a mark;
//   (F5) no headline or subline says "confirmed" or counts a person's confirm;
//   (F6) a card with no open job reads "Nothing waits on you"; a fully ruled job (PR C1) leaves its card's marks.
// Run from repo root: `npm test` (or `node tests/commons_card_format.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons_subjects.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const safeHref = (h) => typeof h === "string" && (/^#[A-Za-z0-9_.~\/-]+$/.test(h) || /^https:\/\//.test(h));

function load(opt) {
  opt = opt || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html#commons", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  Object.defineProperty(w, "innerWidth", { value: 1400, configurable: true, writable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.fetch = function (url) {
    const path = String(url).split("?")[0];
    const ok = (b) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(b))) });
    if (opt.files && path in opt.files) return ok(opt.files[path]);
    if (fs.existsSync(path) && /\.json$/.test(path)) return ok(J(path));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  w.CPL_TABS = { loadScript: (src, name, cb) => cb() };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, F: () => w.CPL_COMMONS_FRONT };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 80; i++) await tick(); }

(async function () {
  const x = load();
  await x.M.boot(); await settle();
  const d = x.d;
  const cards = Array.from(d.querySelectorAll(".cmf-groups .cmf-card[data-key]"));
  const head = (c) => txt(c.querySelector(".cmf-headline"));
  const marks = (c) => Array.from(c.querySelectorAll(".cmf-cardmarks .cmf-mark")).map((m) => txt(m));
  console.log("Cards (headline | subline | marks):");
  cards.forEach((c) => console.log("  " + c.getAttribute("data-key") + ": " + head(c) + " | " + txt(c.querySelector(".cmf-subline")) + " | " + (marks(c).join(", ") || txt(c.querySelector(".cmf-mark-none")))));
  Array.from(d.querySelectorAll(".cmf-group-total")).forEach((t) => console.log("  " + txt(t)));

  check("(F1) nine cards sit in the three columns (College Data Collection folded into Colleges and catalogs, Sam 2026-12-02)", cards.length === 9, cards.length);
  const bad = cards.filter((c) => !/^\d[\d,]* of \d[\d,]* /.test(head(c)));
  check("(F1) ⭐ every card in the columns leads with <number> of <number>", !bad.length, bad.map((c) => c.getAttribute("data-key") + ": " + head(c)).join(" / "));
  check("(F1) no card's headline opens on a bare percent", cards.every((c) => !/^\d+%/.test(head(c))));
  const all = Array.from(d.querySelectorAll(".cmf-card[data-key]"));
  check("(F2) every card, the Plan card too, carries one subline whose link passes safeHref",
    all.every((c) => { const s = c.querySelectorAll(".cmf-subline"); const l = s[0] && s[0].querySelector("a"); return s.length === 1 && l && safeHref(l.getAttribute("href")); }),
    all.filter((c) => !c.querySelector(".cmf-subline a")).map((c) => c.getAttribute("data-key")).join(","));
  const plan = d.querySelector('.cmf-card[data-key="plan"]');
  check("(F2) the Plan card carries no marks", plan && !plan.querySelector(".cmf-cardmarks"));

  /* (F3) the marks are the pillars of each card's open jobs, from the Priority List as drawn */
  const items = Array.from(d.querySelectorAll("#cmf-jobs-list > li[data-job]")).map((li) => li.getAttribute("data-job"));
  const F = x.F();
  check("(F3) every Priority List job belongs to a card or is a decision", items.every((k) => F.JOB_CARD[k] || /^decision-/.test(k)), items.filter((k) => !F.JOB_CARD[k]).join(","));
  const mixed = F.cardMarks([{ key: "cor", pillar: "Collect" }, { key: "x", card: "colleges", pillar: "Curate" }]);
  const three = F.cardMarks([{ key: "signin", pillar: "Connect" }, { key: "a", card: "interconnect", pillar: "Curate" }, { key: "b", card: "interconnect", pillar: "Collect" }, { key: "signin", pillar: "Connect" }]);
  check("(F3) ⭐ a card with a Collect and a Curate job carries both, in pillar order", JSON.stringify(mixed.colleges) === '["Collect","Curate"]', JSON.stringify(mixed));
  check("(F3) ⭐ any card can need all three, each once", JSON.stringify(three.interconnect) === '["Collect","Curate","Connect"]', JSON.stringify(three));
  const ml = Array.from(d.querySelectorAll(".cmf-cardmarks .cmf-mark"));
  check("(F3) each mark is a word with an aria-label naming it", ml.length > 0 && ml.every((m) => m.getAttribute("aria-label") === txt(m) && /^(Collect|Curate|Connect): /.test(txt(m))));
  /* The Subjects card's Curate job is the titles to check. Since #4142 a generated title takes a code off that list, so
     the live file may hold none: pin the job with a fixture (the file with its generated titles cleared), as F6 does,
     rather than the day's data. Since the Dec 16 Subjects rulings the codes left without a generated title carry a
     recommendation or a save, so the fixture also adds one code of its own with neither. */
  const LST = J("kb/status/local_subject_titles.json"), gi = LST.columns.indexOf("generated");
  const own = LST.columns.map(() => null), put = (k, v) => { if (LST.columns.indexOf(k) >= 0) own[LST.columns.indexOf(k)] = v; };
  put("code", "ZZ TEST"); put("catalog_courses", 0); put("state_courses", 1); put("side", "state");
  put("title_state", "not_in_catalog"); put("credit_courses", 1); put("noncredit_courses", 0);
  const noGen = Object.assign({}, LST, { colleges: LST.colleges.map((c, i) => Object.assign({}, c, { rows: (c.rows || []).map((r) => { const q = r.slice(); if (gi >= 0 && gi < q.length) q[gi] = null; return q; }).concat(i ? [] : [own]) })) });
  const z = load({ files: { "kb/status/local_subject_titles.json": noGen } });
  await z.M.boot(); await settle();
  const subjects = z.d.querySelector('.cmf-card[data-key="subjects"]'), courses = d.querySelector('.cmf-card[data-key="courses"]');
  // Three marks per card since the S766 marks rework: the tagged pillar needs action, earlier ones are done, later ones wait.
  const curate = "Collect: done,Curate: needs action,Connect: waits on Curate";
  check("(F3) the Subjects and Courses and M-IDs cards mark Curate as needing action, as their jobs are tagged", marks(subjects).join() === curate && marks(courses).join() === curate, marks(subjects) + " / " + marks(courses));

  /* (F4) the column totals */
  const totals = Array.from(d.querySelectorAll(".cmf-group[data-group]")).map((g) => {
    const cs = Array.from(g.querySelectorAll(".cmf-card[data-key]")), n = cs.filter((c) => marks(c).length).length;
    return [txt(g.querySelector(".cmf-group-total")), g.getAttribute("data-name") + ": " + n + " of " + cs.length + (cs.length === 1 ? " card needs" : " cards need") + " action"];
  });
  check("(F4) ⭐ each column's total counts its cards with a mark", totals.length === 3 && totals.every((t) => t[0] === t[1]), JSON.stringify(totals));

  /* (F5) */
  check("(F5) no headline or subline says confirmed", cards.every((c) => !/confirm/i.test(head(c) + " " + txt(c.querySelector(".cmf-subline")))));

  /* (F6) */
  const cr = d.querySelector('.cmf-card[data-key="cr"]');
  check("(F6) a card with no open job reads Nothing waits on you", txt(cr.querySelector(".cmf-cardmarks")) === "Nothing waits on you");
  const R = J("kb/reference/rulings_waiting.json");
  R.rulings.push({ job: "held", item_key: "SUBJ:city_college_of_san_francisco|HLTH|credit", field: "subject_decision", slug: "city_college_of_san_francisco", college: "City College of San Francisco", code: "HLTH", date: "2026-12-01", who: "Sam", words: "t", value: { common_code: "HLTH" }, source: "#commons/subjects/held", replaces: null });
  R.rulings.push({ job: "held", item_key: "SUBJ:berkeley_city|MMDI|credit", field: "subject_decision", slug: "berkeley_city", college: "Berkeley City College", code: "MMDI", date: "2026-12-01", who: "Sam", words: "t", value: { common_code: "MULT" }, source: "#commons/subjects/held", replaces: null });
  /* The premise is a Subjects card with no job left. Since #4923 the card also holds Disciplines to confirm and the
     statewide filings owed, so the fixture clears those too; without that the card reads COBI is working on it on any
     day a discipline waits (S822: the check failed on main's tree, and on every PR that ran it). */
  const C0 = J("kb/status/commons.json");
  (C0.rows || []).concat(C0.building || []).forEach((r) => { if (r && r.facts && r.facts.to_confirm) { Object.keys(r.facts.to_confirm).forEach((k) => { if (typeof r.facts.to_confirm[k] === "number") r.facts.to_confirm[k] = 0; }); r.facts.to_confirm.filings_owed = []; r.facts.to_confirm.batch1_ids = []; r.facts.to_confirm.by_discipline = []; } });
  const y = load({ files: { "kb/reference/rulings_waiting.json": R, "kb/status/commons.json": C0, "kb/reference/subject_filings_owed.json": Object.assign({}, J("kb/reference/subject_filings_owed.json"), { rulings: [] }),
    "kb/status/local_subject_titles.json": Object.assign({}, J("kb/status/local_subject_titles.json"), { colleges: [] }) } });
  await y.M.boot(); await settle();
  const ys = y.d.querySelector('.cmf-card[data-key="subjects"]');
  check("(F6) ⭐ with every held code ruled and no title to check, the Subjects card reads Nothing waits on you",
    !y.d.querySelector('#cmf-jobs-list > li[data-job="held"]') && !y.d.querySelector('#cmf-jobs-list > li[data-job="titles"]') && txt(ys.querySelector(".cmf-cardmarks")) === "Nothing waits on you",
    txt(ys.querySelector(".cmf-cardmarks")) + " | " + Array.from(y.d.querySelectorAll("#cmf-jobs-list > li[data-job]")).map((l) => l.getAttribute("data-job")).join(","));

  let pass = 0;
  results.forEach((r) => { console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  [" + r[2] + "]")); if (r[1]) pass++; });
  console.log(pass + "/" + results.length + " passed");
  if (pass !== results.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
