// Every Commons card states what 100% means, its measures are computed, and no figure is typed in (Sam, December 2, 2026,
// relayed by COBIx to session S764; the Collection rule "No typed-in figures: a number on a page is computed from data, or
// says 'as of' with its source"). The goal's words and each card's measures live in kb/reference/commons_card_goals.json,
// never in code. commons_front.js computes each measure from a file (GOAL_METRICS), and scripts/build_priority_items.js
// writes them into kb/status/priority_items.json as card_items. The lists draw the goal's words (tests/cc_one_view.test.js).
//
// WHAT THIS GUARDS (each a way a card would claim a number no data backs, or lose its goal):
//   (G1) ⭐ no typed-in count is back in commons_front.js: the CR inventory's settled 2235, Interconnectivity's "1 of 4" and
//        "3 blocked", College Data Collection's "0 of", the Plan's "1 of 3";
//   (G2) ⭐ every card the goals file names is a card the model knows, with a goal and at least one measure;
//   (G3) ⭐ a line the file marks not_measured, or one naming a measure the model does not know, reads "not measured yet"
//        and carries no digit;
//   (G4) ⭐ every measure the file names is one GOAL_METRICS computes (a typo would read "not measured yet" silently);
//   (G5) ⭐ Interconnectivity counts the integrations list: one more live entry moves it, a dataset ruled not needed leaves
//        it (Sam, 2026-12-16), and the registry holds ASSIST, PPM, CVC, the Credential Registry and eTranscript;
//   (G6) ⭐ the Programs job and the card's measure share one denominator, the target (Active programs less those set aside);
//   (G7) ⭐ the in-doubt job belongs to the Courses bot alone, not Common CRs;
//   (G10) ⭐ the Plan's phases are finished from data: every Phase 2 connection live finishes Phase 2;
//   (G11) ⭐ the Courses card's 100% means names no skills until a course-skills source exists (Sam, 2026-12-16, D3);
//   (G12) ⭐ the CR card reads the pair match (Sam, 2026-12-16, D11) from kb/status/cr_pair_match.json: matched of map_pairs;
//        TBA with no file or a malformed one.
// Run from repo root: `npm test` (or `node tests/commons_card_goals.test.js`).
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));

const FRONT = fs.readFileSync("commons_front.js", "utf8");
const GOALS = J("kb/reference/commons_card_goals.json"), INTEG = J("kb/status/cdc_integrations.json"), BOTS = J("kb/reference/cobi_area_bots.json");
const NAMED = Object.keys(GOALS.cards);
/* The model over the committed files with some replaced (null leaves one out), and one measure of it. */
const over = (files) => B.loadPage({ files: files || {} });
const measure = (p, m) => p.F.GOAL_METRICS[m](p.M);
const words = (v) => (v == null ? "TBA" : v.text != null ? v.text : v.n + (v.of != null ? " of " + v.of : "") + (v.words ? " " + v.words : ""));

(async function () {
  /* ── (G1) no typed-in count ── */
  [["the CR inventory's settled 2235", /settled:\s*2235|2,235/], ["Interconnectivity's \"1 of 4\"", /1 of 4\b/], ["Interconnectivity's \"3 blocked\"", /"3 blocked"/],
    ["College Data Collection's \"0 of\"", /"0 of /], ["the Plan's \"1 of 3\"", /"1 of 3"/], ["the pair match's counts", /24,?0[45]8|30,?5[36]0|24,?157|30,?534/]]
    .forEach((g) => check("(G1) ⭐ commons_front.js types in no figure: " + g[0], !g[1].test(FRONT), (FRONT.match(g[1]) || [""])[0]));

  const p = await over(), F = p.F, known = F.GOAL_METRICS;
  /* ── (G2) a goal and its measures for every card ── */
  check("(G2) ⭐ every card the goals file names is one the model knows", NAMED.length > 8 && NAMED.every((k) => F.KEYS.indexOf(k) >= 0), NAMED.filter((k) => F.KEYS.indexOf(k) < 0));
  check("(G2) ⭐ and every card the model knows has a goal and at least one measure", F.KEYS.every((k) => GOALS.cards[k] && GOALS.cards[k].goal && (GOALS.cards[k].lines || []).length), F.KEYS.filter((k) => !GOALS.cards[k]));

  /* ── (G3) not measured yet ── */
  const typo = clone(GOALS); typo.cards.courses.lines.push({ label: "A measure nobody computes", metric: "fx_unknown" }, { label: "A measure with no source", not_measured: true });
  const doc = await B.build({ files: { "kb/reference/commons_card_goals.json": typo } }), cl = doc.card_items.find((c) => c.card === "courses").lines.slice(-2);
  check("(G3) ⭐ a measure the model does not know, and one marked not_measured, read \"not measured yet\" with no digit",
    cl.every((l) => l.value === "not measured yet" && l.n == null && !l.met), cl);

  /* ── (G4) every measure is known ── */
  const lines = [].concat(...NAMED.map((k) => (GOALS.cards[k].lines || []).map((l) => ({ card: k, l: l }))));
  const missing = lines.filter((x) => (x.l.not_measured ? !!x.l.metric : !known[x.l.metric])).map((x) => x.card + ":" + x.l.metric);
  check("(G4) ⭐ every measure the goals file names is one the model computes", lines.length > 20 && !missing.length, missing);
  /* The pair match (D11) is built on main from the load's artifact, so a tree without the file reads TBA there. */
  const PAIRS = "kb/status/cr_pair_match.json", tba = lines.filter((x) => !x.l.not_measured && measure(p, x.l.metric) == null).map((x) => x.l.metric);
  check("(G4) over the committed files a measure reads TBA only where a live read is needed (the Subjects confidence read), or before main builds the pair match",
    tba.every((m) => m === "subject_pairs_90" || (!fs.existsSync(PAIRS) && /^cr_pairs_/.test(m))), tba);

  /* ── (G5) Interconnectivity counts the list ── */
  const live = INTEG.integrations.filter((i) => i.status === "live").length, all = INTEG.integrations.length, IF = "kb/status/cdc_integrations.json";
  check("(G5) the registry holds ASSIST, PPM, CVC, the Credential Registry and eTranscript", ["assist", "ppm", "cvc", "credential_registry", "etranscript"].every((id) => INTEG.integrations.some((i) => i.id === id)));
  const more = clone(INTEG), ruled = clone(INTEG);
  more.integrations.push({ id: "fx_new", name: "A dataset added in the test", status: "live", scope: "statewide" });
  ruled.integrations.push({ id: "fx_ruled", name: "A dataset ruled not needed", status: "not needed", scope: "statewide", note: "Ruled in the test." },
    { id: "fx_held", name: "A dataset something holds up", status: "proposed", scope: "statewide", blocked: "Waits on a key." });
  const pm = await over({ [IF]: more }), pr = await over({ [IF]: ruled }), at = (q) => { const v = measure(q, "integrations_live"); return v.n + "/" + v.of; };
  check("(G5) ⭐ the count is the list's own, and one more live entry moves it", at(p) === live + "/" + all && at(pm) === (live + 1) + "/" + (all + 1), [at(p), at(pm)]);
  check("(G5) ⭐ a dataset ruled not needed leaves the count, and it and a blocked one are each counted",
    at(pr) === live + "/" + (all + 1) && measure(pr, "integrations_not_needed").n === measure(p, "integrations_not_needed").n + 1 && measure(pr, "integrations_blocked").n === measure(p, "integrations_blocked").n + 1, at(pr));

  /* ── (G6) one denominator for Programs ── */
  /* What is left comes from the one model (CPL_PROGRAM_RECORDS.compute), so the tail rule's switch moves the job and this
     check together. The same file with the last day's tail removed leaves programs to collect, so the two agree on every run. */
  const PR = "kb/status/program-requirements.json", PRJ = J(PR), PRL = clone(PRJ); delete PRL.headline[PRL.headline.length - 1].tail;
  const jobOf = (q) => F.jobItems.call(null, q.M, F.needsModel(q.M), q.M._opts || {}).find((it) => it.key === "programs"), of = (s) => { const m = /([\d,]+) of ([\d,]+)/.exec(s || ""); return m ? m[1].replace(/,/g, "") + "/" + m[2].replace(/,/g, "") : null; };
  const pl = await over({ [PR]: PRL });
  [[p, "over the committed file"], [pl, "with programs left"]].forEach((x) => {
    const v = measure(x[0], "programs_neither"), job = x[0].F.jobItems(x[0].M, x[0].F.needsModel(x[0].M), x[0].M._opts || {}).find((it) => it.key === "programs");
    check("(G6) ⭐ the Programs job and the card's measure read the same count of the same target, " + x[1],
      v.of === x[0].M.programs.target && (v.n > 0 ? job && of(job.metric) === v.n + "/" + v.of : !job), [job && job.metric, words(v)]);
  });
  const last = PRJ.headline[PRJ.headline.length - 1], jl = jobOf(pl);
  check("(G6) with programs set aside, the job never counts against all of them", !(last.set_aside > 0) || (jl && pl.M.programs.target < pl.M.programs.active && of(jl.metric).split("/")[1] === String(pl.M.programs.target)), jl && jl.metric);

  /* ── (G7) the in-doubt job's owner ── */
  const owner = BOTS.bots.filter((b) => (b.jobs || []).indexOf("doubt") >= 0).map((b) => b.area);
  check("(G7) ⭐ the in-doubt job belongs to the Courses bot alone", owner.join() === "Courses" && (F.botFor("doubt") || {}).area === "Courses", [owner, F.botFor("doubt")]);

  /* ── (G10) the Plan's phases ── */
  const done2 = clone(INTEG), ids2 = GOALS.cards.plan.phases[1].integrations;
  done2.integrations.forEach((i) => { if (ids2.indexOf(i.id) >= 0) i.status = "live"; });
  const q = await over({ [IF]: done2 });
  check("(G10) ⭐ every Phase 2 connection live finishes Phase 2, and it is not finished before", !/^finished/.test(words(measure(p, "phase_2"))) && /^finished/.test(words(measure(q, "phase_2"))), [words(measure(p, "phase_2")), words(measure(q, "phase_2"))]);

  /* ── (G11) no skills in the Courses goal ── */
  check("(G11) ⭐ the Courses card's goal and its measures name no skills", !/skill/i.test(GOALS.cards.courses.goal) && !(GOALS.cards.courses.lines || []).some((l) => /skill/i.test(l.label)), GOALS.cards.courses.goal);

  /* ── (G17) Credit Recs speaks for every exhibit (Sam, 2026-12-26: "too narrowly associate with ACE. Every exhibit has one or more credit recommendations") ── */
  const crg = GOALS.cards.cr, say = (/crs: \["cr", "(\w+)", "([^"]+)"\]/.exec(fs.readFileSync("commons_canonical_lists.js", "utf8")) || []).slice(1);
  check("(G17) ⭐ the Credit Recs goal names the local, the statewide and the ACE recommendation", ["local exhibit", "statewide exhibit", "ACE recommendation"].every((x) => crg.goal.indexOf(x) > 0), crg.goal);
  check("(G17) ⭐ the card's share is the local and statewide one, in words that say so, and ACE's stay in the details", say[0] === "cr_rows_settled" && /local and statewide/.test(say[1]) && !/ACE/.test(say[1]) && (crg.lines || []).some((l) => l.metric === "cr_pairs_matched"), say);
  check("(G17) the measure says which exhibits it counts, and never claims ACE's", (crg.lines || []).filter((l) => l.metric === "cr_rows_settled").every((l) => /local and statewide/.test(l.label) && !/ACE/.test(l.label)) && (crg.lines || [])[0].metric === "cr_rows_settled", (crg.lines || []).map((l) => l.label));

  /* ── (G12) the pair match ── */
  const crl = GOALS.cards.cr.lines || [];
  check("(G12) ⭐ the CR card's measures are the pair match, and none is not_measured", crl.every((l) => !/cr_inventory/.test(l.label) && !l.not_measured) && crl.some((l) => l.metric === "cr_pairs_matched"), crl.map((l) => l.label));
  check("(G12) the card's gate reads a measure the model computes", !!known[GOALS.cards.cr.gate.metric], GOALS.cards.cr.gate.metric);
  const PMX = { schema: 1, measured_at: "2026-12-17T05:30:00Z", source: "map_college_cr_unit vs map_ace_catalog_cr",
    map_pairs: 30560, exact: 2536, typographic: 21522, differs: 5464, ace_missing: 1038, no_exhibit: 72, matched: 24058 };
  const pairs = async (f) => { const x = await over({ [PAIRS]: f }); return [measure(x, "cr_pairs_matched"), measure(x, "cr_pairs_open")]; };
  const good = await pairs(PMX), next = await pairs(Object.assign(clone(PMX), { exact: 2600, matched: 24122, differs: 5400 }));
  check("(G12) ⭐ matched of map_pairs, both from the file", good[0].n === 24058 && good[0].of === 30560, words(good[0]));
  check("(G12) the open line holds the differing and the missing counts", /5,?464/.test(JSON.stringify(good[1])) && /1,?038/.test(JSON.stringify(good[1])), good[1]);
  check("(G12) ⭐ a new count in the file moves it", next[0].n === 24122, next[0]);
  const bad = [await pairs(null), await pairs(Object.assign(clone(PMX), { matched: 99999 })), await pairs(Object.assign(clone(PMX), { differs: 5000 }))];
  check("(G12) ⭐ with no file, or one whose counts do not add up, both read TBA, never a number", bad.every((x) => x[0] == null && x[1] == null), bad);

  let fails = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) fails++; });
  console.log(results.length - fails + "/" + results.length + " passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
