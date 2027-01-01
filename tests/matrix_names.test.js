// The Team & RACI matrix by name, and the full record for an editor (S880).
//
// Every reader's page draws the matrix with names, from item_raci_names. An editor, someone signed in as a
// reviewer or holding the team phrase, also has each person's address, from the record itself (item_raci) and
// the directory (team_members): the nudge is addressed with it, the opt-out is matched on it, and a save puts it
// back. So a save is made from the full record and never from the matrix by name.
//
// The stand-in below answers the way the database does: the view gives names to every reader, and the record and
// the directory give their rows to an editor alone ("editors", the rule the record takes from the directory).
// "open" is the rule before it, and view: false the database before the view is there (404), since the pages go
// live between the two database changes and must work on each side of both.
//
// What this pins:
//   (a) a visitor's pages draw every name, never ask for the record, and neither receive nor hold an address;
//   (b) without the view the same names are drawn and no address is; nothing can be edited from them;
//   (c) an editor reads the record and the directory on their own credential: nudge, opt-out and directory;
//   (d) every address stands through an edit, a copy, an add and another editor's change in between;
//   (e) unlocking in place reads the record before anything can be edited, and a slow earlier read never lands
//       over it;
//   (f) a record without its addresses is never sent, whoever asks; Lock and a sign-out end editing;
//   (g) a page that reads the matrix is one this test runs.
//
// Run from repo root: `npm test` (or `node tests/matrix_names.test.js`).
const fs = require("fs");
const { JSDOM, VirtualConsole } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms || 25));
const copy = (v) => JSON.parse(JSON.stringify(v));
const read = (f) => fs.readFileSync(f, "utf8");
const URL_ = "https://cpl-initiative.github.io/cpl-project-tracker/";
const PHRASE = "open sesame", REVIEWER = "rev.iew.er", TEAMMATE = "team.mate.one", ENDED = "end.ed.one";

// ── the people, the directory and the record ──
const PEOPLE = ["Ada One", "Ben Two", "Cam Three", "Dee Four", "Eve Five", "Fay Six", "Gil Seven"];
const BOOK = PEOPLE.reduce((o, n) => { o[n] = n.split(" ")[0].toLowerCase() + "@example.org"; return o; }, {});
const who = (list) => list.map((n) => ({ name: n, email: BOOK[n] }));
const raciOf = (R, A, C, I) => ({ R: who(R), A: who(A), C: who(C), I: who(I) });
const SEED = {
  team_members: [
    { id: 1, name: "Ada One", email: BOOK["Ada One"], role: "Lead", nudge: true },
    { id: 2, name: "Ben Two", email: BOOK["Ben Two"], role: "Dean", nudge: true },
    { id: 3, name: "Cam Three", email: BOOK["Cam Three"], role: "Analyst", nudge: false },   // held out of the nudges
    { id: 4, name: "Dee Four", email: BOOK["Dee Four"], role: "Counselor", nudge: true },
    { id: 6, name: "Fay Six", email: null, role: "Faculty", nudge: true }],                  // the record alone has their address
  // Eve Five is on two rows and not in the directory.
  item_raci: [
    { item_type: "activity", item_id: "1", raci: raciOf(["Ben Two"], [], [], ["Eve Five"]), scope: "program", updated_at: "2026-10-01T10:00:00Z" },
    { item_type: "project", item_id: "1.1", raci: raciOf(["Ada One", "Eve Five"], ["Ben Two", "Cam Three"], ["Fay Six"], []), scope: "program", updated_at: "2026-10-01T10:00:00Z" },
    { item_type: "project", item_id: "3.1", raci: raciOf(["Cam Three"], [], [], []), scope: "program", updated_at: "2026-10-01T10:00:00Z" }],
  item_updates: [{ id: 21, item_type: "project", item_id: "1.1", body: "The newest note.", raw: null, created_at: "2026-07-05T10:00:00Z", edited_at: null }],
  project_lifecycle: [],
};
const ROLES = ["R", "A", "C", "I"];
const byName = (raci) => ROLES.reduce((o, k) => { o[k] = (raci[k] || []).map((p) => ({ name: p.name })); return o; }, {});
const thin = (raci) => ROLES.some((k) => (raci[k] || []).some((p) => !p || p.email === undefined));
// A record in one line: who is in each role, and anyone whose address is not their own.
const told = (raci) => ROLES.map((k) => k + ": " + ((raci || {})[k] || []).map((p) => p.name + (p.email === BOOK[p.name] ? "" : " (not their address)")).join(", ")).join("; ");

const EVERY = [];   // every request any page in this file makes
function standIn(opts) {
  const o = Object.assign({ rule: "editors", view: true }, opts), db = copy(SEED), log = [];
  const fetch = function (url, init) {
    init = init || {};
    const u = new URL(String(url), URL_), t = u.pathname.split("/").pop(), h = init.headers || {}, method = init.method || "GET";
    const bearer = String(h.Authorization || "").replace("Bearer ", ""), phrase = h["x-team-pass"];
    const editor = phrase === PHRASE || bearer === REVIEWER;
    const a = { t: t, method: method, editor: editor, phrase: phrase, bearer: bearer, sent: init.body ? JSON.parse(init.body) : null, status: 0, gave: "" };
    a.thin = !!(t === "item_raci" && a.sent && a.sent.raci && thin(a.sent.raci));
    log.push(a); EVERY.push(a);
    const give = (status, body) => {
      a.status = status; a.gave = body == null ? "" : JSON.stringify(body);
      const r = { ok: status < 300, status: status, text: () => Promise.resolve(a.gave),
        json: () => (a.gave ? Promise.resolve(JSON.parse(a.gave)) : Promise.reject(new Error("no body"))) };
      return Promise.resolve(o.hold ? o.hold(a) : null).then(() => r);
    };
    if (t === "team_pass_verify") return give(200, phrase === PHRASE);
    if (t === "token") return give(400, { error: "refresh_token_not_found" });
    if (bearer === ENDED) return give(401, { message: "JWT expired" });
    const cols = (u.searchParams.get("select") || "*").split(",");
    const filters = Array.from(u.searchParams).filter((p) => ["select", "order"].indexOf(p[0]) < 0);
    const hit = (r) => filters.every((f) => String(r[f[0]]) === f[1].replace(/^eq\./, ""));
    const row = (r) => (cols[0] === "*" ? r : cols.reduce((out, c) => { out[c] = r[c] === undefined ? null : r[c]; return out; }, {}));
    if (t === "item_raci_names") return !o.view ? give(404, { code: "PGRST205" }) : method !== "GET" ? give(401, { code: "42501" })
      : give(200, db.item_raci.filter(hit).map((r) => row(Object.assign({}, r, { raci: byName(r.raci) }))));
    if (!db[t]) return give(200, []);
    if (method === "GET") {
      if (o.fails && o.fails(a)) return give(500, { message: "no answer" });
      const sees = editor || t === "item_updates" || t === "project_lifecycle" || (t === "item_raci" && o.rule === "open");
      return give(200, sees ? db[t].filter(hit).map(row) : []);
    }
    if (a.thin) return give(400, { code: "23514" });
    if (method === "POST") {
      if (!editor) return give(401, { code: "42501" });
      if (t === "item_raci" && o.beforeAdd) o.beforeAdd(db);
      if (t === "item_raci" && db[t].some((r) => r.item_type === a.sent.item_type && r.item_id === a.sent.item_id)) return give(409, { code: "23505" });
      db[t].push(Object.assign(t === "team_members" ? { id: 100 + db[t].length, nudge: true } : {}, copy(a.sent)));
      return give(201, null);
    }
    const rows = editor ? db[t].filter(hit) : [], back = /return=representation/.test(h.Prefer || "");
    rows.forEach((r) => Object.assign(r, copy(a.sent)));
    return give(back ? 200 : 204, back ? rows.map(row) : null);
  };
  return { db: db, log: log, fetch: fetch, o: o,
    of: (t, method) => log.filter((a) => a.t === t && (!method || a.method === method)),
    saves: () => log.filter((a) => a.t === "item_raci" && a.method !== "GET"),
    raci: (id, type) => (db.item_raci.filter((r) => r.item_id === id && r.item_type === (type || "project"))[0] || {}).raci };
}
function gate() { let open; const p = new Promise((r) => { open = r; }); return { p: p, open: open }; }

// ── a page ──
const TAB = "<div id='raci-root'></div>";
const CARDS = '<div class="project-card"><div><strong>Lead:</strong> <span class="cpl-raci-lead" data-raci-key="project:1.1">The first lead</span></div>'
  + '<a href="#raci" class="raci-link" data-raci-key="project:1.1">RACI</a></div>';
const EDITOR = { phrase: { phrase: PHRASE }, "sign-in": { token: REVIEWER } };
function page(files, s, as, html) {
  const vc = new VirtualConsole(), dom = new JSDOM("<!doctype html><html><head></head><body>" + (html || TAB) + "</body></html>",
    { runScripts: "outside-only", url: URL_, virtualConsole: vc });
  const w = dom.window;
  w.CPL_API = require("../cpl_api.js");   // the page loads it first
  w.drafts = 0; vc.on("jsdomError", (e) => { if (/navigation/i.test(e.message)) w.drafts++; });   // a mail draft opening
  w.said = []; w.alert = (m) => { w.said.push(m); };
  w.fetch = s.fetch;
  as = as || {};
  if (as.phrase) w.localStorage.setItem("cpl_team_pass", as.phrase);
  if (as.token) w.sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: as.token, email: "a reviewer", refresh_token: as.ended ? "used" : undefined,
    exp: Date.now() + (as.ended ? -1000 : 3600000) }));
  w.CPL_DATA = { last_updated: "July 6, 2026", kpis: {}, live_updates: {},
    activity_kpis: [{ activity_id: "Activity 1", activity_name: "Build the infrastructure", kpis: [{ id: "1.1", name: "MAP Platform Development" }] },
      { activity_id: "Activity 3", activity_name: "Scale CPL Access", kpis: [{ id: "3.1", name: "Outreach" }] }],
    projects: [{ id: "1.1", name: "MAP Platform Development", activity: "Activity 1: Build the infrastructure" },
      { id: "3.1", name: "Outreach", activity: "Activity 3: Scale CPL Access" }, { id: "3.2", name: "CPL Units Transcription", activity: "Activity 3: Scale CPL Access" }] };
  files.forEach((f) => w.eval(read(f)));
  return w;
}
async function tab(s, as) { const w = page(["raci.js"], s, as); w.CPL_RACI_TAB.boot(); await wait(); return w; }
const item = (w, key) => w.CPL_RACI_TAB._itemByKey(key);
const rowEl = (w, key) => w.document.querySelector('[data-raci-key="' + key + '"]');
const modal = (w) => w.document.getElementById("raciOverlay");
function press(w, label, within) {
  const b = Array.from((within || w.document).querySelectorAll("button")).filter((x) => x.textContent.trim() === label && !x.disabled)[0];
  if (!b) throw new Error("no button reads " + label);
  b.click();
}
// The matrix as drawn: the names in each cell of each row, and as the record has it.
const drawn = (w) => Array.from(w.document.querySelectorAll("[data-raci-key]")).map((r) => r.getAttribute("data-raci-key") + " "
  + Array.from(r.querySelectorAll(".raci-cell")).map((c) => Array.from(c.querySelectorAll(".raci-chip")).map((x) => x.textContent).join(", ")).join(" | ")).join("\n");
const recorded = (s) => ["activity:1", "project:1.1", "activity:3", "project:3.1", "project:3.2"].map((key) => { const at = key.split(":"), raci = s.raci(at[1], at[0]) || {};
  return key + " " + ROLES.map((k) => (raci[k] || []).map((p) => p.name).join(", ")).join(" | "); }).join("\n");
// Everywhere an address could be on a page: what it received, what it draws (with what its boxes hold), what the tab keeps.
const ADDRESS = /@example\.org/;
const received = (s) => s.log.map((a) => a.gave).join("\n");
const shown = (w) => w.document.documentElement.outerHTML + Array.from(w.document.querySelectorAll("input, textarea")).map((e) => e.value).join("\n");
const kept = (w) => JSON.stringify(w.CPL_RACI_TAB._state);
const refusal = (p) => p.then(() => "", (e) => e.message);
// Open the picker on one role of one row, check and uncheck people by name, and save.
async function assign(w, key, role, add, drop) {
  rowEl(w, key).querySelectorAll(".raci-cell-btn")[ROLES.indexOf(role)].click();
  Array.from(modal(w).querySelectorAll(".raci-pick")).forEach((p) => { const n = p.querySelector(".raci-pick-n").textContent, box = p.querySelector("input");
    if ((add || []).indexOf(n) >= 0) box.checked = true;
    if ((drop || []).indexOf(n) >= 0) box.checked = false; });
  press(w, "Save", modal(w)); await wait();
}

(async function () {
  let s, w;
  // ── (a) a visitor, before and after the record takes the directory's rule ──
  for (const rule of ["open", "editors"]) {
    s = standIn({ rule: rule }); w = await tab(s);
    check("(a) " + rule + ": the matrix draws every name in its role", drawn(w) === recorded(s), drawn(w));
    press(w, "Team Directory");
    const dir = w.document.getElementById("raci-root").textContent;
    check("(a) " + rule + ": the directory says how it opens", /Team Directory opens with the team phrase or a reviewer sign-in/.test(dir), dir.slice(-200));
    press(w, "RACI Matrix");
    rowEl(w, "project:1.1").querySelector(".raci-upd-btn").click();
    check("(a) " + rule + ": an item's updates open, with its lead by name", /The newest note\./.test(modal(w).textContent) && /Ada One, Eve Five/.test(modal(w).textContent), modal(w).textContent);
    check("(a) " + rule + ": the tab never asks for the record", s.of("item_raci").length === 0 && s.of("item_raci_names").length === 1, s.log.map((a) => a.t).join());
    check("(a) " + rule + ": and no address is received, drawn or kept", !ADDRESS.test(received(s)) && !ADDRESS.test(shown(w)) && !ADDRESS.test(kept(w)));
    check("(a) " + rule + ": nothing on the matrix edits", !w.document.querySelector(".raci-cell-btn, .raci-copy-btn, .raci-itemnudge-btn, .raci-filter-nudge"));
  }

  // ── (a, b) the pages that draw names ask for names, whoever reads them ──
  const lead = (x) => x.document.querySelector(".cpl-raci-lead").textContent;
  for (const view of [true, false]) for (const as of [null, EDITOR.phrase]) {
    const on = (view ? "(a) " : "(b) without the view, ") + (as ? "an editor's " : "a visitor's ");
    const asked = (st) => st.log.filter((a) => /^item_raci/.test(a.t)).map((a) => a.t).join();
    const right = (st) => asked(st) === (view ? "item_raci_names" : "item_raci_names,item_raci") && (!view || !ADDRESS.test(received(st)));
    s = standIn({ view: view, rule: view ? "editors" : "open" });
    w = page(["card_raci.js"], s, as, CARDS); await wait();
    w.document.querySelector(".raci-link").dispatchEvent(new w.MouseEvent("mouseover", { bubbles: true }));
    const pop = w.document.querySelector(".cpl-raci-pop");
    check(on + "cards name the lead and the roster", /Ada One/.test(lead(w)) && !!pop && ["Ada One", "Eve Five", "Ben Two", "Cam Three", "Fay Six"].every((n) => pop.textContent.indexOf(n) >= 0), lead(w));
    check(on + "cards ask for the matrix by name", right(s) && !ADDRESS.test(shown(w)), asked(s));
    for (const [file, api] of [["master_report.js", "CPL_MASTER_REPORT"], ["report_generator.js", "CPL_CUSTOM_REPORT"]]) {
      s = standIn({ view: view, rule: view ? "editors" : "open" });
      w = page(["cpl_writer.js", file], s, as, "<main></main>");
      const live = await w[api].fetchLiveOverlay();
      check(on + file + " gets each item's people by name", right(s) && told(live.raci["project:1.1"]).replace(/ \(not their address\)/g, "") === told(SEED.item_raci[1].raci), asked(s));
    }
  }

  // ── (b) the tab without the view ──
  s = standIn({ view: false, rule: "open" }); w = await tab(s);
  check("(b) without the view the matrix draws every name", drawn(w) === recorded(s), drawn(w));
  check("(b) it draws and keeps names alone", !ADDRESS.test(shown(w)) && !ADDRESS.test(kept(w)));
  check("(b) and it cannot be edited from them", !w.document.querySelector(".raci-cell-btn")
    && /matrix by name/.test(await refusal(w.CPL_RACI_TAB._saveRaci(item(w, "project:1.1"), copy(w.CPL_RACI_TAB._state.raci["project:1.1"])))) && s.saves().length === 0);

  // ── (c, d) an editor, by phrase and by sign-in, before and after the rule ──
  const before = told(SEED.item_raci[1].raci), withDee = before.replace("A: Ben Two, Cam Three", "A: Ben Two, Cam Three, Dee Four");
  for (const rule of ["open", "editors"]) for (const by of ["phrase", "sign-in"]) {
    const on = " " + rule + ", " + by + ": ";
    s = standIn({ rule: rule }); w = await tab(s, EDITOR[by]);
    check("(c)" + on + "the matrix comes from the record, on the editor's credential", drawn(w) === recorded(s) && s.of("item_raci_names").length === 0
      && s.of("item_raci").every((a) => a.editor) && s.of("team_members").every((a) => a.editor), drawn(w));
    check("(c)" + on + "the page says editing is open", /Editing unlocked/.test(w.document.querySelector(".raci-auth").textContent));
    // The nudge: Responsible and Accountable, less the one held out of the nudges.
    const to = decodeURIComponent(w.CPL_RACI_TAB._itemNudgeHref(item(w, "project:1.1"))).replace(/^mailto:/, "").split("?")[0];
    check("(c)" + on + "an item's nudge goes to its people, less the one held out", to === [BOOK["Ada One"], BOOK["Eve Five"], BOOK["Ben Two"]].join(";"));
    check("(c)" + on + "the team nudge follows the directory", decodeURIComponent(w.CPL_RACI_TAB._nudgeHref()).indexOf([BOOK["Ada One"], BOOK["Ben Two"], BOOK["Dee Four"]].join(";") + "?") === 7);
    press(w, "Team Directory");
    check("(c)" + on + "the directory shows each address", ["Ada One", "Ben Two", "Cam Three", "Dee Four"].every((n) => w.document.querySelector(".raci-dir").textContent.indexOf(BOOK[n]) >= 0));
    press(w, "RACI Matrix");

    await assign(w, "project:1.1", "A", ["Dee Four"]);
    check("(d)" + on + "adding one person changes that role alone, addresses and all", told(s.raci("1.1")) === withDee, told(s.raci("1.1")));
    await assign(w, "project:1.1", "R", [], ["Ada One"]);
    check("(d)" + on + "removing one person keeps the other, who is not in the directory", told(s.raci("1.1")).indexOf("R: Eve Five; A: Ben Two, Cam Three, Dee Four; C: Fay Six;") === 0, told(s.raci("1.1")));
    await assign(w, "project:1.1", "C", ["Ada One"]);
    check("(d)" + on + "an address the directory does not have stays on the record", told(s.raci("1.1")).indexOf("C: Ada One, Fay Six;") > 0, told(s.raci("1.1")));

    rowEl(w, "project:1.1").querySelector(".raci-copy-btn").click();
    Array.from(modal(w).querySelectorAll(".raci-copy-pick")).filter((p) => /^3\.[12] /.test(p.textContent)).forEach((p) => p.querySelector("input").click());
    press(w, "Copy to 2 rows", modal(w)); await wait();
    check("(d)" + on + "a copy carries every address, to a row that stood and to a new one", told(s.raci("3.1")) === told(s.raci("1.1")) && told(s.raci("3.2")) === told(s.raci("1.1"))
      && !/not their/.test(told(s.raci("3.2"))) && !modal(w), told(s.raci("3.2")));

    press(w, "Team Directory"); press(w, "Add member");
    const box = modal(w).querySelectorAll("input"); box[0].value = "Gil Seven"; box[1].value = BOOK["Gil Seven"];
    press(w, "Add member", modal(w)); await wait();
    press(w, "RACI Matrix");
    await assign(w, "activity:3", "R", ["Gil Seven"]);
    check("(d)" + on + "a member just added goes on a row with their address", told(s.raci("3", "activity")) === "R: Gil Seven; A: ; C: ; I: ", told(s.raci("3", "activity")));
    check("(d)" + on + "the matrix shows what was saved, and every save landed", drawn(w) === recorded(s) && s.saves().length >= 8 && s.saves().every((a) => a.status < 300), s.saves().map((a) => a.method + " " + a.status).join());
  }

  // ── (d) another editor's change since this page was read ──
  s = standIn(); w = await tab(s, EDITOR.phrase);
  const other = s.db.item_raci.filter((r) => r.item_id === "1.1")[0].raci;
  other.C.push(who(["Dee Four"])[0]); other.A.push(who(["Gil Seven"])[0]);
  await assign(w, "project:1.1", "A", ["Ada One"], ["Cam Three"]);
  check("(d) another editor's people stand, in this role and the others", told(s.raci("1.1")) === "R: Ada One, Eve Five; A: Ada One, Ben Two, Gil Seven; C: Fay Six, Dee Four; I: ", told(s.raci("1.1")));
  s = standIn({ beforeAdd: (db) => { if (!db.item_raci.some((r) => r.item_id === "3.2")) db.item_raci.push({ item_type: "project", item_id: "3.2", raci: raciOf([], ["Ben Two"], [], []) }); } });
  w = await tab(s, EDITOR.phrase);
  await assign(w, "project:3.2", "R", ["Ada One"]);
  check("(d) an add another editor beat joins the row they made", told(s.raci("3.2")) === "R: Ada One; A: Ben Two; C: ; I: " && s.saves().map((a) => a.status).join() === "200,409,200", told(s.raci("3.2")));
  s = standIn(); w = await tab(s, EDITOR.phrase);
  s.o.fails = (a) => a.t === "item_raci";
  await assign(w, "project:1.1", "R", ["Dee Four"]);
  check("(d) a row that cannot be read is not saved over, and the window says so", s.saves().length === 0 && /save failed \(500\)/.test(modal(w).querySelector(".raci-modal-msg").textContent) && told(s.raci("1.1")) === before,
    modal(w) && modal(w).textContent.slice(-120));
  s = standIn({ fails: (a) => a.t === "team_members" }); w = await tab(s, EDITOR.phrase);
  await assign(w, "project:1.1", "R", [], ["Ada One"]);
  check("(d) without the directory the picker still lists who is on the role, and keeps them", told(s.raci("1.1")) === before.replace("Ada One, ", ""), told(s.raci("1.1")));

  // ── (c) which credential ──
  s = standIn(); w = await tab(s, { token: TEAMMATE, phrase: PHRASE });
  await assign(w, "project:1.1", "I", ["Dee Four"]);
  check("(c) a teammate signed in and holding the phrase edits on the phrase", told(s.raci("1.1")) === before + "Dee Four" && s.saves().every((a) => a.bearer === TEAMMATE && a.phrase === PHRASE), told(s.raci("1.1")));
  s = standIn(); w = await tab(s, { token: ENDED, ended: true, phrase: PHRASE });
  await assign(w, "project:1.1", "I", ["Dee Four"]);
  check("(c) a sign-in that has ended leaves the phrase", told(s.raci("1.1")) === before + "Dee Four" && /team phrase/.test(w.document.querySelector(".raci-auth").textContent), told(s.raci("1.1")));
  for (const [name, as, says] of [["last month's phrase", { phrase: "last month's" }, /no longer opens editing\. Enter the current one/], ["a sign-in that is not a reviewer's", { token: TEAMMATE }, /This sign-in does not open editing here/]]) {
    s = standIn(); w = await tab(s, as);
    check("(c) " + name + ": the matrix by name, and the bar says why", drawn(w) === recorded(s) && says.test(w.document.querySelector(".raci-auth").textContent)
      && !w.document.querySelector(".raci-cell-btn") && !ADDRESS.test(kept(w)), w.document.querySelector(".raci-auth").textContent);
    check("(f) " + name + ": nothing saves", /matrix by name/.test(await refusal(w.CPL_RACI_TAB._saveRaci(item(w, "project:1.1"), copy(w.CPL_RACI_TAB._state.raci["project:1.1"])))) && s.saves().length === 0);
    w.document.querySelector(".raci-auth input").value = PHRASE; press(w, "Unlock editing"); await wait();
    await assign(w, "project:1.1", "I", ["Dee Four"]);
    check("(c) " + name + ": the current phrase opens it", told(s.raci("1.1")) === before + "Dee Four", told(s.raci("1.1")));
  }

  // ── (e) unlocking in place ──
  const reads = () => s.of("item_raci", "GET").filter((a) => a.editor && a.status === 200);
  for (const from of ["the bar", "a card's update"]) {
    const g = gate();
    s = standIn({ hold: (a) => (a.t === "item_raci" && a.method === "GET" ? g.p : null) }); w = await tab(s);
    if (from !== "the bar") { w.CPL_RACI_TAB.openCardUpdate("project:1.1"); await wait(); }
    const at = from === "the bar" ? w.document.querySelector(".raci-auth") : modal(w);
    at.querySelector("input").value = "a guess"; press(w, "Unlock editing", at); await wait();
    check("(e) " + from + ": a phrase that does not match opens nothing", /doesn't match/.test(at.textContent) && s.of("item_raci").length === 0 && !w.localStorage.getItem("cpl_team_pass"), at.textContent);
    at.querySelector("input").value = PHRASE; press(w, "Unlock editing", at); await wait();
    const early = await refusal(w.CPL_RACI_TAB._saveRaci(item(w, "project:1.1"), copy(w.CPL_RACI_TAB._state.raci["project:1.1"])));
    check("(e) " + from + ": until the record is read, nothing can be edited", reads().length === 1 && /matrix by name/.test(early) && s.saves().length === 0
      && !w.document.querySelector(".raci-cell-btn, .raci-copy-btn") && !w.document.querySelector(".raci-upd-ta"), early);
    g.open(); await wait();
    check("(e) " + from + ": then editing opens" + (from === "the bar" ? "" : ", in the same window"), !!w.document.querySelector(".raci-cell-btn") && (from === "the bar" || !!modal(w).querySelector(".raci-upd-ta")));
    if (modal(w)) press(w, "Cancel", modal(w));
    await assign(w, "project:1.1", "A", ["Dee Four"]);
    const first = s.log.indexOf(s.saves()[0]), full = s.log.indexOf(reads()[0]);
    check("(e) " + from + ": the first save follows the read and keeps every address", full >= 0 && first > full && told(s.raci("1.1")) === withDee, told(s.raci("1.1")));
  }
  let g = gate();
  s = standIn({ hold: (a) => (a.t === "team_pass_verify" ? g.p : null) }); w = await tab(s);
  w.CPL_RACI_TAB.openCardUpdate("project:1.1"); await wait();
  modal(w).querySelector("input").value = PHRASE; press(w, "Unlock editing", modal(w));
  press(w, "Cancel", modal(w)); g.open(); await wait();
  check("(e) a window closed while the phrase was checked stays closed, and the page is unlocked", !modal(w) && !!w.document.querySelector(".raci-cell-btn"));

  g = gate();
  s = standIn({ hold: (a) => (a.t === "item_raci_names" ? g.p : null) }); w = page(["raci.js"], s); w.CPL_RACI_TAB.boot(); await wait();
  w.localStorage.setItem("cpl_team_pass", PHRASE);          // unlocked on another tab while this one was still loading
  w.CPL_RACI_TAB.openCardUpdate("project:1.1"); await wait();
  if (modal(w)) press(w, "Cancel", modal(w));
  g.open(); await wait();
  check("(e) a slow earlier read does not land over the record", w.CPL_RACI_TAB._state.full && ADDRESS.test(kept(w)) && !!w.document.querySelector(".raci-cell-btn"));
  await assign(w, "project:1.1", "A", ["Dee Four"]);
  check("(e) and the next save keeps every address", told(s.raci("1.1")) === withDee, told(s.raci("1.1")));

  s = standIn(); w = await tab(s);
  w.CPL_RACI_TAB.openCardNudge("project:1.1"); await wait();
  check("(e) a visitor's nudge asks for the phrase", /Enter the team phrase to draft it/.test(modal(w).textContent) && w.drafts === 0 && !ADDRESS.test(received(s)), modal(w) && modal(w).textContent);
  modal(w).querySelector("input").value = PHRASE; press(w, "Unlock editing", modal(w)); await wait();
  check("(e) then it opens the draft and marks who was nudged", w.drafts === 1 && !modal(w) && s.db.team_members.filter((m) => m.last_nudged_at).map((m) => m.name).join() === "Ada One,Ben Two",
    w.drafts + " " + s.db.team_members.filter((m) => m.last_nudged_at).map((m) => m.name).join());

  // ── (f) a record without its addresses, Lock, and a sign-out elsewhere ──
  s = standIn(); w = await tab(s);
  check("(f) a visitor's page saves nothing, not even a full record", /matrix by name/.test(await refusal(w.CPL_RACI_TAB._saveRaci(item(w, "project:1.1"), copy(SEED.item_raci[1].raci)))) && s.saves().length === 0);
  s = standIn(); w = await tab(s, EDITOR.phrase);
  check("(f) an editor's page does not send a record by name", /matrix by name/.test(await refusal(w.CPL_RACI_TAB._saveRaci(item(w, "project:1.1"), byName(SEED.item_raci[1].raci)))) && s.saves().length === 0);
  g = gate(); s.o.hold = (a) => (a.t === "item_raci_names" ? g.p : null);
  const heldRecord = copy(w.CPL_RACI_TAB._state.raci["project:1.1"]);
  press(w, "Lock"); await wait();
  check("(f) Lock ends editing at once", /matrix by name/.test(await refusal(w.CPL_RACI_TAB._saveRaci(item(w, "project:1.1"), heldRecord))) && s.saves().length === 0);
  g.open(); await wait();
  check("(f) and the page goes back to names", drawn(w) === recorded(s) && !ADDRESS.test(kept(w)) && !ADDRESS.test(shown(w)) && !w.document.querySelector(".raci-cell-btn"));
  s = standIn(); w = await tab(s, EDITOR.phrase);
  w.localStorage.removeItem("cpl_team_pass");
  w.dispatchEvent(new w.CustomEvent("cpl-tab-activated", { detail: { tab: "raci" } })); await wait();
  check("(f) a sign-out elsewhere is taken up when the tab is next opened", drawn(w) === recorded(s) && !ADDRESS.test(kept(w)) && !w.document.querySelector(".raci-cell-btn"));
  w.localStorage.setItem("cpl_team_pass", PHRASE);
  w.dispatchEvent(new w.CustomEvent("cpl-tab-activated", { detail: { tab: "raci" } })); await wait();
  check("(f) and so is an unlock", w.CPL_RACI_TAB._state.full && !!w.document.querySelector(".raci-cell-btn"));
  s = standIn(); w = await tab(s);
  w.localStorage.setItem("cpl_team_pass", PHRASE);
  w.CPL_RACI_TAB.openCardNudge("project:1.1"); await wait();
  check("(f) a card takes up an unlock made elsewhere, without asking again", w.drafts === 1 && !modal(w));
  check("(f) no page in this file sent a record without its addresses", EVERY.filter((a) => a.t === "item_raci" && a.method !== "GET").length > 40 && !EVERY.some((a) => a.thin));

  // ── (g) every page that reads the matrix is above ──
  const READERS = ["card_raci.js", "master_report.js", "raci.js", "report_generator.js"];
  const found = fs.readdirSync(".").filter((f) => /\.(js|html)$/.test(f) && fs.statSync(f).size < 6e6 && /item_raci(_names)?\?/.test(read(f))).sort();
  check("(g) every page that reads the matrix is one this test runs", found.join() === READERS.join(), found.join());

  const bad = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "PASS" : "FAIL") + " - " + r[0] + (r[1] ? "" : ": " + String(r[2] === undefined ? "" : r[2]).slice(0, 400))));
  console.log("matrix_names.test.js: " + (results.length - bad.length) + "/" + results.length + " checks passed");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { results.forEach((r) => { if (!r[1]) console.log("FAIL - " + r[0] + ": " + String(r[2] || "").slice(0, 400)); });
  console.log("FAIL - the test itself threw: " + (e && e.stack || e)); process.exit(1); });
