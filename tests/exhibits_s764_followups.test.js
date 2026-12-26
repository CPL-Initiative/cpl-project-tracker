// Three Exhibits follow-ups from Sam's Commons review of 2026-12-02 (S764, relayed by COBIx).
//
// WHAT THIS GUARDS:
//   (1) ⭐ one held list: the Exhibits tab's held titles (exhibits.js heldTitles), its Progress view's Needs attention, its
//        Queue's whole-reference lens and the titles that wait in College Collections (#commons/lists/exhibits/titles,
//        where #exhibits/held lands) are the same titles from kb/exhibits_review.json, less each title saved since, with a
//        conflict kept apart. The committed run log's next step carries no typed count (it read "Name the 4 held titles"
//        beside the 7 the Priority List counted).
//        Turns red when: heldTitles() counts conflict cards (stepCount("") again), or College Collections keeps a title
//        saved since the build, loses one that waits, or gives a conflict the words of a title to name.
//   (2) ⭐ a credential saved since the daily build reads as reviewed at once: a person's live save reads Person (over
//        a cohort's stamp in the reference), a cohort's live save reads Cohort, a cleared value or a flag is no review.
//        Turns red when: loadCredOverlay stops calling liveStamp, listStatus reads only the reference's stamp, or a
//        cohort's row outranks a person's. A title save on a MAP title (_UNCLASSIFIED::) stamps the credential it
//        names the same way: Sam's read Person, the procedures run's Cohort.
//   (2b) ⭐ a title Sam's saves replaced (unified_title_supersedes) folds into its successor: American Sign Language 1
//        leaves the List and its MAP titles count under Elementary American Sign Language 1; a title his saves send
//        two ways stays, and a procedure's supersedes folds nothing.
//        Turns red when: listVisible stops folding, or a bot's supersedes folds a title.
//   (3) ⭐ #exhibits and its views carry Back to CPL Commons and Back to Priority List; College Data Collection opens over
//        College Collections, so it carries neither.
//        Turns red when: ALSO_JOBS leaves commons_back.js placeBack, or Exhibits leaves it.
//
// Run from repo root: `npm test` (or `node tests/exhibits_s764_followups.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle(n) { for (let i = 0; i < (n || 40); i++) await tick(); }

// ── the fixtures: four held cards, one saved since the build, one in conflict ──
const REVIEW = { schema: 1, written_at: "2026-12-02T05:03:55Z", sources: { procedures_run: "2026-12-02T05:03:49Z" },
  tiles: { names: { n: 10, of: 14, waiting: 4 }, aligned: { n: 1, of: 3 }, saved_not_folded: 0 },
  colleges: ["Norco College"],
  held: [
    { raw: "Adult Nursing Military", step: "Proposed", why: "the classifier is unsure (0.7)", colleges: [0], title: "Adult Nursing", issuer: "", from: "the classifier", ids: ["X-1"], art: [0], could: [], basis: "", same: false },
    { raw: "Credit by Exam-- CFPL ABT 131", step: "Wording check", why: "a course code left in", colleges: [0], title: "ABT 131", issuer: "", from: "the classifier", ids: ["X-2"], art: [0], could: [], basis: "", same: false },
    { raw: "Health & Wellness Military", step: "Proposed", why: "the classifier is unsure (0.6)", colleges: [0], title: "Health and Wellness", issuer: "", from: "the classifier", ids: ["X-3"], art: [0], could: [], basis: "", same: false },
    { raw: "ADJU 232", step: "Conflict with the reference", why: "the fold held the saved assignment", colleges: [], title: "Juvenile Law", issuer: "", from: "the reference", saved: "Juvenile Justice", ids: ["X-4"], art: [0], could: [], basis: "", same: false, exists: true }
  ] };
const SAVED_SINCE = [{ course_id: "_UNCLASSIFIED::Health & Wellness Military", field: "unified_title_assignment", value: "Health and Wellness",
  reviewed_at: "2026-12-02T16:00:00Z", reviewer_email: "sam@example.org" },
  // The conflict's saved title predates the build, so the conflict card stays open (in its own list, never a held title).
  { course_id: "_UNCLASSIFIED::ADJU 232", field: "unified_title_assignment", value: "Juvenile Justice",
    reviewed_at: "2026-11-01T16:00:00Z", reviewer_email: "sam@example.org" }];
const OPEN = ["Adult Nursing Military", "Credit by Exam-- CFPL ABT 131"];

const CREDREF = { _generated_at: "2026-12-02T03:30:44Z", unified_titles: [
  { ut: "AP Physics", issuer: "College Board", raw_variants: [], articulations: [], potential_colleges: [], cpl_types: [], curated_by: null, curated_at: null },
  { ut: "Principles of Emergency Services", issuer: "California Community Colleges", raw_variants: [], articulations: [], potential_colleges: [], cpl_types: [], curated_by: null, curated_at: null },
  { ut: "Principles of Fire and Emergency Services Safety and Survival", issuer: "California Community Colleges", raw_variants: [], articulations: [], potential_colleges: [], cpl_types: [],
    curated_by: "ccc-bulk-s108@bot", curated_at: "2026-07-09T00:13:56Z" },
  { ut: "California Real Estate Salesperson License", issuer: "California Department of Real Estate (DRE)", raw_variants: [], articulations: [], potential_colleges: [], cpl_types: [], curated_by: null, curated_at: null },
  { ut: "Elementary American Sign Language 1", issuer: "California Community Colleges", raw_count: 4, raw_variants: [], articulations: [], potential_colleges: [], cpl_types: [], curated_by: null, curated_at: null },
  // Sam superseded it on 2026-11-01 (three of his saves name it); one older save of his still lands a MAP title on it.
  { ut: "American Sign Language 1", issuer: "California Community Colleges", raw_count: 1, raw_variants: [], articulations: [], potential_colleges: [], cpl_types: [],
    curated_by: "map@rccd.edu", curated_at: "2026-07-08T22:45:14Z" },
  // Two of his saves replace it with different titles: it stays.
  { ut: "American Sign Language Intermediate", issuer: "California Community Colleges", raw_count: 2, raw_variants: [], articulations: [], potential_colleges: [], cpl_types: [], curated_by: null, curated_at: null },
  { ut: "Intermediate American Sign Language 1", issuer: "California Community Colleges", raw_count: 1, raw_variants: [], articulations: [], potential_colleges: [], cpl_types: [], curated_by: null, curated_at: null },
  { ut: "Intermediate American Sign Language 2", issuer: "California Community Colleges", raw_count: 1, raw_variants: [], articulations: [], potential_colleges: [], cpl_types: [], curated_by: null, curated_at: null },
  // A procedure's supersedes never folds a title.
  { ut: "Medical Assistant", issuer: "California Community Colleges", raw_count: 1, raw_variants: [], articulations: [], potential_colleges: [], cpl_types: [], curated_by: null, curated_at: null },
  { ut: "Clinical Medical Assistant", issuer: "California Community Colleges", raw_count: 1, raw_variants: [], articulations: [], potential_colleges: [], cpl_types: [], curated_by: null, curated_at: null }
] };
// The title saves on MAP's own titles (kb_curation _UNCLASSIFIED::), as the conductor read them live on 2026-12-02.
const U = "_UNCLASSIFIED::", SAM = "slee@cccco.edu";
const ASSIGN = [
  { course_id: U + "AP Physics 1 & 2", value: "AP Physics", reviewed_at: "2026-10-31T16:25:09Z", reviewer_email: SAM },
  { course_id: U + "DRE Real Estate Salesperson License (Post Jan. 2024)", value: "California Real Estate Salesperson License", reviewed_at: "2026-12-02T05:03:51Z", reviewer_email: "cer-procedure-classifier@bot" },
  { course_id: U + "ASL 1: Beginning American Sign Language", value: "Elementary American Sign Language 1", reviewed_at: "2026-11-01T22:12:49Z", reviewer_email: SAM },
  { course_id: U + "Credit by Exam-Elementary American Sign Language 1", value: "Elementary American Sign Language 1", reviewed_at: "2026-11-01T22:12:49Z", reviewer_email: SAM },
  { course_id: U + "Elementary American Sign Language I ASL 001 Cx", value: "Elementary American Sign Language 1", reviewed_at: "2026-11-01T22:12:49Z", reviewer_email: SAM },
  { course_id: U + "American Sign Language Beginner Level - Credit by Exam", value: "American Sign Language 1", reviewed_at: "2026-10-31T15:39:18Z", reviewer_email: SAM },
  { course_id: U + "Intermediate American Sign Language I ASL 003 Cx", value: "Intermediate American Sign Language 1", reviewed_at: "2026-11-01T22:12:55Z", reviewer_email: SAM },
  { course_id: U + "Intermediate American Sign Language II ASL 004 Cx", value: "Intermediate American Sign Language 2", reviewed_at: "2026-11-01T22:12:56Z", reviewer_email: SAM },
  { course_id: U + "MA 101 Medical Assistant", value: "Clinical Medical Assistant", reviewed_at: "2026-11-20T05:00:00Z", reviewer_email: "cer-procedure-classifier@bot" }
];
const SUPERSEDES = [
  { course_id: U + "ASL 1: Beginning American Sign Language", value: "American Sign Language 1", reviewed_at: "2026-11-01T22:12:49Z", reviewer_email: SAM },
  { course_id: U + "Credit by Exam-Elementary American Sign Language 1", value: "American Sign Language 1", reviewed_at: "2026-11-01T22:12:49Z", reviewer_email: SAM },
  { course_id: U + "Elementary American Sign Language I ASL 001 Cx", value: "American Sign Language 1", reviewed_at: "2026-11-01T22:12:49Z", reviewer_email: SAM },
  { course_id: U + "Intermediate American Sign Language I ASL 003 Cx", value: "American Sign Language Intermediate", reviewed_at: "2026-11-01T22:12:55Z", reviewer_email: SAM },
  { course_id: U + "Intermediate American Sign Language II ASL 004 Cx", value: "American Sign Language Intermediate", reviewed_at: "2026-11-01T22:12:56Z", reviewer_email: SAM },
  { course_id: U + "MA 101 Medical Assistant", value: "Medical Assistant", reviewed_at: "2026-11-20T05:00:00Z", reviewer_email: "cer-procedure-classifier@bot" }
];
const P = "_CREDENTIAL_REVIEW::";
const OVERLAY = [
  // A person's issuer save since the build: the row reads Person at once.
  { course_id: P + "AP Physics", field: "issuing_agency_override", value: "College Board", reviewed_at: "2026-12-02T05:10:00Z", reviewer_email: "sam@example.org" },
  // A procedure's save: Cohort, never Person.
  { course_id: P + "Principles of Emergency Services", field: "issuing_agency_override", value: "California Community Colleges", reviewed_at: "2026-12-02T05:03:51Z", reviewer_email: "cer-procedure-course-identity@bot" },
  // A person's save over a cohort's stamp in the reference: the person's wins.
  { course_id: P + "Principles of Fire and Emergency Services Safety and Survival", field: "training_sites_override", value: "[{\"site\":\"Ben Clark Training Center\"}]", reviewed_at: "2026-12-02T05:12:00Z", reviewer_email: "sam@example.org" },
  // A cleared title (an undo) and a flag are no review.
  { course_id: P + "California Real Estate Salesperson License", field: "unified_title_override", value: "", reviewed_at: "2026-12-02T05:13:00Z", reviewer_email: "sam@example.org" },
  { course_id: P + "Intermediate American Sign Language 2", field: "list_flag", value: "2026-12-02", reviewed_at: "2026-12-02T05:14:00Z", reviewer_email: "sam@example.org" }
];

function rest(url) {
  const u = decodeURIComponent(url);
  if (/kb_curation/.test(url) && /field=eq\.unified_title_supersedes/.test(u) && /course_id=like\._UNCLASSIFIED/.test(u)) return SUPERSEDES;
  if (/kb_curation/.test(url) && /field=eq\.unified_title_assignment/.test(u) && /course_id=like\._UNCLASSIFIED/.test(u)) return ASSIGN;
  if (/kb_curation/.test(url) && /unified_title_assignment/.test(url) && /_UNCLASSIFIED/.test(u)) return SAVED_SINCE;
  if (/kb_curation/.test(url) && /_CREDENTIAL_REVIEW/.test(decodeURIComponent(url))) return OVERLAY;
  return [];
}

// ── the Exhibits tab alone ──
function loadExhibits(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="exhibits-root">Loading</div></body></html>',
    { url: "https://example.org/" + hash, runScripts: "dangerously" });
  const w = dom.window;
  const files = { "kb/exhibits_review.json": REVIEW, "kb/status/commons.json": J("kb/status/commons.json"), "kb/status/exhibit.json": J("kb/status/exhibit.json") };
  w.fetch = function (url) {
    url = String(url);
    const ok = (o) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(o))) });
    if (/\/rest\/v1\//.test(url)) return ok(rest(url));
    const f = files[url.split("?")[0]];
    return f ? ok(f) : Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
  };
  w.CPL_SESSION = { ensureFresh: () => Promise.resolve(null), authHeaders: (x) => Object.assign({ apikey: "anon-key" }, x || {}) };
  w.CPL_TABS = { loadScript: function (s, name, cb) {
    if (s === "credential_reference_data.js") w[name] = JSON.parse(JSON.stringify(CREDREF));
    else if (fs.existsSync(s) && /^commons_(list|page)\.js$/.test(s)) { const e = w.document.createElement("script"); e.textContent = fs.readFileSync(s, "utf8"); w.document.body.appendChild(e); }
    setTimeout(cb, 0);
  } };
  const s = w.document.createElement("script"); s.textContent = fs.readFileSync("exhibits.js", "utf8"); w.document.body.appendChild(s);
  return { w, d: w.document, X: w.CPL_EXHIBITS };
}

// ── College Collections' Exhibits list, over the same held cards and the same saves ──
async function loadWaiting() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/exhibits/titles", runScripts: "dangerously" });
  const w = dom.window, d = w.document;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k === "cpl_team_pass" ? "phrase" : null), setItem: () => {}, removeItem: () => {} }, configurable: true });
  w.CPL_SESSION = { get: () => null, authHeaders: (x) => Object.assign({ apikey: "anon-key" }, x || {}) };
  const files = { "kb/exhibits_review.json": REVIEW, "kb/unified_titles.json": {}, "kb/exhibits_sweep.json": { cards: [] } };
  w.fetch = function (url) {
    url = String(url);
    const live = /\/rest\/v1\//.test(url), body = live ? (/_EXHIBIT_LIST/.test(url) ? [] : rest(url)) : files[url.split("?")[0]], text = JSON.stringify(body || null);
    return Promise.resolve({ ok: !!body, status: body ? 200 : 404, headers: { get: () => null }, text: () => Promise.resolve(text), json: () => Promise.resolve(JSON.parse(text)) });
  };
  ["commons_save.js", "commons_canonical_lists.js"].forEach((f) => { const t = d.createElement("script"); t.textContent = fs.readFileSync(f, "utf8"); d.body.appendChild(t); });
  await w.CPL_CANONICAL_LISTS.boot(d.getElementById("commons-root"), "exhibits/titles"); await settle();
  /* Each row's name, with what its panel says it waits for. */
  const out = [];
  for (let i = 0; i < d.querySelectorAll(".ccol-table tbody .ccol-item-btn").length; i++) {
    const b = d.querySelectorAll(".ccol-table tbody .ccol-item-btn")[i], name = txt(b);
    b.click(); await settle(10);
    const at = Array.from(d.querySelectorAll(".ccol-side .ccol-dt")).filter((e) => txt(e) === "Detail")[0];
    out.push([name, txt(at && at.nextElementSibling)]);
  }
  return out;
}

// ── the Commons tab, as tests/commons_way_back.test.js loads it ──
const PANES = ["commons", "exhibits"];
const COMMONS_SCRIPTS = ["commons_back.js", "commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data_sharing.js", "commons_data_integrations.js",
  "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));
function loadCommons(hash) {
  const files = {};
  ["kb/status/commons.json", "kb/status/program-requirements.json", "kb/status/commons_data.json", "kb/reference/industry_credential_skills.json",
    "kb/status/held_subject_codes.json", "kb/status/local_subject_titles.json"].forEach((f) => { files[f] = J(f); });
  ["exhibit", "cr", "course", "subjects"].forEach((k) => { files["kb/status/" + k + ".json"] = J("kb/status/" + k + ".json"); });
  files["kb/status/cdc_integrations.json"] = { integrations: [] };
  files["kb/exhibits_review.json"] = REVIEW;
  const body = '<a class="skip-link" href="#main">Skip to the content</a>' + PANES.map((t) => '<div class="cpl-tab-pane" id="tab-' + t + '" data-tab="' + t + '"><div class="main-container"><div id="' + t + '-root">Loading</div></div></div>').join("");
  const dom = new JSDOM("<!doctype html><html><head></head><body>" + body + "</body></html>", { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {};
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.scrollTo = () => {};
  w.CPL_SESSION = { get: () => null, isFresh: () => true, authHeaders: (x) => Object.assign({ apikey: "anon-key" }, x || {}) };
  w.fetch = function (url) {
    url = String(url);
    const ok = (o) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(o))) });
    if (/rpc\/commons_handover_summary/.test(url)) return ok([]);
    if (/rest\/v1\//.test(url)) return ok(rest(url));
    const hit = files[url.split("?")[0]];
    return hit ? ok(hit) : Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  COMMONS_SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS };
}

(async function () {
  // ── (1) one held list ──
  const x = loadExhibits("#exhibits/progress");
  await x.X.boot(); await settle();
  const held = x.X._heldTitles().map((h) => h.raw);
  check("(1) the held titles are the file's cards less the one saved since and the conflict", JSON.stringify(held) === JSON.stringify(OPEN), JSON.stringify(held));
  check("(1) the conflict stays open in its own list", x.X._state.data.held.some((h) => h.raw === "ADJU 232" && !x.X._state.done[h.raw]));
  const spec = x.X._progressSpec();
  const att = spec.attention.items.filter((i) => /held for a curator/.test(i.words))[0];
  check("(1) ⭐ Progress's Needs attention counts the same list", att && att.n === OPEN.length, JSON.stringify(att));
  check("(1) the next step it shows carries no typed count", !/\d/.test(String(spec.attention.next || "").split(". ")[0]), spec.attention.next);
  x.w.location.hash = "#exhibits/queue/all"; x.X._routeFromHash(); x.X.render(); await settle();
  const q = txt(x.d.getElementById("exhibits-root"));
  check("(1) ⭐ the Queue's whole-reference lens counts the same list", new RegExp("(^|\\D)" + OPEN.length + " titles the nightly run held for a curator").test(q),
    (q.match(/.{0,20}titles the nightly run held.{0,10}/) || [""])[0]);
  const waits = await loadWaiting(), named = waits.filter((r) => /^Waiting for a title/.test(r[1])).map((r) => r[0]);
  check("(1) ⭐ College Collections waits on the same titles", JSON.stringify(named) === JSON.stringify(OPEN), JSON.stringify(waits));
  check("(1) the conflict waits there under its own words, and nothing else waits", waits.length === OPEN.length + 1 && waits.some((r) => r[0] === "ADJU 232" && r[1] === "Waiting: a saved title and the reference disagree"), JSON.stringify(waits));
  const run = J("kb/status/exhibit.json");
  check("(1) the committed run log's next step names no count", !/\d/.test(run.next_step.title), run.next_step.title);

  // The Priority List's job counts the titles to name from the status file, with a conflict beside them.
  const status = J("kb/status/commons.json"), group = (n, words) => ({ ref: "exhibit", title: "Common Exhibit Reference", n, words, owner: "a curator", open: "#commons/lists/exhibits/titles" });
  status.queue.reasons = [{ key: "unsure", items: [group(2, "titles held for a person"), group(1, "saved assignments the fold holds")] }];
  const p = await require("../scripts/build_priority_items.js").loadPage({ files: { "kb/status/commons.json": status } });
  const job = p.F.jobItems(p.M, p.F.needsModel(p.M), p.M._opts || {}).filter((j) => j.key === "exhibit")[0];
  check("(1) ⭐ the Priority List's job counts the titles to name, the conflict apart", job && job.n === 2, job && job.metric);

  // ── (2) a save is the review ──
  const y = loadExhibits("#exhibits/list");
  await y.X.boot(); await settle();
  await y.X.loadCredentials(); await settle();
  const byUt = {};
  y.X._state.cs.rows.forEach((r) => { byUt[r.ut] = r; });
  const st = (t) => y.X._listStatus(byUt[t]);
  check("(2) ⭐ a person's save since the build reads Person (AP Physics, College Board)", st("AP Physics") === "Person", st("AP Physics"));
  check("(2) a procedure's save since the build reads Cohort, never Person", st("Principles of Emergency Services") === "Cohort", st("Principles of Emergency Services"));
  check("(2) ⭐ a person's save outranks a cohort's stamp in the reference", st("Principles of Fire and Emergency Services Safety and Survival") === "Person",
    st("Principles of Fire and Emergency Services Safety and Survival"));
  check("(2) ⭐ a procedure's title save on a MAP title reads Cohort, never Unreviewed (the 9:03 PM batch)",
    st("California Real Estate Salesperson License") === "Cohort", st("California Real Estate Salesperson License"));
  check("(2) ⭐ Sam's title saves on MAP titles read Person (Elementary American Sign Language 1)", st("Elementary American Sign Language 1") === "Person",
    st("Elementary American Sign Language 1"));
  check("(2) a flag is no review", st("Intermediate American Sign Language 2") === "Person" && st("Medical Assistant") === "Unreviewed",
    st("Intermediate American Sign Language 2") + " " + st("Medical Assistant"));
  const stamp = y.X._listStamp(byUt["AP Physics"]);
  check("(2) the stamp names who and when", stamp && stamp.by === "sam@example.org" && stamp.at === "2026-12-02T05:10:00Z", JSON.stringify(stamp));

  // ── (2b) a title Sam superseded folds into its successor ──
  const vis = y.X._listVisible().map((r) => r.ut);
  check("(2b) ⭐ American Sign Language 1, which Sam's saves replaced, no longer shows as its own row", vis.indexOf("American Sign Language 1") < 0, vis.join(" | "));
  const eas = byUt["Elementary American Sign Language 1"];
  check("(2b) ⭐ its MAP titles count under Elementary American Sign Language 1", vis.indexOf("Elementary American Sign Language 1") >= 0 && y.X._listRawCount(eas) === 5,
    String(y.X._listRawCount(eas)));
  check("(2b) a title his saves send two ways stays (American Sign Language Intermediate)", vis.indexOf("American Sign Language Intermediate") >= 0);
  check("(2b) a procedure's supersedes folds nothing (Medical Assistant)", vis.indexOf("Medical Assistant") >= 0);
  check("(2b) the List counts what it shows", vis.length === CREDREF.unified_titles.length - 1);

  // ── (3) both ways back ──
  for (const hash of ["#exhibits", "#exhibits/queue"]) {
    const z = loadCommons(hash);
    await z.M.boot(); await settle();
    z.w.dispatchEvent(new z.w.CustomEvent("cpl-tab-activated", { detail: { tab: "exhibits" } })); await settle();
    const nav = z.d.querySelector("#tab-exhibits > #cpl-back-needs");
    const links = nav ? Array.from(nav.querySelectorAll("a")).map((l) => txt(l) + "=" + l.getAttribute("href")) : [];
    check("(3) ⭐ " + hash + " carries Back to CPL Commons, then Back to Priority List",
      links.join(" ") === "Back to CPL Commons=#commons Back to Priority List=#commons/lists/assist" && z.d.querySelectorAll("#cpl-back-needs").length === 1, links.join(" "));
  }
  const cd = loadCommons("#collect");
  await cd.M.boot(); await settle();
  const cdl = Array.from(cd.d.querySelectorAll("#tab-commons > #cpl-back-needs a")).map(txt);
  check("(3) College Data Collection opens over College Collections, so it carries no way back", cdl.length === 0, cdl.join("|"));

  let pass = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "  ok  " : "  FAIL ") + name + (ok || why === undefined ? "" : "  — " + why)); if (ok) pass++; }
  console.log("\nexhibits_s764_followups.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
