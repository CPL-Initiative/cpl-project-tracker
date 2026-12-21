// Wave 2 PR 8: the ASE slice retired into #commons/lists/credentials. The college table
// (lists credit, likely match, no answer yet) lives in the Credentials sidebar.
//
// WHAT THIS GUARDS:
//   (1) a retired title reads as its live title, through map_links.js;
//   (2) scope and the issuer line come from the title's issuer field;
//   (3) old #commons/ase hashes land on the Credentials list, and a title opens that row;
//   (4) the three states, the levels and their reasons;
//   (5) no write; Request CPL Review linked nowhere, named as a gap.
//
// Run from repo root: `npm test` (or `node tests/commons_ase.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const LISTS = fs.readFileSync("commons_canonical_lists.js", "utf8");
const LINKS = fs.readFileSync("map_links.js", "utf8");
const COMMONS = fs.readFileSync("commons.js", "utf8");
const TABS = fs.readFileSync("tabs.js", "utf8");

const ASE = "National Institute for Automotive Service Excellence (ASE)";
const A5 = "ASE A5: Brakes", BUNDLE = "ASE Certificate Bundles: A4 + A5", OLD = "ASE Bundle — A4, A5", STD = "Brakes (ASE A5 standards)";
const CAT_A5 = "Automobile & Light Truck Certification - A5 Brakes";
const RELATED = {
  generated_at: "2026-11-12T07:34:48Z",
  paths: { ic: { words: "industry certification", assessed_by: "issuer" }, cx: { words: "credit by exam", assessed_by: "college" } },
  issuers: ["California Community Colleges", ASE],
  titles: [
    [A5, 1, 14, 1, 0, ["Automotive Brakes"], [["ic", 10], ["cx", 1]]],
    [STD, 0, 7, 1, 0, [], [["ic", 3]]],
    [BUNDLE, 1, 2, 1, 0, [], [["ic", 2]]],
    ["Proposed Brakes (ASE A5)", 1, 0, 0, 1, [], []]
  ]
};
const ADOPTION = {
  written_at: "2026-11-12T06:40:07Z",
  colleges: ["Alpha College", "Beta College", "Gamma College", "Delta College"],
  credentials: {
    [A5]: { a: { "0": [3, [["AUTO 54", "3 hours in Brakes"]]] }, c: { "1": [["AT 110", "", 3]] }, x: [["MAPICI-ASE5-1-001", "ASE A5", 3]] },
    [OLD]: { a: { "2": [6, [["AUTO 60", "6 hours in Brakes and Steering"]]] } },
    [STD]: { a: { "3": [4, [["AUTO 99", "4 hours in Brakes"]]] } }
  }
};
const AI = {
  written_at: "2026-11-07T02:33:51Z", page: "https://map.rccd.edu/CPL-AI/", credit: "Funded by College Futures Foundation.",
  tiers: { 1: "Strong evidence", 2: "Faculty interpretation", 3: "Limited evidence" },
  colleges: ["Alpha College", "Beta College", "Gamma College", "Delta College"],
  by_exhibit: { [A5]: [{ code: "ase5", title: "ASE Certification A5: Brakes", by_college: {
    "2": [["AUTO 9", "Brakes II", 1, 7, 8, "x1"]], "1": [["AT 110", "Brakes", 3, 1, 9, "x2"]] } }] }
};
const MOVES = { moves: { [OLD]: [BUNDLE] }, retires: {} };
const VERIFIED = { checked_at: "2026-10-26T23:35Z", found: { "MAPICI-ASE5-1-001": { college: "Alpha College", title: "ASE A5" } },
  by_title: { [A5]: ["MAPICI-ASE5-1-001"] } };
const CATALOG = { credentials: [
  { id: "ITC-A5", name: CAT_A5, issuer: "National Institute for Automotive Service Excellence", map_status: "articulated",
    map: { titles: [A5] } },
  { id: "ITC-AWS", name: "Cloud Practitioner", issuer: "Amazon Web Services", map_status: "not in MAP" }
] };

function jsonRes(body, status) {
  return { ok: (status || 200) < 300, status: status || 200,
    headers: { get: function () { return null; } },
    json: function () { return Promise.resolve(JSON.parse(JSON.stringify(body))); },
    text: function () { return Promise.resolve(JSON.stringify(body)); } };
}

function mount(hash) {
  const dom = new JSDOM("<!doctype html><html><head></head><body><div id=\"commons-root\"></div></body></html>",
    { url: "https://example.org/index.html" + (hash || ""), runScripts: "dangerously" });
  const w = dom.window, calls = [];
  const store = { cpl_team_pass: "seed" };
  Object.defineProperty(w, "localStorage", { value: {
    getItem: function (k) { return k in store ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; },
    _o: store
  }, configurable: true });
  Object.defineProperty(w, "sessionStorage", { value: {
    getItem: function () { return null; }, setItem: function () {}, removeItem: function () {}
  }, configurable: true });
  const files = {
    "kb/it_ai_credential_catalog.json": CATALOG,
    "library/adopt/credential_skills.json": { skills: {} },
    "kb/exhibits_related.json": RELATED,
    "kb/exhibits_adoption.json": ADOPTION,
    "library/adopt/adopt_ai.json": AI,
    "kb/credential_title_moves.json": MOVES,
    "kb/reference/map_cpl_opportunities_verified.json": VERIFIED
  };
  w.fetch = function (url, init) {
    calls.push([String(url), (init && init.method) || "GET"]);
    const hit = files[String(url)];
    if (!hit) return Promise.resolve(jsonRes({}, 404));
    return Promise.resolve(jsonRes(hit));
  };
  [LINKS, LISTS].forEach(function (s) { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w: w, d: w.document, calls: calls };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }
function row(x, college) { return x.d.querySelector('#ccl-ase-colleges tr[data-college="' + college + '"]'); }
function titlesListed(x) {
  return Array.from(x.d.querySelectorAll(".ccl-table tbody tr")).map(function (r) {
    const b = r.querySelector(".ccl-item-btn");
    return b ? txt(b) : "";
  }).filter(Boolean);
}

(async function () {
  check("static: the retired module is gone", !fs.existsSync("commons_ase.js"));
  check("static: commons.js no longer loads commons_ase.js", !/commons_ase\.js/.test(COMMONS) && !/CPL_COMMONS_ASE/.test(COMMONS));
  check("static: tabs.js rewrites #commons/ase to the Credentials list", /function redirectAse/.test(TABS) && /#commons\/lists\/credentials/.test(TABS));
  check("static: the lists CSS names no raw hex color", !/#[0-9a-fA-F]{3,8}\b/.test(LISTS.slice(LISTS.indexOf("var css = ["), LISTS.indexOf("].join(", LISTS.indexOf("var css = [")))));
  check("static: a scrolling college table sits in a labeled region; th scope on every header",
    /role: "region", "aria-label": "Colleges for "/.test(LISTS) && /scope: "col"/.test(LISTS) && /scope: "row"/.test(LISTS));
  check("static: titles resolve through CPL_MAP_LINKS.nowTitle", /CPL_MAP_LINKS\.nowTitle/.test(LISTS) && !/alias_map|cred_rename_out/.test(LISTS));
  check("static: the Credentials fold writes nothing of its own", !/kb_curation/.test(LISTS.slice(LISTS.indexOf("Wave 2 PR 8"), LISTS.indexOf("function loadCredentials"))));
  check("static: American spelling", !/\b(colour|behaviour|organisation|analyse|centre|catalogue|whilst|amongst)\b/i.test(LISTS));

  const o = mount("#commons/lists/credentials");
  await o.w.CPL_CANONICAL_LISTS.boot(o.d.getElementById("commons-root"), "credentials");
  await settle();
  const listed = titlesListed(o);
  check("address 1: #commons/lists/credentials draws the Credentials list", !!o.d.querySelector(".ccl-table") && /Credentials/.test(txt(o.d.querySelector("#commons-root"))));
  check("address 2: the list reports commons/lists/credentials",
    o.w.CPL_CANONICAL_LISTS.address() === "commons/lists/credentials");
  check("issuer 1: the list holds the catalog ASE row and the MAP titles the catalog does not name",
    listed.indexOf(CAT_A5) >= 0 && listed.indexOf(BUNDLE) >= 0);
  check("issuer 2: a colleges-issued title whose exhibits ASE assessed stays out", listed.indexOf(STD) < 0);
  check("issuer 3: a title only proposed stays out", listed.indexOf("Proposed Brakes (ASE A5)") < 0);
  check("rename 1: a stored key a rename moved is counted under its live title, and the old title is never listed",
    listed.indexOf(OLD) < 0 && listed.indexOf(BUNDLE) >= 0);

  const a5btn = Array.from(o.d.querySelectorAll(".ccl-item-btn")).find(function (b) { return txt(b) === CAT_A5; });
  a5btn.click();
  await settle();
  check("address 3: a pick draws the credential's college table", !!o.d.querySelector("#ccl-ase-colleges") && /Issued by /.test(txt(o.d.querySelector("#ccl-ase-issuer"))));
  check("address 3b: the pick reports the MAP title on the Credentials list",
    o.w.CPL_CANONICAL_LISTS.address() === "commons/lists/credentials/" + encodeURIComponent(A5));
  check("issuer 4: the issuer line names the title's issuer", txt(o.d.querySelector("#ccl-ase-issuer")) === "Issued by " + ASE + ".");
  check("issuer 6: Delta's credit under the colleges' standards title does not show under the ASE title",
    row(o, "Delta College") && row(o, "Delta College").getAttribute("data-state") === "none");
  const al = row(o, "Alpha College");
  check("state 1: a college that lists credit says so, with units and the course, and its MAP source with a read date",
    al && al.getAttribute("data-state") === "credit" && /3 units: AUTO 54 \(3 hours in Brakes\)\./.test(txt(al))
    && /Source: MAP's articulations, read Nov 12, 2026\./.test(txt(al))
    && al.querySelector('a[href*="Exhibit=MAPICI-ASE5-1-001"]') && txt(al.querySelector("a")) === "See it in MAP");
  const ga = row(o, "Gamma College"), be = row(o, "Beta College");
  check("state 2: CPL-AI's tier 1 reads Strong, with its reason and source",
    ga && ga.getAttribute("data-state") === "likely" && /Strong/.test(txt(ga))
    && /CPL-AI rated AUTO 9 \(Brakes II\) against ASE Certification A5: Brakes: 7 of 8 skill areas matched, strong evidence\./.test(txt(ga))
    && /CPL-AI's ratings, read Nov 7, 2026/.test(txt(ga)));
  check("state 3: the same common course is one identity signal, Partial, above CPL-AI's Limited; both reasons show",
    be && /Partial/.test(txt(be)) && be.querySelectorAll("[data-reason]").length === 2
    && /Teaches AT 110, in the same common course/.test(txt(be)) && /limited evidence/.test(txt(be)));
  check("state 4: the rows run lists credit, then likely by level, then no answer yet",
    Array.from(o.d.querySelectorAll("#ccl-ase-colleges tbody tr")).map((r) => r.getAttribute("data-college")).join(",") === "Alpha College,Gamma College,Beta College,Delta College");
  const fig = o.d.querySelector('button[data-ase-show="likely"]');
  check("figure 1: the figure word carries its count", fig && txt(fig) === "Likely match: 2");
  fig.click();
  await settle();
  check("figure 2: it opens the colleges it counts, and only those",
    Array.from(o.d.querySelectorAll("#ccl-ase-colleges tbody tr")).map((r) => r.getAttribute("data-state")).join(",") === "likely,likely");
  check("figure 3: the filter is no part of the address",
    o.w.CPL_CANONICAL_LISTS.address() === "commons/lists/credentials/" + encodeURIComponent(A5));

  const page = txt(o.d.querySelector("#commons-root"));
  check("words 1: a best-effort stamp with read dates, and faculty decide",
    /^Best effort\./.test(txt(o.d.querySelector("#ccl-ase-stamp"))) && /faculty decide whether to award credit/.test(page));
  check("words 2: the page never says credit is awarded", !/\bawarded\b|you (will )?(get|receive) credit/i.test(page));
  check("words 3: Request CPL Review is linked nowhere, and named as a gap",
    !Array.from(o.d.querySelectorAll("a")).some((a) => /Request CPL Review/i.test(txt(a)))
    && /Request CPL Review: no table we hold says which colleges have it on/.test(txt(o.d.querySelector("#ccl-ase-gaps"))));
  check("words 4: the gaps are counted from what was read",
    /1 of 2 ASE certifications have no CPL-AI rating/.test(txt(o.d.querySelector("#ccl-ase-gaps")))
    && /1 of 2 listed credits have no MAP exhibit page found/.test(txt(o.d.querySelector("#ccl-ase-gaps"))));
  check("words 5: no glyph in the rendered text", !/[←-⇿☀-➿\u{1F300}-\u{1FAFF}✔✖▶▼]/u.test(txt(o.d.querySelector("#commons-root"))));
  check("no write 1: every read is a GET of a committed file", o.calls.every((c) => c[1] === "GET" && !/\/rpc\//.test(c[0])));
  const aws = Array.from(o.d.querySelectorAll(".ccl-item-btn")).find(function (b) { return txt(b) === "Cloud Practitioner"; });
  aws.click();
  await settle();
  check("a non-ASE credential draws no college table", !o.d.querySelector("#ccl-ase-colleges"));

  const r = mount("#commons/lists/credentials/" + encodeURIComponent(OLD));
  await r.w.CPL_CANONICAL_LISTS.boot(r.d.getElementById("commons-root"), "credentials/" + OLD);
  await settle();
  check("rename 2: an address naming a retired title opens its live title",
    txt(r.d.querySelector(".ccl-side-h")) === BUNDLE && txt(r.d.querySelector("#commons-root")).indexOf(OLD) < 0);
  check("rename 3: the credit stored under the old key shows under the live title",
    r.d.querySelector('#ccl-ase-colleges tr[data-college="Gamma College"]')
    && r.d.querySelector('#ccl-ase-colleges tr[data-college="Gamma College"]').getAttribute("data-state") === "credit");
  check("rename 4: the view reports the live title",
    r.w.CPL_CANONICAL_LISTS.address() === "commons/lists/credentials/" + encodeURIComponent(BUNDLE));

  const u = mount("#commons/lists/credentials/" + encodeURIComponent("Not A Cert"));
  await u.w.CPL_CANONICAL_LISTS.boot(u.d.getElementById("commons-root"), "credentials/Not A Cert");
  await settle();
  check("address 4: an unknown title says so",
    /No ASE certification in the reference is named Not A Cert/.test(txt(u.d.querySelector("#commons-root"))));

  const failed = results.filter((x) => !x[1]);
  results.forEach((x) => console.log((x[1] ? "PASS " : "FAIL ") + x[0]));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
