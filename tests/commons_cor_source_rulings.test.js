// Job 1 of the CPL Commons Priority List, Course outlines (COR): no source found yet, after Sam rules (COBIx's
// seven-PR note, item 4, and the Courses spec of 2026-12-06: "Metric: 22 colleges" never showed that he had ruled).
// Sam's hunt-or-ask rulings live in kb/reference/cor_source_rulings.json, with kb_curation rows (field
// cor_source_ruling, course_id COR:<slug>) read live on top. A ruling annotates the metric; it never lowers n.
//   (R1) ⭐ on the Dec 6 group (pinned) the job reads "22 colleges: 22 you ruled COBI keeps hunting", with n equal to the
//        none_found group's count: a share of none is left out (Sam, 2026-12-29 and 2026-12-31);
//   (R2) ⭐ with every college ruled, its Prompt Bot is a sweep note for the Courses bot (never a lightning round),
//        naming Sam's latest act, the owner and the recheck date;
//   (R3) ⭐ the job is a ruling job with nothing awaiting Sam (needs_sam.ruling true, awaiting false), so its owner bot
//        gets a sweep prompt;
//   (R4) ⭐ a college with no ruling counts in "await your ruling", is named first, and is never dropped from n;
//   (R5) a sam_asks ruling counts in "you'll ask", and a later row for a college wins over an earlier one;
//   (R6) ⭐ Butte's ruling (Butte left none_found for source_found in #4141) shows in Sam's acts and counts nowhere;
//   (R8) the rulings file names every college of the Dec 6 none_found group, and Pages serves it.
// The drop-when-ruled change (Sam, 2026-12-06, 3:52 PM PT; the spec, with Clarity's review relayed by COBIx, 2026-12-07):
//   (D1) ⭐ on the 22-college group cor needs no person; it keeps its place in the one list, which numbers every job by its
//        courses (Sam, 2026-12-31), and "job N of M" counts them all;
//   (D2) ⭐ one unruled college (X > 0) makes cor need a person, at the place its courses give it;
//   (D3) ⭐ X = 0 with a "you'll ask" (Z > 0) still needs a person;
//   (D4) nosubj with X = 0 and n > 0 moves; with X > 0 it stays; (D5) doubt at 0 cards with a ruled file moves;
//   (D6) ⭐ the card marks still see cor: its pillar reads "Collect: COBI is working on it", never needs action or done,
//        and "Collect: needs action" once X > 0;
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
  const want = "22 colleges: 22 you ruled COBI keeps hunting";
  check("(R1) ⭐ the annotated metric, every college ruled keep hunting", it && it.metric === want, it && it.metric);
  const live = corOf(await B.build({ now: "2026-12-06T00:00:00Z", head: "0".repeat(40) })), LG = group(DATA, "none_found");
  const parts = live && /^[\d,]+ colleges?: (.+)$/.exec(live.metric), buckets = parts ? parts[1].split(", ").map((b) => /^([\d,]+) (await your ruling|you asked for an export|you ruled COBI keeps hunting|you'll ask)$/.exec(b)) : [];
  check("(R1) ⭐ on the committed files n is the none_found count, and the buckets sum to it", !LG.count || (live && live.n === LG.count && buckets.length && buckets.every(Boolean)
    && buckets.reduce((s, b) => s + Number(b[1].replace(/,/g, "")), 0) === LG.count), live && [live.n, LG.count, live.metric]);
  const lines = it ? it.prompt.split("\n") : [];
  /* Changed with the drop-when-ruled PR: the 22 ruled colleges leave Sam's list, so the prompt is the sweep note (it
     opened "COBI, lightning round" with "Acted on this" and "Start with: No new card" before). */
  check("(R2) ⭐ the prompt is a sweep note for the Courses bot, never a lightning round", /^COBI Courses bot, sweep: Course outlines \(COR\)/.test(lines[0] || "")
    && !/lightning round/i.test(it.prompt) && lines[0].indexOf(", job " + it.list_n + " of " + doc.items.length + ".") > 0, lines[0]);
  check("(R2) the prompt carries the metric", lines.indexOf("Metric: " + want + ".") >= 0, lines);
  check("(R2) ⭐ the prompt names Sam's latest act, the owner and the recheck date", lines.some((l) => /^Acted on this [A-Z][a-z]{2} \d{1,2}, \d{4}: /.test(l))
    && lines.some((l) => /^Owner: COBI\. Recheck [A-Z][a-z]{2} \d{1,2}, \d{4}\.$/.test(l)), lines);   /* the computed Monday (S812) */
  check("(R3) ⭐ a ruling job with nothing awaiting Sam carries a sweep prompt, with its place", it && it.needs_sam.ruling === true && it.needs_sam.awaiting === false && it.needs_sam.why
    && (it.sweep_prompt || "").indexOf("COBI Courses bot, sweep: job " + it.list_n + " of " + doc.items.length + " on CPL Commons (Collect), Course outlines (COR)") === 0, it && [it.needs_sam, it.sweep_prompt && it.sweep_prompt.split("\n")[0]]);
  check("(R3) needsSam flags the two jobs a person rules on college by college, and not a read that is COBI's", ["cor", "stuck"].every((k) => B.needsSam({ key: k, pillar: "Collect", owner: "COBI", rule: "r", cobi: true }).ruling === true)
    && B.needsSam({ key: "objectives", pillar: "Collect", owner: "COBI", rule: "r", cobi: true }).ruling === false);

  /* ── (R4) a college with no ruling ── */
  const files1 = { "kb/status/commons_data.json": withGroup(FIX), [RFILE]: { rulings: [row("alpha", "Alpha College", "keep_hunting", "2026-11-30T14:04:00-08:00")] } };
  const d1 = await B.build({ files: files1, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) });
  const c1 = corOf(d1);
  check("(R4) ⭐ two unruled colleges await a ruling and stay in n", c1 && c1.n === 3 && c1.metric === "3 colleges: 2 await your ruling, 1 you ruled COBI keeps hunting", c1 && [c1.n, c1.metric]);
  check("(R4) ⭐ Start with names the first college with no ruling", c1 && /Start with: Beta College, then 1 more college with no ruling yet\./.test(c1.prompt), c1 && c1.prompt);
  const files0 = { "kb/status/commons_data.json": withGroup(FIX), [RFILE]: { rulings: [] } };
  const c0 = corOf(await B.build({ files: files0, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) }));
  check("(R4) with no rulings every college awaits one, and the plain prompt names the rulings file", c0 && c0.metric === "3 colleges: 3 await your ruling"
    && /How it was counted: .*kb\/reference\/cor_source_rulings\.json/.test(c0.prompt) && /Start with: Alpha College, then 2 more colleges/.test(c0.prompt), c0 && c0.prompt);
  const cx = corOf(await B.build({ files: { "kb/status/commons_data.json": withGroup(FIX), [RFILE]: null }, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) }));
  check("(R4) a missing rulings file reads every college as awaiting, never a broken job", cx && cx.n === 3 && /^3 colleges: 3 await your ruling$/.test(cx.metric), cx && cx.metric);

  /* ── (R5) sam_asks, and a later row wins ── */
  const files2 = { "kb/status/commons_data.json": withGroup(FIX), [RFILE]: { rulings: [
    row("alpha", "Alpha College", "keep_hunting", "2026-11-30T14:04:00-08:00"),
    row("beta", "Beta College", "keep_hunting", "2026-11-30T14:04:00-08:00"),
    row("beta", "Beta College", "sam_asks", "2026-12-04T09:00:00-08:00"),
    row("gamma", "Gamma College", "keep_hunting", "2026-11-30T14:04:00-08:00")] } };
  const c2 = corOf(await B.build({ files: files2, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) }));
  check("(R5) a later sam_asks row wins for its college and counts in you'll ask", c2 && c2.n === 3 && c2.metric === "3 colleges: 2 you ruled COBI keeps hunting, 1 you'll ask", c2 && c2.metric);
  check("(R5) the acts name what he said", c2 && c2.sam_acted.some((a) => a.date === "2026-12-04" && /said he will ask Beta College/.test(a.what)), c2 && c2.sam_acted);

  /* ── (R6) Butte ── */
  const butte = RULINGS.rulings.filter((r) => r.slug === "butte");
  check("(R6) the file holds Butte's Dec 3 keep-hunting row", butte.length === 1 && butte[0].ruling === "keep_hunting" && butte[0].date === "2026-12-03");
  check("(R6) ⭐ Butte is not in the none_found group, and its row is not counted (Y equals n, not n + 1)",
    !none.colleges.some((c) => c.slug === "butte") && it && it.metric.indexOf(none.count + " you ruled COBI keeps hunting") > 0, none.colleges.map((c) => c.slug));
  check("(R6) ⭐ Butte's ruling shows in Sam's acts", it && it.sam_acted.some((a) => a.date === "2026-12-03" && /Butte College/.test(a.what)), it && it.sam_acted);
  check("(R6) the Dec 2 act names the currIQunet reader at Santa Barbara City College", it && it.sam_acted.some((a) => a.date === "2026-12-02" && /Santa Barbara City College/.test(a.what) && /currIQunet reader/.test(a.what)));
  check("(R6) the Nov 30 ruling reads as one act for the 21 colleges", it && it.sam_acted.some((a) => a.date === "2026-11-30" && /keeps hunting at 21 colleges/.test(a.what)), it && it.sam_acted);

  /* ── (R8) the file and Pages ── */
  const slugs = new Set(RULINGS.rulings.map((r) => r.slug));
  check("(R8) ⭐ every college of the Dec 6 none_found group has a row in the rulings file", none.colleges.every((c) => slugs.has(c.slug)), none.colleges.filter((c) => !slugs.has(c.slug)).map((c) => c.college));
  check("(R8) every row carries the fields the spec names, with a known ruling", RULINGS.rulings.every((r) => r.college && r.slug && r.id != null && /^(keep_hunting|sam_asks)$/.test(r.ruling)
    && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && /T\d{2}:\d{2}:\d{2}[-+]\d{2}:\d{2}$/.test(r.at) && r.who === "Sam" && r.words && r.source));
  check("(R8) the file says a ruling never clears a college", /never clears a college/.test(RULINGS._what));
  check("(R8) Pages serves the file", /^publish kb\/reference\/cor_source_rulings\.json$/m.test(fs.readFileSync(".github/pages_allowlist.txt", "utf8")));
  check("(R8) no rendered act or metric uses an internal name", !/\bSky\b/.test(JSON.stringify(it)));

  /* ── (D1)-(D9) the drop-when-ruled change, in the one list by courses (Sam, 2026-12-31) ── */
  const courses = (x) => (x.size ? x.size.courses : -1), inOrder = (L) => L.every((x, i) => x.list_n === i + 1 && (i === 0 || courses(L[i - 1]) >= courses(x)));
  check("(D1) ⭐ cor waits on COBI, asks nobody, and keeps its place in the list", it && it.list === "cobi" && it.waits_on === "cobi" && it.open_question === null && it.list_n > 0, it && [it.list, it.waits_on, it.list_n]);
  check("(D1) ⭐ the list numbers every job, 1 to the last, by its courses", doc.items.length > 8 && inOrder(doc.items), doc.items.map((x) => x.id + " " + courses(x)).join());
  const S0 = doc.items.filter((x) => x.list === "sam")[0];
  check("(D1) ⭐ a person's job reads its place of them all", S0 && S0.prompt.indexOf("job " + S0.list_n + " of " + doc.items.length + " (" + S0.id + ") on CPL Commons") > 0, S0 && S0.prompt.split("\n")[0]);
  const d2 = await B.build({ files: files1, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) }), c2s = corOf(d2);
  check("(D2) ⭐ one unruled college makes cor need a person, at its own place", c2s && c2s.list === "sam" && c2s.waits_on === "person" && inOrder(d2.items), d2.items.map((x) => x.id + " " + courses(x)).join());
  check("(D2) ⭐ its prompt counts it in of", c2s && c2s.prompt.indexOf("job " + c2s.list_n + " of " + d2.items.length + " (cor) on CPL Commons") > 0, c2s && c2s.prompt.split("\n")[0]);
  check("(D2) the job awaits Sam, so no sweep prompt", c2s && c2s.needs_sam.awaiting === true && c2s.sweep_prompt === null);
  const c3 = corOf(await B.build({ files: files2, now: "2026-12-06T00:00:00Z", head: "0".repeat(40) }));
  check("(D3) ⭐ X 0 with one you'll ask still needs a person", c3 && c3.list === "sam" && c3.waits_on === "person" && /: 2 you ruled COBI keeps hunting, 1 you'll ask$/.test(c3.metric), c3 && [c3.list, c3.metric]);

  const P = await B.loadPage({ files: { "kb/status/commons_data.json": withGroup(PIN22) } }), PW = P.w, PF = P.F, DL = PF.droplist;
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
  /* (D5) doubt at 0 cards: the file's own count is the job's, so an empty list ends it. */
  const Md = copyM(); Md.doubtN = 0; Md.doubtFile = [];
  check("(D5) doubt at 0 cards leaves the list", !pick(Md, "doubt"));
  /* Until Dec 31, 2026 a job that reported no open question read as one that waits on him: skills and hunts sat on his list. */
  check("(D5) ⭐ a job that reports no open question waits on nobody's ruling", DL.awaitingSam({ key: "skills", n: 7206 }) === false && DL.awaitingSam({ key: "foldretire", n: 85, x: 85 }) === true);

  /* (D6) the card's states. */
  const all = PF.jobItems(P.M, PF.needsModel(P.M), P.M._opts || {}), two = DL.splitJobs(all), corIt = all.find((x) => x.key === "cor");
  check("(D6) ⭐ cor is a job nothing on which awaits the curator", corIt && two.cobi.indexOf(corIt) >= 0 && two.sam.indexOf(corIt) < 0);
  const onlyCor = (L) => L.filter((x) => PF.jobCard(x) !== "colleges" || x.key === "cor");
  check("(D6) ⭐ cor's own mark reads Collect: COBI is working on it; later pillars still wait on Collect",
    JSON.stringify(PF.jobStates(corIt)) === JSON.stringify({ Collect: "COBI is working on it", Curate: "waits on Collect", Connect: "waits on Collect" }), PF.jobStates(corIt));
  check("(D6) ⭐ the Colleges card, with cor its one open job, reads Collect: COBI is working on it (never done)",
    PF.cardStates(onlyCor(all)).colleges.Collect === "COBI is working on it", PF.cardStates(onlyCor(all)).colleges);
  const c2page = Object.assign({}, corIt, { x: 1, cobi: !DL.awaitingSam(Object.assign({}, corIt, { x: 1 })) });
  check("(D6) ⭐ with X above 0 the Colleges card reads Collect: needs action", PF.cardStates(onlyCor(all).map((x) => (x.key === "cor" ? c2page : x))).colleges.Collect === "needs action");
  PW.close();

  let bad = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) bad++; });
  console.log(results.length - bad + "/" + results.length + " passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
