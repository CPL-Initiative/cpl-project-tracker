// #commons/lists saves through CPL_COMMONS_SAVE (Commons views retirement plan, P0.3): the Subjects and CRs
// adapters. Guards:
//   (1) a press is a save: Edit on Subjects writes CSR's own shape (_CANON_SUBJ4::<discipline>, canonical_subj4);
//   (2) a code that is not four letters is refused in the page and never sent;
//   (3) Hold is a list_hold save, and Take back deletes only the reviewer's own row;
//   (4) phrase-only or signed out: the panel says to sign in and no save control is drawn, so nothing is sent;
//   (5) person-settled read-back: a person's live save marks the row curated; a machine row alone does not;
//   (6) CRs Confirm keeps the text as it stands (never the cleaned-up guess); the guess only prefills Edit;
//   (7) a refused save says so, and the row stays uncurated;
//   (8) while commons_save.js is loading, or if it fails, Curate never falls back to the in-memory panel (COBIx, #5147);
//   (10) a shared Subjects code never pops window.confirm on render; Confirm/Edit ask only on save (COBIx, #5249);
//   (11) saving a note on a held row keeps the hold badge.
// Run from repo root: node tests/canonical_lists_saves.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const LISTS = fs.readFileSync("commons_canonical_lists.js", "utf8");
const SAVE = fs.readFileSync("commons_save.js", "utf8");
const results = [];
function check(name, cond) { results.push([name, !!cond]); }

const SUBJECTS = { disciplines: {
  "Ethnic Studies": { canonical_subj4: "", reviewed_by: "", total_mids: 4 },
  "English": { canonical_subj4: "ENGL", reviewed_by: "slee@cccco.edu", total_mids: 9 }
} };
const COLLIDE = { disciplines: {
  "Cabinet Making": { canonical_subj4: "CNSC", reviewed_by: "slee@cccco.edu", total_mids: 3 },
  "Construction": { canonical_subj4: "CNSC", reviewed_by: "slee@cccco.edu", total_mids: 5 },
  "English": { canonical_subj4: "ENGL", reviewed_by: "slee@cccco.edu", total_mids: 9 }
} };
function worklistOf(rows) {
  return { _stats: {}, groups: (rows || []).map(function (r) {
    return { key: r.group_key, canonical: r.canonical, decision: r.decision || null, wordings: 2,
      members: [{ rec: r.canonical, rows: 1 }], screens_objecting: [], acts_automatically: false,
      official_id: null, title_divergent: false, recommended_subject: {}, secondary_subjects: [] };
  }) };
}
function jsonRes(body, status) {
  const text = JSON.stringify(body);
  return { ok: (status || 200) < 300, status: status || 200,
    headers: { get: function () { return null; } },
    text: function () { return Promise.resolve(text); }, json: function () { return Promise.resolve(body); } };
}

function mount(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM("<!doctype html><html><head></head><body><div id=\"commons-root\"></div></body></html>",
    { url: "https://cpl-initiative.github.io/cpl-project-tracker/index.html" + hash, runScripts: "dangerously" });
  const w = dom.window;
  const store = {};
  Object.defineProperty(w, "localStorage", { value: {
    getItem: function (k) { return k in store ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); }, removeItem: function (k) { delete store[k]; }
  }, configurable: true });
  if (opts.phrase) store.cpl_team_pass = "correct-horse";
  const s = opts.signedIn ? { access_token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0In0.signaturevalueextra-long-enough", email: "reviewer@example.edu" } : null;
  w.CPL_SESSION = {
    get: function () { return s; }, isFresh: function () { return !!s; },
    ensureFresh: function () { return Promise.resolve(s); },
    authHeaders: function (extra) { const h = { apikey: "anon", Authorization: "Bearer " + (s ? s.access_token : "anon") }; for (const k in extra || {}) h[k] = extra[k]; return h; }
  };
  w.prompt = function () { return opts.holdNote == null ? "check with faculty" : opts.holdNote; };
  const confirms = [];
  w.confirm = function (msg) { confirms.push(String(msg || "")); return opts.confirmAnswer !== false; };
  const writes = [];
  w.fetch = function (url, init) {
    const u = String(url), method = (init && init.method) || "GET";
    if (method !== "GET") {
      const body = init.body ? JSON.parse(init.body) : null;
      writes.push({ url: u, method: method, body: body });
      if (opts.refuse) return Promise.resolve(jsonRes([]));
      if (method === "DELETE") return Promise.resolve(jsonRes([{ course_id: "x", field: "list_hold" }]));
      return Promise.resolve(jsonRes(body));
    }
    if (/discipline_canonical_subj4\.json/.test(u)) return Promise.resolve(jsonRes(opts.subjects || SUBJECTS));
    if (/kb_curation\?select=course_id,field,value,reviewed_at,reviewer_label/.test(u)) return Promise.resolve(jsonRes(opts.live || []));
    if (/cr_reference_worklist\.json/.test(u)) return Promise.resolve(jsonRes(opts.worklist || worklistOf(opts.crs)));
    if (/cr_reference_decisions/.test(u)) return Promise.resolve(jsonRes(opts.crs || []));
    return Promise.resolve(jsonRes([], 404));
  };
  if (opts.loadScript) w.CPL_TABS = { loadScript: opts.loadScript };
  (opts.noSave ? [LISTS] : [SAVE, LISTS]).forEach(function (src) {
    const el = w.document.createElement("script");
    el.textContent = src;
    w.document.body.appendChild(el);
  });
  return { w: w, d: w.document, writes: writes, confirms: confirms };
}
const tick = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
async function settle() { for (let i = 0; i < 25; i++) await tick(); }
function button(d, text) {
  return Array.prototype.filter.call(d.querySelectorAll(".ccol-side button"), function (b) { return b.textContent.trim() === text; })[0];
}
async function openCurate(m, tab) {
  await m.w.CPL_CANONICAL_LISTS.boot(m.d.getElementById("commons-root"), tab);
  await settle();
  m.d.querySelector(".ccol-curate").click();
  await settle();
}

(async function () {
  // (1)-(3) signed in, Subjects
  let m = mount("#commons/lists/subjects", { signedIn: true });
  await openCurate(m, "subjects");
  check("(1) a discipline with no code cannot be confirmed as it stands", button(m.d, "Confirm as it stands").disabled === true);
  button(m.d, "Edit").click();
  await settle();
  let input = m.d.querySelector(".ccol-side input");
  input.value = "ethn"; input.dispatchEvent(new m.w.Event("input"));
  button(m.d, "Save").click();
  await settle();
  const w1 = m.writes[0];
  check("(1) ⭐ Edit writes CSR's shape: _CANON_SUBJ4::<discipline>, canonical_subj4, the code in capitals",
    w1 && /\/kb_curation\?on_conflict=course_id,field/.test(w1.url) && w1.body[0].course_id === "_CANON_SUBJ4::Ethnic Studies" &&
    w1.body[0].field === "canonical_subj4" && w1.body[0].value === "ETHN");
  check("(1) the save carries the signed-in email", w1 && w1.body[0].reviewer_email === "reviewer@example.edu");
  check("(1) the saved discipline leaves the curate queue", /Everything loaded in this list is curated/.test(m.d.querySelector(".ccol-side").textContent));

  m = mount("#commons/lists/subjects", { signedIn: true });
  await openCurate(m, "subjects");
  button(m.d, "Edit").click();
  await settle();
  input = m.d.querySelector(".ccol-side input");
  input.value = "ET1"; input.dispatchEvent(new m.w.Event("input"));
  button(m.d, "Save").click();
  await settle();
  check("(2) a code that is not four letters is refused in the page and never sent",
    m.writes.length === 0 && /four capital letters/.test(m.d.querySelector(".ccol-side").textContent));

  m = mount("#commons/lists/subjects", { signedIn: true });
  await openCurate(m, "subjects");
  button(m.d, "Hold").click();
  await settle();
  const h = m.writes[0];
  check("(3) ⭐ Hold is a list_hold save under the tab's key, with the note",
    h && h.body[0].course_id === "_CANON_SUBJ4::Ethnic Studies" && h.body[0].field === "list_hold" && /check with faculty/.test(h.body[0].value));
  check("(3) the card says it is held", /held: check with faculty/.test(m.d.querySelector(".ccol-side").textContent));
  button(m.d, "Take back hold").click();
  await settle();
  const t = m.writes[1];
  check("(3) ⭐ Take back deletes only the reviewer's own hold",
    t && t.method === "DELETE" && /field=eq\.list_hold/.test(t.url) && /reviewer_email=eq\.reviewer%40example\.edu/.test(t.url));

  // (3b) a Confirm or Edit on a held row clears its hold in the same batch
  m = mount("#commons/lists/subjects", { signedIn: true });
  await openCurate(m, "subjects");
  button(m.d, "Hold").click();
  await settle();
  button(m.d, "Edit").click();
  await settle();
  input = m.d.querySelector(".ccol-side input");
  input.value = "ETHN"; input.dispatchEvent(new m.w.Event("input"));
  button(m.d, "Save").click();
  await settle();
  const cleared = m.writes[1];
  check("(3b) ⭐ Edit on a held row saves the code and an empty hold for this person in one batch",
    cleared && cleared.body.length === 2 && cleared.body.some(function (r) { return r.field === "canonical_subj4" && r.value === "ETHN"; }) &&
    cleared.body.some(function (r) { return r.field === "list_hold" && r.value === "" && r.course_id === "_CANON_SUBJ4::Ethnic Studies"; }));

  // (4) phrase only
  m = mount("#commons/lists/subjects", { phrase: true });
  await openCurate(m, "subjects");
  const side = m.d.querySelector(".ccol-side").textContent;
  check("(4) ⭐ phrase only: the panel says a save needs the magic link", /a save needs your magic link/.test(side) && !!m.d.querySelector("[data-ccol-signin]"));
  check("(4) phrase only: no save control is drawn", !button(m.d, "Edit") && !button(m.d, "Hold") && !button(m.d, "Confirm as it stands"));
  check("(4) phrase only: nothing is sent", m.writes.length === 0);

  // (5) person-settled read-back
  m = mount("#commons/lists/subjects", { phrase: true, live: [
    { course_id: "_CANON_SUBJ4::Ethnic Studies", field: "canonical_subj4", value: "ETHN", reviewed_at: "2026-12-01T10:00:00Z", reviewer_label: "a reviewer" },
    { course_id: "_CANON_SUBJ4::Ethnic Studies", field: "canonical_subj4", value: "XXXX", reviewed_at: "2026-12-19T10:00:00Z", reviewer_label: "nightly-guess-s900@bot" }
  ] });
  await m.w.CPL_CANONICAL_LISTS.boot(m.d.getElementById("commons-root"), "subjects");
  await settle();
  const ethn = Array.prototype.filter.call(m.d.querySelectorAll(".ccol-table tbody tr"), function (tr) { return /Ethnic Studies/.test(tr.textContent); })[0];
  if (ethn) { ethn.click(); await settle(); }
  const ethnSide = m.d.querySelector(".ccol-side").textContent;
  check("(5) ⭐ a person's live save outranks a newer machine row and marks the row curated",
    /Curate \(0\)/.test(m.d.querySelector(".ccol-curate").textContent) && /ETHN/.test(ethnSide) && !/XXXX/.test(ethnSide));
  m = mount("#commons/lists/subjects", { phrase: true, live: [
    { course_id: "_CANON_SUBJ4::Ethnic Studies", field: "canonical_subj4", value: "XXXX", reviewed_at: "2026-12-19T10:00:00Z", reviewer_label: "nightly-guess-s900@bot" }
  ] });
  await m.w.CPL_CANONICAL_LISTS.boot(m.d.getElementById("commons-root"), "subjects");
  await settle();
  check("(5) a machine row alone leaves the discipline to curate", /Curate \(1\)/.test(m.d.querySelector(".ccol-curate").textContent));

  // (6) CRs keep the text as it stands
  const CRS = [{ group_key: "english composition", canonical: "3 hours in  english composition", decision: "deferred", note: "" }];
  m = mount("#commons/lists/crs", { signedIn: true, crs: CRS });
  await openCurate(m, "crs");
  button(m.d, "Confirm as it stands").click();
  await settle();
  const c = m.writes[0];
  check("(6) ⭐ CR Confirm saves the text exactly as it stands, confirmed, on its group key",
    c && /cr_reference_decisions\?on_conflict=group_key/.test(c.url) && c.body[0].group_key === "english composition" &&
    c.body[0].canonical === "3 hours in  english composition" && c.body[0].decision === "confirmed");
  check("(6) the decision row is stamped with the signed-in email", c && c.body[0].updated_by === "reviewer@example.edu");
  m = mount("#commons/lists/crs", { signedIn: true, crs: CRS });
  await openCurate(m, "crs");
  button(m.d, "Edit").click();
  await settle();
  check("(6) the cleaned-up text only prefills Edit", m.d.querySelector(".ccol-side input").value === "3 hours in english composition" && m.writes.length === 0);

  // (7) refused
  m = mount("#commons/lists/crs", { signedIn: true, crs: CRS, refuse: true });
  await openCurate(m, "crs");
  button(m.d, "Confirm as it stands").click();
  await settle();
  check("(7) ⭐ a refused save says nothing changed, and the row stays to curate",
    /Not saved/.test(m.d.querySelector(".ccol-side").textContent) && /1 left/.test(m.d.querySelector(".ccol-side-h").textContent));

  // (8) the save tools are still loading, then fail to load: no in-memory Confirm, Edit or Hold ever shows
  let release = null;
  m = mount("#commons/lists/subjects", { signedIn: true, noSave: true,
    loadScript: function (name, global, done) { release = done; } });
  await openCurate(m, "subjects");
  const noControls = function () { return !button(m.d, "Edit") && !button(m.d, "Hold") && !button(m.d, "Confirm") &&
    !Array.prototype.some.call(m.d.querySelectorAll(".ccol-side button"), function (b) { return /^Confirm all/.test(b.textContent.trim()); }); };
  check("(8) ⭐ while the save tools load, Curate says so and draws no save control",
    /Loading the save tools/.test(m.d.querySelector(".ccol-side").textContent) && noControls());
  if (release) release();
  await settle();
  check("(8) ⭐ if the save tools fail to load, Curate says nothing can be saved, still with no control",
    /did not load, so nothing here can be saved/.test(m.d.querySelector(".ccol-side").textContent) && noControls() && m.writes.length === 0);

  // (9) Wave 2 PR 7: Subjects adapter writes CSR's note field
  m = mount("#commons/lists/subjects", { signedIn: true });
  await openCurate(m, "subjects");
  check("(9) Subjects Curate offers Note", !!button(m.d, "Note"));
  button(m.d, "Note").click();
  await settle();
  input = m.d.querySelector(".ccol-side input");
  input.value = "kept as the MQ name"; input.dispatchEvent(new m.w.Event("input"));
  button(m.d, "Save note").click();
  await settle();
  const n1 = m.writes[0];
  check("(9) ⭐ Note writes CSR's shape: _CANON_SUBJ4::<discipline>, canonical_subj4_notes",
    n1 && n1.body[0].course_id === "_CANON_SUBJ4::Ethnic Studies" && n1.body[0].field === "canonical_subj4_notes" &&
    n1.body[0].value === "kept as the MQ name");
  m = mount("#commons/lists/subjects", { signedIn: true, refuse: true });
  await openCurate(m, "subjects");
  button(m.d, "Note").click();
  await settle();
  input = m.d.querySelector(".ccol-side input");
  input.value = "no"; input.dispatchEvent(new m.w.Event("input"));
  button(m.d, "Save note").click();
  await settle();
  check("(9) ⭐ a refused note says nothing changed", /Not saved/.test(m.d.querySelector(".ccol-side").textContent));
  m = mount("#commons/lists/subjects", { phrase: true });
  await openCurate(m, "subjects");
  check("(9) phrase only: Note is not drawn and nothing is sent", !button(m.d, "Note") && m.writes.length === 0);

  // (10) shared code: confirm() is a render-time predicate, the dialog waits for the save
  m = mount("#commons/lists/subjects", { signedIn: true, subjects: COLLIDE, confirmAnswer: false });
  await openCurate(m, "subjects");
  check("(10) ⭐ opening Curate on two disciplines that share CNSC does not call window.confirm",
    m.confirms.length === 0);
  check("(10) Confirm as it stands stays enabled for a colliding code",
    button(m.d, "Confirm as it stands") && button(m.d, "Confirm as it stands").disabled === false);
  button(m.d, "Confirm as it stands").click();
  await settle();
  check("(10) ⭐ declining Confirm asks once and sends no write",
    m.confirms.length === 1 && /CNSC is already the Common SUBJ of/.test(m.confirms[0]) &&
    m.writes.length === 0 && /left as it stands/.test(m.d.querySelector(".ccol-side").textContent));

  m = mount("#commons/lists/subjects", { signedIn: true, subjects: COLLIDE, confirmAnswer: true });
  await openCurate(m, "subjects");
  button(m.d, "Confirm as it stands").click();
  await settle();
  const c1 = m.writes[0];
  check("(10) ⭐ accepting Confirm saves the shared code",
    m.confirms.length === 1 && c1 && c1.body[0].field === "canonical_subj4" && c1.body[0].value === "CNSC" &&
    /_CANON_SUBJ4::/.test(c1.body[0].course_id));

  m = mount("#commons/lists/subjects", { signedIn: true, confirmAnswer: false });
  await openCurate(m, "subjects");
  check("(10) opening Curate on a discipline with no code does not call window.confirm", m.confirms.length === 0);
  button(m.d, "Edit").click();
  await settle();
  input = m.d.querySelector(".ccol-side input");
  input.value = "ENGL"; input.dispatchEvent(new m.w.Event("input"));
  button(m.d, "Save").click();
  await settle();
  check("(10) ⭐ declining Edit of Ethnic Studies onto ENGL asks once and sends no write",
    m.confirms.length === 1 && /ENGL is already the Common SUBJ of English/.test(m.confirms[0]) &&
    m.writes.length === 0 && /left as it stands/.test(m.d.querySelector(".ccol-side").textContent));

  m = mount("#commons/lists/subjects", { signedIn: true, confirmAnswer: true });
  await openCurate(m, "subjects");
  button(m.d, "Edit").click();
  await settle();
  input = m.d.querySelector(".ccol-side input");
  input.value = "ENGL"; input.dispatchEvent(new m.w.Event("input"));
  button(m.d, "Save").click();
  await settle();
  const e1 = m.writes[0];
  check("(10) ⭐ accepting Edit saves ENGL onto Ethnic Studies",
    m.confirms.length === 1 && e1 && e1.body[0].course_id === "_CANON_SUBJ4::Ethnic Studies" &&
    e1.body[0].field === "canonical_subj4" && e1.body[0].value === "ENGL");

  // (11) a note on a held row keeps the hold badge
  m = mount("#commons/lists/subjects", { signedIn: true });
  await openCurate(m, "subjects");
  button(m.d, "Hold").click();
  await settle();
  button(m.d, "Note").click();
  await settle();
  input = m.d.querySelector(".ccol-side input");
  input.value = "kept while held"; input.dispatchEvent(new m.w.Event("input"));
  button(m.d, "Save note").click();
  await settle();
  const noteHold = m.writes[1];
  check("(11) ⭐ saving a note on a held row writes the note and leaves the hold badge",
    noteHold && noteHold.body.length === 1 && noteHold.body[0].field === "canonical_subj4_notes" &&
    /held: check with faculty/.test(m.d.querySelector(".ccol-side").textContent));

  const failed = results.filter(function (r) { return !r[1]; });
  results.forEach(function (r) { console.log((r[1] ? "ok   " : "FAIL ") + r[0]); });
  console.log(failed.length ? failed.length + " failed" : "all passed (" + results.length + ")");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
