// The Commons order of operations on the Priority List (Sam, 2026-12-16): "Stages, upstream to downstream: 1 Sources,
// 2 Subjects/disciplines, 3 Courses (ending in the remint), 4 Programs, 5 Connect, 6 Credentials/skills. Each card keeps
// its 100% mission and gets a 'good enough to move on' gate ... Ranking: the first unmet gate that blocks the most
// downstream work goes to #1, with Sam's decisions on that path first. Hopper items go last. Test: fail if any item
// ranks above a card it depends on whose gate is unmet, or if a hopper item ranks above a non-hopper item."
//
// WHAT THIS GUARDS (each a way the list would stop following the order):
//   (O1) ⭐ kb/reference/commons_card_goals.json gives every card stage, depends_on, unblocks, gate and hopper; a gate
//        holds a metric, a threshold and counts_manual_grabs, and no count of today's: the page computes the figure;
//   (O2) ⭐ every gate's met or unmet is computed from the page's own figures; a gate with no figure is not met;
//   (O3) ⭐ the built list breaks neither rule: no item above a job that moves the unmet gate of a card its own card
//        depends on, and no hopper item above one that is not (each list on its own: Sam's and COBI is working on);
//   (O4) ⭐ a list with a deliberate break of each rule is caught, by name;
//   (O5) ⭐ with both of their gates unmet, Disciplines to confirm is job 1 and the second mapped remint follows it;
//   (O6) ⭐ a fault in the file fails loudly: a cycle, an unknown card, a stage that runs backward, an unknown metric;
//   (O7) the order moves with the data: a met gate lets the next one lead, in each of the four states the two gates can
//        be in, and wherever the remint stands its line says it runs only when the CPL curator says go; a met Programs
//        gate sends the programs tail to the hopper;
//   (O8) every job in the built list names where the order puts it.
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
  const READY = (below) => Object.assign({}, J("kb/status/mapped_remint_readiness.json"), { pool: 2650, needs_text: below, ready: 636, trigger: 300, trigger_met: true,
    pinned: { on: "2026-12-09", count: 564, ready_not_pinned: 213, pinned_not_ready: 141, ready_not_pinned_ids: ["AAAA M1001", "BBBB M1002", "CCCC M1003"] } });
  const CONFIRM = (left) => { const S = J("kb/status/commons.json"); Object.assign(S.rows.find((r) => r.key === "course").facts.to_confirm, { cards: 723, disciplines: 2, batch1: left, batch1_of: 640, lifts_to_ready: 690, pending: 0,
    by_discipline: [{ discipline: "Business", code: "BUSI", cards: 213, batch1: left, pending: 0, first: "BUSI M1450" }, { discipline: "Art", code: "ARTS", cards: 510, batch1: 0, pending: 0, first: "ARTS M1336" }] }); return S; };
  const state = (left, below) => B.build({ now: "2026-12-16T00:00:00Z", head: "0".repeat(40), files: { "kb/status/commons.json": CONFIRM(left), "kb/status/mapped_remint_readiness.json": READY(below) } });
  const RD = READY(BELOW), doc = await state(LEFT, BELOW);
  const page = await B.loadPage({});
  const F = page.F, O = doc.order_of_operations, items = doc.items;
  const sam = items.filter((x) => x.list === "sam"), cobi = items.filter((x) => x.list === "cobi");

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
  const broke = B.orderViolations(items, O);
  check("(O3) ⭐ no item sits above a job that moves the unmet gate of a card it depends on, and no hopper item above one that is not", broke.length === 0 && items.length > 3, broke);
  check("(O3) every item says where it sits: a card, a stage, and gate, mission or hopper", items.every((x) => x.order && ["gate", "mission", "hopper"].indexOf(x.order.tier) >= 0 && x.order.card in cards));
  const tierN = { gate: 0, mission: 1, hopper: 2 };
  const inOrder = (L) => L.every((x, i) => i === 0 || tierN[L[i - 1].order.tier] < tierN[x.order.tier] || (L[i - 1].order.tier === x.order.tier && (L[i - 1].order.stage || 99) <= (x.order.stage || 99)));
  check("(O3) ⭐ each list runs gate jobs, then the rest of each card's work, then the hopper, upstream stage first in each", inOrder(sam) && inOrder(cobi), items.map((x) => x.list + ":" + x.id + ":" + x.order.tier + ":" + x.order.stage));
  check("(O3) a gate job moves an unmet gate; a job on a met gate is the rest of its card's work", items.every((x) => x.order.tier !== "gate" || (x.order.gate_job && G[x.order.card] && !G[x.order.card].met)));

  /* ── (O4) deliberate breaks ── */
  const FO = { gates: { subjects: { met: false, jobs: ["confirm"] }, courses: { met: false, jobs: ["remint"] } },
    cards: [{ card: "colleges", depends_on: [] }, { card: "subjects", depends_on: ["colleges"] }, { card: "courses", depends_on: ["subjects"] }, { card: "programs", depends_on: ["courses"] }] };
  const it = (id, card, tier) => ({ id: id, list: "sam", order: { card: card, tier: tier, hopper: tier === "hopper" } });
  const good = [it("confirm", "subjects", "gate"), it("remint", "courses", "gate"), it("titles", "subjects", "mission"), it("hunts", "colleges", "hopper")];
  check("(O4) a list in order has no break", B.orderViolations(good, FO).length === 0, B.orderViolations(good, FO));
  const v1 = B.orderViolations([good[1], good[0], good[2], good[3]], FO);
  check("(O4) ⭐ the remint above Disciplines to confirm, whose gate is unmet, is caught", v1.length === 1 && /^remint sits above confirm, which moves the unmet gate of subjects/.test(v1[0]), v1);
  const v2 = B.orderViolations([good[0], good[3], good[1], good[2]], FO);
  check("(O4) ⭐ a hopper item above a job that is not is caught", v2.length === 2 && v2.every((m) => /^hunts is a hopper item and sits above (remint|titles), which is not$/.test(m)), v2);
  const v3 = B.orderViolations([it("programs", "programs", "gate"), good[0]], FO);
  check("(O4) a card two stages down is caught too: the dependence runs through the cards between", v3.length === 1 && /programs sits above confirm/.test(v3[0]), v3);
  const metO = clone(FO); metO.gates.subjects.met = true;
  check("(O4) a met gate holds nothing: the same list passes once Disciplines is met", B.orderViolations([good[1], good[0]], metO).length === 0);
  check("(O4) the two lists are checked apart: a COBI row never breaks Sam's list", B.orderViolations([good[1], Object.assign({}, good[0], { list: "cobi" })], FO).length === 0);

  /* ── (O5) both gates unmet ── */
  check("(O5) ⭐ Disciplines to confirm is job 1 and Next big move: the second mapped remint follows it",
    sam[0] && sam[0].id === "confirm" && sam[0].name === "Disciplines to confirm" && sam[1] && sam[1].id === "remint" && /^Next big move: the second mapped remint$/.test(sam[1].name), sam.slice(0, 3).map((x) => x.id));
  check("(O5) they lead because the Disciplines gate is unmet, upstream of the Courses gate", G.subjects.met === false && sam[0].order.tier === "gate" && sam[0].order.stage === 2 && sam[1].order.stage === 3);
  // The sign-in job sits on Sam's list only while a college behind a sign-in has no ruling of his. On 2026-12-17 the
  // census read Berkeley City and Victor Valley public (#5010), the one college left (Pasadena City) carried his
  // Dec 7 ruling, the job moved to COBI's list, and this check, which named "hunts,signin" outright, turned main red.
  const signin = items.filter((x) => x.id === "signin")[0];
  const samHopper = sam.filter((x) => x.order.hopper).map((x) => x.id).sort();
  check("(O5) the hopper closes Sam's list: Sources COBI cannot read, and the systems behind sign-ins while one waits on his ruling",
    samHopper.join() === (signin && signin.list === "sam" ? "hunts,signin" : "hunts")
    && sam.slice(-samHopper.length).every((x) => x.order.hopper), sam.map((x) => x.id + ":" + x.order.tier));
  check("(O5) the sign-in job is a hopper item on whichever list holds it", !signin || signin.order.hopper === true, signin && [signin.list, signin.order.tier]);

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

  /* ── (O7) the order moves with the data ── */
  const samOf = (d) => d.items.filter((x) => x.list === "sam"), at = (d, id) => samOf(d).find((x) => x.id === id), say = (d) => samOf(d).slice(0, 4).map((x) => x.id + ":" + x.order.tier + ":" + x.order.stage);
  /* The rule, worked out from the gates alone: the card whose unmet gate sits furthest upstream, among those a job on Sam's list moves. */
  const leads = (d) => { const g = d.order_of_operations.gates; return Object.keys(g).filter((k) => !g[k].met && samOf(d).some((x) => !x.order.hopper && g[k].jobs.indexOf(x.id) >= 0)).sort((p, q) => cards[p].stage - cards[q].stage)[0] || null; };
  const dMet = await state(0, BELOW), cMet = await state(LEFT, ABOVE), both = await state(0, ABOVE), four = [doc, dMet, cMet, both];
  check("(O7) ⭐ with every batch 1 M-ID confirmed the Disciplines gate is met and the remint leads", dMet.order_of_operations.gates.subjects.met === true && samOf(dMet)[0].id === "remint" && at(dMet, "confirm").order.tier === "mission", say(dMet));
  check("(O7) ⭐ with the Courses gate met, the remint leaves the gates and stands behind every gate still unmet", G.courses.met === false && cMet.order_of_operations.gates.courses.met === true
    && samOf(cMet)[0].id === "confirm" && at(cMet, "remint").order.tier === "mission" && samOf(cMet).slice(at(cMet, "remint").list_n).every((x) => x.order.tier !== "gate"), say(cMet));
  check("(O7) ⭐ with both met neither leads by a gate: the two are the rest of their cards' work, disciplines above the remint, behind every gate still unmet",
    both.order_of_operations.gates.subjects.met && both.order_of_operations.gates.courses.met && ["confirm", "remint"].every((id) => at(both, id).order.tier === "mission") && at(both, "confirm").list_n < at(both, "remint").list_n
      && samOf(both).slice(at(both, "confirm").list_n).every((x) => x.order.tier !== "gate"), say(both));
  check("(O7) ⭐ in every state the list opens on the unmet gate furthest upstream that a job on it moves, and on no gate where none is left",
    four.every((d) => { const k = leads(d), x = samOf(d)[0].order; return k ? x.tier === "gate" && x.card === k : x.tier !== "gate"; }) && leads(doc) === "subjects" && leads(dMet) === "courses" && leads(cMet) === "subjects" && ["subjects", "courses"].indexOf(leads(both)) < 0,
    four.map((d) => [leads(d), say(d)[0]]));
  check("(O7) every one of the four lists keeps the order of operations", four.every((d) => B.orderViolations(d.items, d.order_of_operations).length === 0 && inOrder(samOf(d)) && inOrder(d.items.filter((x) => x.list === "cobi"))), four.map((d) => B.orderViolations(d.items, d.order_of_operations)));
  check("(O7) ⭐ first or further down, the remint waits on a person: it stays on the ruling list and its line says it runs only when the CPL curator says go",
    four.every((d) => { const x = at(d, "remint"); return x && x.needs_sam.awaiting === true && /; the remint runs only when the CPL curator says go$/.test(x.metric) && x.prompt.indexOf(x.metric) > 0; }), four.map((d) => at(d, "remint") && at(d, "remint").metric));
  const easy = clone(GOALS); easy.cards.programs.gate.threshold = 0.5;
  const d3 = await B.build({ now: "2026-12-16T00:00:00Z", head: "0".repeat(40), files: { "kb/reference/commons_card_goals.json": easy } });
  const p3 = d3.items.find((x) => x.id === "programs"), l3 = d3.items.filter((x) => p3 && x.list === p3.list);
  check("(O7) ⭐ once the Programs gate is met, the programs tail is a hopper item, last on its list", !p3 || (d3.order_of_operations.gates.programs.met === true && p3.order.hopper === true && l3.slice(l3.indexOf(p3)).every((x) => x.order.hopper)),
    p3 && [p3.order, l3.map((x) => x.id)]);
  const none = await B.build({ now: "2026-12-16T00:00:00Z", head: "0".repeat(40), files: { "kb/reference/commons_card_goals.json": null } });
  const ns = none.items.filter((x) => x.list === "sam");
  check("(O7) with no goals file the order is the rank alone, and the list still builds", ns.length > 3 && ns.every((x, i) => i === 0 || ns[i - 1].rank.pin || ns[i - 1].rank.score >= x.rank.score) && Object.keys(none.order_of_operations.gates).length === 0);

  /* ── (O8) the built list ── */
  check("(O8) ⭐ every job names its group, and a stage by its name", sam.every((x) => x.order && x.order.tier && (x.order.stage == null || !!x.order.stage_name)), sam.filter((x) => !x.order || !x.order.tier).map((x) => x.id));
  check("(O8) no job names an internal name", !/\bSky\b|COBIx/.test(JSON.stringify(sam.map((x) => [x.name, x.metric, x.prompt]))));

  page.w.close();
  let pass = 0;
  results.forEach(([n, ok, why]) => { if (ok) pass++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why === undefined ? "" : "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]")); });
  console.log(pass + "/" + results.length + " passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
