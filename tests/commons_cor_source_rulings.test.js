// Job 1 of the CPL Commons Priority List, Course outlines (COR): no source found yet, after Sam rules (COBIx's
// seven-PR note, item 4, and the Courses spec of 2026-12-06: "Metric: 22 colleges" never showed that he had ruled).
// Sam's hunt-or-ask rulings live in kb/reference/cor_source_rulings.json, with kb_curation rows (field
// cor_source_ruling, course_id COR:<slug>) read live on top. A ruling annotates the metric; it never lowers n.
//   (R1) ⭐ on the Dec 6 group (pinned) the job reads "22 colleges: 0 await your ruling, 22 you ruled COBI keeps hunting,
//        0 you'll ask; a hand-over clears a row", with n equal to the none_found group's count;
//   (R2) ⭐ with every college ruled, its Prompt Bot is a sweep note for the Courses bot (never a lightning round),
//        naming Sam's latest act, the owner and the recheck date;
//   (R3) ⭐ the job is a ruling job with nothing awaiting Sam (needs_sam.ruling true, awaiting false), so its owner bot
//        gets a sweep prompt; it names its live overlay;
//   (R4) ⭐ a college with no ruling counts in "await your ruling", is named first, and is never dropped from n;
//   (R5) a sam_asks ruling counts in "you'll ask", and a later row for a college wins over an earlier one;
//   (R6) ⭐ Butte's ruling (Butte left none_found for source_found in #4141) shows in Sam's acts and counts nowhere;
//   (R7) ⭐ a live kb_curation row moves a college between the buckets and still leaves n alone; a failed live read
//        keeps the file's rulings;
//   (R8) the rulings file names every college of the Dec 6 none_found group, and Pages serves it.
// The drop-when-ruled change (Sam, 2026-12-06, 3:52 PM PT; the spec, with Clarity's review relayed by COBIx, 2026-12-07):
//   (D1) ⭐ on the 22-college group cor leaves Sam's numbered list for "COBI is working on"; "job N of M" counts Sam's
//        list only (13 on the Dec 6 files, the first job the highest ranked since S812);
//   (D2) ⭐ one unruled college (X > 0) keeps cor on Sam's list in rank order, counted in "of";
//   (D3) ⭐ X = 0 with a "you'll ask" (Z > 0) keeps cor on Sam's list;
//   (D4) nosubj with X = 0 and n > 0 moves; with X > 0 it stays; (D5) doubt at 0 cards with a ruled file moves;
//   (D6) ⭐ the card marks still see cor: its pillar reads "Collect: COBI is working on it", never needs action or done,
//        and "Collect: needs action" once X > 0;
//   (D7) ⭐ the section: a real button with aria-expanded and aria-controls, collapsed by default, its state kept under
//        cplCommons.cardFold.v2.priority.cobiWorking across a reload; expanded, the lead line and one unnumbered row in
//        Clarity's words, the job name the one link (its card opens expanded and marked, the address unmoved), and a
//        Prompt Bot that pastes the sweep note;
//   (D8) the empty state with a non-empty COBI section; (D9) ⭐ #commons/jobs/cor resolves after cor moves, and an older
//        #commons/jobs/1 reads against Sam's list.
// No network read. Run from repo root: `npm test` (or `node tests/commons_cor_source_rulings.test.js`).
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");
/* S778 (#4309): the committed job rulings take topfix, nosubj and signin off Sam's list as well; this test measures cor
   alone, so every build here reads kb/reference/rulings_waiting.json with its job rulings taken out (a test's own
   files win). tests/priority_job_rulings.test.js guards the job rulings. */
const NOJOB = (() => { const r = JSON.parse(fs.readFileSync("kb/reference/rulings_waiting.json", "utf8")); r.rulings = r.rulings.filter((e) => e.field !== "job_ruling"); return r; })();
const withNoJob = (o) => Object.assign({}, o || {}, { files: Object.assign({ "kb/reference/rulings_waiting.json": NOJOB }, (o && o.files) || {}) });
const build0 = B.build, load0 = B.loadPage;
B.build = (o) => build0(withNoJob(o));
B.loadPage = (o) => load0(withNoJob(o));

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
  /* Changed with the drop-when-ruled PR: the 22 ruled colleges leave Sam's list, so the prompt is the sweep note (it
     opened "COBI, lightning round" with "Acted on this" and "Start with: No new card" before). */
  check("(R2) ⭐ the prompt is a sweep note for the Courses bot, never a lightning round", /^COBI Courses bot, sweep: Course outlines \(COR\)/.test(lines[0] || "")
    && !/lightning round/i.test(it.prompt) && !/job \d+ of \d+/.test(it.prompt), lines[0]);
  check("(R2) the prompt carries the metric", lines.indexOf("Metric: " + want + ".") >= 0, lines);
  check("(R2) ⭐ the prompt names Sam's latest act, the owner and the recheck date", lines.some((l) => /^Acted on this [A-Z][a-z]{2} \d{1,2}, \d{4}: /.test(l))
    && lines.some((l) => /^Owner: COBI\. Recheck [A-Z][a-z]{2} \d{1,2}, \d{4}\.$/.test(l)), lines);   /* the computed Monday (S812) */
  check("(R3) ⭐ a ruling job with nothing awaiting Sam carries a sweep prompt, unnumbered", it && it.needs_sam.ruling === true && it.needs_sam.awaiting === false && it.needs_sam.why
    && /^COBI Courses bot, sweep: on CPL Commons \(Collect\), under COBI is working on: Course outlines \(COR\)/.test(it.sweep_prompt || ""), it && [it.needs_sam, it.sweep_prompt && it.sweep_prompt.split("\n")[0]]);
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

  /* ── (D1)-(D9) the drop-when-ruled change ── */
  const samOf = (d) => d.items.filter((x) => x.list === "sam");
  const S22 = samOf(doc);
  check("(D1) ⭐ cor is under COBI is working on, not on Sam's list", it && it.list === "cobi" && it.list_n === null && !S22.some((x) => x.id === "cor"), it && [it.list, it.list_n]);
  check("(D1) ⭐ Sam's list is every other job, numbered 1..M (13 on the Dec 6 files)", S22.length === doc.items.filter((x) => x.list !== "cobi").length && S22.every((x, i) => x.list_n === i + 1), S22.map((x) => x.id).join());
  check("(D1) ⭐ the first Sam job's prompt reads job 1 of M, M Sam's count", S22[0] && S22[0].prompt.indexOf("job 1 of " + S22.length + " (" + S22[0].id + ") on CPL Commons") > 0, S22[0] && S22[0].prompt.split("\n")[0]);
  /* Since S812 (COBIx's audit, Dec 15) the order is the rank, not the fixed pillar order: a pin first, then the score. */
  /* Since Dec 16 (Sam's order of operations) the rank orders each group of the order: the same tier and stage. */
  const grp = (x) => x.order.tier + ":" + x.order.stage;
  const inRank = (L) => L.every((x, i) => i === 0 || grp(L[i - 1]) !== grp(x) || L[i - 1].rank.pin || L[i - 1].rank.score >= x.rank.score);
  check("(D1) Sam's list runs in rank order inside each group of the order", inRank(S22), S22.map((x) => x.id + " " + grp(x) + " " + x.rank.score).join());
  const d2 = await B.build({ files: files1, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) }), S2 = samOf(d2), c2s = corOf(d2);
  check("(D2) ⭐ one unruled college keeps cor on Sam's list, in rank order", c2s && c2s.list === "sam"
    && inRank(S2), S2.map((x) => x.id + " " + x.rank.score).join());
  check("(D2) ⭐ its prompt counts it in of", c2s && c2s.prompt.indexOf("job " + c2s.list_n + " of " + S2.length + " (cor) on CPL Commons") > 0 && S2.length === d2.items.filter((x) => x.list !== "cobi").length, c2s && c2s.prompt.split("\n")[0]);
  check("(D2) the job awaits Sam, so no sweep prompt", c2s && c2s.needs_sam.awaiting === true && c2s.sweep_prompt === null);
  const c3 = corOf(await B.build({ files: files2, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) }));
  check("(D3) ⭐ X 0 with one you'll ask keeps cor on Sam's list", c3 && c3.list === "sam" && /0 await your ruling, 2 you ruled COBI keeps hunting, 1 you'll ask/.test(c3.metric), c3 && [c3.list, c3.metric]);

  const P = await B.loadPage({ files: { "kb/status/commons_data.json": withGroup(PIN22) } }), PW = P.w, PF = P.F, PD = PW.document, DL = PF.droplist;
  const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0)); };
  const copyM = () => Object.assign({}, P.M);
  const pick = (M, key) => PF.jobItems(M, PF.needsModel(M), M._opts || {}).find((x) => x.key === key);
  /* (D4) nosubj: two credentials both assigned a subject (X 0, n 2), then the same two unruled (X 2). */
  const Mn = copyM(); Mn.exhibits = Object.assign({}, P.M.exhibits, { noSubject: 2 });
  Mn.nosubj = { titles: ["Cred A", "Cred B"], by: { "Cred A": { ruling: "assign_subject" }, "Cred B": { ruling: "assign_subject" } }, loaded: [] };
  const n0 = pick(Mn, "nosubj");
  Mn.nosubj = { titles: ["Cred A", "Cred B"], by: {}, loaded: [] };
  const n2 = pick(Mn, "nosubj");
  check("(D4) nosubj with every credential ruled (X 0, n 2) moves to COBI's section", n0 && n0.n === 2 && n0.x === 0 && n0.cobi === true && !DL.awaitingSam(n0), n0 && [n0.n, n0.x, n0.cobi]);
  check("(D4) nosubj with X 2 stays on Sam's list", n2 && n2.x === 2 && n2.cobi === false && DL.awaitingSam(n2), n2 && [n2.x, n2.cobi]);
  /* (D5) doubt at 0 cards while the file still holds ruled cards. */
  const Md = copyM(); Md.doubtN = 0; Md.doubtRuled = 3; Md.doubtFile = ["CARD-1", "CARD-2", "CARD-3"]; Md.doubtEach = [];
  const dz = pick(Md, "doubt");
  check("(D5) doubt at 0 cards with a ruled file moves to COBI's section", dz && dz.n === 0 && dz.cobi === true, dz && [dz.n, dz.cobi]);
  check("(D5) a job that reports no X stays on Sam's list", DL.awaitingSam({ key: "stuck", n: 3 }) === true && DL.awaitingSam({ key: "foldretire", n: 85 }) === true);

  /* (D6) the card marks. */
  const all = DL.JOBS.all, corIt = all.find((x) => x.key === "cor");
  check("(D6) ⭐ the card marks read the full open-job list, cor included", corIt && DL.JOBS.cobi.indexOf(corIt) >= 0 && DL.JOBS.items.indexOf(corIt) < 0
    && (PF.cardMarks(all).colleges || []).indexOf("Collect") >= 0);
  const onlyCor = (L) => L.filter((x) => PF.jobCard(x) !== "colleges" || x.key === "cor");
  check("(D6) ⭐ cor's own mark reads Collect: COBI is working on it; later pillars still wait on Collect",
    JSON.stringify(PF.jobStates(corIt)) === JSON.stringify({ Collect: "COBI is working on it", Curate: "waits on Collect", Connect: "waits on Collect" }), PF.jobStates(corIt));
  check("(D6) ⭐ the Colleges card, with cor its one open job, reads Collect: COBI is working on it (never done)",
    PF.cardStates(onlyCor(all)).colleges.Collect === "COBI is working on it", PF.cardStates(onlyCor(all)).colleges);
  const c2page = Object.assign({}, corIt, { x: 1, cobi: !DL.awaitingSam(Object.assign({}, corIt, { x: 1 })) });
  check("(D6) ⭐ with X above 0 the Colleges card reads Collect: needs action", PF.cardStates(onlyCor(all).map((x) => (x.key === "cor" ? c2page : x))).colleges.Collect === "needs action");
  const marks = Array.from(PD.querySelectorAll('.cmf-cardmarks[data-card-marks="colleges"] .cmf-mark')).map((m) => m.getAttribute("data-state"));
  check("(D6) the drawn Colleges card never reads Collect: done while cor is open", marks.length && marks[0] !== "done", marks);

  /* (D7) the section. */
  const KEY = "cplCommons.cardFold.v2.priority.cobiWorking";
  let sec = PD.getElementById("cmf-cobi"), fb = PD.getElementById("cmf-cobi-fold"), body = PD.getElementById("cmf-cobi-body");
  check("(D7) ⭐ the section sits under the numbered list, collapsed by default", sec && PD.getElementById("cmf-jobs-list").compareDocumentPosition(sec) & 4
    && fb && fb.tagName === "BUTTON" && fb.getAttribute("aria-expanded") === "false" && fb.getAttribute("aria-controls") === "cmf-cobi-body" && body && body.hasAttribute("hidden")
    && PW.localStorage.getItem(KEY) == null, sec && sec.outerHTML.slice(0, 200));
  /* cor, plus each other job the tree's data puts in the section: the catalog data still to collect, and the subject
     rulings whose statewide filing COBI owes (#4923, 2026-12-16: the first count read 1 or 2 and went red in the
     fast job, which reads the tree's data, once the three rulings of Dec 16 were on file). */
  const cobiN = doc.items.filter((x) => x.list === "cobi").length;   /* counted, never named: a job joins COBI's list when its last question is answered (misfile, 2026-12-25) */
  check("(D7) ⭐ collapsed it reads COBI is working on, with the number of jobs, plus Expand", PD.getElementById("cmf-cobi-h").textContent === "COBI is working on: " + cobiN + " job" + (cobiN === 1 ? "" : "s") && fb.textContent === "Expand");
  check("(D7) its rows are unnumbered and cor is not a numbered row", PD.querySelector("#cmf-cobi-list").tagName === "UL" && !PD.querySelector('#cmf-jobs-list > li[data-job="cor"]'));
  fb.click(); await settle();
  check("(D7) ⭐ Expand opens it and keeps the choice", fb.getAttribute("aria-expanded") === "true" && fb.textContent === "Collapse" && !body.hasAttribute("hidden") && PW.localStorage.getItem(KEY) === "expanded");
  const lead = PD.querySelector(".cmf-cobi-lead"), crow = PD.querySelector('#cmf-cobi-list > li[data-job="cor"]');
  check("(D7) ⭐ expanded, the first line says nothing here waits on Sam", lead && lead.textContent === "Nothing here waits on you. A job comes back to your list as soon as something new needs your ruling.", lead && lead.textContent);
  const rowText = crow && crow.querySelector(".cmf-cobi-row").textContent;
  check("(D7) ⭐ the row reads in Clarity's words", /^Course outlines \(COR\): no source found yet\. 22 colleges, all ruled; COBI keeps hunting\. Owner: COBI\. Recheck [A-Z][a-z]{2} \d{1,2}, \d{4}\. Acted on this [A-Z][a-z]{2} \d{1,2}, 2026\.$/.test(rowText || ""), rowText);
  check("(D7) the row names its owner and recheck date as data", crow && crow.getAttribute("data-owner") === "COBI" && crow.getAttribute("data-recheck") === PF.jobRecheck(P.M), crow && crow.getAttribute("data-recheck"));
  const links = crow ? Array.from(crow.querySelectorAll(".cmf-cobi-row a")) : [];
  check("(D7) the job name is the row's one link", links.length === 1 && links[0].textContent === "Course outlines (COR): no source found yet");
  const before = PW.location.hash, card = PD.querySelector('.cmf-card[data-key="colleges"]');
  links[0].dispatchEvent(new PW.MouseEvent("click", { bubbles: true, cancelable: true })); await settle();
  check("(D7) ⭐ the name opens the Colleges card expanded and marked, in place", card && card.classList.contains("cmf-jumped") && PW.location.hash === before
    && card.querySelector("button.cmf-fold").getAttribute("aria-expanded") === "true", [PW.location.hash, card && card.className]);
  crow.querySelector(".cmf-cobi-pick").click(); await settle();
  const note = PD.getElementById("cmf-note");
  check("(D7) ⭐ the row's Prompt Bot pastes the sweep note under its row, with no Next job", note && crow.contains(note) && /sweep: Course outlines/.test(note.textContent)
    && !/lightning round/.test(note.textContent) && !PD.getElementById("cmf-note-next") && /^Sweep note for /.test(PD.getElementById("cmf-note-h").textContent), note && note.textContent.slice(0, 120));
  /* A reload keeps the choice: the page boots again over the same storage. */
  let booted = null; const boot0 = PF.boot;
  PF.boot = function () { booted = boot0.apply(this, arguments); return booted; };
  await PW.CPL_COMMONS.boot(); for (let i = 0; i < 40 && !booted; i++) await settle(); await booted; await settle(); PF.boot = boot0;
  fb = PD.getElementById("cmf-cobi-fold"); body = PD.getElementById("cmf-cobi-body");
  check("(D7) ⭐ the expanded state survives a reload", fb && fb.getAttribute("aria-expanded") === "true" && !body.hasAttribute("hidden"));
  fb.click(); await settle();
  PF.boot = function () { booted = boot0.apply(this, arguments); return booted; }; booted = null;
  await PW.CPL_COMMONS.boot(); for (let i = 0; i < 40 && !booted; i++) await settle(); await booted; await settle(); PF.boot = boot0;
  fb = PD.getElementById("cmf-cobi-fold");
  check("(D7) and so does the collapsed state", PW.localStorage.getItem(KEY) === "collapsed" && fb && fb.getAttribute("aria-expanded") === "false" && PD.getElementById("cmf-cobi-body").hasAttribute("hidden"));
  check("(D7) the Priority List's heading is unchanged and the rail numbers Sam's list only", PD.getElementById("cmf-jobs-h").textContent === "Your priority list, in order"
    && PD.querySelectorAll("#cmf-jobs-rail button").length === DL.JOBS.items.length);

  /* (D8) the empty state. */
  const box = PD.createElement("div");
  const Me = { cdc: null, colleges: { cor: { none: 2, noneList: [PIN22[0], PIN22[1]] } }, programs: {}, exhibits: {}, building: {}, doubtIds: {} };
  DL.drawJobs(box, Me, { outline: null, term: { wanted: [] } }, {});
  check("(D8) ⭐ no Sam jobs and one COBI job: the line names it", /^Nothing waits on you\. COBI is working on 1 job, listed below\./.test(box.textContent) && box.querySelector("#cmf-cobi"), box.textContent.slice(0, 120));
  const box2 = PD.createElement("div");
  DL.drawJobs(box2, { cdc: null, colleges: {}, programs: {}, exhibits: {}, building: {}, doubtIds: {} }, { outline: null, term: { wanted: [] } }, {});
  check("(D8) no jobs at all: Nothing waits on you.", box2.textContent === "Nothing waits on you." && !box2.querySelector("#cmf-cobi"), box2.textContent);
  const F2 = await B.loadPage({ files: { "kb/status/commons_data.json": withGroup(PIN22) } });
  /* (D9) the addresses, through the router. */
  const go = async (h) => { F2.w.location.hash = h; F2.w.dispatchEvent(new F2.w.CustomEvent("cpl-tab-activated", { detail: { tab: "commons" } })); await new Promise((r) => setTimeout(r, 0)); for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0)); };
  await go("#commons/jobs/cor");
  const D2d = F2.w.document, cr = D2d.querySelector('#cmf-cobi-list > li[data-job="cor"]');
  check("(D9) ⭐ #commons/jobs/cor resolves after cor moves: the section opens and its row is marked, nothing stored",
    cr && cr.classList.contains("cmf-job-on") && !D2d.getElementById("cmf-cobi-body").hasAttribute("hidden") && F2.w.localStorage.getItem(KEY) == null
      && !D2d.querySelector("#cmf-jobs-list > li.cmf-job-on") && F2.F.jobsAddress() === "commons/jobs/cor", [cr && cr.className, F2.F.jobsAddress()]);
  await go("#commons/jobs/1");
  const r1 = D2d.querySelector("#cmf-jobs-list > li.cmf-job-on");
  check("(D9) ⭐ an older #commons/jobs/1 reads against Sam's list: its first job", r1 && r1.getAttribute("data-job-n") === "1" && r1.getAttribute("data-job") !== "cor"
    && F2.F.jobsAddress() === "commons/jobs/" + r1.getAttribute("data-job"), [r1 && r1.getAttribute("data-job"), F2.F.jobsAddress()]);
  check("(D9) the Detailed View path counts Sam's list", (() => { F2.F.openView(1, null, {}); const t = D2d.querySelector("#cmf-bar .cmf-jobs-path"); return t && t.textContent === "Detailed View, job 1 of " + F2.F.droplist.JOBS.items.length; })());
  F2.w.close(); PW.close();

  let bad = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) bad++; });
  console.log(results.length - bad + "/" + results.length + " passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
