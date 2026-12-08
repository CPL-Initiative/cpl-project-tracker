// The nosubj job's ruling overlay (Exhibits' spec of 2026-12-06, item 5 of COBIx's seven-PR Commons note): Sam's
// subject rulings on credentials with no common subject, kb/reference/nosubj_subject_rulings.json, annotate the job's
// metric; a ruling alone never drops n, and a loaded subject (kb_curation subj_override, read live) clears a row.
//
// WHAT THIS GUARDS (each line names the mutation that turns it red), with no network read. The fixture is the
// 231-credential worklist committed at 24fb2d888 (tests/fixtures/nosubj_2026-12-05/worklist.json), and the Exhibit
// card's no-subject count set to its 231:
//   (1) ⭐ on the committed files: n 231, X 56, Y 68, Z 107, N = X + Y + Z, and the metric reads the spec's sentence;
//       the pasted prompt opens with "Sam acted on this". Red when a ruling drops n, or the file stops being read;
//   (2) ⭐ the live overlay marks the 175 ruled worklist titles as loaded: n 56, X 56, Y 0, Z 0, metric "56 credentials:
//       56 await your ruling; a loaded subject clears a row"; jobActs still lists all 332 rulings; the Exhibit card's
//       line drops to 56 too. Red when a load does not leave the count, or a load erases the acts;
//   (3) a ruling on a title not on the worklist (Game Design Advanced, Building Plans Examiner) is an act and moves
//       no figure. Red when Y or Z counts rulings off the worklist;
//   (4) an unruled worklist title (History of Games, AAG Industry Recognized Training) counts in X and leads "Start
//       with"; a ruling on it moves it to Y and leaves n alone. Red when the rulings file drops n;
//   (5) every code in the rulings file is four capital letters;
//   (6) a live save the worklist build already saw, or an empty one, is not a load. Red when nosubjApply ignores the
//       build time or the value;
//   (7) the Priority List data names the overlay (LIVE_OVERLAY.nosubj), and needsSam still asks for Sam's ruling;
//   (8) the committed file holds Sam's 59 Dec 7 picks, so no worklist title awaits a ruling; counts match the rows.
// Run from repo root: node tests/commons_nosubj_subject_rulings.test.js
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
/* The Dec 5 fixture predates Sam's 59 picks of Dec 7 (S781 filed them in the rulings file), so the page reads the
   rulings as they stood on Dec 5; (8) below guards the committed file. */
const RULINGS_ALL = J("kb/reference/nosubj_subject_rulings.json");
const RULINGS = Object.assign({}, RULINGS_ALL, { rulings: RULINGS_ALL.rulings.filter((r) => r.date < "2026-12-07") });
const WORK = J("tests/fixtures/nosubj_2026-12-05/worklist.json");
const COMMONS = J("kb/status/commons.json");
COMMONS.rows.forEach((r) => { if (r.facts && "no_subject" in r.facts) r.facts.no_subject = WORK.no_subject; });
/* The Dec 5 fixture predates Sam's Dec 7 filing of picks (a nosubj job ruling, S778, #4309), so the rulings file is
   read with its job rulings taken out; tests/priority_job_rulings.test.js guards the filing. */
const WAITING = J("kb/reference/rulings_waiting.json");
WAITING.rulings = WAITING.rulings.filter((e) => e.field !== "job_ruling");
const FILES = { "kb/reference/nosubj_subject_rulings.json": RULINGS, "kb/exhibit_subject_out/worklist.json": WORK, "kb/status/commons.json": COMMONS, "kb/reference/rulings_waiting.json": WAITING };
const SPEC = "231 credentials: 56 await your ruling, 68 you assigned a subject, 107 you accepted an Exhibits guess; a loaded subject clears a row";
const LOADED_AT = "2026-12-06T14:47:52Z";   /* the 6:47 AM PT Dec 6 production load */

(async function () {
  const page = await B.loadPage({ files: FILES });
  const F = page.F, M = page.M, NS = F.nosubj;
  const job = () => F.jobItems(M, F.needsModel(M), {}).find((it) => it.key === "nosubj");

  /* ── (1) the committed files ── */
  const f1 = NS.figures(M), j1 = job();
  check("(1) ⭐ n is 231, X 56, Y 68, Z 107, and N = X + Y + Z", f1.n === 231 && f1.x === 56 && f1.y === 68 && f1.z === 107 && f1.n === f1.x + f1.y + f1.z, f1);
  check("(1) ⭐ the job's metric is the spec's sentence", j1 && j1.n === 231 && j1.metric === SPEC, j1 && j1.metric);
  const doc = await B.build({ files: FILES, now: "2026-12-06T00:00:00Z", head: null });
  const item = doc.items.find((x) => x.id === "nosubj");
  check("(1) ⭐ the Priority List data carries the same metric and n", item && item.metric === SPEC && item.n === 231, item && [item.metric, item.n]);
  check("(1) the pasted prompt opens with Sam's acts, not the whole filter", item && /^COBI, lightning round[^\n]*\nSam acted on this Dec 5, 2026: /.test(item.prompt) && !/Start with: The whole filter/.test(item.prompt), item && item.prompt.slice(0, 200));
  check("(1) sam_acted holds every ruling in the file", item && item.sam_acted.length === RULINGS.rulings.length && RULINGS.rulings.length === 332, item && item.sam_acted.length);
  check("(1) the count names the rulings file", j1 && /kb\/reference\/nosubj_subject_rulings\.json/.test(j1.counted), j1 && j1.counted);

  /* ── (2) the live overlay sees the 6:47 AM PT load ── */
  const ruledOn = new Set(RULINGS.rulings.filter((r) => r.in_worklist).map((r) => r.title));
  page.w.fetch = function (url) {
    url = String(url);
    if (!/kb_curation\?/.test(url)) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    const ids = decodeURIComponent((/course_id=in\.\((.*)\)&order/.exec(url) || [])[1] || "").match(/"(?:[^"\\]|\\.)*"/g) || [];
    const rows = ids.map((q) => JSON.parse(q)).filter((id) => ruledOn.has(id.replace(/^_CREDENTIAL_REVIEW::/, "")))
      .map((id) => ({ course_id: id, field: "subj_override", value: "ACCT", reviewed_at: LOADED_AT }));
    const s = JSON.stringify(rows);
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(s)) });
  };
  await NS.live(M.nosubj);
  const f2 = NS.figures(M), j2 = job();
  check("(2) ⭐ the live read finds the 175 loaded titles", M.nosubj.loaded.length === 175, M.nosubj.loaded.length);
  check("(2) ⭐ n 56, X 56, Y 0, Z 0", f2.n === 56 && f2.x === 56 && f2.y === 0 && f2.z === 0, f2);
  check("(2) ⭐ the metric reads 56 credentials: 56 await your ruling; a loaded subject clears a row",
    j2 && j2.n === 56 && j2.metric === "56 credentials: 56 await your ruling; a loaded subject clears a row", j2 && j2.metric);
  const acts = F.jobActs({ key: "nosubj" });
  check("(2) jobActs still lists the 175 loaded and the 157 that left before", acts.length === 332
    && RULINGS.rulings.every((r) => acts.some((a) => a.what.indexOf("“" + r.title + "”") >= 0)), acts.length);
  const card = F.GOAL_METRICS.credentials_no_subject(M);
  check("(2) the Exhibit card's no-subject line drops with the load too", card && card.n === 56, card);

  /* ── (3) a ruling off the worklist is an act only ── */
  const off = ["Game Design Advanced", "Building Plans Examiner"];
  const D1 = NS.of(RULINGS, WORK), D0 = NS.of({ rulings: RULINGS.rulings.filter((r) => off.indexOf(r.title) < 0) }, WORK);
  const fig = (D) => NS.figures({ exhibits: { noSubject: 231 }, nosubj: D });
  const a = fig(D1), b = fig(D0);
  check("(3) Game Design Advanced (ITIS, prior COMP) and Building Plans Examiner are off the worklist", off.every((t) => WORK.items.every((i) => i.title !== t))
    && RULINGS.rulings.some((r) => r.title === "Game Design Advanced" && r.code === "ITIS" && r.prior && r.prior.code === "COMP"));
  check("(3) ⭐ their rulings move no figure", a.n === b.n && a.x === b.x && a.y === b.y && a.z === b.z, [a, b]);
  check("(3) and they appear in jobActs", off.every((t) => acts.some((x) => x.what.indexOf("“" + t + "”") >= 0)));

  /* ── (4) an unruled worklist title ── */
  check("(4) ⭐ History of Games and AAG Industry Recognized Training count in X", a.unruled.indexOf("History of Games") >= 0 && a.unruled.indexOf("AAG Industry Recognized Training") >= 0, a.unruled.slice(0, 5));
  check("(4) Start with names AAG Industry Recognized Training first", j1 && /^“AAG Industry Recognized Training”/.test(j1.first), j1 && j1.first);
  const extra = { rulings: RULINGS.rulings.concat([{ title: "History of Games", group_ids: ["G1371"], code: "COMP", ruling: "assign_subject", date: "2026-12-06", at: "2026-12-06T09:00:00-08:00", who: "Sam" }]) };
  const c = fig(NS.of(extra, WORK));
  check("(4) ⭐ a ruling on it moves it from X to Y and leaves n alone", c.n === 231 && c.x === 55 && c.y === 69 && c.z === 107, c);

  /* ── (5) codes ── */
  check("(5) every code is four capital letters", RULINGS.rulings.every((r) => /^[A-Z]{4}$/.test(r.code)), RULINGS.rulings.filter((r) => !/^[A-Z]{4}$/.test(r.code)).map((r) => r.title));

  /* ── (6) what a load is not ── */
  const t0 = WORK.items[1].title;   /* AP Latin Literature, ruled and on the worklist */
  const D6 = NS.apply(NS.of(RULINGS, WORK), [
    { course_id: "_CREDENTIAL_REVIEW::" + t0, field: "subj_override", value: "FLNG", reviewed_at: "2026-12-05T16:05:38Z" },
    { course_id: "_CREDENTIAL_REVIEW::" + WORK.items[0].title, field: "subj_override", value: " ", reviewed_at: LOADED_AT }]);
  check("(6) a save older than the worklist build, or an empty one, is not a load", D6.loaded.length === 0, D6.loaded);

  /* ── (7) the data file and needsSam ── */
  check("(7) LIVE_OVERLAY names the nosubj overlay", /subj_override/.test(B.LIVE_OVERLAY.nosubj || "") && item && item.live_overlay === B.LIVE_OVERLAY.nosubj);
  check("(7) needsSam still asks for Sam's ruling", item && item.needs_sam.ruling === true);

  /* ── (8) the committed file holds Sam's Dec 7 picks: all 56 worklist titles that awaited a ruling are ruled ── */
  const ruled = new Set(RULINGS_ALL.rulings.map((r) => r.title));
  const dec7 = RULINGS_ALL.rulings.filter((r) => r.date === "2026-12-07");
  check("(8) ⭐ the 59 Dec 7 picks are filed, each Sam's assign_subject with its receipt", dec7.length === 59
    && dec7.every((r) => r.who === "Sam" && r.ruling === "assign_subject" && /saved_2026-12-07T20-20-03Z/.test(r.receipt)), dec7.length);
  check("(8) ⭐ no worklist title awaits a ruling now", WORK.items.every((it) => ruled.has(it.title))
    && RULINGS_ALL.counts.awaiting_ruling_in_worklist === 0, RULINGS_ALL.counts);
  check("(8) the counts match the rows", RULINGS_ALL.counts.rows === RULINGS_ALL.rulings.length
    && RULINGS_ALL.counts.in_worklist === RULINGS_ALL.rulings.filter((r) => r.in_worklist).length, RULINGS_ALL.counts);

  page.w.close();
  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
