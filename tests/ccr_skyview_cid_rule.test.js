// SkyView — C-ID and CCN courses are not mapped to M-IDs (S766).
//
// applyMove() and canMove() never read the target's system, and member rows
// carried no C-ID flag, so a course that carries a C-ID could be staged into
// an M-ID, and 234 live C-ID courses already sit inside M-ID points. The rule:
// a course with a C-ID never stages into an M-ID (nd.s 0), and it says so out
// loud; a course WITHOUT a C-ID may fold into a C-ID or CCN group, and the hint
// says that direction is fine. The flag rides in prototype/ccr_universe_cid.json
// (kb/_build_ccr_universe.py --cid-only), an EXACT join of the members payload
// to kb/reference/cid_articulations.json.
//
// Real payloads, because the examples are real: Norco KIN 36 carries PH 100
// and sits in KINE M1417; Chabot MUSL 2A carries MUS 120 and MUS 125 and is the
// stand-alone MUSI M12AM.
//
// Run from repo root: `node tests/ccr_skyview_cid_rule.test.js`.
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

const P = (f) => path.join(ROOT, "prototype", f);
const RU = JSON.parse(fs.readFileSync(P("ccr_universe.json"), "utf8"));
const RM = JSON.parse(fs.readFileSync(P("ccr_universe_members.json"), "utf8"));
const CID = JSON.parse(fs.readFileSync(P("ccr_universe_cid.json"), "utf8"));
const ATLAS = { _generated_from: "fixture", totals: { decision_components: 0, identities_inbrowser: 0,
                suggestion_groups: 0, member_rows: 0 }, disciplines: [], detail: {} };

// ── the sidecar, read independently of the page ──────────────────────────────
const sysOf = {};
RU.islands.forEach((I) => I.p.forEach((p) => { sysOf[p.i] = p.s; }));
const inMid = new Set(), midPts = new Set();
Object.keys(RM.m).forEach((id) => {
  if (sysOf[id] !== 0) return;
  RM.m[id].forEach((r) => { if (CID.cid[String(r[0])]) { inMid.add(r[0]); midPts.add(id); } });
});
console.log(`  sidecar: ${Object.keys(CID.cid).length} control numbers carry a C-ID; ` +
            `${inMid.size} of them sit in ${midPts.size} M-ID points`);
check("(1) ⭐ the sidecar names the live C-ID courses that sit inside M-ID points (234 at build)",
  inMid.size >= 230 && midPts.size >= 170, `${inMid.size} courses in ${midPts.size} points`);
check("(2) the sidecar is stamped with the members payload it was joined to",
  CID._generated_from === RM._generated_from, `${CID._generated_from} vs ${RM._generated_from}`);
check("(3) KIN 36 carries PH 100 and not the archived PHS 100",
  JSON.stringify(CID.cid["519908"]) === JSON.stringify(["PH 100"]), JSON.stringify(CID.cid["519908"]));

const tpl = fs.readFileSync(P("ccr_atlas_v1.html"), "utf8");
const ujs = fs.readFileSync(P("ccr_universe.js"), "utf8");
const safe = (o) => JSON.stringify(o).replace(/<\//g, "<\\/");
const html = tpl.replace("__DATA__", safe(ATLAS)).replace("__GRAPHJS__", "")
  .replace("__ESLDATA__", "null").replace("__ESLJS__", "")
  .replace("__UNIVDATA__", safe(RU)).replace("__UNIVMEM__", safe(RM)).replace("__UNIVJS__", ujs);
const dom = new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true,
  url: "https://example.org/prototype/skyview.html",
  beforeParse(window) {
    window.CPL_TEAM_PHRASE = { get: () => "fixture-team-phrase" };
    window.CPL_SKYVIEW_OPENS = "map";
    window.CPL_CCR_UNIVERSE_CID = CID;
    const noop = () => {};
    window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {
      get: (t, k) => (k === "measureText" ? (s) => ({ width: String(s).length * 6 }) :
                      k === "createRadialGradient" ? () => ({ addColorStop: noop }) : (k in t ? t[k] : noop)),
      set: (t, k, v) => { t[k] = v; return true; } });
    window.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  },
});
const w = dom.window, d = w.document;
const q = (s) => d.querySelector(s);
const st = () => w.__ccrUniverseState();
const text = (sel) => (q(sel) ? q(sel).textContent : "");
const tick = () => new Promise((r) => setTimeout(r, 0));
const NODE = (id) => { for (const I of RU.islands) for (const p of I.p) if (p.i === id) return { isl: I, nd: p }; return null; };

(async () => {
  await new Promise((r) => { if (d.readyState === "complete") r(); else w.addEventListener("load", r); });
  await tick();
  w.__ccrUniverse({ solo: true });
  await tick();
  const PU = w.CPL_CCR_UNIVERSE;
  const live = (id) => { for (const I of PU.islands) for (const p of I.p) if (p.i === id) return { isl: I, nd: p }; return null; };

  check("(4) the page reads the sidecar", st().cidState === "ok" && JSON.stringify(st().cidOf("CCC000519908")) === '["PH 100"]',
    st().cidState);

  // ── KIN 36 is refused onto any M-ID ────────────────────────────────────────
  const mids = ["KINE M1417", "MUSI M1532"];
  const kin = PU.islands.find((I) => I.d === "Kinesiology");
  if (kin) kin.p.filter((p) => p.s === 0 && !p.a && p.i !== "KINE M1417").slice(0, 3).forEach((p) => mids.push(p.i));
  let refusedAll = true, lastHint = "";
  mids.forEach((id) => {
    w.__ccrApplyMove("CCC000519908", id);
    lastHint = text("#u-hint");
    if (st().moves.length !== 0 || !/KIN 36 carries C-ID PH 100; C-ID and CCN courses are not mapped to M-IDs\. Open PH 100\./.test(lastHint))
      refusedAll = false;
  });
  check(`(5) ⭐ KIN 36 is refused onto every M-ID tried (${mids.length}), out loud, and nothing is staged`,
    refusedAll && st().moves.length === 0, lastHint);
  check("(6) the refusal offers to open PH 100", !!q('#u-hint [data-hint-go="PH 100"]'));
  q('#u-hint [data-hint-go="PH 100"]').click();
  await tick();
  check("(7) Open PH 100 opens the C-ID group", st().sel === "PH 100", String(st().sel));

  // ── a course without a C-ID may fold into a C-ID group ─────────────────────
  let free = null;
  for (const id of Object.keys(RM.m)) {
    if (sysOf[id] !== 0) continue;
    for (const r of RM.m[id]) {
      const cn = "CCC" + String(r[0]).padStart(9, "0");
      if (!CID.cid[String(r[0])] && st().canMove(cn).ok) { free = { cn, code: r[1] }; break; }
    }
    if (free) break;
  }
  w.__ccrApplyMove(free.cn, "PH 100");
  check("(8) ⭐ a course without a C-ID is allowed onto a C-ID identity",
    st().moves.length === 1 && st().moves[0].cn === free.cn && st().moves[0].to === "PH 100", JSON.stringify(st().moves));
  check("(9) …and the hint says that direction is fine",
    /A course without a C-ID may fold into a C-ID or CCN group; that direction is fine\./.test(text("#u-hint")), text("#u-hint"));

  // ── the chip ───────────────────────────────────────────────────────────────
  const musl = live("MUSI M12AM");
  w.__ccrGoSuggestion({ kind: "course", isl: musl.isl, nd: musl.nd, label: "x" });
  await tick();
  const det = text("#u-detail");
  check("(10) ⭐ MUSL 2A's chip names its two C-IDs", /C-ID MUS 120, MUS 125/.test(det), det.slice(0, 400));
  check("(11) its card says a C-ID course does not belong in an M-ID, and offers no move",
    /carries a C-ID; does not belong in an M-ID/.test(det) && !q("#u-accept"), det.slice(0, 400));
  const kine = live("KINE M1417");
  w.__ccrGoSuggestion({ kind: "course", isl: kine.isl, nd: kine.nd, label: "x" });
  await tick();
  const row = Array.from(d.querySelectorAll("#u-detail ul.mlist > li")).find((li) => li.dataset.cn === "CCC000519908");
  check("(12) inside KINE M1417, KIN 36's row carries the chip and the line",
    !!row && /C-ID PH 100/.test(row.textContent) && /does not belong in an M-ID/.test(row.textContent),
    row ? row.textContent : "no KIN 36 row (filtered or capped)");

  // ── Isolate: the drop ghosts for a C-ID course are C-ID/CCN groups only ────
  // Berkeley City College teaches nothing in Kinesiology, so under Isolate every
  // Kinesiology point is hidden and only the carry's drop ghosts can be picked.
  w.__ccrCollege(["Berkeley City College"], "isolate");
  await tick();
  const K = 6, CX = 480, CY = 300;
  const ghostTest = (p) => {
    w.__ccrUniverseFly(p.x + (kine.isl.dx || 0), p.y + (kine.isl.dy || 0), K);
    const h = w.__ccrPickAt(CX, CY, true);
    return h && h.nd;
  };
  const cidGhost = kine.isl.p.find((p) => (p.s === 1 || p.s === 2) && !p.a);
  // The control: a course WITHOUT a C-ID, carried from another Kinesiology
  // M-ID, is offered the M-ID ghost. (KINE M1417's own three courses all carry PH 100.)
  const plainHome = kine.isl.p.find((p) => p.s === 0 && !p.a && p.i !== "KINE M1417" &&
    (RM.m[p.i] || []).some((r) => !CID.cid[String(r[0])] && st().canMove("CCC" + String(r[0]).padStart(9, "0")).ok));
  const midGhost = kine.isl.p.find((p) => p.s === 0 && !p.a && p.i !== "KINE M1417" && p.i !== plainHome.i);
  w.__ccrGoSuggestion({ kind: "course", isl: kine.isl, nd: plainHome, label: "x" });
  await tick();
  const plain = Array.from(d.querySelectorAll("#u-detail ul.mlist > li"))
    .find((li) => li.dataset.cn && !st().cidOf(li.dataset.cn) && !li.querySelector(".mv[data-shared]"));
  plain.querySelector(".mv").dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, button: 0 }));
  check("(13) control: a course without a C-ID is offered an M-ID drop ghost in Isolate",
    !!st().carrying && ghostTest(midGhost) === midGhost.i, `${st().carrying} at ${midGhost.i}`);
  q("#u-cvs").dispatchEvent(new w.MouseEvent("pointerup", { clientX: CX, clientY: CY + 5000, bubbles: true, button: 0 }));
  w.__ccrGoSuggestion({ kind: "course", isl: kine.isl, nd: kine.nd, label: "x" });
  await tick();
  const mv = Array.from(d.querySelectorAll("#u-detail ul.mlist > li .mv")).find((b) => b.dataset.cn === "CCC000519908");
  if (mv) mv.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, button: 0 }));
  check("(14) the KIN 36 carry is live in Isolate", st().carrying === "KIN 36", String(st().carrying));
  check("(15) ⭐ Isolate offers no M-ID as a drop ghost for a C-ID course",
    ghostTest(midGhost) !== midGhost.i, midGhost.i);
  check("(16) …and keeps the C-ID and CCN groups as drop ghosts",
    !!cidGhost && ghostTest(cidGhost) === cidGhost.i, cidGhost && cidGhost.i);
  done();
})().catch((e) => { console.error(e); process.exit(1); });
