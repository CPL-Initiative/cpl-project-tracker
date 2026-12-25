// commons_save.js: the one writer for #commons/lists (Commons views retirement plan, section 3a, step P0.2).
// Guards the failure modes the plan names:
//   (1) signed out, or holding only the team phrase, nothing is sent;
//   (2) an empty return=representation reads as refused, never as saved;
//   (3) batches of 200, and one refused batch never hides the others;
//   (4) take back deletes only the signed-in reviewer's own rows;
//   (5) a decision-table save stamps the signed-in email, whatever the row supplied;
//   (6) person-settled wins: a person's row outranks a newer machine row; a bot row carrying a person's ruling is a
//       person's; a via of ai-assist never raises a machine row;
//   (7) no write asks kb_curation for reviewer_email back.
//   (8) a stamped row carries reviewed_at (an upsert keeps the first one), and never shares a batch with a plain row.
// Run from repo root: `npm test` (or `node tests/commons_save.test.js`).
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const SRC = fs.readFileSync(path.join(__dirname, "..", "commons_save.js"), "utf8");
const failed = [];
let passed = 0;
function check(name, cond) { if (cond) passed++; else { failed.push(name); console.log("FAIL " + name); } }

function mount(opts) {
  opts = opts || {};
  const dom = new JSDOM("<!doctype html><html><body></body></html>",
    { url: "https://cpl-initiative.github.io/cpl-project-tracker/index.html", runScripts: "dangerously" });
  const w = dom.window;
  const store = {};
  Object.defineProperty(w, "localStorage", { value: {
    getItem: function (k) { return k in store ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; }
  }, configurable: true });
  if (opts.phrase) store.cpl_team_pass = "correct-horse";
  const s = opts.signedIn ? { access_token: "tok", email: "reviewer@example.edu" } : null;
  w.CPL_SESSION = {
    get: function () { return s; },
    isFresh: function () { return !!s; },
    ensureFresh: function () { return Promise.resolve(s); },
    authHeaders: function (extra) { const h = { apikey: "anon", Authorization: "Bearer " + (s ? s.access_token : "anon") }; for (const k in extra || {}) h[k] = extra[k]; return h; }
  };
  const calls = [];
  w.fetch = function (url, init) {
    const call = { url: String(url), method: (init && init.method) || "GET", headers: (init && init.headers) || {}, body: init && init.body ? JSON.parse(init.body) : null };
    calls.push(call);
    const answer = opts.answer ? opts.answer(call, calls.length) : { status: 201, rows: Array.isArray(call.body) ? call.body : [] };
    return Promise.resolve({ ok: answer.status < 300, status: answer.status,
      json: function () { return Promise.resolve(answer.rows); } });
  };
  const el = w.document.createElement("script");
  el.textContent = SRC;
  w.document.body.appendChild(el);
  return { w: w, S: w.CPL_COMMONS_SAVE, calls: calls };
}
function rows(n) { const out = []; for (let i = 0; i < n; i++) out.push({ course_id: "SUBJ:" + i, field: "subject_decision", value: { keep: true } }); return out; }

(async function () {
  // (1) nothing is sent without a fresh signed-in session
  let m = mount();
  let r = await m.S.put(rows(1));
  check("(1) signed out: put sends nothing and says signed_out", !r.ok && r.reason === "signed_out" && m.calls.length === 0);
  check("(1) signed out: standing reads signed_out", m.S.standing() === "signed_out");
  m = mount({ phrase: true });
  r = await m.S.put(rows(1));
  check("(1) ⭐ phrase only: put sends nothing and says phrase_only", !r.ok && r.reason === "phrase_only" && m.calls.length === 0);
  r = await m.S.take([{ course_id: "SUBJ:1", field: "subject_decision" }]);
  check("(1) phrase only: take sends nothing", !r.ok && r.reason === "phrase_only" && m.calls.length === 0);
  r = await m.S.decide("cr_reference_decisions", [{ group_key: "g1", decision: "confirm" }]);
  check("(1) phrase only: decide sends nothing", !r.ok && r.reason === "phrase_only" && m.calls.length === 0);
  r = await m.S.rpc("queue_todo_done_add", {});
  check("(1) phrase only: rpc sends nothing", !r.ok && r.reason === "phrase_only" && m.calls.length === 0);
  check("(1) the sign-in words name the magic link", /magic link/.test(m.S.SIGN_IN_TEXT));

  // (8) stamp
  m = mount({ signedIn: true });
  r = await m.S.put([{ course_id: "_UNCLASSIFIED::a", field: "unified_title_assignment", value: "A", stamp: true },
    { course_id: "_EXHIBIT_LIST::a", field: "list_hold", value: "" }, { course_id: "_UNCLASSIFIED::a", field: "issuing_agency_assignment", value: "B", stamp: true }]);
  check("(8) a stamped row carries reviewed_at, a plain row does not, and neither sends the word stamp",
    r.ok && r.saved === 3 && m.calls.length === 2 && m.calls.every(function (c) {
      const keys = c.body.map(function (x) { return Object.keys(x).sort().join(); });
      return keys.every(function (k) { return k === keys[0]; }) && !/stamp/.test(keys[0]); }) &&
    m.calls[0].body.length === 2 && !isNaN(Date.parse(m.calls[0].body[0].reviewed_at)) && !("reviewed_at" in m.calls[1].body[0]));
  // (2) an empty representation is a refusal
  m = mount({ signedIn: true, answer: function () { return { status: 201, rows: [] }; } });
  r = await m.S.put(rows(1));
  check("(2) ⭐ an empty return=representation reads as refused", !r.ok && r.reason === "refused" && r.saved === 0 && r.refused === 1);
  check("(2) every write asks for the rows back", /return=representation/.test(m.calls[0].headers.Prefer));
  m = mount({ signedIn: true, answer: function () { return { status: 401, rows: [] }; } });
  r = await m.S.put(rows(1));
  check("(2) a 401 reads as a lapsed session", !r.ok && r.reason === "lapsed");

  // (9) add: a save that only adds (College Collections, step 5: one confirm of many courses)
  m = mount({});
  r = await m.S.add(rows(1));
  check("(9) signed out: add sends nothing and says signed_out", !r.ok && r.reason === "signed_out" && m.calls.length === 0);
  m = mount({ signedIn: true, answer: function (c) { return { status: 201, rows: c.body.slice(1) }; } });
  r = await m.S.add(rows(3));
  check("(9) ⭐ add never replaces: it asks the server to skip a course and field that already hold a row", /resolution=ignore-duplicates/.test(m.calls[0].headers.Prefer) && !/merge/.test(m.calls[0].headers.Prefer) &&
    /on_conflict=course_id,field/.test(m.calls[0].url));
  check("(9) ⭐ a row that was already there is kept, not refused, and only the rows that landed are named", r.ok && r.saved === 2 && r.kept === 1 && r.refused === 0 && r.rows.length === 2);
  m = mount({ signedIn: true, answer: function () { return { status: 201, rows: [] }; } });
  r = await m.S.add(rows(2));
  check("(9) every row already there is no failure: nothing landed, both kept", r.ok && r.saved === 0 && r.kept === 2);
  m = mount({ signedIn: true, answer: function () { return { status: 403, rows: [] }; } });
  r = await m.S.add(rows(2));
  check("(9) a refused add is a refusal", !r.ok && r.reason === "refused" && r.refused === 2 && r.kept === 0);
  m = mount({ signedIn: true });
  r = await m.S.put(rows(1));
  check("(9) put still replaces, and counts nothing as kept", /resolution=merge-duplicates/.test(m.calls[0].headers.Prefer) && !("kept" in r));

  // (3) batches
  m = mount({ signedIn: true });
  r = await m.S.put(rows(450));
  check("(3) 450 rows go in three batches of at most 200", m.calls.length === 3 && m.calls.every(function (c) { return c.body.length <= 200; }));
  check("(3) every row saved is counted", r.ok && r.saved === 450 && r.refused === 0);
  check("(3) each row carries the signed-in email, not a value the caller set",
    m.calls[0].body.every(function (b) { return b.reviewer_email === "reviewer@example.edu"; }));
  check("(3) an object value is sent as JSON text", m.calls[0].body[0].value === "{\"keep\":true}");
  m = mount({ signedIn: true, answer: function (c, n) { return n === 2 ? { status: 403, rows: [] } : { status: 201, rows: c.body }; } });
  r = await m.S.put(rows(450));
  check("(3) a refused middle batch is counted and the last batch still goes",
    m.calls.length === 3 && !r.ok && r.saved === 250 && r.refused === 200);

  m = mount({ signedIn: true });
  r = await m.S.put([{ field: "subject_decision", value: "x" }, { course_id: "SUBJ:1", value: "x" }]);
  check("(3) a row missing its course_id or field is never sent", !r.ok && r.reason === "empty" && m.calls.length === 0);
  r = await m.S.take([{ course_id: "SUBJ:1" }]);
  check("(4) a take-back key missing its field is never sent", !r.ok && r.reason === "empty" && m.calls.length === 0);

  // (4) take back
  m = mount({ signedIn: true, answer: function (c) { return { status: 200, rows: [{ course_id: "SUBJ:1", field: "subject_decision" }] }; } });
  r = await m.S.take([{ course_id: "SUBJ:1", field: "subject_decision" }, { course_id: "SUBJ:2", field: "subject_decision" }]);
  check("(4) ⭐ take back filters on the reviewer's own email",
    m.calls.length === 1 && m.calls[0].method === "DELETE" && /reviewer_email=eq\.reviewer%40example\.edu/.test(m.calls[0].url));
  check("(4) take back counts what the server removed", r.ok && r.taken === 1);
  m = mount({ signedIn: true, answer: function () { return { status: 200, rows: [] }; } });
  r = await m.S.take([{ course_id: "SUBJ:9", field: "subject_decision" }]);
  check("(4) a key with no row of the reviewer's reads nothing_of_yours", !r.ok && r.reason === "nothing_of_yours");
  m = mount({ signedIn: true, answer: function () { return { status: 200, rows: [{ course_id: "ENGL M1001", field: "discipline" }] }; } });
  r = await m.S.take([{ course_id: "ENGL M1001", field: "discipline", at: "2026-12-25T18:00:00.123456+00:00" }, { course_id: "ENGL M1002", field: "discipline" }]);
  check("(4) ⭐ a key with the save's own time is taken back only while that save stands, and one without is asked for as before",
    m.calls.length === 2 && m.calls.filter((c) => c.url.indexOf("&reviewed_at=eq.2026-12-25T18%3A00%3A00.123456%2B00%3A00&") > 0 && /M1001/.test(c.url)).length === 1 && m.calls.filter((c) => /reviewed_at=eq/.test(c.url)).length === 1, m.calls.map((c) => c.url).join(" "));

  /* fill and swap: a row the page read is replaced only while it is still that row; a row with none is only added; Undo gives back what stood. */
  const SD = "subject_decision", T1 = "2026-12-24T01:00:00+00:00", key = (id, more) => Object.assign({ course_id: id, field: SD }, more), answer = (c) => ({ status: 200, rows: c.method === "PATCH" ? [{ course_id: "SUBJ:a", field: SD, reviewed_at: "T2" }] : c.method === "DELETE" ? [{ course_id: "SUBJ:b", field: SD }] : c.body });
  m = mount({ signedIn: true, answer: answer });
  r = await m.S.fill([key("SUBJ:b", { value: { common_code: "BIOL" }, stamp: true }), key("SUBJ:a", { value: { common_code: "BIOL" }, at: T1, stamp: true }), key("SUBJ:c", { value: { common_code: "BIOL" }, at: T1, stamp: true })]);
  check("(4b) ⭐ fill adds the row that had none, and replaces the others only while they are the rows the page read", m.calls.length === 2 && m.calls[0].method === "POST" && /ignore-duplicates/.test(m.calls[0].headers.Prefer) && m.calls[0].body.length === 1
    && m.calls[1].method === "PATCH" && m.calls[1].url.indexOf("&reviewed_at=eq." + encodeURIComponent(T1)) > 0 && m.calls[1].body.value === '{"common_code":"BIOL"}' && m.calls[1].body.reviewer_email === m.calls[0].body[0].reviewer_email, JSON.stringify(m.calls.map((c) => [c.method, c.url, c.body])));
  check("(4b) ⭐ a row someone changed meanwhile is kept, not refused", r.ok && r.saved === 2 && r.kept === 1 && !r.refused && r.rows.length === 2, JSON.stringify(r));
  m = mount({ signedIn: true, answer: answer });
  r = await m.S.take([key("SUBJ:b", { at: "T2" }), key("SUBJ:a", { at: "T2", value: "earlier" })]);
  check("(4b) ⭐ take gives a replaced row its earlier value, after the added rows went", r.ok && r.taken === 2 && m.calls.map((c) => c.method).join() === "DELETE,PATCH" && m.calls[1].body.value === "earlier" && /reviewed_at=eq\.T2/.test(m.calls[1].url), JSON.stringify(r));
  m = mount({ signedIn: true, answer: () => ({ status: 200, rows: [] }) });
  r = await m.S.take([key("SUBJ:b", { at: "T2" }), key("SUBJ:a", { at: "T2", value: "earlier" })]);
  check("(4b) ⭐ and leaves it when an added row was changed since", m.calls.length === 1 && m.calls[0].method === "DELETE" && !r.ok && r.reason === "nothing_of_yours", JSON.stringify(r));

  // (5) decision tables
  m = mount({ signedIn: true });
  r = await m.S.decide("cr_reference_decisions", [{ group_key: "g1", decision: "confirm", updated_by: "someone@else.edu" }]);
  check("(5) ⭐ decide stamps updated_by with the signed-in email",
    r.ok && m.calls[0].body[0].updated_by === "reviewer@example.edu" && !!m.calls[0].body[0].updated_at);
  check("(5) decide upserts on the table's key", /cr_reference_decisions\?on_conflict=group_key/.test(m.calls[0].url));
  r = await m.S.decide("kb_procedures", [{ id: 1 }]);
  check("(5) a table not on the list is refused before any send", !r.ok && r.reason === "unknown_table" && m.calls.length === 1);

  // (6) person-settled wins
  const S = m.S;
  let w6 = S.settled([{ by: "nightly-guess-s900@bot", at: "2026-12-19T10:00" }, { by: "reviewer@example.edu", at: "2026-11-01T10:00" }]);
  check("(6) ⭐ a person's row outranks a newer machine row", w6.person && w6.row.by === "reviewer@example.edu");
  w6 = S.settled([{ by: "cobix@bot · Sam Lee bulk confirm 2026-12-18 1:05 PM PT", at: "2026-12-18" }, { by: "cr-reference-s280@bot", at: "2026-12-19" }]);
  check("(6) a bot row carrying a person's bulk confirm is a person's", w6.person && /bulk confirm/.test(w6.row.by));
  check("(6) a bot row carrying a person's ruling is a person's", S.rank("cr-wording-s687@bot · Sam Lee ruling 2026-11-19 12:42 PM PT") === "person");
  check("(6) a sam-rulings cohort files his rulings, so it is a person's", S.rank("sam-rulings-s822@bot") === "person");
  w6 = S.settled([{ by: "ai-prefill-s901@bot", via: "ai-assist", at: "2026-12-20" }, { by: "reviewer@example.edu", at: "2026-12-01" }]);
  check("(6) ⭐ via ai-assist never raises a machine row", w6.row.by === "reviewer@example.edu" && S.rank("ai-prefill-s901@bot") === "machine");
  w6 = S.settled([{ by: "a@example.edu", at: "2026-12-01" }, { by: "b@example.edu", at: "2026-12-05" }]);
  check("(6) between two people the newer save stands", w6.row.by === "b@example.edu");
  w6 = S.settled([{ reviewer_email: "a@example.edu", reviewed_at: "2026-12-01T10:00:00Z" }, { reviewer_email: "b@example.edu", reviewed_at: "2026-12-05T10:00:00Z" }]);
  check("(6) ⭐ kb_curation rows: the newer reviewed_at stands (COBIx on #5144)", w6.row.reviewer_email === "b@example.edu");
  w6 = S.settled([{ reviewer_email: "b@example.edu", reviewed_at: "2026-12-05T10:00:00Z" }, { reviewer_email: "a@example.edu", reviewed_at: "2026-12-01T10:00:00Z" }]);
  check("(6) kb_curation rows: the order they arrive in does not decide", w6.row.reviewer_email === "b@example.edu");
  check("(6) no rows reads null", S.settled([]) === null);
  check("(6) updated_by and reviewer_email are read as who saved",
    S.settled([{ updated_by: "x@example.edu", updated_at: "1" }]).person && S.settled([{ reviewer_email: "y@bot", created_at: "1" }]).person === false);

  // adapters and holds
  let threw = "";
  try { S.adapter({ confirm: function () {}, edit: function () {}, read: function () {} }); } catch (e) { threw = e.message; }
  check("an adapter missing hold fails when the tab declares it", /missing hold/.test(threw));
  const ok = { confirm: function () {}, edit: function () {}, hold: function () {}, read: function () {} };
  check("a whole adapter is accepted as is", S.adapter(ok) === ok);
  const h = S.holdRow("_CR_LIST::g1", "Waiting on the college");
  check("a hold is a list_hold save with its note and time", h.field === "list_hold" && h.value.note === "Waiting on the college" && !!h.value.at);

  // (7) no write reads reviewer_email back
  check("(7) ⭐ no URL in commons_save.js selects reviewer_email or validated_by",
    !/select=[^"'\s]*(reviewer_email|validated_by)/.test(SRC) && /var KB_SELECT = "course_id,field,value,reviewed_at"/.test(SRC));

  // governance (Rule 10 a3): the new field is mapped beside its precedent
  const gov = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "kb", "governance_surface_map.json"), "utf8"));
  check("list_hold is mapped in the governance surface map beside list_flag",
    gov.mapped["field:kb_curation.list_hold"] === gov.mapped["field:kb_curation.list_flag"]);

  console.log(failed.length ? failed.length + " failed" : "all passed (" + passed + ")");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
