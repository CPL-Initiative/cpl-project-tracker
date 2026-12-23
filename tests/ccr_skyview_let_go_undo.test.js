// SkyView — a drag repositions, a carry can be let go, and a drop can be undone.
//
// Sam, 2026-12-23: "often when I mean to reposition I end up grabbing a course
// and dragging it somewhere unintended and there's no easy way to let go or undo."
//
// THE FAILURE MODES: a plain drag that picks a course up; a carry the reader
// cannot end; an undo that leaves the course somewhere it never was. The undo is
// checked against the state before the drop, never against its own message.
//
// Run from repo root: `node tests/ccr_skyview_let_go_undo.test.js`.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.dirname(__dirname);
const results = [];
const check = (name, cond, why) => results.push([name, !!cond, why]);
const done = () => {
  let pass = 0;
  for (const [n, ok, why] of results) {
    console.log((ok ? "PASS" : "FAIL") + "  " + n + (!ok && why ? "  — " + why : ""));
    if (ok) pass++;
  }
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
};

// ── fixture: one discipline, two clustered identities and one stand-alone ────
// The stand-alone is what exercises the click exit (its own node is `fromNode`);
// the clustered pair is what exercises the merge and the queue.
const U = {
  _generated_from: "fixture",
  counts: { identities: 2, stand_alone: 1, points: 3, orbiting: 1, orbiting_cross: 0, rim: 0, disciplines: 1,
            member_rows: 7, member_rows_all_identities: 7, described_courses: 0 },
  why_bits: { subject: 1, subj4: 2, title: 4, top: 8, units: 16, credit: 32 },
  bounds: { x0: -200, x1: 200, y0: -200, y1: 200 },
  islands: [
    { d: "Welding", sh: "welding", x: 0, y: 0, r: 90, n: 3, sa: 1, al: 0, p: [
      { i: "WELD M1109", x: 0,  y: 0,  t: "Introduction to Welding",               n: 5, s: 0, f: 0, r: 0, u: 2 },
      { i: "WELD M1106", x: 60, y: 0,  t: "Introduction to the Welding Processes", n: 1, s: 0, f: 0, r: 0, u: 3 },
      { i: "WELD M11ZZ", x: -60, y: 0, t: "Welding Safety",                        n: 1, s: 0, f: 0, r: 0, u: 1,
        a: 1, o: "WELD M1109", q: 0.5 },
    ] },
  ],
};
const MEM = {
  colleges: ["American River College", "Barstow Community College", "Chabot College", "Glendale Community College"],
  counts: { identities: 3, members: 7, dropped_no_key: 0, cn_on_multiple_identities: 0 },
  m: {
    "WELD M1109": [[300, "WELD 300", 0], [50, "WELD 50A", 1], [70, "WELD 70", 2], [117, "WELD 117", 3], [205, "WELD 205", 0]],
    "WELD M1106": [[901, "WELD 901", 1]],
    "WELD M11ZZ": [[402, "WELD 402", 2]],
  },
};
const ATLAS = { _generated_from: "fixture", totals: { decision_components: 0, identities_inbrowser: 3,
                suggestion_groups: 0, member_rows: 7 },
                disciplines: [{ name: "Welding", decisions: 0, ids: 3, members: 7, flagged: 0, reviewed: 0 }], detail: {} };

const tpl = fs.readFileSync(path.join(ROOT, "prototype/ccr_atlas_v1.html"), "utf8");
const ujs = fs.readFileSync(path.join(ROOT, "prototype/ccr_universe.js"), "utf8");
const safe = (o) => JSON.stringify(o).replace(/<\//g, "<\\/");
const html = tpl.replace("__DATA__", safe(ATLAS)).replace("__GRAPHJS__", "")
  .replace("__ESLDATA__", "null").replace("__ESLJS__", "")
  .replace("__UNIVDATA__", safe(U)).replace("__UNIVMEM__", safe(MEM)).replace("__UNIVJS__", ujs);

/* The fake context records ARC radii, because "drawn as a circle rather than a
 * star" is the shape half of the queue's mark and starPath() is the only other
 * thing on this canvas that draws a member. */
const canvasLog = { arcs: [] };
function fakeCtx() {
  const noop = () => {};
  const c = { setTransform: noop, clearRect: noop, fillRect: noop, beginPath: noop,
           arc: (x, y, r) => { canvasLog.arcs.push(r); }, fill: noop,
           closePath: noop, createRadialGradient: () => ({ addColorStop: noop }),
           moveTo: noop, lineTo: noop, restore() { c._dash = false; }, save: noop,
           setLineDash(dd) { c._dash = Array.isArray(dd) && dd.length > 0; },
           stroke: noop, clip: noop,
           strokeText: noop, fillText: noop, measureText: (t) => ({ width: String(t).length * 6 }),
           fillStyle: "", strokeStyle: "", lineWidth: 1, font: "", textAlign: "", textBaseline: "", _dash: false };
  return c;
}
const dom = new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true,
  url: "https://example.org/prototype/skyview.html",
  beforeParse(window) {
    /* THE STAGE RUNG (Sam, 2026-09-18: "To position courses to merge needs at
     * least team code auth to do"). Staging is gated on curationRung() >= 1,
     * so a fixture that drags a course has to say who is dragging. The real
     * page loads team_phrase.js; jsdom does not fetch external scripts, so the
     * rung is declared here instead — deliberately, because a gate that failed
     * open when its module is missing would be no gate at all. */
    window.CPL_TEAM_PHRASE = { get: () => "fixture-team-phrase" };
    window.CPL_SKYVIEW_OPENS = "map";   // the flat map: this suite measures distances, and the sphere has its own suite
    window.HTMLCanvasElement.prototype.getContext = function () { return fakeCtx(); };
    window.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  },
});
const w = dom.window, d = w.document;
const q = (s) => d.querySelector(s);
const st = () => w.__ccrUniverseState();
const hint = () => (q("#u-hint") ? q("#u-hint").textContent : "");
const pointer = (type, x, y) => q("#u-cvs").dispatchEvent(
  new w.MouseEvent(type, { clientX: x, clientY: y, bubbles: true, button: 0 }));
const tick = () => new Promise((r) => setTimeout(r, 0));
const CX = 480, CY = 300;

(async () => {
  await new Promise((r) => { if (d.readyState === "complete") r(); else w.addEventListener("load", r); });
  await tick();
  const PU = w.CPL_CCR_UNIVERSE;
  const NODE = (id) => { for (const I of PU.islands) for (const p of I.p) if (p.i === id) return p; return null; };
  const AT = (id) => { const p = NODE(id); return [p.x, p.y]; };
  const K = 3;
  const scr = (id) => { const p = NODE(id); return [(p.x + st().view.x) * K + CX, (p.y + st().view.y) * K + CY]; };

  w.__ccrUniverse({ solo: true });
  await tick();

  const key = (k, o, on) => (on || d.body).dispatchEvent(new w.KeyboardEvent("keydown", Object.assign({ key: k, bubbles: true, cancelable: true }, o || {})));
  const fly = async (id) => { w.__ccrUniverseFly(AT(id)[0], AT(id)[1], K); await tick(); return scr(id); };
  const snap = () => JSON.stringify([st().moves.map((m) => [m.cn, m.to]), st().parked, st().carrying]);
  const undoShown = () => !q("#u-undo").hidden;
  const CLEAN = snap();

  // ══ 1. A PLAIN DRAG MOVES THE VIEW ════════════════════════════════════════
  let [x, y] = await fly("WELD M11ZZ");
  const v0 = st().view.x;
  check("(1) SkyView opens on Pan, and Undo is hidden while there is nothing to undo", st().mode === "pan" && !undoShown());
  pointer("pointerdown", x, y); pointer("pointermove", x + 60, y + 20);
  check("(2) ⭐ a drag that starts on a course carries nothing", st().carrying === null, String(st().carrying));
  pointer("pointerup", x + 60, y + 20);
  check("(3) …it moves the view, and leaves no step to undo", st().view.x !== v0 && snap() === CLEAN && !undoShown(), snap());

  // ══ 2. LETTING GO ═════════════════════════════════════════════════════════
  w.__ccrSetMode("move");
  const pick = async (dx) => { [x, y] = await fly("WELD M11ZZ"); pointer("pointerdown", x, y); pointer("pointermove", x + dx, y + dx); };
  await pick(20);
  check("(4) Move picks the course up, and the hint names Esc", st().carrying === "WELD 402" && /Esc/.test(hint()), hint());
  key("Escape");
  check("(5) ⭐ Esc lets go: nothing carried, staged or left behind", snap() === CLEAN && /Let go/.test(hint()), snap());
  pointer("pointerup", x + 90, y + 90);
  check("(6) …and releasing the button afterward still does nothing", snap() === CLEAN, snap());
  await pick(20);
  pointer("pointercancel", x + 20, y + 20);
  check("(7) a drag the system takes away is let go", snap() === CLEAN, snap());
  [x, y] = await fly("WELD M1109");
  pointer("pointerdown", x, y); pointer("pointerup", x, y); await tick();
  const mv = q("#u-detail ul.mlist > li .mv");
  mv.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, button: 0 }));
  const fromPanel = st().carrying;
  key("Escape", {}, q("#u-detail"));
  check("(8) ⭐ Esc ends a carry begun from the panel, where the focus is", fromPanel !== null && snap() === CLEAN, `${fromPanel} / ${snap()}`);

  // ══ 3. UNDO ═══════════════════════════════════════════════════════════════
  const drop = async (to) => { await pick(10); const [a, b] = to ? scr(to) : [x + 10, y + 130]; pointer("pointermove", a, b); pointer("pointerup", a, b); await tick(); };
  await drop(null);
  check("(9) a course left on open ground can be undone from the bar and the hint",
    st().parked.length === 1 && undoShown() && !!q("#u-hint [data-u-undo]"), snap());
  q("#u-hint [data-u-undo]").click();
  check("(10) ⭐ the word in the hint puts it back", snap() === CLEAN && !undoShown(), snap());
  await drop("WELD M1106");
  check("(11) a staged course leaves a step", st().moves.length === 1 && undoShown(), snap());
  const first = snap();
  q("#u-undo").click();
  check("(12) ⭐ the Undo button unstages it", snap() === CLEAN, snap());
  await drop("WELD M1106");
  const inp = d.createElement("input"); d.body.appendChild(inp);
  key("z", { ctrlKey: true }, inp);
  check("(13) Ctrl+Z inside a text box is the text's own", snap() === first, snap());
  key("z", { ctrlKey: true });
  check("(14) ⭐ Ctrl+Z on the page undoes the drop", snap() === CLEAN, snap());

  // Two drops of one course: each Undo goes back one drop, not to the start.
  await drop(null);
  const parked = snap();
  const px = x + 10, py = y + 130;                       // where it was left: the view has not moved since
  const there = w.__ccrPickAt(px, py), home = w.__ccrPickAt(x, y);
  check("(14b) ⭐ a stand-alone's dot is where it was left, and no longer at home (Sam, 2026-09-09)",
    there && there.nd === "WELD M11ZZ" && !(home && home.nd === "WELD M11ZZ"), JSON.stringify([there, home]));
  pointer("pointerdown", px, py); pointer("pointermove", px + 10, py + 10);
  const again = st().carrying;
  { const [a, b] = scr("WELD M1109"); pointer("pointermove", a, b); pointer("pointerup", a, b); await tick(); }
  check("(15) a course left on open ground can still be merged", again === "WELD 402" && st().moves.length === 1 && st().moves[0].to === "WELD M1109", `${again} / ${snap()}`);
  key("z", { ctrlKey: true });
  check("(16) ⭐ one Undo returns it to the open ground, not to the start", snap() === parked, `${snap()} vs ${parked}`);
  key("z", { metaKey: true });
  const back = w.__ccrPickAt(x, y);
  check("(17) …and the next one to where it began", snap() === CLEAN && !undoShown() && back && back.nd === "WELD M11ZZ", snap());
  key("z", { ctrlKey: true });
  check("(18) Undo with no steps does nothing", snap() === CLEAN, snap());

  // Put back settles the course, so an older step may not bring the move back.
  await drop("WELD M1106");
  [x, y] = await fly("WELD M11ZZ");
  pointer("pointerdown", x, y); pointer("pointerup", x, y); await tick();
  const put = q("#u-detail [data-putback]");
  if (put) put.click();
  check("(19) ⭐ Put back drops the step it settles", !!put && st().moves.length === 0 && !undoShown(), snap());

  done();
})().catch((e) => { console.error(e); process.exit(1); });
