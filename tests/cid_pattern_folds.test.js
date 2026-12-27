// The C-ID/CCN pattern folds on the Commons Priority List (S766; Sam, 2026-12-02 3:35 PM PT, COBIx's recommendation
// approved 4:18 PM PT). kb/reference/cid_pattern_folds.json names the M-IDs the folds left with no member and the
// strong or likely folds a person flagged; each is one Curate job, on the Courses card, Sam's as curator, rechecked on
// the first Monday after the data day (S812, COBIx's audit of Dec 15: the typed 2026-12-09 recheck went stale and is
// gone; the default is computed, F.jobRecheck).
//
// WHAT THIS GUARDS (each line names the mutation that turns it red):
//   (1) foldsOf reads the committed file: the emptied M-IDs, the flagged rows and three real examples. Red when the
//       builder renames emptied_mids, flagged_for_review or flagged_examples;
//   (2) jobItems adds the two jobs with their owner, recheck date and Courses card, and the flagged job's first line
//       names a real example with its flag. Red when either job, its JOB_OWNER or its JOB_CARD entry is removed;
//   (3) the Priority List, built from the committed files, holds both jobs with "Owner: ... · recheck <the first
//       Monday after the data day>". Red when boot stops reading FILES.folds;
//   (4) no job says a fold is an approval. Red when a job's words call a folded course C-ID approved;
//   (5) a fold not applied (its course left its M-ID; kb/status/mid_readiness.json folds_not_applied) is one COBI job,
//       rechecked on the same computed Monday, drawn exactly when the count is above 0 (COBIx's review of #4101). Red
//       when the job or its boot read is removed.
// Run from repo root: node tests/cid_pattern_folds.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, got) { results.push([name, !!cond, got]); }
function txt(e) { return (e && e.textContent || "").replace(/\s+/g, " ").trim(); }
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_jobs.js", "commons_front.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
const FOLDS = JSON.parse(fs.readFileSync("kb/reference/cid_pattern_folds.json", "utf8"));

function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || "#commons"), runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {};
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  Object.defineProperty(w, "innerWidth", { value: 1000, configurable: true, writable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  w.fetch = function (url) {
    const p = String(url).split("?")[0].replace(/^\.?\//, "");
    if (!/^https?:/.test(p) && fs.existsSync(p) && fs.statSync(p).isFile()) {
      const body = fs.readFileSync(p, "utf8");
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(body)), text: () => Promise.resolve(body) });
    }
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")), text: () => Promise.resolve("") });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, F: () => w.CPL_COMMONS_FRONT };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
const dnum = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000;
/* The default recheck, restated (S812, COBIx's audit of Dec 15): the first Monday strictly after the data day. */
function mondayAfter(n) { let m = n + 1; while (new Date(m * 86400000).getUTCDay() !== 1) m++; return new Date(m * 86400000).toISOString().slice(0, 10); }
/* The models below carry a data day, so the recheck they compute is fixed: Tuesday Dec 15, 2026, to Monday Dec 21. */
const DAY = dnum("2026-12-15"), RECHECK = mondayAfter(DAY);

(async function () {
  const x = load("#commons");
  const F = x.F();
  // (1)
  const FO = F.foldsOf(FOLDS);
  check("(1) foldsOf reads the emptied M-IDs and the flagged rows", FO && FO.emptied.length === FOLDS.emptied_mids.length && FO.emptied.length > 0
    && FO.flagged.length === FOLDS.flagged_for_review.length && FO.folded === FOLDS.folded.length, FO && [FO.emptied.length, FO.flagged.length, FO.folded]);
  /* The builder names one example for each kind of flag, up to three; the rulings of 2026-12-26 left one kind. */
  const EX = FOLDS.flagged_examples, open = (e) => FOLDS.flagged_for_review.some((r) => r.college === e.college && r.course === e.course && r.target === e.target);
  check("(1) the real examples for a person's first look come from the file, and each is still flagged", FO && FO.examples.length === EX.length && EX.length <= 3
    && (EX.length > 0 || !FOLDS.flagged_for_review.length) && FO.examples.every((e, i) => e.course === EX[i].course && open(e)), FO && FO.examples[0]);
  check("(1) no file, no jobs", F.foldsOf(null) === null);

  // (2)
  const items = F.jobItems({ colleges: {}, programs: {}, folds: FO, lastN: DAY }, { outline: null, term: { wanted: [] } }, {});
  const by = Object.fromEntries(items.map((it) => [it.key, it]));
  const R = by.foldretire, L = by.foldlook;
  check("(2) ⭐ the emptied M-IDs are one Curate job to retire, Sam's, rechecked on the first Monday after the data day (" + RECHECK + "), on the Courses card",
    RECHECK === "2026-12-21" && R && R.pillar === "Curate" && R.n === FO.emptied.length && R.owner === "CPL curator" && R.recheck === RECHECK
      && F.JOB_CARD.foldretire === "courses" && /to retire/.test(R.metric) && /Nothing is deleted/.test(R.holds), R);
  check("(2) ⭐ the flagged rows are one Curate job for a person's look, Sam's, rechecked on the first Monday after the data day, on the Courses card",
    L && L.pillar === "Curate" && L.n === FOLDS.flagged_for_review.length && L.owner === "CPL curator" && L.recheck === RECHECK && F.JOB_CARD.foldlook === "courses", L);
  const e0 = EX[0];
  check("(2) the flagged job's first line names the first example, its C-ID and its flag",
    L && L.first.indexOf([e0.college, e0.course, e0.title, "to", e0.target].join(" ") + " (" + String(e0.person_flags).slice(0, 20)) === 0, L && L.first);
  check("(2) the emptied job's first line names a real M-ID", R && R.first.indexOf(FOLDS.emptied_mids[0].mid) === 0, R && R.first);

  // (5) a fold not applied is said on the Priority List (COBIx's review of #4101), never skipped in silence
  const NA = { n: 2, examples: [{ college: "A College", course: "MATH 1", from_mid: "MATH M1", target: "MATH 150", why: "the course is no longer under MATH M1" }] };
  const S = Object.fromEntries(F.jobItems({ colleges: {}, programs: {}, folds: FO, foldsNotApplied: NA, lastN: DAY }, { outline: null, term: { wanted: [] } }, {}).map((it) => [it.key, it])).foldstale;
  check("(5) ⭐ folds not applied are one Curate job, COBI's, rechecked on the first Monday after the data day, on the Courses card, naming an example",
    S && S.n === 2 && S.owner === "COBI" && S.recheck === RECHECK && F.JOB_CARD.foldstale === "courses"
      && /^A College MATH 1 \(MATH M1 to MATH 150\): the course is no longer under MATH M1\.$/.test(S.first), S);
  check("(5) no job when every fold applied", !F.jobItems({ colleges: {}, programs: {}, folds: FO, foldsNotApplied: { n: 0, examples: [] } },
    { outline: null, term: { wanted: [] } }, {}).some((it) => it.key === "foldstale"));

  // (4)
  check("(4) no fold job calls a folded course C-ID approved", [R, L].every((it) => it && !/(?<!not )C-ID approved/i.test(it.name + it.metric + it.rule + it.holds + it.first)));

  // (3)
  const built = await require("../scripts/build_priority_items.js").build({}), li = (k) => built.items.find((x) => x.id === k), says = (k) => li(k) && li(k).owner + " · " + li(k).recheck;
  /* The page's data day is the newer of the program headline's last day and the Commons build (commons_front.js model:
     lastN and commonsAt); its recheck is the first Monday after it. */
  const PRH = JSON.parse(fs.readFileSync("kb/status/program-requirements.json", "utf8")).headline.filter((r) => r && r.day && typeof r.complete === "number");
  const BUILT = JSON.parse(fs.readFileSync("kb/status/commons.json", "utf8")).written_at;
  const PAGE_RECHECK = mondayAfter(Math.max(dnum(PRH[PRH.length - 1].day), BUILT ? dnum(BUILT) : 0));
  check("(3) ⭐ the Priority List holds both jobs from the committed files with owner and recheck (" + PAGE_RECHECK + ")",
    ["foldretire", "foldlook"].every((k) => says(k) === "CPL curator · " + PAGE_RECHECK), ["foldretire", "foldlook"].map(says));

  const READY = JSON.parse(fs.readFileSync("kb/status/mid_readiness.json", "utf8")).folds_not_applied;
  check("(5) the Priority List holds the not-applied job exactly when the readiness file counts one",
    READY && (READY.n > 0) === !!li("foldstale") && (!li("foldstale") || says("foldstale") === "COBI · " + PAGE_RECHECK), [READY && READY.n, says("foldstale")]);

  let pass = 0;
  results.forEach(([n, ok, got]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "  got: " + JSON.stringify(got))); if (ok) pass++; });
  console.log("\n" + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
