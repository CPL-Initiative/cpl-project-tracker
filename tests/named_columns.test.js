// Pages ask the database for the columns they show, by name (S880).
//
// A request for every column, or for one its reader has no grant on, fails whole: the page then draws nothing
// from it, and a save that asks for such a column back is refused with it. So each page below runs against a
// stand-in that answers the way PostgREST does on a table granted column by column, and must still draw and save:
//   - a read answers with the asked columns alone; no select, "*", or a column off the list answers 401;
//   - a save that merges on a key reads back every column it sends, so one off the list answers 401 there too;
//   - a save that asks for its row back names the columns it wants;
//   - a change its sender may not make matches no row (200, an empty list), and an add answers 401.
//
// What this pins:
//   (a) Team & RACI draws its matrix and each item's update history;
//   (b) a team-phrase save changes the item's row where it stands, and adds one when the item has none;
//   (c) an add another editor beat is made on their row; a phrase no longer good says so and puts the cell back;
//   (d) a posted update comes back with its id, so Edit and Delete are on it;
//   (e) the menu, the Tabled & Archived record, the activity summaries and the three report builders get their rows.
// The Program Requirements tab's half is tests/program_requirements.test.js (12d).
//
// Run from repo root: `npm test` (or `node tests/named_columns.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const read = (f) => fs.readFileSync(f, "utf8");
const ANON = /SUPABASE_ANON = "([^"]+)"/.exec(read("raci.js"))[1];
const WRITER = read("cpl_writer.js");
const URL_ = "https://cpl-initiative.github.io/cpl-project-tracker/";

// The columns the page's own key is given, table by table: what the pages show, plus what a filter or an order names.
const GIVEN = {
  cobi_nav: "kind key label parent sort_order hidden orgs pinned audience updated_at".split(" "),
  item_raci: "item_type item_id raci scope updated_at".split(" "),
  item_raci_names: "item_type item_id raci scope updated_at".split(" "),   // the same matrix by name (tests/matrix_names.test.js)
  item_updates: "id item_type item_id body raw scope created_at edited_at".split(" "),
  project_lifecycle: "project_id state reason updated_at".split(" "),
};
const KEY = { item_raci: ["item_type", "item_id"], project_lifecycle: ["project_id"], cobi_nav: ["kind", "key"] };
const UNASKED = "a value no page asks for";
const SEED = {
  team_members: [{ id: 1, name: "Responsible One", email: "", role: "Lead" }, { id: 2, name: "Accountable One", email: "", role: "Dean" }],
  item_raci: [{ item_type: "project", item_id: "1.1", raci: { R: [{ name: "Responsible One", email: "" }], A: [], C: [], I: [] },
    scope: "program", updated_at: "2026-10-01T10:00:00Z", updated_by: UNASKED }],
  item_raci_names: [{ item_type: "project", item_id: "1.1", raci: { R: [{ name: "Responsible One" }], A: [], C: [], I: [] },
    scope: "program", updated_at: "2026-10-01T10:00:00Z" }],
  item_updates: [
    { id: 11, item_type: "activity", item_id: "3", body: "The June summary.", raw: null, author: UNASKED, scope: "program", created_at: "2026-06-29T10:00:00Z", edited_at: null },
    { id: 21, item_type: "project", item_id: "1.1", body: "The older note.", raw: null, author: UNASKED, scope: "program", created_at: "2026-07-02T10:00:00Z", edited_at: null },
    { id: 22, item_type: "project", item_id: "1.1", body: "The newest note.", raw: null, author: UNASKED, scope: "program", created_at: "2026-07-05T10:00:00Z", edited_at: "2026-07-06T10:00:00Z" },
    { id: 23, item_type: "project", item_id: "3.2", body: "Three colleges transcribed.", raw: null, author: UNASKED, scope: "program", created_at: "2026-07-05T11:00:00Z", edited_at: null }],
  project_lifecycle: [{ project_id: "5.1", state: "tabled", reason: "Paused until funding is set.", updated_by: UNASKED, updated_at: "2026-06-29T18:00:00Z" }],
  cobi_nav: [{ kind: "tab", key: "raci", label: "Who does what", parent: null, sort_order: 3, hidden: false, orgs: null, pinned: true,
    audience: "signed_in", updated_by: UNASKED, updated_at: "2026-10-01T10:00:00Z", created_at: "2026-08-01T10:00:00Z" }],
  projects: [{ id: "3.2", name: "CPL Units Transcription", workplan_activity: "Activity 3: Scale CPL Access", status: "In Progress" }],
  workplan_goals: [],
};

function standIn(opts) {
  opts = opts || {};
  const db = JSON.parse(JSON.stringify(SEED)), log = [];
  const answer = (status, body) => Promise.resolve({ ok: status < 300, status: status,
    json: () => (body == null ? Promise.reject(new Error("no body")) : Promise.resolve(JSON.parse(JSON.stringify(body)))),
    text: () => Promise.resolve(body == null ? "" : JSON.stringify(body)) });
  const fetch = function (url, init) {
    init = init || {};
    const u = new URL(String(url), URL_), m = /\/rest\/v1\/([a-z_0-9]+)$/.exec(u.pathname);
    if (!m || !db[m[1]]) return answer(200, []);
    const t = m[1], h = init.headers || {}, method = init.method || "GET", prefer = h.Prefer || "", given = GIVEN[t];
    const own = !!h.Authorization && h.Authorization !== "Bearer " + ANON;
    const cols = (u.searchParams.get("select") || "*").split(",");
    const filters = Array.from(u.searchParams).filter((p) => ["select", "order", "limit", "on_conflict"].indexOf(p[0]) < 0);
    const order = (u.searchParams.get("order") || "").split(",").filter(Boolean).map((o) => o.split(".")[0]);
    const may = (list) => own || !given || list.every((c) => given.indexOf(c) >= 0);
    const back = /return=representation/.test(prefer), sent = init.body ? JSON.parse(init.body) : null;
    const a = { t: t, method: method, cols: cols, sent: sent, own: own, status: 0 };
    log.push(a);
    const done = (status, body) => { a.status = status; return answer(status, body); };
    const refuse = () => done(401, { code: "42501", message: "permission denied for table " + t });
    if (!may(filters.map((f) => f[0]).concat(order))) return refuse();
    if ((method === "GET" || back) && !may(cols)) return refuse();
    const hit = (r) => filters.every((f) => String(r[f[0]]) === f[1].replace(/^eq\./, ""));
    const give = (r) => (cols[0] === "*" ? r : cols.reduce((o, c) => { o[c] = r[c] === undefined ? null : r[c]; return o; }, {}));
    const editor = own || h["x-team-pass"] === "open sesame";
    if (method === "GET") {
      const rows = db[t].filter(hit);
      if (order[0] === "created_at") rows.sort((x, y) => (x.created_at < y.created_at ? 1 : -1));
      return done(200, rows.map(give));
    }
    if (method === "POST") {
      if (opts.beforeAdd && t === "item_raci") opts.beforeAdd(db);
      if (!editor) return refuse();
      const merge = /merge-duplicates/.test(prefer);
      if (merge && !may(Object.keys(sent))) return refuse();
      const there = KEY[t] && db[t].filter((r) => KEY[t].every((k) => r[k] === sent[k]))[0];
      if (there && !merge) return done(409, { code: "23505", message: "duplicate key value" });
      const row = Object.assign(there || (t === "item_updates" ? { id: 100 + db[t].length, created_at: "2026-10-02T10:00:00Z", edited_at: null } : {}), sent);
      if (!there) db[t].push(row);
      return done(201, back ? [give(row)] : null);
    }
    const rows = editor ? db[t].filter(hit) : [];
    if (method === "DELETE") db[t] = db[t].filter((r) => rows.indexOf(r) < 0);
    else rows.forEach((r) => Object.assign(r, sent));
    return done(back ? 200 : 204, back ? rows.map(give) : null);
  };
  return { db: db, log: log, fetch: fetch, of: (t) => log.filter((a) => a.t === t) };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms || 30));
function page(html, files, s, setup) {
  const dom = new JSDOM("<!doctype html><html><head></head><body>" + html + "</body></html>", { runScripts: "outside-only", url: URL_ });
  const w = dom.window;
  w.fetch = s.fetch;
  w.CPL_DATA = { last_updated: "July 6, 2026", kpis: {}, live_updates: {},
    activity_kpis: [{ activity_id: "Activity 1", activity_name: "Build the infrastructure", kpis: [{ id: "1.1", name: "MAP Platform Development" }] },
      { activity_id: "Activity 3", activity_name: "Scale CPL Access", kpis: [] }],
    projects: [{ id: "1.1", name: "MAP Platform Development", activity: "Activity 1: Build the infrastructure", update: "The first plan." },
      { id: "3.2", name: "CPL Units Transcription", activity: "Activity 3: Scale CPL Access", update: "The first plan." }] };
  if (setup) setup(w);
  files.forEach((f) => w.eval(f === "cpl_writer.js" ? WRITER : read(f)));
  return w;
}
// Pick one person for one role of one row, as an editor does, and save.
async function assign(w, key, role, name) {
  const d = w.document;
  d.querySelector('[data-raci-key="' + key + '"]').querySelectorAll(".raci-cell-btn")["RACI".indexOf(role)].click();
  Array.from(d.querySelectorAll(".raci-pick")).filter((p) => p.textContent.indexOf(name) === 0)
    .forEach((p) => { p.querySelector("input").checked = true; });
  Array.from(d.querySelectorAll(".raci-btn-go")).filter((b) => b.textContent === "Save")[0].click();
  await wait();
}
const saves = (s) => s.of("item_raci").filter((a) => a.method !== "GET");
const steps = (s) => saves(s).map((a) => a.method + " " + a.status).join(", ");
const rowOf = (s, id) => s.db.item_raci.filter((r) => r.item_id === id);
const cell = (w, key, role) => w.document.querySelector('[data-raci-key="' + key + '"]').querySelectorAll(".raci-cell")["RACI".indexOf(role)].textContent;
const phrase = (p) => (w) => w.localStorage.setItem("cpl_team_pass", p);
const RACI = "<div id='raci-root'></div>";

(async function () {
  // ── (a) the matrix and the history ──
  let s = standIn();
  let w = page(RACI, ["raci.js"], s, phrase("open sesame"));
  w.CPL_RACI_TAB.boot(); await wait();
  check("(a) the matrix draws the saved assignment", /Responsible One/.test(cell(w, "project:1.1", "R")), cell(w, "project:1.1", "R"));
  w.document.querySelector('[data-raci-key="project:1.1"] .raci-upd-btn').click();
  const entries = () => Array.from(w.document.querySelectorAll(".raci-upd-entry .raci-upd-body")).map((e) => e.textContent).join(" | ");
  check("(a) the item's updates are listed, newest first", entries() === "The newest note. | The older note.", entries());
  const meta = w.document.querySelector(".raci-upd-entry .raci-upd-meta");
  check("(a) an edited update says so", !!meta && / · edited$/.test(meta.textContent));

  // ── (d) an update posted on the team phrase ──
  w.document.querySelector(".raci-upd-ta").value = "Posted on the phrase.";
  Array.from(w.document.querySelectorAll(".raci-btn-go")).filter((b) => /Save update/.test(b.textContent))[0].click();
  await wait();
  const post = s.of("item_updates").filter((a) => a.method === "POST");
  check("(d) the update is saved once, with who posted it", post.length === 1 && post[0].status === 201 && post[0].sent.author === "(team)", post.map((a) => a.status).join());
  check("(d) it heads the history, with Edit and Delete on it", /^Posted on the phrase\. \| The newest note\./.test(entries())
    && w.document.querySelector(".raci-upd-entry").querySelectorAll(".raci-upd-act").length === 2, entries());
  check("(d) and no second read was needed to find its id", s.of("item_updates").filter((a) => a.method === "GET").length === 1);
  check("(a) nothing the tab did not ask for is on the page", w.document.body.textContent.indexOf(UNASKED) < 0);

  // ── (b) saves on the team phrase ──
  s = standIn();
  w = page(RACI, ["raci.js"], s, phrase("open sesame"));
  w.CPL_RACI_TAB.boot(); await wait();
  await assign(w, "project:1.1", "A", "Accountable One");
  check("(b) an item with a row: one change, no add", steps(s) === "PATCH 200", steps(s));
  check("(b) the row keeps its other roles and says who saved it", rowOf(s, "1.1").length === 1 && rowOf(s, "1.1")[0].raci.R[0].name === "Responsible One"
    && rowOf(s, "1.1")[0].raci.A[0].name === "Accountable One" && rowOf(s, "1.1")[0].updated_by === "(team)", JSON.stringify(rowOf(s, "1.1")));
  check("(b) the matrix shows it and the window closes", /Accountable One/.test(cell(w, "project:1.1", "A")) && !w.document.getElementById("raciOverlay"));
  s.log.length = 0;
  await assign(w, "project:3.2", "R", "Responsible One");
  check("(b) an item with no row: the change finds none, then one add", steps(s) === "PATCH 200, POST 201" && rowOf(s, "3.2").length === 1
    && rowOf(s, "3.2")[0].item_type === "project" && rowOf(s, "3.2")[0].updated_by === "(team)", steps(s));
  s.log.length = 0;
  await assign(w, "project:3.2", "C", "Accountable One");
  check("(b) and the next save changes that row", steps(s) === "PATCH 200" && rowOf(s, "3.2").length === 1
    && rowOf(s, "3.2")[0].raci.R.length === 1 && rowOf(s, "3.2")[0].raci.C.length === 1, steps(s));

  // ── (c) the two ways a save can miss ──
  s = standIn({ beforeAdd: (db) => { if (!db.item_raci.some((r) => r.item_id === "3.2")) {
    db.item_raci.push({ item_type: "project", item_id: "3.2", raci: { R: [], A: [], C: [], I: [] }, updated_by: "another editor" }); } } });
  w = page(RACI, ["raci.js"], s, phrase("open sesame"));
  w.CPL_RACI_TAB.boot(); await wait();
  await assign(w, "project:3.2", "R", "Responsible One");
  check("(c) an add another editor beat is made on their row", steps(s) === "PATCH 200, POST 409, PATCH 200" && rowOf(s, "3.2").length === 1
    && rowOf(s, "3.2")[0].raci.R[0].name === "Responsible One" && !w.document.getElementById("raciOverlay"), steps(s));
  s = standIn();
  w = page(RACI, ["raci.js"], s, phrase("last month's phrase"));
  w.CPL_RACI_TAB.boot(); await wait();
  await assign(w, "project:1.1", "A", "Accountable One");
  check("(c) a phrase no longer good: the window says the save failed and the row stands", /save failed \(401\)/.test(w.document.querySelector(".raci-modal-msg").textContent)
    && rowOf(s, "1.1")[0].raci.A.length === 0, w.document.querySelector(".raci-modal-msg").textContent);
  w.CPL_RACI_TAB.render();
  check("(c) and the cell goes back to what is saved", !/Accountable One/.test(cell(w, "project:1.1", "A")), cell(w, "project:1.1", "A"));

  // ── (b) signed in, the same save ──
  s = standIn();
  w = page(RACI, ["raci.js"], s, (x) => x.sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: "aaa.bbb.ccc", email: "a reviewer", exp: Date.now() + 3600000 })));
  w.CPL_RACI_TAB.boot(); await wait();
  await assign(w, "project:3.2", "I", "Accountable One");
  check("(b) signed in, the same two steps on the person's own sign-in", steps(s) === "PATCH 200, POST 201" && saves(s).every((a) => a.own)
    && rowOf(s, "3.2")[0].updated_by === "a reviewer", steps(s));

  // ── (e) the pages that only read ──
  s = standIn();
  w = page("", ["nav_overlay.js"], s);
  await w.CPL_NAV_OVERLAY.load(); await wait();
  const nav = (w.CPL_NAV_OVERLAY.rows() || [])[0] || {};
  check("(e) the menu takes its saved name, place and audience", w.CPL_NAV_OVERLAY.labelFor("raci") === "Who does what" && nav.audience === "signed_in" && nav.pinned === true && nav.sort_order === 3,
    JSON.stringify(nav) + " " + s.log.map((a) => a.status).join());
  check("(e) and keeps no more than it asked for", JSON.stringify(nav).indexOf(UNASKED) < 0 && (w.localStorage.length === 0 || !Object.keys(w.localStorage).some((k) => w.localStorage.getItem(k).indexOf(UNASKED) >= 0)));

  s = standIn();
  w = page('<div class="activity-kpi-section" id="activityKpiSection"><div class="activity-kpi-grid">'
    + '<div class="activity-kpi-card" data-pid="5.1" data-activity="Activity 4" data-depth="0"><div class="akpi-name">The demonstration</div></div></div></div>'
    + '<details class="tabled-archived-wrap"><summary class="tabled-archived-summary">Tabled &amp; Archived <span class="tabled-archived-count">(0)</span></summary><div class="tabled-archived-grid"></div></details>',
    ["project_lifecycle.js"], s);
  w.CPL_PROJECT_LIFECYCLE.run(); await wait();
  const ledger = w.document.querySelector('.tabled-card[data-pid="5.1"]');
  check("(e) a tabled project leaves the cards and joins the Tabled & Archived record", w.document.querySelector('.activity-kpi-card[data-pid="5.1"]').style.display === "none" && !!ledger);
  check("(e) its entry gives the reason and the day", !!ledger && /Paused until funding is set\./.test(ledger.textContent) && /Since Jun 29, 2026/.test(ledger.textContent)
    && ledger.textContent.indexOf(UNASKED) < 0, ledger && ledger.textContent);

  s = standIn();
  w = page('<div id="tab-activities-projects"><div id="activityKpiSection"><div class="activity-group"><div class="activity-group-header"><h3>3: Scale CPL Access</h3>'
    + '<span><a href="#raci" class="act-raci-link" data-raci-key="activity:3">RACI</a></span></div><div class="cpl-live-update" data-update-key="activity:3"></div></div></div></div>', ["cpl_writer.js", "activity_summaries.js"], s);
  await wait();
  const fresh = w.document.querySelector(".as-fresh");
  check("(e) each activity says how current its summary is", !!fresh && fresh.textContent === "Summary posted Jun 29, 2026 · 1 sub-activity update since", fresh && fresh.textContent);

  s = standIn();
  w = page("<div id='annual-report-root'></div>", ["cpl_writer.js", "annual_report.js"], s);
  w.CPL_ANNUAL_REPORT.boot(); await wait();
  const root = w.document.getElementById("annual-report-root");
  const text = root.textContent + Array.from(root.querySelectorAll("textarea")).map((t) => t.value).join(" ");
  check("(e) the annual report folds in the newest update", /The newest note\./.test(text) && text.indexOf(UNASKED) < 0, text.slice(0, 200));
  for (const [file, api] of [["master_report.js", "CPL_MASTER_REPORT"], ["report_generator.js", "CPL_CUSTOM_REPORT"]]) {
    s = standIn();
    w = page("", ["cpl_writer.js", file], s);
    const live = await w[api].fetchLiveOverlay();
    check("(e) " + file + " gets the newest update and the lead of each item", live.updates["project:1.1"].body === "The newest note."
      && live.raci["project:1.1"].R[0].name === "Responsible One" && JSON.stringify(live).indexOf(UNASKED) < 0, JSON.stringify(live).slice(0, 200));
  }

  const bad = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS" : "FAIL") + " - " + r[0] + (r[1] ? "" : ": " + String(r[2] === undefined ? "" : r[2]).slice(0, 400))));
  console.log("named_columns.test.js: " + (results.length - bad.length) + "/" + results.length + " checks passed");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.log("FAIL - the test itself threw: " + (e && e.stack || e)); process.exit(1); });
