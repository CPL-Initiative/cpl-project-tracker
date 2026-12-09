// SkyView — the Citrus / College of the Desert shared control numbers (COBIx,
// 2026-12-02, COB-89 item 6 follow-up).
//
// The ingested COCI list files 110 College of the Desert courses under both
// colleges' names; live COCI's Control Number filter returns one row, school
// DESERT, for every sampled number, and Citrus carries its own counterpart
// under its own number. The members payload copies the error, so canMove read
// MUS 2 on CCC000184388 as two courses (Citrus and Desert) and refused it.
//
// The client drops the Citrus rows on read when a control number is PINNED in
// kb/reference/coci_false_college_rows.json (embedded by build_ccr_atlas.py as
// window.CPL_COCI_FALSE_COLLEGE_ROWS; COBIx's review of #4108) and its colleges
// are still EXACTLY {Citrus College, College of the Desert}. The checks guard the
// ways that rule could go wrong:
//   · ⭐ an UNLISTED Citrus + Desert number keeps both rows and stays refused;
//   · no list on the page drops nothing;
//   · it must not become a general two-college merge: a third college on the
//     number, or a genuine multi-code number at one college, stays refused;
//   · collegeKey must not fold the two colleges;
//   · Isolate by Citrus must stop counting an identity whose only Citrus rows
//     were false, and Isolate by Desert must keep it;
//   · the member list never shows the false Citrus course.
// The last block runs the REAL payloads (no rebuild) and counts the drop set
// independently, so no figure is typed in.
//
// Run from repo root: `node tests/ccr_skyview_false_college_cn.test.js`.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.dirname(__dirname);
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const pt = (i, t, x, y) => ({ i, t, x, y, n: 2, s: 0, f: 0, r: 0, u: 3, c: 0 });
const U = {
  _generated_from: "fixture",
  counts: { identities: 6, stand_alone: 0, points: 6, orbiting: 0, orbiting_cross: 0, rim: 0, disciplines: 2 },
  why_bits: { subject: 1, subj4: 2, title: 4, top: 8, units: 16, credit: 32 },
  bounds: { x0: -200, x1: 200, y0: -100, y1: 100 },
  islands: [
    { d: "Music", sh: "music", x: -100, y: 0, r: 60, n: 3, sa: 0, al: 0, p: [
      pt("MUS 130", "Music Theory II", -108, 0), pt("CNSM M1013", "Intro to Construction Management", -100, 0),
      pt("COMM M1013", "Interpersonal Communication", -92, 0)] },
    { d: "Information Technology", sh: "information-technology", x: 100, y: 0, r: 60, n: 3, sa: 0, al: 0, p: [
      pt("ITIS M11HM", "Computer Information Systems", 92, 0), pt("TRIO M1000", "Three Colleges", 100, 0),
      pt("CITR M1000", "Citrus Only", 108, 0)] },
  ],
};
// The trailing space on Desert is deliberate: the payload's labels are trimmed before matching.
const MEM = {
  colleges: ["Citrus College", "College of the Desert ", "San Jose City College", "Gamma College"],
  counts: { identities: 6, members: 0, dropped_no_key: 0, cn_on_multiple_identities: 0 },
  m: {
    // The false pair, plus Citrus's own counterpart under its own number.
    "MUS 130": [[184388, "MUS 2", 0], [184388, "MUS 2", 1], [419209, "MUSE 104", 0],
                // A Citrus + Desert number nobody pinned: both rows kept.
                [666666, "MUS 9", 0], [666666, "MUS 9", 1]],
    // The false pair is this identity's only Citrus row.
    "CNSM M1013": [[140168, "CM 1", 0], [140168, "CM 1", 1]],
    // One course, the Desert code written with an extra space.
    "COMM M1013": [[555013, "COMM 13", 0], [555013, "COMM  13", 1]],
    // A genuine multi-code number at one college: stays refused.
    "ITIS M11HM": [[591769, "CIS 106", 2], [591769, "CIS 107", 2]],
    // Citrus and Desert AND a third college on one number: not this error, left alone.
    "TRIO M1000": [[700700, "X 1", 0], [700700, "X 1", 1], [700700, "X 1", 3]],
    // A Citrus-only number is a real Citrus course.
    "CITR M1000": [[800800, "Y 1", 0]],
  },
};
const ATLAS = { _generated_from: "fixture",
  totals: { decision_components: 0, identities_inbrowser: 6, suggestion_groups: 0, member_rows: 0 },
  disciplines: U.islands.map((I) => ({ name: I.d, decisions: 0, ids: 3, members: 3, flagged: 0, reviewed: 0 })),
  detail: {} };

const tpl = fs.readFileSync(path.join(ROOT, "prototype/ccr_atlas_v1.html"), "utf8");
const ujs = fs.readFileSync(path.join(ROOT, "prototype/ccr_universe.js"), "utf8");
const safe = (o) => JSON.stringify(o).replace(/<\//g, "<\\/");
const page = (u, mem) => tpl.replace("__DATA__", safe(ATLAS)).replace("__GRAPHJS__", "")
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
const PINNED = ["CCC000184388", "CCC000140168", "CCC000555013", "CCC000700700"];
function build(html, pinned) {
  return new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true,
    url: "https://example.org/prototype/skyview.html",
    beforeParse(window) {
      window.CPL_SKYVIEW_OPENS = "map";
      if (pinned) window.CPL_COCI_FALSE_COLLEGE_ROWS = pinned;
      window.HTMLCanvasElement.prototype.getContext = function () { return fakeCtx(); };
      window.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    },
  });
}
const tick = () => new Promise((r) => setTimeout(r, 0));
const loaded = (d, w) => new Promise((r) => { if (d.readyState === "complete") r(); else w.addEventListener("load", r); });
const citrusOn = (ms, cn) => ms.some((m) => m.cn === cn && String(m.c).trim() === "Citrus College");
const desertOn = (ms, cn) => ms.some((m) => m.cn === cn && String(m.c).trim() === "College of the Desert");

(async () => {
  // No list on the page: nothing drops, and the pair stays refused as before.
  const bare = build(page(U, MEM));
  await loaded(bare.window.document, bare.window); await tick(); await tick();
  check("(0) no list on the page drops nothing",
    bare.window.__ccrUniverseState().falseCollegeCns().length === 0 &&
    bare.window.__ccrUniverseState().canMove("CCC000184388").ok === false);

  const dom = build(page(U, MEM), PINNED);
  const w = dom.window, d = w.document;
  const st = () => w.__ccrUniverseState();
  await loaded(d, w); await tick(); await tick();

  check("(1) the drop set is the PINNED numbers whose colleges are exactly Citrus and Desert, nothing more",
    JSON.stringify(st().falseCollegeCns().sort()) === JSON.stringify(["140168", "184388", "555013"]),
    JSON.stringify(st().falseCollegeCns()));
  check("(2) ⭐ the false pair is one course now: canMove allows MUS 2, CM 1 and the extra-space COMM 13",
    st().canMove("CCC000184388").ok === true && st().canMove("CCC000140168").ok === true &&
    st().canMove("CCC000555013").ok === true,
    JSON.stringify([st().canMove("CCC000184388"), st().canMove("CCC000140168"), st().canMove("CCC000555013")]));
  check("(2b) ⭐ an unlisted Citrus + Desert number keeps both rows and stays refused",
    st().canMove("CCC000666666").ok === false && st().canMove("CCC000666666").others.length === 2 &&
    citrusOn(st().membersOf("MUS 130"), "CCC000666666"));
  check("(3) ⭐ a genuine multi-code number at one college stays refused",
    st().canMove("CCC000591769").ok === false && st().canMove("CCC000591769").others.length === 2);
  check("(4) ⭐ not a general merge: Citrus, Desert and a third college on one number stays refused, all three kept",
    st().canMove("CCC000700700").ok === false && st().canMove("CCC000700700").others.length === 3);
  check("(5) a Citrus-only number is a real Citrus course and keeps its row",
    citrusOn(st().membersOf("CITR M1000"), "CCC000800800"));
  check("(6) ⭐ the member list keeps the Desert row and drops the Citrus copy",
    !citrusOn(st().membersOf("MUS 130"), "CCC000184388") && desertOn(st().membersOf("MUS 130"), "CCC000184388") &&
    citrusOn(st().membersOf("MUS 130"), "CCC000419209") &&
    !citrusOn(st().membersOf("CNSM M1013"), "CCC000140168") && st().membersOf("CNSM M1013").length === 1);
  check("(7) collegeKey keeps the two colleges apart",
    w.__ccrCollege().key("Citrus College") !== w.__ccrCollege().key("College of the Desert"));

  w.__ccrCollege(["Citrus College"], "isolate"); await tick();
  check("(8) ⭐ Isolate by Citrus drops an identity whose only Citrus rows were false, and keeps the real ones",
    w.__ccrCollege().shown("CNSM M1013") === false && w.__ccrCollege().shown("COMM M1013") === false &&
    w.__ccrCollege().shown("MUS 130") === true && w.__ccrCollege().shown("CITR M1000") === true &&
    w.__ccrCollege().shown("TRIO M1000") === true,
    JSON.stringify(["CNSM M1013", "COMM M1013", "MUS 130", "CITR M1000", "TRIO M1000"].map((i) => w.__ccrCollege().shown(i))));
  w.__ccrCollege(["College of the Desert"], "isolate"); await tick();
  check("(9) ⭐ Isolate by Desert still shows them",
    w.__ccrCollege().shown("CNSM M1013") === true && w.__ccrCollege().shown("COMM M1013") === true &&
    w.__ccrCollege().shown("MUS 130") === true && w.__ccrCollege().shown("CITR M1000") === false);
  w.__ccrCollege([], "highlight"); await tick();

  // ── the real payloads, no rebuild ─────────────────────────────────────────
  const realU = path.join(ROOT, "prototype/ccr_universe.json"), realM = path.join(ROOT, "prototype/ccr_universe_members.json");
  if (fs.existsSync(realU) && fs.existsSync(realM)) {
    const RU = JSON.parse(fs.readFileSync(realU, "utf8")), RM = JSON.parse(fs.readFileSync(realM, "utf8"));
    // An independent count: every number whose trimmed colleges are exactly the pair.
    const cols = RM.colleges.map((c) => String(c).trim()), by = new Map();
    for (const id of Object.keys(RM.m)) for (const r of RM.m[id]) {
      if (!by.has(r[0])) by.set(r[0], new Set()); by.get(r[0]).add(cols[r[2]]);
    }
    const pair = [...by].filter(([, s]) => s.size === 2 && s.has("Citrus College") && s.has("College of the Desert")).map(([k]) => String(k));
    const pinned = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/reference/coci_false_college_rows.json"), "utf8"))
      .rows.map((r) => r.control_number);
    const rdom = build(page(RU, RM), pinned);
    const rw = rdom.window, rst = () => rw.__ccrUniverseState();
    await loaded(rw.document, rw); await tick(); await tick();
    const got = rst().falseCollegeCns();
    console.log(`  real members: ${got.length} Citrus / Desert numbers dropped to Desert; independent count ${pair.length}`);
    const pinDigits = pinned.map((c) => String(parseInt(c.slice(3), 10)));
    const want = pair.filter((k) => pinDigits.includes(k));
    // The generator now drops the pinned Citrus rows at build (drop_false_college_rows in
    // excel_to_dashboard.py), so a fresh payload may carry no pair at all. Then every pinned
    // number the payload holds must be Desert's alone, and the page has nothing left to drop.
    const byS = new Map([...by].map(([k, s]) => [String(k), s]));
    const pinHeld = pinDigits.filter((k) => byS.has(k));
    const builtClean = want.length === 0 && pinHeld.length > 0 &&
      pinHeld.every((k) => byS.get(k).size === 1 && byS.get(k).has("College of the Desert"));
    check("(10) ⭐ real data: the page drops exactly the pinned numbers that pair in ccr_universe_members.json, or the build already dropped them",
      JSON.stringify(got.sort()) === JSON.stringify(want.sort()) && (want.length > 0 || builtClean),
      `page ${got.length}, pinned and paired ${want.length}, paired ${pair.length}, pinned held ${pinHeld.length}, built clean ${builtClean}`);
    const ok = ["CCC000184388", "CCC000631399", "CCC000140168"].map((cn) => rst().canMove(cn));
    check("(11) ⭐ real data: MUS 2, PSY 23 and CM 1 can be re-homed", ok.every((g) => g.ok === true), JSON.stringify(ok));
    check("(12) ⭐ real data: San Jose City's CIS number stays refused", rst().canMove("CCC000591769").ok === false);
    const econ = rst().canMove("CCC000280616");
    console.log(`  CCC000280616 (ECON 1 and ECON C2002 at Desert): ${econ.ok ? "ok" : "refused, " + econ.others.map((o) => o.n).join(" / ")}`);
    check("(13) real data: ECON on CCC000280616 keeps only Desert's codes",
      econ.ok === true || econ.others.every((o) => String(o.c).trim() === "College of the Desert"), JSON.stringify(econ));
    const lists = { "MUS 130": "CCC000184388", "PSYC M1129": "CCC000631399", "PSYC M10HL": "CCC000631399", "CNSM M1013": "CCC000140168" };
    check("(14) ⭐ real data: no member list shows MUS 2, PSY 23 or CM 1 as Citrus's, and each keeps Desert's",
      Object.entries(lists).every(([id, cn]) => !citrusOn(rst().membersOf(id), cn) && desertOn(rst().membersOf(id), cn)),
      JSON.stringify(Object.entries(lists).map(([id, cn]) => [id, rst().membersOf(id).filter((m) => m.cn === cn).map((m) => m.c)])));
  } else {
    console.log("  (real payloads absent: real-data checks skipped)");
  }

  // The served page carries the pinned list (build_ccr_atlas.py prefixes it to the client).
  const listed = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/reference/coci_false_college_rows.json"), "utf8"))
    .rows.map((r) => r.control_number).sort();
  const served = fs.readFileSync(path.join(ROOT, "prototype/skyview.html"), "utf8");
  const m = /window\.CPL_COCI_FALSE_COLLEGE_ROWS=(\[[^\]]*\]);/.exec(served);
  check("(15) ⭐ prototype/skyview.html embeds the whole pinned list, before the client",
    !!m && JSON.stringify(JSON.parse(m[1])) === JSON.stringify(listed) &&
    served.indexOf(m[0]) < served.indexOf("function falseCollegeCns("), m ? m[1].slice(0, 80) : "no list in the page");

  let pass = 0;
  for (const [n, ok, why] of results) {
    console.log((ok ? "PASS" : "FAIL") + "  " + n + (!ok && why ? "  — " + why : ""));
    if (ok) pass++;
  }
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
