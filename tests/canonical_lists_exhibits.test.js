// #commons/lists/exhibits saves the titles that wait for a person (Commons views retirement plan, wave 3 item 11). Guards:
//   (1) the held titles and the Another look cards are rows still to curate, and the list's count stays the reference's;
//   (2) Use the proposed title and Keep the current title write the Exhibits tab's own rows, under _UNCLASSIFIED::<raw>;
//   (3) every such row carries reviewed_at: an upsert keeps the FIRST one, and the fold moves a reviewed title only for
//       a newer save; Another look and a conflict also name the title they replace;
//   (4) Edit saves a typed title and issuer; an ASE title brings ASE;
//   (5) a title decided since the nightly files were built is settled, and nothing saves until that read answers, or
//       after it failed;
//   (6) the all-in-one press leaves out a name with no official source and a conflict;
//   (7) a title already in the reference cannot be saved here, and its AI Assist round stays read-only;
//   (8) Hold sits under the list's own key; Undo takes a first title back and restores a reviewed one;
//  (10) a title waiting for a rename saves the credential override the rename dry run reads, never onto a name the
//       reference holds, and a renamed title is a record that saves nothing.
//  (11) Details on a waiting title shows its courses with their descriptions, its MAP exhibits, and a title that names
//       the same agency by another of its names (CDF is CAL FIRE).
// Run from repo root: node tests/canonical_lists_exhibits.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const LISTS = fs.readFileSync("commons_canonical_lists.js", "utf8");
const SAVE = fs.readFileSync("commons_save.js", "utf8");
const ASSIST = fs.readFileSync("commons_assist.js", "utf8");
const results = [];
function check(name, cond, extra) { results.push([name, !!cond]); if (!cond) console.log("FAIL " + name + (extra ? "  " + String(extra).slice(0, 400) : "")); }

const RAW_EMT = "Baldy View ROP Emergency Medical Technician Certification";
const RAW_LOOK = "FTECH 304\tBuilding Construction for Fire Protection - Industry Certification";
const CUR = "Building Construction for Fire Protection (Industry Certification)";
const UT = {
  "emt": { unified_title: "Emergency Medical Technician", reviewed_at: "2026-10-01" },
  "ff": { unified_title: "Firefighter Basic Academy" },
  [RAW_LOOK]: { unified_title: CUR, reviewed_at: "2026-10-01" }
};
const REVIEW = { written_at: "2026-12-23T19:54:55Z", colleges: ["Chaffey College", "Modesto Junior College"], held: [
  { raw: RAW_EMT, step: "Proposed", why: "the classifier is unsure (0.72)", colleges: [0], title: "Emergency Medical Technician", issuer: "California EMSA", credit_recs: [["EMT 11", "7 hours"]] },
  { raw: "Fire Officer 3 ", step: "Proposed", why: "the classifier is unsure (0.70)", title: "Fire Officer 3", issuer: "California State Fire Training", needs_official_name: true },
  { raw: "Auto \"Parts\"", step: "Conflict with the reference", why: "", title: "Parts Specialist", saved: "Truck Parts", issuer: "ASE Board" }
] };
const SWEEP = { generated_at: "2026-12-23T18:01:50Z", cards: [
  { id: "32a", current: CUR, proposed: "Building Construction for Fire Protection", why: ["drops a method word"], issuer: "California Community Colleges",
    proposed_exists: true, proposed_locals: 8, locals: [{ raw: RAW_LOOK, colleges: ["Modesto Junior College"], course: "FIR 104", credit: "3 hours" }] }
] };
/* A conflict exists because a title was saved: its older row is live. With no row the save was cleared, which settles it. */
const PARTS = { course_id: "_UNCLASSIFIED::Auto \"Parts\"", field: "unified_title_assignment", value: "Truck Parts", reviewed_at: "2026-12-01T00:00:00Z" };
function jsonRes(body, status) {
  const text = JSON.stringify(body);
  return { ok: (status || 200) < 300, status: status || 200, headers: { get: function () { return null; } },
    text: function () { return Promise.resolve(text); }, json: function () { return Promise.resolve(body); } };
}
function mount(opts) {
  opts = opts || {};
  const dom = new JSDOM("<!doctype html><html><head></head><body><div id=\"commons-root\"></div></body></html>",
    { url: "https://cpl-initiative.github.io/cpl-project-tracker/index.html#commons/lists/exhibits", runScripts: "dangerously" });
  const w = dom.window;
  Object.defineProperty(w, "localStorage", { value: { getItem: function (k) { return k === "cpl_team_pass" ? "p" : null; }, setItem: function () {}, removeItem: function () {} }, configurable: true });
  const s = opts.signedOut ? null : { access_token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0In0.signaturevalueextra-long-enough", email: "reviewer@example.edu" };
  w.CPL_SESSION = { get: function () { return s; }, isFresh: function () { return !!s; }, ensureFresh: function () { return Promise.resolve(s); },
    authHeaders: function (extra) { return Object.assign({ apikey: "anon" }, extra || {}); } };
  w.prompt = function () { return "ask the college"; };
  const writes = [], reads = [];
  w.fetch = function (url, init) {
    const u = String(url), method = (init && init.method) || "GET";
    if (method !== "GET") {
      const body = init.body ? JSON.parse(init.body) : null;
      writes.push({ url: decodeURIComponent(u), method: method, body: body });
      return Promise.resolve(jsonRes(method === "DELETE" ? [{ course_id: "x", field: "y" }] : body));
    }
    if (/unified_titles\.json/.test(u)) return Promise.resolve(jsonRes(opts.ut || UT));
    if (/commons_filters\.json/.test(u) && opts.filters) return Promise.resolve(jsonRes(opts.filters));
    if (/exhibits_review\.json/.test(u)) return Promise.resolve(opts.noReview ? jsonRes({}, 404) : jsonRes(opts.review || REVIEW));
    if (/exhibits_related\.json/.test(u)) return Promise.resolve(jsonRes(opts.related || {}));
    if (/exhibits_sweep\.json/.test(u)) return Promise.resolve(jsonRes(SWEEP));
    if (/title_abbreviations\.json/.test(u)) return Promise.resolve(jsonRes(JSON.parse(fs.readFileSync("kb/title_abbreviations.json", "utf8"))));
    if (/cer_classified\.json/.test(u)) return Promise.resolve(jsonRes({ records: {} }));
    if (/rest\/v1\/kb_curation/.test(u)) {
      reads.push(decodeURIComponent(u));
      if (opts.hang) return new Promise(function () {});
      if (opts.failRead) return Promise.resolve(jsonRes({ message: "no" }, 500));
      if (opts.wide && /course_id=like\._CREDENTIAL_REVIEW/.test(decodeURIComponent(u))) return opts.wide === "fails" ? Promise.resolve(jsonRes({ message: "no" }, 500)) : new Promise(function () {});
      return Promise.resolve(jsonRes(/course_id=in\./.test(u) ? (opts.live || [PARTS]) : (opts.holds || [])));
    }
    return Promise.resolve(jsonRes([], 404));
  };
  [SAVE, ASSIST, LISTS].forEach(function (src) { const el = w.document.createElement("script"); el.textContent = src; w.document.body.appendChild(el); });
  return { w: w, d: w.document, writes: writes, reads: reads };
}
const tick = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
async function settle() { for (let i = 0; i < 30; i++) await tick(); }
async function open(m, tail) {
  await m.w.CPL_CANONICAL_LISTS.boot(m.d.getElementById("commons-root"), "exhibits" + (tail || ""));
  await settle();
}
async function curate(m, tail) { await open(m, tail); m.d.querySelector(".ccol-curate").click(); await settle(); }
function card(m, words) { return Array.prototype.filter.call(m.d.querySelectorAll(".ccol-side .ccol-card[data-ccol-card]"), function (c) { return c.getAttribute("data-ccol-card").indexOf(words) >= 0; })[0]; }
function btn(node, text) { return Array.prototype.filter.call(node.querySelectorAll("button"), function (b) { return b.textContent.trim() === text; })[0]; }
async function press(node, text) { btn(node, text).click(); await settle(); }
function side(m) { return m.d.querySelector(".ccol-side"); }
function rowsOf(m) { return m.writes.filter(function (x) { return x.method === "POST"; }).reduce(function (a, x) { return a.concat(x.body); }, []); }
function val(rows, raw, f) { const r = rows.filter(function (x) { return x.course_id === "_UNCLASSIFIED::" + raw && x.field === f; })[0]; return r && r.value; }
/* The filters stand in two drop-downs (Sam, 2026-12-29: "putting them all in a multi-select drop down"). Opens one, 0 for Show and 1 for CPL
   type, and reads each box as "its words (its count)". */
function picks(m, i) {
  const b = m.d.querySelector("#ccol-menu-" + i + "-b");
  if (!b) return "";
  if (b.getAttribute("aria-expanded") !== "true") b.click();
  return Array.from(m.d.querySelectorAll("#ccol-menu-" + i + " label")).map(function (l) { return l.children[1].textContent + " (" + l.children[2].textContent + ")"; }).join("; ");
}
function pick(m, id) { const t = m.d.querySelector("[data-pick=\"" + id + "\"]"); t.checked = !t.checked; t.dispatchEvent(new m.w.Event("change", { bubbles: true })); }
const fresh = function (r) { return r.reviewed_at && Math.abs(Date.now() - Date.parse(r.reviewed_at)) < 60000; };

(async function () {
  // (1)
  let m = mount();
  await open(m);
  check("(1) ⭐ the pill counts the reference's titles, never the waiting rows", m.d.querySelector("#ccol-tab-exhibits .ccol-pill").textContent === "3");
  const words = picks(m, 0);
  check("(1) ⭐ the two queues are filters with their counts", /Waiting for a title \(3\)/.test(words) && /Another look \(1\)/.test(words), words);
  m = mount();
  await open(m, "/look");
  check("(1) #commons/lists/exhibits/look opens on the Another look rows alone, with the proposed title in the row",
    m.d.querySelectorAll(".ccol-table tbody tr").length === 1 && /Not curated/.test(m.d.querySelector(".ccol-table tbody").textContent) &&
    /drops a method word/.test(side(m).textContent) && m.w.CPL_CANONICAL_LISTS.address() === "commons/lists/exhibits/look");

  // (2) (3) a first title
  m = mount();
  await curate(m);
  check("(2) a waiting title comes before a title already in the reference", /title:|look:/.test(m.d.querySelector(".ccol-side .ccol-card[data-ccol-card]").getAttribute("data-ccol-card")));
  await press(card(m, RAW_EMT), "Use the proposed title");
  let r = rowsOf(m);
  check("(2) ⭐ the proposed title and its issuer save under the raw title", r.length === 2 &&
    val(r, RAW_EMT, "unified_title_assignment") === "Emergency Medical Technician" && val(r, RAW_EMT, "issuing_agency_assignment") === "California EMSA", JSON.stringify(r));
  check("(3) ⭐ both rows carry this moment as reviewed_at and the signed-in email", r.every(fresh) && r.every(function (x) { return x.reviewer_email === "reviewer@example.edu"; }));
  check("(2) the saved title leaves the queue and its filter count", !card(m, RAW_EMT) && /Waiting for a title \(2\)/.test(picks(m, 0)));
  m = mount();
  await curate(m);
  await press(card(m, "Fire Officer 3 "), "Keep the current title");
  r = rowsOf(m);
  check("(2) ⭐ Keep saves the title as its own, trimmed, under the raw key with its trailing space",
    val(r, "Fire Officer 3 ", "unified_title_assignment") === "Fire Officer 3" && !r.some(function (x) { return x.field === "unified_title_supersedes"; }));

  // (3) Another look, and a conflict
  m = mount();
  await curate(m, "/look");
  await press(card(m, "look:32a"), "Use the proposed title");
  r = rowsOf(m);
  check("(3) ⭐ Another look's change names the title it replaces, newer than the review", r.length === 3 && r.every(fresh) &&
    val(r, RAW_LOOK, "unified_title_assignment") === "Building Construction for Fire Protection" && val(r, RAW_LOOK, "unified_title_supersedes") === CUR, JSON.stringify(r));
  m = mount();
  await curate(m, "/look");
  await press(card(m, "look:32a"), "Keep the current title");
  r = rowsOf(m);
  check("(2) ⭐ Another look's keep saves the proposal declined, and no assignment", r.length === 1 && r[0].field === "title_sweep_kept" &&
    r[0].value === "Building Construction for Fire Protection" && fresh(r[0]));
  m = mount();
  await curate(m);
  await press(card(m, "Auto \"Parts\""), "Keep the current title");
  r = rowsOf(m);
  check("(3) ⭐ a conflict kept: the saved title over the reviewed one, which it names",
    val(r, "Auto \"Parts\"", "unified_title_assignment") === "Truck Parts" && val(r, "Auto \"Parts\"", "unified_title_supersedes") === "Parts Specialist" && r.every(fresh));

  // (4) Edit
  m = mount();
  await curate(m);
  await press(card(m, RAW_EMT), "Edit");
  let boxes = card(m, RAW_EMT).querySelectorAll("input");
  check("(4) Edit opens the title and the issuer, each labeled", boxes.length === 2 && boxes[0].getAttribute("aria-label") === "Canonical title" &&
    boxes[1].getAttribute("aria-label") === "Issuer" && boxes[1].value === "California EMSA");
  boxes[0].value = "Emergency  Medical Responder "; boxes[0].dispatchEvent(new m.w.Event("input"));
  boxes[1].value = "NREMT"; boxes[1].dispatchEvent(new m.w.Event("input"));
  await press(card(m, RAW_EMT), "Save");
  r = rowsOf(m);
  check("(4) ⭐ the typed title and issuer save", val(r, RAW_EMT, "unified_title_assignment") === "Emergency Medical Responder" && val(r, RAW_EMT, "issuing_agency_assignment") === "NREMT");

  // (5) decided since the build; the read pending or failed
  const live = [{ course_id: "_UNCLASSIFIED::" + RAW_EMT, field: "unified_title_assignment", value: "EMT", reviewed_at: "2026-12-23T20:00:00Z" },
    PARTS, { course_id: "_UNCLASSIFIED::" + RAW_LOOK, field: "unified_title_supersedes", value: CUR, reviewed_at: "2026-12-01T00:00:00Z" }];
  m = mount({ live: live });
  await curate(m);
  check("(5) ⭐ a title saved since the build is settled; an older conflict and an older look stay open",
    !card(m, RAW_EMT) && card(m, "Auto \"Parts\"") && card(m, "look:32a"));
  check("(5) the read asks only for the waiting titles' own keys, quotes escaped, and never the reviewer's email",
    m.reads.some(function (u) { return u.indexOf('"_UNCLASSIFIED::Auto \\"Parts\\""') >= 0; }) && !m.reads.some(function (u) { return /reviewer_email/.test(u); }));
  m = mount({ live: [] });
  await curate(m);
  check("(5) a conflict whose saved title was cleared is settled", !card(m, "Auto \"Parts\"") && card(m, RAW_EMT));
  /* The rest of "a decided title stays decided" (#3223; Sam, 2026-11-13: "I changed those las positas exhibits in the exhibit commons and
     think we have a loop going"), which the Exhibits tab's own test held until its List left. */
  m = mount({ live: [Object.assign({}, live[0], { value: "" }), PARTS] });
  await curate(m);
  check("(5) an emptied save is no decision: the title waits again, with its proposal", card(m, RAW_EMT) && /Emergency Medical Technician/.test(card(m, RAW_EMT).textContent));
  const ODD = "Industry Training Evidence for KIN 6, \"Personal\" (Trainer) \\ 1";
  m = mount({ review: Object.assign({}, REVIEW, { held: REVIEW.held.concat([{ raw: ODD, step: "Proposed", why: "", title: "Stale Proposal", issuer: "" }]) }),
    live: [PARTS, { course_id: "_UNCLASSIFIED::" + ODD, field: "unified_title_assignment", value: "Personal Trainer", reviewed_at: "2026-12-23T20:00:00Z" }] });
  await curate(m);
  check("(5) ⭐ a title with a comma, quotes, brackets and a backslash is asked for and settled by its exact words",
    m.reads.some(function (u) { return (u.match(/"(?:[^"\\]|\\.)*"/g) || []).some(function (q) { return q.slice(1, -1).replace(/\\(.)/g, "$1") === "_UNCLASSIFIED::" + ODD; }); }) && !card(m, "KIN 6"));
  m = mount({ live: live.slice(0, 2).concat([{ course_id: "_UNCLASSIFIED::" + RAW_LOOK, field: "unified_title_supersedes", value: CUR, reviewed_at: "2026-12-23T19:00:00Z" },
    { course_id: "_UNCLASSIFIED::" + RAW_LOOK, field: "unified_title_assignment", value: "Building Construction for Fire Protection", reviewed_at: "2026-12-23T19:00:00Z" }]) });
  await curate(m);
  check("(5) ⭐ a title changed in Another look since the nightly check is settled", !card(m, "look:32a") && card(m, "Auto \"Parts\""));
  m = mount({ live: [{ course_id: "_UNCLASSIFIED::" + RAW_LOOK, field: "title_sweep_kept", value: "x", reviewed_at: "2026-12-23T19:00:00Z" }] });
  await curate(m, "/look");
  check("(5) a keep made after the nightly check closes its card", !card(m, "look:32a"));
  m = mount({ hang: true });
  await curate(m);
  check("(5) ⭐ while the saved titles are being read, no title can be saved", btn(card(m, RAW_EMT), "Use the proposed title").disabled === true);
  await press(card(m, RAW_EMT), "Keep the current title");
  check("(5) and a press says why, writing nothing", m.writes.length === 0 && /Saving waits until/.test(card(m, RAW_EMT).textContent));
  m = mount({ failRead: true });
  await curate(m);
  await press(card(m, RAW_EMT), "Keep the current title");
  check("(5) ⭐ after a failed read saving stays off, in words, and nothing is written", m.writes.length === 0 && /Saving is off/.test(side(m).textContent));
  /* COBIx, #5563: every saved combination is read for one filter. That wide read must not decide whether a title can be saved. */
  for (const wide of ["fails", "never answers"]) {
    m = mount({ wide: wide });
    const later = m.w.setTimeout;
    m.w.setTimeout = function (fn, ms) { return later.call(m.w, fn, ms === 10000 ? 1 : ms); };   /* its 10 seconds pass at once */
    await curate(m);
    check("(5) ⭐ when the wide read of combinations " + wide + ", saving stays on", btn(card(m, RAW_EMT), "Use the proposed title").disabled === false && !/Saving (is off|waits)/.test(side(m).textContent), side(m).textContent.slice(0, 200));
  }
  m = mount({ noReview: true });
  await open(m);
  check("(5) a queue file that does not load is named, and the reference still draws",
    /could not be read/.test(m.d.querySelector(".ccol-err").textContent) && m.d.querySelector("#ccol-tab-exhibits .ccol-pill").textContent === "3");

  // (6)
  m = mount();
  await curate(m);
  await press(side(m), "Use the proposed titles for all 2");
  r = rowsOf(m);
  check("(6) ⭐ the press for all leaves out the unsourced name, the conflict and the reference's own titles",
    val(r, RAW_EMT, "unified_title_assignment") && val(r, RAW_LOOK, "unified_title_assignment") && !val(r, "Fire Officer 3 ", "unified_title_assignment") &&
    !val(r, "Auto \"Parts\"", "unified_title_assignment") && r.length === 5);

  // (7)
  m = mount();
  await curate(m);
  const own = card(m, "Firefighter Basic Academy");
  check("(7) ⭐ a title already in the reference has no save control here, and says where to change it",
    own && !btn(own, "Use the proposed title") && !btn(own, "Edit") && !btn(own, "Hold") && /Correct it, in its details, renames it or joins it to another/.test(own.textContent) && !/on the Exhibits tab/.test(own.textContent));
  await press(own, "AI Assist");
  check("(7) its AI Assist round saves nothing", !btn(side(m), "Accept") && /this round saves nothing/.test(side(m).textContent));
  m = mount({ signedOut: true });
  await curate(m);
  check("(7) with the team phrase alone no save control is drawn", !btn(side(m), "Use the proposed title") && /Sign in to save/.test(side(m).textContent));

  // (8)
  m = mount();
  await curate(m);
  await press(card(m, RAW_EMT), "Hold");
  r = rowsOf(m);
  check("(8) ⭐ Hold sits under the list's own key, never the raw title's", r.length === 1 && r[0].course_id === "_EXHIBIT_LIST::title:" + RAW_EMT && r[0].field === "list_hold");
  m = mount();
  await curate(m);
  await press(card(m, RAW_EMT), "AI Assist");
  await press(side(m), "Accept");
  await press(side(m), "Undo");
  const del = m.writes.filter(function (x) { return x.method === "DELETE"; }).map(function (x) { return x.url; }).join("\n");
  check("(8) ⭐ Undo takes back the first title and its issuer, the person's own rows only",
    /field=eq\.unified_title_assignment/.test(del) && /field=eq\.issuing_agency_assignment/.test(del) && !/canonical_subj4/.test(del) &&
    /reviewer_email=eq\.reviewer@example\.edu/.test(del), del);
  m = mount();
  await curate(m, "/look");
  await press(card(m, "look:32a"), "AI Assist");
  await press(side(m), "Accept");
  const before = rowsOf(m).length;
  await press(side(m), "Undo");
  r = rowsOf(m).slice(before);
  check("(8) ⭐ Undo over a reviewed title writes the reviewed title back, superseding nothing",
    val(r, RAW_LOOK, "unified_title_assignment") === CUR && val(r, RAW_LOOK, "unified_title_supersedes") === "" && r.every(fresh), JSON.stringify(r));

  /* COBIx on #5359: Undo writes the saved title again, newer than the build, so its time alone must not settle the card. */
  const undone = [Object.assign({}, PARTS, { reviewed_at: "2026-12-31T00:00:00Z" }),
    { course_id: PARTS.course_id, field: "unified_title_supersedes", value: "", reviewed_at: "2026-12-31T00:00:00Z" }];
  m = mount({ live: undone });
  await curate(m);
  check("(8) ⭐ a conflict whose decision was undone is still open after a reload", !!card(m, "Auto \"Parts\""));
  m = mount({ live: [undone[0], Object.assign({}, undone[1], { value: "Parts Specialist" })] });
  await curate(m);
  check("(8) a conflict kept since the build is settled", !card(m, "Auto \"Parts\"") && !!card(m, RAW_EMT));

  // (10)
  const REL = { generated_at: "2026-12-23T18:00:00Z", rule: { words: "The official name first", date: "2026-11-11" }, titles: [["ASE A1: Engine Repair"], ["Chassis: MIL4"], ["Taken (ASE MIL9)"]],
    batches: [{ id: "ase", format: "<name> (ASE <code>)", rows: [
      { current: "Chassis: MIL4", proposed: "Chassis (ASE MIL4)", kind_label: "Not the official name", why: "", issuer: "ASE Board", locals: 1, adopted: 1 },
      { current: "ASE A1: Engine Repair", proposed: "", kind_label: "More than one test", why: "names several", issuer: "ASE Board", locals: 14, adopted: 27 }] }],
    families: { "ASE Certificate Bundles": { issuer: "ASE Board", exceptions: [{ title: "ASE Bundle: A6 or T6", mix: "A6 or T6", tests: [], "with": [], why: "an or" }] } } };
  const cred = function (rows, t, f) { const x = rows.filter(function (y) { return y.course_id === "_CREDENTIAL_REVIEW::" + t && y.field === f; })[0]; return x && x.value; };
  m = mount({ related: REL });
  await curate(m, "/rename");
  check("(10) the batch and the mix no parser reads are rows to rename", !!card(m, "rename:Chassis: MIL4") && !!card(m, "rename:ASE A1") && !!card(m, "rename:ASE Bundle: A6 or T6"));
  check("(10) a row with no proposal cannot be accepted", btn(card(m, "rename:ASE A1"), "Use the proposed title").disabled);
  await press(card(m, "rename:ASE A1"), "Edit");
  boxes = card(m, "rename:ASE A1").querySelectorAll("input");
  check("(10) Edit opens on the current title, with no issuer box", boxes.length === 1 && boxes[0].value === "ASE A1: Engine Repair");
  boxes[0].value = "Taken (ASE MIL9)"; boxes[0].dispatchEvent(new m.w.Event("input"));
  await press(card(m, "rename:ASE A1"), "Save");
  check("(10) ⭐ a rename onto a title the reference holds saves nothing and says why", !rowsOf(m).length && /already in the reference/.test(card(m, "rename:ASE A1").textContent), card(m, "rename:ASE A1").textContent);
  await press(card(m, "rename:Chassis"), "Use the proposed title");
  r = rowsOf(m);
  check("(10) ⭐ a rename saves the credential override alone, stamped", r.length === 1 && cred(r, "Chassis: MIL4", "unified_title_override") === "Chassis (ASE MIL4)" && fresh(r[0]), JSON.stringify(r));
  m = mount({ related: REL });
  await curate(m, "/rename");
  await press(card(m, "rename:ASE A1"), "Keep the current title");
  r = rowsOf(m);
  check("(10) ⭐ a kept title saves the keep that takes it out of the next batch", r.length === 1 && cred(r, "ASE A1: Engine Repair", "cert_rename_kept") === "ASE A1: Engine Repair", JSON.stringify(r));
  m = mount({ related: REL, live: [{ course_id: "_CREDENTIAL_REVIEW::Chassis: MIL4", field: "unified_title_override", value: "Chassis (ASE MIL4)", reviewed_at: "2026-12-31T00:00:00Z" }] });
  await curate(m, "/rename");
  check("(10) a rename saved since the build is settled", !card(m, "rename:Chassis") && !!card(m, "rename:ASE A1"));
  const allOf = function (x) { return (/All \(([\d,]+)\)/.exec(x.d.querySelector(".ccol-tools").textContent) || [])[1]; };
  m = mount({ related: REL });
  await open(m);
  const without = allOf(m);
  REVIEW.review_list = [{ title: "Water Supply", kind: "dead retire", words: "Joined to a title, and no exhibit carries either name today.", now: "" },
    { title: "Old Welding", kind: "dead end", words: "Renamed. Its exhibit is in use under the new name.", now: "Welding" }];
  m = mount({ related: REL });
  await open(m, "/renamed");
  check("(10) ⭐ a past name is a record: its own rows, its name in use today beside it, nothing to curate and no button that says so",
    m.d.querySelectorAll(".ccol-table tbody tr").length === 2 && /Old Welding\s*WeldingPast name/.test(m.d.querySelector(".ccol-table tbody").textContent)
    && /Name in use today/.test(m.d.querySelector(".ccol-table thead").textContent) && !/Common subject/.test(m.d.querySelector(".ccol-table thead").textContent)
    && !!m.d.querySelector("#ccol-past") && !m.d.querySelector(".ccol-curate") && !/urated/.test(m.d.querySelector(".ccol-table tbody").textContent),
    m.d.querySelector(".ccol-table").textContent.slice(0, 300));
  check("(10) ⭐ no count of exhibits takes a past name in", allOf(m) === without && without != null, allOf(m) + " beside " + without);
  await open(m);
  check("(10) ⭐ and the list of all exhibits leaves them out", !/Water Supply|Old Welding/.test(m.d.querySelector(".ccol-table tbody").textContent));

  // (11)
  Object.assign(REVIEW.held[0], { ids: ["MAPICI-BVRE-1-001"], local_courses: [[0, "EMT 11", "Emergency Medical Technician", 7, "CCC1", "7 hours in EMT", "Trains students to recognize the signs and symptoms of illness and of traumatic injuries, and to give care."],
    [1, "NC 5", "", 0, "", "", "Short."]] });
  REVIEW.held.push({ raw: "Fire CDF Academy", step: "Proposed", title: "CDF Fire Academy", issuer: "" });
  const DUP = { titles: [["CAL FIRE Firefighter Academy"], ["CAL FIRE Hazmat"], ["Welding"]] };
  async function details(raw) {
    const mm = mount({ related: DUP });
    await open(mm, "/titles");
    Array.from(mm.d.querySelectorAll(".ccol-table tbody tr")).find(function (tr) { return tr.textContent.indexOf(raw) >= 0; }).querySelector("button, a, td").click();
    await settle();
    return side(mm);
  }
  let det = await details(RAW_EMT), cb = det.querySelector("[data-courses]");
  check("(11) ⭐ the courses behind a waiting title show their own title, college, units and description",
    cb && /Emergency Medical Technician\nChaffey College, EMT 11, 7 units\nCredit recommendation: 7 hours in EMT\nCatalog description: Trains students/.test(cb.textContent), cb && cb.textContent);
  check("(11) a noncredit course's description reads as a lead only", cb && /No course title on file\nModesto Junior College, NC 5, Noncredit[^]*lead only/.test(cb.textContent));
  check("(11) its MAP exhibit is named", det.querySelector("[data-map-ids]") && /MAPICI-BVRE-1-001/.test(det.querySelector("[data-map-ids]").textContent));
  check("(11) a title with no known alias is not flagged", !/Possible duplicate/.test(det.textContent));
  det = await details("Fire CDF Academy");
  check("(11) ⭐ a title naming the same agency another way is flagged, and another of its programs is not",
    /Possible duplicateCAL FIRE Firefighter Academy\. CDF and CAL FIRE are one agency\. A flag only/.test(det.textContent), det.textContent.slice(0, 600));

  // (14) What a title's row says, what Find matches in it, and the old Exhibits list's filters (retirement item 12, part 2).
  const FACTS = {
    ut: { "Welding Cert D1.1 (AWS)": { unified_title: "AWS Certified Welder", confidence_title: 0.95 }, "Weld cert misc": { unified_title: "AWS Certified Welder", confidence_title: 0.41 },
      "AWS CW": { unified_title: "AWS Certified Welder", confidence_title: 0.3, reviewed_at: "2026-10-01" }, "WELD 101 Intro": { unified_title: "Introductory Welding", confidence_title: 0.9, quality_flag: "suspect_course_as_exhibit" }, "WELD 102\tShop  Basics ": { unified_title: "Introductory Welding", confidence_title: 0.9 } },
    related: { issuers: ["American Welding Society"], paths: { ic: { words: "industry certification" }, cx: { words: "credit by exam" } },
      titles: [["AWS Certified Welder", 0, 3, 5, 0, ["Certified Welder (AWS)"], [["ic", 4], ["cx", 1], ["zz", 2]]], ["Introductory Welding", -1, 1, 0]] },
    filters: { exhibits: { nocredit: ["Introductory Welding"], noagency: ["Introductory Welding"], statewide: ["AWS Certified Welder"] } } };
  const shownBy = async function (tail) { const q = mount(FACTS); await open(q, tail); return Array.from(q.d.querySelectorAll(".ccol-table tbody tr")).map(function (tr) { return tr.textContent; }).join("|"); };
  const fm = mount(FACTS); await open(fm, "/titles"); await open(fm, "");
  const rowOf = function (q, words) { return Array.from(q.d.querySelectorAll(".ccol-table tbody tr")).find(function (tr) { return tr.textContent.indexOf(words) >= 0; }); };
  rowOf(fm, "AWS Certified Welder").querySelector("button, a, td").click(); await settle();
  const said = side(fm).textContent;
  check("(14) ⭐ a title's details name its issuer, its colleges, its paths, the most used first (a path with no words reads as its code), and its earlier names", /American Welding Society/.test(said) && /articulate it\s*5/.test(said) && /Industry cert 4\s*zz 2\s*Credit by exam 1/.test(said) && /Certified Welder \(AWS\)/.test(said), said.slice(0, 700));
  check("(14) ⭐ …and the MAP titles under it, the least sure first, a curated one said so", /Weld cert misc\s*\(COBI is 41 sure\)[^]*Welding Cert D1\.1 \(AWS\)\s*\(COBI is 95 sure\)[^]*AWS CW\s*\(curated\)/.test(said), said.slice(0, 900));
  check("(14) ⭐ what a title holds comes before what it lacks", said.indexOf("American Welding Society") > 0 && said.indexOf("American Welding Society") < said.indexOf("No description, outcomes or skills on file yet"), said.slice(0, 500));
  check("(14) ⭐ and what it lacks takes one line, never four (Sam, 2026-12-29: \"just making it generally more readable\")", (said.match(/on file yet/g) || []).length === 1 && !/are stored on this record/.test(said), said.slice(-400));
  check("(14) ⭐ a short fact stands on its name's line", Array.from(side(fm).querySelectorAll(".ccol-fact > .ccol-dt")).map(function (n) { return n.textContent; }).indexOf("Issuer") >= 0);
  rowOf(fm, "Introductory Welding").querySelector("button, a, td").click(); await settle();
  check("(14) ⭐ a title with no issuer says so, never another title's", /Issuer\s*None on file/.test(side(fm).textContent), side(fm).textContent.slice(0, 400));
  check("(14) ⭐ a MAP title with spacing to correct is shown as typed, with the place of each fault",
    side(fm).textContent.indexOf("Spacing to correct in MAPWELD 102\tShop  Basics  (a tab after WELD 102; a space at the end; two spaces in a row after 102 Shop)") >= 0, side(fm).textContent.slice(0, 900));
  check("(14) a title with no such fault says nothing of spacing", said.indexOf("Spacing to correct") < 0);
  const kinds = JSON.parse(fs.readFileSync("kb/exhibit_title_spacing.json", "utf8")).titles, WORD = { tab: "a tab", line_break: "a line break", nonbreaking_space: "a non-breaking space", leading: "a space at the start", trailing: "a space at the end", doubled: "two spaces", after_bracket: "a space after an opening" };
  const spacingOf = fm.w.CPL_CANONICAL_LISTS._spacing, every = Object.keys(JSON.parse(fs.readFileSync("kb/unified_titles.json", "utf8")));
  const apart = every.filter(function (t) { const got = spacingOf(t), want = (kinds[t] || {}).kinds || []; return got.length !== want.length || !want.every(function (k) { return got.some(function (w) { return w.indexOf(WORD[k]) === 0; }); }); });
  check("(14) ⭐ every MAP title on file reads the same faults as kb/_exhibit_title_spacing.py", every.length > 5000 && !apart.length, apart.length + " apart, such as " + JSON.stringify(apart[0]));
  const find = fm.d.querySelector("#ccol-search") || fm.d.querySelector("input[type=search]");
  for (const [typed, hit] of [["d1.1", "AWS Certified Welder"], ["american welding", "AWS Certified Welder"], ["weld 101", "Introductory Welding"]]) {
    find.value = typed; find.dispatchEvent(new fm.w.Event("input", { bubbles: true })); await new Promise(function (r) { setTimeout(r, 400); }); await settle();
    const rows = Array.from(fm.d.querySelectorAll(".ccol-table tbody tr")).map(function (tr) { return tr.textContent; });
    check("(14) ⭐ Find reads " + typed + ", which only a MAP title or the issuer holds", rows.length === 1 && rows[0].indexOf(hit) >= 0, rows.join("|").slice(0, 200));
  }
  for (const [word, one] of [["noagency", "Introductory Welding"], ["statewide", "AWS Certified Welder"], ["flagged", "Introductory Welding"], ["low", "AWS Certified Welder"], ["spacing", "Introductory Welding"]]) {
    const got = await shownBy("/" + word);
    check("(14) ⭐ the filter " + word + " shows the titles it names, and no other", got.indexOf(one) >= 0 && got.split("|").length === 1, got.slice(0, 200));
  }

  // (15) What counts as curated (Sam, 2026-12-26, on 3D Animation 1): a save on a credential is the review of its title, a person's or a batch's.
  // A title nobody has checked says how sure COBI is, and proposes a name only when the name differs from its own.
  const at = "2026-12-16", LONG = "Cooperative Work Experience in Agriculture, Natural Resources and Environmental Horticulture for Returning Students and Working Adults";
  const by = function (u, sure, who, kind) { return Object.assign({ unified_title: u, confidence_title: sure }, who ? { reviewed_at: at, reviewed_by: who } : {}, kind ? { review_kind: kind } : {}); };
  const SV = {
    ut: { "3D Animation": by("3D Animation 1", 0.6), "Single Camera": by("Single Camera Production", 0.7), "Untouched": by("Untouched 1", 0.6), "Untouched II": by("Untouched 1", 0.45),
      "COBI only": by("COBI Only", 0.95, "exhibit-ai-checked@bot", "ai_checked"), "A rule": by("A Rule", 0.8, "cer-procedures@bot"), "A person": by("A Person", 0.8, "someone@example.org"),
      "COBI then a person": by("COBI Then Person", 0.95, "exhibit-ai-checked@bot", "ai_checked"), "A person then a batch": by("A Person Then Batch", 0.8, "someone@example.org"), "Abbott": by("An Abbott", 0.8, "abbott@example.org"), [LONG]: by(LONG, 0.7) },
    related: { issuers: [], paths: {}, titles: [["3D Animation 1", -1, 1, 2, 0, [], [], 2], ["Single Camera Production", -1, 1, 1, 0, [], [], 1], ["Untouched 1", -1, 2, 1, 0], ["COBI Only", -1, 1, 1, 0],
      ["A Rule", -1, 1, 1, 0], ["A Person", -1, 1, 1, 0], ["COBI Then Person", -1, 1, 1, 0, [], [], 2], ["A Person Then Batch", -1, 1, 1, 0, [], [], 1], ["An Abbott", -1, 1, 1, 0], [LONG, -1, 1, 1, 0]] } };
  const sm = mount(SV); await open(sm, "/titles"); await open(sm, "");
  const says = async function (title) { rowOf(sm, title).querySelector("button, a, td").click(); await settle(); return { row: rowOf(sm, title).textContent, side: side(sm).textContent }; };
  for (const [title, detail] of [["3D Animation 1", "Reviewed by a person"], ["Single Camera Production", "Stamped by a procedure"], ["COBI Only", "AI-checked"], ["A Rule", "Stamped by a procedure"],
    ["A Person", "Reviewed by a person"], ["COBI Then Person", "Reviewed by a person"], ["A Person Then Batch", "Reviewed by a person"], ["An Abbott", "Reviewed by a person"]]) {
    const g = await says(title);
    check("(15) ⭐ " + title + " is curated, and its details say who checked it: " + detail, /Status\s*Curated/.test(g.side) && g.side.indexOf("Detail" + detail) >= 0 && g.row.indexOf("Not curated") < 0, g.side.slice(0, 500));
  }
  check("(15) ⭐ a saved title no longer says that a local title under it waits for a review", !/not reviewed yet/.test((await says("3D Animation 1")).side));
  check("(15) ⭐ …nor how sure COBI was of a local title under it", !/COBI is \d+ sure/.test((await says("3D Animation 1")).side));
  const un = await says("Untouched 1");
  check("(15) …while a title nobody has checked keeps that figure beside each local title", /COBI is 60 sure/.test(un.side) && /COBI is 45 sure/.test(un.side), un.side.slice(0, 700));
  check("(15) ⭐ a title nobody has checked is not curated, and says how sure COBI is of it at its least sure", /Status\s*Not curated/.test(un.side) && /COBI is 45% sure of this name, and no one has checked it yet/.test(un.side), un.side.slice(0, 500));
  check("(15) …and it still counts the local titles that wait", /Local titles not reviewed yet\s*2/.test(un.side), un.side.slice(0, 700));
  check("(15) ⭐ …and it proposes nothing, because the name would be its own", !/Proposed title/.test(un.side) && un.row.split("Untouched 1").length === 2, un.row);
  const lg = await says(LONG);
  check("(15) …nor does a long name, which used to come back cut short", !/Proposed title/.test(lg.side) && lg.row.indexOf("…") < 0, lg.row);

  const bad = results.filter(function (x) { return !x[1]; });
  console.log((results.length - bad.length) + "/" + results.length + " passed");
  process.exit(bad.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
