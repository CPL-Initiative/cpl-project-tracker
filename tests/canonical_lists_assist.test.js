// AI Assist step 1 on #commons/lists (Commons views retirement plan, P0.4b): the lightning round in the sidebar.
// Guards:
//   (1) AI Assist on a CR groups like items: shared words AND the same topic family; unlike items stay out;
//   (2) Accept saves as the signed-in person (never a bot cohort) and files an assist_via row under its own
//       _ASSIST:: prefix, never under the tab's own key;
//   (3) Skip writes nothing; Undo after a skip steps back and writes nothing;
//   (4) Subjects holds the seed alone (no signal); Undo takes back only the reviewer's own code row and the assist_via row;
//   (5) a CR confirm is never deleted: Undo says to change it with Edit;
//   (6) Accept the rest shows the values first, then saves them in one batch;
//   (7) the keys work inside the round (s skips);
//   (8) if the grouping rules fail to load, the round says so and draws no save control;
//   (9) Copy prompt hands over the whole group in the LIGHTNING format;
//  (11) a tab with no save adapter (Courses) groups by the code family, shows the group read-only and writes nothing;
//  (12) Credentials groups by issuer; (13) Exhibits groups by the one issuer the classified records name, and a title
//       with two issuers holds the seed alone and says why (P0.4c, S847);
//  (10) with CPL_COMMONS.confBar loaded, the match bar shows the 0-100 score as given (75 reads 75, never 100);
//  (14) AI Assist leads every Curate card, saving and local alike, as a filled button (Sam, 2026-12-22: he could not find
//       the underlined word at the card's foot), and still shows only where it did (signed in on a saving tab, never mid-edit);
//  (15) it also leads the Details card of a row still to curate, and one press opens the round with no Curate press
//       first; on a tab that saves, a phrase-only reader (no magic link) sees none.
//  (16) both kinds of round open the bot that owns the list, beside Copy prompt, and one press copies the prompt first.
// Run from repo root: node tests/canonical_lists_assist.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const LISTS = fs.readFileSync("credential_key.js", "utf8") + "\n" + fs.readFileSync("commons_canonical_lists.js", "utf8");
const SAVE = fs.readFileSync("commons_save.js", "utf8");
const ASSIST = fs.readFileSync("commons_assist.js", "utf8");
const COMMONS = fs.readFileSync("commons.js", "utf8");
const FOLDS = JSON.parse(fs.readFileSync("kb/title_abbreviations.json", "utf8"));
const results = [];
function check(name, cond) { results.push([name, !!cond]); }

const SUBJECTS = { disciplines: {
  "Ethnic Studies": { canonical_subj4: "", reviewed_by: "", total_mids: 4 },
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
  if (opts.phrase) store.cpl_team_pass = "correct-horse";
  Object.defineProperty(w, "localStorage", { value: {
    getItem: function (k) { return k in store ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); }, removeItem: function (k) { delete store[k]; }
  }, configurable: true });
  const s = opts.signedIn ? { access_token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0In0.signaturevalueextra-long-enough", email: "reviewer@example.edu" } : null;
  w.CPL_SESSION = {
    get: function () { return s; }, isFresh: function () { return !!s; },
    ensureFresh: function () { return Promise.resolve(s); },
    authHeaders: function (extra) { const h = { apikey: "anon", Authorization: "Bearer " + (s ? s.access_token : "anon") }; for (const k in extra || {}) h[k] = extra[k]; return h; }
  };
  w.prompt = function () { return opts.holdNote == null ? "check with faculty" : opts.holdNote; };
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
    for (const k in (opts.files || {})) if (new RegExp(k).test(u)) {
      const v = opts.files[k];
      return Promise.resolve(typeof v === "string" ? { ok: true, status: 200, headers: { get: function () { return null; } },
        text: function () { return Promise.resolve(v); } } : jsonRes(v));
    }
    if (/discipline_canonical_subj4\.json/.test(u)) return Promise.resolve(jsonRes(opts.subjects || SUBJECTS));
    if (/title_abbreviations\.json/.test(u)) return Promise.resolve(opts.noFolds ? jsonRes({}, 404) : jsonRes(FOLDS));
    if (/kb_curation\?select=course_id,field,value,reviewed_at,reviewer_label/.test(u)) return Promise.resolve(jsonRes(opts.live || []));
    if (/cr_reference_worklist\.json/.test(u)) return Promise.resolve(jsonRes(opts.worklist || worklistOf(opts.crs)));
    if (/cr_reference_decisions/.test(u)) return Promise.resolve(jsonRes(opts.crs || []));
    return Promise.resolve(jsonRes([], 404));
  };
  if (opts.jobs) w.eval(opts.jobs);
  if (opts.loadScript) w.CPL_TABS = { loadScript: opts.loadScript };
  if (opts.clip) w.navigator.clipboard = { writeText: function (t) { opts.clip.text = t; return Promise.resolve(); } };
  (opts.noSave ? [LISTS] : (opts.commons ? [COMMONS, SAVE, ASSIST, LISTS] : [SAVE, ASSIST, LISTS])).forEach(function (src) {
    const el = w.document.createElement("script");
    el.textContent = src;
    w.document.body.appendChild(el);
  });
  return { w: w, d: w.document, writes: writes };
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


function card(d, text) {
  return Array.prototype.filter.call(d.querySelectorAll(".ccol-side .ccol-card"), function (c) { return c.textContent.indexOf(text) >= 0; })[0];
}
function inCard(c, label) { return Array.prototype.filter.call(c.querySelectorAll("button"), function (b) { return b.textContent.trim() === label; })[0]; }
function side(d) { return d.querySelector(".ccol-side").textContent; }
const CRS = [
  { group_key: "aoj1", canonical: "3 hours in Introduction to Administration of Justice", decision: "deferred", note: "" },
  { group_key: "aoj2", canonical: "3 semester units in Intro to Admin of Justice", decision: "deferred", note: "" },
  { group_key: "aoj3", canonical: "3 hours in Administration of Justice", decision: "deferred", note: "" },
  { group_key: "law1", canonical: "3 hours in Criminal Law", decision: "deferred", note: "" },
  { group_key: "weld1", canonical: "3 hours in Introduction to Welding", decision: "deferred", note: "" }
];
async function openAssist(m, tab, text) {
  await openCurate(m, tab);
  inCard(card(m.d, text), "AI Assist").click();
  await settle();
}

(async function () {
  // (1) grouping on CRs
  let m = mount("#commons/lists/crs", { signedIn: true, crs: CRS });
  await openAssist(m, "crs", "Introduction to Administration of Justice");
  let s = side(m.d);
  check("(1) ⭐ the round opens on the seed and counts the group: the abbreviated twin and the shorter topic join",
    /3 like items/.test(s) && /Item 1 of 3Introduction to Administration of Justice|Item 1 of 33 hours in Introduction to Administration of Justice/.test(s), s.slice(0, 600));
  const pre = m.d.querySelector(".ccol-prompt");
  m.d.querySelector(".ccol-side").querySelectorAll("button").forEach(function (b) { if (b.textContent === "Copy prompt") b.click(); });
  await settle();
  check("(1) unlike items stay out (another topic, or one shared word)", !/Criminal Law/.test(pre.textContent) && !/Welding/.test(pre.textContent));

  // (2) Accept
  button(m.d, "Accept").click();
  await settle();
  const dec = m.writes.filter(function (w) { return /cr_reference_decisions/.test(w.url); })[0];
  const via = m.writes.filter(function (w) { return /kb_curation/.test(w.url); })[0];
  check("(2) ⭐ Accept saves the CR as it stands, as the signed-in person",
    dec && dec.body[0].group_key === "aoj1" && dec.body[0].decision === "confirmed" && dec.body[0].updated_by === "reviewer@example.edu");
  check("(2) ⭐ the assist_via row sits under _ASSIST::, never under the tab's own key, and carries via and score",
    via && via.body[0].course_id === "_ASSIST::crs::_CR_LIST::aoj1" && via.body[0].field === "assist_via" &&
    JSON.parse(via.body[0].value).via === "ai-assist" && JSON.parse(via.body[0].value).score === 100 && via.body[0].reviewer_email === "reviewer@example.edu");
  check("(2) the round moves to the next item", /Item 2 of 3/.test(side(m.d)));

  // (3) skip and undo of a skip
  let n = m.writes.length;
  button(m.d, "Skip").click(); await settle();
  check("(3) Skip writes nothing and moves on", m.writes.length === n && /Item 3 of 3/.test(side(m.d)));
  button(m.d, "Undo").click(); await settle();
  check("(3) Undo after a skip steps back and writes nothing", m.writes.length === n && /Item 2 of 3/.test(side(m.d)));

  // (5) a CR confirm is not deleted
  button(m.d, "Undo").click(); await settle();
  check("(5) ⭐ Undo on a CR confirm deletes nothing and says to change it with Edit",
    m.writes.length === n && /cannot be undone here/.test(side(m.d)));

  // (7) keys
  m.d.querySelector(".ccol-round").dispatchEvent(new m.w.KeyboardEvent("keydown", { key: "s", bubbles: true }));
  await settle();
  check("(7) the s key skips inside the round", /Item 3 of 3/.test(side(m.d)) && m.writes.length === n);

  // (6) Accept the rest
  m = mount("#commons/lists/crs", { signedIn: true, crs: CRS });
  await openAssist(m, "crs", "Introduction to Administration of Justice");
  button(m.d, "Accept the rest").click(); await settle();
  s = side(m.d);
  check("(6) Accept the rest shows the values before anything saves",
    /3 to save as is/.test(s) && /Intro to Admin of Justice/.test(s) && m.writes.length === 0);
  button(m.d, "Save these 3").click(); await settle();
  const batch = m.writes.filter(function (w) { return /cr_reference_decisions/.test(w.url); });
  check("(6) ⭐ then saves them in one batch, each as it stands",
    batch.length === 1 && batch[0].body.length === 3 && /Saved 3\./.test(side(m.d)));
  const batchVia = m.writes.filter(function (w) { return /kb_curation/.test(w.url) && w.method !== "DELETE"; });
  check("(6) the batch files one assist_via row per saved item, after the batch, and the round waits for it",
    batchVia.length === 1 && batchVia[0].body.length === 3 && batchVia[0].body.every(function (r) {
      var v = typeof r.value === "string" ? JSON.parse(r.value) : r.value;
      return r.field === "assist_via" && /^_ASSIST::crs::/.test(r.course_id) && v.batch === true; }));

  // (4) Subjects: no signal, so the round holds the seed alone; Change, then Undo takes back only own rows
  m = mount("#commons/lists/subjects", { signedIn: true });
  await openAssist(m, "subjects", "Ethnic Studies");
  s = side(m.d);
  check("(4) Subjects holds the seed alone and says why", /1 like item,/.test(s) && /no signal to group disciplines by/.test(s));
  button(m.d, "Change").click(); await settle();
  const inp = m.d.querySelector(".ccol-round input");
  inp.value = "ethn"; inp.dispatchEvent(new m.w.Event("input"));
  button(m.d, "Save").click(); await settle();
  const put = m.writes.filter(function (w) { return /kb_curation/.test(w.url) && w.method !== "DELETE"; });
  check("(4) Change saves the typed code in capitals on CSR's key",
    put[0] && put[0].body[0].course_id === "_CANON_SUBJ4::Ethnic Studies" && put[0].body[0].value === "ETHN");
  button(m.d, "Undo").click(); await settle();
  const del = m.writes.filter(function (w) { return w.method === "DELETE"; }).map(function (w) { return decodeURIComponent(w.url); });
  check("(4) ⭐ Undo takes back the code row and the assist_via row, each limited to the reviewer's own email",
    del.length === 2 && del.some(function (u) { return /field=eq\.canonical_subj4/.test(u) && /_CANON_SUBJ4::Ethnic Studies/.test(u); }) &&
    del.some(function (u) { return /field=eq\.assist_via/.test(u) && /_ASSIST::subjects::/.test(u); }) &&
    del.every(function (u) { return /reviewer_email=eq\.reviewer@example\.edu/.test(u); }) && /Item 1 of 1/.test(side(m.d)));

  // (8) rules fail to load
  m = mount("#commons/lists/crs", { signedIn: true, crs: CRS, noFolds: true });
  await openAssist(m, "crs", "Introduction to Administration of Justice");
  check("(8) ⭐ if the grouping rules fail to load, the round says so and draws no save control",
    /grouping rules did not load/.test(side(m.d)) && !button(m.d, "Accept") && m.writes.length === 0);

  // (9) Copy prompt
  const clip = {};
  m = mount("#commons/lists/crs", { signedIn: true, crs: CRS, clip: clip });
  await openAssist(m, "crs", "Introduction to Administration of Justice");
  m.d.querySelector(".ccol-side").querySelectorAll("button").forEach(function (b) { if (b.textContent === "Copy prompt") b.click(); });
  await settle();
  check("(9) Copy prompt copies the whole group and ends with the LIGHTNING line",
    clip.text && /Intro to Admin of Justice/.test(clip.text) && /Nothing goes live without me\.$/.test(clip.text.trim()) && /Copied/.test(side(m.d)));

  // (16) Open <area> bot, beside Copy prompt in both kinds of round (Sam, 2026-12-25)
  const BOTS = JSON.parse(fs.readFileSync("kb/reference/cobi_area_bots.json", "utf8")), JOBS = fs.readFileSync("commons_jobs.js", "utf8");
  const bot = (d) => d.querySelector(".ccol-side [data-bot]"), idOf = (a) => BOTS.bots.filter((x) => x.area === a)[0].id;
  const bclip = {};
  m = mount("#commons/lists/crs", { signedIn: true, crs: CRS, clip: bclip, jobs: JOBS, files: { "cobi_area_bots\\.json": BOTS } });
  await openAssist(m, "crs", "Introduction to Administration of Justice");
  check("(16) ⭐ a round that saves has its bot beside Copy prompt", bot(m.d) && bot(m.d).textContent === "Open Common CRs bot" && bot(m.d).getAttribute("href") === "grokbot://app/v1/agent?id=" + idOf("Common CRs") && bot(m.d).parentNode === button(m.d, "Copy prompt").parentNode);
  bot(m.d).click(); await settle();
  check("(16) ⭐ one press copies the round's prompt and says where to paste it", /Intro to Admin of Justice/.test(bclip.text || "") && /Copied\. Paste it in the Common CRs bot\./.test(side(m.d)) && /Intro to Admin of Justice/.test(m.d.querySelector(".ccol-side .ccol-prompt").textContent));
  m = mount("#commons/lists/crs", { signedIn: true, crs: CRS, clip: {}, jobs: JOBS });
  await openAssist(m, "crs", "Introduction to Administration of Justice");
  check("(16) with the registry unread, Copy prompt stands alone and no bot is guessed", !bot(m.d) && button(m.d, "Copy prompt"));

  // (11) Courses, read-only: the code family is the signal
  const INDEX = 'window.CPL_UC_INDEX = ' + JSON.stringify([
    ["MATH M1001", "College Algebra", "MATH", "Course", 3],
    ["MATH M1002", "College Algebra Honors", "MATH", "Course", 4],
    ["STAT M1003", "College Algebra", "STAT", "Course", 3],
    ["MATH M1004", "Calculus I", "MATH", "Course", 4]]) + ";";
  const cclip = {};
  m = mount("#commons/lists/courses", { signedIn: true, clip: cclip, jobs: JOBS, files: { "unified_courses_index\\.js": INDEX, "cobi_area_bots\\.json": BOTS } });
  await openCurate(m, "courses");
  inCard(card(m.d, "College Algebra Honors"), "AI Assist").click();
  await settle();
  let sd = side(m.d);
  check("(16) ⭐ a round that saves nothing names its bot and opens it", bot(m.d) && bot(m.d).textContent === "Open Courses bot" && /work it with the Courses bot\./.test(sd), sd.slice(0, 300));
  check("(11) ⭐ Courses: AI Assist groups by the code family and says the list does not save from the page",
    /2 like items, grouped by shared words and the same code family/.test(sd) && /does not save here/.test(sd) &&
    !button(m.d, "Accept") && !button(m.d, "Accept the rest"));
  button(m.d, "Copy prompt").click();
  await settle();
  check("(11) the prompt holds the same-family twin and its M-ID, never the STAT course or Calculus, and nothing is written",
    cclip.text && /College Algebra \(MATH M1001\)/.test(cclip.text) && !/STAT M1003/.test(cclip.text) && !/Calculus/.test(cclip.text) &&
    /Nothing goes live without me\.$/.test(cclip.text.trim()) && m.writes.length === 0);

  // (12) Credentials: the issuer is the signal
  const CAT = { credentials: [
    { id: "c1", name: "Cloud Practitioner Associate", issuer: "Amazon Web Services" },
    { id: "c2", name: "Cloud Practitioner Associate Professional", issuer: "Amazon Web Services" },
    { id: "c3", name: "Cloud Practitioner Associate", issuer: "Google" }] };
  const kclip = {};
  m = mount("#commons/lists/credentials", { signedIn: true, clip: kclip, files: { "it_ai_credential_catalog\\.json": CAT, "credential_skills\\.json": { skills: {} } } });
  await openCurate(m, "credentials");
  inCard(card(m.d, "Professional"), "AI Assist").click();
  await settle();
  button(m.d, "Copy prompt").click();
  await settle();
  check("(12) ⭐ Credentials: AI Assist groups by issuer; the same title from another issuer stays out",
    /2 like items, grouped by shared words and the same issuer/.test(side(m.d)) && kclip.text &&
    (kclip.text.match(/Amazon Web Services/g) || []).length === 2 && !/Google/.test(kclip.text));

  // (13) Exhibits: the one issuer the classified records name
  const UT = { "a": { unified_title: "Emergency Medical Technician Basic" }, "b": { unified_title: "Emergency Medical Technician Basic Refresher" },
    "c": { unified_title: "Emergency Medical Technician" }, "d": { unified_title: "Firefighter Basic Academy" }, "e": { unified_title: "Firefighter Basic Academy Two" } };
  const CER = { records: {
    "x1": { unified_title: "Emergency Medical Technician Basic", issuing_agency: "NREMT" },
    "x2": { unified_title: "Emergency Medical Technician Basic Refresher", issuing_agency: "NREMT" },
    "x3": { unified_title: "Emergency Medical Technician", issuing_agency: "California EMSA" },
    "x4": { unified_title: "Firefighter Basic Academy", issuing_agency: "Cal Fire" },
    "x5": { unified_title: "Firefighter Basic Academy", issuing_agency: "State Fire Marshal" },
    "x6": { unified_title: "Firefighter Basic Academy Two", issuing_agency: "Cal Fire" } } };
  m = mount("#commons/lists/exhibits", { signedIn: true, files: { "unified_titles\\.json": UT, "cer_classified\\.json": CER } });
  await openCurate(m, "exhibits");
  inCard(card(m.d, "Basic Refresher"), "AI Assist").click();
  await settle();
  sd = side(m.d);
  check("(13) ⭐ Exhibits: the same issuer groups (NREMT); another issuer's near twin stays out",
    /2 like items, grouped by shared words and the same issuer/.test(sd) && /Emergency Medical Technician Basic · NREMT/.test(sd) && !/California EMSA/.test(sd));
  button(m.d, "Back to Curate").click();
  await settle();
  inCard(card(m.d, "Firefighter Basic Academy Two"), "AI Assist").click();
  await settle();
  check("(13) a title whose records name two issuers never groups, so its twin's round holds the twin alone",
    /1 like item,/.test(side(m.d)) && m.writes.length === 0);

  // (10) the match bar reads the 0-100 score as given, with the real CPL_COMMONS.confBar loaded
  m = mount("#commons/lists/crs", { signedIn: true, crs: CRS, commons: true });
  const realGroup = m.w.CPL_COMMONS_ASSIST.group;
  m.w.CPL_COMMONS_ASSIST.group = function () {
    return realGroup.apply(this, arguments).map(function (g, i) { return i === 0 ? g : { item: g.item, score: 75 }; });
  };
  await openAssist(m, "crs", "Introduction to Administration of Justice");
  const seedBar = m.d.querySelector(".ccol-side .cmn-cbar");
  button(m.d, "Skip").click();
  await settle();
  const bar75 = m.d.querySelector(".ccol-side .cmn-cbar");
  check("(10) ⭐ with CPL_COMMONS.confBar loaded, a score of 75 renders 75, never 100 (the seed reads 100)",
    !!m.w.CPL_COMMONS && seedBar && seedBar.getAttribute("data-conf") === "100" &&
    bar75 && bar75.getAttribute("data-conf") === "75" && bar75.querySelector(".cmn-cbar-n").textContent === "75" &&
    /confidence 75 of 100/.test(bar75.getAttribute("aria-label")));

  // (14) AI Assist at the top of each card, a filled button, first control
  const leads = function (d) {
    const cards = Array.prototype.slice.call(d.querySelectorAll(".ccol-card"));
    return cards.length > 0 && cards.every(function (c) {
      const first = c.querySelector("button"), top = c.firstElementChild;
      return first && first.textContent.trim() === "AI Assist" && first.className === "ccol-assist" &&
        top && top.classList.contains("ccol-card-top") && top.contains(first);
    });
  };
  m = mount("#commons/lists/crs", { signedIn: true, crs: CRS });
  await openCurate(m, "crs");
  const crsLead = leads(m.d);
  const css = Array.prototype.map.call(m.d.querySelectorAll("style"), function (x) { return x.textContent; }).join("");
  m = mount("#commons/lists/courses", { signedIn: true, files: { "unified_courses_index\\.js": INDEX } });
  await openCurate(m, "courses");
  const localLead = leads(m.d);
  check("(14) ⭐ AI Assist is the first control of every Curate card, in its top row, on a saving tab and a local one",
    crsLead && localLead);
  check("(14) it is a filled Chancellor's Office blue button with white lettering, never the underlined word",
    /\.ccol-assist\{[^}]*background:var\(--seal-blue\)[^}]*color:var\(--on-seal-blue\)/.test(css) &&
    /\.ccol-assist:hover\{/.test(css) && /\.ccol-assist:focus-visible\{/.test(css) && !/#002F6D/i.test(css.match(/\.ccol-assist[^}]*\}/g).join("")));

  // (15) the Details sidebar: AI Assist on top for an uncurated row, one press to the round
  const bootOnly = async function (m, tab) { await m.w.CPL_CANONICAL_LISTS.boot(m.d.getElementById("commons-root"), tab); await settle(); };
  const detailsLead = function (d) {
    const sd = d.querySelector(".ccol-side"), body = sd && sd.querySelector(".ccol-side-b"), first = body && body.querySelector("button");
    return sd && sd.getAttribute("aria-label") === "Details" && first && first.className === "ccol-assist" &&
      first.textContent.trim() === "AI Assist" && body.firstElementChild.contains(first);
  };
  m = mount("#commons/lists/crs", { signedIn: true, crs: CRS });
  await bootOnly(m, "crs");
  const crsDetails = detailsLead(m.d);
  m.d.querySelector(".ccol-side .ccol-assist").click();
  await settle();
  check("(15) ⭐ signed in, the Details card of an uncurated CR leads with AI Assist, and one press opens the round",
    crsDetails && m.d.querySelector(".ccol-side").getAttribute("aria-label") === "Curate" && !!button(m.d, "Accept"));
  m = mount("#commons/lists/courses", { signedIn: true, files: { "unified_courses_index\\.js": INDEX } });
  await bootOnly(m, "courses");
  const crsLocal = detailsLead(m.d);
  m.d.querySelector(".ccol-side .ccol-assist").click();
  await settle();
  check("(15) on Courses (no save) the Details card leads with AI Assist and opens the read-only round",
    crsLocal && /does not save here/.test(side(m.d)) && !button(m.d, "Accept"));
  m = mount("#commons/lists/crs", { phrase: true, crs: CRS });
  await bootOnly(m, "crs");
  check("(15) phrase only (no magic link) on a tab that saves, the Details card draws no AI Assist (the save guard stands)",
    !!m.d.querySelector(".ccol-side") && !m.d.querySelector(".ccol-side .ccol-assist"));

  const failed = results.filter(function (r) { return !r[1]; });
  results.forEach(function (r) { console.log((r[1] ? "ok   " : "FAIL ") + r[0]); });
  console.log(failed.length ? failed.length + " failed" : "all passed (" + results.length + ")");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
