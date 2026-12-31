// The gates and stages of the Commons on the Priority List. Sam set them on 2026-12-16: "Stages, upstream to downstream:
// 1 Sources, 2 Subjects/disciplines, 3 Courses (ending in the remint), 4 Programs, 5 Connect, 6 Credentials/skills. Each card
// keeps its 100% mission and gets a 'good enough to move on' gate". They ordered the list until 2026-12-31, when he ruled:
// "Re-rank the AI Assist panel by how much college data each job adds or connects, in one comparable unit, instead of gate,
// then stage, then size." So a gate and a stage are a label on each row, and they move no job.
//
// WHAT THIS GUARDS (each a way a label would go wrong, or would start ordering the list again):
//   (O1) ⭐ kb/reference/commons_card_goals.json gives every card stage, depends_on, unblocks, gate and hopper; a gate
//        holds a metric, a threshold and counts_manual_grabs, and no count of today's: the page computes the figure;
//   (O2) ⭐ every gate's met or unmet is computed from the page's own figures; a gate with no figure is not met;
//   (O3) ⭐ the built list runs by courses alone, and a job on a later stage, on a met gate or in the hopper leads one that moves
//        an unmet gate upstream wherever it reaches more courses;
//   (O4) ⭐ a list with a deliberate break of the order is caught, by name;
//   (O5) ⭐ with both of their gates unmet, Disciplines to confirm and the second mapped remint read as gate jobs and stand where
//        their courses put them;
//   (O6) ⭐ a fault in the file fails loudly: a cycle, an unknown card, a stage that runs backward, an unknown metric;
//   (O7) ⭐ a gate met or not met changes labels only: the same jobs in the same order in each of the four states the two gates can
//        be in, with the Programs gate met, and with no goals file at all; wherever the remint stands its line says it runs
//        only when the CPL curator says go;
//   (O8) every job in the built list names its group and its stage.
// Run from repo root: `npm test` (or `node tests/priority_order_of_operations.test.js`).
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const GOALS = J("kb/reference/commons_card_goals.json");
const clone = (x) => JSON.parse(JSON.stringify(x));

(async function () {
  /* The gates of the disciplines and of the remint are given here, with the two jobs that move them, and never read from
     the live files: rulings met the Courses gate on Dec 27, 2026 and the Disciplines gate the next day, and each time a
     check that read the live gate turned main red. left: the batch 1 M-IDs still to confirm, met at 0. below: the pool's
     M-IDs below the text bar, of 2,650, met at 530. */
  const LEFT = 39, BELOW = 584, ABOVE = 526;
  /* Real common courses, so both jobs have a size, and none a person has ruled on, so each card is still to confirm. */
  const Z = require("../scripts/priority_job_sizes.js").load(process.cwd()), RULED = new Set(J("kb/reference/misfile_rulings.json").rulings.map((r) => r.mid));
  const IDS = J("kb/status/mapped_remint_readiness.json").ready_ids.filter((x) => !Z.saved(x) && !RULED.has(x) && Z.of({ mids: [x] })).slice(0, 215);
  const READY = (below) => Object.assign({}, J("kb/status/mapped_remint_readiness.json"), { pool: 2650, needs_text: below, ready: 636, trigger: 300, trigger_met: true,
    pinned: { on: "2026-12-09", count: 564, ready_not_pinned: 213, pinned_not_ready: 141, ready_not_pinned_ids: IDS.slice(3).concat(["AAAA M1001"]) } });
  const CONFIRM = (left) => { const S = J("kb/status/commons.json"); Object.assign(S.rows.find((r) => r.key === "course").facts.to_confirm, { cards: 3, disciplines: 1, batch1: left, batch1_of: 640, lifts_to_ready: 690, pending: 0,
    by_discipline: [{ discipline: "Business", code: "BUSI", cards: 3, batch1: Math.min(left, 3), pending: 0, first: IDS[0], courses: IDS.slice(0, 3).map((x) => x + ":80").join(";") }] }); return S; };
  const state = (left, below) => B.build({ now: "2026-12-16T00:00:00Z", head: "0".repeat(40), files: { "kb/status/commons.json": CONFIRM(left), "kb/status/mapped_remint_readiness.json": READY(below) } });
  const RD = READY(BELOW), doc = await state(LEFT, BELOW);
  const page = await B.loadPage({});
  const F = page.F, O = doc.order_of_operations, items = doc.items;
  const courses = (x) => (x.size ? x.size.courses : -1), says = (d) => d.items.map((x) => x.id + ":" + courses(x) + ":" + x.order.tier + ":" + x.order.stage);

  /* ── (O1) the data ── */
  const cards = GOALS.cards, keys = Object.keys(cards);
  check("(O1) ⭐ every card carries stage, depends_on, unblocks, gate and hopper",
    keys.length >= 10 && keys.every((k) => ["stage", "depends_on", "unblocks", "gate", "hopper"].every((f) => f in cards[k]) && Array.isArray(cards[k].depends_on) && Array.isArray(cards[k].unblocks) && typeof cards[k].hopper === "boolean"),
    keys.filter((k) => !["stage", "depends_on", "unblocks", "gate", "hopper"].every((f) => f in cards[k])));
  const gated = keys.filter((k) => cards[k].gate);
  check("(O1) ⭐ every gate holds a metric, a number threshold and counts_manual_grabs",
    gated.length === 6 && gated.every((k) => typeof cards[k].gate.metric === "string" && typeof cards[k].gate.threshold === "number" && typeof cards[k].gate.counts_manual_grabs === "boolean"), gated);
  check("(O1) the six stages are named in order, and each has a gated card", (GOALS.order_of_operations.stages || []).map((s) => s.n).join() === "1,2,3,4,5,6"
    && [1, 2, 3, 4, 5, 6].every((n) => gated.some((k) => cards[k].stage === n)), gated.map((k) => k + ":" + cards[k].stage));
  check("(O1) Sam's thresholds: every catalog, no batch 1 M-ID left, 20 percent of the pool, 95, 80 and 50 percent",
    cards.colleges.gate.threshold === 1 && cards.colleges.gate.counts_manual_grabs === true && cards.subjects.gate.threshold === 0 && cards.courses.gate.threshold === 0.2
      && cards.programs.gate.threshold === 0.95 && cards.cr.gate.threshold === 0.8 && cards.credentials.gate.threshold === 0.5);
  check("(O1) the four flagged M-IDs are ruled one by one", (cards.subjects.gate.rule_one_by_one || []).join() === "PHIL M1056,CRIM M1213,BUSI M1378,INDT M1129");
  check("(O1) ⭐ no gate types in a count of today's: no figure but its threshold", gated.every((k) => !/\d{2,}/.test(JSON.stringify(Object.assign({}, cards[k].gate, { threshold: 0, words: String(cards[k].gate.words).replace(/\b(20|50|80|95) percent\b|Dec 8, 2026/g, ""), rule_one_by_one: [] })))),
    gated.filter((k) => /\d{2,}/.test(JSON.stringify(Object.assign({}, cards[k].gate, { threshold: 0, words: String(cards[k].gate.words).replace(/\b(20|50|80|95) percent\b|Dec 8, 2026/g, ""), rule_one_by_one: [] })))));
  check("(O1) the hopper: Interconnect as a card; hunts, the sign-in systems and the programs tail as items",
    cards.interconnect.hopper === true && keys.filter((k) => cards[k].hopper).join() === "interconnect"
      && JSON.stringify(keys.reduce((a, k) => a.concat((cards[k].hopper_items || []).map((h) => h.job).filter(Boolean)), []).sort()) === JSON.stringify(["hunts", "programs", "signin"]));
  check("(O1) unblocks mirrors depends_on, and the file has no fault", F.orderFaults(GOALS).length === 0, F.orderFaults(GOALS));

  /* ── (O2) the gates, computed ── */
  const G = O.gates;
  check("(O2) ⭐ the file carries one computed gate per gated card", Object.keys(G).sort().join() === gated.slice().sort().join(), Object.keys(G));
  check("(O2) ⭐ each gate's met is its figure against its threshold, and an unmeasured gate is not met", Object.keys(G).every((k) => {
    const g = G[k], c = cards[k].gate;
    if (!g.measured) return g.met === false && g.value === null;
    const v = c.measure === "share" ? g.n / g.of : g.n;
    return Math.abs(v - g.value) < 0.0001 && g.met === (c.direction === "at_most" ? v <= c.threshold : v >= c.threshold) && g.threshold === c.threshold;
  }), Object.keys(G).map((k) => k + ":" + G[k].value + ":" + G[k].met));
  check("(O2) the Courses gate reads the remint pool's M-IDs below the text bar from the readiness file", G.courses.n === RD.needs_text && G.courses.of === RD.pool, [G.courses.n, G.courses.of]);
  const liveT = J("kb/status/commons.json").rows.find((r) => r.key === "course").facts.to_confirm, liveG = F.gateOf(page.M, "subjects");
  check("(O2) the Disciplines gate reads the batch 1 M-IDs still to confirm from the status file, given or live", G.subjects.n === LEFT && liveG.n === liveT.batch1 && liveG.met === (liveT.batch1 === 0), [G.subjects.n, liveG.n, liveT.batch1]);
  check("(O2) the Sources gate reads the catalogs collected, the Programs gate the offered programs collected",
    G.colleges.n === page.M.colleges.collected && G.colleges.of === page.M.colleges.total && G.programs.of === page.M.programs.target);
  check("(O2) each job's gate state on the page is the file's", items.every((x) => { const g = G[x.order.card]; return x.order.gate_met === (g ? g.met : null); }));

  /* ── (O3) the built list ── */
  const broke = B.orderViolations(items);
  check("(O3) ⭐ the list runs most courses first, whatever a job's gate or stage", broke.length === 0 && items.length > 3 && items.every((x, i) => !i || courses(items[i - 1]) >= courses(x)), broke);
  check("(O3) every item still says its card, its stage, and gate, mission or hopper", items.every((x) => x.order && ["gate", "mission", "hopper"].indexOf(x.order.tier) >= 0 && x.order.card in cards));
  const tierN = { gate: 0, mission: 1, hopper: 2 }, later = (a, b) => tierN[a.order.tier] > tierN[b.order.tier] || (a.order.tier === b.order.tier && (a.order.stage || 99) > (b.order.stage || 99));
  check("(O3) ⭐ the old order would have read otherwise: a job of a later group or stage leads one ahead of it, by its courses", items.some((x, i) => i && later(items[i - 1], x)), says(doc));
  check("(O3) a gate job moves an unmet gate; a job on a met gate is the rest of its card's work", items.every((x) => x.order.tier !== "gate" || (x.order.gate_job && G[x.order.card] && !G[x.order.card].met)));

  /* ── (O4) deliberate breaks ── */
  const it = (id, n, tier, stage) => ({ id: id, list: "sam", size: n == null ? null : { courses: n }, order: { card: "courses", tier: tier, stage: stage, hopper: tier === "hopper" } });
  const good = [it("hunts", 900, "hopper", 1), it("programs", 400, "mission", 4), it("remint", 90, "gate", 3), it("confirm", 90, "gate", 2), it("exhibit", null, "mission", 6)];
  check("(O4) ⭐ a hopper item first and the furthest gate last is in order, by its courses", B.orderViolations(good).length === 0, B.orderViolations(good));
  const v1 = B.orderViolations([good[2], good[0], good[1]]);
  check("(O4) ⭐ a gate job above one that reaches more courses is caught", v1.length === 1 && v1[0] === "remint (90 courses) sits above hunts (900)", v1);
  const v2 = B.orderViolations([good[4], good[3]]);
  check("(O4) ⭐ a job of no known size above one that has a size is caught", v2.length === 1 && v2[0] === "exhibit, whose size is not known, sits above confirm (90 courses)", v2);
  check("(O4) COBI's own work is held to the same order as a person's", B.orderViolations([Object.assign({}, good[2], { list: "cobi" }), good[0]]).length === 1);

  /* ── (O5) both gates unmet ── */
  const at = (d, id) => d.items.find((x) => x.id === id), cf = at(doc, "confirm"), rm = at(doc, "remint");
  check("(O5) ⭐ Disciplines to confirm and the second mapped remint read as gate jobs, of stages 2 and 3, and the smaller stands below", G.subjects.met === false && G.courses.met === false && cf && rm && cf.order.tier === "gate" && cf.order.stage === 2
    && rm.order.tier === "gate" && rm.order.stage === 3 && courses(cf) > 0 && courses(rm) > courses(cf) && rm.list_n < cf.list_n && rm.list_n > 1, says(doc));
  check("(O5) ⭐ no job is pinned, and none is named the next big move", !items.some((x) => /big move/i.test(x.name) || "rank" in x), items.map((x) => x.name));
  const hop = items.filter((x) => x.order.hopper).map((x) => x.id);
  check("(O5) the hopper is a label too: the sources COBI cannot read are in it, and not last", hop.indexOf("hunts") >= 0 && at(doc, "hunts").list_n < items.length, says(doc));

  /* ── (O6) faults fail loudly ── */
  const bad = (f) => { const g = clone(GOALS); f(g.cards); return g; };
  const cyc = F.orderFaults(bad((c) => { c.colleges.depends_on = ["courses"]; }));
  check("(O6) ⭐ a cycle among the cards is named", cyc.some((m) => /form a cycle: /.test(m)), cyc);
  check("(O6) an unknown card is named", F.orderFaults(bad((c) => { c.programs.depends_on = ["nowhere"]; })).some((m) => /programs names an unknown card: nowhere/.test(m)));
  check("(O6) a stage that runs backward is named", F.orderFaults(bad((c) => { c.subjects.depends_on = ["colleges", "credentials"]; })).some((m) => /subjects \(stage 2\) depends on credentials \(stage 6\)/.test(m)));
  check("(O6) a metric the page does not compute is named", F.orderFaults(bad((c) => { c.cr.gate.metric = "typed_in"; })).some((m) => /cr's gate names a metric the page does not compute: typed_in/.test(m)));
  let threw = "";
  try { await B.build({ now: "2026-12-16T00:00:00Z", head: "0".repeat(40), files: { "kb/reference/commons_card_goals.json": bad((c) => { c.colleges.depends_on = ["courses"]; }) } }); } catch (e) { threw = String(e && e.message); }
  check("(O6) ⭐ the builder refuses to write the list over a faulty file", /order of operations: .*cycle/.test(threw), threw);
  check("(O6) the refusal names the file and the cards in the cycle, so the failed job on main says what to fix (COBIx on #4937)",
    threw.indexOf("kb/reference/commons_card_goals.json") === 0 && /form a cycle: .*colleges/.test(threw) && /courses/.test(threw), threw);
  check("(O6) a hand-grabbed item counts as collected on both collection gates (Sam, 2026-12-16)", GOALS.cards.colleges.gate.counts_manual_grabs === true && GOALS.cards.programs.gate.counts_manual_grabs === true);

  /* ── (O7) a gate moves no job ── */
  const dMet = await state(0, BELOW), cMet = await state(LEFT, ABOVE), both = await state(0, ABOVE), four = [doc, dMet, cMet, both], order = (d) => d.items.map((x) => x.id + " " + courses(x)).join();
  check("(O7) ⭐ the four states are four: each gate met and not met, by the labels of its job", JSON.stringify(four.map((d) => ["subjects", "courses"].map((k) => d.order_of_operations.gates[k].met))) === "[[false,false],[true,false],[false,true],[true,true]]"
    && four.every((d) => ["confirm", "remint"].every((id) => at(d, id).order.tier === (at(d, id).order.gate_met ? "mission" : "gate"))), four.map((d) => [at(d, "confirm").order, at(d, "remint").order]));
  check("(O7) ⭐ and in all four the jobs and their order are the same: a gate moves no job", four.every((d) => order(d) === order(doc)), four.map(order));
  check("(O7) ⭐ wherever it stands, the remint waits on a person, and its line says it runs only when the CPL curator says go",
    four.every((d) => { const x = at(d, "remint"); return x && x.waits_on === "person" && x.needs_sam.awaiting === true && /; the remint runs only when the CPL curator says go$/.test(x.metric) && x.prompt.indexOf(x.metric) > 0; }), four.map((d) => at(d, "remint") && at(d, "remint").metric));
  const files = { "kb/status/commons.json": CONFIRM(LEFT), "kb/status/mapped_remint_readiness.json": READY(BELOW) }, easy = clone(GOALS); easy.cards.programs.gate.threshold = 0.5;
  const d3 = await B.build({ now: "2026-12-16T00:00:00Z", head: "0".repeat(40), files: Object.assign({ "kb/reference/commons_card_goals.json": easy }, files) }), p3 = at(d3, "programs");
  check("(O7) ⭐ once the Programs gate is met the programs tail reads as a hopper item, and stays where its courses put it", !p3 || (d3.order_of_operations.gates.programs.met === true && p3.order.hopper === true && order(d3) === order(doc)), p3 && [p3.order, says(d3)]);
  const none = await B.build({ now: "2026-12-16T00:00:00Z", head: "0".repeat(40), files: Object.assign({ "kb/reference/commons_card_goals.json": null }, files) });
  check("(O7) ⭐ with no goals file the list still builds, in the same order", none.items.length === items.length && order(none) === order(doc) && Object.keys(none.order_of_operations.gates).length === 0, order(none));

  /* ── (O8) the built list ── */
  check("(O8) ⭐ every job names its group, and a stage by its name", items.every((x) => x.order && x.order.tier && (x.order.stage == null || !!x.order.stage_name)), items.filter((x) => !x.order || !x.order.tier).map((x) => x.id));
  check("(O8) no job names an internal name", !/\bSky\b|COBIx/.test(JSON.stringify(items.map((x) => [x.name, x.metric, x.prompt]))));

  page.w.close();
  let pass = 0;
  results.forEach(([n, ok, why]) => { if (ok) pass++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why === undefined ? "" : "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]")); });
  console.log(pass + "/" + results.length + " passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
