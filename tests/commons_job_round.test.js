// The job round on College Collections (#commons/lists/courses/job/misfile; College Collections plan, step 4b): one course at a
// time beside its list, ten to a batch, the more confident read first, and nothing saved without a press. Guarded here:
//   (I) the items: both reads of a course show with their own confidence, the more confident is the default, a course with a ruling
//       in the file or a newer live one is not asked again, and nothing rests on a TOP code;
//   (R) the saved row: the Courses list's own kb_curation row, a new key per save, with the ruling it replaces; a split says which
//       course goes where, and the subject that keeps the number comes first;
//   (O) signed out, the round shows and only Skip works; nothing is sent;
//   (S) a save reads the live rulings first, sends one row, and takes the course off the list; Undo takes back only that key;
//   (N) a ruling saved since the page opened stands, and nothing is sent;
//   (F) a refused save, and a live read that fails, save nothing, say so and stay on the course;
//   (B) the batch ends at ten, then the skipped, those on hold and the next job are one press away; a hold survives a reload;
//   (K) the keys work on the round and never while typing;
//   (W) no internal name reaches the page.
//   Run: node tests/commons_job_round.test.js
"use strict";
const { JSDOM } = require("jsdom");
const fs = require("fs"), path = require("path");
process.chdir(path.join(__dirname, ".."));
const J = require("../commons_jobs.js"), K = J.rounds.misfile, RULE = J.rules.jobs.misfile;
const results = [];
function check(n, c, why) { results.push([n, !!c, why]); }
const txt = (e) => ((e && e.textContent) || "").replace(/\s+/g, " ").trim();
const settle = async () => { for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 0)); };
const SRC = ["team_phrase.js", "commons_jobs.js", "commons_save.js", "commons_canonical_lists.js"].map((f) => fs.readFileSync(f, "utf8"));

const course = (college, code, title, department) => ({ college, code, title, department });
const held = (i, extra) => Object.assign({ mid: "BIOL M10" + String(i).padStart(2, "0"), title: "Course " + i, filed_under: "Biology", call: "move", subject: ["Chemistry"], confidence: 90 - i, reason: "Reason " + i,
  cobix: { call: "move", subject: "Chemistry", confidence: 80 - i }, courses: [course("A College", "BIO " + i, "Course " + i, "Life Science"), course("B College", "CHM " + i, "Course " + i, null)] }, extra || {});
/* Twelve open: the first reads disagree and the second is surer; one is a split. */
const HELD = { rows: [held(1, { call: "keep", subject: ["Biology"], confidence: 58, cobix: { call: "move", subject: "Physics", confidence: 95 } }),
  held(2, { call: "move", confidence: 50, cobix: { call: "split", subject: "Chemistry / Physics", confidence: 94 } })].concat(Array.from({ length: 10 }, (_, i) => held(i + 3)), [held(50)]) };
const FILE = { rulings: [{ mid: "BIOL M1050", ruling: "keep", to: null, at: "2026-12-22T10:00:00-08:00" }] };

/* (I) */
const D0 = J.rules.merge(RULE, FILE.rulings), items = K.items(HELD, D0);
check("(I) ⭐ both reads show, the more confident first, and it leads the round", items[0].key === "BIOL M1001" && items[0].reads.map((r) => r.ruling + " " + r.to.join("+") + " " + r.conf).join() === "move Physics 95,keep  58", JSON.stringify(items[0].reads));
check("(I) a second read of two subjects is a split between them", items[1].reads[0].ruling === "split" && items[1].reads[0].to.join() === "Chemistry,Physics");
check("(I) two reads that agree are one, at the higher confidence", items[2].reads.length === 1 && items[2].conf === 87);
check("(I) ⭐ a course with a ruling is not asked again, in the file or live", items.length === 12 && !items.some((x) => x.key === "BIOL M1050")
  && !K.items(HELD, J.rules.merge(RULE, FILE.rulings.concat([{ mid: "BIOL M1003", ruling: "move", to: "Physics", at: "2026-12-25T00:00:00Z", live: true }]))).some((x) => x.key === "BIOL M1003"));
check("(I) the rows it reads carry no TOP code", !/\btop\b/i.test(JSON.stringify(items)));

/* (R) */
const at = Date.UTC(2026, 11, 25, 17, 30, 0, 250), row = (ans, before) => K.row(items[0], ans, before || null, at);
const mv = row({ ruling: "move", to: ["Physics"], secondary: ["Chemistry"], conf: 95 }, { mid: "BIOL M1001", ruling: "unsure" });
check("(R) ⭐ the row is the Courses list's own: its key, its field, and what it replaces", mv.course_id === "_CCR_PROCEDURE_REQUEST::2026-12-25T17:30:00Z-BIOL_M1001" && mv.field === "ccr_procedure_request" && mv.value.mid === "BIOL M1001"
  && mv.value.discipline_was === "Biology" && mv.value.ruling === "move" && mv.value.to === "Physics" && mv.value.secondary.join() === "Chemistry" && mv.value.confidence === 95 && mv.value.before.ruling === "unsure" && mv.value.similar === false, JSON.stringify(mv));
check("(R) a keep names no subject, and an also list is saved as crosslist with one", row({ ruling: "keep" }).value.to === null && row({ ruling: "crosslist", to: ["Physics"] }).value.ruling === "crosslist" && row({ ruling: "crosslist", to: ["Physics"] }).value.to === "Physics");
check("(R) the row reads back as a ruling on that course", J.rules.ruled(RULE, J.rules.merge(RULE, [Object.assign({ at: "2026-12-25T17:30:00Z" }, mv.value)]), "BIOL M1001"));
check("(R) an answer that is no change, or names no subject, does not save", !!K.lacks(items[0], { ruling: "move", to: ["Biology"] }) && !!K.lacks(items[0], { ruling: "move", to: [] }) && !!K.lacks(items[0], { ruling: "split", to: ["Physics"] }) && !K.lacks(items[0], { ruling: "keep" }));

/* The page. live: the kb_curation rows; refuse: the save is turned down; dead: the live read fails. */
function mount(opt) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/courses/job/misfile", runScripts: "dangerously" }), w = dom.window;
  const store = { cpl_team_pass: "phrase" }, sent = [], live = opt.live || [];
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  const s = opt.signedOut ? null : { email: "reviewer@example.org", access_token: "t" };
  w.CPL_SESSION = { get: () => s, isFresh: () => true, ensureFresh: () => Promise.resolve(s), authHeaders: (x) => Object.assign({ apikey: "k", Authorization: "Bearer k" }, x || {}) };
  w.prompt = () => "needs a look";
  const job = (id, n) => ({ id, name: "Job " + id, card: "courses", pillar: "Curate", list: "sam", list_n: n, metric: "12 courses to rule on", order: { stage: 3, stage_name: "Courses" }, rank: {}, prompt: "COBI Courses bot, lightning round\nStart with: BIOL M1001.\nHolds: Nothing moves before the next re-mint." });
  const files = { "kb/status/priority_items.json": { generated_at: "2026-12-25T00:00:00Z", order_of_operations: { stages: [], gates: {}, cards: [] }, items: [job("misfile", 1), job("confirm", 2)], card_items: [] },
    "kb/reference/misfile_held.json": HELD, "kb/reference/misfile_rulings.json": FILE, "kb/discipline_canonical_subj4.json": { disciplines: { Biology: { canonical_subj4: "BIOL" }, Chemistry: { canonical_subj4: "CHEM" }, Physics: { canonical_subj4: "PHYS" } } },
    "unified_courses_index.js": "window.UC=" + JSON.stringify(HELD.rows.map((r) => [r.mid, r.title, "BIOL", "Course"])) + ";" };
  const answer = (ok, status, body) => Promise.resolve({ ok, status, headers: { get: () => null }, text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), json: () => Promise.resolve(typeof body === "string" ? JSON.parse(body) : body) });
  w.fetch = (url, o) => {
    const m = (o && o.method) || "GET", u = decodeURIComponent(String(url));
    if (/kb_curation/.test(u)) {
      sent.push({ m, u, body: o && o.body ? JSON.parse(o.body) : null });
      if (m === "POST") { if (opt.refuse) return answer(false, 403, { message: "no" }); JSON.parse(o.body).forEach((r) => live.push(Object.assign({ reviewed_at: "2026-12-25T17:30:00Z" }, r))); return answer(true, 201, JSON.parse(o.body)); }
      if (m === "DELETE") { const id = (/course_id=in\.\("([^"]+)"\)/.exec(u) || [])[1], hit = live.filter((r) => r.course_id === id); hit.forEach((r) => live.splice(live.indexOf(r), 1)); return answer(true, 200, hit); }
      if (opt.dead && /field=eq\.ccr_procedure_request/.test(u) && opt.dead()) return answer(false, 500, { message: "down" });
      const f = (/field=(?:eq\.|in\.\()([a-z_0-9]+)/.exec(u) || [])[1];
      return answer(true, 200, live.filter((r) => r.field === f));
    }
    const j = files[u.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0]];
    return j ? answer(true, 200, j) : answer(false, 404, "");
  };
  SRC.forEach((t) => { const e = w.document.createElement("script"); e.textContent = t; w.document.body.appendChild(e); });
  const d = w.document, $ = (q) => d.querySelector(q), key = (k) => $('#ccol-round [aria-keyshortcuts="' + k + '"]');
  const btn = (t) => Array.from(d.querySelectorAll("#ccol-round button, #ccol-round a")).filter((b) => txt(b).indexOf(t) === 0)[0];
  return { w, d, $, sent, live, key, btn, writes: () => sent.filter((x) => x.m !== "GET"), rows: () => d.querySelectorAll(".ccol-table tbody tr").length, said: () => txt($("#ccol-round [role=status]")), item: () => txt($("#ccol-round .ccol-ai-name")),
    press: async (b) => { if (!b) throw new Error("no such button: " + txt($("#ccol-round"))); b.click(); await settle(); }, pick: async (q, v) => { const e = $(q); e.value = v; e.dispatchEvent(new w.Event("change", { bubbles: true })); await settle(); },
    open: async () => { await w.CPL_CANONICAL_LISTS.boot($("#commons-root"), "courses/job/misfile"); await settle(); return true; } };
}

(async function () {
  /* (O) */
  let p = mount({ signedOut: true }); await p.open();
  check("(O) ⭐ signed out, the round shows the first course with its reads and its local courses", p.item() === "BIOL M1001 Course 1" && /Common subject now: BIOL Biology\./.test(txt(p.$("#ccol-round"))) && /A College BIO 1, Course 1 \(local department: Life Science\)/.test(txt(p.$("#ccol-round"))), txt(p.$("#ccol-round")).slice(0, 300));
  check("(O) ⭐ Save, Change and Hold wait for a sign-in, Skip does not, and the page says how to sign in", ["a", "c", "h"].every((k) => p.key(k).disabled) && !p.key("s").disabled && !!p.$("#ccol-round [data-ccol-signin]"));
  p.key("a").click(); await settle(); await p.press(p.key("s"));
  check("(O) ⭐ nothing is sent", p.writes().length === 0 && p.item() === "BIOL M1002 Course 2");
  check("(W) no internal name is on the page", !/cobix|\bsky\b|\bsam\b/i.test(txt(p.$("#ccol-round"))));

  /* (S) */
  p = mount({}); await p.open();
  const n0 = p.rows();
  check("(S) the default is named on its button, and the other read is one press too", txt(p.key("a")) === "Save: move to PHYS Physics" && !!p.btn("Save: keep in BIOL Biology"));
  p.sent.length = 0; await p.press(p.key("a"));
  const w1 = p.writes();
  check("(S) ⭐ a save reads the live rulings first, then sends one row", p.sent[0].m === "GET" && /field=eq\.ccr_procedure_request/.test(p.sent[0].u) && w1.length === 1 && w1[0].m === "POST" && w1[0].body.length === 1 && JSON.parse(w1[0].body[0].value).to === "Physics", JSON.stringify(p.sent.map((x) => x.m)));
  check("(S) ⭐ the course leaves the list beside it, and the page says what was saved", p.rows() === n0 - 1 && /^Saved: BIOL M1001, move to PHYS Physics\./.test(p.said()) && p.item() === "BIOL M1002 Course 2", p.said());
  check("(S) the round keeps the focus, so the keys go on working", p.d.activeElement === p.$("#ccol-round"));
  await p.press(p.key("u"));
  const del = p.writes()[1];
  check("(S) ⭐ Undo takes back that one key, the signed-in reviewer's own", del.m === "DELETE" && del.u.indexOf(w1[0].body[0].course_id) > 0 && /reviewer_email=eq\.reviewer@example\.org/.test(del.u) && p.live.length === 0 && p.rows() === n0 && p.item() === "BIOL M1001 Course 1", del.u);

  /* the Change form, and a split */
  await p.press(p.key("c"));
  await p.pick("#ccol-round-also", "Chemistry");
  check("(S) Change can move a course and also list it under a second subject", txt(p.key("a")) === "Save: move to PHYS Physics, and also list under CHEM Chemistry", txt(p.key("a")));
  await p.pick("#ccol-round-answer", "split");
  await p.press(p.key("a"));
  check("(R) ⭐ a split waits until every course has a subject", p.writes().length === 2 && /Give/.test(p.said()), p.said());
  await p.pick("#ccol-round-of-0", "Physics"); await p.pick("#ccol-round-of-1", "Chemistry"); await p.pick("#ccol-round-keeps", "Chemistry");
  await p.press(p.key("a"));
  const sp = JSON.parse(p.writes()[2].body[0].value);
  check("(R) ⭐ the split says which course goes where, and which subject keeps the number", sp.ruling === "split" && sp.to.join() === "Chemistry,Physics" && JSON.stringify(sp.parts) === JSON.stringify([{ subject: "Chemistry", keeps_number: true, courses: ["B College CHM 1"] }, { subject: "Physics", keeps_number: false, courses: ["A College BIO 1"] }]), JSON.stringify(sp));
  check("(S) a read that is a split opens the form, and saves nothing by itself", txt(p.key("a")) === "Split it" && (p.key("a").click(), true) && p.writes().length === 3 && !!p.$("#ccol-round-of-0"));

  /* (N) */
  p = mount({}); await p.open();
  p.live.push({ course_id: "_CCR_PROCEDURE_REQUEST::2026-12-25T17:00:00Z-BIOL_M1001", field: "ccr_procedure_request", value: JSON.stringify({ mid: "BIOL M1001", ruling: "crosslist", to: "Chemistry" }), reviewed_at: "2026-12-25T17:00:00Z" });
  await p.press(p.key("a"));
  check("(N) ⭐ a ruling saved since the page opened stands, and nothing is sent", p.writes().length === 0 && /^Not saved: someone ruled on BIOL M1001 .*keep in BIOL Biology, and also list under CHEM Chemistry.* That ruling stands\.$/.test(p.said()) && p.item() === "BIOL M1002 Course 2", p.said());

  /* (F) */
  p = mount({ refuse: true }); await p.open(); await p.press(p.key("a"));
  check("(F) ⭐ a refused save says so, stays on the course, and leaves the list as it was", /^Not saved\./.test(p.said()) && p.item() === "BIOL M1001 Course 1" && p.rows() === n0 && !p.key("u"), p.said());
  let down = false; p = mount({ dead: () => down }); await p.open(); down = true; await p.press(p.key("a"));
  check("(F) ⭐ when the latest rulings cannot be read, nothing is sent", p.writes().length === 0 && /^Not saved\./.test(p.said()) && p.item() === "BIOL M1001 Course 1", p.said());
  down = true; p = mount({ dead: () => down }); await p.open();
  check("(F) the round still opens from the file, and says what it could not read", p.item() === "BIOL M1001 Course 1" && /The latest rulings could not be read/.test(txt(p.$("#ccol-round"))));

  /* (B) */
  p = mount({}); await p.open();
  await p.press(p.key("h"));
  check("(B) a hold is a list_hold save under the course's own key", p.writes()[0].body[0].course_id === "_CCR_LIST::BIOL M1001" && p.writes()[0].body[0].field === "list_hold" && /1 on hold/.test(txt(p.$("#ccol-round"))));
  for (let i = 0; i < 9; i++) await p.press(p.key("s"));
  check("(B) ⭐ the batch ends at ten, with its count and the next batch", /This batch: 0 saved, 1 on hold, 9 skipped\./.test(txt(p.$("#ccol-round"))) && !!p.btn("Next 2"), txt(p.$("#ccol-round")));
  await p.press(p.btn("Next 2")); await p.press(p.key("a")); await p.press(p.key("a"));
  check("(B) ⭐ at the end the next job, the skipped and those on hold are one press away", p.$("#ccol-round-job").getAttribute("href") === "#commons/lists/courses/job/confirm" && !!p.btn("Go through the skipped (9)") && !!p.btn("Go through those on hold (1)"), txt(p.$("#ccol-round")));
  await p.press(p.btn("Go through those on hold (1)"));
  check("(B) a held course comes back with its reason", p.item() === "BIOL M1001 Course 1" && /On hold: needs a look\./.test(txt(p.$("#ccol-round"))));
  const before = p.writes().length; await p.press(p.key("a"));
  const cleared = p.writes()[before].body;
  check("(B) a ruling on it clears the hold in the same save", cleared.length === 2 && cleared[1].field === "list_hold" && cleared[1].value === "", JSON.stringify(cleared));
  const q = mount({ live: [{ course_id: "_CCR_LIST::BIOL M1001", field: "list_hold", value: JSON.stringify({ note: "ask the college" }), reviewed_at: "2026-12-25T00:00:00Z" }] }); await q.open();
  check("(B) ⭐ a hold survives a reload: the course is left out and counted", q.item() === "BIOL M1002 Course 2" && /11 courses wait\. 1 on hold\./.test(txt(q.$("#ccol-round"))), txt(q.$("#ccol-round")).slice(0, 120));

  /* (K) */
  const down2 = (e, k) => e.dispatchEvent(new q.w.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  down2(q.$("#ccol-round"), "s"); await settle();
  check("(K) s skips from the keyboard", q.item() === "BIOL M1003 Course 3");
  down2(q.$("#ccol-round"), "c"); await settle(); q.$("#ccol-round-why").focus(); down2(q.$("#ccol-round-why"), "a"); await settle();
  check("(K) ⭐ a letter typed in a box never saves", q.writes().length === 0 && !!q.$("#ccol-round-why"));

  let pass = 0;
  results.forEach(([n, ok, why]) => { if (!ok) console.log("FAIL " + n + (why == null ? "" : "\n     " + why)); else pass++; });
  console.log(pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
