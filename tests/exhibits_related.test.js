// The related-titles file as the Exhibits tab still reads it (Sam, 2026-11-11). These checks pin:
//   - the Rules view shows a rule's ruling and its notes, numbered (Sam: "put this in the rule's notes, not on the card");
//   - the ASE procedure keeps the ruling as amended;
//   - a certification family's member reads Family set in the List, from the file and live from kb_curation.
// The side panel of related titles and the rename batch are on the Commons Exhibits list
// (tests/canonical_lists_exhibits.test.js, 10).
//
// Run from repo root: `npm test` (or `node tests/exhibits_related.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function txt(el) { return (el && el.textContent || "").trim(); }
const src = fs.readFileSync("exhibits.js", "utf8");

const ASE = "National Institute for Automotive Service Excellence (ASE)";
const CCC = "California Community Colleges";
const REVIEW = { schema: 1, written_at: "2026-11-11T07:50:00Z", sources: { procedures_run: "2026-11-11T07:47:00Z" },
  tiles: { names: { n: 10, of: 12, waiting: 2 }, aligned: { n: 0, of: 2 }, saved_not_folded: 0 }, steps: {},
  colleges: ["Las Positas College"],
  held: [
    { raw: "Noncredit for AUTO T2", step: "Proposed", title: "Diesel Engines (ASE T2)", issuer: CCC, ids: ["X-1"], art: [0], could: [], under: [], under_count: 0, exists: false },
    { raw: "CompTIA Security Plus exam", step: "Proposed", title: "CompTIA Security+", issuer: "CompTIA", ids: ["X-2"], art: [0], could: [], under: [], under_count: 0, exists: true }] };
const SWEEP = { schema: 1, generated_at: "2026-11-11T07:52:00Z", rules: [{ id: "ase", label: "ASE", tip: "ASE tip" }], counts: { ase: 1 },
  cards: [{ id: "c-p1", rules: ["ase"], current: "Automotive Technology (ASE P1 Medium-Heavy Truck Parts Specialist certification)",
    proposed: "Medium/Heavy Truck Parts Specialist (ASE P1)", why: ["ASE P1's official name is Medium/Heavy Truck Parts Specialist"], issuer: CCC,
    locals: [{ raw: "Noncredit for AUTO P1", colleges: [], course: "", credit: "" }],
    proposed_exists: false, proposed_locals: 0, proposed_issuer: "", current_locals: 1, moves_all: true }] };
const ISSUERS = [CCC, "CompTIA", ASE];
function row(current, proposed, kind, issuer, locals, adopted, extra) {
  return Object.assign({ current: current, proposed: proposed, kind: kind, kind_label: kind, why: "why", codes: [], issuer: issuer,
    locals: locals, adopted: adopted, ids: ["E-" + current] }, extra || {});
}
const RELATED = { schema: 1, generated_at: "2026-11-11T07:55:00Z",
  rule: { id: "cert-name-first", set_by: "Sam", date: "2026-11-11", words: "Use the cert's official name first and the code in parentheses", notes: ["n"] },
  issuers: ISSUERS,
  paths: { ic: { words: "industry certification", assessed_by: "issuer" }, cx: { words: "credit by exam", assessed_by: "college" },
    pr: { words: "portfolio", assessed_by: "college" }, sa: { words: "exam score", assessed_by: "issuer" }, other: { words: "another path", assessed_by: "" } },
  titles: [
    ["ASE A5 — Brakes", 2, 14, 23, 0, [], [["ic", 9], ["cx", 2]]],
    ["ASE Bundle — P1, P2", 2, 1, 1, 0],
    ["ASE P1 — Medium/Heavy Truck Parts Specialist", 2, 3, 2, 0],
    ["ASE P2 — Automobile Parts Specialist", 2, 2, 1, 0],
    ["ASE T2 — Diesel Engines", 2, 4, 3, 0],
    ["Automotive Technology (ASE A5 Brakes)", 0, 7, 6, 0, [], [["ic", 1], ["cx", 5]]],
    ["Automotive Technology (ASE P1 Medium-Heavy Truck Parts Specialist certification)", 0, 1, 0, 0],
    ["CompTIA Network+", 1, 5, 9, 0],
    ["CompTIA Security+", 1, 6, 12, 0, ["Security Plus"]],
    ["Guitar 1", 0, 2, 2, 0, ["Guitar I", "Class Guitar"]],
    ["Parts Counter Specialist (ASE P2)", 0, 1, 0, 1],
    ["Security Operations", 0, 1, 1, 0]],
  pending: { "ASE A5 — Brakes": "Brakes (ASE A5)", "Automotive Technology (ASE A5 Brakes)": "Brakes (ASE A5)",
    "ASE P1 — Medium/Heavy Truck Parts Specialist": "Medium/Heavy Truck Parts Specialist (ASE P1)", "ASE Bundle — P1, P2": "" },
  batches: [{ id: "ase", label: "ASE", issuer: ASE, format: "<Official cert name> (ASE <code>)", fits: 0, left_to_cards: 1, with_proposal: 3, rows: [
    row("ASE A5 — Brakes", "Brakes (ASE A5)", "code-first", ASE, 14, 23, { merge: false, twins: ["Automotive Technology (ASE A5 Brakes)"], paths: [["ic", 9], ["cx", 2]] }),
    row("Automotive Technology (ASE A5 Brakes)", "Brakes (ASE A5)", "program-first", CCC, 7, 6, { merge: true, twins: ["ASE A5 — Brakes"] }),
    row("ASE P1 — Medium/Heavy Truck Parts Specialist", "Medium/Heavy Truck Parts Specialist (ASE P1)", "code-first", ASE, 3, 2),
    row("ASE Bundle — P1, P2", "", "several", ASE, 1, 1)] }],
  waiting: ["CompTIA", "AWS", "NCCER"],
  // A credential family (Sam, 2026-11-11: each ASE bundle stays its own title and carries the family).
  families: { "ASE Certificate Bundles": { issuer: ASE, about: "A college's own set of ASE tests.",
    members: { "ASE Bundle — P1, P2": ["ASE P1", "ASE P2"] } } } };

function load(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="exhibits-root">Loading</div></body></html>',
    { url: "https://example.org/" + (opts.hash || "#exhibits/list"), runScripts: "dangerously" });
  const w = dom.window;
  const calls = [];
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    calls.push({ url: url, method: init.method || "GET", body: init.body ? JSON.parse(init.body) : null });
    function ok(obj) { return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(JSON.parse(JSON.stringify(obj))); } }); }
    function bad(status) { return Promise.resolve({ ok: false, status: status, json: function () { return Promise.resolve({}); } }); }
    if (url === "kb/exhibits_review.json") return ok(REVIEW);
    if (url === "kb/exhibits_sweep.json") return ok(SWEEP);
    if (url === "kb/exhibits_related.json") return opts.noRelated ? bad(404) : ok(RELATED);
    // The CPL types file the fold's guard reads (S679); a function is read at each fetch, so it can load on a retry.
    if (url === "kb/exhibit_left_map.json") { const v = typeof opts.types === "function" ? opts.types() : opts.types; return v ? ok(v) : bad(404); }
    if (/\/rest\/v1\/rpc\/exhibit_title_students$/.test(url)) {
      return ok((init.body && /E-ASE A5/.test(init.body)) ? [{ key: "ASE A5 — Brakes", students: 41, suppressed: false },
        { key: "Automotive Technology (ASE A5 Brakes)", students: null, suppressed: true }] : []);
    }
    if (/\/rest\/v1\/kb_curation\?select=/.test(url)) return opts.savedFail ? bad(503) : ok(opts.saved || []);
    if (/\/rest\/v1\/kb_curation/.test(url)) return Promise.resolve({ ok: true, status: 201, json: function () { return Promise.resolve(null); } });
    return bad(404);
  };
  const sess = opts.signedIn ? { access_token: "aaaaaaaaaa.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.cccccccccc", email: "reviewer@example.org" } : null;
  w.CPL_SESSION = { ensureFresh: function () { return Promise.resolve(sess); },
    authHeaders: function () { return { apikey: "anon-key", Authorization: "Bearer anon-key" }; } };
  w.cplCollegeShort = function (n) { return n.replace(/ College$/, ""); };
  const s = w.document.createElement("script"); s.textContent = src; w.document.body.appendChild(s);
  return { w: w, d: w.document, M: w.CPL_EXHIBITS, calls: calls };
}
function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
async function settle() { for (let i = 0; i < 8; i++) await tick(); }

(async function () {
  let t;
  // The rule's notes sit in the Rules view, never on a card.
  t = load({ signedIn: true, hash: "#exhibits/rules" });
  t.M._state.sw.data = null;
  await t.M.boot(); await settle();
  t.M._state.sw.data = { rules: [{ id: "ase", label: "ASE", tip: "tip", ruling: { who: "Sam", date: "2026-11-11", words: "official name first" },
    notes: ["Three paths.", "Credit by exam, mirrored.", "Credit by exam, not mirrored.", "Industry certification.", "All three point to the same title."] }], cards: [] };
  t.M.render(); await settle();
  const notes = t.d.querySelector(".exh-rule-notes");
  check("the Rules view shows the ruling and the rule's notes, the three paths numbered",
    notes && notes.querySelectorAll("ol li").length === 3 && /Ruling, 2026-11-11: “official name first”/.test(txt(t.d.getElementById("exhibits-root"))));
  const store = JSON.parse(fs.readFileSync("kb/cer_procedures.json", "utf8")).procedures.find(function (p) { return p.id === "ase-paren"; });
  check("the classifier's ASE guidance is the ruling, amended by Sam on 2026-11-11, with the notes",
    /official name, then its code in parentheses/.test(store.rule) && store.amended[0].date === "2026-11-11" && store.notes.length === 5);

  // ── a credential family (#3117): reads reviewed, its exceptions listed, its members proposed in the family form ──
  const FAMN = "ASE Certificate Bundles", MEM = "ASE Bundle — P1, P2", FAMT = "ASE Certificate Bundles: P1 + P2 with MACS/609";
  RELATED.families[FAMN].exceptions = [{ title: MEM, mix: "P1, P2 + MACS/609", tests: ["P1", "P2"], with: ["MACS/609"] }];
  RELATED.batches[0].rows[3] = row(MEM, FAMT, "family", ASE, 1, 1, { merge: false, kind_label: "A family bundle, named family plus its tests" });
  t = load({ signedIn: true });
  await t.M.boot(); await settle();
  check("a family member whose fold rows the conversion removed reads Family set, never Unreviewed",
    t.M._listStatus({ ut: MEM }) === "Family set" && t.M._listStatus({ ut: "Security Operations" }) === "Unreviewed");
  check("the List reads the family live from kb_curation too", /FIELD_CRED_FAMILY = "credential_family"/.test(src)
    && /FIELD_MERGE_CONFIRM,[A-Z_, ]*FIELD_CRED_FAMILY\]\.join/.test(src) && /row\.field === FIELD_CRED_FAMILY\) o\.family/.test(src));

  const failed = results.filter(function (r) { return !r[1]; });
  results.forEach(function (r) { console.log((r[1] ? "PASS " : "FAIL ") + r[0]); });
  console.log((results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
