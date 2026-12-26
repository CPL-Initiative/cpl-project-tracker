// The catalog data headline over College Collections (Sam, 2026-12-06, 9:13 AM PT, relayed by COBIx: "pool every item
// statewide"), and the Programs headline read from the same live census. The Colleges and catalogs card and the Programs
// card drew them until the old front page retired (College Collections, step 8); the Collect bar's Catalogs and Programs
// tabs draw them now, and the Priority List's jobs carry what is left.
//
// WHAT THIS GUARDS:
//   (C1) ⭐ the headline is split (Sam, 2026-12-09, r-split-catalog-headline-sam-2026-12-09): the Catalogs tab reads
//        "32,809 of 40,550 catalog items collected (81%): programs and program outcomes" (38,257 and 86% while the Dec 13
//        ruling set the tail of 2,293 aside from the programs target; the owner's Dec 15 ruling counts progress against
//        offered programs, so the tail is back in the count), and the course outline items are counted apart, from
//        kb/status/commons_data.json's catalog_coverage (built here by kb/_catalog_coverage.py over the frozen December
//        6 rows, tests/fixtures/catalog_coverage_2026-12-06.json, with 7 of Allan Hancock's gap set aside, college to
//        confirm, as a census with the set_aside block files them), never a typed-in figure;
//   (C2) the four fields stay in sight on the table's Statewide row, and the colleges with a saved catalog read are
//        counted from the file;
//   (C3) ⭐ the drill-down opens in the bottom bar's Catalogs tab on the page: one row per college, weakest first (El
//        Camino College first), and a Statewide row; the rows sum back to the headline with no statewide-only line
//        (the typed COCI_ONLY = 713 is gone, #4478);
//   (C4) ⭐ the Programs tab reads 17,982 (the live census) when the program-requirements headline's last day lags
//        at 17,906 (its December 3 day), and the headline's figure when the census is older; its target is the
//        headline's (the last day's active less its set_aside, none on December 3), so the date and what is left agree;
//   (C5) without a live catalog_coverage the figure reads TBA, never the older colleges-connected headline;
//   (C6) ⭐ the Offered denominator (the owner, 2026-12-15): a headline day carrying the census's gap as `tail` reads a
//        target of Active in COCI less the not-in-catalog set-aside, the tail left to collect and a computed share;
//        with the Dec 13 switch put back on the tail leaves the target; no share is typed into either file.
// Mutations that turn this red: typing a figure into the headline (C1); restoring a statewide-only line (C3); reading the
// Programs tab from the headline alone (C4).
// Run from repo root: `node tests/commons_catalog_coverage.test.js`.
const fs = require("fs");
const { execFileSync } = require("child_process");
const { JSDOM } = require("jsdom");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));
const num = (s) => Number(String(s).replace(/,/g, ""));

const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"]
  .map((f) => fs.readFileSync(f, "utf8"));
const DATA_PATH = "kb/status/commons_data.json", PR_PATH = "kb/status/program-requirements.json";
const DATA = J(DATA_PATH), PR = J(PR_PATH);

/* The block the builder files, over the frozen rows: the same function, no network. */
const COV = JSON.parse(execFileSync("python3", ["-I", "-c", [
  "import json, sys", "sys.path.insert(0, 'kb')", "import _catalog_coverage as CC",
  "F = json.load(open('tests/fixtures/catalog_coverage_2026-12-06.json'))",
  "rows = [dict(zip(F['fields'], r)) for r in F['rows']]",
  "rows[0].update(gap=rows[0]['gap'] - 7, set_aside=7)",
  "print(json.dumps(CC.block(rows, F['connected'], F['colleges'], '2026-12-06T13:08:20Z', '2026-12-06 13:13Z')))"].join("\n")],
  { encoding: "utf8" }));

/* The Commons data with the block, and the college rows the frozen day names (so each row's slug resolves). */
function dataWith(cov) {
  const d = clone(DATA);
  if (cov) d.catalog_coverage = cov; else delete d.catalog_coverage;
  return d;
}
/* The program headline lagging at its December 3 day (15,758 complete + 2,148 gaps noted = 17,906). */
function lagging() {
  const p = clone(PR);
  p.headline = p.headline.filter((r) => r.day <= "2026-12-03");
  return p;
}

/* The Collect bar at its Catalogs tab, with these files in place of the committed ones. */
async function bar(files) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html#commons/bar/catalogs", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window;
  w.Element.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { get: () => null, isFresh: () => true, ensureFresh: () => Promise.resolve(null), authHeaders: (x) => Object.assign({}, x || {}) };
  w.fetch = function (url) {
    url = String(url).split("?")[0];
    const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(clone(body)) });
    if (/rest\/v1|rpc\//.test(url)) return ok([]);
    if (url in files) return ok(files[url]);
    if (fs.existsSync(url) && fs.statSync(url).isFile()) return ok(J(url));
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  await w.CPL_COMMONS.boot(); await settle();
  return { w, d: w.document, head: (tab) => txt(w.document.querySelector("#cmf-cview-" + tab + " .cmf-headline")) };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
/* The model and the Priority List's jobs over the same files, as scripts/build_priority_items.js reads them. */
async function model(files) {
  const p = await B.loadPage({ files }), jobs = clone(p.F.jobItems(p.M, p.F.needsModel(p.M), p.M._opts || {}));
  const out = { split: clone(p.M.coverage.split), collected: clone(p.F.GOAL_METRICS.catalogs_collected(p.M)), job: (k) => jobs.find((it) => it.key === k) || {} };
  p.w.close();
  return out;
}

(async function () {
  /* (C1) and (C2) */
  const DEC6 = { [DATA_PATH]: dataWith(COV), [PR_PATH]: lagging() };
  DEC6[DATA_PATH].statewide.harvested = DEC6[DATA_PATH].statewide.colleges - 3;
  const x = await bar(DEC6), m = await model(DEC6);
  check("(C1) ⭐ the headline reads the catalog items: 32,809 of 40,550 (81%)", x.head("catalogs") === "32,809 of 40,550 catalog items collected (81%): programs and program outcomes", x.head("catalogs"));
  /* 40,550 less 32,809 is 7,741; 177,472 less 77,412 is 100,060. */
  check("(C1) ⭐ the course outline items are counted apart: 77,412 of 177,472, and the job says what is left of each",
    m.split.outlines.collected === 77412 && m.split.outlines.needed === 177472 && m.job("catalogdata").metric.indexOf("107,801 items: 7,741 from catalogs, 100,060 from course outlines; ") === 0, JSON.stringify(m.split) + " | " + m.job("catalogdata").metric);
  check("(C2) the colleges with a saved catalog read are the file's own count", m.collected.n === 115 && m.collected.of === 118 && m.collected.words === "colleges", JSON.stringify(m.collected));

  /* (C4) the Programs tab: the census leads when the headline lags */
  const pg = x.head("programs");
  check("(C4) ⭐ the Programs tab reads 17,982 while the headline lags at 17,906 (its target the headline's)", /^17,982 of 20,282 offered programs collected \(89%\)/.test(pg) && pg.indexOf("17,906") < 0, pg);

  /* (C3) the drill-down, in the bottom bar on the page */
  const tbl = x.d.querySelector("#cmf-cview-catalogs .cmf-coverage");
  check("(C3) ⭐ the drill-down opens in the bar on the same page", !!tbl && !x.d.getElementById("cmf-cview-catalogs").hidden && x.w.location.pathname === "/index.html" && x.w.location.hash === "#commons/bar/catalogs", x.w.location.href);
  const cells = (sel) => (tbl ? Array.from(tbl.querySelectorAll(sel)) : []), rows = cells("tbody tr");
  const colleges = rows.filter((r) => !/^(coci-only|statewide)$/.test(r.getAttribute("data-coverage")));
  check("(C3) one row per college", colleges.length === COV.colleges.length && colleges.length === 118, colleges.length);
  const names = colleges.slice(0, 5).map((r) => txt(r.querySelector("th")));
  check("(C3) ⭐ weakest first: the five weakest colleges", names.join("|") === "El Camino College|Hartnell College|College of San Mateo|Victor Valley College|Taft College", names.join("|"));
  const all = (r) => txt(r.querySelector('td[data-field="all"]')).match(/^([\d,]+) of ([\d,]+)/);
  let got = 0, need = 0;
  colleges.forEach((r) => { const k = all(r); if (k) { got += num(k[1]); need += num(k[2]); } });
  const coci = rows.filter((r) => r.getAttribute("data-coverage") === "coci-only")[0], total = rows.filter((r) => r.getAttribute("data-coverage") === "statewide")[0];
  // The typed COCI_ONLY = 713 was a line of its own: no row is marked coci-only, no cell reads that figure alone, and
  // the words never return. (A bare /713/ over the table matched a college's own count once the tail moved the sums.)
  const lone713 = cells("td, th").filter((c) => /^[-−]?713$/.test(txt(c)));
  check("(C3) ⭐ no statewide-only line: each college carries its own set-aside", rows.length === 119 && !coci && !lone713.length && !/COCI[- ]only/i.test(txt(tbl)), txt(coci));
  check("(C3) ⭐ the rows sum back to the headline", got === 110221 && need === 218022, got + " of " + need);
  const at = (f) => txt(total && total.querySelector('td[data-field="' + f + '"]'));
  check("(C3) the Statewide row reads the headline", at("all") === "110,221 of 218,022 (51%)", txt(total));
  check("(C2) the Statewide row holds the four fields, each less its set-aside, the programs field of offered programs (the owner, 2026-12-15)",
    ["programs", "plos", "slos", "objectives"].map(at).join(" | ") === "17,982 of 20,275 | 14,827 of 20,275 | 41,868 of 88,736 | 35,544 of 88,736", txt(total));
  check("(C3) every header cell has a scope", cells("th").length > 119 && cells("th").every((t) => t.hasAttribute("scope")));
  check("(C3) the table scrolls in its own labeled region", cells('.cmf-cview-scroll[role="region"][aria-label]').length === 1);

  /* (C4) the other way: a census older than the headline's last day leaves the headline's figure */
  const old = clone(COV); old.census_at = "2026-12-02 06:00Z";
  const pg2 = (await bar({ [DATA_PATH]: dataWith(old), [PR_PATH]: lagging() })).head("programs");
  check("(C4) an older census leaves the headline's figure", /^17,906 of 20,282 /.test(pg2), pg2);

  /* (C5) no block: TBA, never the older colleges-connected headline (COBIx on #4267) */
  const z = await bar({ [DATA_PATH]: dataWith(null) });
  check("(C5) without the block the figure reads TBA, never the colleges connected",
    z.head("catalogs") === "TBA catalog items collected (the census is not live)" && !z.d.querySelector("#cmf-cview-catalogs .cmf-coverage"), z.head("catalogs"));

  /* (C6) the tail set aside (Sam, 2026-12-13, r-collect-tail-set-aside-sam-2026-12-13): a headline day that carries
     the census's gap as its tail puts the programs at their target, with the share computed and the tail named. */
  /* The rule is tested with its switch on, whatever the committed position: the switch went off on 2026-12-13 (S803n,
     a fixes-main change) because six page checks assume programs are left once the census wrote the tail; it goes
     back on with those checks reading a met target. */
  const PRG_SRC = fs.readFileSync("commons_program_records.js", "utf8"), SWITCH = /^  var TAIL_SET_ASIDE = (true|false);$/m;
  check("(C6) the committed switch is a plain true or false on one line", SWITCH.test(PRG_SRC));
  const records = (src) => { const w = new JSDOM("", { runScripts: "outside-only" }).window; w.eval(src); return w.CPL_PROGRAM_RECORDS; };
  const PRt = clone(PR), lastT = PRt.headline[PRt.headline.length - 1];
  /* The Dec 14 day as it stood: the census counted no duplicate in COCI until Dec 16, so the fixture carries none. */
  Object.assign(lastT, { active: 20282, complete: 15795, gaps_noted: 2234, set_aside: 163, duplicate_in_coci: 0, tail: 2090 });
  const Rt = records(PRG_SRC.replace(SWITCH, "  var TAIL_SET_ASIDE = true;")).compute(PRt);
  check("(C6) with the Dec 13 switch put back on, the tail leaves the target: 18,029, nothing left",
    Rt.target === 18029 && Rt.left === 0 && Rt.tail === 2090, JSON.stringify([Rt.target, Rt.left, Rt.tail]));
  const Rs = records(PRG_SRC).compute(PRt);
  check("(C6) ⭐ as shipped the target is the offered programs: Active in COCI less the 163 not in catalog, 20,119, with 2,090 left, 89.6% collected",
    Rs.target === 20119 && Rs.left === 2090 && Rs.tail === 0 && Rs.notInCatalog === 163 && Rs.target + Rs.flagged.not_in_catalog === Rs.active
    && (Math.round(Rs.share * 1000) / 10).toFixed(1) === "89.6", JSON.stringify([Rs.target, Rs.left, Rs.tail, Rs.share]));
  const src = PRG_SRC + fs.readFileSync("commons_front.js", "utf8");
  check("(C6) ⭐ no share is typed in: neither file holds 88.9 or 89.6", !/88\.9|89\.6/.test(src));
  const DEC14 = { [DATA_PATH]: dataWith(COV), [PR_PATH]: PRt }, job = (await model(DEC14)).job("programs"), pg3 = (await bar(DEC14)).head("programs");
  check("(C6) ⭐ the page names each bucket: offered programs collected, what is left, and not in catalog flagged beside them",
    pg3 === "18,029 of 20,119 offered programs collected (90%): complete, or with a gap noted; 15,795 of 20,119 complete"
    && job.metric === "2,090 of 20,119 offered programs; Not in catalog: 163 flagged" && job.counted.indexOf("the 163 flagged not in catalog (set aside, college to confirm) are left out") > 0, pg3 + " | " + job.metric + " | " + job.counted);

  finish();
})().catch((e) => { console.error(e); process.exit(1); });
function finish() {
  let bad = 0;
  results.forEach(([name, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why == null ? "" : "  -- " + String(why).slice(0, 300))); });
  console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
}
