// Job 1 of the CPL Commons Priority List, Course outlines (COR): no source found yet, after Sam rules (COBIx's
// seven-PR note, item 4, and the Courses spec of 2026-12-06: "Metric: 22 colleges" never showed that he had ruled).
// Sam's hunt-or-ask rulings live in kb/reference/cor_source_rulings.json, with kb_curation rows (field
// cor_source_ruling, course_id COR:<slug>) read live on top. A ruling annotates the metric; it never lowers n.
//   (R1) ⭐ on the Dec 6 group (pinned) the job reads "22 colleges: 0 await your ruling, 22 you ruled COBI keeps hunting,
//        0 you'll ask; a hand-over clears a row", with n equal to the none_found group's count;
//   (R2) ⭐ its prompt opens with "Sam acted on this", and Start with says there is no new card;
//   (R3) ⭐ the job needs Sam's ruling (needs_sam.ruling true, no sweep prompt) and names its live overlay;
//   (R4) ⭐ a college with no ruling counts in "await your ruling", is named first, and is never dropped from n;
//   (R5) a sam_asks ruling counts in "you'll ask", and a later row for a college wins over an earlier one;
//   (R6) ⭐ Butte's ruling (Butte left none_found for source_found in #4141) shows in Sam's acts and counts nowhere;
//   (R7) ⭐ a live kb_curation row moves a college between the buckets and still leaves n alone; a failed live read
//        keeps the file's rulings;
//   (R8) the rulings file names every college of the Dec 6 none_found group, and Pages serves it.
// No network read. Run from repo root: `npm test` (or `node tests/commons_cor_source_rulings.test.js`).
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const RFILE = "kb/reference/cor_source_rulings.json";
const RULINGS = J(RFILE);
const DATA = J("kb/status/commons_data.json");
const group = (d, id) => (d.cor_needed.groups || []).filter((g) => g.id === id)[0];

/* A fixture of the Commons data whose none_found group holds the given colleges (each { college, slug }). */
function withGroup(colleges) {
  const d = JSON.parse(JSON.stringify(DATA));
  const g = group(d, "none_found");
  g.colleges = colleges.map((c) => Object.assign({ courses: 100, slo: 0, obj: 0, link: false, system: null, gap: 100 }, c));
  g.count = colleges.length;
  return d;
}
const FIX = [{ college: "Alpha College", slug: "alpha" }, { college: "Beta College", slug: "beta" }, { college: "Gamma College", slug: "gamma" }];
const row = (slug, college, ruling, at) => ({ college, slug, id: null, ruling, date: at.slice(0, 10), at, who: "Sam", words: "", source: "test" });
const corOf = (doc) => doc.items.find((x) => x.id === "cor");
/* The none_found group of kb/status/commons_data.json on 2026-12-06 (written 18:13 UTC; kb/_cor_still_needed.py rebuilt
   it the same), largest first. Butte left it for source_found in #4141. */
const PIN22 = [["Santa Rosa Junior College", "santa_rosa_junior"], ["Santa Barbara City College", "santa_barbara_city"], ["Santa Monica College", "santa_monica"],
  ["College of the Canyons", "college_of_the_canyons"], ["Southwestern College", "southwestern"], ["Grossmont College", "grossmont"],
  ["San Joaquin Delta College", "san_joaquin_delta"], ["San Bernardino Valley College", "san_bernardino_valley"], ["Monterey Peninsula College", "monterey_peninsula"],
  ["El Camino College", "el_camino"], ["Ventura College", "ventura"], ["Moorpark College", "moorpark"], ["Cuyamaca College", "cuyamaca"],
  ["College of the Sequoias", "college_of_the_sequoias"], ["College of San Mateo", "college_of_san_mateo"], ["Sierra College", "sierra"],
  ["MiraCosta College", "miracosta"], ["Oxnard College", "oxnard"], ["Clovis Community College", "clovis_community"], ["Cañada College", "ca_ada"],
  ["Taft College", "taft"], ["Skyline College", "skyline"]].map((x) => ({ college: x[0], slug: x[1] }));

(async function () {
  /* ── (R1)-(R3) the none_found group as it stood on Dec 6 (PIN22, pinned: main rebuilds the group nightly, and a
     college that joins it with no ruling is a true "await your ruling", never a red test), with the committed rulings ── */
  const doc = await B.build({ files: { "kb/status/commons_data.json": withGroup(PIN22) }, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) });
  const it = corOf(doc), none = { count: PIN22.length, colleges: PIN22 };
  check("(R1) the job is on the list", !!it, doc.items.map((x) => x.id));
  check("(R1) ⭐ n equals the none_found group's count", it && it.n === 22, it && it.n);
  const want = "22 colleges: 0 await your ruling, 22 you ruled COBI keeps hunting, 0 you'll ask; a hand-over clears a row";
  check("(R1) ⭐ the annotated metric, every college ruled keep hunting", it && it.metric === want, it && it.metric);
  const live = corOf(await B.build({ now: "2026-12-06T00:00:00Z", head: "0".repeat(40) })), LG = group(DATA, "none_found");
  const parts = live && /^([\d,]+) colleges?: ([\d,]+) await your ruling, ([\d,]+) you ruled COBI keeps hunting, ([\d,]+) you'll ask; a hand-over clears a row$/.exec(live.metric);
  check("(R1) ⭐ on the committed files n is the none_found count, and the buckets sum to it", !LG.count || (live && live.n === LG.count && parts
    && +parts[2] + +parts[3] + +parts[4] === LG.count), live && [live.n, LG.count, live.metric]);
  const lines = it ? it.prompt.split("\n") : [];
  check("(R2) ⭐ the prompt opens with Sam acted on this", /^Sam acted on this \d+-\d+-\d+: /.test(lines[1] || ""), lines[1]);
  check("(R2) the prompt carries the metric", lines.indexOf("Metric: " + want + ".") >= 0, lines);
  check("(R2) ⭐ Start with says there is no new card", lines.some((l) => /^Start with: No new card: every college here has your ruling/.test(l)), lines);
  check("(R3) ⭐ the job needs Sam's ruling, and so carries no sweep prompt", it && it.needs_sam.ruling === true && it.needs_sam.why && it.sweep_prompt === null, it && it.needs_sam);
  check("(R3) needsSam flags cor and not another Collect job", B.needsSam({ key: "cor", pillar: "Collect", owner: "COBI", rule: "r" }).ruling === true
    && B.needsSam({ key: "stuck", pillar: "Collect", owner: "COBI", rule: "r" }).ruling === false);
  check("(R3) ⭐ the item names its live overlay", it && /cor_source_ruling/.test(it.live_overlay) && B.LIVE_OVERLAY.cor === it.live_overlay);

  /* ── (R4) a college with no ruling ── */
  const files1 = { "kb/status/commons_data.json": withGroup(FIX), [RFILE]: { rulings: [row("alpha", "Alpha College", "keep_hunting", "2026-11-30T14:04:00-08:00")] } };
  const d1 = await B.build({ files: files1, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) });
  const c1 = corOf(d1);
  check("(R4) ⭐ two unruled colleges await a ruling and stay in n", c1 && c1.n === 3 && c1.metric === "3 colleges: 2 await your ruling, 1 you ruled COBI keeps hunting, 0 you'll ask; a hand-over clears a row", c1 && [c1.n, c1.metric]);
  check("(R4) ⭐ Start with names the first college with no ruling", c1 && /Start with: Beta College, then 1 more college with no ruling yet\./.test(c1.prompt), c1 && c1.prompt);
  const files0 = { "kb/status/commons_data.json": withGroup(FIX), [RFILE]: { rulings: [] } };
  const c0 = corOf(await B.build({ files: files0, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) }));
  check("(R4) with no rulings every college awaits one, and the plain prompt names the rulings file", c0 && c0.metric === "3 colleges: 3 await your ruling, 0 you ruled COBI keeps hunting, 0 you'll ask; a hand-over clears a row"
    && /How it was counted: .*kb\/reference\/cor_source_rulings\.json/.test(c0.prompt) && /Start with: Alpha College, then 2 more colleges/.test(c0.prompt), c0 && c0.prompt);
  const cx = corOf(await B.build({ files: { "kb/status/commons_data.json": withGroup(FIX), [RFILE]: null }, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) }));
  check("(R4) a missing rulings file reads every college as awaiting, never a broken job", cx && cx.n === 3 && /^3 colleges: 3 await your ruling/.test(cx.metric), cx && cx.metric);

  /* ── (R5) sam_asks, and a later row wins ── */
  const files2 = { "kb/status/commons_data.json": withGroup(FIX), [RFILE]: { rulings: [
    row("alpha", "Alpha College", "keep_hunting", "2026-11-30T14:04:00-08:00"),
    row("beta", "Beta College", "keep_hunting", "2026-11-30T14:04:00-08:00"),
    row("beta", "Beta College", "sam_asks", "2026-12-04T09:00:00-08:00"),
    row("gamma", "Gamma College", "keep_hunting", "2026-11-30T14:04:00-08:00")] } };
  const c2 = corOf(await B.build({ files: files2, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) }));
  check("(R5) a later sam_asks row wins for its college and counts in you'll ask", c2 && c2.n === 3 && c2.metric === "3 colleges: 0 await your ruling, 2 you ruled COBI keeps hunting, 1 you'll ask; a hand-over clears a row", c2 && c2.metric);
  check("(R5) the acts name what he said", c2 && c2.sam_acted.some((a) => a.date === "2026-12-04" && /said he will ask Beta College/.test(a.what)), c2 && c2.sam_acted);

  /* ── (R6) Butte ── */
  const butte = RULINGS.rulings.filter((r) => r.slug === "butte");
  check("(R6) the file holds Butte's Dec 3 keep-hunting row", butte.length === 1 && butte[0].ruling === "keep_hunting" && butte[0].date === "2026-12-03");
  check("(R6) ⭐ Butte is not in the none_found group, and its row is not counted (Y equals n, not n + 1)",
    !none.colleges.some((c) => c.slug === "butte") && it && it.metric.indexOf(none.count + " you ruled COBI keeps hunting") > 0, none.colleges.map((c) => c.slug));
  check("(R6) ⭐ Butte's ruling shows in Sam's acts", it && it.sam_acted.some((a) => a.date === "2026-12-03" && /Butte College/.test(a.what)), it && it.sam_acted);
  check("(R6) the Dec 2 act names the currIQunet reader at Santa Barbara City College", it && it.sam_acted.some((a) => a.date === "2026-12-02" && /Santa Barbara City College/.test(a.what) && /currIQunet reader/.test(a.what)));
  check("(R6) the Nov 30 ruling reads as one act for the 21 colleges", it && it.sam_acted.some((a) => a.date === "2026-11-30" && /keeps hunting at 21 colleges/.test(a.what)), it && it.sam_acted);

  /* ── (R7) the live overlay ── */
  const page = await B.loadPage({ files: files1 });
  const w = page.w, F = page.F, base = w.fetch, REST = "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/kb_curation";
  let asked = [], fail = false;
  const LIVE_ROWS = [
    { course_id: "COR:beta", field: "cor_source_ruling", value: JSON.stringify({ ruling: "sam_asks", words: "Said he will ask Beta College himself." }), reviewed_at: "2026-12-06T17:00:00Z" },
    { course_id: "COR:alpha", field: "cor_source_ruling", value: "sam_asks", reviewed_at: "2026-11-01T00:00:00Z" },   /* older than the file: the file wins */
    { course_id: "COR:gamma", field: "cor_source_ruling", value: "not_a_ruling", reviewed_at: "2026-12-06T17:00:00Z" }
  ];
  w.fetch = function (url, init) {
    url = String(url);
    if (url.indexOf(REST) === 0 && /field=eq\.cor_source_ruling/.test(url)) {
      asked.push({ url: decodeURIComponent(url), h: (init && init.headers) || {} });
      if (fail) return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve([]) });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(LIVE_ROWS))) });
    }
    return base(url, init);
  };
  async function reboot() {
    let booted = null;
    const boot = F.boot;
    F.boot = function () { booted = boot.apply(this, arguments); return booted; };
    await w.CPL_COMMONS.boot();
    for (let i = 0; i < 40 && !booted; i++) await new Promise((r) => setTimeout(r, 0));
    const M = await booted;
    for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 0));
    F.boot = boot;
    return M;
  }
  const M7 = await reboot();
  const c7 = F.jobItems(M7, F.needsModel(M7), M7._opts || {}).find((x) => x.key === "cor");
  check("(R7) the live read asks kb_curation for field cor_source_ruling and COR: keys, Range-paged", asked.length > 0
    && /course_id=like\.COR:%/.test(asked[0].url) && asked[0].h.Range === "0-999" && asked[0].h.apikey, asked.map((a) => a.url));
  check("(R7) ⭐ a live sam_asks row moves Beta to you'll ask, and n stays 3", c7 && c7.n === 3
    && c7.metric === "3 colleges: 1 await your ruling, 1 you ruled COBI keeps hunting, 1 you'll ask; a hand-over clears a row", c7 && c7.metric);
  check("(R7) the live act reads in Sam's acts on its Pacific day", F.jobActs(c7).some((a) => a.date === "2026-12-06" && /said he will ask Beta College himself/.test(a.what)), F.jobActs(c7));
  fail = true; asked = [];
  const M8 = await reboot();
  const c8 = F.jobItems(M8, F.needsModel(M8), M8._opts || {}).find((x) => x.key === "cor");
  check("(R7) ⭐ a failed live read keeps the file's rulings", asked.length > 0 && c8 && c8.metric === "3 colleges: 2 await your ruling, 1 you ruled COBI keeps hunting, 0 you'll ask; a hand-over clears a row", c8 && c8.metric);
  w.close();

  /* ── (R8) the file and Pages ── */
  const slugs = new Set(RULINGS.rulings.map((r) => r.slug));
  check("(R8) ⭐ every college of the Dec 6 none_found group has a row in the rulings file", none.colleges.every((c) => slugs.has(c.slug)), none.colleges.filter((c) => !slugs.has(c.slug)).map((c) => c.college));
  check("(R8) every row carries the fields the spec names, with a known ruling", RULINGS.rulings.every((r) => r.college && r.slug && r.id != null && /^(keep_hunting|sam_asks)$/.test(r.ruling)
    && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && /T\d{2}:\d{2}:\d{2}[-+]\d{2}:\d{2}$/.test(r.at) && r.who === "Sam" && r.words && r.source));
  check("(R8) the file says a ruling never clears a college", /never clears a college/.test(RULINGS._what));
  check("(R8) Pages serves the file", /^publish kb\/reference\/cor_source_rulings\.json$/m.test(fs.readFileSync(".github/pages_allowlist.txt", "utf8")));
  check("(R8) no rendered act or metric uses an internal name", !/\bSky\b/.test(JSON.stringify(it)));

  let bad = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) bad++; });
  console.log(results.length - bad + "/" + results.length + " passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
