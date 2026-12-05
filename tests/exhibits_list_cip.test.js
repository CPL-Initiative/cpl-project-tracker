// The Exhibits List's CIP family reads a stored cip_override first (Exhibits production filing, note 3 of 3; Sam,
// 2026-12-04 5:03 PM PT; kb/_exhibit_cip_fill.py), then the sector kb/exhibits_adoption.json derives from TOP.
// Guards:
//   (1) a stored cip_override on _CREDENTIAL_REVIEW::<title> fills the column, each code named from cip_sectors,
//       two codes joined by "; ", and the List asks kb_curation for cip_override;
//   (2) a credential with no stored CIP still reads the derived sector, and one with neither stays blank;
//   (3) a stored CIP wins over a derived one;
//   (4) nothing else in the List changes: the same columns, the same filter buttons, and every other cell the same
//       as a List read with no stored CIP (no new filter, no gate).
// Run from repo root: `npm test` (or `node tests/exhibits_list_cip.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").trim(); }
const src = fs.readFileSync("exhibits.js", "utf8");

const CREDREF = { _generated_at: "2026-12-05T05:00:00+00:00", unified_titles: [
  { ut: "Confined Space Awareness", issuer: "", cpl_types: [], raw_count: 1, articulations: [] },
  { ut: "Two Sector Thing", issuer: "", cpl_types: [], raw_count: 1, articulations: [] },
  { ut: "Derived Only", issuer: "", cpl_types: [], raw_count: 1, articulations: [] },
  { ut: "Both Kinds", issuer: "", cpl_types: [], raw_count: 1, articulations: [] },
  { ut: "Nothing Yet", issuer: "", cpl_types: [], raw_count: 1, articulations: [] }
] };
const ADOPT = { schema: 1, colleges: [],
  cip_sectors: { "15": "Engineering Technologies", "43": "Protective Services", "46": "Construction Trades" },
  credentials: { "Derived Only": { a: {}, x: [], s: "15" }, "Both Kinds": { a: {}, x: [], s: "15" } } };
const CIP_ROWS = [
  { course_id: "_CREDENTIAL_REVIEW::Confined Space Awareness", field: "cip_override", value: "43", reviewer_email: "exhibit-cip-s776@bot", reviewed_at: "2026-12-05" },
  { course_id: "_CREDENTIAL_REVIEW::Confined Space Awareness", field: "cip_source", value: "Exhibits proposal at 80+ (83), Exhibits production filing Dec 4, 2026", reviewer_email: "exhibit-cip-s776@bot", reviewed_at: "2026-12-05" },
  { course_id: "_CREDENTIAL_REVIEW::Two Sector Thing", field: "cip_override", value: "46; 15", reviewer_email: "exhibit-cip-s776@bot", reviewed_at: "2026-12-05" },
  { course_id: "_CREDENTIAL_REVIEW::Both Kinds", field: "cip_override", value: "46", reviewer_email: "exhibit-cip-s776@bot", reviewed_at: "2026-12-05" }
];

function load(overlay) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="exhibits-root">Loading</div></body></html>',
    { url: "https://example.org/#exhibits/list", runScripts: "dangerously" });
  const w = dom.window, calls = [];
  w.fetch = function (url) {
    url = String(url);
    calls.push(url);
    const ok = function (o) { return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(JSON.parse(JSON.stringify(o))); } }); };
    if (url === "kb/exhibits_review.json") return ok({ schema: 1, written_at: "2026-12-05T05:22:00Z", sources: {}, tiles: {}, steps: {}, colleges: [], held: [] });
    if (url === "kb/exhibits_adoption.json") return ok(ADOPT);
    if (/\/rest\/v1\/kb_curation/.test(url) && /cip_override/.test(url)) return ok(overlay);
    if (/\/rest\/v1\/kb_curation/.test(url)) return ok([]);
    return Promise.resolve({ ok: false, status: 404, json: function () { return Promise.resolve({}); } });
  };
  const sess = { access_token: "a.b.c", email: "sam@example.org" };
  w.CPL_SESSION = { ensureFresh: function () { return Promise.resolve(sess); },
    authHeaders: function () { return { apikey: "anon-key", Authorization: "Bearer anon-key" }; } };
  w.CPL_TABS = { loadScript: function (s, name, cb) { if (s === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = fs.readFileSync("commons_list.js", "utf8"); w.document.body.appendChild(e); } if (s === "credential_reference_data.js") w[name] = JSON.parse(JSON.stringify(CREDREF)); setTimeout(cb, 0); } };
  const s = w.document.createElement("script"); s.textContent = src; w.document.body.appendChild(s);
  return { w: w, d: w.document, M: w.CPL_EXHIBITS, calls: calls };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 10; i++) await tick(); }
function rows(d) { return Array.from(d.querySelectorAll(".exh-l-table tbody tr:not(.exh-l-editrow)")); }
function read(t) {
  const heads = Array.from(t.d.querySelectorAll(".exh-l-table th")).map(txt);
  const col = heads.indexOf("CIP family (from TOP)");
  const cells = {}, cip = {};
  rows(t.d).forEach(function (r) {
    const name = txt(r.children[2]).split("collides")[0].trim();
    const all = Array.from(r.children).map(txt);
    cip[name] = all[col] === "—" ? "" : all[col];
    cells[name] = all.filter(function (_, i) { return i !== col; });
  });
  const buttons = Array.from(t.d.querySelectorAll("button")).filter((b) => !b.closest(".exh-l-table tbody")).map((b) => txt(b).replace(/ \([\d,]+\)$/, "")).sort();
  return { heads: heads, col: col, cip: cip, cells: cells, buttons: buttons };
}

(async function () {
  const t = load(CIP_ROWS);
  await t.M.boot(); await settle();
  const a = read(t);
  check("the List keeps its CIP family column, header unchanged", a.col > -1, a.heads.join(","));
  check("(1) ⭐ a stored cip_override fills the column, named from cip_sectors",
    a.cip["Confined Space Awareness"] === "43 Protective Services", JSON.stringify(a.cip));
  check("(1) two stored codes read joined by \"; \", each named",
    a.cip["Two Sector Thing"] === "46 Construction Trades; 15 Engineering Technologies", JSON.stringify(a.cip));
  check("(1) the List asks kb_curation for cip_override and cip_source",
    t.calls.some((u) => /kb_curation/.test(u) && /cip_override/.test(u) && /cip_source/.test(u)));
  check("(2) a credential with no stored CIP reads the derived sector", a.cip["Derived Only"] === "15 Engineering Technologies", JSON.stringify(a.cip));
  check("(2) a credential with neither stays blank", a.cip["Nothing Yet"] === "", JSON.stringify(a.cip));
  check("(3) a stored CIP wins over a derived one", a.cip["Both Kinds"] === "46 Construction Trades", JSON.stringify(a.cip));

  const b0 = load([]);
  await b0.M.boot(); await settle();
  const b = read(b0);
  check("(4) ⭐ the same columns with and without a stored CIP", JSON.stringify(a.heads) === JSON.stringify(b.heads), a.heads + " vs " + b.heads);
  check("(4) ⭐ the same filter buttons (no new filter, no gate)", JSON.stringify(a.buttons) === JSON.stringify(b.buttons),
    a.buttons.join("|") + " vs " + b.buttons.join("|"));
  check("(4) the same rows", Object.keys(a.cells).sort().join("|") === Object.keys(b.cells).sort().join("|"));
  check("(4) every other cell is the same", Object.keys(a.cells).every((k) => JSON.stringify(a.cells[k]) === JSON.stringify(b.cells[k])),
    JSON.stringify(a.cells) + " vs " + JSON.stringify(b.cells));
  check("(4) without a stored CIP, Both Kinds reads its derived sector", b.cip["Both Kinds"] === "15 Engineering Technologies", JSON.stringify(b.cip));

  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "ok   " : "FAIL ") + n + (ok || !why ? "" : "  -- " + why)); if (!ok) fail++; });
  console.log("\n" + (results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
