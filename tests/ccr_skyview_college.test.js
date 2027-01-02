// SkyView — the college filter (Sam, 2026-12-02: "i want to add a college
// filter to skyview").
//
// One control on both faces: a searchable multi-select over the colleges, and
// two modes beside it. Highlight (the default) keeps the whole field and fades
// what is not the chosen colleges'; Isolate draws only the chosen colleges'
// points. The mode and the colleges live in the hash query.
//
// The checks are written against the ways this kind of control goes wrong:
//   · ⭐ a point with no college must never be given one: it is counted, faded
//     in Highlight and hidden in Isolate;
//   · ⭐ islandPass memoizes on showSig(), so a college Isolate that is not in
//     the signature serves a stale count (the lesson of
//     ccr_skyview_isolate.test.js);
//   · Highlight must fade through the click highlight's dimmed path and leave
//     searchHits (the search's rings) alone;
//   · the hash must round-trip, drop a bad slug, add no history entry per tick
//     and work on #skyview/cpl.
// The last block loads the REAL payloads and compares the page's count with an
// independent count of ccr_universe_members.json, so the index cannot drift
// from the data without this failing. No figure is typed in.
//
// Run from repo root: `node tests/ccr_skyview_college.test.js`.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.dirname(__dirname);
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

/* ── the course universe: two disciplines, three identities each, one with no
 * member course (so no college) in each. */
const pt = (i, t, x, y) => ({ i, t, x, y, n: 2, s: 0, f: 0, r: 0, u: 3, c: 0 });
const U = {
  _generated_from: "fixture",
  counts: { identities: 6, stand_alone: 0, points: 6, orbiting: 0, orbiting_cross: 0, rim: 0, disciplines: 2 },
  why_bits: { subject: 1, subj4: 2, title: 4, top: 8, units: 16, credit: 32 },
  bounds: { x0: -200, x1: 200, y0: -100, y1: 100 },
  islands: [
    { d: "Welding", sh: "welding", x: -100, y: 0, r: 60, n: 3, sa: 0, al: 0, p: [
      pt("WELD M1001", "Welding Practice", -108, 0), pt("WELD M1002", "Welding Safety", -100, 0),
      pt("WELD M1003", "Welding Seminar", -92, 0),
      /* Two stand-alones in orbit: Alpha's (the course a test carries) and
       * Beta's (which must stay hidden while Alpha's is carried). */
      Object.assign(pt("WELD M10SA", "Welding Lab A", -100, 20), { a: 1, o: "WELD M1001", n: 1 }),
      Object.assign(pt("WELD M10SB", "Welding Lab B", -100, -20), { a: 1, o: "WELD M1001", n: 1 })] },
    { d: "Chemistry", sh: "chemistry", x: 100, y: 0, r: 60, n: 3, sa: 0, al: 0, p: [
      pt("CHEM M1001", "General Chemistry", 92, 0), pt("CHEM M1002", "Organic Chemistry", 100, 0),
      pt("CHEM M1003", "Chemistry Seminar", 108, 0)] },
  ],
};
// ⚠️ The trailing space is real: the course payload writes "Cypress College " and
// "San Jose City College " that way, and the CPL payload does not.
// ⚠️ "CaÃ±ada College" is the payload's mojibake for Cañada College, kept raw.
// "Delta Continuing Education" and its "… Credit" twin are one college (Sam,
// 2026-12-02); "Epsilon College Credit" has no plain twin and stays its own.
const COLS = ["Alpha College", "Beta Community College ", "Mt. San Gamma College", "Ca\u00c3\u00b1ada College",
              "Delta Continuing Education", "Delta Continuing Education Credit", "Epsilon College Credit"];
const ENTRIES = COLS.length - 1;
const MEM = { colleges: COLS, counts: { identities: 4, members: 6, dropped_no_key: 0, cn_on_multiple_identities: 0 },
  m: { "WELD M1001": [[101, "WELD 1", 0], [102, "WELD 10", 1]],
       "WELD M1002": [[201, "WELD 2", 1]],
       "WELD M10SA": [[501, "WELD 5", 0]],
       "WELD M10SB": [[601, "WELD 6", 1]],
       "CHEM M1001": [[301, "CHEM 1A", 2], [302, "CHEM 1", 3], [303, "CHEM 1E", 6]],
       "CHEM M1002": [[401, "CHEM 12A", 0], [402, "CHEM 12", 2], [403, "CHEM 12C", 5]] } };
MEM.m["WELD M1002"].push([202, "WELD 2D", 4]);
const ATLAS = { _generated_from: "fixture",
  totals: { decision_components: 0, identities_inbrowser: 6, suggestion_groups: 0, member_rows: 6 },
  disciplines: U.islands.map((I) => ({ name: I.d, decisions: 0, ids: 3, members: 3, flagged: 0, reviewed: 0 })),
  detail: {} };

/* ── the exhibit universe: three credentials; one articulated at Alpha, one at
 * Beta and Gamma, one at none. */
const cp = (i, t, x, y, extra) => Object.assign({ i, t, n: 1, x, y, c: [0] }, extra || {});
const EXU = {
  _generated_from: "fixture",
  counts: { identities: 3, members: 3, disciplines: 2, articulated: 2, statewide: 0, statewide_articulated: 0, no_discipline: 0, grouped: 2, singleton: 1 },
  cpl_types: ["Credit By Exam", "Industry Certification"],
  bounds: { x0: -200, x1: 200, y0: -100, y1: 100 },
  islands: [
    { d: "Welding", sh: "welding", x: -100, y: 0, r: 60, n: 2, sa: 0, al: 0, xin: 0, p: [
      cp("CPL-aws-d1-1", "AWS D1.1", -104, 0, { ar: 1 }), cp("CPL-osha-10", "OSHA 10", -96, 0, { ar: 2 })] },
    { d: "Languages", sh: "languages", x: 100, y: 0, r: 60, n: 1, sa: 0, al: 0, xin: 0, p: [
      cp("CPL-ib-lang-a", "IB Language A", 100, 0)] },
  ],
};
const EXM = {
  counts: { identities_with_members: 3, members: 3 },
  m: { "CPL-aws-d1-1": [["AWS D1.1 cert", 0.9, ""]], "CPL-osha-10": [["OSHA 10 card", 0.8, ""]], "CPL-ib-lang-a": [["IB Lang A HL", 0.7, ""]] },
  courses: { "CPL-aws-d1-1": [["WELD M1001", "M-ID", "Welding Practice", "Welding", [["WELD 1", "Welding", ["Alpha College"]]]]],
             "CPL-osha-10": [["WELD M1002", "M-ID", "Welding Safety", "Welding",
               [["WELD 2", "Safety", ["Beta Community College"]], ["WELD 2S", "Safety", ["Mt. San Gamma College"]]]]] },
};

const tpl = fs.readFileSync(path.join(ROOT, "prototype/ccr_atlas_v1.html"), "utf8");
const ujs = fs.readFileSync(path.join(ROOT, "prototype/ccr_universe.js"), "utf8");
const safe = (o) => JSON.stringify(o).replace(/<\//g, "<\\/");
const page = (u, mem, atlas) => tpl.replace("__DATA__", safe(atlas)).replace("__GRAPHJS__", "")
  .replace("__ESLDATA__", "null").replace("__ESLJS__", "")
  .replace("__UNIVDATA__", safe(u)).replace("__UNIVMEM__", safe(mem)).replace("__UNIVJS__", ujs);

function fakeCtx() {
  const noop = () => {};
  return { setTransform: noop, clearRect: noop, fillRect: noop, beginPath: noop, arc: noop, fill: noop, rect: noop,
           closePath: noop, createRadialGradient: () => ({ addColorStop: noop }),
           stroke: noop, moveTo: noop, lineTo: noop, save: noop, restore: noop, setLineDash: noop,
           strokeText: noop, fillText: noop, measureText: (t) => ({ width: String(t).length * 6 }),
           fillStyle: "", strokeStyle: "", lineWidth: 1, font: "", textAlign: "", textBaseline: "", globalAlpha: 1 };
}
function build(html, exu, exm) {
  return new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true,
    url: "https://example.org/prototype/skyview.html",
    beforeParse(window) {
      window.CPL_SKYVIEW_OPENS = "map";
      window.CPL_TEAM_PHRASE = { get: () => "fixture-team-phrase" };   // a carry stages only for a curator
      window.HTMLCanvasElement.prototype.getContext = function () { return fakeCtx(); };
      window.CPL_CCR_EXHIBITS = exu; window.CPL_CCR_EXHIBITS_MEMBERS = exm;
      window.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    },
  });
}
const tick = () => new Promise((r) => setTimeout(r, 0));
const loaded = (d, w) => new Promise((r) => { if (d.readyState === "complete") r(); else w.addEventListener("load", r); });

(async () => {
  const dom = build(page(U, MEM, ATLAS), EXU, EXM);
  const w = dom.window, d = w.document;
  const q = (s) => d.querySelector(s);
  const st = () => w.__ccrUniverseState();
  const col = (list, mode) => w.__ccrCollege(list, mode);
  const route = async (h) => { w.location.hash = h; w.dispatchEvent(new w.HashChangeEvent("hashchange")); await tick(); await tick(); };
  await loaded(d, w); await tick(); await tick();

  // ── the control and the default ─────────────────────────────────────────────
  check("(1) the row carries a College control, a word, reading All colleges",
    !!q("#u-col-sum") && /^College:\s*All colleges/.test(q("#u-col-sum").textContent.trim()), q("#u-col-sum") && q("#u-col-sum").textContent);
  check("(1) …a list of every college to tick, a search that narrows it, and Clear",
    d.querySelectorAll("#u-col-menu input[data-col]").length === ENTRIES && !!q("#u-col-q") && !!q("#u-col-clear") &&
    q("label[for=u-col-q]") !== null);
  const all = st().coursesShown;
  check("(2) ⭐ default All colleges: nothing dimmed, nothing hidden, both islands drawn",
    !col().on && all === 8 && st().islandsShown === 2 &&
    ["WELD M1001", "WELD M1003", "CHEM M1003"].every((id) => col().fades(id) === false), `shown=${all}`);
  check("(3) ⭐ with no college chosen the mode toggle cannot be pressed (disabled and aria-disabled)",
    q("#u-col-iso").disabled === true && q("#u-col-iso").getAttribute("aria-disabled") === "true" &&
    q("#u-col-hl").disabled === true && q("#u-col-hl").getAttribute("aria-pressed") === "true");
  check("(4) ⭐ points with no college are counted, never guessed",
    col().noCollege === 2 && col().withCollege === 6 && col().total === 8, JSON.stringify(col()));

  // ── Highlight ───────────────────────────────────────────────────────────────
  const box = d.querySelector('#u-col-menu input[data-col="0"]');
  box.click(); await tick();
  check("(5) ticking a college turns the filter on in Highlight, and the toggle arms",
    col().on && col().mode === "highlight" && col().hit === 3 && q("#u-col-iso").disabled === false &&
    q("#u-col-hl").getAttribute("aria-pressed") === "true", JSON.stringify([col().sel, col().hit]));
  check("(6) ⭐ Highlight keeps the whole field: every point still passes, both islands drawn",
    st().coursesShown === all && st().islandsShown === 2, `shown=${st().coursesShown}`);
  check("(7) ⭐ …the chosen college's points carry the ring and stay full strength; the rest fade",
    col().rings("WELD M1001") && col().rings("CHEM M1002") && !col().fades("WELD M1001") &&
    col().fades("WELD M1002") && !col().rings("WELD M1002"));
  check("(8) ⭐ a point with no college fades in Highlight and is never ringed",
    col().fades("WELD M1003") && !col().rings("WELD M1003"));
  check("(9) Highlight goes through the dimmed path, never the search's hits", st().hits === 0, `hits=${st().hits}`);
  check("(10) the row says N of M points (college), and the word names it",
    /3 of 8 points \(Alpha College\)/.test(q("#u-col-count").textContent) && !q("#u-col-count").hidden &&
    /Alpha College/.test(q("#u-col-word").textContent), q("#u-col-count").textContent);
  check("(10) the hint counts the points that carry no college", /2 points carry no college/.test(q("#u-hint").textContent), q("#u-hint").textContent);

  // ── Isolate ─────────────────────────────────────────────────────────────────
  const sigBefore = st().coursesShown;
  q("#u-col-iso").click(); await tick();
  check("(11) ⭐ Isolate draws only the chosen college's points — showSig carries it, so the count moves",
    col().mode === "isolate" && st().coursesShown === 3 && sigBefore === 8 && st().islandsShown === 2,
    `shown=${st().coursesShown} islands=${st().islandsShown}`);
  check("(12) ⭐ Isolate hides a point with no college", !col().fades("WELD M1003") &&
    w.__ccrUniverseState().creditCounts.shown === 3);
  col(["Mt. San Gamma College"], "isolate"); await tick();
  check("(13) ⭐ …and a discipline with none of the college's points leaves the map (islandPass follows)",
    st().coursesShown === 2 && st().islandsShown === 1, `shown=${st().coursesShown} islands=${st().islandsShown}`);

  // ── multi-select unions ─────────────────────────────────────────────────────
  col(["Alpha College", "Beta Community College"], "isolate"); await tick();
  check("(14) ⭐ two colleges union: every point either one teaches",
    col().hit === 5 && st().coursesShown === 5 && col().sel.length === 2, JSON.stringify([col().hit, st().coursesShown]));

  // ── the card ────────────────────────────────────────────────────────────────
  col(["Alpha College"], "highlight"); await tick();
  const sug = w.__ccrSuggest("Welding Practice", 20).find((x) => x.kind === "course");
  w.__ccrGoSuggestion(sug); await tick();
  check("(15) the card says how many of the identity's courses are the college's",
    /1 of 2 courses here are Alpha College’s/.test(q("#u-detail").textContent), q("#u-detail").textContent.slice(0, 300));

  // ── member stars under a lit identity ───────────────────────────────────────
  const nd = U.islands[0].p[0];
  w.__ccrUniverseFly(nd.x, nd.y, 3); await tick();
  const ringAll = st().memberPoints;
  col(["Alpha College"], "isolate"); await tick();
  w.__ccrUniverseFly(nd.x, nd.y, 3); await tick();
  check("(16) ⭐ under an open identity, Highlight keeps every member star; Isolate keeps the chosen college's only",
    ringAll === 2 && st().memberPoints === 1, `highlight=${ringAll} isolate=${st().memberPoints}`);
  w.__ccrClearSelection && w.__ccrClearSelection(); await tick();

  // ── the URL ─────────────────────────────────────────────────────────────────
  check("(17) ⭐ the hash carries the colleges as slugs and the mode", /\?college=alpha-college&mode=isolate$/.test(String(w.location.hash)), w.location.hash);
  col(["Alpha College", "Mt. San Gamma College"], "highlight"); await tick();
  check("(18) Highlight is the default, so its mode is left out of the hash",
    /\?college=alpha-college,mt-san-gamma-college$/.test(String(w.location.hash)), w.location.hash);
  const hl = w.history.length;
  col(["Alpha College"]); col(["Beta Community College"]); col(["Alpha College"]); await tick();
  check("(19) no history entry per tick", w.history.length === hl, `${hl} -> ${w.history.length}`);
  col([]); await tick();
  check("(20) Clear: no query, mode back to Highlight, toggle disabled again",
    !/\?/.test(String(w.location.hash)) && col().mode === "highlight" && q("#u-col-iso").disabled === true, w.location.hash);

  await route("#map?college=beta-community-college,alpha-college&mode=isolate");
  check("(21) ⭐ a typed hash is read: two colleges, Isolate",
    col().sel.join("|") === "Alpha College|Beta Community College" && col().mode === "isolate" && st().coursesShown === 5,
    JSON.stringify([col().sel, col().mode, st().coursesShown]));
  check("(21) …and the control paints what the hash said",
    d.querySelector('#u-col-menu input[data-col="0"]').checked && d.querySelector('#u-col-menu input[data-col="1"]').checked &&
    q("#u-col-iso").getAttribute("aria-pressed") === "true");
  await route("#map?college=alpha-college,nowhere-college");
  check("(22) ⭐ a bad slug is ignored with a hint, and leaves the address",
    col().sel.join("|") === "Alpha College" && col().ignored.join() === "nowhere-college" &&
    /nowhere-college/.test(q("#u-hint").textContent) && !/nowhere/.test(String(w.location.hash)),
    JSON.stringify([col().sel, col().ignored, w.location.hash]));


  // ── Isolate keeps the drop targets while a course is carried ────────────────
  // Sam's ruling via COBIx (#4099): Chabot's MUSL 2A onto MUSI M1532, which no
  // Chabot course is in. Here: Alpha's stand-alone WELD M10SA onto WELD M1002.
  await route("#map");
  col(["Alpha College"], "isolate"); await tick();
  const PU = w.CPL_CCR_UNIVERSE;
  const NODE = (id) => { for (const I of PU.islands) for (const p of I.p) if (p.i === id) return p; return null; };
  const K = 3, CX = 480, CY = 300;
  const cvs = () => q("#u-cvs");
  const pointer = (type, x, y) => cvs().dispatchEvent(new w.MouseEvent(type, { clientX: x, clientY: y, bubbles: true, button: 0 }));
  w.__ccrUniverseFly(NODE("WELD M10SA").x, NODE("WELD M10SA").y, K); await tick();
  const scr = (id) => { const p = NODE(id); return [(p.x + st().view.x) * K + CX, (p.y + st().view.y) * K + CY]; };
  const [tx, ty] = scr("WELD M1002");
  const pk = w.__ccrPickAt(tx, ty, true);
  check("(30) ⭐ Isolate, not carrying: an identity no chosen college teaches is neither drawn nor pickable",
    col().shown("WELD M1002") === false && !(pk && pk.nd === "WELD M1002"), JSON.stringify(pk));
  const before = { shown: st().coursesShown, islands: st().islandsShown, word: q("#u-show-word").textContent, sig: col().sig, hit: col().hit };
  const moves0 = st().moves.length;
  const [sx, sy] = scr("WELD M10SA");
  w.__ccrSetMode("move");                              // SkyView opens on Pan (Sam, 2026-12-23)
  pointer("pointerdown", sx, sy); pointer("pointermove", sx + 12, sy + 2); await tick();
  check("(31) dragging the stand-alone carries its course", st().carrying === "WELD 5", String(st().carrying));
  check("(32) ⭐ carrying: the identity is drawn (faded) and pickable",
    col().shown("WELD M1002") === true && col().fades("WELD M1002") === false, String(col().shown("WELD M1002")));
  check("(33) ⭐ …a stand-alone of another college stays hidden", col().shown("WELD M10SB") === false);
  check("(34) ⭐ the ghosts are never counted: islandPass, the islands, Show and the college hit read the same, while the signature moves",
    st().coursesShown === before.shown && st().islandsShown === before.islands && q("#u-show-word").textContent === before.word &&
    col().hit === before.hit && col().sig !== before.sig,
    JSON.stringify([before, st().coursesShown, st().islandsShown, col().sig]));
  pointer("pointermove", tx, ty); await tick();
  check("(35) the carry names the faded identity as its drop target", st().dropTarget === "WELD M1002", String(st().dropTarget));
  pointer("pointerup", tx, ty); await tick();
  check("(36) ⭐ the drop STAGES the move instead of parking it",
    st().moves.length === moves0 + 1 && !/left where you dropped/i.test(q("#u-hint").textContent),
    `${moves0} -> ${st().moves.length}: ${q("#u-hint").textContent.slice(0, 120)}`);
  check("(37) the carry over, the ghosts go", st().carrying === null && col().shown("WELD M1002") === false && col().sig === before.sig);

  // ── the mojibake name (Cañada) ──────────────────────────────────────────────
  await route("#map?college=canada-college");
  check("(38) ⭐ ?college=canada-college selects Cañada and labels it Cañada College",
    col().sel.join() === "Cañada College" && q("#u-col-word").textContent === "Cañada College" &&
    [...d.querySelectorAll("#u-col-menu label span")].some((x) => x.textContent === "Cañada College") &&
    ![...d.querySelectorAll("#u-col-menu label span")].some((x) => /Ã/.test(x.textContent)), col().sel.join());
  check("(39) …and its count is the raw label's count", col().hit === col().pointsOfRaw("CaÃ±ada College").length && col().hit === 1, String(col().hit));
  await route("#map?college=ca-ada-college");
  check("(40) the old ca-ada-college slug still works, and the URL rewrites to canada-college",
    col().sel.join() === "Cañada College" && /\?college=canada-college$/.test(String(w.location.hash)), w.location.hash);

  // ── one college, two labels ─────────────────────────────────────────────────
  const groups = col().groups;
  const delta = groups.filter((g) => /^Delta/.test(g.name));
  check("(41) ⭐ one picker entry for \"X\" and \"X Credit\", named without Credit",
    delta.length === 1 && delta[0].name === "Delta Continuing Education" && delta[0].raw.length === 2 &&
    [...d.querySelectorAll("#u-col-menu label span")].filter((x) => /^Delta/.test(x.textContent)).length === 1, JSON.stringify(delta));
  check("(42) no other college is merged: a \"Credit\" label with no plain twin keeps its own entry",
    groups.length === ENTRIES && groups.filter((g) => g.raw.length > 1).length === 1 &&
    groups.some((g) => g.name === "Epsilon College Credit") && col().key("Epsilon College Credit", COLS) === "epsilon college credit");
  col(["Delta Continuing Education"]); await tick();
  const sum = new Set(col().pointsOfRaw("Delta Continuing Education").concat(col().pointsOfRaw("Delta Continuing Education Credit"))).size;
  check("(43) ⭐ the Highlight count covers both labels", col().hit === sum && sum === 2 &&
    col().pointsOfRaw("Delta Continuing Education").length === 1 && col().pointsOfRaw("Delta Continuing Education Credit").length === 1, `${col().hit} vs ${sum}`);
  await route("#map?college=delta-continuing-education-credit");
  check("(44) the old -credit slug resolves to the merged entry and the URL rewrites to its slug",
    col().sel.join() === "Delta Continuing Education" && /\?college=delta-continuing-education$/.test(String(w.location.hash)), w.location.hash);
  await route("#map");

  // ── the CPL face ────────────────────────────────────────────────────────────
  await route("#skyview/cpl?college=beta-community-college&mode=isolate");
  await tick();
  check("(23) ⭐ #skyview/cpl reads the query too, on the exhibit universe's own index",
    st().universe === "cpl" && col().sel.join() === "Beta Community College" && col().mode === "isolate" &&
    col().hit === 1 && st().coursesShown === 1, JSON.stringify([st().universe, col().sel, col().hit, st().coursesShown]));
  check("(24) ⭐ the CPL face counts its credentials with no college, never guessed",
    col().withCollege === 2 && col().noCollege === 1 && col().total === 3, JSON.stringify(col()));
  check("(25) the hash keeps the face and the query", /^#skyview\/cpl\?college=beta-community-college&mode=isolate$/.test(String(w.location.hash)), w.location.hash);
  const hc = w.history.length;
  col(["Alpha College"]); col(["Mt. San Gamma College"]); await tick();
  check("(26) no history entry per tick on the CPL face either", w.history.length === hc, `${hc} -> ${w.history.length}`);
  check("(27) the coverage line keeps whole-universe counts and says it is filtered",
    /whole-universe counts; the map is filtered to Mt\. San Gamma College/.test(q("#u-face-line").textContent), q("#u-face-line").textContent);

  // ── the real payloads: the page's index against an independent count ───────
  const realU = path.join(ROOT, "prototype/ccr_universe.json"), realM = path.join(ROOT, "prototype/ccr_universe_members.json");
  const realXU = path.join(ROOT, "prototype/ccr_cpl_universe.json"), realXM = path.join(ROOT, "prototype/ccr_cpl_universe_members.json");
  if (fs.existsSync(realU) && fs.existsSync(realM)) {
    const RU = JSON.parse(fs.readFileSync(realU, "utf8")), RM = JSON.parse(fs.readFileSync(realM, "utf8"));
    const pts = new Set(); RU.islands.forEach((I) => I.p.forEach((p) => pts.add(p.i)));
    let withC = 0;
    pts.forEach((id) => { if ((RM.m[id] || []).some((r) => r[2] != null && RM.colleges[r[2]] != null)) withC++; });
    let RXU = null, RXM = null, xWith = 0, xTotal = 0;
    if (fs.existsSync(realXU) && fs.existsSync(realXM)) {
      RXU = JSON.parse(fs.readFileSync(realXU, "utf8")); RXM = JSON.parse(fs.readFileSync(realXM, "utf8"));
      const names = new Set(RM.colleges.map((s) => String(s).trim()));
      RXU.islands.forEach((I) => I.p.forEach((p) => {
        xTotal++;
        if ((RXM.courses[p.i] || []).some((c) => (c[4] || []).some((l) => (l[2] || []).some((n) => names.has(String(n).trim()))))) xWith++;
      }));
    }
    const rdom = build(page(RU, RM, ATLAS), RXU, RXM);
    const rw = rdom.window;
    await loaded(rw.document, rw); await tick(); await tick();
    const rc = rw.__ccrCollege();
    console.log(`  real courses: ${rc.withCollege} of ${rc.total} points carry a college, ${rc.noCollege} none; ${rc.names} colleges`);
    check("(28) ⭐ real data: the page's college index matches an independent count of ccr_universe_members.json",
      rc.withCollege === withC && rc.total === pts.size && rc.noCollege === pts.size - withC && rc.names === RM.colleges.length && withC > 0,
      `page ${rc.withCollege}/${rc.total} vs file ${withC}/${pts.size}`);
    const rg = rc.groups;
    /* A college written with and without a trailing space is one name; the course list additions carry the plain one. */
    const plain = (l) => new Set(l.map((s) => String(s).trim())).size;
    const merged = rg.filter((g) => plain(g.raw) > 1).map((g) => g.name).sort();
    check("(45) ⭐ real data: exactly the two continuing education pairs merge, and Calbright College Credit stays its own",
      merged.join("|") === "North Orange Continuing Education|San Diego College of Continuing Education" &&
      rg.length === plain(RM.colleges) - 2 && rg.some((g) => g.name === "Calbright College Credit"), merged.join("|"));
    check("(46) real data: no picker name carries mojibake", !rg.some((g) => /[ÃÂ]/.test(g.name)) && rg.some((g) => g.name === "Cañada College"));
    if (RXU) {
      rw.__ccrSetUniverse("cpl"); await tick(); await tick();
      const xc = rw.__ccrCollege();
      console.log(`  real CPL: ${xc.withCollege} of ${xc.total} credentials carry a college, ${xc.noCollege} none`);
      check("(29) ⭐ real data: the CPL face's index matches an independent count of ccr_cpl_universe_members.json",
        xc.withCollege === xWith && xc.total === xTotal && xWith > 0, `page ${xc.withCollege}/${xc.total} vs file ${xWith}/${xTotal}`);
      /* The two names the course payload writes with a trailing space. */
      const cy = rw.__ccrCollege(["Cypress College"]).hit, sj = rw.__ccrCollege(["San Jose City College"]).hit;
      const both = rw.__ccrCollege(["Cypress College", "San Jose City College"]);
      check("(47) ⭐ real data: Cypress College and San Jose City College are both selectable on the CPL face",
        both.sel.length === 2 && cy > 0 && sj > 0, `cypress ${cy}, san jose ${sj}`);
    }
    rw.close();
  } else {
    check("(28) the real payloads are present", false, "prototype/ccr_universe*.json missing");
  }

  w.close();
  let pass = 0;
  for (const [n, ok, why] of results) {
    console.log((ok ? "PASS" : "FAIL") + "  " + n + (ok || why === undefined ? "" : "  — " + why));
    if (ok) pass++;
  }
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
})();
