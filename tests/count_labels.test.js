// Count labels: a program or course count names its bucket, and a progress denominator holds no flagged item.
//
// The owner's ask (2026-12-15, 4:03 PM PT; cobix/handoff-20261215-commons-cards, FOR_SKY.md section (f)): the page
// showed 18,187 and 20,282, both called "Active programs". One was the programs active in COCI (the state inventory);
// the other was those less two groups set aside. The vocabulary is kb/reference/count_labels.json: Active in COCI,
// Offered, Not in catalog, Catalog only, Catalog not checked. Progress counts against Offered (ruled the same day).
// Duplicate in COCI joined on 2026-12-16 (the owner's ruling on the 392 inventory-only programs): a second COCI listing
// of a program already collected leaves the denominator under its own flag.
//
// WHAT THIS GUARDS:
//   (L1) ⭐ the labels file holds the six labels, their definitions and progress_denominator "offered"; it never says
//        "Approved in COCI" (COCI's own Approved status is not Active); and the one helper the pages read
//        (COUNT_LABELS in commons_program_records.js) is the file's own content;
//   (L2) ⭐ no rendered count prints a bare "Active" beside a program or a course: the string literals of every page
//        that shows these counts (College Collections, the model and its job list, the Collect bar's tables, the ETA
//        clock, the Program Requirements tab, the college pages, the college workbook), the card goals file and the
//        data dictionary, every job's own words, and the Collect bar as jsdom draws it. "active in COCI" is the only
//        form allowed;
//   (L3) ⭐ a label is a noun: none in the Collect bar or the job list is a question (tests/commons_page_clarity.test.js
//        holds that none opens on What, When, How or Why);
//   (D1) ⭐ the Programs denominator is the offered programs: its bucket is the file's progress_denominator, and the
//        recount holds on the committed headline: denominator + flagged not in catalog + flagged duplicate in
//        COCI = Active in COCI, with no other exclusion. The programs still to pass are offered programs, so they stay in the denominator;
//   (D2) ⭐ a flagged program is never in the denominator: flagging more programs takes exactly that many out, and a
//        headline day's tail takes none out; a duplicate in COCI leaves it too, under its own label; and the inventory-only
//        round file holds the four groups as listed (set aside, duplicate, probable rename kept in the count, in the
//        catalog after all), with only the first two among the set-aside letters;
//   (D3) ⭐ every progress measure names what it counts against: offered programs, with the two flagged counts beside
//        what is left on the Programs job; or courses on programs active in COCI, and since no catalog check covers
//        those yet, the bar says how many colleges' catalog course lists are on file, or Catalog not checked;
//   (D4) the builder's switch agrees (kb/_catalog_coverage.py), and a committed kb/status/commons_data.json written
//        since the change carries the same recount (an older file carries no bucket and is rebuilt on main);
//   (D5) ⭐ the model's target is Active in COCI less the set-aside and, with the tail switch on, the tail; what is left
//        is what the collected count has not reached;
//   (R1) ⭐ the Collect bar shows it: the Programs tab leads with "<collected> of <offered> offered programs collected",
//        and the Outlines tab names its base and says how many colleges' catalogs were checked.
//
// College Collections replaced the front page on 2026-12-25 (r-college-collections-one-view-mock-approved-sam-2026-12-25).
// The front page's cards drew (D3) and (R1) until then; the job list and the Collect bar carry them now, and the job list
// carries (D5).
// Mutations that turn this red: a label typed on a page ("Active programs"); the tail switch put back on (the
// denominator then drops unflagged programs); a typed flagged count; a new progress measure with no label; the Outlines
// headline without its catalog count; a job named as a question.
// Run from repo root: `npm test` (or `node tests/count_labels.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const ITEMS = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));
const fmt = (n) => Number(n).toLocaleString("en-US");

const LABELS = J("kb/reference/count_labels.json");
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const DATA_PATH = "kb/status/commons_data.json", PR_PATH = "kb/status/program-requirements.json";

/* The Collect bar as drawn, over the committed files; files replaces any path. One open bar draws every tab. */
async function drawBar(files) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html#commons/bar/colleges", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, ok = (b) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(clone(b)) });
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.CPL_SESSION = { get: () => null, isFresh: () => true, ensureFresh: () => Promise.resolve(null), authHeaders: (h) => Object.assign({}, h || {}) };
  w.fetch = function (url) {
    const path = String(url).split("?")[0];
    if (/rest\/v1|rpc\//.test(path)) return ok([]);
    if (files && path in files) return ok(files[path]);
    if (fs.existsSync(path) && /\.json$/.test(path)) return ok(J(path));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  await w.CPL_COMMONS.boot();
  for (let i = 0; i < 80; i++) await new Promise((r) => setTimeout(r, 0));
  return { w, over: w.document.getElementById("cmn-over"), head: (tab) => txt(w.document.querySelector("#cmf-cview-" + tab + " .cmf-headline")) };
}
/* The model and its job list as data, which AI Assist draws. tailOn turns the tail switch on in the text of
   commons_program_records.js as the page reads it. */
async function model(files, tailOn) {
  const real = fs.readFileSync;
  if (tailOn) fs.readFileSync = function (p) { const t = real.apply(fs, arguments); return /commons_program_records\.js$/.test(String(p)) ? String(t).replace("TAIL_SET_ASIDE = false;", "TAIL_SET_ASIDE = true;") : t; };
  let p;
  try { p = await ITEMS.loadPage({ files: files || {} }); } finally { fs.readFileSync = real; }
  const jobs = p.F.jobItems(p.M, p.F.needsModel(p.M), p.M._opts || {});
  return { F: p.F, M: p.M, jobs: jobs, job: (k) => jobs.find((j) => j.key === k) };
}

/* A bare "Active" beside a program or a course. "active in COCI" is the defined form, so "programs active in COCI"
   passes and "Active programs", "active program", "Active-program course", "Active courses" and "programs that are
   active" do not. A COCI status named in a list ("Active, Teachout and Approved programs") is not a count label. */
const BARE = [/\b[Aa]ctive[- ](?:[Pp]rograms?|[Cc]ourses?)\b/, /\b(?:[Pp]rograms?|[Cc]ourses?)\s+(?:(?:that\s+)?(?:is|are)\s+)?[Aa]ctive\b(?!\s+in\s+COCI)/];
function bare(s) { for (const re of BARE) { const m = re.exec(s); if (m) return s.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, " "); } return null; }
/* A file's string literals: block comments and whole-line comments leave first, so a comment may say what it likes. */
function literals(src) {
  const code = src.replace(/\/\*[\s\S]*?\*\//g, " ").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  return code.match(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g) || [];
}

(async function () {
  /* ── (L1) the file and the one helper ── */
  const KEYS = ["coci_active", "offered", "not_in_catalog", "catalog_only", "catalog_unchecked", "duplicate_in_coci"];
  check("(L1) ⭐ the file holds the six labels", JSON.stringify(Object.keys(LABELS.labels)) === JSON.stringify(KEYS)
    && JSON.stringify(KEYS.map((k) => LABELS.labels[k])) === JSON.stringify(["Active in COCI", "Offered", "Not in catalog", "Catalog only", "Catalog not checked", "Duplicate in COCI"]), JSON.stringify(LABELS.labels));
  check("(L1) ⭐ the flagged buckets are named, and the progress denominator is none of them", JSON.stringify(LABELS.flagged) === JSON.stringify(["not_in_catalog", "duplicate_in_coci", "catalog_only"])
    && LABELS.flagged.indexOf(LABELS.progress_denominator) < 0, JSON.stringify(LABELS.flagged));
  check("(L1) every label has a definition", KEYS.every((k) => typeof LABELS.definitions[k] === "string" && LABELS.definitions[k].length > 10));
  check("(L1) ⭐ progress counts against Offered", LABELS.progress_denominator === "offered", LABELS.progress_denominator);
  check("(L1) no label says Approved in COCI", !/Approved in COCI/.test(JSON.stringify(LABELS.labels)));
  const x = await drawBar();
  const PRG = x.w.CPL_PROGRAM_RECORDS, CL = PRG.COUNT_LABELS;
  check("(L1) ⭐ the helper is the file's own content", !!CL && JSON.stringify(CL.labels) === JSON.stringify(LABELS.labels)
    && JSON.stringify(CL.definitions) === JSON.stringify(LABELS.definitions) && CL.progress_denominator === LABELS.progress_denominator && x.w.CPL_COUNT_LABELS === CL);
  check("(L1) the helper writes a label on a noun", CL.of("offered", "programs") === "offered programs" && CL.of("coci_active", "programs") === "programs active in COCI"
    && CL.of("not_in_catalog", "programs") === "programs not in catalog" && CL.coursesOn === "courses on programs active in COCI" && CL.label("catalog_unchecked") === "Catalog not checked",
  [CL.of("offered", "programs"), CL.of("coci_active", "programs"), CL.coursesOn].join(" | "));

  /* ── (L2) no bare Active in a rendered count ── */
  check("(L2) the pattern knows a bare label from a defined one",
    ["18,187 of 20,282 Active programs", "an active program", "any Active-program course", "Active courses with SLOs", "courses in Active programs", "programs that are active"].every((s) => bare(s))
    && ["20,282 programs active in COCI", "courses on programs active in COCI", "19,732 offered programs", "Active in COCI: 20,282", "The captures list Active, Teachout and Approved programs", "Teachout programs (apart from Active)"].every((s) => !bare(s)));
  const PAGES = ["commons_canonical_lists.js", "commons_jobs.js", "commons_front.js", "commons_data.js", "commons_data_cards.js", "commons_eta_clock.js", "commons_program_records.js", "program_requirements.js", "cpl_pathways.js", "college_cpl_workbook.js"];
  PAGES.forEach((f) => {
    const hits = literals(fs.readFileSync(f, "utf8")).map(bare).filter(Boolean);
    check("(L2) ⭐ " + f + " prints no bare Active beside a program or a course", !hits.length, hits.length + ": " + hits.slice(0, 4).join(" / "));
  });
  ["kb/reference/commons_card_goals.json", "kb/cdc_data_dictionary.json"].forEach((f) => {
    const hits = (fs.readFileSync(f, "utf8").match(/"(?:[^"\\\n]|\\.)*"/g) || []).map(bare).filter(Boolean);
    check("(L2) ⭐ " + f + " prints no bare Active beside a program or a course", !hits.length, hits.slice(0, 4).join(" / "));
  });

  /* ── (D1) the committed headline: the recount ── */
  const PR = J(PR_PATH), H = PR.headline, last = H[H.length - 1], R = PRG.compute(PR);
  check("(D1) the tail switch is off: the programs still to pass stay in the denominator", PRG.TAIL_SET_ASIDE === false, PRG.TAIL_SET_ASIDE);
  check("(D1) ⭐ the Programs denominator's bucket is the file's progress_denominator", R.denominatorBucket === LABELS.progress_denominator && R.offered === R.target, R.denominatorBucket);
  const flaggedSum = (r) => r.flagged.not_in_catalog + r.flagged.duplicate_in_coci;
  check("(D1) ⭐ recount: denominator + flagged not in catalog + flagged duplicate in COCI = Active in COCI, with no other exclusion",
    R.target + flaggedSum(R) === R.active && R.active === last.active, R.target + " + " + flaggedSum(R) + " vs " + R.active);
  check("(D1) the flagged counts are the day's own set-aside and its duplicates, never typed", flaggedSum(R) === (last.set_aside || 0) && R.flagged.duplicate_in_coci === (last.duplicate_in_coci || 0)
    && R.notInCatalog === R.flagged.not_in_catalog && R.duplicateInCoci === R.flagged.duplicate_in_coci, JSON.stringify(R.flagged) + " vs " + last.set_aside);
  check("(D1) what is left is the offered programs less those collected", R.left === R.target - R.collected && R.tail === 0, JSON.stringify([R.left, R.target, R.collected, R.tail]));
  check("(D1) the share is collected over offered", Math.abs(R.share - R.collected / R.target) < 1e-12, R.share);

  /* ── (D2) a flagged program is never in the denominator ── */
  const day = (o) => ({ headline: [Object.assign({ day: "2026-12-01", active: 1000, complete: 600, gaps_noted: 100, colleges: 5 }, o)] });
  const A = PRG.compute(day({ set_aside: 50, tail: 250 })), B = PRG.compute(day({ set_aside: 80, tail: 220 })), Z = PRG.compute(day({}));
  check("(D2) ⭐ 50 flagged of 1,000 leave a denominator of 950, with the 250 still to pass inside it", A.target === 950 && A.left === 250 && A.flagged.not_in_catalog === 50, JSON.stringify([A.target, A.left]));
  check("(D2) ⭐ flagging 30 more takes exactly 30 out", B.target === A.target - 30 && B.left === A.left - 30 && B.target + B.flagged.not_in_catalog === B.active, JSON.stringify([B.target, B.left]));
  check("(D2) a day with nothing flagged counts against every program active in COCI", Z.target === 1000 && Z.flagged.not_in_catalog === 0 && Z.left === 300, JSON.stringify([Z.target, Z.left]));

  /* A duplicate in COCI: out of the denominator, under its own label, never counted as not in catalog. */
  const Dp = PRG.compute(day({ set_aside: 80, duplicate_in_coci: 18, tail: 220 }));
  check("(D2) ⭐ 18 duplicates in COCI among 80 set aside: both leave the denominator, each under its own flag", Dp.target === 920 && Dp.flagged.duplicate_in_coci === 18 && Dp.flagged.not_in_catalog === 62
    && Dp.target + Dp.flagged.not_in_catalog + Dp.flagged.duplicate_in_coci === Dp.active, JSON.stringify([Dp.target, Dp.flagged]));
  check("(D2) a duplicate count never exceeds the day's set-aside", PRG.compute(day({ set_aside: 5, duplicate_in_coci: 9 })).flagged.not_in_catalog === 0);
  /* The inventory-only round (the owner's ruling, 2026-12-16): the four groups as the hand-over lists them. */
  const RND = J("kb/reference/programs/inventory_only_round_2026-12-15.json"), bar = fs.readFileSync("kb/_program_confidence_bar.py", "utf8");
  const byLetter = {}; RND.programs.forEach((q) => { byLetter[q.recommendation] = (byLetter[q.recommendation] || 0) + 1; });
  const keys = RND.programs.concat(RND.in_catalog_after_all.programs).map((q) => q.slug + "|" + q.cn);
  const asideLetters = JSON.parse((bar.match(/^SET_ASIDE_LETTERS = \(([^)]*)\)/m) || ["", ""])[1].replace(/^/, "[").replace(/,?\s*$/, "]"));
  const dupLetters = JSON.parse((bar.match(/^DUPLICATE_LETTERS = \(([^)]*)\)/m) || ["", ""])[1].replace(/^/, "[").replace(/,?\s*$/, "]"));
  check("(D2) ⭐ the round file's totals are its own rows, and no program is in two groups", RND.totals.set_aside_not_in_catalog === (byLetter.D || 0) && RND.totals.duplicate_in_coci === (byLetter.E || 0)
    && RND.totals.probable_rename === (byLetter.R || 0) && RND.totals.in_catalog_after_all === RND.in_catalog_after_all.programs.length
    && RND.totals.n === keys.length && new Set(keys).size === keys.length, JSON.stringify(byLetter));
  check("(D2) ⭐ set aside and duplicate leave the denominator; a probable rename and a program in the catalog stay in it", asideLetters.indexOf("D") >= 0 && asideLetters.indexOf("E") >= 0 && asideLetters.indexOf("R") < 0
    && JSON.stringify(dupLetters) === JSON.stringify(["E"]) && RND.in_catalog_after_all.programs.every((q) => !q.recommendation), JSON.stringify([asideLetters, dupLetters]));
  check("(D2) every duplicate carries the Duplicate in COCI flag", RND.programs.filter((q) => q.recommendation === "E").every((q) => q.flag === "duplicate_in_coci") && /"duplicate_in_coci": "Duplicate in COCI:/.test(bar));

  /* ── (D3) each progress measure names what it counts against ── */
  const now = await model(), G = now.F.GOAL_METRICS, prog = now.job("programs");
  const stub = { programs: R, courses: { active: 5000, slo: 3000, obj: 2000 } };
  const pc = G.programs_collected(stub), pn = G.programs_neither(stub), sc = G.slo_courses(stub), oc = G.objective_courses(stub);
  check("(D3) ⭐ the two program measures count against offered programs", now.M.programs.denominatorBucket === "offered" && now.M.programs.target === R.target
    && [pc, pn].every((m) => m.of === R.target && m.words === "offered programs" && m.of + m.flagged.not_in_catalog + m.flagged.duplicate_in_coci === R.active), JSON.stringify([now.M.programs.denominatorBucket, pc]));
  /* The live headline carries duplicates once the census counts them (first on Dec 16, 2026): the words name both. */
  const flaggedWords = "Not in catalog: " + fmt(R.notInCatalog) + " flagged" + (R.duplicateInCoci ? ", Duplicate in COCI: " + fmt(R.duplicateInCoci) + " flagged" : "");
  const leftNow = R.target - G.programs_collected(now.M).n;
  check("(D3) ⭐ the Programs job shows the flagged count beside what is left, computed; a met target leaves no job",
    leftNow > 0 ? !!prog && prog.metric === fmt(leftNow) + " of " + fmt(R.target) + " offered programs; " + flaggedWords : !prog, prog && prog.metric);
  /* The Dec 16 case on the loaded page: 80 set aside, 18 of them duplicates in COCI. No census figure leads here. */
  const PRD = clone(PR), pd = PRD.headline[PRD.headline.length - 1], noCensus = J(DATA_PATH);
  delete noCensus.catalog_coverage;
  Object.assign(pd, { active: 1000, complete: 600, gaps_noted: 100, set_aside: 80, duplicate_in_coci: 18, tail: 220 });
  const FIX = { [PR_PATH]: PRD, [DATA_PATH]: noCensus }, off = await model(FIX), dup = off.job("programs");
  check("(D3) ⭐ a duplicate count is shown under its own label", !!dup && dup.metric === "220 of 920 offered programs; Not in catalog: 62 flagged, Duplicate in COCI: 18 flagged", dup && dup.metric);
  check("(D3) ⭐ the two course measures name their base: courses on programs active in COCI",
    [sc, oc].every((m) => m.of === 5000 && m.words === "courses on programs active in COCI") && sc.n === 3000 && oc.n === 2000, JSON.stringify([sc, oc]));
  /* Every measure whose denominator counts programs or courses is one of the four above: a new one must take its words
     from the labels. */
  const src = fs.readFileSync("commons_front.js", "utf8"), body = src.slice(src.indexOf("var GOAL_METRICS = {"), src.indexOf("function barHeads("));
  const counting = (body.match(/^    \w+: function \(M\) \{.*$/gm) || []).filter((l) => /of: (P\.target|P\.active|C\.active|Co\.active)/.test(l));
  check("(D3) ⭐ every measure counted against programs or courses takes its words from the labels", counting.length === 4 && counting.every((l) => /words: CL\(\)\./.test(l)), counting.map((l) => l.trim().split(":")[0]).join(","));

  /* ── (D4) the builder ── */
  const py = fs.readFileSync("kb/_catalog_coverage.py", "utf8").match(/^TAIL_SET_ASIDE\s*=\s*(True|False)\s*$/m);
  check("(D4) kb/_catalog_coverage.py carries the same switch, off", py && py[1] === "False", py && py[1]);
  const DATA = J(DATA_PATH), SW = ((DATA.catalog_coverage || {}).statewide) || {}, PF = (SW.fields || {}).programs || {};
  if (PF.denominator_bucket != null) {
    check("(D4) ⭐ the committed catalog coverage counts programs against offered, and the recount holds",
      PF.denominator_bucket === "offered" && PF.needed + PF.flagged.not_in_catalog + (PF.flagged.duplicate_in_coci || 0) === SW.coci_active && SW.tail === 0
      && ["slos", "objectives"].every((k) => SW.fields[k].denominator_bucket === "catalog_unchecked"), JSON.stringify(PF));
  } else {
    console.log("     (D4) kb/status/commons_data.json was written before the count labels; main rebuilds it, and tests/catalog_coverage_test.py (9) recounts the builder.");
  }

  /* ── (D5) the target and what is left, in the model ──
     Gaps noted count as collected (r-eta-gaps-noted-count-collected-sam-2026-11-28); the set-aside (#4478) and, with the
     switch on (the owner's Dec 13 re-plan, off since Dec 15), the tail leave the target. */
  const on = await model(FIX, true);
  const reads = (q, tail) => q.M.programs.target === 1000 - 80 - tail && q.M.programs.left === q.M.programs.target - 700 && q.M.programs.tail === tail;
  check("(D5) ⭐ the model's target is Active less the set-aside and, with the switch on, the tail; left is what collected has not reached", reads(off, 0) && reads(on, 220),
    JSON.stringify([off, on].map((q) => [q.M.programs.target, q.M.programs.left, q.M.programs.tail])));

  /* ── (R1) the Collect bar ── */
  const head = x.head("programs"), num = (s) => Number(String(s || "").replace(/,/g, ""));
  const hm = /^([\d,]+) of ([\d,]+) offered programs collected \((\d+)%\)/.exec(head) || [];
  check("(R1) ⭐ the Programs tab leads with collected of offered", hm.length === 4 && num(hm[1]) === R.target - leftNow && num(hm[2]) === R.target && Math.round(100 * num(hm[1]) / R.target) === Number(hm[3]), head);
  check("(R1) no figure of 550 or 19,732 is typed into a page", PAGES.every((f) => !/\b550\b.*flagged|19,732|\b19732\b/.test(fs.readFileSync(f, "utf8"))));
  check("(R1) the Outlines tab names its base", /^[\d,]+ of [\d,]+ courses on programs active in COCI have student learning outcomes\. /.test(x.head("outlines")), x.head("outlines"));
  /* With a count on file the tab says how many colleges' catalogs were checked; without one, the label alone. */
  const checkedWords = async (n) => { const D = clone(DATA), sw = D.catalog_coverage.statewide; if (n) sw.courses_catalog_checked = n; else delete sw.courses_catalog_checked; return (await drawBar({ [DATA_PATH]: D })).head("outlines"); };
  const with37 = await checkedWords({ colleges: 37, of: 116 }), without = await checkedWords(null);
  check("(R1) ⭐ the Outlines tab says how many colleges' catalogs were checked: 37 of 116 on the fixture", / Catalog checked: 37 of 116 colleges$/.test(with37), with37);
  check("(D3) with no count on file the Outlines tab says Catalog not checked", / Catalog not checked$/.test(without), without);

  /* As drawn, then as the job list says it: text and the attributes a reader meets. Words a generated status file carries are the
     builder's (main rebuilds those files), so a table's data cells and list items stay out; the scan reads the words
     the page's own code writes. */
  const drawn = Array.from(x.over.querySelectorAll("p, h2, h3, h4, th, caption, label, button")).map(txt)
    .concat(Array.from(x.over.querySelectorAll("[aria-label], [title]")).map((e) => (e.getAttribute("aria-label") || "") + " " + (e.getAttribute("title") || ""))).filter(Boolean);
  const drawnHits = drawn.map(bare).filter(Boolean);
  check("(L2) ⭐ the Collect bar as drawn prints no bare Active beside a program or a course", drawn.length > 100 && !drawnHits.length, drawn.length + " texts; " + drawnHits.slice(0, 4).join(" / "));
  const said = now.jobs.reduce((l, j) => l.concat(["name", "metric", "sub", "counted", "rule", "holds", "cobiLine"].map((k) => j[k]).filter(Boolean)), []), saidHits = said.map(bare).filter(Boolean);
  check("(L2) ⭐ no job prints a bare Active beside a program or a course", now.jobs.length > 2 && said.length > 4 * now.jobs.length && !saidHits.length, said.length + " texts; " + saidHits.slice(0, 4).join(" / "));
  /* The labels the page's own code writes: a row's cells carry course and program titles, which may ask what they like. */
  const labels = Array.from(x.over.querySelectorAll("h2, h3, h4, summary, th, caption, label, button")).filter((e) => !e.closest("td, li")).map(txt).filter(Boolean).concat(now.jobs.map((j) => j.name));
  const asks = labels.filter((l) => /\?$/.test(l));
  check("(L3) ⭐ no label in the Collect bar or the job list is a question", labels.length > 60 && !asks.length, labels.length + " labels; " + asks.slice(0, 4).join(" / "));

  finish();
})().catch((e) => { console.error(e); process.exit(1); });
function finish() {
  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + String(why).slice(0, 400))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
}
